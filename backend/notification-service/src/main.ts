import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { StructuredLogger } from './logging/structured-logger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: new StructuredLogger(),
  });

  // Bind validation pipes globally
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  // Enable CORS
  app.enableCors({ origin: '*' });

  const port = process.env.PORT || 3007;
  await app.listen(port);
  console.log(`[Notification Service] Running on: http://localhost:${port}`);
}
bootstrap();
