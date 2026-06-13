import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { StructuredLogger } from './logging/structured-logger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: new StructuredLogger(),
  });

  // Apply global validation pipes
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    transform: true,
  }));

  // Enable cross-origin resource sharing
  app.enableCors();

  const port = process.env.PORT || 3004;
  await app.listen(port);
  console.log(`Booking microservice successfully booted on port ${port}`);
}
bootstrap();
