import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { sandbox } from './fixture.mjs';

test('缺失姓名时构建失败，错误标明文件和字段', t => {
  const { save, build, cwd } = sandbox(t);
  save('config.yaml', {});
  save('resume.en.yaml', { profile: { name: 'Valid' } });
  save('resume.zh.yaml', { profile: {} });
  assert.throws(build, error => /resume.zh.yaml.*profile.name/s.test(error.stderr));
  assert.ok(!existsSync(join(cwd, 'dist', 'index.html')));
});

test('npm run build 拒绝误放在 public 子目录中的私人资料', t => {
  const { cwd, save, run } = sandbox(t);
  save('config.yaml', {});
  save('resume.zh.yaml', { profile: { name: 'Example' } });
  mkdirSync(join(cwd, 'public', 'notes'));
  save('public/notes/resume.zh.local.yaml', { summary: 'PrivateNote' });
  const build = () => process.env.npm_execpath
    ? run(process.execPath, [process.env.npm_execpath, 'run', 'build'])
    : run('npm', ['run', 'build']);
  assert.throws(build, error => error.status !== 0 &&
    error.stderr.includes('意外的发布文件或链接 notes/resume.zh.local.yaml') &&
    !/PrivateNote/.test(error.stdout + error.stderr));
  assert.ok(!existsSync(join(cwd, 'dist', 'notes', 'resume.zh.local.yaml')));
});

test('单语模板能部署到子路径，发布检查会拦截坏链接、绝对路径和原始资料', t => {
  const { save, read, build, run, cwd } = sandbox(t);
  const verify = () => run(process.execPath, ['scripts/verify.mjs']);
  save('config.yaml', { default_language: 'zh' });
  save('resume.en.yaml', { profile: { name: 'New Owner' }, projects: [{ name: 'Sample' }] });
  build();
  verify();
  const license = join(cwd, 'dist', 'licenses', 'cvtop.txt');
  assert.equal(read('licenses/cvtop.txt'), readFileSync('LICENSE', 'utf8'));
  writeFileSync(license, 'different license');
  assert.throws(verify, error => error.stderr.includes('模板许可与 LICENSE 不一致'));
  copyFileSync('LICENSE', license);
  const script = join(cwd, 'dist', 'terminal.js');
  const original = read('terminal.js');
  writeFileSync(script, "import './unbundled.js';");
  assert.throws(verify, error => /SyntaxError/.test(error.stderr));
  writeFileSync(script, original);
  const page = join(cwd, 'dist', 'en', 'index.html');
  const html = read('en/index.html');
  for (const [from, to] of [
    ['../fonts/mono-Regular.woff2', '/fonts/mono-Regular.woff2'],
    ['../terminal.js', '/terminal.js'],
    ['#projects', '#wrong'],
  ]) {
    assert.ok(html.includes(from), from);
    writeFileSync(page, html.replace(from, to));
    assert.throws(verify, error => error.stderr.includes(to), to);
  }
  writeFileSync(page, html.replace('</nav>', '<a href="https://example.com/resume.en.pdf" download>PDF</a></nav>'));
  assert.throws(verify, error => /不能提供简历下载/.test(error.stderr));
  writeFileSync(page, html);
  save('dist/resume.en.yaml', { profile: { name: 'Do not upload' } });
  assert.throws(verify, error => /意外的发布文件.*resume.en.yaml/.test(error.stderr));
});

test('导出双语 PDF 与网站构建互不影响，发布检查拒绝未链接的 PDF', t => {
  const { save, run, build, cwd, exportPdf } = sandbox(t);
  save('config.yaml', {});
  save('resume.zh.yaml', { profile: { name: '林舟' } });
  save('resume.en.yaml', { profile: { name: 'Zhou Lin' } });
  const verify = () => run(process.execPath, ['scripts/verify.mjs']);
  const local = join(cwd, 'exports/resume.zh.pdf');
  const published = join(cwd, 'dist/resume.zh.pdf');
  exportPdf();
  assert.ok(!existsSync(join(cwd, 'dist')));
  const original = readFileSync(local);
  // Simulate rebuilding over a previous version that served the PDF.
  mkdirSync(join(cwd, 'dist'));
  copyFileSync(local, published);
  build();
  assert.deepEqual(readFileSync(local), original);
  verify();
  exportPdf();
  verify();
  for (const [lang, title] of [['zh', '个人简历'], ['en', 'Resume']]) {
    const file = 'exports/resume.' + lang + '.pdf';
    const boxes = run('pdftotext', ['-bbox', file, '-']);
    assert.ok(boxes.includes(title + '</title>'), file + ' 语言与文件名不符');
    assert.match(boxes, /<page width="595\.27\d*" height="841\.8\d*">[\s\S]*?<word /);
  }
  copyFileSync(local, published);
  assert.throws(verify, error => /意外的发布文件.*resume\.zh\.pdf/.test(error.stderr));
});
