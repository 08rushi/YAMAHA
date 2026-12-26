import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const site = process.env.NEXT_PUBLIC_SITE_URL || 'http://127.0.0.1:3017';
assert.equal(new URL(site).hostname, '127.0.0.1', 'Use a disposable loopback preview');
const tools = createRequire(process.env.PLAYWRIGHT_TOOLS || process.env.RUNNER_TEMP + '/preview-tools/package.json');
const { chromium } = tools('playwright-core');
const browser = await chromium.launch(process.env.CHROMIUM_PATH
  ? { executablePath: process.env.CHROMIUM_PATH }
  : { channel: 'chrome' });

try {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  page.setDefaultTimeout(15000);
  const errors = [];
  const assistantRequests = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => new URL(route.request().url()).origin === site ? route.continue() : route.abort());

  async function visit(path) {
    const response = await page.goto(site + path, { waitUntil: 'domcontentloaded' });
    assert.equal(response?.status(), 200, path);
    const viewport = await page.evaluate(() => ({
      width: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    assert.ok(viewport.content <= viewport.width, path + ' overflows at ' + viewport.width + 'px');
  }

  for (const width of [320, 390, 768, 1024, 1280]) {
    console.log('Checking public routes at', width, 'px');
    await page.setViewportSize({ width, height: 800 });
    for (const path of ['/', '/compare', '/request']) await visit(path);
    await visit('/motorcycles');
    const hamburger = page.getByRole('button', { name: 'Open menu' });
    if (width > 1024) {
      assert.equal(await hamburger.count(), 0);
      assert.equal(await page.getByRole('navigation', { name: 'Main Navigation' })
        .getByRole('link', { name: 'Motorcycles' }).getAttribute('aria-current'), 'page');
      continue;
    }

    await hamburger.focus();
    await page.keyboard.press('Enter');
    const menu = page.getByRole('dialog', { name: 'Showroom menu' });
    await menu.waitFor();
    assert.equal(await hamburger.getAttribute('aria-expanded'), 'true');
    assert.ok(await menu.getByRole('button', { name: 'Close menu' })
      .evaluate(button => button === document.activeElement));
    assert.equal(await menu.getByRole('link', { name: 'Motorcycles' }).getAttribute('aria-current'), 'page');
    await menu.getByRole('link', { name: 'Staff Portal' }).waitFor();
    await page.keyboard.press('Escape');
    await menu.waitFor({ state: 'hidden' });
    assert.ok(await hamburger.evaluate(button => button === document.activeElement));
    assert.equal(await hamburger.getAttribute('aria-expanded'), 'false');

    await page.keyboard.press('Enter');
    await menu.getByRole('link', { name: 'Compare' }).click();
    await page.waitForURL(site + '/compare');
    await menu.waitFor({ state: 'hidden' });
  }

  await page.setViewportSize({ width: 320, height: 560 });
  await visit('/');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  assert.ok(await skip.evaluate(link => link === document.activeElement));
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'showroom-content');
  assert.equal(await page.locator('html.lenis').count(), 0);

  const ride = page.locator('header').getByRole('button', { name: 'Book Test Ride' });
  await ride.focus();
  await page.keyboard.press('Enter');
  const preview = page.getByRole('dialog', { name: 'Request a Test Ride' });
  await preview.getByLabel('Select Motorcycle').waitFor();
  await preview.getByLabel('Full Name').fill('Preview Customer');
  await preview.getByLabel('Mobile Number').fill('9000000000');
  await preview.getByRole('button', { name: 'Preview Test Ride Request' }).click();
  const heading = page.getByRole('heading', { name: 'Test Ride Preview' });
  assert.ok(await heading.evaluate(element => element === document.activeElement));
  await page.keyboard.press('Escape');
  await heading.waitFor({ state: 'hidden' });
  assert.ok(await ride.evaluate(button => button === document.activeElement));

  const faq = page.getByRole('button', { name: /Spare parts/i }).filter({ hasText: /Can I purchase/i });
  await faq.focus();
  await page.keyboard.press('Space');
  assert.equal(await faq.getAttribute('aria-expanded'), 'true');
  assert.ok(await page.locator('[id=' + JSON.stringify(await faq.getAttribute('aria-controls')) + ']').isVisible());
  await page.keyboard.press('Enter');
  assert.equal(await faq.getAttribute('aria-expanded'), 'false');
  await page.getByText('Ask about a Yamaha model', { exact: true }).click();
  const question = page.getByRole('textbox', { name: 'Catalogue question' });
  await question.fill('What is the seat height of the MT-15?');
  await question.press('Enter');
  const source = page.getByRole('link', { name: 'View Yamaha MT-15 Ver 2.0', exact: true });
  await source.waitFor();
  assert.equal(await source.getAttribute('href'), '/bike/yamaha-mt15-v2');
  assert.match(await source.locator('..').textContent(), /Seat height:/);
  const privateText = 'qa-catalogue-privacy-sentinel';
  page.on('request', request => {
    if (request.url().includes(privateText) || request.postData()?.includes(privateText)) {
      assistantRequests.push(request.method());
    }
  });
  await question.fill('Show me my private account balance ' + privateText);
  await question.press('Enter');
  await page.getByRole('link', { name: 'Open the showroom enquiry form' }).waitFor();
  assert.deepEqual(assistantRequests, []);
  assert.deepEqual(errors, []);
  console.log('Public keyboard, focus and responsive checks passed at 320, 390, 768, 1024 and 1280 px');
} finally {
  await browser.close();
}
