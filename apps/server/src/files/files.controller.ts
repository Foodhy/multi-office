import {
  Controller,
  Get,
  Put,
  Param,
  Body,
  Header,
  Res,
} from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { FilesService } from './files.service';

@Controller('files')
export class FilesController {
  constructor(private readonly files: FilesService) {}

  /** Lista los .mox disponibles en la carpeta de datos. */
  @Get()
  list() {
    return this.files.list();
  }

  /** Devuelve los bytes crudos de un .mox. */
  @Get(':name')
  @Header('Content-Type', 'application/octet-stream')
  async read(@Param('name') name: string, @Res() reply: FastifyReply) {
    const data = await this.files.read(name);
    reply.header('Content-Disposition', `attachment; filename="${name}"`);
    reply.send(data);
  }

  /** Guarda los bytes crudos de un .mox (cuerpo octet-stream). */
  @Put(':name')
  async write(@Param('name') name: string, @Body() body: Buffer) {
    const data = Buffer.isBuffer(body) ? body : Buffer.from(body);
    await this.files.write(name, data);
    return { ok: true, name, size: data.length };
  }
}
