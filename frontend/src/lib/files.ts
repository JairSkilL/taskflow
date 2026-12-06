export const MAX_FILE_SIZE = 5 * 1024 * 1024;
export const MAX_ATTACHMENTS = 10;

/** Extensiones aceptadas (las mismas que valida el backend) */
export const ACCEPTED_FILES =
  '.pdf,.png,.jpg,.jpeg,.webp,.gif,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv';

const EXTENSIONS = ACCEPTED_FILES.split(',');

export type FileKind = 'image' | 'pdf' | 'doc' | 'sheet' | 'slides' | 'text';

export function fileKind(mimeOrName: string): FileKind {
  const v = mimeOrName.toLowerCase();
  if (v.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/.test(v)) return 'image';
  if (v.includes('pdf')) return 'pdf';
  if (v.includes('sheet') || v.includes('excel') || /\.(xlsx?|csv)$/.test(v) || v === 'text/csv') return 'sheet';
  if (v.includes('presentation') || v.includes('powerpoint') || /\.pptx?$/.test(v)) return 'slides';
  if (v.startsWith('text/') || v.endsWith('.txt')) return 'text';
  return 'doc';
}

export const KIND_LABEL: Record<FileKind, string> = {
  image: 'Imagen',
  pdf: 'PDF',
  doc: 'Documento',
  sheet: 'Hoja de cálculo',
  slides: 'Presentación',
  text: 'Texto',
};

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Valida un archivo antes de subirlo; devuelve un mensaje de error o null */
export function checkFile(file: File): string | null {
  const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
  if (!EXTENSIONS.includes(ext)) return `“${file.name}” no es un tipo permitido. Usa PDF, imágenes o documentos de Office.`;
  if (file.size > MAX_FILE_SIZE) return `“${file.name}” pesa más de 5 MB.`;
  return null;
}

/**
 * Reduce una imagen a un cuadrado de `size` px (recorte centrado) y la devuelve como JPEG en base64.
 * Se usa para la foto de perfil: queda liviana (~20-40 KB).
 */
export function imageToAvatar(file: File, size = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Elige una imagen (JPG, PNG o WebP)'));
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error('No se pudo procesar la imagen'));
        return;
      }
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No se pudo leer la imagen'));
    };
    img.src = url;
  });
}
