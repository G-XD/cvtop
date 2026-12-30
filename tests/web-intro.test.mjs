import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sandbox } from './fixture.mjs';

test('网页独立简介不影响 PDF，网页隐藏设置对两份简介都生效', t => {
  const { save, read, build, pdf, exportPdf } = sandbox(t);
  save('config.yaml', {});
  const data = {
    profile: { name: 'Lin', role: 'PrintRole', availability: 'PrintStatus' },
    summary: 'PrintBio',
    web_intro: { role: 'SiteRole', availability: null, summary: 'SiteBio' },
    projects: [{ name: 'ServiceMap', topics: ['tracing'] }],
  };
  save('resume.en.yaml', data);
  save('resume.zh.yaml', {
    ...data, profile: { ...data.profile, web: false }, summary: { web: false, text: data.summary },
  });
  build();
  const page = read('en/index.html');
  assert.match(page, /<title>Lin · SiteRole<\/title>/);
  assert.match(page, /name="description" content="SiteBio"/);
  assert.match(page, /data-topics="tracing"/);
  assert.doesNotMatch(page, /PrintRole|PrintStatus|PrintBio/);
  assert.doesNotMatch(read('zh/index.html'), /SiteRole|SiteBio|PrintRole|PrintStatus|PrintBio/);
  exportPdf();
  const paper = pdf('exports/resume.en.pdf');
  for (const token of ['PrintRole', 'PrintStatus', 'PrintBio']) assert.ok(paper.includes(token));
  assert.doesNotMatch(paper, /SiteBio|SiteRole|tracing/);
});
