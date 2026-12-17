export const DRIVE_STOPS = [
  {
    id: 'kollex',
    label: 'Kollex',
    place: 'Berlin · Apr 2021–present',
    detail:
      'Senior Frontend Engineer and Frontend Tech Lead. D2B checkout, OpenAPI SDKs, and the component library through 4.3.',
  },
  {
    id: 'lendis',
    label: 'Lendis',
    place: 'Berlin · Aug 2019–Mar 2021',
    detail: 'Full Stack Engineer. React frontend and Laravel backend, in a team of three.',
  },
  {
    id: 'bookingkit',
    label: 'Bookingkit',
    place: 'Berlin · Oct 2018–Jul 2019',
    detail: 'Full Stack Engineer. Raised SLA from below 70% to 100%.',
  },
  {
    id: 'parand',
    label: 'Parand',
    place: 'Tehran · May 2017–Sep 2018',
    detail: 'Team Lead of 5–8 engineers, with remote teams in Denmark and the UK.',
  },
  {
    id: 'code-europe',
    label: 'Code Europe',
    place: '2026',
    detail: 'Talk: Micro Frontends: From Savior to Dragon — Our Journey.',
  },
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

export function nearestStation(progress: number, count: number = DRIVE_STOPS.length): number {
  if (count <= 1) return 0;
  return Math.round(clamp01(progress) * (count - 1));
}

/** Keyboard travel along the route, about 3.5× the old arrow-key pace. */
export const KEYBOARD_PROGRESS_PER_SECOND = 0.78;
