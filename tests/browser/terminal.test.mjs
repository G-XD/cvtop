import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { sandbox } from '../fixture.mjs';

async function launch(t) {
  const options = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' };
  const browser = await chromium.launch(options);
  t.after(() => browser.close());
  return browser;
}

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
  const browser = await launch(t);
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
  await plain.locator('a[hreflang="zh"]').click();
  assert.equal(plain.url(), pathToFileURL(join(cwd, 'dist/index.html')).href);
});

test('站点根路径和项目子路径使用短链接，旧地址保留查询参数和锚点', async t => {
  const browser = await launch(t);

  // Serve the real build from either mount point without opening a listening port.
  async function site(cwd, base, javaScriptEnabled) {
    const page = await browser.newPage({ javaScriptEnabled });
    page.setDefaultTimeout(5000);
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (!url.href.startsWith(base)) return route.abort();
      const file = url.pathname.slice(new URL(base).pathname.length);
      return route.fulfill({ path: join(cwd, 'dist', file, url.pathname.endsWith('/') ? 'index.html' : '') });
    });
    await page.goto(base);
    return page;
  }

  for (const [primary, other, base, env] of [
    ['zh', 'en', 'https://local.invalid/', {}],
    ['en', 'zh', 'https://local.invalid/demo/', { CVTOP_PAGES: '1' }],
  ]) {
    const { cwd, save, build, run } = sandbox(t);
    save('resume.zh.yaml', { profile: { name: '林舟' }, projects: [{ name: '示例' }] });
    save('resume.en.yaml', { profile: { name: 'Example' } });
    save('config.yaml', { default_language: primary });
    build(env);
    run(process.execPath, ['scripts/verify.mjs'], env);
    const alternate = base + other + '/';
    for (const js of env.CVTOP_PAGES ? [true, false] : [true]) {
      const page = await site(cwd, base, js);
      await page.locator('a[hreflang="' + other + '"]').click();
      assert.equal(page.url(), alternate);
      await page.locator('a[hreflang="' + primary + '"]').click();
      assert.equal(page.url(), base);
      if (!js) {
        await page.close();
        continue;
      }
      for (const [old, target] of [
        ['index.html', base], [primary + '/', base],
        [primary + '/index.html', base], [other + '/index.html', alternate],
      ]) {
        const suffix = '?from=old#intro';
        await page.goto(base + old + suffix, { waitUntil: 'commit' });
        await page.waitForURL(target + suffix);
        const language = target === base ? primary : other;
        assert.equal(await page.locator('h1').innerText(), language === 'zh' ? '林舟' : 'Example');
      }
      await page.close();
    }
  }
});
