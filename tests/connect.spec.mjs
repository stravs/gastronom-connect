import { expect, test } from '@playwright/test';

const email = 'vedran@gastronom-connect.com';

const locales = [
  { route: '/hr/', lang: 'hr', send: 'Pošaljite upit', sent: 'Hvala na upitu.' },
  { route: '/', lang: 'sl', send: 'Pošlji povpraševanje', sent: 'Hvala za povpraševanje.' },
  { route: '/en/', lang: 'en', send: 'Send inquiry', sent: 'Thank you for your inquiry.' },
];

for (const locale of locales) {
  test(`${locale.lang}: validate, retry and send an inquiry`, async ({ page }) => {
    await page.setViewportSize({ width: locale.lang === 'sl' ? 390 : 1440, height: 900 });
    const submissions = [];
    await page.route('**/api/inquiry', (route) => {
      expect(route.request().method()).toBe('POST');
      submissions.push(route.request().postDataJSON());
      return submissions.length === 1 ? route.fulfill({ status: 502 }) : route.fulfill({ json: { sent: true } });
    });
    await page.goto(locale.route);
    await page.locator('main section:has(h1) a[href="#povprasevanje"]').click();
    await expect(page).toHaveURL(new RegExp(`${locale.route}#povprasevanje$`));
    const form = page.getByRole('form');
    const contact = form.locator('[name=contact]');
    const reply = form.locator('[name=email]');
    const message = form.locator('textarea');
    const send = form.getByRole('button', { name: locale.send });
    await send.click();
    await expect(contact).toBeFocused();
    await contact.fill('   ');
    await reply.fill('invalid');
    await message.fill('Kuhar v Kopru.');
    await send.click();
    await expect(reply).toBeFocused();
    await reply.fill('bistro@example.com');
    await send.click();
    await expect(contact).toBeFocused();
    expect(submissions).toHaveLength(0);
    await contact.fill('Čemaž & co.');
    await send.click();
    await expect(form.getByRole('alert')).toBeVisible();
    await expect(message).toHaveValue('Kuhar v Kopru.');
    await send.click();
    await expect(form).toBeHidden();
    await expect(page.locator('#inquiry-sent')).toBeFocused();
    await expect(page.locator('#inquiry-sent')).toContainText(locale.sent);
    const expected = { contact: 'Čemaž & co.', email: 'bistro@example.com', message: 'Kuhar v Kopru.' };
    expect(submissions).toEqual([expected, expected]);
  });
}

test('the dining room loops and can be paused and resumed', async ({ page }) => {
  await page.goto('/en/');
  const video = page.locator('#dining-room');
  await expect(video).toHaveJSProperty('loop', true);
  await expect(video).toHaveJSProperty('muted', true);
  await page.getByRole('button', { name: 'Pause animation' }).click();
  await expect(video).toHaveJSProperty('paused', true);
  await page.getByRole('button', { name: 'Play animation' }).click();
  await expect(video).toHaveJSProperty('paused', false);
});

test('reduced motion keeps the original photo without loading the loop', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/');
  await expect(page.locator('main picture img')).toBeVisible();
  await expect(page.locator('#dining-room')).toHaveJSProperty('currentSrc', '');
  await expect(page.locator('#dining-room-toggle')).toBeHidden();
});

test('direct phone and email links are available without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  try {
    const page = await context.newPage();
    await page.goto('/en/');
    const section = page.locator('#povprasevanje');
    await expect(section.locator('#employer-form')).toBeHidden();
    await expect(section.getByRole('link', { name: 'Email Vedran' })).toHaveAttribute('href', new RegExp(`^mailto:${email}\\?`));
    await expect(section.getByRole('link', { name: '+386 69 949 640' })).toHaveAttribute('href', 'tel:+38669949640');
  } finally {
    await context.close();
  }
});

for (const width of [320, 390, 768, 1024, 1440]) {
  test(`Connect fits all languages at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const { route, lang } of locales) {
      await page.goto(route);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await page.locator('main picture img').evaluate((image) => image.decode());
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await expect(page.locator('#employer-form')).toBeVisible();
    }
  });
}

test('suggest the first supported language, but only remember an explicit choice', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'languages', { value: ['de-AT', 'hr-HR', 'en-US'] });
  });
  await page.goto('/?source=test');
  const offer = page.locator('#language-offer');
  await expect(page.locator('html')).toHaveAttribute('lang', 'sl');
  await expect(offer.locator('a')).toHaveAttribute('hreflang', 'hr');
  await offer.locator('a').click();
  await expect(page).toHaveURL(/\/hr\/\?source=test$/);

  await page.goto('/');
  await expect(page).toHaveURL(/\/hr\/$/);
  await page.goto('/en/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.goto('/#kontakt');
  await expect(page).toHaveURL(/\/#kontakt$/);
  await expect(offer).toBeHidden();

  await page.locator('footer nav a[hreflang="sl"]').click();
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'sl');
  await expect(offer).toBeHidden();
});

test('keeping Slovenian and changing language from the mobile menu both persist', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const offer = page.locator('#language-offer');
  await offer.getByRole('button', { name: 'Keep Slovenian' }).click();
  await expect(offer).toBeHidden();
  await page.reload();
  await expect(offer).toBeHidden();
  const menu = page.locator('header details:not(#mobile-menu)');
  await menu.locator('summary').click();
  await menu.locator('a[hreflang="en"]').click();
  await expect(page).toHaveURL(/\/en\/$/);
  await page.goto('/');
  await expect(page).toHaveURL(/\/en\/$/);
});

test('language links still work when browser storage is blocked', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('Blocked'); } });
  });
  await page.goto('/');
  await page.locator('#language-offer a').click();
  await expect(page).toHaveURL(/\/en\/$/);
  await page.locator('footer nav a[hreflang="sl"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'sl');
});

test('mobile menu reaches the final section and the FAQ opens', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/en/');
  const menu = page.locator('#mobile-menu');
  await menu.locator('summary').click();
  await menu.getByRole('link', { name: 'Inquiries' }).click();
  await expect(page).toHaveURL(/#povprasevanje$/);
  await expect(menu).not.toHaveAttribute('open');
  const faq = page.getByText('How do we agree on recruitment terms?', { exact: true });
  await faq.click();
  await expect(page.getByText('Call Vedran to discuss who you need.', { exact: false })).toBeVisible();
});
