import { test } from 'node:test';
import assert from 'node:assert/strict';
import { timeline, trackFor } from '../src/lib/timeline.ts';
import { sandbox } from './fixture.mjs';

const today = '2026-04';
const group = (id, offset, ...rows) => ({
  id, offset, rows: rows.map(row => ({ projects: [], ...row })),
});

test('工作、项目、开源及文章共用最早年份，轨道顺序独立于栏目顺序', () => {
  const result = timeline([
    group('education', 0, { start: '2016-09', end: '2020-06' }),
    group('research', 1, { date: '2019-05' }),
    group('writing', 2, { date: '2024-11' }),
    group('projects', 3, { start: '2025-09', status: 'paused' }),
    group('opensource', 4, { start: '2022-05', end: '2024-02' }),
    group('experience', 5, { start: '2020-07', status: 'running' }),
  ], today);
  assert.deepEqual(result, {
    startYear: 2020, endYear: 2026,
    tracks: [
      { id: 'work', spans: [{ pid: 6, start: 6, length: 70 }] },
      { id: 'code', spans: [{ pid: 4, start: 68, length: 1 }, { pid: 5, start: 28, length: 22 }] },
      { id: 'write', spans: [{ pid: 3, start: 58, length: 1 }] },
    ],
  });
  assert.equal(trackFor('awards'), undefined);
});

test('无日期时不画图，未来月份的区间长度为零，到期后才显示', () => {
  const groups = [group('projects', 0, {})];
  assert.equal(timeline(groups, today), undefined);
  groups.push(group('experience', 1, { start: '2026-05', status: 'running' }));
  assert.deepEqual(timeline(groups, today).tracks[0].spans, [{ pid: 2, start: 4, length: 0 }]);
  groups.push(group('writing', 2, { date: '2025-12' }, { date: '2027-01' }));
  assert.deepEqual(timeline(groups, today), {
    startYear: 2025, endYear: 2026,
    tracks: [
      { id: 'work', spans: [{ pid: 2, start: 16, length: 0 }] },
      { id: 'write', spans: [{ pid: 3, start: 11, length: 1 }, { pid: 4, start: 24, length: 0 }] },
    ],
  });
  assert.deepEqual(timeline(groups, '2027-02').tracks.flatMap(t => t.spans.map(s => s.length)), [10, 1, 1]);
});

test('子项目和无日期条目占用 PID，单月不延伸，跨月区间截到当月', () => {
  const jobs = group('experience', 4,
    { start: '2026-01', end: '2026-02', projects: [{}, {}] },
    { projects: [{}] },
    { end: '2026-02' },
    { start: '2026-03', end: '2027-01' },
  );
  assert.deepEqual(timeline([jobs], today).tracks[0].spans, [
    { pid: 5, start: 0, length: 2 },
    { pid: 10, start: 1, length: 1 },
    { pid: 11, start: 2, length: 2 },
  ]);
});

test('静态页隐藏整张未开始的图和空轨道，只为网页可见条目预留区间', t => {
  const { save, build, read } = sandbox(t);
  save('config.yaml', {});
  save('resume.zh.yaml', {
    profile: { name: '示例' },
    projects: [{ name: 'Future', date: '9999-02' }, { name: 'Private', date: '9999-01', web: false }],
  });
  save('resume.en.yaml', {
    profile: { name: 'Example' },
    experience: [{ company: 'Past', start: '2000-04' }, { company: 'Future', start: '9999-03' }],
    writing: [{ name: 'Future article', date: '9999-05' }],
  });
  build();
  const zh = read('zh/index.html');
  assert.match(zh, /class="timeline"[^>]* hidden/);
  assert.match(zh, /class="meter code"[^>]* hidden/);
  assert.match(zh, /data-pid="1"[^>]* hidden/);
  assert.doesNotMatch(zh, /Private|9999-01|data-pid="2"/);
  const en = read('en/index.html');
  assert.doesNotMatch(en, /class="(?:timeline|meter work)"[^>]* hidden/);
  assert.match(en, /class="meter write"[^>]* hidden/);
  assert.match(en, /data-pid="2"[^>]* hidden/);
});

test('网页顺序与 PDF 独立，时间轴跳过隐藏记录、隐藏栏目及教育日期', t => {
  const { save, build, read, pdf, exportPdf } = sandbox(t);
  save('config.yaml', {
    section_order: ['experience', 'projects'], web_order: ['projects', 'experience'],
    sections: { writing: { web: false } },
  });
  save('resume.en.yaml', {
    profile: { name: 'Developer' },
    projects: [
      { name: 'NotOnWeb', date: '1999-01', web: false },
      { name: 'FirstOnWeb', date: '2020-07' },
    ],
    experience: [{ company: 'FirstInPrint', start: '2021-05', projects: [{ name: 'Child' }] }],
    education: [{ name: 'School', date: '2010-07' }],
    writing: [{ name: 'HiddenArticle', date: '2000-01' }],
  });
  build();
  const html = read('index.html');
  assert.match(html, /<header id="intro">.*?class="timeline"[^>]*data-year="2020".*?<\/header>/s);
  assert.doesNotMatch(html, /class="mascot"/);
  assert.match(html, /meter work.*data-pid="2".*meter code.*data-pid="1"/s);
  assert.doesNotMatch(html, /NotOnWeb|HiddenArticle|meter write|1999|2000\.01/);
  assert.match(html, /FirstOnWeb.*FirstInPrint/s);
  exportPdf();
  assert.match(pdf('exports/resume.en.pdf'), /FirstInPrint.*NotOnWeb.*FirstOnWeb/);
});
