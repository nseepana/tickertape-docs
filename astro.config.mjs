import { defineConfig } from 'astro/config';
import fs from 'node:fs';
import path from 'node:path';

const IGNORE = new Set(['node_modules', 'dist', 'src', 'public', '.git', '.astro', 'scripts']);

function redirectMarkdown(req, res, next) {
  const raw = req.url || '/';
  const q = raw.indexOf('?');
  const pathOnly = decodeURIComponent(q >= 0 ? raw.slice(0, q) : raw);
  const search = q >= 0 ? raw.slice(q) : '';
  let dest = null;
  if (pathOnly === '/README' || pathOnly === '/README.md') dest = '/';
  else if (pathOnly === '/SETUP' || pathOnly === '/SETUP.md') dest = '/setup';
  else if (pathOnly.endsWith('.md')) dest = pathOnly.slice(0, -3) || '/';
  if (dest) {
    res.statusCode = 308;
    res.setHeader('Location', dest + search);
    res.end();
    return;
  }
  next();
}

function mdRedirects() {
  const redirects = {
    '/README': '/',
    '/README.md': '/',
  };
  for (const entry of fs.readdirSync(process.cwd(), { withFileTypes: true })) {
    if (!entry.isDirectory() || IGNORE.has(entry.name) || entry.name.startsWith('.')) continue;
    const dir = path.join(process.cwd(), entry.name);
    for (const file of fs.readdirSync(dir)) {
      if (!file.endsWith('.md')) continue;
      const slug = file.slice(0, -3);
      redirects[`/${entry.name}/${slug}.md`] = `/${entry.name}/${slug}`;
    }
  }
  return redirects;
}

export default defineConfig({
  site: 'https://tickertape-docs.vercel.app',
  trailingSlash: 'never',
  redirects: mdRedirects(),
  vite: {
    plugins: [
      {
        name: 'legacy-md-redirects',
        configureServer(server) {
          server.middlewares.use(redirectMarkdown);
        },
        configurePreviewServer(server) {
          server.middlewares.use(redirectMarkdown);
        },
      },
    ],
  },
});
