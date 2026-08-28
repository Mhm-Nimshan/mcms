import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import type { Request } from "express";
import { Env } from "../../../config/env.schema";
import { JwtPayload } from "../types/jwt-payload.type";

function cookieExtractor(req: Request): string | null {
  return (req?.cookies?.refresh_token as string | undefined) ?? null;
}

export interface AuthenticatedUserWithRefreshToken {
  userId: string;
  email: string;
  role: JwtPayload["role"];
  mosqueId: string | null;
  refreshToken: string;
}

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, "jwt-refresh") {
  constructor(config: ConfigService<Env, true>) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([cookieExtractor]),
      ignoreExpiration: false,
      secretOrKey: config.get("JWT_REFRESH_SECRET", { infer: true }),
      passReqToCallback: true,
    });
  }

  validate(req: Request, payload: JwtPayload): AuthenticatedUserWithRefreshToken {
    const refreshToken = cookieExtractor(req);
    if (!refreshToken) {
      throw new Error("Missing refresh token cookie");
    }
    return {
      userId: payload.sub,
      email: payload.email,
      role: payload.role,
      mosqueId: payload.mosqueId,
      refreshToken,
    };
  }
}
