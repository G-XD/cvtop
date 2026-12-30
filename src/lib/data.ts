import { z } from 'astro/zod';
import { parseDocument, YAMLError } from 'yaml';

export const languages = ['zh', 'en'] as const;
export type Language = typeof languages[number];
export const header = ['profile', 'summary', 'skills'] as const;
export const lists = ['experience', 'projects', 'opensource', 'education', 'writing', 'research', 'awards'] as const;
const section = z.enum([...header, ...lists]);
export type Section = z.infer<typeof section>;
const flags = { web: z.boolean().optional(), pdf: z.boolean().optional() };
const order = z.array(section).refine(ids => new Set(ids).size === ids.length, '模块顺序不能重复');
const settings = {
  section_order: order.optional(),
  web_order: order.optional(),
  sections: z.partialRecord(section, z.strictObject(flags)).default({}),
};
const config = z.strictObject({
  ...settings,
  layout: z.literal('htop').default('htop'),
  default_language: z.enum(languages).default('zh'),
  default_theme: z.enum(['latte', 'mocha']).default('latte'),
  decorations: z.strictObject({
    mascot: z.boolean().default(true), cursor: z.boolean().default(true),
    highlight: z.boolean().default(true), footer: z.boolean().default(true),
  }).prefault({}),
});

const text = z.string().trim().min(1);
// Record keys must stay distinct. Trimming here would overwrite an existing group.
const category = z.string().min(1).refine(key => key === key.trim(), '技能分类名首尾不能含空格');
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, '请填写 YYYY-MM');
const url = z.httpUrl().regex(/^https?:\/\/[^\s]+$/, '请填写完整的 http(s) 链接');
const contact = z.discriminatedUnion('type', [
  z.strictObject({ ...flags, type: z.literal('email'), value: z.email() }),
  z.strictObject({ ...flags, type: z.literal('website'), value: url }),
  z.strictObject({ ...flags, type: z.literal('github'), value: url }),
]);
const line = z.union([text, z.strictObject({ ...flags, text })]);
const parts = {
  ...flags,
  id: text.optional(),
  topics: z.array(z.string().regex(/^[a-z0-9-]+$/)).default([]),
  context: text.optional(),
  url: url.optional(),
  stack: z.array(text).default([]),
  description: text.optional(),
  highlights: z.array(line).default([]),
  details: text.optional(),
};
const project = z.strictObject({ ...parts, name: text });
const row = z.strictObject({
  ...parts,
  role: text.optional(),
  start: month.optional(),
  end: month.optional(),
  status: z.enum(['running', 'done', 'paused']).optional(),
}).refine(item => !item.start || !item.end || item.end >= item.start, {
  path: ['end'], message: '结束月份早于开始月份',
});
// IDs are scoped to a single list, including each employer's own project list.
export function uniqueIds(rows: { id?: string }[], ctx: z.RefinementCtx) {
  const seen = new Set<string>();
  rows.forEach(({ id }, i) => {
    if (!id) return;
    if (seen.has(id)) ctx.addIssue({ code: 'custom', path: [i, 'id'], message: '重复的 id' });
    seen.add(id);
  });
}
const job = row.safeExtend({ company: text, projects: z.array(project).superRefine(uniqueIds).default([]) });
const entry = row.safeExtend({ name: text, date: month.optional() }).refine(
  item => !item.date || (!item.start && !item.end),
  { path: ['date'], message: '请选择单个 date 或起止月份 start / end' },
);
const entries = z.array(entry).superRefine(uniqueIds).default([]);
export const resumeSchema = z.strictObject({
  ...settings,
  web_intro: z.strictObject({
    role: text.optional(), availability: text.nullish(), summary: text.optional(),
  }).optional(),
  profile: z.strictObject({
    ...flags,
    name: text,
    user: text.optional(),
    role: text.optional(),
    city: text.optional(),
    availability: text.optional(),
    contacts: z.array(contact).default([]),
  }),
  summary: line.optional(),
  skills: z.record(category, z.array(line)).default({}),
  experience: z.array(job).superRefine(uniqueIds).default([]),
  projects: entries, opensource: entries, education: entries,
  writing: entries, research: entries, awards: entries,
});

export type Settings = z.infer<typeof config>;
export type Resume = z.infer<typeof resumeSchema>;
export type Row = z.infer<typeof job> | z.infer<typeof entry>;

export function read<T>(source: string, file: string, schema: z.ZodType<T>): T {
  let data: unknown;
  try {
    // Both parser diagnostics and toJS warnings can include the original YAML.
    const doc = parseDocument(source, { logLevel: 'error' });
    const issue = doc.errors[0] ?? doc.warnings[0];
    if (issue) throw issue;
    data = doc.toJS();
  } catch (error) {
    const at = error instanceof YAMLError && error.linePos?.[0];
    const where = at ? ' 第 ' + at.line + ' 行，第 ' + at.col + ' 列' : '';
    const reason = error instanceof YAMLError && error.code === 'TAG_RESOLVE_FAILED'
      ? '不支持的 YAML 标签' : 'YAML 格式错误';
    throw new Error(file + where + ' — ' + reason);
  }
  return validate(data, file, schema);
}

export function validate<T>(data: unknown, file: string, schema: z.ZodType<T>): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const issues = result.error.issues.map(e => {
      // Skill categories and unknown field names come from the user's input.
      const path = e.path.map((key, i) => i === 1 && e.path[0] === 'skills' ? '*' : key);
      const reason = e.code === 'invalid_key' && path[0] === 'skills' ? '技能分类名不能为空或含首尾空格'
        : e.code === 'unrecognized_keys' ? '包含未知字段' : e.message;
      return (path.join('.') || '根节点') + ' — ' + reason;
    });
    throw new Error(file + '\n' + issues.join('\n'));
  }
  return result.data;
}

// Both npm entry points validate every supplied language before generating files.
export function loadSources(settings: string, sources: Partial<Record<Language, string>>) {
  const options = read(settings, 'config.yaml', config);
  const available = languages.filter(lang => sources[lang] !== undefined);
  if (!available.length) throw new Error('请至少保留一份 resume.zh.yaml 或 resume.en.yaml');
  const resumes = new Map(available.map(lang =>
    [lang, read(sources[lang]!, 'resume.' + lang + '.yaml', resumeSchema)] as const,
  ));
  const primary = available.includes(options.default_language) ? options.default_language : available[0];
  return { options, available, primary, resumes };
}
