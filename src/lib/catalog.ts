import fs from 'node:fs';
import path from 'node:path';
import { assertFormulaSamples, parseFormula, type FormulaModel } from './formula';
import { dek, plainText, renderMarkdown, slugify } from './markdown';
import { assertSearchSamples, type SearchDoc } from './search';

const ROOT = process.cwd();
const IGNORE = new Set(['node_modules', 'dist', 'src', 'public', '.git', '.astro', 'scripts']);

const ALIASES: Record<string, string> = {
  'valuation/ttm_pe_ratio': 'pe p/e price to earnings price earnings',
  'valuation/forward_pe_ratio': 'forward pe p/e',
  'valuation/ps_ratio': 'ps p/s price to sales',
  'valuation/price_sales': 'ps p/s price to sales',
  'valuation/forward_ps_ratio': 'forward ps p/s',
  'valuation/pb_premium_vs_sector': 'pb p/b price to book',
  'valuation/pe_premium_vs_sector': 'pe premium p/e',
  'valuation/ps_premium_vs_sector': 'ps premium p/s',
  'valuation/ev_ebitda_ratio': 'ev/ebitda enterprise multiple',
  'valuation/ev_ebit_ratio': 'ev/ebit',
  'valuation/ev_revenue_ratio': 'ev/sales ev revenue',
  'valuation/ev_free_cash_flow': 'ev/fcf',
  'valuation/price_cfo': 'p/cfo price to cash flow',
  'valuation/price_free_cash_flow': 'p/fcf',
  'valuation/enterprise_value': 'ev',
  'valuation/dividend_yield': 'yield dividend',
  'valuation/dividend_yield_vs_sector': 'yield dividend',
  'income_statement/earnings_per_share': 'eps',
  'income_statement/ebitda': 'operating profit',
  'income_statement/pbt': 'profit before tax',
  'income_statement/pbit': 'pbit ebit',
  'income_statement/payout_ratio': 'dividend payout',
  'income_statement/dividend_per_share': 'dps',
  'balance_sheet/free_cash_flow': 'fcf',
  'balance_sheet/operating_cash_flow': 'ocf cfo cash flow',
  'balance_sheet/book_value': 'bvps book value per share',
  'financial_ratios/debt_to_equity': 'd/e leverage gearing',
  'financial_ratios/long_term_debt_to_equity': 'd/e long term',
  'financial_ratios/current_ratio': 'liquidity',
  'financial_ratios/quick_ratio': 'acid test liquidity',
  'technical_indicators/rsi': 'relative strength overbought oversold',
  'technical_indicators/macd': 'moving average convergence divergence',
  'technical_indicators/vwap': 'volume weighted average price',
  'ownership/foreign_institutional_holding': 'fii fpi',
  'ownership/domestic_institutional_holding': 'dii',
  'price_volume/5y_cagr': 'cagr',
  'futures_options/put_call_ratio': 'pcr',
  'etf_metrics/expense_ratio': 'ter',
};

export type BodySection = {
  title: string;
  id: string;
  html: string;
};

export type Metric = {
  category: string;
  categoryTitle: string;
  slug: string;
  title: string;
  href: string;
  plainDefinition: string;
  definitionHtml: string | null;
  formula: FormulaModel | null;
  exampleHtml: string | null;
  interpretationHtml: string | null;
  body: BodySection[];
  prev: { href: string; title: string } | null;
  next: { href: string; title: string } | null;
};

export type Category = {
  id: string;
  title: string;
  href: string;
  metrics: Metric[];
};

export type Catalog = {
  categories: Category[];
  metrics: Metric[];
  searchDocs: SearchDoc[];
};

type ParsedSection = { title: string; markdown: string };

function cleanRaw(md: string): string {
  return md
    .replace(/\r\n/g, '\n')
    .replace(/\n+---\s*\n+\*Last updated:\s*\{\{date\}\}\*\s*$/i, '')
    .replace(/\n+\*Last updated:\s*\{\{date\}\}\*\s*$/i, '')
    .trim();
}

function cardKind(title: string): 'definition' | 'formula' | 'example' | 'interpretation' | null {
  const key = title.toLowerCase().replace(/[^a-z]/g, '');
  if (key === 'definition' || key === 'formula' || key === 'example' || key === 'interpretation') return key;
  return null;
}

function parseSections(rest: string): ParsedSection[] {
  const heading = /^##\s+(.+)\s*$/gm;
  const headings = [...rest.matchAll(heading)];
  if (headings.length) {
    const sections: ParsedSection[] = [];
    const preamble = rest.slice(0, headings[0].index).trim();
    if (preamble) sections.push({ title: 'Notes', markdown: preamble });
    headings.forEach((match, index) => {
      const start = (match.index ?? 0) + match[0].length;
      const end = index + 1 < headings.length ? (headings[index + 1].index ?? rest.length) : rest.length;
      sections.push({ title: match[1].trim(), markdown: rest.slice(start, end).trim() });
    });
    return sections;
  }

  const label = /(?:^|\n)\*\*([^*\n]+)\*\*:?[ \t]*/g;
  const labels = [...rest.matchAll(label)];
  if (!labels.length) {
    return rest.trim() ? [{ title: 'Notes', markdown: rest.trim() }] : [];
  }

  const sections: ParsedSection[] = [];
  const preamble = rest.slice(0, labels[0].index).trim();
  if (preamble) sections.push({ title: 'Notes', markdown: preamble });
  labels.forEach((match, index) => {
    const start = (match.index ?? 0) + match[0].length;
    const end = index + 1 < labels.length ? (labels[index + 1].index ?? rest.length) : rest.length;
    sections.push({
      title: match[1].replace(/:$/, '').trim(),
      markdown: rest.slice(start, end).trim(),
    });
  });
  return sections;
}

function readSidebar(): { titles: Map<string, string>; order: Map<string, number> } {
  const titles = new Map<string, string>();
  const order = new Map<string, number>();
  const sidebarPath = path.join(ROOT, '_sidebar.md');
  if (!fs.existsSync(sidebarPath)) return { titles, order };
  let current = '';
  let n = 0;
  for (const line of fs.readFileSync(sidebarPath, 'utf8').split('\n')) {
    const heading = line.match(/^##\s+(.+)/);
    if (heading) {
      current = heading[1].trim();
      continue;
    }
    const link = line.match(/\[[^\]]*]\(([^)]+\.md)\)/);
    if (!link || !current) continue;
    const rel = link[1].replace(/^\//, '');
    const parts = rel.split('/');
    if (parts.length !== 2) continue;
    const id = parts[0];
    const slug = parts[1].replace(/\.md$/, '');
    if (!titles.has(id)) titles.set(id, current);
    order.set(`${id}/${slug}`, n++);
  }
  return { titles, order };
}

function titleFromId(id: string): string {
  return id.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

function load(): Catalog {
  assertFormulaSamples();
  assertSearchSamples();
  const { titles, order } = readSidebar();
  const metrics: Metric[] = [];

  for (const entry of fs.readdirSync(ROOT, { withFileTypes: true })) {
    if (!entry.isDirectory() || IGNORE.has(entry.name) || entry.name.startsWith('.')) continue;
    const dir = path.join(ROOT, entry.name);
    for (const file of fs.readdirSync(dir)) {
      if (!file.endsWith('.md') || file.startsWith('_')) continue;
      const slug = file.slice(0, -3);
      const raw = cleanRaw(fs.readFileSync(path.join(dir, file), 'utf8'));
      const titleMatch = raw.match(/^#\s+(.+)\s*$/m);
      const title = titleMatch?.[1]?.trim() || titleFromId(slug);
      const rest = raw.replace(/^#\s+.+\n*/, '');
      const sections = parseSections(rest);
      const bucket: Record<string, string> = {};
      const body: BodySection[] = [];
      const usedIds = new Set<string>();
      for (const section of sections) {
        const kind = cardKind(section.title);
        if (kind) {
          bucket[kind] = section.markdown;
          continue;
        }
        let id = slugify(section.title);
        if (usedIds.has(id)) id = `${id}-2`;
        usedIds.add(id);
        body.push({
          title: section.title,
          id,
          html: renderMarkdown(section.markdown, entry.name),
        });
      }

      const formula = bucket.formula ? parseFormula(bucket.formula) : null;
      metrics.push({
        category: entry.name,
        categoryTitle: titles.get(entry.name) || titleFromId(entry.name),
        slug,
        title,
        href: `/${entry.name}/${slug}`,
        plainDefinition: plainText(bucket.definition || ''),
        definitionHtml: bucket.definition ? renderMarkdown(bucket.definition, entry.name) : null,
        formula,
        exampleHtml: bucket.example ? renderMarkdown(bucket.example, entry.name) : null,
        interpretationHtml: bucket.interpretation ? renderMarkdown(bucket.interpretation, entry.name) : null,
        body,
        prev: null,
        next: null,
      });
    }
  }

  metrics.sort((a, b) => {
    const ao = order.get(`${a.category}/${a.slug}`) ?? 10000;
    const bo = order.get(`${b.category}/${b.slug}`) ?? 10000;
    return ao - bo || a.title.localeCompare(b.title);
  });

  const byCategory = new Map<string, Metric[]>();
  for (const metric of metrics) {
    const list = byCategory.get(metric.category) ?? [];
    list.push(metric);
    byCategory.set(metric.category, list);
  }

  for (const list of byCategory.values()) {
    list.forEach((metric, index) => {
      const prev = list[index - 1];
      const next = list[index + 1];
      metric.prev = prev ? { href: prev.href, title: prev.title } : null;
      metric.next = next ? { href: next.href, title: next.title } : null;
    });
  }

  const categoryOrder = [...titles.keys()];
  for (const id of byCategory.keys()) {
    if (!categoryOrder.includes(id)) categoryOrder.push(id);
  }

  const categories: Category[] = categoryOrder
    .filter((id) => byCategory.has(id))
    .map((id) => ({
      id,
      title: titles.get(id) || titleFromId(id),
      href: `/${id}`,
      metrics: byCategory.get(id) ?? [],
    }));

  for (const metric of metrics) {
    if (metric.formula?.type === 'plain' && metric.formula.source.includes(' / ') && !metric.formula.source.includes('^')) {
      throw new Error(`Unparsed fraction in ${metric.href}: ${metric.formula.source}`);
    }
  }

  const searchDocs: SearchDoc[] = metrics.map((metric) => ({
    title: metric.title,
    href: metric.href,
    categoryTitle: metric.categoryTitle,
    definition: dek(metric.plainDefinition, 180),
    formula: metric.formula?.source ?? '',
    extra: ALIASES[`${metric.category}/${metric.slug}`] ?? '',
  }));

  return { categories, metrics, searchDocs };
}

let cached: Catalog | null = null;

export function getCatalog(): Catalog {
  if (!cached) cached = load();
  return cached;
}

export function getMetric(category: string, slug: string): Metric {
  const metric = getCatalog().metrics.find((item) => item.category === category && item.slug === slug);
  if (!metric) throw new Error(`Missing metric ${category}/${slug}`);
  return metric;
}

export function getCategory(id: string): Category {
  const category = getCatalog().categories.find((item) => item.id === id);
  if (!category) throw new Error(`Missing category ${id}`);
  return category;
}
