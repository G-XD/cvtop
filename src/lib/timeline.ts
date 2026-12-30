import type { Section } from './data';
import type { Page } from './resume';

const tracks = ['work', 'code', 'write'] as const;
type Track = typeof tracks[number];
type Span = { start: number; length: number; pid: number };

export function trackFor(id: Section): Track | undefined {
  if (id === 'experience') return 'work';
  if (id === 'projects' || id === 'opensource') return 'code';
  if (id === 'writing') return 'write';
}

function monthIndex(date: string) {
  const [year, month] = date.split('-').map(Number);
  return year * 12 + month - 1;
}

// Both endpoints are inclusive. January of startYear is cell zero.
export function timeline(groups: Page['groups'], today = new Date().toISOString().slice(0, 7)) {
  const current = monthIndex(today);
  let startYear = Infinity;
  const spans: Record<Track, Span[]> = { work: [], code: [], write: [] };
  for (const group of groups) {
    const id = trackFor(group.id);
    if (!id) continue;
    let nextPid = group.offset + 1;
    for (const row of group.rows) {
      // Undated rows and child projects still occupy their own PIDs.
      const pid = nextPid;
      nextPid += 1 + row.projects.length;
      const first = row.date ?? row.start ?? row.end;
      if (!first) continue;
      // Reserve zero-width cells so an offline page can reveal a future entry.
      const start = monthIndex(first);
      const last = row.date ?? row.end ?? (row.status === 'running' ? today : first);
      const length = Math.max(0, Math.min(monthIndex(last), current) - start + 1);
      startYear = Math.min(startYear, Number(first.slice(0, 4)));
      spans[id].push({ pid, start, length });
    }
  }
  if (!Number.isFinite(startYear)) return;
  const offset = startYear * 12;
  return {
    startYear, endYear: Math.max(startYear, Number(today.slice(0, 4))),
    tracks: tracks.filter(id => spans[id].length).map(id => ({
      id,
      spans: spans[id].map(span => ({ ...span, start: span.start - offset })),
    })),
  };
}
