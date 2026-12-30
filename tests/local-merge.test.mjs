import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stringify } from 'yaml';
import { loadSources } from '../src/lib/data.ts';
import { mergeLocal } from '../scripts/local.ts';

const base = data => loadSources('{}', {
  zh: stringify({ profile: { name: 'Example' }, ...data }),
}).resumes.get('zh');
const merge = (cv, patch) => mergeLocal(cv, stringify(patch), 'resume.zh.local.yaml');

test('按修改后的开始月份排序，同月保持稳定，无开始日期排最后，原简历不变', () => {
  const cv = base({
    experience: [
      { company: '无日期' }, { company: '同月甲', start: '2022-02' },
      { id: 'edit', company: '修改日期', start: '2020-01' },
      { company: '同月乙', start: '2022-02' },
    ],
  });
  const original = structuredClone(cv);
  assert.deepEqual(merge(cv, { summary: '新简介' }).experience, cv.experience);
  const result = merge(cv, { experience: [
    { id: 'edit', start: '2022-11' }, { company: '同月丙', start: '2022-02' }, { company: '仅结束', end: '2024-10' },
  ] });
  assert.deepEqual(result.experience.map(x => x.company), ['修改日期', '同月甲', '同月乙', '同月丙', '无日期', '仅结束']);
  assert.deepEqual(cv, original);
});

test('按列表和公司匹配 id，省略字段继承，空数组可清空联系方式与技术栈', () => {
  const cv = base({
    profile: { name: 'Example', contacts: [{ type: 'email', value: 'dev@example.com' }] },
    experience: ['a', 'b'].map(id => ({
      id, company: id, projects: [{ id: 'tool', name: 'Tool', stack: ['Go'], highlights: ['旧'] }],
    })),
    projects: [{ id: 'tool', name: '同名', pdf: false }],
  });
  const changed = merge(cv, {
    profile: { role: 'Developer' },
    experience: [{ id: 'b', projects: [{ id: 'tool', highlights: ['新'] }] }],
    projects: [{ id: 'tool', description: '隐藏项目' }, { name: '同名' }],
  });
  assert.deepEqual(changed.profile.contacts, cv.profile.contacts);
  assert.deepEqual(changed.experience[0], cv.experience[0]);
  assert.deepEqual(changed.experience[1].projects[0].highlights, ['旧', '新']);
  assert.deepEqual(changed.experience[1].projects[0].stack, ['Go']);
  assert.equal(changed.projects[0].pdf, false);
  assert.equal(changed.projects.length, 2);
  const cleared = merge(cv, {
    profile: { contacts: [] }, experience: [{ id: 'a', projects: [{ id: 'tool', stack: [] }] }],
  });
  assert.deepEqual(cleared.profile.contacts, []);
  assert.deepEqual(cleared.experience[0].projects[0].stack, []);
});

test('校验公开和私人 id、非完整新增条目与合并后的日期区间，语法错误不回显资料', () => {
  const twice = [{ id: 'x', name: 'One' }, { id: 'x', name: 'Two' }];
  assert.throws(() => base({ projects: twice }), /resume\.zh\.yaml.*projects\.1\.id.*重复/s);
  assert.throws(() => base({ experience: [{ company: 'A', projects: twice }] }), /projects\.1\.id.*重复/);
  const cv = base({ experience: [{ id: 'a', company: 'A', start: '2023-02' }] });
  const nested = projects => merge(cv, { experience: [{ id: 'a', projects }] });
  assert.throws(() => nested(twice), /experience\.0\.projects\.1\.id.*重复/);
  assert.throws(() => nested([{ id: 'x' }]), /experience\.0\.projects\.0\.id.*找不到/);
  assert.throws(() => nested([{ stack: ['Go'] }]), /projects\.0\.name/);
  assert.throws(() => merge(cv, { experience: [{ id: 'a', end: '2022-12' }] }), /experience\.0\.end.*早于/);
  assert.throws(() => mergeLocal(cv, 'summary: [SecretValue', 'resume.zh.local.yaml'),
    error => /resume\.zh\.local\.yaml.*行/.test(error.message) && !error.message.includes('SecretValue'));
});
