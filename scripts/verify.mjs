import assert from 'node:assert/strict';
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { Script } from 'node:vm';
import { parse } from 'yaml';

const assets = ['mascot.svg', 'licenses/han-sans.txt', 'licenses/jetbrains-mono.txt', 'licenses/catppuccin.txt'];

function checkFiles(root, expected) {
  assert.ok(lstatSync(root).isDirectory(), root + ' 必须是普通目录');
  const files = new Set();
  for (const item of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (item.isDirectory()) continue;
    const path = join(item.parentPath, item.name);
    const file = relative(root, path).split(sep).join('/');
    assert.ok(item.isFile() && expected.has(file), '意外的发布文件或链接 ' + file);
    assert.ok(lstatSync(path).size, '文件为空 ' + file);
    files.add(file);
  }
  for (const file of expected) assert.ok(files.has(file), '缺少发布文件 ' + file);
  return files;
}

// Astro copies public/ verbatim. Stop before a misplaced file reaches dist/.
if (process.argv[2] === '--public') {
  checkFiles('public', new Set(assets));
  process.exit(0);
}

const read = path => readFileSync(join('dist', path));
const languages = ['zh', 'en'].filter(code => existsSync('resume.' + code + '.yaml'));
assert.ok(languages.length, '找不到简历文件');
const preferred = parse(readFileSync('config.yaml', 'utf8')).default_language ?? 'zh';
const main = languages.includes(preferred) ? preferred : languages[0];
const pages = new Map([['index.html', main], ...languages.map(code => [code + '/index.html', code])]);
const fonts = ['mono', 'han'].flatMap(family =>
  ['Regular', 'Bold'].map(weight => 'fonts/' + family + '-' + weight + '.woff2'));
const files = checkFiles('dist', new Set([...assets, ...pages.keys(), ...fonts, 'terminal.js', 'licenses/cvtop.txt']));
assert.ok(read('licenses/cvtop.txt').equals(readFileSync('LICENSE')), '模板许可与 LICENSE 不一致');
// Browsers load this as a classic script, including from file://. Parse only.
new Script(read('terminal.js').toString(), { filename: 'terminal.js' });
for (const font of fonts) assert.equal(read(font).toString('ascii', 0, 4), 'wOF2', font);

// Resolve the generated markup twice. An accidental root-absolute URL works on
// a domain root but breaks on a GitHub Pages project site.
for (const [file, lang] of pages) {
  const html = read(file).toString();
  assert.ok(html.includes('<html lang="' + (lang === 'zh' ? 'zh-CN' : 'en') + '"'), file);
  const refs = [...html.matchAll(/<(?:a|script|link)\b[^>]*?\s(?:src|href)="([^"]+)"[^>]*>/g)];
  for (const [tag, ref] of refs) {
    assert.ok(!/\sdownload(?:\s|=|>)/i.test(tag) && !/(?:^|\/)resume\.(zh|en)\.pdf(?:$|[?#])/i.test(ref),
      file + ' 不能提供简历下载');
  }
  const styles = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('');
  const urls = [...styles.matchAll(/url\(["']?([^)'"]+)["']?\)/g)].map(m => m[1]);
  for (const base of ['/', '/sample-repo/']) {
    const here = new URL(base + file, 'https://local.invalid');
    const resolve = ref => {
      const url = new URL(ref, here);
      const target = url.pathname.slice(base.length) + (url.pathname.endsWith('/') ? 'index.html' : '');
      assert.ok(url.origin === here.origin && url.pathname.startsWith(base) && files.has(target),
        file + ' → ' + ref + ' 在 ' + base + ' 下无效');
      if (url.hash) assert.ok(read(target).toString().includes('id="' + url.hash.slice(1) + '"'), ref);
      return target;
    };
    assert.deepEqual(urls.map(resolve).sort(), [...fonts].sort(), file + ' 字体路径错误');
    const menu = [];
    const assets = [];
    for (const [tag, ref] of refs) {
      if (/^<a\b/.test(tag) && /^(?:https?:\/\/|mailto:)/.test(ref)) continue;
      const target = resolve(ref);
      if (/^<(?:link|script)\b/.test(tag)) assets.push(target);
      const code = tag.match(/\bhreflang="(\w+)"/)?.[1];
      if (code) {
        const suffix = process.env.CVTOP_PAGES === '1' ? '/' : '/index.html';
        assert.ok(ref.endsWith(suffix), file + ' 语言链接应以 ' + suffix + ' 结尾');
        assert.equal(target, code === main ? 'index.html' : code + '/index.html');
        menu.push(code);
      }
    }
    const required = html.includes('<dialog id="inspect"') ? ['mascot.svg', 'terminal.js'] : ['mascot.svg'];
    assert.deepEqual(assets, required, file + ' 缺少图标或脚本');
    assert.deepEqual(menu, languages.filter(code => code !== lang), file + ' 语言切换有误');
  }
}
console.log('已检查 ' + pages.size + ' 个页面和全部站点资源。根路径及仓库子路径有效，发布目录不含 PDF。');
