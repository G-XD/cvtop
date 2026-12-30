import { readFile } from 'node:fs/promises';
import subset from 'subset-font';
import { pages } from '../../lib/resume';
import { screen } from '../../lib/terminal';

// No source YAML or hidden entries are used to produce the public webfonts.
const latin = Array.from({ length: 95 }, (_, i) => String.fromCharCode(i + 32)).join('');
const chars = latin + '中文·↑↓↗→←×├└─│▾—' + JSON.stringify(screen)
  + JSON.stringify([...pages.values()]);

export function getStaticPaths() {
  return ['Regular', 'Bold'].flatMap(weight => [
    { params: { face: 'mono-' + weight }, props: { path: 'jetbrains-mono/JetBrainsMono-' + weight + '.ttf' } },
    { params: { face: 'han-' + weight }, props: { path: 'han-sans/CvtopHan-' + weight + '.otf' } },
  ]);
}

export async function GET({ props }) {
  const data = await readFile('fonts/' + props.path);
  const woff = await subset(data, chars, { targetFormat: 'woff2', preserveNameIds: [0, 13, 14] });
  return new Response(new Uint8Array(woff), { headers: { 'Content-Type': 'font/woff2' } });
}
