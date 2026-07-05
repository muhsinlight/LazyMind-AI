import { Injectable, HttpStatus, Inject, Logger } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { DRIZZLE_DB } from '../../drizzle/drizzle.module.js';
import * as schema from '../../drizzle/schema.js';
import { eq } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { RegisterDto, LoginDto } from './dto/auth.dto.js';
import { UserDto } from './dto/user.dto.js';
import { HashHelper, TokenHelper, AppException } from '../../common/index.js';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private resetCodes = new Map<string, { code: string; expiresAt: Date }>();

  constructor(
    @Inject(DRIZZLE_DB) private readonly db: NodePgDatabase<typeof schema>,
    private readonly tokenHelper: TokenHelper,
  ) {}

  async register(dto: RegisterDto) {
    const existingUser = await this.db.query.users.findFirst({
      where: eq(schema.users.email, dto.email),
    });

    if (existingUser) {
      throw new AppException(
        'This email address is already registered',
        HttpStatus.CONFLICT,
        'email_exists',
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

    const mappedUser = plainToInstance(UserDto, user, {
      excludeExtraneousValues: true,
    });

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
      throw new AppException(
        'Invalid email or password',
        HttpStatus.UNAUTHORIZED,
        'invalid_credentials',
      );
    }

    const isPasswordValid = await HashHelper.comparePassword(
      dto.password,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      throw new AppException(
        'Invalid email or password',
        HttpStatus.UNAUTHORIZED,
        'invalid_credentials',
      );
    }

    const tokens = await this.tokenHelper.generateTokens(user.id, user.email);

    const mappedUser = plainToInstance(UserDto, user, {
      excludeExtraneousValues: true,
    });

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
        throw new AppException(
          'Invalid token',
          HttpStatus.UNAUTHORIZED,
          'token_invalid',
        );
      }

      return this.tokenHelper.generateTokens(user.id, user.email);
    } catch (error) {
      if (error instanceof AppException) {
        throw error;
      }
      throw new AppException(
        'Invalid or expired refresh token',
        HttpStatus.UNAUTHORIZED,
        'token_expired',
      );
    }
  }

  async forgotPassword(email: string) {
    const user = await this.db.query.users.findFirst({
      where: eq(schema.users.email, email),
    });

    if (!user) {
      throw new AppException(
        'No user found with this email address',
        HttpStatus.NOT_FOUND,
        'not_found',
      );
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    this.resetCodes.set(email.toLowerCase(), {
      code,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    });

    this.logger.warn(`Password reset code for ${email}: ${code}`);

    return {
      success: true,
      message: 'Password reset code generated. Check the server console (dev only).',
    };
  }

  async resetPassword(email: string, code: string, newPassword: string) {
    const record = this.resetCodes.get(email.toLowerCase());

    if (!record || record.code !== code || record.expiresAt < new Date()) {
      throw new AppException(
        'Invalid or expired reset code',
        HttpStatus.BAD_REQUEST,
        'invalid_reset_code',
      );
    }

    const user = await this.db.query.users.findFirst({
      where: eq(schema.users.email, email),
    });

    if (!user) {
      throw new AppException(
        'User not found',
        HttpStatus.NOT_FOUND,
        'not_found',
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
      message: 'Password reset successfully. You can log in with your new password.',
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
      throw new AppException(
        'User not found',
        HttpStatus.NOT_FOUND,
        'not_found',
      );
    }

    const isPasswordValid = await HashHelper.comparePassword(
      currentPassword,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      throw new AppException(
        'Your current password is incorrect',
        HttpStatus.BAD_REQUEST,
        'invalid_credentials',
      );
    }

    const passwordHash = await HashHelper.hashPassword(newPassword);

    await this.db
      .update(schema.users)
      .set({ passwordHash })
      .where(eq(schema.users.id, userId));

    return {
      success: true,
      message: 'Password changed successfully.',
    };
  }
}
