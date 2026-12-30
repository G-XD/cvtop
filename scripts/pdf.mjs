import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { languages, lists, loadSources } from '../src/lib/data.ts';
import { mergeLocal } from './local.ts';

const local = resolve('.tools', process.platform === 'win32' ? 'typst.exe' : 'typst');
export const typst = process.env.TYPST || (existsSync(local) ? local : 'typst');

function compilePdf(lang, dataFile) {
  try {
    return execFileSync(typst, [
      'compile', '--ignore-system-fonts', '--font-path', 'fonts',
      '--input', 'lang=' + lang, '--input', 'data=' + dataFile, '--format', 'pdf', 'resume.typ', '-',
    ], { maxBuffer: 16 * 1024 * 1024, stdio: ['ignore', 'pipe', 'inherit'] });
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new Error('未找到 Typst，请安装 typst 或用 TYPST 指定编译器路径。');
    }
    throw error;
  }
}

function hasContent(cv, options) {
  const visible = (key, items) => options.sections[key]?.pdf !== false && cv.sections[key]?.pdf !== false
    && items.some(item => item && item.pdf !== false);
  return visible('profile', [cv.profile]) || visible('summary', [cv.summary])
    || visible('skills', Object.values(cv.skills).flat()) || lists.some(key => visible(key, cv[key]));
}

if (import.meta.main) {
  const sources = {};
  for (const lang of languages) {
    const file = 'resume.' + lang + '.yaml';
    if (existsSync(file)) sources[lang] = readFileSync(file, 'utf8');
  }
  const { available, resumes, options } = loadSources(readFileSync('config.yaml', 'utf8'), sources);
  const inputs = available.map(lang => {
    const name = 'resume.' + lang + '.pdf';
    const target = lstatSync('exports/' + name, { throwIfNoEntry: false });
    if (target && !target.isFile()) throw new Error('exports/' + name + ' 不是普通文件，未替换任何 PDF。');
    const file = 'resume.' + lang + '.local.yaml';
    const hasLocal = existsSync(file);
    const base = resumes.get(lang);
    const cv = hasLocal ? mergeLocal(base, readFileSync(file, 'utf8'), file) : base;
    return { lang, name, cv, hasLocal };
  });
  // Keep private text out of command arguments. Compile all languages in a
  // private directory before replacing any previous PDF, including its mode.
  mkdirSync('exports', { recursive: true, mode: 0o700 });
  const stage = mkdtempSync('exports/.cvtop-');
  try {
    for (const { lang, name, cv } of inputs) {
      const dataFile = stage + '/resume.' + lang + '.json';
      writeFileSync(dataFile, JSON.stringify(cv), { mode: 0o600 });
      writeFileSync(stage + '/' + name, compilePdf(lang, dataFile), { mode: 0o600 });
    }
    for (const { name, cv, hasLocal } of inputs) {
      renameSync(stage + '/' + name, 'exports/' + name);
      const note = hasContent(cv, options) ? '' : '，没有可见内容，请检查 pdf 开关。';
      console.log('生成 exports/' + name + (hasLocal ? '（含本地资料）' : '（仅公开资料）') + note);
    }
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}
