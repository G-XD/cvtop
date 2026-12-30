import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { stringify } from 'yaml';
import { typst } from '../scripts/pdf.mjs';

// Direct Typst tests deliberately have no website, package.json or node_modules.
export function printFixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'cvtop-test-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const copy = files => {
    for (const file of files) cpSync(file, join(cwd, file), { recursive: true });
  };
  copy(['resume.typ', 'labels.json', 'fonts', 'themes']);
  const run = (file, args, env = {}) => execFileSync(file, args, {
    cwd, encoding: 'utf8', env: { ...process.env, TYPST: typst, ASTRO_TELEMETRY_DISABLED: '1', CVTOP_PAGES: '', ...env },
    stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 32 * 1024 * 1024,
  });
  const extract = (file, mode = '-layout') => run('pdftotext', [mode, file, '-']);
  return {
    cwd, copy, run, extract,
    save: (file, data) => writeFileSync(join(cwd, file), stringify(data)),
    pdf: file => extract(file).replace(/\s/g, ''),
    compile: (lang = 'zh') => run(typst, ['compile', '--ignore-system-fonts', '--font-path', 'fonts',
      '--input', 'lang=' + lang, 'resume.typ', 'result.pdf']),
  };
}

export function sandbox(t, fixture = printFixture(t)) {
  const { cwd, run } = fixture;
  fixture.copy(['LICENSE', 'public', 'scripts', 'src', 'astro.config.mjs', 'tsconfig.json', 'package.json']);
  symlinkSync(resolve('node_modules'), join(cwd, 'node_modules'), 'junction');
  return {
    ...fixture,
    build: env => run(process.execPath, [resolve('node_modules/astro/bin/astro.mjs'), 'build'], env),
    exportPdf: () => run(process.execPath, ['scripts/pdf.mjs']),
    read: file => readFileSync(join(cwd, 'dist', file), 'utf8'),
  };
}
