import type { Category, Metric } from './catalog';

const DIVIDENDS = new Set([
  'valuation/dividend_yield',
  'valuation/dividend_yield_vs_sector',
  'income_statement/dividend_per_share',
  'income_statement/payout_ratio',
  'growth/3y_historical_dividend_growth',
]);

export function isDividend(metric: Metric): boolean {
  return DIVIDENDS.has(`${metric.category}/${metric.slug}`);
}

export type QuestionGroup = {
  id: string;
  index: string;
  title: string;
  summary: string;
  metrics: Metric[];
};

export function questionGroups(metrics: Metric[]): QuestionGroup[] {
  const groups: Array<Omit<QuestionGroup, 'metrics' | 'index'> & { pick: (metric: Metric) => boolean }> = [
    {
      id: 'q-cheap',
      title: 'Is it cheap?',
      summary: 'What you pay for earnings, sales, and cash flow, and how that compares with the sector.',
      pick: (metric) => metric.category === 'valuation' && !isDividend(metric),
    },
    {
      id: 'q-profitable',
      title: 'Is it profitable?',
      summary: 'Revenue, costs, and the profit left for shareholders.',
      pick: (metric) => metric.category === 'income_statement' && !isDividend(metric),
    },
    {
      id: 'q-growing',
      title: 'Is it growing?',
      summary: 'How fast revenue, earnings, and cash flow have grown, and what analysts expect next.',
      pick: (metric) => metric.category === 'growth' && !isDividend(metric),
    },
    {
      id: 'q-safe',
      title: 'Is it financially safe?',
      summary: 'Liquidity, leverage, cash, and the assets and obligations on the balance sheet.',
      pick: (metric) => metric.category === 'financial_ratios' || metric.category === 'balance_sheet',
    },
    {
      id: 'q-owners',
      title: 'Who owns it?',
      summary: 'Promoters, institutions, pledges, and who has been buying.',
      pick: (metric) => metric.category === 'ownership',
    },
    {
      id: 'q-dividends',
      title: 'Does it pay a dividend?',
      summary: 'Yield, payout, and whether the dividend has been growing.',
      pick: (metric) => isDividend(metric),
    },
  ];

  return groups.map((group, i) => ({
    id: group.id,
    index: String(i + 1).padStart(2, '0'),
    title: group.title,
    summary: group.summary,
    metrics: metrics.filter(group.pick),
  }));
}

const COVERED = new Set([
  'valuation',
  'income_statement',
  'growth',
  'financial_ratios',
  'balance_sheet',
  'ownership',
]);

export function moreCategories(categories: Category[]): Category[] {
  return categories.filter((category) => !COVERED.has(category.id));
}

export const categoryBlurbs: Record<string, string> = {
  financial_ratios: 'Liquidity, leverage, coverage, and how efficiently the business turns assets into sales.',
  technical_indicators: 'Chart tools for trend, momentum, and risk. These describe the price, not the business.',
  valuation: 'What the market pays for earnings, sales, and cash flow, including sector premiums and dividend yield.',
  growth: 'Historical and forward growth in revenue, earnings, cash flow, and dividends.',
  balance_sheet: 'What the company owns, what it owes, and the cash it generates.',
  income_statement: 'Revenue, costs, profit, and the dividend that comes out of earnings.',
  ownership: 'Promoters, institutions, pledges, bulk deals, and insider trades.',
  price_volume: 'Returns, volume, and where the price sits against its 52-week range.',
  analyst_ratings: 'How many analysts cover the stock, and how much upside they see.',
  etf_metrics: 'What an ETF costs, and how tightly it follows its index.',
  futures_options: 'Futures pricing, basis, open interest, and the put-call balance.',
  tickertape_special: 'Composite ranks Tickertape builds from fundamentals and price.',
};
