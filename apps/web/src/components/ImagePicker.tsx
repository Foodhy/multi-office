import { useRef } from 'react';

/**
 * Botón que abre el selector de archivos y entrega los bytes + mime de la imagen elegida.
 * No toca el store directamente — el caller decide qué hacer (crear bloque image, etc.).
 */
export function ImagePicker({
  label,
  onPick,
}: {
  label: string;
  onPick: (mime: string, data: Uint8Array) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);

  return (
    <>
      <button onClick={() => ref.current?.click()}>{label}</button>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const data = new Uint8Array(await file.arrayBuffer());
          onPick(file.type || 'image/png', data);
          e.target.value = '';
        }}
      />
    </>
  );
}
