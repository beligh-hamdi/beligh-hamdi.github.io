# Deployment (GitHub Actions & GitHub Pages)

The site deploys automatically from the `main` branch using `.github/workflows/deploy.yml`.

## Pipeline Overview

1. **Trigger**: Push to `main` or manual `workflow_dispatch` in GitHub Actions.
2. **Build Job**:
   - Checks out repository (`actions/checkout@v4`)
   - Sets up Node.js 22 with npm cache (`actions/setup-node@v4`)
   - Runs `npm ci` and `npm run build` (`tsc -b && vite build`)
   - Uploads `./dist` as a Pages artifact (`actions/upload-pages-artifact@v3`)
3. **Deploy Job**:
   - Publishes the artifact to the `github-pages` environment (`actions/deploy-pages@v4`)

## Repository Settings

- **Settings → Pages → Build and deployment → Source** must be set to **GitHub Actions**.
- Ensure no separate repository (such as `beligh-hamdi/blog`) has GitHub Pages enabled on a conflicting path (`/blog`).

## Scheduled articles

An article whose file name date (YYYY-MM-DD) is after today is hidden in the browser until that date (`src/data/posts/posts.ts` compares it with the visitor's current date). This is a frontend-only check: no workflow change, and the pre-rendered page, sitemap and llms.txt entries are not filtered.
