# Deployment Guide

This guide covers how to deploy the Stock Metrics Documentation to various platforms.

## Vercel Deployment

### Prerequisites
- Vercel account (free at [vercel.com](https://vercel.com))
- Git repository (GitHub, GitLab, or Bitbucket)

### Method 1: Vercel CLI (Recommended)

1. **Install Vercel CLI:**
   ```bash
   npm install -g vercel
   ```

2. **Login to Vercel:**
   ```bash
   vercel login
   ```

3. **Deploy from project directory:**
   ```bash
   # Deploy to preview
   npm run deploy:preview
   
   # Deploy to production
   npm run deploy
   ```

4. **Follow the prompts:**
   - Link to existing project or create new one
   - Choose deployment settings
   - Vercel will provide the deployment URL

### Method 2: GitHub Integration

1. **Push code to GitHub:**
   ```bash
   git add .
   git commit -m "Add Vercel deployment configuration"
   git push origin main
   ```

2. **Connect to Vercel:**
   - Go to [vercel.com](https://vercel.com)
   - Click "New Project"
   - Import your GitHub repository
   - Vercel will auto-detect the configuration

3. **Deploy:**
   - Vercel will automatically deploy on every push to main branch
   - Preview deployments for pull requests

### Configuration

The project includes `vercel.json` with optimized settings:
- Static file serving
- Proper caching headers
- SPA routing support

## GitHub Pages Deployment

### Prerequisites
- GitHub repository
- GitHub Pages enabled

### Steps

1. **Enable GitHub Pages:**
   - Go to repository Settings
   - Navigate to Pages section
   - Select source branch (main)
   - Choose folder (root)

2. **The site will be available at:**
   ```
   https://username.github.io/repository-name
   ```

## Netlify Deployment

### Method 1: Netlify CLI

1. **Install Netlify CLI:**
   ```bash
   npm install -g netlify-cli
   ```

2. **Login and deploy:**
   ```bash
   netlify login
   netlify deploy --prod --dir .
   ```

### Method 2: Drag & Drop

1. **Build the site:**
   ```bash
   npm run build
   ```

2. **Upload to Netlify:**
   - Go to [netlify.com](https://netlify.com)
   - Drag and drop the project folder
   - Configure custom domain if needed

## Environment Variables

No environment variables are required for basic deployment.

## Custom Domain

### Vercel
1. Go to project settings in Vercel dashboard
2. Navigate to Domains section
3. Add your custom domain
4. Configure DNS records as instructed

### GitHub Pages
1. Add `CNAME` file with your domain
2. Configure DNS to point to GitHub Pages
3. Enable HTTPS in repository settings

## Troubleshooting

### Common Issues

1. **404 errors on refresh:**
   - Ensure SPA routing is configured
   - Check `vercel.json` routes configuration

2. **Assets not loading:**
   - Verify file paths are correct
   - Check if files are included in deployment

3. **Search not working:**
   - Ensure all markdown files are deployed
   - Check Docsify search configuration

### Debug Commands

```bash
# Test locally
npm run dev

# Check build
npm run build

# Verify deployment
curl -I https://your-domain.vercel.app
```

## Performance Optimization

- Static files are cached for 1 year
- Images and assets are optimized
- CDN distribution for global access
- Gzip compression enabled

## Monitoring

- Vercel provides built-in analytics
- GitHub Pages shows deployment status
- Monitor uptime and performance

---

For more help, check the [Docsify documentation](https://docsify.js.org) or platform-specific guides.
