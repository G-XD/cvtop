import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { sandbox } from './fixture.mjs';
import { stringify } from 'yaml';
import { loadSources } from '../src/lib/data.ts';
import { typst } from '../scripts/pdf.mjs';

const basic = { profile: { name: 'Test Developer' } };

test('拒绝缺失简历、缺失姓名、错误的日期、模块和展示开关', () => {
  const check = (value, settings = {}) => loadSources(stringify(settings), { en: stringify(value) });
  assert.throws(() => loadSources('{}', {}), /resume.zh.yaml.*resume.en.yaml/);
  assert.throws(() => loadSources('{}', { zh: stringify(basic), en: 'profile: {}' }), /resume.en.yaml.*profile.name/s);
  assert.throws(() => check({ profile: { name: ' ' } }), /profile.name/);
  assert.throws(() => check({ ...basic, skills: { langs: ['Java'], 'langs ': ['Rust'] } }),
    error => error.message.includes('skills.*') && !error.message.includes('langs'));
  assert.throws(() => check({ ...basic, writing: [{ name: 'X', date: '2023-13' }] }), /writing.0.date/);
  assert.throws(() => check({ ...basic, experience: [{ company: 'X', start: '2024-04', end: '2023-08' }] }), /experience.0.end/);
  assert.throws(() => check(basic, { sections: { writing: { web: 'false' } } }), /sections.writing.web/);
  assert.throws(() => check(basic, { section_order: ['writing', 'writing'] }), /section_order/);
  assert.throws(() => check(basic, { section_order: ['custom'] }), /section_order/);
  assert.throws(() => check({ ...basic, projects: [{ name: 'X', context: 10 }] }), /projects.0.context/);
  assert.throws(() => check({ ...basic, projects: [{ name: 'unsafe', url: 'javascript:alert(1)' }] }), /projects.0.url/);
});

const cn = {
  profile: {
    name: '林舟',
    contacts: [
      { type: 'email', value: 'both@example.com' },
      { type: 'email', value: 'webonly@example.com', pdf: false },
      { type: 'email', value: 'paperonly@example.com', web: false },
      { type: 'website', value: 'https://hidden.example.com', web: false, pdf: false },
    ],
  },
  summary: '中英两份独立资料 **A1**、`B2` 和 [C3](https://example.com/guide)。',
  skills: { languages: ['SharedSkill', { text: 'HiddenSkill', web: false }] },
  experience: [
    { company: 'SharedEmployer', start: '2020-01', end: '2020-12', projects: [
      { name: 'SharedChild', context: 'WebCaption', details: 'OnlyInDetails', highlights: [
        { text: 'ScreenLine', pdf: false }, { text: 'PrintLine', web: false }, 'SharedLine',
      ] },
      { name: 'ScreenChild', pdf: false }, { name: 'PrintChild', context: 'SecretCaption', web: false },
      { name: 'HiddenChild', web: false, pdf: false },
    ] },
    { company: 'ScreenJob', pdf: false, start: '2020-12', end: '2021-02',
      projects: [{ name: 'ScreenDescendant', pdf: true }] },
    { company: 'PrintJob', web: false, start: '2021-06', end: '2021-08',
      projects: [{ name: 'PrintDescendant', context: 'SecretParentCaption', web: true }] },
  ],
  projects: [{ name: 'FirstProject' }, { name: 'ScreenExtra', pdf: false, highlights: [
    { text: 'NotInCaption', web: false }, 'First **visible** [link](https://example.com)',
  ] }],
  opensource: [{ name: 'NoRowsLeft', web: false, pdf: false }],
  education: [],
  writing: [{ name: 'PrintStory', date: '2020-01', web: true }],
  research: [{ name: 'ScreenResearch', pdf: true }],
  awards: [{ name: 'LastAward' }],
};

test('双语、父级隐藏、空模块、重叠工龄、分端连续编号及独立样例顺序', t => {
  const { save, read, build, run, pdf, exportPdf } = sandbox(t);
  save('config.yaml', {
    default_language: 'en', default_theme: 'mocha',
    decorations: { mascot: false, cursor: false, footer: false, highlight: false },
    section_order: ['projects', 'experience', 'research'],
    sections: { writing: { web: false }, research: { pdf: false }, skills: { pdf: false } },
  });
  save('resume.zh.yaml', cn);
  save('resume.en.yaml', {
    ...basic, section_order: ['awards'], projects: [{ name: 'SecondEnglish' }],
    awards: [{ name: 'FirstEnglish' }], writing: [{ name: 'PaperText' }],
    sections: { writing: { web: true } },
  });
  build();
  const index = read('index.html');
  const en = read('en/index.html');
  const web = read('zh/index.html');
  exportPdf();
  const paper = pdf('exports/resume.zh.pdf');
  const english = pdf('exports/resume.en.pdf');
  assert.match(index, /lang="en" data-theme="mocha"/);
  assert.doesNotMatch(index + web, /class="(cursor|mascot|timeline|emphasis)"/);
  assert.match(index, /<footer class="no-legend">/);
  assert.doesNotMatch(paper, /F1简介/);
  assert.match(web, /<dialog id="inspect".*<dialog id="keys".*<div id="finder" role="search" hidden/s);
  assert.doesNotMatch(web, /<dialog id="finder"/);
  assert.match(web, /<details>\s*<summary class="row columns">.*OnlyInDetails.*<\/details>/s);
  const rows = [...web.matchAll(/<summary class="row columns">(.*?)<\/summary>/gs)].map(m => m[1]);
  assert.match(rows[1], /<span class="context">First visible link<\/span>/);
  assert.match(rows[3], /├─.*SharedChild.*2020\.01 - 2020\.12.*<span class="context">WebCaption<\/span>/s);
  assert.match(rows[4], /└─.*ScreenChild/s);
  assert.doesNotMatch(rows.join(''), /OnlyInDetails|<a |href=/);
  assert.doesNotMatch(read('terminal.js'), /PrintChild|PrintLine|PrintJob|SharedEmployer|paperonly|WebCaption|SecretCaption/);
  assert.doesNotMatch(index + en + web, /resume\.(zh|en)\.pdf|data-key="F8"|download=/);
  assert.match(index, /href="\.\/zh\/index\.html"/);
  assert.match(en, /href="\.\.\/zh\/index\.html"/);
  assert.match(web, /href="\.\.\/en\/index\.html"/);
  assert.match(en, /FirstEnglish.*SecondEnglish/s);
  assert.doesNotMatch(index + en, /林舟|PaperText|SharedEmployer/);
  assert.match(english, /FirstEnglish.*SecondEnglish.*PaperText/);
  assert.match(web, /<strong>A1<\/strong>.*<code>B2<\/code>.*<a href="https:\/\/example.com\/guide">C3<\/a>/s);
  assert.match(paper, /A1、B2和C3/);
  assert.doesNotMatch(paper, /\*\*|https:\/\/example.com\/guide/);
  for (const token of ['SharedChild', 'SharedEmployer', 'SharedLine', 'both@example.com', 'LastAward']) {
    assert.ok(web.includes(token) && paper.includes(token), token);
  }
  for (const token of ['ScreenChild', 'ScreenJob', 'ScreenDescendant', 'ScreenLine', 'ScreenResearch',
    'webonly@example.com', 'WebCaption', 'OnlyInDetails', 'ScreenExtra', 'SharedSkill']) {
    assert.ok(web.includes(token) && !paper.includes(token), token);
  }
  for (const token of ['PrintJob', 'PrintChild', 'PrintLine', 'PrintDescendant', 'PrintStory', 'paperonly@example.com']) {
    assert.ok(!web.includes(token) && paper.includes(token), token);
  }
  assert.doesNotMatch(web + paper, /HiddenSkill|hidden.example.com|NoRowsLeft|HiddenChild|NotInCaption|SecretCaption|SecretParentCaption|开源贡献|教育背景/);
  assert.match(web, /UPTIME<\/b> <span>1 年 2 个月/);
  assert.match(paper, /UPTIME1年3个月.*林舟/);
  assert.doesNotMatch(paper + english, /PIDNAME|STATUS|F1简介|F1Profile/);
  assert.deepEqual([...web.matchAll(/<span class="pid">(\d+)<\/span>/g)].map(m => m[1]),
    ['001', '002', '003', '004', '005', '006', '007', '008', '009']);
  assert.match(web, /FirstProject.*ScreenExtra.*SharedEmployer.*ScreenJob.*ScreenResearch.*LastAward/s);
  assert.match(paper, /001FirstProject.*002SharedEmployer.*003PrintJob.*004PrintStory.*005LastAward/);
  run(typst, ['compile', '--ignore-system-fonts', '--font-path', 'fonts', '--input', 'theme=mocha', 'resume.typ', 'dark.pdf']);
  assert.equal(pdf('dark.pdf'), english);
});

test('仅英文、仅姓名、默认语言回退，不生成另一种语言的页面或入口', t => {
  const { save, read, build, pdf, cwd, run, exportPdf } = sandbox(t);
  save('config.yaml', { default_language: 'zh' });
  save('resume.en.yaml', basic);
  build();
  for (const file of ['index.html', 'en/index.html']) {
    const html = read(file);
    assert.match(html, /lang="en"/);
    assert.match(html, /Test Developer/);
    assert.doesNotMatch(html, /hreflang=|resume.zh.pdf|<section |<span>PID<\/span>|UPTIME|<dialog |data-search|src="[^"]*terminal.js/);
  }
  assert.ok(!existsSync(join(cwd, 'dist/zh')));
  exportPdf();
  assert.ok(!existsSync(join(cwd, 'exports/resume.zh.pdf')));
  assert.match(pdf('exports/resume.en.pdf'), /TestDeveloper/);
  run(process.execPath, ['scripts/verify.mjs']);
});

test('个人资料及联系方式隐藏时，网页标题和 PDF 元数据也不保留姓名', t => {
  const { save, read, build, run, pdf, exportPdf } = sandbox(t);
  save('config.yaml', { sections: { profile: { web: false, pdf: false } } });
  save('resume.zh.yaml', {
    profile: { name: 'HiddenName', user: 'PrivateUser', contacts: [{ type: 'email', value: 'private@example.com' }] },
    section_order: ['education', 'skills', 'summary'],
    education: [{ name: 'University' }], summary: 'VisibleSummary', skills: { tools: ['VisibleSkill'] },
  });
  build();
  const html = read('index.html');
  exportPdf();
  const paper = pdf('exports/resume.zh.pdf');
  assert.match(html, /University.*VisibleSkill.*VisibleSummary/s);
  assert.match(paper, /University.*VisibleSkill.*VisibleSummary/);
  assert.doesNotMatch(html + paper + run('pdfinfo', ['exports/resume.zh.pdf']), /HiddenName|PrivateUser|private@example.com/);
});

test('网页筛选后没有正文时提示对应语言，允许有意留空', t => {
  const { save, build, read } = sandbox(t);
  save('config.yaml', {});
  save('resume.zh.yaml', { profile: { name: 'HiddenName', web: false } });
  save('resume.en.yaml', basic);
  const log = build();
  assert.match(log, /resume\.zh\.yaml.*网页没有可见内容/);
  assert.doesNotMatch(log, /HiddenName|resume\.en\.yaml.*网页没有可见内容/);
  assert.doesNotMatch(read('zh/index.html'), /HiddenName/);
});
