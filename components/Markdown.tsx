// Renders markdown (CONTEXT.md files and the docs folder). Raw HTML inside the
// markdown is shown as text, never executed, so shared users can't inject scripts.
import { Marked } from 'marked';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const md = new Marked({ gfm: true });
md.use({
  renderer: {
    html(token) {
      return esc(token.text);
    },
  },
  walkTokens(token) {
    if (token.type === 'link' && /^\s*javascript:/i.test(token.href)) token.href = '#';
  },
});

export default function Markdown({ source, className = '' }: { source: string; className?: string }) {
  const html = md.parse(source, { async: false }) as string;
  return <div className={`md ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}
