# Stock Metrics Documentation Setup

This project uses Docsify to create a comprehensive documentation site for stock market metrics and financial indicators.

## Features

-  **Comprehensive Documentation**: Covers all major stock market metrics
-  **Full-Text Search**: Find any metric quickly
-  **Responsive Design**: Works on all devices
-  **Modern UI**: Clean, professional interface
-  **Code Highlighting**: Syntax highlighting for formulas
-  **Cross-References**: Links between related metrics
-  **Pagination**: Easy navigation between pages

## Quick Start

### Prerequisites

- Node.js (v14 or higher)
- npm (v6 or higher)

### Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start development server:**
   ```bash
   npm run dev
   ```

3. **Open in browser:**
   Navigate to `http://localhost:3000`

### Available Scripts

- `npm start` - Start Docsify server on port 3000
- `npm run dev` - Start server with auto-open browser
- `npm run docs` - Alias for start command
- `npm run build` - Generate static site
- `npm run preview` - Preview on port 3001

## Project Structure

```
stock_metrics/
├── index.html              # Main Docsify configuration
├── README.md               # Homepage content
├── _sidebar.md             # Navigation sidebar
├── _navbar.md              # Top navigation
├── _404.md                 # 404 error page
├── .nojekyll               # GitHub Pages compatibility
├── package.json            # Dependencies and scripts
└── [metric-categories]/    # Documentation folders
    ├── [category]/
    │   └── [metric].md
    └── ...
```

## Documentation Categories

1. **Financial Ratios** - Liquidity, leverage, efficiency ratios
2. **Technical Indicators** - Chart analysis tools
3. **Valuation Metrics** - Price-based valuation methods
4. **Growth Metrics** - Historical and forward growth rates
5. **Balance Sheet Analysis** - Asset and liability analysis
6. **Income Statement Analysis** - Revenue and profitability
7. **Ownership & Holdings** - Shareholder structure
8. **Price & Volume Analysis** - Market behavior indicators
9. **Analyst Ratings** - Professional recommendations
10. **ETF Metrics** - Exchange-traded fund specific
11. **Futures & Options** - Derivatives analysis
12. **TickerTape Special** - Platform-specific metrics

## Adding New Metrics

1. **Create markdown file** in appropriate category folder
2. **Follow the template structure:**
   ```markdown
   # Metric Name
   
   ## Definition
   Brief description of the metric
   
   ## Formula
   ```
   Formula here
   ```
   
   ## Interpretation
   How to interpret the values
   
   ## Example
   Practical example with numbers
   
   ## Related Metrics
   - [Link to related metric](path/to/metric.md)
   ```

3. **Update sidebar** in `_sidebar.md`
4. **Test locally** with `npm run dev`

## Customization

### Themes
The site uses the Vue theme by default. To change themes, modify the CSS link in `index.html`:

```html
<link rel="stylesheet" href="//cdn.jsdelivr.net/npm/docsify@4/lib/themes/vue.css">
```

### Plugins
Current plugins enabled:
- Search functionality
- Code copying
- Tabs support
- Pagination
- Syntax highlighting

### Configuration
Modify `window.$docsify` object in `index.html` to customize:
- Site name and description
- Search settings
- Navigation behavior
- Plugin configurations

## Deployment

### GitHub Pages
1. Push code to GitHub repository
2. Enable GitHub Pages in repository settings
3. Select source branch (usually `main`)
4. Site will be available at `https://username.github.io/repository-name`

### Other Hosting
1. Run `npm run build` to generate static files
2. Upload generated files to any web server
3. Ensure `index.html` is in the root directory

## Contributing

1. Fork the repository
2. Create feature branch
3. Add or update metric documentation
4. Test locally with `npm run dev`
5. Submit pull request

## License

This project is open source and available under the [MIT License](LICENSE).

---

For questions or support, please open an issue in the repository.
