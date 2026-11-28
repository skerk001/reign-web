// The four REIGN eras, in order. Colors form one ordinal ramp (see index.css):
// older eras fade toward sepia, the modern era prints in full ink.
export const ERAS = [
  { key: 'P', name: 'Pioneer', start: 1946, end: 1962, color: '#cdbf9f' },
  { key: 'L', name: 'Legacy', start: 1963, end: 1995, color: '#a98b4f' },
  { key: 'C', name: 'Classic', start: 1996, end: 2012, color: '#6e5a36' },
  { key: 'M', name: 'Modern', start: 2013, end: 2026, color: '#000000' },
];

export const ERA_BY_NAME = Object.fromEntries(ERAS.map(e => [e.name, e]));
export const ERA_COLOR = Object.fromEntries(ERAS.map(e => [e.name, e.color]));

export function eraOf(nameOrKey) {
  const k = String(nameOrKey || '').trim()[0]?.toUpperCase();
  return ERAS.find(e => e.key === k) || null;
}

// "1946–62"
export function eraYears(e) {
  return `${e.start}–${String(e.end).slice(-2)}`;
}

// Chart colors shared by every hand-drawn SVG in the app.
export const C = {
  ink: '#000000', ink2: '#3d3d3d', muted: '#6b6b6b', line: '#dedede', wash: '#f3f3f3',
  gold: '#f2b705', goldPale: '#f8dc82', off: '#e8432d', def: '#1f5fe0',
};
