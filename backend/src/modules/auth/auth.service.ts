import { Injectable, HttpStatus, Inject } from '@nestjs/common';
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
        'Bu e-posta adresi zaten kayıtlı',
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
        'E-posta veya şifre hatalı',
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
        'E-posta veya şifre hatalı',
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
          'Geçersiz token',
          HttpStatus.UNAUTHORIZED,
        );
      }

      return this.tokenHelper.generateTokens(user.id, user.email);
    } catch {
      throw new AuthException(
        ErrorCode.AUTH_TOKEN_EXPIRED,
        'Geçersiz veya süresi dolmuş refresh token',
        HttpStatus.UNAUTHORIZED,
      );
    }
  }
}
