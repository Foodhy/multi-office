/** Cliente del backend NestJS de archivos (vía proxy /api de Vite). */

export interface FileEntry {
  name: string;
  size: number;
  updatedAt: string;
}

export async function listFiles(): Promise<FileEntry[]> {
  const r = await fetch('/api/files');
  if (!r.ok) throw new Error(`list falló: ${r.status}`);
  return r.json();
}

export async function readFile(name: string): Promise<Uint8Array> {
  const r = await fetch(`/api/files/${encodeURIComponent(name)}`);
  if (!r.ok) throw new Error(`read falló: ${r.status}`);
  return new Uint8Array(await r.arrayBuffer());
}

export async function writeFile(name: string, bytes: Uint8Array): Promise<void> {
  const r = await fetch(`/api/files/${encodeURIComponent(name)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/octet-stream' },
    body: bytes.slice().buffer as ArrayBuffer,
  });
  if (!r.ok) throw new Error(`write falló: ${r.status}`);
}
