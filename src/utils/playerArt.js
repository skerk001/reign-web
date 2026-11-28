// Deterministic generative art for players — pure functions returning SVG strings.
// Used by <PlayerCrest> and by the charts that colour by team.

// --- team palettes: { primary, accent } -------------------------------------
const TEAMS = {
  ATL: ['#E03A3E', '#C1D32F'], BOS: ['#007A33', '#BA9653'], BKN: ['#111111', '#cfcfcf'],
  NJN: ['#002A60', '#CD1041'], CHA: ['#1D1160', '#00788C'], CHH: ['#1D1160', '#00778B'],
  CHO: ['#1D1160', '#00788C'], CHI: ['#CE1141', '#cccccc'], CLE: ['#860038', '#FDBB30'],
  DAL: ['#00538C', '#B8C4CA'], DEN: ['#0E2240', '#FEC524'], DET: ['#C8102E', '#1D42BA'],
  GSW: ['#1D428A', '#FFC72C'], HOU: ['#CE1141', '#C4CED4'], IND: ['#002D62', '#FDBB30'],
  LAC: ['#C8102E', '#1D428A'], LAL: ['#552583', '#FDB927'], MEM: ['#5D76A9', '#F5B112'],
  MIA: ['#98002E', '#F9A01B'], MIL: ['#00471B', '#EEE1C6'], MIN: ['#0C2340', '#78BE20'],
  NOP: ['#0C2340', '#C8102E'], NOH: ['#0C2340', '#C8102E'], NOK: ['#0C2340', '#C8102E'],
  NYK: ['#006BB6', '#F58426'], OKC: ['#007AC1', '#EF3B24'], SEA: ['#00653A', '#FFC200'],
  ORL: ['#0077C0', '#C4CED4'], PHI: ['#006BB6', '#ED174C'], PHX: ['#1D1160', '#E56020'],
  POR: ['#E03A3E', '#cccccc'], SAC: ['#5A2D81', '#C4CED4'], SAS: ['#9aa3ad', '#111111'],
  TOR: ['#CE1141', '#cccccc'], UTA: ['#002B5C', '#F9A01B'], WAS: ['#002B5C', '#E31837'],
  WSB: ['#002B5C', '#E31837'], PHW: ['#003DA5', '#FFB81C'], SFW: ['#1D428A', '#FFC72C'],
  SYR: ['#C8102E', '#E0E0E0'], FTW: ['#C8102E', '#1D428A'], MNL: ['#552583', '#FDB927'],
  ROC: ['#7A1F2B', '#E0C36B'], BAL: ['#C8102E', '#002B5C'], KCK: ['#5A2D81', '#C4CED4'],
  SDC: ['#C8102E', '#1D428A'], BUF: ['#C8102E', '#000000'], VAN: ['#00788C', '#BC7844'],
};


function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Stable color for any team — known palette, or derived from the code's hash.
export function teamPalette(team) {
  if (team && TEAMS[team]) return { primary: TEAMS[team][0], accent: TEAMS[team][1] };
  const h = hashStr(team || 'REIGN');
  const hue = h % 360;
  return { primary: `hsl(${hue} 55% 32%)`, accent: `hsl(${(hue + 40) % 360} 70% 55%)` };
}

export function initialsOf(name) {
  return name.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

/* ════════════════ BANNER ════════════════
 * A rafter banner in the club's colours: swallow-tailed, accent stripe across
 * the top, the player's initials below. `compact` (table rows) drops the
 * initials and draws a plain two-tone tab.
 */
export function crestSVG({ name, team, size = 120, compact = false }) {
  const { primary, accent } = teamPalette(team);
  if (compact) {
    const w = Math.round(size * 0.36), h = Math.round(size * 0.86);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 24" width="${w}" height="${h}">
      <rect width="10" height="24" fill="${primary}"/><rect width="10" height="7" fill="${accent}"/></svg>`;
  }
  const ini = initialsOf(name);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 125" width="${size}" height="${size * 1.25}">
   <path d="M8 0 H92 V125 L50 101 L8 125 Z" fill="${primary}"/>
   <rect x="8" y="0" width="84" height="16" fill="${accent}"/>
   <text x="50" y="62" font-family="'Archivo Variable', Archivo, sans-serif" font-stretch="62%" font-weight="800" font-size="52" fill="#fff" text-anchor="middle" dominant-baseline="central" style="font-stretch:62%">${esc(ini)}</text>
  </svg>`;
}
