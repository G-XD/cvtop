import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse } from 'yaml';
import { printFixture, sandbox } from './fixture.mjs';

const fixture = `profile:
  name: 林舟
experience:
  - company: 栖岚智能
    start: "2022-01"
    end: "2022-12"
    status: done
    projects:
      - name: 多区域故障切换
        highlights:
          - 流量切换时间缩短至 **12 秒**。
        details: 先探测节点健康状态，再逐步恢复流量。
`;

test('同一份 YAML 独立编译，再改一条成果并核对网页和 PDF', t => {
  const print = printFixture(t);
  const save = source => print.save('resume.zh.yaml', parse(source));
  print.save('config.yaml', { default_language: 'zh' });
  save(fixture);
  print.compile();
  const direct = print.pdf('result.pdf');
  assert.match(direct, /栖岚智能.*多区域故障切换.*流量切换时间缩短至12秒/);
  assert.doesNotMatch(direct, /探测节点|开源贡献|教育背景/);

  const site = sandbox(t, print);
  function build(expected, stale) {
    site.exportPdf();
    site.build();
    for (const page of ['index.html', 'zh/index.html']) {
      const html = site.read(page);
      assert.ok(html.includes('流量切换时间缩短至 <strong>' + expected + ' 秒</strong>'));
      assert.ok(!html.includes(stale + ' 秒'));
      assert.doesNotMatch(html, /resume\.zh\.pdf|data-key="F8"|download=/);
      assert.match(html, /栖岚智能.*多区域故障切换.*探测节点/s);
      assert.doesNotMatch(html, /开源贡献|教育背景/);
    }
    const pdf = site.pdf('exports/resume.zh.pdf');
    assert.ok(pdf.includes('流量切换时间缩短至' + expected + '秒'));
    assert.ok(!pdf.includes(stale + '秒'));
    assert.doesNotMatch(pdf, /探测节点/);
    return pdf;
  }
  assert.equal(build(12, 8), direct);
  save(fixture.replace('12 秒', '8 秒'));
  assert.equal(build(8, 12), direct.replace('12秒', '8秒'));
});
