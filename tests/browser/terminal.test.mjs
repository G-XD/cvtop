import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { sandbox } from '../fixture.mjs';

test('离线浏览、键盘焦点、搜索和跨年时间轴', async t => {
  const { cwd, save, build } = sandbox(t);
  const year = new Date().getUTCFullYear() + 2;
  save('config.yaml', { decorations: { highlight: false } });
  save('resume.zh.yaml', {
    profile: { name: '林舟' },
    experience: [{ company: '甲公司', start: year + '-01', status: 'running' }],
    projects: [{ name: '索引', date: year + '-02' }, { name: '观测', details: '网关跟踪' }],
  });
  save('resume.en.yaml', { profile: { name: 'Example' } });
  build();

  const url = pathToFileURL(join(cwd, 'dist/zh/index.html')).href;
  const options = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' };
  const browser = await chromium.launch(options);
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(url);
  assert.equal(await page.locator('.timeline').isVisible(), false);
  assert.equal(await page.locator('.process[data-selected]').count(), 0);
  await page.locator('h1 a').focus();
  const focus = () => page.locator('.row:focus .pid').innerText();
  await page.keyboard.press('Tab');
  assert.equal(await focus(), '001');
  await page.keyboard.press('ArrowDown');
  assert.equal(await focus(), '002');
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('#entry-heading').innerText(), '索引');
  await page.keyboard.press('Escape');
  assert.equal(await focus(), '002');
  await page.keyboard.press('/');
  await page.keyboard.insertText('网关');
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('#entry-heading').innerText(), '观测');
  await page.keyboard.press('Escape');
  assert.equal(await focus(), '003');

  // A downloaded site may stay in use for years without another build.
  await page.clock.setFixedTime(new Date(year + '-04-01T12:00:00Z'));
  await page.reload();
  assert.equal(await page.locator('.meter:visible').count(), 2);
  assert.equal(await page.locator('.uptime span').innerText(), '4 个月');
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.locator('.timeline [data-selected]').getAttribute('data-pid'), '2');
  await page.locator('a[hreflang="en"]').click();
  assert.equal(await page.locator('h1').innerText(), 'Example');
  assert.deepEqual(errors, []);

  const plain = await browser.newPage({ javaScriptEnabled: false });
  await plain.goto(url);
  await plain.locator('a[hreflang="en"]').click();
  assert.equal(await plain.locator('h1').innerText(), 'Example');
});
