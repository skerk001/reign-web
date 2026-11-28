import { useMemo, useState, useRef, useCallback, useEffect } from 'react';
import { formatReign, seasonLabel } from '../utils/format';
import { ERAS, eraYears } from '../utils/eras';
import { teamPalette } from '../utils/playerArt';
import './Succession.css';

// The line of succession: one bar per season, as tall as that season's best
// REIGN, grouped into runs by whoever held the top spot. Hover, drag or use
// the arrow keys to read any season.

const lastName = n => {
  const parts = n.split(' ');
  return parts.length > 1 ? parts.slice(1).join(' ') : n;
};

function build(rows) {
  const byYear = new Map();
  for (const r of rows) {
    if (r.type !== 'RS' || (r.min || 0) < 15) continue;
    if (!byYear.has(r.year)) byYear.set(r.year, []);
    byYear.get(r.year).push(r);
  }
  const years = [...byYear.keys()].sort((a, b) => a - b);
  const seasons = years.map(y => {
    const top = byYear.get(y).sort((a, b) => b.reign - a.reign).slice(0, 3);
    return { year: y, top, king: top[0] };
  });
  const runs = [];
  seasons.forEach((s, i) => {
    const last = runs[runs.length - 1];
    if (last && last.name === s.king.name) { last.end = i; last.n++; }
    else runs.push({ name: s.king.name, start: i, end: i, n: 1 });
    s.run = runs.length - 1;
  });
  seasons.forEach(s => { s.nth = seasons.indexOf(s) - runs[s.run].start + 1; });
  return { seasons, runs };
}

export default function Succession({ rows, onPlayerClick }) {
  const { seasons, runs } = useMemo(() => build(rows), [rows]);
  const peakIdx = useMemo(
    () => seasons.reduce((best, s, i) => (s.king.reign > seasons[best].king.reign ? i : best), 0),
    [seasons]
  );
  const [sel, setSel] = useState(peakIdx);
  const chartRef = useRef(null);
  const dragging = useRef(false);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = chartRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pickFromX = useCallback(clientX => {
    const el = chartRef.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const i = Math.floor(((clientX - box.left) / box.width) * seasons.length);
    setSel(Math.max(0, Math.min(seasons.length - 1, i)));
  }, [seasons.length]);

  // Name every player who led the league more than once, over his longest
  // run. Players with more seasons on top are placed first; a name that would
  // run into one already placed goes on a second row, and is dropped only if
  // that is taken too.
  const labelled = useMemo(() => {
    const n = seasons.length;
    if (!n || !width) return [];
    const max = Math.max(...seasons.map(x => x.king.reign));
    const bar = width / n;
    const charW = width < 600 ? 7.4 : 9.6;   // condensed capitals at the label size
    const players = new Map();
    for (const r of runs) {
      const p = players.get(r.name) || { name: r.name, total: 0, run: r };
      p.total += r.n;
      if (r.n > p.run.n) p.run = r;
      players.set(r.name, p);
    }
    const placed = [];
    const order = [...players.values()].filter(p => p.total >= 2)
      .sort((a, b) => b.total - a.total || b.run.n - a.run.n);
    for (const p of order) {
      const text = lastName(p.name);
      const half = (text.length * charW) / 2;
      const x = Math.min(width - half, Math.max(half, ((p.run.start + p.run.end + 1) / 2) * bar));
      const under = seasons.slice(Math.max(0, Math.floor((x - half) / bar)), Math.ceil((x + half) / bar));
      const h = Math.max(...under.map(q => q.king.reign)) / max;
      // Row 1 also has to keep its hairline clear of the names on row 0.
      const level = [0, 1].find(l => placed.every(q => (q.level === l
        ? Math.abs(q.x - x) > q.half + half + 12
        : l === 0 ? !q.level || Math.abs(q.x - x) > half + 6 : Math.abs(q.x - x) > q.half + 6)));
      if (level == null) continue;
      placed.push({ name: p.name, text, x, half, h, level, runs: runs.map((r, i) => (r.name === p.name ? i : -1)).filter(i => i >= 0) });
    }
    return placed;
  }, [runs, seasons, width]);

  if (!seasons.length) return null;
  const n = seasons.length;
  const max = seasons[peakIdx].king.reign;
  const s = seasons[sel];
  const run = runs[s.run];
  const king = s.king;
  const { primary, accent } = teamPalette(king.team);

  const onKey = e => {
    const step = { ArrowLeft: -1, ArrowRight: 1, Home: -n, End: n }[e.key];
    if (!step) return;
    e.preventDefault();
    setSel(i => Math.max(0, Math.min(n - 1, i + step)));
  };

  const reignLine = run.n === 1
    ? 'One season on top'
    : `Year ${s.nth} of ${run.n} straight on top`;

  return (
    <section className="succ" aria-label="Line of succession">
      <div className="succ-inner">
        <div className="succ-head">
          <h1 className="succ-title">{n} seasons.<br />{runs.length} reigns.</h1>
          <p className="succ-lede">
            REIGN is one number for how much an NBA player lifted their team, built so that 1962 and 2024
            can sit on the same scale. Each bar is the best season in the league that year. Move across
            the bars to read any season.
          </p>
        </div>

        <div className="succ-chart-wrap">
          <div className="succ-labels" aria-hidden="true">
            {labelled.map(l => (
              <span key={l.name} className={`succ-label${l.runs.includes(s.run) ? ' on' : ''}${l.level ? ' up' : ''}`}
                style={{ left: `${l.x}px`, bottom: `calc(${l.h * 100}% + ${8 + l.level * 22}px)` }}>
                {l.text}
              </span>
            ))}
          </div>
          <div
            className="succ-chart" ref={chartRef} role="slider" tabIndex={0}
            aria-label="Season" aria-valuemin={seasons[0].year} aria-valuemax={seasons[n - 1].year}
            aria-valuenow={s.year}
            aria-valuetext={`${seasonLabel(s.year)}: ${king.name}, ${formatReign(king.reign)} REIGN`}
            onKeyDown={onKey}
            onPointerDown={e => { dragging.current = true; e.currentTarget.setPointerCapture?.(e.pointerId); pickFromX(e.clientX); }}
            onPointerMove={e => { if (e.pointerType === 'mouse' || dragging.current) pickFromX(e.clientX); }}
            onPointerUp={() => { dragging.current = false; }}
            onPointerCancel={() => { dragging.current = false; }}
          >
            {seasons.map((x, i) => (
              <span key={x.year}
                className={`succ-bar${x.run % 2 ? ' alt' : ''}${i === sel ? ' sel' : ''}${runs[x.run].start === i ? ' first' : ''}`}
                style={{ height: `${(x.king.reign / max) * 100}%` }} />
            ))}
          </div>
          <div className="succ-axis" aria-hidden="true">
            {ERAS.map(e => {
              const a = seasons.findIndex(x => x.year >= e.start);
              const count = seasons.filter(x => x.year >= e.start && x.year <= e.end).length;
              if (a < 0 || !count) return null;
              return (
                <span key={e.key} className="succ-era" style={{ width: `${(count / n) * 100}%` }}>
                  <b>{e.name}</b> <span className="succ-era-yrs">{eraYears(e)}</span>
                </span>
              );
            })}
          </div>
        </div>

        <div className="succ-read" aria-live="polite">
          <div className="succ-king">
            <span className="succ-flag" aria-hidden="true" style={{ background: primary, borderTopColor: accent }} />
            <div>
              <p className="succ-season">{seasonLabel(s.year)} <span>{king.team}</span></p>
              <button className="succ-name" onClick={() => onPlayerClick?.(king.name)}
                title={`Open ${king.name}'s profile`}>{king.name}</button>
              <p className="succ-run">{reignLine}</p>
            </div>
          </div>
          <div className="succ-score">
            <span className="succ-score-n">{formatReign(king.reign)}</span>
            <span className="succ-score-parts num">
              <span className="o">{formatReign(king.reign_off)} offense</span>
              <span className="d">{formatReign(king.reign_def)} defense</span>
            </span>
          </div>
          <ol className="succ-next">
            {s.top.slice(1).map((r, i) => (
              <li key={r.name}>
                <span className="succ-next-n">{i + 2}</span>
                <button onClick={() => onPlayerClick?.(r.name)}>{r.name}</button>
                <span className="num">{formatReign(r.reign)}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
