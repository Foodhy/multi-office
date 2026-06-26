import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { promises as fs } from 'node:fs';
import * as path from 'node:path';

/**
 * Guarda y lee archivos .mox (bytes ZIP) en una carpeta del disco local.
 * Carpeta por defecto: ./data (relativa al cwd del server), configurable con MOX_DATA_DIR.
 */
@Injectable()
export class FilesService {
  private readonly dir = path.resolve(process.env.MOX_DATA_DIR ?? 'data');

  private async ensureDir(): Promise<void> {
    await fs.mkdir(this.dir, { recursive: true });
  }

  /** Valida que `name` sea un .mox simple, sin path traversal. */
  private safePath(name: string): string {
    if (!name || name.includes('/') || name.includes('\\') || name.includes('..')) {
      throw new BadRequestException('nombre de archivo inválido');
    }
    if (!name.toLowerCase().endsWith('.mox')) {
      throw new BadRequestException('el archivo debe terminar en .mox');
    }
    return path.join(this.dir, name);
  }

  async list(): Promise<{ name: string; size: number; updatedAt: string }[]> {
    await this.ensureDir();
    const names = await fs.readdir(this.dir);
    const moxes = names.filter((n) => n.toLowerCase().endsWith('.mox'));
    const out = await Promise.all(
      moxes.map(async (name) => {
        const st = await fs.stat(path.join(this.dir, name));
        return { name, size: st.size, updatedAt: st.mtime.toISOString() };
      }),
    );
    return out.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  }

  async read(name: string): Promise<Buffer> {
    const p = this.safePath(name);
    try {
      return await fs.readFile(p);
    } catch {
      throw new NotFoundException(`no existe ${name}`);
    }
  }

  async write(name: string, data: Buffer): Promise<void> {
    const p = this.safePath(name);
    await this.ensureDir();
    await fs.writeFile(p, data);
  }
}
