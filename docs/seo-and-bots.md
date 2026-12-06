# SEO & AI Bot Discovery

## Bot & Search Files (`public/`)

| File | URL | Purpose |
| :--- | :--- | :--- |
| `public/robots.txt` | `https://beligh-hamdi.github.io/robots.txt` | Explicit groups for search/citation bots (OAI-SearchBot, PerplexityBot, Claude-SearchBot…) and training bots (GPTBot, ClaudeBot, Google-Extended, CCBot), all currently allowed; switch a group to `Disallow: /` to opt out. Points to `sitemap.xml` |
| `public/sitemap.xml` | `https://beligh-hamdi.github.io/sitemap.xml` | XML sitemap listing `/`, `/blog/`, `/contact/`, and every `/blog/<slug>/` article (trailing slash = the canonical 200 URL; the slashless form answers 301 on GitHub Pages) |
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

## Pre-rendered pages & JSON-LD

`scripts/prerender.ts` (called from the `githubPagesSpaRoutes` plugin in `vite.config.ts`) writes one static `index.html` per route at build time with its own `<title>`, description, canonical (trailing slash), Open Graph tags, an embedded JSON-LD `@graph` (Person, WebSite, Blog, BlogPosting, ContactPage linked by `@id`, Person `sameAs` from `profile.json`) and the page/article text inside `#root` for crawlers without JavaScript. The email is only in the Person node of `/contact/`, where it is visible. The prerendered markup is hidden once JavaScript runs (`html.js [data-prerendered]`).
