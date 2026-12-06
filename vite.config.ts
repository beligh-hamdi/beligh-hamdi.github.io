import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { copyFileSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = dirname(fileURLToPath(import.meta.url));

/**
 * Generates static HTML entrypoints for SPA routes (/blog, /contact, and every /blog/:slug)
 * by reading slugs from the one-file-per-article tree src/data/posts/YYYY/MM/ so GitHub Pages serves HTTP 200 directly.
 */
function githubPagesSpaRoutes(): Plugin {
  return {
    name: 'github-pages-spa-routes',
    closeBundle() {
      const distDir = resolve(rootDir, 'dist');
      const indexHtml = resolve(distDir, 'index.html');
      const postsDir = resolve(rootDir, 'src/data/posts');
      const articleSlugs = readdirSync(postsDir, { recursive: true, encoding: 'utf8' })
        .filter((file) => /(^|[\\/])\d{4}-\d{2}-\d{2}\.json$/.test(file))
        .map((file) => (JSON.parse(readFileSync(resolve(postsDir, file), 'utf8')) as { slug: string }).slug);

      const routes = ['blog', 'contact', ...articleSlugs.map((slug) => `blog/${slug}`)];

      for (const route of routes) {
        const targetDir = resolve(distDir, route);
        mkdirSync(targetDir, { recursive: true });
        copyFileSync(indexHtml, resolve(targetDir, 'index.html'));
      }
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'favicon.svg',
        'robots.txt',
        'llms.txt',
        'sitemap.xml',
        'icons/apple-touch-icon.png',
        'icons/pwa-192x192.png',
        'icons/pwa-512x512.png',
        'icons/pwa-maskable-512x512.png',
      ],
      manifest: {
        name: 'Beligh Hamdi — Principal & Lead Full-Stack Developer',
        short_name: 'Beligh Hamdi',
        description:
          'Personal profile, portfolio, and technical blog of Beligh Hamdi — Java, Spring Boot, Angular, React, Material Design 3, and AI tooling.',
        theme_color: '#4f46e5',
        background_color: '#fbf8ff',
        display: 'standalone',
        scope: '/',
        start_url: '/',
        lang: 'en',
        icons: [
          {
            src: '/icons/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
        shortcuts: [
          {
            name: 'Home',
            short_name: 'Home',
            url: '/',
            icons: [{ src: '/icons/pwa-192x192.png', sizes: '192x192' }],
          },
          {
            name: 'Blog',
            short_name: 'Blog',
            url: '/blog',
            icons: [{ src: '/icons/pwa-192x192.png', sizes: '192x192' }],
          },
          {
            name: 'Contact',
            short_name: 'Contact',
            url: '/contact',
            icons: [{ src: '/icons/pwa-192x192.png', sizes: '192x192' }],
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,json,txt,xml}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/(robots\.txt|llms\.txt|sitemap\.xml)/],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'google-fonts-stylesheets',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-webfonts',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /^https:\/\/avatars\.githubusercontent\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'github-avatars',
              expiration: { maxEntries: 5, maxAgeSeconds: 60 * 60 * 24 * 7 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
    githubPagesSpaRoutes(),
  ],
  base: '/',
});
