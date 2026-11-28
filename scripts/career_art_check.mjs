// Checks the career-art generator (src/utils/careerArt.js) and writes a
// contact sheet. Run: node scripts/career_art_check.mjs [out.html]
//
//   repeatability   the same input gives the same SVG, call after call
//   contamination   rendering other players in between changes nothing (A-B-A)
//   distinctness    different players get different pieces
//   trait census    how the seeded traits fall across every player
//   size            no absolute pixel sizes: one viewBox, scaled by the page
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { careerArtSVG, careerArtTraits } from '../src/utils/careerArt.js';

const DATA = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'data');
const rows = [];
for (const era of ['pioneer', 'legacy', 'classic', 'modern']) rows.push(...JSON.parse(readFileSync(join(DATA, `seasons_${era}.json`), 'utf8')));
const combined = r => /^\dTM$/.test(r.team || '') || r.team === 'TOT';
const byPlayer = new Map();
for (const r of rows) {
  if (r.type !== 'RS') continue;
  if (!byPlayer.has(r.name)) byPlayer.set(r.name, new Map());
  const m = byPlayer.get(r.name);
  if (!m.has(r.year) || combined(r)) m.set(r.year, r);   // one row a season; prefer the combined row
}
const players = [...byPlayer].map(([name, m]) => {
  const seasons = [...m.values()].map(r => ({ year: r.year, reign: r.reign, team: r.team }));
  const peak = seasons.reduce((a, b) => (b.reign > a.reign ? b : a));
  return { name, team: combined(peak) ? (seasons.find(s => !combined(s)) || peak).team : peak.team, seasons };
});

let fail = 0;
const check = (label, ok, detail = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${detail ? '  ' + detail : ''}`); if (!ok) fail++; };

const sample = players.filter((_, i) => i % 9 === 0);
const first = sample.map(p => careerArtSVG(p));
check('repeatability', sample.every((p, i) => careerArtSVG(p) === first[i]), `${sample.length} players, rendered twice`);
const a = careerArtSVG(players[0]);
for (const p of players.slice(1, 200)) careerArtSVG(p);
check('contamination (A, 199 others, A)', careerArtSVG(players[0]) === a);
const all = players.map(p => careerArtSVG(p));
check('distinctness', new Set(all).size === all.length, `${new Set(all).size} distinct of ${all.length}`);
check('no unseeded randomness or clock in the source',
  !/Math\.random|Date\.now|performance\.now|getRandomValues/.test(readFileSync(new URL('../src/utils/careerArt.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '')));
check('one viewBox, no fixed pixel size', all.every(s => s.includes('viewBox="0 0 300 400"') && s.includes('width="100%"')));

const census = {};
for (const p of players) for (const [k, v] of Object.entries(careerArtTraits(p.name))) {
  if (k === 'twist') continue;
  census[k] ??= {};
  census[k][v] = (census[k][v] || 0) + 1;
}
console.log('trait census over', players.length, 'players:');
for (const [k, v] of Object.entries(census)) console.log('  ' + k + ': ' + Object.entries(v).map(([x, n]) => `${x} ${(100 * n / players.length).toFixed(0)}%`).join(', '));

const out = process.argv[2];
if (out) {
  const want = (process.argv[3] || '').split('|').filter(Boolean);
  const pickd = want.length ? want.map(n => players.find(p => p.name === n)).filter(Boolean)
    : players.filter(p => p.seasons.length >= 1).filter((_, i) => i % Math.ceil(players.length / 24) === 0);
  writeFileSync(out, `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#000;color:#fff;font:12px sans-serif;display:grid;grid-template-columns:repeat(8,1fr);gap:12px;padding:12px">` +
    pickd.map(p => { const t = careerArtTraits(p.name); return `<div><div style="aspect-ratio:3/4;border-top:6px solid #f2b705">${careerArtSVG(p)}</div><div style="margin-top:4px">${p.name}<br><span style="color:#aaa">${p.seasons.length} seasons, ${p.team}<br>${t.layout}, ${t.rings}, ${t.boards}</span></div></div>`; }).join('') + '</body>');
  console.log('wrote', out, `(${pickd.length} pieces)`);
}
process.exit(fail ? 1 : 0);
