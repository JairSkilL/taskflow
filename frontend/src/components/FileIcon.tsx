import { KIND_LABEL, type FileKind } from '@/lib/files';

const EXT: Record<FileKind, string> = {
  pdf: 'PDF',
  image: 'IMG',
  doc: 'DOC',
  sheet: 'XLS',
  slides: 'PPT',
  text: 'TXT',
};

/** Ícono de documento con la extensión, coloreado por tipo de archivo */
export function FileIcon({ kind, size = 'sm' }: { kind: FileKind; size?: 'sm' | 'lg' }) {
  return (
    <span className={`file-icon file-${kind} file-icon-${size}`} title={KIND_LABEL[kind]} aria-hidden>
      {EXT[kind]}
    </span>
  );
}
