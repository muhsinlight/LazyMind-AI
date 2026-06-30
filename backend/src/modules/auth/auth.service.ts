import { Injectable, HttpStatus, Inject, Logger } from '@nestjs/common';
import { DRIZZLE_DB } from '../../drizzle/drizzle.module.js';
import * as schema from '../../drizzle/schema.js';
import { eq } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { RegisterDto, LoginDto } from './dto/auth.dto.js';
import { UserDto } from './dto/user.dto.js';
import {
  HashHelper,
  TokenHelper,
  AuthException,
  ErrorCode,
  EventService,
  Mapper,
} from '../../common/index.js';

@Injectable()
export class AuthService {
  constructor(
    @Inject(DRIZZLE_DB) private readonly db: NodePgDatabase<typeof schema>,
    private readonly tokenHelper: TokenHelper,
    private readonly eventService: EventService,
  ) {}

  async register(dto: RegisterDto) {
    const existingUser = await this.db.query.users.findFirst({
      where: eq(schema.users.email, dto.email),
    });

    if (existingUser) {
      throw new AuthException(
        ErrorCode.AUTH_EMAIL_EXISTS,
        'This email address is already registered',
        HttpStatus.CONFLICT,
      );
    }

    const passwordHash = await HashHelper.hashPassword(dto.password);

    const [user] = await this.db
      .insert(schema.users)
      .values({
        email: dto.email,
        name: dto.name,
        passwordHash,
      })
      .returning();

    const tokens = await this.tokenHelper.generateTokens(user.id, user.email);

    this.eventService.emit('user.registered', {
      id: user.id,
      email: user.email,
      name: user.name,
    });

    const mappedUser = Mapper.toDto(UserDto, user);

    return {
      user: mappedUser,
      ...tokens,
    };
  }

  async login(dto: LoginDto) {
    const user = await this.db.query.users.findFirst({
      where: eq(schema.users.email, dto.email),
    });

    if (!user) {
      throw new AuthException(
        ErrorCode.AUTH_INVALID_CREDENTIALS,
        'Invalid email or password',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const isPasswordValid = await HashHelper.comparePassword(
      dto.password,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      throw new AuthException(
        ErrorCode.AUTH_INVALID_CREDENTIALS,
        'Invalid email or password',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const tokens = await this.tokenHelper.generateTokens(user.id, user.email);

    const mappedUser = Mapper.toDto(UserDto, user);

    return {
      user: mappedUser,
      ...tokens,
    };
  }

  async refreshToken(refreshToken: string) {
    try {
      const payload = (await this.tokenHelper.verifyRefreshToken(
        refreshToken,
      )) as {
        sub: string;
        email: string;
      };

      const user = await this.db.query.users.findFirst({
        where: eq(schema.users.id, payload.sub),
      });

      if (!user) {
        throw new AuthException(
          ErrorCode.AUTH_TOKEN_INVALID,
          'Invalid token',
          HttpStatus.UNAUTHORIZED,
        );
      }

      return this.tokenHelper.generateTokens(user.id, user.email);
    } catch {
      throw new AuthException(
        ErrorCode.AUTH_TOKEN_EXPIRED,
        'Invalid or expired refresh token',
        HttpStatus.UNAUTHORIZED,
      );
    }
  }

  private readonly logger = new Logger(AuthService.name);
  private resetCodes = new Map<string, { code: string; expiresAt: Date }>();

  async forgotPassword(email: string) {
    const user = await this.db.query.users.findFirst({
      where: eq(schema.users.email, email),
    });

    if (!user) {
      throw new AuthException(
        ErrorCode.DB_RECORD_NOT_FOUND,
        'No user found with this email address',
        HttpStatus.NOT_FOUND,
      );
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    this.resetCodes.set(email.toLowerCase(), {
      code,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    });

    this.logger.warn(`==================================================`);
    this.logger.warn(`[PASSWORD RESET CODE] for ${email}: ${code}`);
    this.logger.warn(`==================================================`);

    return {
      success: true,
      message: 'Password reset code generated (check the console).',
      code: code,
    };
  }

  async resetPassword(email: string, code: string, newPassword: string) {
    const record = this.resetCodes.get(email.toLowerCase());

    if (!record || record.code !== code || record.expiresAt < new Date()) {
      throw new AuthException(
        ErrorCode.AUTH_TOKEN_INVALID,
        'Invalid or expired reset code',
        HttpStatus.BAD_REQUEST,
      );
    }

    const user = await this.db.query.users.findFirst({
      where: eq(schema.users.email, email),
    });

    if (!user) {
      throw new AuthException(
        ErrorCode.DB_RECORD_NOT_FOUND,
        'User not found',
        HttpStatus.NOT_FOUND,
      );
    }

    const passwordHash = await HashHelper.hashPassword(newPassword);

    await this.db
      .update(schema.users)
      .set({ passwordHash })
      .where(eq(schema.users.id, user.id));

    this.resetCodes.delete(email.toLowerCase());

    return {
      success: true,
      message: 'Your password has been successfully reset. You can now log in with your new password.',
    };
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ) {
    const user = await this.db.query.users.findFirst({
      where: eq(schema.users.id, userId),
    });

    if (!user) {
      throw new AuthException(
        ErrorCode.DB_RECORD_NOT_FOUND,
        'User not found',
        HttpStatus.NOT_FOUND,
      );
    }

    const isPasswordValid = await HashHelper.comparePassword(
      currentPassword,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      throw new AuthException(
        ErrorCode.AUTH_INVALID_CREDENTIALS,
        'Your current password is incorrect',
        HttpStatus.BAD_REQUEST,
      );
    }

    const passwordHash = await HashHelper.hashPassword(newPassword);

    await this.db
      .update(schema.users)
      .set({ passwordHash })
      .where(eq(schema.users.id, userId));

    return {
      success: true,
      message: 'Your password has been successfully changed.',
    };
  }
}
