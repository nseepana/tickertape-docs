import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const dist = path.join(root, 'dist');
const errors = [];

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}

if (!fs.existsSync(dist)) {
  console.error('dist/ is missing. Run astro build first.');
  process.exit(1);
}

const files = walk(dist);
const htmlFiles = files.filter((file) => file.endsWith('.html'));
const routes = new Set();

for (const file of htmlFiles) {
  let rel = path.relative(dist, file).split(path.sep).join('/');
  if (rel.endsWith('/index.html')) rel = rel.slice(0, -'/index.html'.length);
  else if (rel.endsWith('.html')) rel = rel.slice(0, -'.html'.length);
  if (rel === 'index' || rel === '') rel = '';
  routes.add('/' + rel);
}

const ignoreDirs = new Set(['node_modules', 'dist', 'src', 'public', '.git', '.astro', 'scripts']);
const metrics = [];
for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
  if (!entry.isDirectory() || ignoreDirs.has(entry.name) || entry.name.startsWith('.')) continue;
  for (const file of fs.readdirSync(path.join(root, entry.name))) {
    if (file.endsWith('.md')) metrics.push(`${entry.name}/${file.slice(0, -3)}`);
  }
}

if (metrics.length < 100) errors.push(`expected at least 100 metrics, found ${metrics.length}`);

for (const id of metrics) {
  const htmlPath = path.join(dist, id, 'index.html');
  if (!fs.existsSync(htmlPath)) {
    errors.push(`missing page for ${id}`);
    continue;
  }
  const html = fs.readFileSync(htmlPath, 'utf8');
  const source = fs.readFileSync(path.join(root, `${id}.md`), 'utf8');
  if (!html.includes(`/${id}`)) errors.push(`${id} html does not mention its path`);
  const hasDefinition = /\*\*Definition\*\*|## Definition/.test(source);
  const hasFormula = /\*\*Formula\*\*|## Formula/.test(source);
  const hasExample = /\*\*Example\*\*|## Example/.test(source);
  if (hasDefinition && !/>Definition</.test(html)) errors.push(`${id} missing Definition label`);
  if (hasFormula && !html.includes('data-formula-type')) errors.push(`${id} missing formula block`);
  if (hasExample && !/>Example</.test(html)) errors.push(`${id} missing Example label`);
}

const home = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
for (const phrase of ['Is it cheap?', 'Is it profitable?', 'Is it growing?', 'Is it financially safe?', 'Who owns it?', 'Does it pay a dividend?']) {
  if (!home.includes(phrase)) errors.push(`home missing "${phrase}"`);
}
if (!home.includes('location.hash')) errors.push('home missing hash redirect');
if (!home.includes('data-theme')) errors.push('home missing theme bootstrap');

const notFound = htmlFiles.map((file) => fs.readFileSync(file, 'utf8')).find((html) => html.includes('That page is not in the guide'));
if (!notFound) errors.push('404 page missing');
else if (notFound.includes('return_on_equity')) errors.push('404 still links to return_on_equity');

const bundled = files.filter((file) => file.endsWith('.css') || file.endsWith('.js')).map((file) => fs.readFileSync(file, 'utf8')).join('\n');
if (!bundled.includes('data-theme')) errors.push('built assets missing theme styles or script');

const site = 'https://tickertape-docs.vercel.app';
for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8');
  if (html.includes('return_on_equity') || html.includes('cash_ratio')) {
    errors.push(`${path.relative(dist, file)} contains a removed broken link`);
  }
  const hrefs = html.match(/href="([^"]+)"/g) || [];
  for (const raw of hrefs) {
    let href = raw.slice(6, -1);
    if (href.startsWith(site)) href = new URL(href).pathname;
    if (/^(https?:|mailto:|tel:)/.test(href)) continue;
    const [pathOnly] = href.split('#');
    const bare = pathOnly.split('?')[0];
    if (!bare || bare.startsWith('#')) continue;
    if (bare.startsWith('/_astro/') || bare === '/favicon.svg') {
      const asset = path.join(dist, bare.replace(/^\//, ''));
      if (!fs.existsSync(asset)) errors.push(`${path.relative(dist, file)} missing asset ${bare}`);
      continue;
    }
    if (!routes.has(bare)) errors.push(`${path.relative(dist, file)} broken href ${bare}`);
  }
}

if (!routes.has('/search')) errors.push('missing /search');
if (!routes.has('/setup')) errors.push('missing /setup');
if (!routes.has('/valuation/ttm_pe_ratio')) errors.push('missing TTM PE page');

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

console.log(`ok: ${metrics.length} metrics, ${htmlFiles.length} html files, ${routes.size} routes`);
