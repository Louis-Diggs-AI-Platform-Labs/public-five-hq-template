// Rules for attachments, shared by the browser and the server.
export const MAX_FILES = 4;
export const MAX_TOTAL_BYTES = 4 * 1024 * 1024; // Vercel functions accept ~4.5 MB per request
export const MAX_TEXT_CHARS = 60_000;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
export const DOC_TYPES = ['application/pdf'];
export const TEXT_TYPES = ['text/plain', 'text/markdown', 'text/csv'];

export function kindOf(mime: string): 'image' | 'pdf' | 'text' | null {
  if (IMAGE_TYPES.includes(mime)) return 'image';
  if (DOC_TYPES.includes(mime)) return 'pdf';
  if (TEXT_TYPES.includes(mime) || mime.startsWith('text/')) return 'text';
  return null;
}

/** Safe file name for storage: letters, numbers, dot, dash, underscore. */
export function safeName(name: string) {
  const cleaned = name.normalize('NFKD').replace(/[^\w.-]+/g, '_').replace(/^\.+/, '').slice(-80);
  return cleaned || 'file';
}
