# Gastronom Connect in Gastronom Jobs

Dve statični strani v enem repozitoriju, zgrajeni z Astro in Tailwind CSS 4. Vsaka se gradi in objavi ločeno.

**Gastronom Connect** je za delodajalce in gostuje na `gastronom-connect.com`. Slovenščina je na `/`, angleščina na `/en/`. Gradnja: `npm run build`, izhod: `dist/connect`.

**Gastronom Jobs** je za iskalce dela in ima svojo domeno. Slovenščina je na `/`, bosanščina na `/bs/`, srbščina (latinica) na `/sr/`. Vse tri različice vodijo v isto uradno skupino Viber. Gradnja: `npm run build:jobs`, izhod: `dist/jobs`.

Vstopne strani so v `src/connect/pages/` in `src/jobs/pages/`. Kontakt in povezave so v `src/lib/site.ts`, vsebina pa v `src/lib/copy.ts` in `src/lib/form-copy.ts`.

## Lokalni zagon

Uporabite Node.js 24.

```sh
npm ci
npm run dev -- --host
# V drugem terminalu:
npm run dev:jobs -- --host
```

Connect teče na vratih 4321, Jobs na 4323. Za preverjanje zgradite obe strani zaporedno in nato zaženite `npm run test:site`:

```sh
npm run check
npm run build
npm run build:jobs
npm run test:site
```

Za preverjanje obrazca, mobilnega menija in postavitve Connecta v obeh jezikih zaženite `npx playwright install chromium` in nato `npm run test:connect`.

Obrazec Connect pošlje povpraševanje na `POST /api/inquiry`. Funkcija Cloudflare Pages v `functions/api/inquiry.js` pošlje sporočilo na `gabricvedran1@gmail.com` in nastavi naslov za odgovor na e-pošto delodajalca. Brez JavaScripta sta na voljo e-pošta in telefon.

## Pošiljanje prek Cloudflare Email Service

V [Cloudflare Email Sending](https://developers.cloudflare.com/email-service/get-started/send-emails/) aktivirajte domeno pošiljatelja in potrdite naslov prejemnika. Samo v projektu Connect nastavite `EMAIL_ACCOUNT_ID` in `EMAIL_FROM` (naslov na aktivirani domeni). Kot šifrirano skrivnost dodajte `EMAIL_API_TOKEN` z dovoljenjem Email Sending: Edit za ta račun. Nastavite omejitev pogostosti zahtevkov za POST na `/api/inquiry`. Ne dodajajte teh nastavitev projektu Jobs.

`npm run dev` prikaže obrazec, ne izvaja pa funkcij Pages. Za lokalni preizkus nastavite `PUBLIC_PRIVACY_URL` pred gradnjo, zaženite `npm run build` in nato `npx wrangler pages dev dist/connect --ip 0.0.0.0 --compatibility-date=2026-01-01`. Brez nastavitev funkcija vrne 503. Z veljavnimi nastavitvami v lokalni datoteki `.dev.vars` bo oddaja poslala pravo sporočilo. Samodejni testi uporabljajo simulirano pošiljanje.

## Objave na Cloudflare Pages

Ustvarite dva projekta Cloudflare Pages za isti repozitorij. Za Connect uporabite `npm run build` in izhodno mapo `dist/connect`, za Jobs pa `npm run build:jobs` in `dist/jobs`. Za oba izberite vejo `main`, pustite korensko mapo prazno in uporabite Node.js 24. Vsakemu projektu dodajte njegovo domeno. Datoteka `_routes.json` omogoči funkcijo samo za `/api/inquiry` na Connectu in izključi vse funkcije na Jobs.

V obeh projektih nastavite `PUBLIC_JOBS_SITE_URL` na potrjeno osnovno povezavo HTTPS do domene Gastronom Jobs, brez podstrani. Lokalno jo nastavite kot okoljsko spremenljivko pred zagonom gradnje in testov. Brez nje je Jobs pripravljen za predogled, vendar ima oznako `noindex` in nima kanoničnih povezav ali zemljevida strani. Connect preusmeri stare naslove za iskalce dela šele, ko je domena Jobs nastavljena.

Ko je domena nastavljena, Connect preusmeri stare naslove za iskalce dela na ustrezne strani Jobs. Vsaka domena objavi svoj zemljevid strani `/sitemap-index.xml` in poveže samo svoje jezikovne različice. Vklop Cloudflare Web Analytics uredite ločeno za vsako domeno po potrditvi politike zasebnosti. Repozitorij ne vključuje sledilne skripte ali žetona.

## Pred objavo

Vabilo v skupino Viber je nastavljeno v `src/lib/site.ts`. Za spremembo uporabite `PUBLIC_VIBER_URL` v okolju za gradnjo Jobs ali posodobite povezavo v kodi.

`PUBLIC_PRIVACY_URL` nastavite šele, ko je potrjena politika objavljena in pokriva dejanski postopek obdelave podatkov. Brez naslova HTTPS se obrazec na javni strani Connect ne prikaže. Po spremembah nastavitev je potrebna nova gradnja. Primer je v `.env.example`.

Pred objavo naj Vedran potrdi prevode in izbor fotografij. Logotipa v navigaciji (`src/assets/connect-logo.webp` in `src/assets/jobs-logo.webp`) ter ikona Jobs (`src/assets/jobs-icon.png`) so izpeljani iz izvirne datoteke `gastronom-logo.jpeg`. Fotografije v `src/assets/` so ilustrativne; ne predstavljajo Vedrana, kandidatov ali partnerjev. Vir: [restavracija z gosti in natakarico, Negley Stockman](https://unsplash.com/photos/a-group-of-people-sitting-at-tables-in-a-restaurant-3e_i3-KLhe4), [kuhar pri serviranju](https://images.unsplash.com/photo-1577106263724-2c8e03bfe9cf) ([licenca Unsplash](https://unsplash.com/license)).

Dokumentacija: [Astro na Cloudflare Pages](https://developers.cloudflare.com/pages/framework-guides/deploy-an-astro-site/), [Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/get-started/).
