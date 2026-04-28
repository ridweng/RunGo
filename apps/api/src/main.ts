import "reflect-metadata";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { Logger, ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { parseCorsOrigins } from "@rungo/config";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  const config = app.get(ConfigService);
  app.useLogger([config.get("LOG_LEVEL") ?? "log", "error", "warn"]);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      referrerPolicy: { policy: "no-referrer" },
      frameguard: { action: "deny" },
      hsts: config.get("NODE_ENV") === "production" ? { maxAge: 15_552_000, includeSubDomains: true, preload: true } : false,
    }),
  );
  app.use(cookieParser());
  app.enableCors({
    origin: parseCorsOrigins(config.getOrThrow<string>("API_CORS_ORIGINS")),
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const enableSwagger = config.get<boolean>("ENABLE_SWAGGER") ?? config.get<string>("NODE_ENV") !== "production";
  if (enableSwagger) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle("RunGo API")
      .setDescription("Running territory-conquest API")
      .setVersion("1.0")
      .addBearerAuth()
      .build();
    SwaggerModule.setup("docs", app, SwaggerModule.createDocument(app, swaggerConfig));
  }

  const port = config.get<number>("PORT") ?? 3001;
  await app.listen(port);
  Logger.log(`RunGo API listening on http://localhost:${port}`, "Bootstrap");
}

void bootstrap();
