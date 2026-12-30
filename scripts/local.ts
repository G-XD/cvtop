import { z } from 'astro/zod';
import { lists, read, resumeSchema, uniqueIds, validate, type Resume } from '../src/lib/data.ts';

// Check just the structure needed to merge. Applying the full schema's defaults
// to a patch would erase omitted fields such as contacts and stack.
const item = z.looseObject({
  id: z.string().trim().min(1).optional(),
  highlights: z.array(z.unknown()).optional(),
  projects: z.never().optional(),
});
const items = z.array(item).superRefine(uniqueIds);
const job = item.extend({ projects: items.optional() });
const localSchema = z.strictObject({
  profile: z.record(z.string(), z.unknown()).optional(),
  summary: resumeSchema.shape.summary,
  skills: resumeSchema.shape.skills,
  experience: z.array(job).superRefine(uniqueIds).optional(),
  projects: items.optional(), opensource: items.optional(), education: items.optional(),
  writing: items.optional(), research: items.optional(), awards: items.optional(),
});

type Item = { id?: string; highlights?: unknown[]; projects?: Item[] };

function mergeRows(base: Item[], patches: Item[], path: string): Item[] {
  const rows = [...base];
  for (const [i, patch] of patches.entries()) {
    const index = patch.id === undefined ? rows.length : base.findIndex(row => row.id === patch.id);
    if (index < 0) throw new Error(path + '.' + i + '.id — 找不到对应的公开条目');
    const original = base[index];
    const row = { ...original, ...patch };
    if (patch.highlights) row.highlights = [...(original?.highlights ?? []), ...patch.highlights];
    if (patch.projects) {
      row.projects = mergeRows(original?.projects ?? [], patch.projects, path + '.' + i + '.projects');
    }
    rows[index] = row;
  }
  return rows;
}

export function mergeLocal(base: Resume, source: string, file: string): Resume {
  const local = read(source, file, localSchema);
  const merged = {
    ...base,
    profile: { ...base.profile, ...local.profile },
    summary: local.summary ?? base.summary,
    skills: { ...base.skills, ...local.skills },
    ...Object.fromEntries(lists.map(key => [
      key, mergeRows(base[key], local[key] ?? [], file + '\n' + key),
    ])),
  };
  // Check complete additions and cross-field constraints after inheritance.
  const cv = validate(merged, file + '（以下位置为合并后的字段）', resumeSchema);
  if (local.experience?.length) {
    cv.experience.sort((a, b) => (b.start ?? '').localeCompare(a.start ?? ''));
  }
  return cv;
}
