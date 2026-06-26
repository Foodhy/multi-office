import { useEffect, useMemo, useState } from 'react';
import { useDoc } from '../store/document';

/**
 * Renderiza una imagen embebida en `media[]` por su id. Convierte los bytes a un blob URL y lo
 * revoca al desmontar / cambiar, para no fugar memoria.
 */
export function MediaImage({
  mediaId,
  alt,
  className,
}: {
  mediaId: string;
  alt?: string;
  className?: string;
}) {
  const media = useDoc((s) => s.doc.media);
  const item = useMemo(() => media.find((m) => m.id === mediaId), [media, mediaId]);
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!item) {
      setUrl(null);
      return;
    }
    const blob = new Blob([item.data.slice().buffer], { type: item.mime });
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [item]);

  if (!item) return <div className="muted">[imagen no encontrada: {mediaId}]</div>;
  if (!url) return null;
  return <img src={url} alt={alt ?? ''} className={className} />;
}
