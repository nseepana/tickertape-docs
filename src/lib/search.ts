export type SearchDoc = {
  title: string;
  href: string;
  categoryTitle: string;
  definition: string;
  formula: string;
  extra: string;
};

function tokens(value: string): string[] {
  const out = new Set<string>();
  const lowered = value.toLowerCase().replace(/&/g, ' and ');
  for (const part of lowered.split(/[^a-z0-9/]+/)) {
    if (!part) continue;
    if (part.includes('/')) {
      for (const bit of part.split('/')) {
        if (bit.length >= 2) out.add(bit);
      }
      const flat = part.replace(/\//g, '');
      if (flat.length >= 2) out.add(flat);
    } else if (part.length >= 2) {
      out.add(part);
    }
  }
  return [...out];
}

function hit(pool: string[], word: string): boolean {
  return pool.some((item) => item === word || (word.length >= 3 && item.startsWith(word)));
}

export function searchMetrics(docs: SearchDoc[], query: string, limit = 20): SearchDoc[] {
  const q = query.trim().toLowerCase().replace(/\s+/g, ' ');
  const qWords = tokens(q);
  if (!qWords.length) return [];

  const ranked: Array<{ doc: SearchDoc; score: number }> = [];
  for (const doc of docs) {
    const titleWords = tokens(doc.title);
    const slugWords = tokens(doc.href);
    const extraWords = tokens(doc.extra);
    const defWords = tokens(doc.definition);
    const formulaWords = tokens(doc.formula);
    const catWords = tokens(doc.categoryTitle);

    let titleHits = 0;
    let matched = 0;
    for (const word of qWords) {
      const inTitle = hit(titleWords, word) || hit(slugWords, word) || hit(extraWords, word);
      const inRest = hit(defWords, word) || hit(formulaWords, word) || hit(catWords, word);
      if (inTitle) {
        titleHits++;
        matched++;
      } else if (inRest) {
        matched++;
      }
    }
    if (matched < qWords.length) continue;

    let score = titleHits * 20;
    if (titleHits === qWords.length) score += 50;
    if (doc.title.toLowerCase() === q) score += 40;
    if (q.length >= 4 && doc.title.toLowerCase().startsWith(q)) score += 12;
    if (qWords.length === 1 && (titleWords[0] === qWords[0] || extraWords.includes(qWords[0]))) score += 8;
    score -= doc.title.length * 0.05;
    ranked.push({ doc, score });
  }

  ranked.sort((a, b) => b.score - a.score || a.doc.title.localeCompare(b.doc.title));
  return ranked.slice(0, limit).map((item) => item.doc);
}

export function assertSearchSamples(): void {
  const docs: SearchDoc[] = [
    {
      title: 'TTM PE Ratio',
      href: '/valuation/ttm_pe_ratio',
      categoryTitle: 'Valuation Metrics',
      definition: 'Current stock price divided by trailing twelve months earnings per share.',
      formula: 'Current Price / TTM EPS',
      extra: 'pe p/e price to earnings',
    },
    {
      title: 'Current Ratio',
      href: '/financial_ratios/current_ratio',
      categoryTitle: 'Financial Ratios',
      definition: 'Ability to pay short-term obligations with current assets.',
      formula: 'Current Assets / Current Liabilities',
      extra: 'liquidity',
    },
    {
      title: 'Earnings Per Share (EPS)',
      href: '/income_statement/earnings_per_share',
      categoryTitle: 'Income Statement Analysis',
      definition: 'Net income divided by number of outstanding shares.',
      formula: 'Net Income / Number of Shares',
      extra: 'eps',
    },
    {
      title: 'PE Premium vs Sector',
      href: '/valuation/pe_premium_vs_sector',
      categoryTitle: 'Valuation Metrics',
      definition: 'How the company P/E compares with the sector.',
      formula: '',
      extra: 'pe premium p/e',
    },
  ];
  const pe = searchMetrics(docs, 'pe');
  if (pe[0]?.href !== '/valuation/ttm_pe_ratio') {
    throw new Error(`search pe failed: ${pe.map((doc) => doc.title).join(', ')}`);
  }
  const current = searchMetrics(docs, 'current ratio');
  if (current[0]?.href !== '/financial_ratios/current_ratio') throw new Error('search current ratio failed');
  const eps = searchMetrics(docs, 'eps');
  if (eps[0]?.href !== '/income_statement/earnings_per_share') throw new Error('search eps failed');
  if (searchMetrics(docs, 'roe').length !== 0) throw new Error('search roe should be empty');
}
