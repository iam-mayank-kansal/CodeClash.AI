import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // by using this we can validating the incoming request bodies globally on their DTOs so that we don't have to validate them manually in each controller method using class-validator and class-transformer libraries
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Strips properties that are NOT in the DTO
      forbidNonWhitelisted: true, // Throws an error if extra properties are sent
      stopAtFirstError: true, // <--- by this we will stop validation at the first error encountered because class -validator by default returns all the validation errors found in the request body
    }),
  );

  await app.listen(process.env.PORT ?? 8080);
}
bootstrap();
