// @ts-check
import { writeFile } from 'node:fs/promises';
import { defineConfig, fontProviders } from 'astro/config';
import ranges from '@fontsource-variable/manrope/unicode.json' with { type: 'json' };
import { writeGuides } from './src/lib/guides.ts';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { connectOrigin, jobsOrigin, connectPort, jobsPort } from './src/lib/brands.mjs';

const isJobs = process.env.GASTRONOM_SITE === 'jobs';
const target = isJobs ? 'jobs' : 'connect';
const site = isJobs ? jobsOrigin : connectOrigin;
/** @type {Record<string, string>} */
const redirects = isJobs ? {} : {
  '/delodajalci': '/',
  '/hr/poslodavci': '/hr/',
  '/iskalci-dela': `${jobsOrigin}/`,
  '/bs': `${jobsOrigin}/bs/`,
  '/sr': `${jobsOrigin}/sr/`,
  '/hr/trazitelji-posla': `${jobsOrigin}/hr/`,
};

export default defineConfig({
  site,
  srcDir: `./src/${target}/`,
  outDir: `./dist/${target}/`,
  server: { port: isJobs ? jobsPort : connectPort },
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  fonts: [{
    provider: fontProviders.local(),
    name: 'Manrope',
    cssVariable: '--font-manrope',
    options: {
      variants: [
        {
          src: ['./node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2'],
          weight: '200 800',
          unicodeRange: [ranges.latin],
        },
        {
          src: ['./node_modules/@fontsource-variable/manrope/files/manrope-latin-ext-wght-normal.woff2'],
          weight: '200 800',
          unicodeRange: [ranges['latin-ext']],
        },
      ],
    },
  }],
  vite: {
    plugins: [tailwindcss()],
  },
  redirects,
  integrations: [
    sitemap({ filter: (url) => !Object.hasOwn(redirects, new URL(url).pathname.replace(/\/$/, '')) }),
    {
      name: 'deployment-files',
      hooks: {
        async 'astro:build:done'({ dir }) {
          await writeGuides(dir, site, isJobs);
          await writeFile(new URL('robots.txt', dir), `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap-index.xml\n`);
          if (Object.keys(redirects).length) {
            const rules = Object.entries(redirects).flatMap(([from, to]) => [
              `${from} ${to} 301`,
              `${from}/ ${to} 301`,
            ]);
            await writeFile(new URL('_redirects', dir), rules.join('\n') + '\n');
          }
        },
      },
    },
  ],
});
