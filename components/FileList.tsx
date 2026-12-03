// Files saved in a category (photos, screenshots, PDFs, text). Opening one checks your access first.
import type { Attachment } from '@/lib/store/types';

function size(n: number) {
  return n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

export default function FileList({ files }: { files: Attachment[] }) {
  if (!files.length) return <p className="muted small">No files yet. Attach a photo, screenshot or PDF when you talk to K.I.N. (📎) and it’s saved here.</p>;
  return (
    <ul className="files">
      {files.map((f) => (
        <li key={f.id}>
          <span className="file-icon" aria-hidden>
            {f.mime.startsWith('image/') ? '🖼️' : f.mime === 'application/pdf' ? '📄' : '📝'}
          </span>
          <span className="file-body">
            <a href={`/api/files/${encodeURIComponent(f.id)}`} target="_blank" rel="noreferrer">
              {f.name}
            </a>
            {f.summary && <span className="muted small">{f.summary}</span>}
          </span>
          <span className="muted small file-meta">
            {new Date(f.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · {size(f.size)}
          </span>
        </li>
      ))}
    </ul>
  );
}
