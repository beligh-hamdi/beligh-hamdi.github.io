# SEO & AI Bot Discovery

## Bot & Search Files (`public/`)

| File | URL | Purpose |
| :--- | :--- | :--- |
| `public/robots.txt` | `https://beligh-hamdi.github.io/robots.txt` | Allows indexing across all routes and points crawlers to `sitemap.xml` and `llms.txt` |
| `public/sitemap.xml` | `https://beligh-hamdi.github.io/sitemap.xml` | XML sitemap listing `/`, `/blog`, `/contact`, and every `/blog/<slug>` article |
| `public/llms.txt` | `https://beligh-hamdi.github.io/llms.txt` | Structured Markdown overview following [llmstxt.org](https://llmstxt.org) for AI agents and LLMs |

## HTML Metadata (`index.html`)

- Canonical link (`https://beligh-hamdi.github.io/`)
- OpenGraph (`og:type`, `og:title`, `og:description`, `og:image`, `og:url`)
- Twitter Card (`twitter:card`, `twitter:site`, `twitter:title`, `twitter:description`, `twitter:image`)
- JSON-LD `schema.org/Person` block referencing LinkedIn, GitHub, Medium, and X/Twitter profiles

## Keeping Files in Sync

Whenever you add a new article file `src/data/posts/YYYY/MM/YYYY-MM-DD.json` (the file name is the publish date; `src/data/posts/index.json` holds the categories and content language):
1. Add its `<url>` entry to `public/sitemap.xml`.
2. Add a bullet link under **Published Articles** in `public/llms.txt`.
3. Run `npm run build` — `vite.config.ts` automatically emits `dist/blog/<slug>/index.html`.
