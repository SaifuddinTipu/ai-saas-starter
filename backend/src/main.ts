import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { rawBody: true });
  app.enableCors();
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));

  const doc = new DocumentBuilder()
    .setTitle('AI SaaS API')
    .setDescription('Multi-tenant AI SaaS starter kit')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api', app, SwaggerModule.createDocument(app, doc));

  const port = process.env.PORT ?? 3003;
  await app.listen(port);
  console.log(`API running on http://localhost:${port}/api`);
}
bootstrap();
