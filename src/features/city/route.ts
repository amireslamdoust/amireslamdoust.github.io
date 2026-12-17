export const DRIVE_STOPS = [
  { id: 'hero', label: 'Start', pill: '/start', anchor: 'hero' },
  { id: 'kollex', label: 'Kollex', pill: '/kollex', anchor: 'kollex' },
  { id: 'work', label: 'Work', pill: '/work', anchor: 'work' },
  { id: 'experience', label: 'Career', pill: '/career', anchor: 'experience' },
  { id: 'skills', label: 'Skills', pill: '/skills', anchor: 'skills' },
  { id: 'contact', label: 'Contact', pill: '/contact', anchor: 'contact' },
] as const;

export function clamp01(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

export function stationProgress(index: number, count: number = DRIVE_STOPS.length): number {
  if (count <= 1) return 0;
  const safe = Math.min(count - 1, Math.max(0, index));
  return safe / (count - 1);
}

export function scrollForProgress(progress: number, starts: readonly number[], maxScroll: number): number {
  if (starts.length <= 1) return 0;
  const segments = starts.length - 1;
  const scaled = clamp01(progress) * segments;
  const index = Math.min(segments - 1, Math.floor(Math.min(scaled, segments - 0.0001)));
  const local = scaled - index;
  const start = starts[index] ?? 0;
  const end = starts[index + 1] ?? maxScroll;
  return Math.min(maxScroll, start + local * Math.max(0, end - start));
}

export function nearestStation(progress: number, count: number = DRIVE_STOPS.length): number {
  if (count <= 1) return 0;
  return Math.round(clamp01(progress) * (count - 1));
}

export function progressAlongSections(scrollY: number, starts: readonly number[], maxScroll: number): number {
  if (starts.length <= 1 || maxScroll <= 0) return 0;
  const y = Math.min(maxScroll, Math.max(0, scrollY));
  let index = 0;
  for (let i = 0; i < starts.length; i += 1) {
    const startAt = starts[i] ?? 0;
    if (startAt <= y + 24) index = i;
  }
  const start = starts[index] ?? 0;
  const end = starts[index + 1] ?? maxScroll;
  const span = Math.max(1, end - start);
  const local = clamp01((y - start) / span);
  return clamp01((index + local) / (starts.length - 1));
}

/** Keyboard travel along the route, about 3.5× a slow crawl. */
export const KEYBOARD_PROGRESS_PER_SECOND = 0.78;
