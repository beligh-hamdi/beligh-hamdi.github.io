import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { prerenderRoutes } from './scripts/prerender';

const rootDir = dirname(fileURLToPath(import.meta.url));

/**
 * Pre-renders static HTML entrypoints for SPA routes (/, /about, /blog, /contact and every /blog/:slug)
 * with per-page head tags, JSON-LD and article text — see scripts/prerender.ts.
 */
function githubPagesSpaRoutes(): Plugin {
  return {
    name: 'github-pages-spa-routes',
    apply: 'build',
    closeBundle() {
      prerenderRoutes(rootDir);
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // The app registers the worker itself (src/main.tsx) so it can check for new versions and reload.
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: [
        'favicon.svg',
        'favicon.ico',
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
        // Do not precache the assistant runtime: most visitors never use it.
        globIgnores: ['assets/litert-*.js', 'assets/ort-*.js'],
        // A new worker takes over at once and drops the caches of the old build.
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/(robots\.txt|llms\.txt|sitemap\.xml)/],
        runtimeCaching: [
          {
            // The WebAssembly runtime of the Laya tool: cached after first use so the tool works offline.
            urlPattern: /\/assets\/.*\.wasm$/i,
            handler: 'CacheFirst',
            options: { cacheName: 'ort-wasm', expiration: { maxEntries: 3 } },
          },
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'google-fonts-stylesheets',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
              // The <link>s use crossorigin, so the response is readable. Chrome counts an opaque (no-cors) entry as
              // about 7 MB of storage whatever its real size, so only readable responses are kept.
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-webfonts',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [200] },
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
  build: {
    rollupOptions: {
      output: {
        // The on-device model runtime loads only after the visitor opts in (see docs/assistant.md).
        manualChunks: (id) => (id.includes('@litert-lm') ? 'litert' : id.includes('onnxruntime-web') ? 'ort' : undefined),
      },
    },
  },
});
