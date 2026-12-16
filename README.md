# Gastronom Connect in Gastronom Jobs

Dve statični strani v enem repozitoriju, zgrajeni z Astro in Tailwind CSS 4. Vsaka se gradi in objavi ločeno.

**Gastronom Connect** je za delodajalce in gostuje na `gastronom-connect.com`. Slovenščina je na `/`, hrvaščina na `/hr/`, angleščina na `/en/`. Gradnja: `npm run build`, izhod: `dist/connect`.

**Gastronom Jobs** je za iskalce dela in gostuje na `gastronom-jobs.com`. Slovenščina je na `/`, bosanščina na `/bs/`, srbščina (latinica) na `/sr/`, hrvaščina na `/hr/`, angleščina na `/en/`. Vseh pet različic vodi v isto uradno skupino Viber. Gradnja: `npm run build:jobs`, izhod: `dist/jobs`.

Vstopne strani so v `src/connect/pages/` in `src/jobs/pages/`. Kontakt in povezave so v `src/lib/site.ts`, vsebina pa v `src/lib/copy.ts` in `src/lib/form-copy.ts`.

## Izbira jezika

Na začetni strani `/` obiskovalcu ponudimo prvi podprti jezik iz nastavitev brskalnika. Če je to slovenščina ali ni ustreznega jezika, predloga ni. Brskalnik si v `localStorage` zapomni samo izrecno izbiro, za vsako domeno posebej. Ob naslednjem obisku `/` se odpre izbrani jezik. Neposredne povezave do jezikovnih različic in razdelkov ostanejo nespremenjene. Brez JavaScripta ali dostopa do shrambe ostane na voljo ročna izbira jezika.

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

Za preverjanje obrazca, mobilnega menija in postavitve Connecta v vseh treh jezikih zaženite `npx playwright install chromium` in nato `npm run test:connect`.

Obrazec Connect pošlje povpraševanje na `POST /api/inquiry`. Cloudflare Worker v `worker.js` pošlje sporočilo na `vedran@gastronom-connect.com` in nastavi naslov za odgovor na e-pošto delodajalca. Brez JavaScripta sta na voljo e-pošta in telefon.

## Pošiljanje prek Cloudflare Email Service

V [Cloudflare Email Sending](https://developers.cloudflare.com/email-service/get-started/send-emails/) aktivirajte domeno `gastronom-connect.com` in preverite prejemnika `vedran@gastronom-connect.com`. Worker pošilja z naslova `noreply@gastronom-connect.com` prek vezave `EMAIL` v `wrangler.connect.jsonc`. Nastavite omejitev pogostosti zahtevkov za POST na `/api/inquiry`.

Za lokalni preizkus zaženite `npm run build` in nato `npx wrangler dev --config wrangler.connect.jsonc --ip 0.0.0.0`. Lokalna vezava simulira dostavo. Za dejansko pošiljanje na `vedran@gastronom-connect.com` po aktivaciji domene in preverjanju prejemnika zaženite `npx wrangler login`, nato `npm run build && npx wrangler dev --config wrangler.connect.jsonc --env live-mail --ip 0.0.0.0`. Odprite naslov strežnika Wrangler, ne Astro. Ta način uporabljajte samo v zaupanja vrednem omrežju, saj vsaka veljavna oddaja pošlje pravo e-pošto. `npm run dev` prikaže obrazec brez izvajanja Workerja.

## Objave na Cloudflare

Za Connect uporabite `npm run build` in ukaz za objavo `npx wrangler deploy --config wrangler.connect.jsonc`. Ime v konfiguraciji mora ustrezati obstoječemu Workerju. Za Jobs uporabite `npm run build:jobs` in statično mapo `dist/jobs`. Za oba izberite vejo `main`, pustite korensko mapo prazno in uporabite Node.js 24. Vsakemu projektu dodajte njegovo domeno.

Domeni `https://gastronom-connect.com` in `https://gastronom-jobs.com` sta določeni v `src/lib/brands.mjs`. Dodatne nastavitve niso potrebne. Če želite za Jobs uporabiti drugo domeno, pred gradnjo obeh projektov in zagonom testov nastavite okoljsko spremenljivko `PUBLIC_JOBS_SITE_URL` na njen naslov HTTPS brez podstrani.

Connect preusmeri stare naslove za iskalce dela na ustrezne strani Jobs. Vsaka domena objavi svoj zemljevid strani `/sitemap-index.xml` in poveže samo svoje jezikovne različice. Vklop Cloudflare Web Analytics uredite ločeno za vsako domeno po potrditvi politike zasebnosti. Repozitorij ne vključuje sledilne skripte ali žetona.

## Iskalniki in pomočniki z umetno inteligenco

Gradnja za potrjeno domeno ustvari `/llms.txt` s povezavami na javne jezikovne različice in vodnike v Markdownu (`/guides/sl.md`, `/guides/en.md` itd.). Vsebina vodnikov izhaja iz istih besedil kot strani. Vodniki ne vsebujejo obrazcev, neposrednega vabila v skupino ali posameznih oglasov. Glavni vir za iskalnike ostane HTML, zato imajo besedilne različice na Cloudflaru glavo `X-Robots-Tag: noindex`.

Astro izdela odzivne slike AVIF in WebP ter fotografije za deljenje v velikosti 1200 × 630. Pisava Manrope se naloži lokalno. Povezave, strukturirane podatke in vodnike preverite po gradnji obeh strani z istimi okoljskimi spremenljivkami kot pri gradnji.

## Pred objavo

Vabilo v skupino Viber je nastavljeno v `src/lib/site.ts`. Za spremembo uporabite `PUBLIC_VIBER_URL` v okolju za gradnjo Jobs ali posodobite povezavo v kodi.

`PUBLIC_PRIVACY_URL` nastavite šele, ko je potrjena politika objavljena in pokriva dejanski postopek obdelave podatkov. Obrazec se prikaže tudi brez te nastavitve, vendar brez povezave do politike zasebnosti. Po spremembah nastavitev je potrebna nova gradnja. Primer je v `.env.example`.

Pred objavo naj Vedran potrdi prevode in izbor fotografij. Logotipa v navigaciji (`src/assets/connect-logo.svg` in `src/assets/jobs-logo.svg`) ter ikona Jobs (`src/assets/jobs-icon.png`) so izpeljani iz izvirne datoteke `gastronom-logo.jpeg`. Fotografije v `src/assets/` so ilustrativne; ne predstavljajo Vedrana, kandidatov ali partnerjev. Vir: [restavracija z gosti in natakarico, Negley Stockman](https://unsplash.com/photos/a-group-of-people-sitting-at-tables-in-a-restaurant-3e_i3-KLhe4), [kuhar pri serviranju](https://images.unsplash.com/photo-1577106263724-2c8e03bfe9cf) ([licenca Unsplash](https://unsplash.com/license)).

Dokumentacija: [slike v Astrou](https://docs.astro.build/en/guides/images/), [pisave](https://docs.astro.build/en/guides/fonts/), [predlog llms.txt](https://llmstxt.org/), [Cloudflare Workers](https://developers.cloudflare.com/workers/static-assets/), [Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/get-started/).
