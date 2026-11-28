# Tickertape Docs

Reference for Indian stock-fundamental metrics: a definition, the formula, and a rupee-crore example.

The site is a static [Astro](https://astro.build) app. Each metric is a Markdown file in its category folder. Sidebar order follows `_sidebar.md`. Pages are served at `/<category>/<slug>`, and the old Docsify hash URLs (`/#/valuation/ttm_pe_ratio`) redirect there.

```bash
npm install
npm run dev
```

Open http://localhost:3000. `npm run build` writes `dist/`, which Vercel deploys. See [SETUP.md](SETUP.md) for adding a metric.
