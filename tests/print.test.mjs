import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { languages } from '../src/lib/data.ts';
import { printFixture, sandbox } from './fixture.mjs';

test('在独立副本中只导出公开简历，检查语言、A4 纸张和每一页的可提取文本', t => {
  const labels = JSON.parse(readFileSync('labels.json', 'utf8'));
  const { copy, extract, exportPdf } = sandbox(t);
  const available = languages.filter(lang => existsSync('resume.' + lang + '.yaml'));
  copy(['config.yaml', ...available.map(lang => 'resume.' + lang + '.yaml')]);
  exportPdf();
  for (const lang of available) {
    const file = 'exports/resume.' + lang + '.pdf';
    const boxes = extract(file, '-bbox');
    assert.ok(boxes.includes(labels[lang].title + '</title>'), file + ' 语言与文件名不符');
    const sheets = [...boxes.matchAll(/<page width="([\d.]+)" height="([\d.]+)">([\s\S]*?)<\/page>/g)];
    assert.ok(sheets.length, file + ' 没有页面');
    for (const [, width, height, content] of sheets) {
      assert.ok(Math.abs(Number(width) - 595.276) < 0.1 && Math.abs(Number(height) - 841.89) < 0.1,
        file + ' 包含非 A4 页面');
      assert.ok(content.includes('<word '), file + ' 缺少可提取的文字');
    }
  }
});

function standalone(t, lang, cv, config = {}) {
  const { compile, extract, run, save } = printFixture(t);
  save('config.yaml', config);
  save('resume.' + lang + '.yaml', cv);
  compile(lang);
  const text = extract('result.pdf');
  const pages = text.split('\f').filter(s => s.trim()).map(s => s.replace(/\s/g, ''));
  return { pages, text, run };
}

test('单页 PDF 保留工龄、编号、成果和链接，不显示表头、状态列和页脚', t => {
  const { pages, run } = standalone(t, 'zh', {
    profile: { name: '林舟', contacts: [
      { type: 'email', value: 'dev@example.com' }, { type: 'website', value: 'https://example.com' },
    ] },
    experience: [
      { company: 'Alpha', start: '2020-01', end: '2020-12', status: 'done', projects: [
        { name: 'Gateway', description: '方法', highlights: ['成果甲', '成果乙'] },
      ] },
      { company: 'Hidden', start: '2018-01', end: '2019-12', pdf: false },
    ],
    projects: [{ name: 'Trace', status: 'running', url: 'https://example.com/trace' }],
    education: [{ name: 'University', role: '本科', date: '2019-06' }],
  });
  assert.equal(pages.length, 1);
  assert.match(pages[0], /^.*UPTIME1年.*林舟.*工作经历001Alpha.*Gateway成果甲成果乙方法/);
  assert.match(pages[0], /个人项目002Trace.*教育背景003University本科2019\.06$/);
  assert.doesNotMatch(pages[0], /PID|STATUS|running|done|Hidden|F1|EXPERIENCE|PROJECTS|EDUCATION/);
  const urls = run('pdfinfo', ['-url', 'result.pdf']);
  for (const url of ['mailto:dev@example.com', 'https://example.com', 'https://example.com/trace']) {
    assert.ok(urls.split(/\s+/).includes(url), url);
  }
});

test('跨页的子项目保留全部成果，首页、链接、页码、A4 边界与嵌入字体正确', t => {
  const markers = Array.from({ length: 80 }, (_, i) => 'LOG' + String(i + 1).padStart(3, '0'));
  const url = 'https://example.com/' + 'streaming'.repeat(18) + '/end';
  const { pages, run } = standalone(t, 'zh', {
    profile: { name: '林舟', contacts: [
      { type: 'email', value: 'print@example.com' }, { type: 'website', value: url },
    ] },
    experience: [{
      company: '栖岚智能科技有限责任公司（杭州）分布式基础设施研发中心与云原生工程事业群',
      role: '高级后端工程师', status: 'running',
      projects: [
        { name: 'Streaming', details: 'WebOnly', highlights: markers.map(m => m + ' 校验故障切换和延迟。') },
        { name: 'ShortNode', highlights: ['KeepTogether'] },
      ],
    }],
    ...Object.fromEntries(['projects', 'opensource', 'education', 'writing', 'research', 'awards']
      .map(id => [id, [{ name: 'Entry-' + id }]])),
  });
  assert.ok(pages.length >= 3);
  assert.match(pages[0], /林舟.*云原生工程事业群.*LOG001/);
  assert.doesNotMatch(pages.slice(1).join(''), /林舟|@dev/);
  assert.doesNotMatch(pages.join(''), /WebOnly|UPTIME|至今/);
  assert.deepEqual(pages.join('').match(/LOG\d{3}/g), markers);
  assert.ok(pages.some(p => p.includes('ShortNodeKeepTogether')));
  for (const [i, page] of pages.entries()) {
    assert.doesNotMatch(page, /F1简介|F10主页|PID|STATUS/);
    assert.ok(page.endsWith((i + 1) + '/' + pages.length));
  }
  assert.ok(run('pdfinfo', ['-url', 'result.pdf']).includes(url));
  const fonts = run('pdffonts', ['result.pdf']).trim().split('\n').slice(2);
  assert.ok(fonts.some(s => s.includes('CvtopHan')) && fonts.some(s => s.includes('JetBrainsMono')));
  for (const font of fonts) assert.match(font, /yes\s+yes\s+yes/);
  const boxes = run('pdftotext', ['-bbox', 'result.pdf', '-']);
  const sheets = [...boxes.matchAll(/<page width="595\.27\d*" height="841\.8\d*">([\s\S]*?)<\/page>/g)];
  assert.equal(sheets.length, pages.length);
  for (const [i, sheet] of sheets.entries()) {
    const words = [...sheet[1].matchAll(/<word xMin="([\d.-]+)" yMin="([\d.-]+)" xMax="([\d.-]+)" yMax="([\d.-]+)">([^<]*)/g)];
    const footer = words.filter(([, , y]) => +y > 805);
    assert.equal(footer.map(w => w[5]).join(''), (i + 1) + '/' + pages.length);
    const footerTop = Math.min(...footer.map(w => +w[2]));
    for (const [, x, y, right, bottom, word] of words) {
      assert.ok(+x >= 39 && +right <= 556 && +y >= 30 && +bottom < 827, word + ' 超出页边距');
      if (+y < footerTop) assert.ok(+bottom < footerTop - 4, word + ' 与页脚重叠');
    }
  }
});

test('单行邮箱、账户名和项目名称原样保留，不插入不可见字符', t => {
  const email = 'alexander.smith@example.com';
  const github = 'github.com/sample-project-team';
  const project = 'ExampleProjectLongEnoughForAFailure';
  const { text, run } = standalone(t, 'en', {
    profile: { name: 'Alex', contacts: [
      { type: 'email', value: email }, { type: 'github', value: 'https://' + github },
    ] },
    projects: [{ name: project }],
  });
  for (const value of [email, github, project]) assert.ok(text.includes(value), value);
  assert.ok(run('pdfinfo', ['-url', 'result.pdf']).includes('mailto:' + email));
});

test('独立编译时忽略网址前后空格', t => {
  const { text, run } = standalone(t, 'zh', {
    profile: { name: 'Demo', contacts: [{ type: 'website', value: ' https://example.com ' }] },
    projects: [{ name: 'Project', url: ' https://example.com/test ' }],
  });
  assert.match(text, /web[ \t]+example\.com/);
  assert.ok(run('pdfinfo', ['-url', 'result.pdf']).split(/\s+/).includes('https://example.com/test'));
});

test('长英文姓名和网址可换行，单页只保留正文和可点击链接', t => {
  const url = 'https://example.com/' + 'observability'.repeat(14);
  const { pages, text, run } = standalone(t, 'en', {
    profile: {
      name: 'Alexandra Montgomery-Williams', role: 'Senior Platform Engineer',
      contacts: [{ type: 'website', value: url }],
    },
    experience: [{ company: 'NoDate', status: 'running', projects: [] }],
    projects: [{ name: 'Tiny', description: 'Read [the guide](' + url + ').' }],
  }, { decorations: { mascot: false, cursor: false, highlight: false, footer: false } });
  assert.equal(pages.length, 1);
  assert.match(text, /web[ \t]+example\.com\//);
  assert.match(pages[0], /AlexandraMontgomery-Williams.*SeniorPlatformEngineer.*NoDate.*Tiny.*Readtheguide\.$/);
  assert.doesNotMatch(pages[0], /PID|STATUS|F1|UPTIME|Present|running/);
  assert.ok(run('pdfinfo', ['-url', 'result.pdf']).includes(url));
});
