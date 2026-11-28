export type FormulaModel =
  | {
      type: 'fraction';
      source: string;
      lhs: string;
      numerator: string;
      denominator: string;
      suffix: string;
    }
  | {
      type: 'plain';
      source: string;
      text: string;
    };

function unwrap(expr: string): string {
  let s = expr.trim();
  while (s.startsWith('(') && s.endsWith(')')) {
    let depth = 0;
    let wrapsAll = true;
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '(') depth++;
      else if (s[i] === ')') depth--;
      if (depth === 0 && i < s.length - 1) {
        wrapsAll = false;
        break;
      }
    }
    if (!wrapsAll || depth !== 0) break;
    s = s.slice(1, -1).trim();
  }
  return s;
}

function findTopLevelSlash(expr: string): number | null {
  let depth = 0;
  let found: number | null = null;
  for (let i = 0; i < expr.length; i++) {
    const c = expr[i];
    if (c === '(') depth++;
    else if (c === ')') depth = Math.max(0, depth - 1);
    else if (
      c === '/' &&
      depth === 0 &&
      expr[i - 1] === ' ' &&
      expr[i + 1] === ' '
    ) {
      if (found != null) return null;
      found = i;
    }
  }
  return found;
}

export function parseFormula(raw: string): FormulaModel {
  const cleaned = raw
    .replace(/```[a-z]*\n?/gi, '')
    .replace(/```/g, '')
    .trim();
  const lines = cleaned
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length !== 1) {
    const text = lines.join('\n');
    return { type: 'plain', source: text, text };
  }

  const text = lines[0].replace(/\s+/g, ' ').trim();
  if (text.includes('^')) return { type: 'plain', source: text, text };

  let lhs = '';
  let expr = text;
  const eq = text.match(/^([A-Za-z][^/=]{0,80}?)\s*=\s*(.+)$/);
  if (eq && !eq[1].includes('(')) {
    lhs = eq[1].trim();
    expr = eq[2].trim();
  }

  let suffix = '';
  const suf = expr.match(/^(.*)\s(?:×|\*)\s(100|365)\s*$/);
  if (suf) {
    expr = suf[1].trim();
    suffix = `× ${suf[2]}`;
  }

  expr = unwrap(expr);
  if (expr.includes('^')) return { type: 'plain', source: text, text };

  const slash = findTopLevelSlash(expr);
  if (slash == null) return { type: 'plain', source: text, text };

  const numerator = unwrap(expr.slice(0, slash).trim());
  const denominator = unwrap(expr.slice(slash + 1).trim());
  if (!numerator || !denominator) return { type: 'plain', source: text, text };
  if (findTopLevelSlash(numerator) != null || findTopLevelSlash(denominator) != null) {
    return { type: 'plain', source: text, text };
  }

  return { type: 'fraction', source: text, lhs, numerator, denominator, suffix };
}

export function assertFormulaSamples(): void {
  const samples: Array<[string, FormulaModel['type']]> = [
    ['Current Price / TTM EPS', 'fraction'],
    ['((Current Revenue - Previous Revenue) / Previous Revenue) × 100', 'fraction'],
    ['((Final Price / Initial Price)^(1/5) - 1) × 100', 'plain'],
    ['Operating Cash Flow - Capital Expenditures', 'plain'],
    ['(Return - Risk-free Rate) / Standard Deviation', 'fraction'],
    ['Covariance(Stock, Market) / Variance(Market)', 'fraction'],
    ['DIO + DSO - DPO', 'plain'],
    ['Spot Price × (1 + Risk-free Rate × Time to Expiry)', 'plain'],
    ['Market Cap + Total Debt - Cash', 'plain'],
    ['Current Ratio = Current Assets / Current Liabilities', 'fraction'],
    ['Quick Ratio = (Current Assets - Inventory) / Current Liabilities', 'fraction'],
    ['(Average Inventory / COGS) × 365', 'fraction'],
    ['((52W High - Current Price) / 52W High) × 100', 'fraction'],
    ['(Annual Dividend per Share / Current Price) × 100', 'fraction'],
    ['((Company P/B - Sector P/B) / Sector P/B) × 100', 'fraction'],
  ];
  for (const [input, kind] of samples) {
    const got = parseFormula(input);
    if (got.type !== kind) {
      throw new Error(`Expected ${kind} for "${input}", got ${got.type}`);
    }
    if (got.type === 'fraction' && (!got.numerator || !got.denominator)) {
      throw new Error(`Empty fraction for "${input}"`);
    }
  }
  const pb = parseFormula('((Company P/B - Sector P/B) / Sector P/B) × 100');
  if (pb.type !== 'fraction' || pb.numerator !== 'Company P/B - Sector P/B' || pb.denominator !== 'Sector P/B') {
    throw new Error(`P/B premium parsed wrong: ${JSON.stringify(pb)}`);
  }
}
