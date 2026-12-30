import labels from '../../labels.json';
import settings from '../../config.yaml?raw';
import { header, lists, loadSources, type Language, type Resume, type Row, type Section, type Settings } from './data';

const files = import.meta.glob<string>('../../resume.{zh,en}.yaml', {
  eager: true, import: 'default', query: '?raw',
});
const { options, available, primary, resumes } = loadSources(settings, {
  zh: files['../../resume.zh.yaml'], en: files['../../resume.en.yaml'],
});
export { available, primary };
export const theme = options.default_theme;
export const decorations = options.decorations;

type Line = Resume['experience'][number]['highlights'][number];
const visible = (item?: { web?: boolean }) => item?.web !== false;
const lineText = (line: Line) => typeof line === 'string' ? line : visible(line) ? line.text : '';
function withLines<T extends { highlights: Line[] }>({ highlights, ...item }: T) {
  return { ...item, highlights: highlights.map(lineText).filter(Boolean) };
}
function webRow(row: Row) {
  const job = 'company' in row;
  return {
    ...withLines(row),
    name: job ? row.company : row.name,
    projects: job ? row.projects.filter(visible).map(withLines) : [],
    date: job ? undefined : row.date,
  };
}
export type WebRow = ReturnType<typeof webRow>;

export function period(row: WebRow, lang: Language) {
  const format = (date?: string) => date?.replace('-', '.');
  if (row.date) return format(row.date);
  const end = format(row.end) ?? (row.start && row.status === 'running' ? labels[lang].present : '');
  return [format(row.start), end].filter(Boolean).join(' - ');
}

// Inclusive calendar months in UTC. Count overlaps just once, after filtering jobs.
function monthNumber(date: string) {
  const [year, month] = date.split('-').map(Number);
  return year * 12 + month;
}
function uptime(rows: WebRow[], lang: Language) {
  const now = new Date().toISOString().slice(0, 7);
  const months = new Set<number>();
  for (const { start, end, status } of rows) {
    const until = end ?? (status === 'running' ? now : undefined);
    if (!start || !until) continue;
    const last = Math.min(monthNumber(until), monthNumber(now));
    for (let i = monthNumber(start); i <= last; i++) months.add(i);
  }
  const y = Math.floor(months.size / 12);
  const m = months.size % 12;
  return [y && y + labels[lang].years, m && m + labels[lang].months].filter(Boolean).join(' ');
}

export function isHeader(key: Section): key is typeof header[number] {
  return header.some(name => name === key);
}

function page(cv: Resume, settings: Settings, lang: Language) {
  const show = (key: Section) => visible(settings.sections[key]) && visible(cv.sections[key]);
  const { role, availability, summary: bio } = cv.web_intro ?? {};
  const profile = show('profile') && visible(cv.profile) ? {
    ...cv.profile,
    role: role ?? cv.profile.role,
    availability: availability === undefined ? cv.profile.availability : availability ?? undefined,
    contacts: cv.profile.contacts.filter(visible),
  } : undefined;
  const showBio = show('summary') && (typeof cv.summary === 'string' || visible(cv.summary));
  const summary = showBio ? bio ?? lineText(cv.summary ?? '') : '';
  const skills = show('skills') ? Object.entries(cv.skills).map(([name, items]) => ({
    name, items: items.map(lineText).filter(Boolean),
  })).filter(group => group.items.length) : [];
  const info = { profile, summary, skills };
  const present = { profile: !!profile, summary: !!summary, skills: !!skills.length };

  // Identity fields stay above the table unless explicitly placed elsewhere.
  // Each visible process, including a child, has its own web PID.
  const preferred = cv.web_order ?? cv.section_order ?? settings.web_order ?? settings.section_order ?? [];
  const order = [...header.filter(k => !preferred.includes(k)), ...preferred,
    ...lists.filter(k => !preferred.includes(k))];
  const intro: (typeof header[number])[] = [];
  const groups: { id: Section; rows: WebRow[]; offset: number; duration: string }[] = [];
  let offset = 0;
  for (const id of order) {
    if (!show(id)) continue;
    if (isHeader(id)) {
      if (!present[id]) continue;
      if (!groups.length) intro.push(id);
      else groups.push({ id, rows: [], offset, duration: '' });
      continue;
    }
    const rows = cv[id].filter(visible).map(webRow);
    if (!rows.length) continue;
    groups.push({ id, rows, offset, duration: id === 'experience' ? uptime(rows, lang) : '' });
    offset += rows.reduce((count, row) => count + 1 + row.projects.length, 0);
  }
  if (!intro.length && !groups.length) {
    console.info('提示：resume.' + lang + '.yaml 筛选后网页没有可见内容，请检查 web 开关。');
  }
  return { ...info, intro, groups };
}

export const pages = new Map(available.map(lang => [lang, page(resumes.get(lang)!, options, lang)]));
export type Page = ReturnType<typeof page>;
