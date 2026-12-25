import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

const CONFIG_DIR = path.dirname(fileURLToPath(import.meta.url));

function normalizeBasePath(raw?: string): string {
  const trimmed = (raw || '/').trim();
  if (!trimmed || trimmed === '/') return '/';
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

function normalizeSiteOrigin(raw?: string): string {
  const fallback = 'https://www.wiebefamily.org';
  const trimmed = (raw || '').trim().replace(/\/+$/, '');
  if (!trimmed) return fallback;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin;
    }
  } catch {
    // fallback below
  }
  return fallback;
}

function normalizeCustomDomain(raw?: string): string {
  const trimmed = (raw || '')
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '')
    .toLowerCase();
  if (!trimmed) return '';
  if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(trimmed)) {
    return '';
  }
  return trimmed;
}

function resolveCustomDomain(rootDir: string): string {
  const fromEnv = normalizeCustomDomain(process.env.CUSTOM_DOMAIN);
  if (fromEnv) return fromEnv;
  const cnamePath = path.resolve(rootDir, 'CNAME');
  if (fs.existsSync(cnamePath)) {
    const firstLine = fs.readFileSync(cnamePath, 'utf8').split(/\r?\n/)[0];
    return normalizeCustomDomain(firstLine);
  }
  return '';
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export default defineConfig(({mode}) => {
  const isStaticPages = mode === 'pages' || process.env.VITE_STATIC_PAGES === 'true';
  const customDomain = isStaticPages ? resolveCustomDomain(CONFIG_DIR) : '';
  const base = customDomain ? '/' : normalizeBasePath(process.env.VITE_BASE_PATH);
  const siteOrigin = customDomain
    ? `https://${customDomain}`
    : normalizeSiteOrigin(process.env.SITE_ORIGIN || process.env.CANONICAL_ORIGIN);
  const publicBaseUrl = `${siteOrigin}${base}`.replace(/\/+$/, '');

  return {
    base,
    define: {
      'import.meta.env.VITE_STATIC_PAGES': JSON.stringify(isStaticPages ? 'true' : ''),
    },
    plugins: [
      {
        name: 'rewrite-static-pages-html',
        transformIndexHtml(html: string): string {
          if (!isStaticPages && base === '/') return html;
          const safeCanonical = escapeHtmlAttr(`${publicBaseUrl}/`);
          const safeOgImage = escapeHtmlAttr(`${publicBaseUrl}/og-card.jpg`);
          return html
            .replace(
              /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
              () => `<link rel="canonical" href="${safeCanonical}" />`,
            )
            .replace(
              /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
              () => `<meta property="og:url" content="${safeCanonical}" />`,
            )
            .replace(
              /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
              () => `<meta property="og:image" content="${safeOgImage}" />`,
            )
            .replace(
              /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
              () => `<meta name="twitter:image" content="${safeOgImage}" />`,
            )
            .replace(
              /href="\/(apple-touch-icon\.png|icon\.svg|pwa-192x192\.png)"/g,
              (_m: string, file: string) => `href="${escapeHtmlAttr(`${base}${file}`)}"`,
            );
        },
      },
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: base,
          name: 'Wiebe Family Archive',
          short_name: 'WiebeArchive',
          description:
            "Garth D. Wiebe's public-domain GHT New Testament (all 27 books), 101 biblical essays, Greek lexicon, and offline study notebook.",
          theme_color: '#1e3a8a',
          background_color: '#fafaf8',
          display: 'standalone',
          start_url: base,
          scope: base,
          icons: [
            {
              src: `${base}pwa-192x192.png`,
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: `${base}pwa-512x512.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: `${base}pwa-maskable-512x512.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          navigateFallbackDenylist: [/\.htm$/i, /\.txt$/i, /\.xml$/i, /\.pdf$/i, /\.json$/i, /\/api\//],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: /\/articles\/.*\.json$/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'archive-articles-cache',
                expiration: {
                  maxEntries: 120,
                  maxAgeSeconds: 60 * 60 * 24 * 60,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /\/static-api\/.*\.json$/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'archive-static-api-cache',
                expiration: {
                  maxEntries: 180,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /\/api\/(?:scripture-index(?:\/[A-Z0-9]{2,4})?|articles\/[^/]+\/related)$/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'archive-index-api-cache',
                expiration: {
                  maxEntries: 180,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /\/ght\/.*\.json$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'ght-books-cache',
                expiration: {
                  maxEntries: 40,
                  maxAgeSeconds: 60 * 60 * 24 * 90,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /\/ght-greek\/.*\.json$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'ght-greek-interlinear-cache',
                expiration: {
                  maxEntries: 35,
                  maxAgeSeconds: 60 * 60 * 24 * 90,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /\/media\/.*\.(?:webp|png|jpg|jpeg|gif)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'archive-media-cache',
                expiration: {
                  maxEntries: 60,
                  maxAgeSeconds: 60 * 60 * 24 * 90,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /\/assets\/.*\.(?:webp|png|jpg|jpeg)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'archive-editorial-images-cache',
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /\/downloads\/.*\.pdf$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'archive-downloads-cache',
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 60 * 60 * 24 * 90,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /\/fonts\/.*\.ttf$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'unicode-pdf-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(CONFIG_DIR, 'dist');
          const srcAssets = path.resolve(CONFIG_DIR, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(CONFIG_DIR, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
