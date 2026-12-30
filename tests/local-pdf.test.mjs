import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appendFileSync, chmodSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { sandbox } from './fixture.mjs';

test('仅公开资料、空补丁和无关补充均使用校验后的项目链接', t => {
  const { save, run, exportPdf, pdf } = sandbox(t);
  save('config.yaml', {});
  save('resume.zh.yaml', {
    profile: { name: 'Demo' },
    projects: [{ name: 'Project', url: ' https://example.com/test ' }],
  });
  const file = 'exports/resume.zh.pdf';
  for (const patch of [undefined, {}, { summary: 'Local' }]) {
    if (patch) save('resume.zh.local.yaml', patch);
    exportPdf();
    assert.ok(run('pdfinfo', ['-url', file]).split(/\s+/).includes('https://example.com/test'));
    assert.equal(pdf(file).includes('Local'), !!patch?.summary);
  }
});

test('仅在合并后没有可见内容时提示对应语言，仍允许生成 PDF', t => {
  const { save, exportPdf, pdf } = sandbox(t);
  save('config.yaml', { sections: { projects: { pdf: false } } });
  for (const lang of ['zh', 'en']) {
    save('resume.' + lang + '.yaml', {
      profile: { name: 'Demo', pdf: false }, projects: [{ name: 'Hidden' }],
      skills: { tools: [{ text: 'HiddenSkill', pdf: false }] },
    });
  }
  save('resume.zh.local.yaml', { summary: 'LocalOnly' });
  const output = exportPdf();
  assert.match(output, /resume\.en\.pdf.*没有可见内容/);
  assert.doesNotMatch(output, /resume\.zh\.pdf.*没有可见内容|LocalOnly/);
  assert.match(pdf('exports/resume.zh.pdf'), /LocalOnly/);
  assert.doesNotMatch(pdf('exports/resume.en.pdf'), /Demo|Hidden/);
});

test('第二个目标为同名目录时保留第一份 PDF 和用户目录', t => {
  const { cwd, save, exportPdf } = sandbox(t);
  save('config.yaml', {});
  save('resume.zh.yaml', { profile: { name: 'Original' } });
  exportPdf();
  const zh = join(cwd, 'exports/resume.zh.pdf');
  const original = readFileSync(zh);
  const en = join(cwd, 'exports/resume.en.pdf');
  mkdirSync(en);
  save('resume.zh.yaml', { profile: { name: 'Updated' } });
  save('resume.en.yaml', { profile: { name: 'English' } });
  assert.throws(exportPdf, error => /resume\.en\.pdf/.test(error.stderr) && !error.stdout.includes('生成'));
  assert.deepEqual(readFileSync(zh), original);
  assert.ok(statSync(en).isDirectory());
});

test('双语 PDF 独立补充资料和项目，只有工作经历按开始月份倒序合并', t => {
  const { save, exportPdf, pdf } = sandbox(t);
  save('config.yaml', {});
  save('resume.zh.yaml', {
    profile: {
      name: '林舟', role: '原职位', city: '杭州',
      contacts: [{ type: 'email', value: 'public@example.com' }],
    },
    summary: '原简介',
    skills: { languages: ['Go'], tools: ['OldTool'] },
    experience: [
      { company: '早期公司', start: '2020-01', end: '2020-12' },
      { id: 'current', company: '现公司', start: '2024-01', end: '2024-12', projects: [
        { id: 'gateway', name: '推理网关', stack: ['OldStack'], highlights: ['原有成果'] },
        { name: '公开项目' },
      ] },
    ],
    projects: [{ name: '旧工具', start: '2020-01' }, { name: '新工具', start: '2022-01' }],
  });
  save('resume.zh.local.yaml', {
    profile: { role: '新职位', contacts: [{ type: 'email', value: 'local@example.com' }] },
    summary: '投递简介',
    skills: { tools: ['NewTool'] },
    experience: [
      { id: 'current', projects: [
        { id: 'gateway', stack: ['NewStack'], highlights: ['补充成果'] },
        { name: '内部计费', description: '账单结算' },
      ] },
      { company: '金融公司', start: '2022-01', end: '2022-12', projects: [{ name: '风控系统' }] },
    ],
    projects: [{ name: '私人工具', start: '2025-01', highlights: ['本地成果'] }],
  });
  save('resume.en.yaml', { profile: { name: 'Lin' }, projects: [{ id: 'cli', name: 'SharedCLI' }] });
  save('resume.en.local.yaml', { projects: [{ id: 'cli', description: 'PrivateEnglish' }] });
  exportPdf();
  const zh = pdf('exports/resume.zh.pdf');
  const en = pdf('exports/resume.en.pdf');
  assert.match(zh, /UPTIME3年.*林舟.*新职位.*杭州.*投递简介.*local@example\.com.*Go.*NewTool/);
  assert.match(zh, /001现公司.*推理网关.*NewStack.*原有成果.*补充成果.*公开项目.*内部计费.*账单结算/);
  assert.match(zh, /002金融公司.*风控系统.*003早期公司.*004旧工具.*005新工具.*006私人工具.*本地成果/);
  assert.doesNotMatch(zh, /原职位|原简介|public@example|OldTool|OldStack|PrivateEnglish/);
  assert.match(en, /Lin.*SharedCLI.*PrivateEnglish/);
  assert.doesNotMatch(en, /林舟|金融公司|私人工具|local@example/);
});

test('即使私人条目标记 web: true，包含时间轴、搜索和字体的整个站点也不变', t => {
  const { cwd, save, build, exportPdf, read } = sandbox(t);
  const root = join(cwd, 'dist');
  function snapshot() {
    build();
    const files = readdirSync(root, { recursive: true, withFileTypes: true });
    return Object.fromEntries(files.filter(f => f.isFile()).map(f => {
      const path = join(f.parentPath, f.name);
      return [relative(root, path), readFileSync(path)];
    }));
  }
  save('config.yaml', {});
  save('resume.en.yaml', { profile: { name: 'Public' }, experience: [{ company: 'First', start: '2020-01' }] });
  const before = snapshot();
  save('resume.en.local.yaml', {
    profile: { name: 'PrivateName' },
    experience: [{ company: 'PrivateJob', start: '1998-01', web: true, projects: [{ name: '隐私项目' }] }],
  });
  exportPdf();
  const after = snapshot();
  assert.doesNotMatch(read('index.html') + read('en/index.html') + read('terminal.js'), /PrivateName|PrivateJob|隐私项目/);
  assert.deepEqual(Object.keys(after).sort(), Object.keys(before).sort());
  for (const file of Object.keys(before)) assert.ok(before[file].equals(after[file]), file);
});

test('导出报错保留定位信息，不打印私人 YAML 原文、字段名、技能分类或 id', t => {
  const { cwd, save, exportPdf } = sandbox(t);
  save('config.yaml', {});
  save('resume.zh.yaml', { profile: { name: 'Example' } });
  const file = 'resume.zh.local.yaml';
  for (const [source, location] of [
    ['summary: !private SecretText', /第 1 行，第 \d+ 列.*YAML/],
    ['summary: [SecretText', /第 \d+ 行.*YAML/],
    ['? [SecretKey]\n: value', /根节点.*未知字段/],
    ['profile: {SecretKey: value}', /profile.*未知字段/],
    ['skills: {SecretCategory: [false]}', /skills\.\*\.0/],
    ['projects: [{id: SecretId}]', /projects\.0\.id.*找不到/],
    ['projects: [{id: SecretId}, {id: SecretId}]', /projects\.1\.id.*重复/],
  ]) {
    writeFileSync(join(cwd, file), source);
    assert.throws(exportPdf, error => {
      assert.ok(error.stderr.includes(file));
      assert.match(error.stderr, location);
      assert.doesNotMatch(error.stdout + error.stderr, /Secret/);
      return true;
    });
  }
});

test('任一语言的私人引用重复或找不到时，保留两份已导出的 PDF', t => {
  const { cwd, save, exportPdf } = sandbox(t);
  save('config.yaml', {});
  const files = ['zh', 'en'].map(lang => {
    save('resume.' + lang + '.yaml', { profile: { name: lang }, projects: [{ id: 'cli', name: 'CLI' }] });
    return join(cwd, 'exports/resume.' + lang + '.pdf');
  });
  exportPdf();
  const previous = files.map(file => readFileSync(file));
  for (const [lang, ids] of [['en', ['missing']], ['zh', ['cli', 'cli']]]) {
    const invalid = 'resume.' + lang + '.local.yaml';
    save('resume.' + (lang === 'en' ? 'zh' : 'en') + '.local.yaml', { summary: 'Changed' });
    save(invalid, { projects: ids.map(id => ({ id, description: 'Update' })) });
    assert.throws(exportPdf, error => error.stderr.includes(invalid));
    files.forEach((file, i) => assert.ok(previous[i].equals(readFileSync(file)), file));
  }
});

test('替换旧文件时收紧权限，第二份编译失败时清理临时数据并保留旧版本', t => {
  const { cwd, save, exportPdf } = sandbox(t);
  save('config.yaml', {});
  for (const lang of ['zh', 'en']) {
    save('resume.' + lang + '.yaml', { profile: { name: lang } });
    save('resume.' + lang + '.local.yaml', { summary: 'Local' });
  }
  exportPdf();
  const dir = join(cwd, 'exports');
  const files = ['resume.en.pdf', 'resume.zh.pdf'];
  const zh = join(dir, files[1]);
  if (process.platform !== 'win32') {
    chmodSync(zh, 0o644);
    exportPdf();
    assert.equal(statSync(zh).mode & 0o077, 0);
  }
  assert.deepEqual(readdirSync(dir).sort(), files);
  const original = files.map(name => readFileSync(join(dir, name)));
  save('resume.zh.local.yaml', { summary: 'Changed' });
  appendFileSync(join(cwd, 'resume.typ'), '\n#assert(lang != "en", message: "ForcedFailure")\n');
  assert.throws(exportPdf, error => error.stderr.includes('ForcedFailure'));
  assert.deepEqual(readdirSync(dir).sort(), files);
  files.forEach((name, i) => assert.ok(original[i].equals(readFileSync(join(dir, name)))));
});
