import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import worker from '../worker.js';

test('Connect sends only valid inquiries to the fixed recipient and checks delivery status', async (t) => {
  const origin = 'https://gastronom-connect.com';
  const send = t.mock.fn(async () => ({ messageId: 'test-id' }));
  const env = { EMAIL: { send } };
  const submit = (email, source = origin) => worker.fetch(new Request(origin + '/api/inquiry', {
      method: 'POST',
      headers: { origin: source, 'content-type': 'application/json' },
      body: JSON.stringify({ contact: 'Bistro', email, message: 'A cook', to: 'other@example.com' }),
    }), env);
  const recipient = 'vedran@gastronom-connect.com';
  const reply = 'bistro@example.com';
  assert.equal((await submit('invalid')).status, 400);
  assert.equal((await submit(reply, 'https://other.example')).status, 403);
  assert.equal(send.mock.callCount(), 0);
  assert.deepEqual(await (await submit(reply)).json(), { sent: true });
  const payload = send.mock.calls[0].arguments[0];
  assert.equal(payload.from, 'noreply@gastronom-connect.com');
  assert.equal(payload.to, recipient);
  assert.equal(payload.replyTo, reply);
  assert.equal(payload.text, 'Bistro\nbistro@example.com\n\nA cook');
  send.mock.mockImplementation(async () => { throw new Error('Rejected'); });
  assert.equal((await submit(reply)).status, 502);
});

const dist = new URL('../dist/', import.meta.url);
const file = (target, path) => new URL(`${target}/${path}`, dist);
const read = (target, path) => readFileSync(file(target, path), 'utf8');
const exists = (target, path) => existsSync(file(target, path));
const page = (target, route) => read(target, route.slice(1) + 'index.html');
const jobsSetting = process.env.PUBLIC_JOBS_SITE_URL?.trim();
const sites = {
  connect: {
    brand: 'Gastronom Connect',
    origin: 'https://gastronom-connect.com',
    paths: { '/': 'sl', '/hr/': 'hr', '/en/': 'en' },
  },
  jobs: {
    brand: 'Gastronom Jobs',
    origin: jobsSetting ? new URL(jobsSetting).origin : undefined,
    paths: { '/': 'sl', '/bs/': 'bs', '/sr/': 'sr-Latn', '/hr/': 'hr', '/en/': 'en' },
  },
};

for (const [target, site] of Object.entries(sites)) {
  for (const [route, lang] of Object.entries(site.paths)) {
    test(`${target} ${route} has the right audience, language, and metadata`, () => {
      const html = page(target, route);
      const header = html.match(/<header\b[^>]*>(.*?)<\/header>/s)?.[1];
      assert.ok(header);
      assert.match(header, new RegExp(`<img src="[^"]+/${target}-logo\\.[^"]+\\.svg" alt="${site.brand}"`));
      assert.ok(header.includes(target === 'connect' ? 'href="#povprasevanje"' : 'href="#viber"'));
      const alternates = [...html.matchAll(/rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)]
        .map(([, language, url]) => [language, url]);
      assert.ok(html.includes(`<html lang="${lang}">`));
      assert.ok(html.includes(`property="og:site_name" content="${site.brand}"`));
      assert.equal([...html.matchAll(/<h1(?:\s|>)/g)].length, 1);
      const hero = html.match(/<picture>(.*?)<\/picture>/s)?.[1];
      assert.match(hero, /type="image\/avif"/);
      assert.match(hero, /\.webp 800w/);
      assert.match(hero, /<img [^>]+loading="eager"[^>]+fetchpriority="high"/);
      assert.equal(html.match(/fetchpriority="high"/g)?.length, 1);
      for (const [img] of html.matchAll(/<img [^>]+>/g)) {
        assert.match(img, /width="[1-9]\d*"/);
        assert.match(img, /height="[1-9]\d*"/);
        assert.match(img, /alt="[^"]+"/);
      }
      for (const [path, language] of Object.entries(site.paths)) {
        assert.match(html, new RegExp(`href="${path}"[^>]+hreflang="${language}"`));
      }
      if (site.origin) {
        const canonical = site.origin + route;
        assert.ok(html.includes(`<link rel="canonical" href="${canonical}">`));
        const schema = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
        assert.equal(schema.url, canonical);
        assert.equal(schema.inLanguage, lang);
        assert.equal(schema.isPartOf.name, site.brand);
        assert.equal(schema.isPartOf.publisher['@id'], schema.mainEntity.provider['@id']);
        assert.equal(new URL(schema.image).origin, site.origin);
        assert.ok(exists(target, new URL(schema.image).pathname.slice(1)));
        assert.ok(html.includes(`property="og:image" content="${schema.image}"`));
        const guidePath = `guides/${lang}.md`;
        const guide = read(target, guidePath);
        assert.ok(guide.includes(`[${schema.name}](${canonical})`));
        assert.ok(guide.includes(html.match(/<summary [^>]*>([^<]+)<span/s)[1].trim()));
        assert.doesNotMatch(guide, /<form|\/api\/inquiry|invite\.viber\.com/);
        assert.ok(html.includes(`type="text/markdown" href="${site.origin}/${guidePath}"`));
        assert.ok(read(target, 'llms.txt').includes(`(${site.origin}/${guidePath})`));
        assert.deepEqual(alternates, [
          ...Object.entries(site.paths).map(([path, language]) => [language, site.origin + path]),
          ['x-default', site.origin + '/'],
        ]);
      } else {
        assert.ok(html.includes('name="robots" content="noindex"'));
        assert.ok(!html.includes('rel="canonical"'));
        assert.doesNotMatch(html, /application\/ld\+json|text\/markdown/);
        assert.ok(!exists(target, 'llms.txt') && !exists(target, 'guides/'));
        assert.deepEqual(alternates, []);
      }
      const peer = target === 'connect' ? sites.jobs : sites.connect;
      const navigation = [...html.matchAll(/<nav\b[^>]*>.*?<\/nav>/gs)].map(([nav]) => nav).join('');
      assert.ok(!navigation.includes(`>${peer.brand}</a>`));
      if (peer.origin) assert.ok(!navigation.includes(`href="${peer.origin}`));
      if (target === 'connect') {
        assert.ok(html.includes('href="#povprasevanje"'));
        assert.doesNotMatch(html, /€\s*900|900\s*€/);
        assert.ok(html.includes({ en: 'No upfront payment.', hr: 'Bez plaćanja unaprijed.', sl: 'Brez vnaprejšnjega plačila.' }[lang]));
        assert.ok(!html.includes('href="#viber"'));
        const inquiry = html.match(/<section id="povprasevanje"[^>]*>(.*?)<\/main>/s)?.[1];
        assert.ok(inquiry && html.indexOf('id="faq-title"') < html.indexOf('id="povprasevanje"'));
        assert.match(inquiry.match(/<a\b[^>]*>/)?.[0] ?? '', /href="tel:[^"]+"/);
        assert.match(inquiry, /href="mailto:[^"]+"/);
        const form = inquiry.match(/<form id="employer-form"[^>]*>(.*?)<\/form>/s);
        assert.ok(form, `Missing inquiry form on ${route}`);
        const fields = [...form[1].matchAll(/<(?:input|textarea) (?:[^>]*? )?name="([^"]+)"/g)].map(([, name]) => name);
        assert.deepEqual(fields, ['contact', 'email', 'message']);
        assert.match(form[0], /^<form [^>]+method="post"[^>]+hidden/);
        assert.ok(form[0].includes('action="/api/inquiry"'));
      } else {
        assert.doesNotMatch(html, /seasonal|sezonsk/i);
        const firstStep = html.match(/<section id="postopek"[^>]*>.*?<h3[^>]*>(.*?)<\/h3>/s)?.[1];
        assert.match(firstStep ?? '', /Viber group|Viber grupi|grupi na Viberu|skupini Viber/i);
        assert.ok(html.includes('href="#viber"'));
        assert.ok(!html.includes('id="employer-form"') && !html.includes('href="#povprasevanje"'));
      }
    });
  }

  test(`${target} generates its own 404 page and sitemap`, () => {
    const html = read(target, '404.html');
    assert.ok(html.includes('name="robots" content="noindex"'));
    for (const route of Object.keys(site.paths)) assert.ok(html.includes(`href="${route}"`));
    if (site.origin) {
      const entries = [...read(target, 'sitemap-0.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => url);
      assert.deepEqual(entries.sort(), Object.keys(site.paths).map((route) => site.origin + route).sort());
      assert.ok(read(target, 'robots.txt').includes(`Sitemap: ${site.origin}/sitemap-index.xml`));
    } else {
      assert.ok(!exists(target, 'sitemap-index.xml'));
      assert.ok(!exists(target, 'robots.txt'));
    }
  });
}

test('Gastronom Jobs locales share the same Viber CTA when configured', () => {
  const links = (route) => [...page('jobs', route).matchAll(/href="((?:https:\/\/[^"\/]*viber\.com|https:\/\/vb\.me|mailto:[^"]+\?subject=(?:Pozivnica|Povabilo|Invitation))[^"]*)"/g)]
    .map(([, url]) => url);
  const ctas = Object.keys(sites.jobs.paths).map(links);
  for (const entry of ctas) assert.equal(entry.length, 2);
  const invites = ctas.flat().filter((url) => url.startsWith('https:'));
  if (invites.length) {
    assert.equal(invites.length, ctas.length * 2);
    assert.equal(new Set(invites).size, 1);
  }
});

test('legacy paths redirect from Connect to their intended site', () => {
  const rules = Object.fromEntries(read('connect', '_redirects').trim().split(/\r?\n/).map((line) => {
    const [from, to, status] = line.split(/\s+/);
    assert.equal(status, '301');
    return [from, to];
  }));
  const destinations = { '/delodajalci/': '/', '/hr/poslodavci/': '/hr/' };
  if (sites.jobs.origin) {
    Object.assign(destinations, {
      '/iskalci-dela/': sites.jobs.origin + '/',
      '/bs/': sites.jobs.origin + '/bs/',
      '/sr/': sites.jobs.origin + '/sr/',
      '/hr/trazitelji-posla/': sites.jobs.origin + '/hr/',
    });
  }
  for (const [from, to] of Object.entries(destinations)) {
    assert.equal(rules[from], to);
    assert.equal(rules[from.slice(0, -1)], to);
    assert.ok(page('connect', from).includes(`http-equiv="refresh" content="0;url=${to}"`));
  }
  assert.equal(Object.keys(rules).length, Object.keys(destinations).length * 2);
  assert.ok(!exists('jobs', '_redirects'));
  if (!sites.jobs.origin) assert.ok(!exists('connect', 'sr/index.html'));
});
