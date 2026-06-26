import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from './app.module';

const PORT = Number(process.env.PORT ?? 7701);

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter(),
  );

  // CORS abierto: en dev el frontend (Vite, :5173) llama a esta API. Local-only.
  app.enableCors({ origin: true });

  // El cuerpo de PUT /files/:name son bytes crudos del .mox (ZIP). Aceptar octet-stream
  // sin parsear, hasta 50 MB.
  app.useBodyParser('application/octet-stream', { bodyLimit: 50 * 1024 * 1024 });

  await app.listen({ port: PORT, host: '0.0.0.0' });
  // eslint-disable-next-line no-console
  console.log(`[multi-office] server escuchando en http://localhost:${PORT}`);
}

bootstrap();
