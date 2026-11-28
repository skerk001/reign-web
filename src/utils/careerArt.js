// Career art: the generative banner shown when a player has no photo.
//
// One ring per regular season, oldest at the centre. A ring's arc length is
// that season's REIGN on a fixed scale (ARC_FULL = a full circle), so rings
// are comparable between players: an all-time great closes his circles, a
// journeyman leaves short strokes. The peak season is gold. The ground is the
// colour of the team he peaked with.
//
// Everything else is seeded from the player's name, so the same player always
// gets the same piece, on any machine, and no two players share one:
//
//   trait      values (weight)
//   layout     centre (50) · low (30) · corner (20)     where the rings sit
//   boards     vertical (60) · diagonal (25) · level (15)  floorboard lines
//   rings      solid (60) · ticked (25) · double (15)   how a ring is drawn
//   turn       clockwise (50) · counter (50)
//   twist      -16°..16° per season, continuous         spiral of ring starts
//
// Determinism: no Math.random, no clock, no network, no measured layout. The
// generator is sfc32 (Chris Doty-Humphrey, public domain) seeded by FNV-1a
// hashes of the name, with one named sub-stream per concern so adding a draw
// to one never shifts another. All geometry is in a 300 x 400 viewBox; the
// piece is the same at any size. scripts/career_art_check.mjs verifies this.

import { teamPalette, initialsOf } from './playerArt.js';

export const ARC_FULL = 30;      // REIGN that closes a ring
const W = 300, H = 400;
const GOLD = '#f2b705';

function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

function sfc32(a, b, c, d) {
  return function () {
    a |= 0; b |= 0; c |= 0; d |= 0;
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
}

// A named sub-stream: its own generator, seeded by the name and the label.
function stream(name, label) {
  const s = [0, 1, 2, 3].map(i => fnv1a(`${i}|${label}|${name}`));
  if (!(s[0] | s[1] | s[2] | s[3])) s[3] = 1;
  const r = sfc32(...s);
  for (let i = 0; i < 12; i++) r();   // warm-up
  return r;
}

const pick = (r, table) => {
  const total = table.reduce((a, [, w]) => a + w, 0);
  let x = r() * total;
  for (const [v, w] of table) { if ((x -= w) < 0) return v; }
  return table[table.length - 1][0];
};

// Traits, from the name alone, before anything is drawn.
export function careerArtTraits(name) {
  const t = stream(name, 'traits');
  return {
    layout: pick(t, [['centre', 50], ['low', 30], ['corner', 20]]),
    boards: pick(t, [['vertical', 60], ['diagonal', 25], ['level', 15]]),
    rings: pick(t, [['solid', 60], ['ticked', 25], ['double', 15]]),
    turn: pick(t, [['clockwise', 50], ['counter', 50]]),
    twist: Math.round((t() * 32 - 16) * 10) / 10,
  };
}

function luminance(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return 0.1;
  const n = parseInt(m[1], 16);
  const f = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
}

const n2 = v => Math.round(v * 100) / 100;

function arc(cx, cy, r, a0, sweep, dir) {
  if (sweep >= 359.5) return `<circle cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(r)}"/>`;
  const rad = d => (d * Math.PI) / 180;
  const a1 = a0 + sweep * dir;
  const x0 = cx + r * Math.cos(rad(a0)), y0 = cy + r * Math.sin(rad(a0));
  const x1 = cx + r * Math.cos(rad(a1)), y1 = cy + r * Math.sin(rad(a1));
  return `<path d="M${n2(x0)} ${n2(y0)}A${n2(r)} ${n2(r)} 0 ${sweep > 180 ? 1 : 0} ${dir > 0 ? 1 : 0} ${n2(x1)} ${n2(y1)}"/>`;
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

/**
 * seasons: [{ year, reign }] regular seasons, any order. team: the club whose
 * colours ground the piece (the peak season's team).
 */
export function careerArtSVG({ name, team, seasons = [] }) {
  const traits = careerArtTraits(name);
  const { primary } = teamPalette(team);
  const light = luminance(primary) > 0.3;
  const ink = light ? '#000000' : '#ffffff';
  const rows = [...seasons].filter(s => typeof s.reign === 'number').sort((a, b) => a.year - b.year);
  const peak = rows.reduce((b, s) => (b == null || s.reign > b.reign ? s : b), null);

  // Where the rings sit, and how far they may reach.
  const L = {
    centre: { cx: 150, cy: 190, r0: 34, R: 144 },
    low: { cx: 150, cy: 292, r0: 44, R: 205 },
    corner: { cx: 62, cy: 338, r0: 46, R: 330 },
  }[traits.layout];
  const n = rows.length;
  const step = n > 1 ? Math.min(15, (L.R - L.r0) / (n - 1)) : 0;
  const sw = Math.max(2.6, Math.min(7, (step || 15) * 0.58));

  // Floorboards: quiet parallel lines behind everything.
  const b = stream(name, 'boards');
  const gap = 15 + b() * 9;
  const off = b() * gap;
  let boards = '';
  const span = W + H;
  for (let x = -H + off; x < span; x += gap) {
    if (traits.boards === 'vertical') boards += `<path d="M${n2(x)} 0V${H}"/>`;
    else if (traits.boards === 'level') boards += `<path d="M0 ${n2(x)}H${W}"/>`;
    else boards += `<path d="M${n2(x)} 0L${n2(x + H * 0.45)} ${H}"/>`;
  }

  // Rings.
  const p = stream(name, 'phase');
  const dir = traits.turn === 'clockwise' ? 1 : -1;
  // Off-centre layouts start each ring where its sweep stays on the canvas.
  const u = p();
  const base = traits.layout === 'centre' ? u * 360
    : traits.layout === 'low' ? (dir > 0 ? -175 + u * 50 : -55 + u * 50)
      : (dir > 0 ? -112 + u * 30 : -8 + u * 30);
  const twist = traits.twist * (traits.layout === 'centre' ? 1 : traits.layout === 'low' ? 0.4 : 0.2);
  let rings = '', gold = '';
  rows.forEach((s, i) => {
    const r = L.r0 + i * step;
    const a0 = base + i * twist;
    const isPeak = s === peak && s.reign > 0;
    if (s.reign <= 0) {   // a season below zero leaves only a mark
      const rad = (a0 * Math.PI) / 180;
      rings += `<circle cx="${n2(L.cx + r * Math.cos(rad))}" cy="${n2(L.cy + r * Math.sin(rad))}" r="${n2(sw * 0.45)}" fill="${ink}" stroke="none" opacity="0.55"/>`;
      return;
    }
    const sweep = Math.max(8, Math.min(360, (s.reign / ARC_FULL) * 360));
    let g = arc(L.cx, L.cy, r, a0, sweep, dir);
    if (traits.rings === 'double' && sw > 4.2) {
      g = `<g stroke-width="${n2(sw * 0.34)}">${arc(L.cx, L.cy, r - sw * 0.32, a0, sweep, dir)}${arc(L.cx, L.cy, r + sw * 0.32, a0, sweep, dir)}</g>`;
    } else if (traits.rings === 'ticked' && sweep < 359.5) {
      const a1 = ((a0 + sweep * dir) * Math.PI) / 180;
      const t0 = r - sw * 1.1, t1 = r + sw * 1.1;
      g += `<path stroke-linecap="butt" d="M${n2(L.cx + t0 * Math.cos(a1))} ${n2(L.cy + t0 * Math.sin(a1))}L${n2(L.cx + t1 * Math.cos(a1))} ${n2(L.cy + t1 * Math.sin(a1))}"/>`;
    }
    if (isPeak) gold += `<g stroke="${GOLD}" stroke-width="${n2(sw * 1.25)}">${g}</g>`;
    else rings += g;
  });

  const ini = esc(initialsOf(name));
  const fs = L.r0 * 0.95;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Career art for ${esc(name)}: one ring for each of ${n} regular ${n === 1 ? 'season' : 'seasons'}">
<rect width="${W}" height="${H}" fill="${primary}"/>
<g stroke="${ink}" stroke-width="1" opacity="0.09" fill="none">${boards}</g>
<g fill="none" stroke="${ink}" stroke-width="${n2(sw)}" stroke-linecap="round" opacity="0.92">${rings}</g>
<g fill="none" stroke-linecap="round">${gold}</g>
<text x="${L.cx}" y="${L.cy}" fill="${ink}" font-size="${n2(fs)}" font-weight="800" text-anchor="middle" dominant-baseline="central" style="font-family:'Archivo Variable',Archivo,sans-serif;font-stretch:62%">${ini}</text>
</svg>`;
}
