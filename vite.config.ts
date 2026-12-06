import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = dirname(fileURLToPath(import.meta.url));

/**
 * Generates static HTML entrypoints for SPA routes (/blog, /contact, and every /blog/:slug)
 * by reading slugs directly from src/data/posts.json so GitHub Pages serves HTTP 200 directly.
 */
function githubPagesSpaRoutes(): Plugin {
  return {
    name: 'github-pages-spa-routes',
    closeBundle() {
      const distDir = resolve(rootDir, 'dist');
      const indexHtml = resolve(distDir, 'index.html');
      const postsJson = JSON.parse(
        readFileSync(resolve(rootDir, 'src/data/posts.json'), 'utf8'),
      ) as { posts: { slug: string }[] };

      const routes = ['blog', 'contact', ...postsJson.posts.map((p) => `blog/${p.slug}`)];

      for (const route of routes) {
        const targetDir = resolve(distDir, route);
        mkdirSync(targetDir, { recursive: true });
        copyFileSync(indexHtml, resolve(targetDir, 'index.html'));
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), githubPagesSpaRoutes()],
  base: '/',
});
