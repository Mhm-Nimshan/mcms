import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { User } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import { AUDIT_ACTIONS } from "@mcms/shared";
import { Env } from "../../config/env.schema";
import { UsersService } from "../users/users.service";
import { AuditService } from "../audit/audit.service";
import { JwtPayload } from "./types/jwt-payload.type";

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface PublicUser {
  id: string;
  email: string;
  fullName: string;
  role: User["role"];
  mosqueId: string | null;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<Env, true>,
    private readonly audit: AuditService,
  ) {}

  async validateCredentials(email: string, password: string): Promise<User> {
    const user = await this.users.findByEmail(email);
    if (!user || !user.isActive) {
      throw new UnauthorizedException("Invalid email or password");
    }
    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      throw new UnauthorizedException("Invalid email or password");
    }
    return user;
  }

  async login(user: User): Promise<{ user: PublicUser } & AuthTokens> {
    const tokens = await this.issueTokens(user);
    await this.users.setRefreshTokenHash(user.id, await bcrypt.hash(tokens.refreshToken, 12));
    await this.users.touchLastLogin(user.id);
    await this.audit.record({
      mosqueId: user.mosqueId,
      actorId: user.id,
      action: AUDIT_ACTIONS.LOGIN,
      entityType: "User",
      entityId: user.id,
    });
    return { user: this.toPublicUser(user), ...tokens };
  }

  async refresh(userId: string, refreshToken: string): Promise<{ user: PublicUser } & AuthTokens> {
    const user = await this.users.findById(userId);
    if (!user?.isActive || !user.refreshTokenHash) {
      throw new UnauthorizedException("Session expired, please log in again");
    }
    const matches = await bcrypt.compare(refreshToken, user.refreshTokenHash);
    if (!matches) {
      // Reuse of a rotated-out refresh token: revoke the session outright.
      await this.users.setRefreshTokenHash(user.id, null);
      throw new UnauthorizedException("Session expired, please log in again");
    }

    const tokens = await this.issueTokens(user);
    await this.users.setRefreshTokenHash(user.id, await bcrypt.hash(tokens.refreshToken, 12));
    return { user: this.toPublicUser(user), ...tokens };
  }

  async me(userId: string): Promise<PublicUser> {
    const user = await this.users.findById(userId);
    if (!user) throw new UnauthorizedException();
    return this.toPublicUser(user);
  }

  async logout(userId: string): Promise<void> {
    await this.users.setRefreshTokenHash(userId, null);
    const user = await this.users.findById(userId);
    await this.audit.record({
      mosqueId: user?.mosqueId ?? null,
      actorId: userId,
      action: AUDIT_ACTIONS.LOGOUT,
      entityType: "User",
      entityId: userId,
    });
  }

  private async issueTokens(user: User): Promise<AuthTokens> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      mosqueId: user.mosqueId,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(payload, {
        secret: this.config.get("JWT_ACCESS_SECRET", { infer: true }),
        expiresIn: this.config.get("JWT_ACCESS_EXPIRES_IN", { infer: true }),
      }),
      this.jwt.signAsync(payload, {
        secret: this.config.get("JWT_REFRESH_SECRET", { infer: true }),
        expiresIn: this.config.get("JWT_REFRESH_EXPIRES_IN", { infer: true }),
      }),
    ]);

    return { accessToken, refreshToken };
  }

  private toPublicUser(user: User): PublicUser {
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      mosqueId: user.mosqueId,
    };
  }
}
