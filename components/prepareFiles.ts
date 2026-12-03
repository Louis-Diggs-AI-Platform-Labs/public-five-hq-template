'use client';
// Turns picked/pasted/dropped files into what K.I.N. can read.
// Photos are resized on the device first (max 1600px), which keeps uploads small and fast
// and keeps the cost of K.I.N. "looking" at them low.
import { MAX_FILES, MAX_TEXT_CHARS, MAX_TOTAL_BYTES, kindOf } from '@/lib/files';

export interface PreparedFile {
  name: string;
  mime: string;
  data?: string; // base64 (images, PDFs)
  text?: string; // text files
  thumb?: string; // small preview for the chat (not uploaded)
  bytes: number;
}

const MAX_SIDE = 1600;

function readAsDataURL(f: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(r.error);
    r.readAsDataURL(f);
  });
}

async function shrinkImage(file: File): Promise<{ data: string; mime: string; thumb: string; bytes: number }> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(`${file.name}: this image format can’t be read here. Try a screenshot or a JPG/PNG.`);
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff'; // flatten transparency for JPEG
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  // Screenshots (PNG) stay sharp as PNG when that's still small; photos become JPEG.
  let url = canvas.toDataURL('image/jpeg', 0.85);
  let mime = 'image/jpeg';
  if (file.type === 'image/png') {
    const png = canvas.toDataURL('image/png');
    if (png.length < 1.6e6) {
      url = png;
      mime = 'image/png';
    }
  }
  const t = document.createElement('canvas');
  const ts = 120 / Math.max(w, h);
  t.width = Math.round(w * ts);
  t.height = Math.round(h * ts);
  t.getContext('2d')!.drawImage(canvas, 0, 0, t.width, t.height);
  const data = url.split(',')[1];
  return { data, mime, thumb: t.toDataURL('image/jpeg', 0.7), bytes: Math.floor((data.length * 3) / 4) };
}

export async function prepareFiles(list: File[], already: PreparedFile[] = []): Promise<PreparedFile[]> {
  if (already.length + list.length > MAX_FILES) throw new Error(`Attach up to ${MAX_FILES} files at a time.`);
  const out: PreparedFile[] = [];
  for (const file of list) {
    const type = file.type || (file.name.match(/\.(md|txt|csv)$/i) ? 'text/plain' : '');
    const isImage = type.startsWith('image/');
    const kind = isImage ? 'image' : kindOf(type);
    if (!kind) throw new Error(`${file.name}: use a photo/screenshot, PDF, or text file.`);
    if (kind === 'image') {
      const img = await shrinkImage(file);
      out.push({ name: file.name || 'photo.jpg', ...img });
    } else if (kind === 'pdf') {
      if (file.size > 3 * 1024 * 1024) throw new Error(`${file.name}: PDFs up to 3 MB. Try a screenshot of the important page instead.`);
      const data = (await readAsDataURL(file)).split(',')[1];
      out.push({ name: file.name, mime: 'application/pdf', data, bytes: file.size });
    } else {
      const text = (await file.text()).slice(0, MAX_TEXT_CHARS);
      out.push({ name: file.name, mime: type.startsWith('text/') ? type : 'text/plain', text, bytes: text.length });
    }
  }
  const total = [...already, ...out].reduce((s, f) => s + f.bytes, 0);
  if (total > MAX_TOTAL_BYTES) throw new Error('Those files are too big together (4 MB max). Send fewer or smaller files.');
  return out;
}
