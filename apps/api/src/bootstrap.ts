import { INestApplication, ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { ExpressAdapter } from "@nestjs/platform-express";
import cookieParser from "cookie-parser";
import type { Express } from "express";
import helmet from "helmet";
import { AppModule } from "./app.module";
import { Env } from "./config/env.schema";

/**
 * Builds and configures (but does not start listening) the Nest application.
 *
 * Pass an existing Express instance to host the API inside a larger server —
 * production does this so one Node process serves both the Next.js UI and the
 * API on a single domain (see deploy/server.js). Called with no argument, Nest
 * creates its own Express instance (used by `main.ts` for local development).
 */
export async function createApp(server?: Express): Promise<INestApplication> {
  const app = server
    ? await NestFactory.create(AppModule, new ExpressAdapter(server))
    : await NestFactory.create(AppModule);
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  app.use(helmet());
  app.use(cookieParser());
  app.enableCors({
    origin: config.get("WEB_ORIGIN", { infer: true }),
    credentials: true,
  });

  app.setGlobalPrefix(config.get("API_PREFIX", { infer: true }));
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  return app;
}
