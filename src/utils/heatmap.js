// Heat-cell palette: the single source of truth for coloured cells across
// Rankings, Players and Compare. Ramps are built for a white page: low values
// sit close to the paper and high values deepen.
//
//   REIGN  = ink (paper grey to black; the very best seasons print gold on black)
//   OFF    = red     DEF = blue     CLUTCH = gold     below zero = pale red

export const NEG = '#f8e4e1';
const NEG_2 = '#f0c4be';

export const REIGN_RAMP = ['#f1f1f1', '#dcdcdc', '#b5b5b5', '#6e6e6e', '#2b2b2b', '#000000'];
export const OFF_RAMP = ['#fdeeea', '#f9cfc5', '#f2a08f', '#e8644b', '#c9301a'];
export const DEF_RAMP = ['#eaf0fd', '#c3d4f8', '#7fa3ee', '#1f5fe0'];
export const GOLD_RAMP = ['#fdf6dc', '#f8dc82', '#f2b705', '#b98600', '#7d5a00'];

const pick = (ramp, cuts, v) => {
  if (v == null) return 'transparent';
  if (v < 0) return NEG;
  let i = 0;
  while (i < cuts.length && v >= cuts[i]) i++;
  return ramp[i];
};

export const reignBg = v => pick(REIGN_RAMP, [5, 10, 15, 20, 25], v);
export const offBg = v => pick(OFF_RAMP, [6, 10, 14, 18], v);
export const defBg = v => pick(DEF_RAMP, [3, 5, 8], v);

// REL TS% (efficiency vs league): ink above league average, red below.
export function relTsBg(v) {
  if (v == null) return 'transparent';
  if (v >= 10) return REIGN_RAMP[4];
  if (v >= 5) return REIGN_RAMP[3];
  if (v >= 2) return REIGN_RAMP[2];
  if (v >= 0) return REIGN_RAMP[0];
  if (v >= -3) return NEG;
  return NEG_2;
}

// CLUTCH +/- per game: gold above zero, red below.
export function clutchBg(v) {
  if (v == null) return 'transparent';
  if (v >= 4) return GOLD_RAMP[3];
  if (v >= 2.5) return GOLD_RAMP[2];
  if (v >= 1) return GOLD_RAMP[1];
  if (v >= 0) return GOLD_RAMP[0];
  if (v >= -1) return NEG;
  return NEG_2;
}

// CLUTCH by percentile (0–100)
export function clutchPctBg(pct) {
  if (pct == null) return 'transparent';
  if (pct >= 90) return GOLD_RAMP[3];
  if (pct >= 75) return GOLD_RAMP[2];
  if (pct >= 55) return GOLD_RAMP[1];
  if (pct >= 30) return GOLD_RAMP[0];
  return 'transparent';
}

// Generic stepped gold ramp for clutch totals: `cuts` are ascending thresholds.
export function goldBg(v, cuts) {
  if (v == null) return 'transparent';
  if (v < 0) return NEG;
  let i = -1;
  while (i + 1 < cuts.length && v >= cuts[i + 1]) i++;
  return i < 0 ? 'transparent' : GOLD_RAMP[Math.min(i, GOLD_RAMP.length - 1)];
}

function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  const f = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
}

// Text colour for a heat cell, chosen by contrast. The top REIGN tier is the
// one place gold appears as text: the crown.
export function textColor(bg) {
  if (!bg || bg === 'transparent') return '#000000';
  if (bg === NEG || bg === NEG_2) return '#9b2c1d';
  if (bg === '#000000') return '#f2b705';
  return luminance(bg) > 0.22 ? '#000000' : '#ffffff';
}
export function needsDark(bg) { return textColor(bg) === '#000000'; }

// Convenience: full inline style for a heat cell.
export function heatStyle(bg) { return { background: bg, color: textColor(bg) }; }
