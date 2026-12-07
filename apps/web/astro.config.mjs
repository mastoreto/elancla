/** biome-ignore-all assist/source/organizeImports: <false positive> */
import { defineConfig, fontProviders } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

import node from '@astrojs/node';

import vercel from '@astrojs/vercel';

import { config as loadEnv } from 'dotenv';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Carga el .env raíz del monorepo (API_URL, SITE_API_KEY, SITE_CHURCH_SLUG) para que
// getSiteConfig() lea la API pública en `astro dev` y en el build. No sobreescribe lo ya
// inyectado (p. ej. en Docker). En el server SSR de producción, ver el script `start`.
loadEnv({ path: resolve(__dirname, '../../.env') });

const SITE_URL = 'https://elancla.uy';

// https://astro.build/config
export default defineConfig({
  site: SITE_URL,
  // SSR: el estado del sitio (online/maintenance/closed) se lee de la API pública (caché de
  // 60 s en memoria), así el cambio del admin se refleja sin rebuild.
  output: 'server',
  // Vercel sets VERCEL=1 at build time and needs its own adapter (Build Output API);
  // everywhere else (Docker, local) we keep the standalone Node server.
  adapter: process.env.VERCEL ? vercel() : node({ mode: 'standalone' }),
  trailingSlash: 'never',
  // Only these hosts may shape Astro.url from the request's Host header; any other host falls
  // back to the server's own. Analytics and indexing check that the request is on the canonical
  // domain (isProductionRequest), so the real domains must be listed here.
  security: {
    allowedDomains: [
      { protocol: 'https', hostname: 'elancla.uy' },
      { protocol: 'https', hostname: 'www.elancla.uy' },
    ],
  },
  i18n: {
    defaultLocale: 'es',
    locales: ['es', 'pt', 'en'],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  // Google fonts are downloaded at build time and served from our own origin (no render-blocking
  // request to googleapis, no third-party font hosts). Each `cssVariable` is consumed by the
  // `--font-*` tokens in styles/global.css; only the weights the site renders are included.
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Inter',
      cssVariable: '--face-inter',
      weights: ['400 700'],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['sans-serif'],
    },
    {
      provider: fontProviders.google(),
      name: 'Merriweather',
      cssVariable: '--face-merriweather',
      weights: ['300 700'],
      styles: ['normal', 'italic'],
      subsets: ['latin'],
      fallbacks: ['serif'],
    },
    {
      provider: fontProviders.google(),
      name: 'Fraunces',
      cssVariable: '--face-fraunces',
      weights: ['300 800'],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['serif'],
      // Optical size axis, as before: large headings switch to the high-contrast cut.
      options: { experimental: { variableAxis: { opsz: [[9, 144]] } } },
    },
    {
      provider: fontProviders.google(),
      name: 'JetBrains Mono',
      cssVariable: '--face-jetbrains-mono',
      weights: ['400 600'],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['monospace'],
    },
    {
      provider: fontProviders.google(),
      name: 'Montserrat',
      cssVariable: '--face-montserrat',
      weights: ['400 700'],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['sans-serif'],
    },
  ],
  vite: {
    resolve: {
      alias: {
        '@ancla/utils': resolve(__dirname, '../../packages/utils/src'),
        '@ancla/content': resolve(__dirname, '../../packages/content/src'),
        '@ancla/contracts': resolve(__dirname, '../../packages/contracts/src'),
        '@ancla/site-ui': resolve(__dirname, '../../packages/site-ui/src'),
      },
    },
    plugins: [tailwindcss()],
    // SSR: empaquetamos los paquetes workspace (TS) para que getSiteConfig() funcione en
    // runtime. La web no depende de la BD ni de Prisma: solo habla con la API pública.
    ssr: {
      noExternal: [
        '@ancla/contracts',
        '@ancla/content',
        '@ancla/utils',
        '@ancla/site-ui',
      ],
    },
  },
  // Astro 6.0 optimizations
  image: {
    // Configuración mejorada para imágenes en Astro 6.0
    remotePatterns: [{ protocol: 'https' }],
  },
  // Mejorar manejo de assets estáticos
  build: {
    assets: 'assets',
  },
});
