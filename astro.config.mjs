// @ts-check
import { writeFile } from 'node:fs/promises';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { connectOrigin, connectPort, jobsPort } from './src/lib/brands.mjs';

const isJobs = process.env.GASTRONOM_SITE === 'jobs';
const target = isJobs ? 'jobs' : 'connect';
const jobsSetting = process.env.PUBLIC_JOBS_SITE_URL?.trim();
const jobsUrl = jobsSetting ? new URL(jobsSetting) : undefined;
if (jobsUrl && (
  jobsUrl.protocol !== 'https:' || jobsUrl.username || jobsUrl.password ||
  jobsUrl.pathname !== '/' || jobsUrl.search || jobsUrl.hash || jobsUrl.origin === connectOrigin
)) {
  throw new Error('PUBLIC_JOBS_SITE_URL must be a separate HTTPS origin, without a path or credentials.');
}

const site = isJobs ? jobsUrl?.origin : connectOrigin;
/** @type {Record<string, string>} */
const redirects = {};
if (!isJobs) {
  Object.assign(redirects, { '/delodajalci': '/', '/hr/poslodavci': '/' });
  if (jobsUrl) {
    Object.assign(redirects, {
      '/iskalci-dela': jobsUrl.href,
      '/bs': new URL('/bs/', jobsUrl).href,
      '/sr': new URL('/sr/', jobsUrl).href,
      '/hr': new URL('/bs/', jobsUrl).href,
      '/hr/trazitelji-posla': new URL('/bs/', jobsUrl).href,
    });
  }
}

export default defineConfig({
  site,
  srcDir: `./src/${target}/`,
  outDir: `./dist/${target}/`,
  server: { port: isJobs ? jobsPort : connectPort },
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  vite: {
    plugins: [tailwindcss()],
  },
  redirects,
  integrations: [
    ...(site ? [sitemap({ filter: (url) => !Object.hasOwn(redirects, new URL(url).pathname.replace(/\/$/, '')) })] : []),
    {
      name: 'deployment-files',
      hooks: {
        async 'astro:build:done'({ dir }) {
          // Both Pages projects see the root functions directory. Jobs is static only.
          await writeFile(new URL('_routes.json', dir), JSON.stringify({
            version: 1,
            include: ['/api/inquiry'],
            exclude: isJobs ? ['/*'] : [],
          }));
          if (site) {
            await writeFile(new URL('robots.txt', dir), `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap-index.xml\n`);
          }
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
