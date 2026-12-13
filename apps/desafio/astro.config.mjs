/** biome-ignore-all assist/source/organizeImports: <false positive> */
import { defineConfig, fontProviders } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import node from '@astrojs/node';
import vercel from '@astrojs/vercel';
import { config as loadEnv } from 'dotenv';

const __dirname = dirname(fileURLToPath(import.meta.url));

// The root .env of the monorepo (API_URL, CHALLENGE_SITE_API_KEY, SITE_CHURCH_SLUG) for `astro dev`
// and the build; what is already injected (Docker, Vercel) wins.
loadEnv({ path: resolve(__dirname, '../../.env') });

const SITE_URL = 'https://desafio.elancla.uy';

// https://astro.build/config
export default defineConfig({
  site: SITE_URL,
  // SSR: the active edition is read from the public API on each request (60 s cache), so
  // activating an edition in the CRM needs no rebuild.
  output: 'server',
  adapter: process.env.VERCEL ? vercel() : node({ mode: 'standalone' }),
  integrations: [react()],
  trailingSlash: 'never',
  security: {
    allowedDomains: [{ protocol: 'https', hostname: 'desafio.elancla.uy' }],
  },
  i18n: {
    defaultLocale: 'es',
    locales: ['es', 'pt', 'en'],
    routing: { prefixDefaultLocale: false },
  },
  fonts: [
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
    // The challenge site never touches the database: it only talks to the public API.
    ssr: {
      noExternal: [
        '@ancla/contracts',
        '@ancla/content',
        '@ancla/utils',
        '@ancla/site-ui',
      ],
    },
  },
  image: { remotePatterns: [{ protocol: 'https' }] },
  build: { assets: 'assets' },
});
