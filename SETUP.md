# Editing this guide

Metric pages are Markdown files. The site reads them at build time and renders a definition, formula, example, and interpretation when those sections exist. Anything else in the file is kept below the summary.

## Run it

```bash
npm install
npm run dev
```

The dev server is http://localhost:3000. `npm run build` writes the static site to `dist/`. `npm run preview` serves that build. `npm run check` builds and verifies every metric page, internal link, and the home page.

## Add a metric

1. Create `category/metric_name.md`.
2. Start with a title, then definition, formula, and example:

```markdown
# Metric name

**Definition**: One or two sentences.

**Formula**: Numerator / Denominator

**Example**: A worked example in ₹ crore.

**Interpretation**: The rule of thumb, if there is one.
```

Longer pages can use `## Definition`, `## Formula`, `## Example`, and `## Interpretation` headings. Further headings (components, limitations, and so on) render as the rest of the article.

3. Add the page to `_sidebar.md` in the position it should occupy. A file that is not listed still appears, at the end of its category.
4. Check the page at `/category/metric_name`.

## URLs

- `/valuation/ttm_pe_ratio` is the page.
- `/valuation/ttm_pe_ratio.md` redirects to that page.
- `/#/valuation/ttm_pe_ratio` (the old Docsify hash) redirects in the browser.
- `/README` redirects home. `/SETUP` redirects here.
