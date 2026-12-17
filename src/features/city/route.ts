export const DISTRICTS = [
  { id: 'hero', label: 'Start' },
  { id: 'kollex', label: 'Kollex' },
  { id: 'work', label: 'Work' },
  { id: 'experience', label: 'Career' },
  { id: 'skills', label: 'Garage' },
  { id: 'contact', label: 'Contact' },
] as const;

export type DistrictId = (typeof DISTRICTS)[number]['id'];

const HASH_TO_DISTRICT: Record<string, DistrictId> = {
  hero: 'hero',
  about: 'hero',
  kollex: 'kollex',
  highlights: 'kollex',
  work: 'work',
  experience: 'experience',
  skills: 'skills',
  contact: 'contact',
};

export function clamp01(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

export function stationProgress(index: number, count: number = DISTRICTS.length): number {
  if (count <= 1) return 0;
  const safe = Math.min(count - 1, Math.max(0, index));
  return safe / (count - 1);
}

export function nearestStation(progress: number, count: number = DISTRICTS.length): number {
  if (count <= 1) return 0;
  return Math.round(clamp01(progress) * (count - 1));
}

export function progressFromScroll(scrollY: number, maxScroll: number): number {
  if (maxScroll <= 0) return 0;
  return clamp01(scrollY / maxScroll);
}

export function districtFromHash(hash: string): DistrictId | undefined {
  const id = hash.replace(/^#/, '');
  return HASH_TO_DISTRICT[id];
}
