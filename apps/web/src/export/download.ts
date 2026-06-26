/** Dispara la descarga de un Blob con el nombre dado. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Nombre base (sin extensión) a partir del título del documento. */
export function baseName(title: string): string {
  return title.trim().replace(/[^\w\sáéíóúñ-]/gi, '').replace(/\s+/g, '_') || 'documento';
}
