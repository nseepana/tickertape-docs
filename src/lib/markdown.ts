import { marked } from 'marked';

marked.setOptions({ gfm: true, breaks: false });

export function slugify(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return slug || 'section';
}

export function plainText(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)]\([^)]*\)/g, '$1')
    .replace(/[*_~>#]/g, ' ')
    .replace(/\|/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function dek(text: string, max = 180): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1).replace(/\s+\S*$/, '');
  return `${cut}…`;
}

function escapeAttr(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

export function resolveHref(href: string, fromCategory: string): string {
  if (!href) return href;
  if (/^(https?:|mailto:|tel:)/i.test(href)) return href;
  if (href.startsWith('#')) return href;

  const hashAt = href.indexOf('#');
  const hash = hashAt >= 0 ? href.slice(hashAt) : '';
  let path = (hashAt >= 0 ? href.slice(0, hashAt) : href).split('?')[0];
  if (path.endsWith('.md')) path = path.slice(0, -3);
  if (path === 'README' || path === '/README') return `/${hash}`;
  if (path === 'SETUP' || path === '/SETUP') return `/setup${hash}`;
  if (!path || path === '.' || path === '/') return `/${hash}`;

  let resolved = path;
  if (!path.startsWith('/')) {
    const base = fromCategory ? `/${fromCategory}/` : '/';
    resolved = new URL(path, `http://local${base}`).pathname;
  }
  if (resolved.length > 1 && resolved.endsWith('/')) resolved = resolved.slice(0, -1);
  return resolved + hash;
}

export function renderMarkdown(md: string, fromCategory: string): string {
  const html = marked.parse(md.trim(), { async: false }) as string;
  return html.replace(/href="([^"]+)"/g, (_match, href: string) => {
    let decoded = href;
    try {
      decoded = decodeURI(href);
    } catch {
      decoded = href;
    }
    return `href="${escapeAttr(resolveHref(decoded, fromCategory))}"`;
  });
}
