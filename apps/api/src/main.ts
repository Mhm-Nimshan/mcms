import { ConfigService } from "@nestjs/config";
import { createApp } from "./bootstrap";
import { Env } from "./config/env.schema";

async function bootstrap() {
  const app = await createApp();
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  const port = config.get("PORT", { infer: true });
  const apiPrefix = config.get("API_PREFIX", { infer: true });
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`MCMS API listening on http://localhost:${port}/${apiPrefix}`);
}

bootstrap().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
