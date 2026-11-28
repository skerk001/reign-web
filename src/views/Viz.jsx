import { useState, useMemo, useRef, useLayoutEffect } from 'react';
import Loading, { LoadError } from '../components/Loading';
import { formatReign, seasonLabel } from '../utils/format';
import { useJSON } from '../hooks/useData';
import { teamPalette } from '../utils/playerArt';
import { ERAS, ERA_COLOR, C } from '../utils/eras';
import EraBadge from '../components/EraBadge';
import './Viz.css';

const GREY = '#6e6e6e', GREY_2 = '#b5b5b5';

// Charts are drawn at the container's real pixel width, so type stays the
// same size on a phone as on a desktop instead of shrinking with a viewBox.
function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

// Pointer position inside the chart box (SVG units are CSS pixels).
function at(e) {
  const r = e.currentTarget.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width };
}

function Section({ title, note, tools, children }) {
  return (
    <section className="section">
      <div className="section-head">
        <h2 className="h2">{title}</h2>
        {note && <p className="note">{note}</p>}
        {tools && <div className="tools">{tools}</div>}
      </div>
      {children}
    </section>
  );
}

// Readout that follows the pointer; flips to the left of it past mid-chart.
function Tip({ pos, children }) {
  if (!pos) return null;
  const flip = pos.x > pos.w / 2;
  return (
    <div className={`vz-tip${flip ? ' flip' : ''}`} style={{ left: pos.x, top: pos.y }}>{children}</div>
  );
}

const decades = (y0, y1, step = 10) => {
  const out = [];
  for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) out.push(y);
  return out;
};

export default function Visualizations() {
  const { data: viz, loading, error, retry } = useJSON('/data/viz.json');
  const [seasonType, setSeasonType] = useState('RS');
  const [eraFilter, setEraFilter] = useState('All');

  if (error) return <LoadError message="Couldn't load the charts." onRetry={retry} />;
  if (loading || !viz) return <Loading message="Loading the charts" />;

  return (
    <div className="page viz">
      <div className="band">
        <div className="band-inner">
          <h1 className="band-title">Charts</h1>
          <p className="band-lede">Eighty seasons of the league in six pictures: how the game changed, who stood above it, and when players peak.</p>
          <div className="band-tools">
            <div className="seg" role="group" aria-label="Season type">
              <button aria-pressed={seasonType === 'RS'} onClick={() => setSeasonType('RS')}>Regular season</button>
              <button aria-pressed={seasonType === 'PO'} onClick={() => setSeasonType('PO')}>Playoffs</button>
            </div>
            <select className="field" aria-label="Era, for the scatter and peak age charts" value={eraFilter} onChange={e => setEraFilter(e.target.value)}>
              <option value="All">All eras</option>
              {ERAS.map(e => <option key={e.key} value={e.name}>{e.name}, {e.start}–{String(e.end).slice(-2)}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="wrap">
        <LeagueEvolution data={viz.timeline[seasonType]} />
        <OffDefScatter data={viz.scatter[seasonType]} eraFilter={eraFilter} />
        <YearlyTop3 data={viz.yearlyTop3[seasonType]} />
        <ClutchTop25 data={viz.clutchTop25} />
        <PeakAge data={viz.peakAge[seasonType][eraFilter]} eraFilter={eraFilter} />
        {viz.dynasties && <Dynasties data={viz.dynasties} />}
      </div>
    </div>
  );
}

/* ═══ League evolution: two lines, era boundaries, rule changes ═══ */
// Rule changes that reshaped the league, annotated on the chart itself.
const RULES = [
  [1954, 'Shot clock'],
  [1976, 'ABA merger'],
  [1979, '3-point line'],
  [2001, 'Zone defense allowed'],
  [2004, 'Hand-checking banned'],
];

function LeagueEvolution({ data }) {
  const [ref, W] = useWidth();
  const [hi, setHi] = useState(null);
  const narrow = W < 640;
  const y0 = data[0].year, y1 = data[data.length - 1].year;
  const P = { r: narrow ? 30 : 158, b: 46, l: 38 };
  const xs = yr => P.l + ((yr - y0) / (y1 - y0 || 1)) * (W - P.l - P.r);

  // Stack the rule labels into as many rows as it takes for none to collide.
  const notes = useMemo(() => {
    const rowEnd = [];
    return RULES.filter(([yr]) => yr >= y0 && yr <= y1).map(([yr, label]) => {
      const text = `${label}, ${yr}`;
      const w = text.length * 5.9 + 10;
      const x = xs(yr);
      const end = x + w > W - P.r + (narrow ? 20 : 100);
      const from = end ? x - w : x, to = end ? x : x + w;
      let row = rowEnd.findIndex(e => from >= e);
      if (row < 0) row = rowEnd.length;
      rowEnd[row] = to;
      return { yr, text, x, end, row };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [W, y0, y1]);
  const rows = Math.max(1, ...notes.map(n => n.row + 1));
  P.t = 8 + rows * 16 + 8;
  const H = (narrow ? 230 : 320) + P.t + P.b;
  const bottom = H - P.b;

  // Data-driven y-domains (padded) so neither line ever clips off the plot.
  const padRange = arr => { const mn = Math.min(...arr), mx = Math.max(...arr), r = (mx - mn) || 1; return [mn - r * 0.1, mx + r * 0.1]; };
  const [tsLo, tsHi] = padRange(data.map(d => d.avgTS));
  const [ppLo, ppHi] = padRange(data.map(d => d.avgPPG));
  const tsY = v => P.t + (1 - (v - tsLo) / (tsHi - tsLo)) * (bottom - P.t);
  const ppY = v => P.t + (1 - (v - ppLo) / (ppHi - ppLo)) * (bottom - P.t);
  const mkTicks = (lo, hi, step) => { const o = []; for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) o.push(v); return o; };
  const tsTicks = mkTicks(tsLo, tsHi, (tsHi - tsLo) > 22 ? 10 : 5);
  const ppTicks = mkTicks(ppLo, ppHi, 2);
  const tsPath = data.map(d => `${xs(d.year).toFixed(1)},${tsY(d.avgTS).toFixed(1)}`).join(' ');
  const ppPath = data.map(d => `${xs(d.year).toFixed(1)},${ppY(d.avgPPG).toFixed(1)}`).join(' ');
  const last = data[data.length - 1];
  // End labels sit beside the last point; push them apart if the lines end close.
  let tsLy = tsY(last.avgTS), ppLy = ppY(last.avgPPG);
  if (Math.abs(tsLy - ppLy) < 34) { const mid = (tsLy + ppLy) / 2, up = tsLy < ppLy; tsLy = mid + (up ? -17 : 17); ppLy = mid + (up ? 17 : -17); }

  const onMove = e => {
    const p = at(e);
    const yr = Math.round(y0 + ((p.x - P.l) / (W - P.l - P.r)) * (y1 - y0));
    const d = data.find(d => d.year === Math.max(y0, Math.min(y1, yr)));
    if (d) setHi({ d, ...p });
  };

  return (
    <Section title="How the league changed"
      note="League-average scoring per player and shooting efficiency, season by season. Solid rules mark where one era ends and the next begins; dashed rules mark rule changes.">
      {narrow && (
        <p className="vz-key">
          <span><i style={{ background: C.ink }} />Points per game</span>
          <span><i style={{ background: GREY }} />True shooting %</span>
        </p>
      )}
      <div className="vz-chart" ref={ref} onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setHi(null)}>
        {W > 0 && (
          <svg width={W} height={H} role="img"
            aria-label={`League average true shooting rose from ${data[0].avgTS}% in ${data[0].year} to ${last.avgTS}% in ${last.year}; points per game went from ${data[0].avgPPG} to ${last.avgPPG}.`}>
            {tsTicks.map(v => (
              <g key={v}>
                <line x1={P.l} y1={tsY(v)} x2={W - P.r} y2={tsY(v)} stroke={C.line} />
                <text x={P.l - 6} y={tsY(v) + 4} textAnchor="end" className="vz-ax" fill={GREY}>{v}%</text>
              </g>
            ))}
            {ppTicks.map(v => <text key={v} x={W - P.r + 6} y={ppY(v) + 4} className="vz-ax" fill={C.ink}>{v}</text>)}
            {ERAS.filter(e => e.start <= y1).map(e => {
              const x = xs(Math.max(e.start, y0));
              return (
                <g key={e.key}>
                  <line x1={x} y1={P.t} x2={x} y2={bottom + 36} stroke={C.ink} />
                  <text x={x + 5} y={bottom + 34} className="vz-era">{narrow && e.name === 'Pioneer' ? 'Pioneer' : e.name}</text>
                </g>
              );
            })}
            {notes.map(n => (
              <g key={n.yr}>
                <line x1={n.x} y1={8 + n.row * 16 + 4} x2={n.x} y2={bottom} stroke={GREY} strokeDasharray="2 3" />
                <text x={n.x + (n.end ? -5 : 5)} y={8 + n.row * 16 + 11} textAnchor={n.end ? 'end' : 'start'} className="vz-ann">{n.text}</text>
              </g>
            ))}
            <line x1={P.l} y1={bottom} x2={W - P.r} y2={bottom} stroke={C.ink} />
            <polyline points={tsPath} fill="none" stroke={GREY} strokeWidth="2.5" strokeLinejoin="round" />
            <polyline points={ppPath} fill="none" stroke={C.ink} strokeWidth="2.5" strokeLinejoin="round" />
            {decades(y0, y1, narrow ? 20 : 10).map(y => <text key={y} x={xs(y)} y={bottom + 15} textAnchor="middle" className="vz-ax">{y}</text>)}
            {!narrow && (
              <g>
                <text x={W - P.r + 38} y={ppLy - 2} className="vz-end">Points per game</text>
                <text x={W - P.r + 38} y={ppLy + 13} className="vz-end-v">{last.avgPPG} in {seasonLabel(last.year)}</text>
                <text x={W - P.r + 38} y={tsLy - 2} className="vz-end" fill={GREY}>True shooting</text>
                <text x={W - P.r + 38} y={tsLy + 13} className="vz-end-v">{last.avgTS}% in {seasonLabel(last.year)}</text>
              </g>
            )}
            {hi && (
              <g pointerEvents="none">
                <line x1={xs(hi.d.year)} y1={P.t} x2={xs(hi.d.year)} y2={bottom} stroke={C.ink} />
                <circle cx={xs(hi.d.year)} cy={tsY(hi.d.avgTS)} r="4.5" fill={GREY} stroke="#fff" strokeWidth="1.5" />
                <circle cx={xs(hi.d.year)} cy={ppY(hi.d.avgPPG)} r="4.5" fill={C.ink} stroke="#fff" strokeWidth="1.5" />
              </g>
            )}
          </svg>
        )}
        {hi && <Tip pos={hi}><b>{seasonLabel(hi.d.year)}</b><span>{hi.d.avgPPG} points per game</span><span>{hi.d.avgTS}% true shooting</span></Tip>}
      </div>
    </Section>
  );
}

/* ═══ Offense vs defense scatter ═══ */
function OffDefScatter({ data, eraFilter }) {
  const [ref, W] = useWidth();
  const [hi, setHi] = useState(null);
  const pts = useMemo(() => eraFilter === 'All' ? data : data.filter(d => d.era === eraFilter), [data, eraFilter]);
  const narrow = W < 640;
  const H = narrow ? 380 : 500, P = { t: 30, r: 10, b: 44, l: 34 };
  // Domain grows to fit the data (playoff DEF reaches +20, OFF +23) so no
  // point ever lands outside the plot; the floors keep the RS view stable.
  const xMax = Math.max(22, ...data.map(d => d.off + 0.5));
  const yMin = Math.min(-2, ...data.map(d => d.def - 0.5));
  const yMax = Math.max(12, ...data.map(d => d.def + 0.5));
  const xs = v => P.l + (v / xMax) * (W - P.l - P.r);
  const ys = v => P.t + (1 - (v - yMin) / (yMax - yMin)) * (H - P.t - P.b);
  const xTicks = decades(0, xMax, 6), yTicks = decades(Math.ceil(yMin / 4) * 4, yMax, 4);

  // Nearest season to the pointer, so small dots are easy to hit by mouse or thumb.
  const onMove = e => {
    const p = at(e);
    let best = null, bd = 22 * 22;
    for (const d of pts) {
      const dx = xs(d.off) - p.x, dy = ys(d.def) - p.y, dd = dx * dx + dy * dy;
      if (dd < bd) { bd = dd; best = d; }
    }
    setHi(best ? { d: best, ...p } : null);
  };

  return (
    <Section title="Offense against defense"
      note={`Every season worth +10 REIGN or more${eraFilter === 'All' ? '' : ` in the ${eraFilter} era`}, placed by how much came from each end of the floor. The shaded corner holds the seasons that were strong at both.`}
      tools={<span className="vz-eras">{ERAS.map(e => <EraBadge key={e.key} era={e.name} />)}</span>}>
      <div className="vz-chart" ref={ref} onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setHi(null)}>
        {W > 0 && (
          <svg width={W} height={H} role="img" aria-label={`Scatter of ${pts.length} seasons by offensive and defensive REIGN.`}>
            <rect x={xs(12)} y={ys(yMax)} width={xs(xMax) - xs(12)} height={ys(3) - ys(yMax)} fill={C.wash} />
            {xTicks.map(v => (
              <g key={v}>
                <line x1={xs(v)} y1={P.t} x2={xs(v)} y2={H - P.b} stroke={C.line} />
                <text x={xs(v)} y={H - P.b + 15} textAnchor="middle" className="vz-ax">{v === 0 ? '0' : `+${v}`}</text>
              </g>
            ))}
            {yTicks.map(v => (
              <g key={v}>
                <line x1={P.l} y1={ys(v)} x2={W - P.r} y2={ys(v)} stroke={v === 0 ? C.ink : C.line} />
                <text x={P.l - 6} y={ys(v) + 4} textAnchor="end" className="vz-ax">{v === 0 ? '0' : v > 0 ? `+${v}` : v}</text>
              </g>
            ))}
            <text x={0} y={14} className="vz-axt">Defensive REIGN</text>
            <text x={W - P.r} y={H - 8} textAnchor="end" className="vz-axt">Offensive REIGN</text>
            {pts.map((d, i) => (
              <circle key={i} cx={xs(d.off)} cy={ys(d.def)} r={narrow ? 3 : 4} fill={ERA_COLOR[d.era]} opacity={0.72} />
            ))}
            <text x={W - P.r - 8} y={P.t + 18} textAnchor="end" className="vz-quad">Strong at both ends</text>
            <text x={W - P.r - 8} y={ys(yMin) - 10} textAnchor="end" className="vz-quad">Carried by offense</text>
            <text x={P.l + 8} y={P.t + 18} className="vz-quad">Carried by defense</text>
            {!narrow && <text x={P.l + 8} y={ys(yMin) - 10} className="vz-quad dim">Nothing below +10 REIGN is drawn</text>}
            {hi && <circle cx={xs(hi.d.off)} cy={ys(hi.d.def)} r="7" fill={ERA_COLOR[hi.d.era]} stroke="#fff" strokeWidth="2" pointerEvents="none" />}
            {hi && <circle cx={xs(hi.d.off)} cy={ys(hi.d.def)} r="8.5" fill="none" stroke={C.ink} strokeWidth="1.5" pointerEvents="none" />}
          </svg>
        )}
        {hi && (
          <Tip pos={hi}>
            <b>{hi.d.name}, {seasonLabel(hi.d.year)}</b>
            <span>{formatReign(hi.d.reign)} REIGN</span>
            <span><em className="o">{formatReign(hi.d.off)} offense</em> <em className="d">{formatReign(hi.d.def)} defense</em></span>
          </Tip>
        )}
      </div>
    </Section>
  );
}

/* ═══ Top three by year: stacked bars ═══ */
const SHADES = [C.ink, GREY, GREY_2];

function YearlyTop3({ data }) {
  const [ref, W] = useWidth();
  const [hi, setHi] = useState(null);
  const narrow = W < 640;
  const H = narrow ? 260 : 360, P = { t: 10, r: 0, b: 26, l: 34 };
  const max = Math.max(...data.map(d => (d.top[0]?.reign || 0) + (d.top[1]?.reign || 0) + (d.top[2]?.reign || 0)));
  const n = data.length, bw = (W - P.l - P.r) / n;
  const ys = v => P.t + (1 - v / max) * (H - P.t - P.b);
  const onMove = e => {
    const p = at(e);
    const i = Math.floor((p.x - P.l) / bw);
    setHi(i >= 0 && i < n ? { d: data[i], i, ...p } : null);
  };
  return (
    <Section title="The top three, every year"
      note="The three best seasons of each year, stacked. A taller bar means more greatness packed into the top of the league."
      tools={<span className="vz-key"><span><i style={{ background: SHADES[0] }} />Best</span><span><i style={{ background: SHADES[1] }} />Second</span><span><i style={{ background: SHADES[2] }} />Third</span></span>}>
      <div className="vz-chart" ref={ref} onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setHi(null)}>
        {W > 0 && (
          <svg width={W} height={H} role="img" aria-label="Stacked bars of the three highest REIGN seasons in each year.">
            {decades(0, max, 20).map(v => (
              <g key={v}>
                <line x1={P.l} y1={ys(v)} x2={W - P.r} y2={ys(v)} stroke={v === 0 ? C.ink : C.line} />
                <text x={P.l - 6} y={ys(v) + 4} textAnchor="end" className="vz-ax">{v}</text>
              </g>
            ))}
            {data.map((d, i) => {
              const x = P.l + i * bw; let acc = 0;
              const gap = bw > 6 ? 1 : 0.5;
              return d.top.map((t, j) => {
                const h = (t.reign / max) * (H - P.t - P.b); const yy = ys(acc + t.reign); acc += t.reign;
                return <rect key={`${d.year}-${j}`} x={x + gap} y={yy} width={Math.max(1, bw - gap * 2)} height={Math.max(0, h - (j < 2 ? 1 : 0))} fill={SHADES[j]} opacity={hi && hi.i !== i ? 0.45 : 1} />;
              });
            })}
            {data.map((d, i) => d.year % (narrow ? 20 : 10) === 0 && (
              <text key={d.year} x={P.l + i * bw + bw / 2} y={H - 8} textAnchor="middle" className="vz-ax">{d.year}</text>
            ))}
          </svg>
        )}
        {hi && (
          <Tip pos={hi}>
            <b>{seasonLabel(hi.d.year)}</b>
            {hi.d.top.map((t, j) => <span key={j} className="vz-tip-row"><i style={{ background: SHADES[j] }} />{t.name}<em>{formatReign(t.reign)}</em></span>)}
          </Tip>
        )}
      </div>
    </Section>
  );
}

/* ═══ Peak age histogram ═══ */
function PeakAge({ data, eraFilter }) {
  const [ref, W] = useWidth();
  const [hi, setHi] = useState(null);
  const where = eraFilter === 'All' ? '' : ` in the ${eraFilter} era`;
  if (!data?.length) {
    return (
      <Section title="When players peak">
        <p className="note">No players{where} have a peak season on record for this view. Pick another era or switch back to the regular season.</p>
      </Section>
    );
  }
  const H = 320, P = { t: 24, r: 0, b: 44, l: 0 };
  const max = Math.max(...data.map(d => d.count));
  const mode = data.find(d => d.count === max);
  const total = data.reduce((a, d) => a + d.count, 0);
  const bw = (W - P.l - P.r) / data.length;
  const ys = v => P.t + (1 - v / max) * (H - P.t - P.b);
  const onMove = e => {
    const p = at(e);
    const i = Math.floor((p.x - P.l) / bw);
    setHi(i >= 0 && i < data.length ? { d: data[i], ...p } : null);
  };
  return (
    <Section title="When players peak"
      note={`The age at which each player${where} had their best REIGN season. The most common age is in gold.`}>
      <div className="vz-chart vz-age" ref={ref} onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setHi(null)}>
        {W > 0 && (
          <svg width={W} height={H} role="img" aria-label={`Histogram of peak age. The most common peak age is ${mode.age}, with ${mode.count} of ${total} players.`}>
            {data.map((d, i) => {
              const x = P.l + i * bw, h = (d.count / max) * (H - P.t - P.b);
              const top = d === mode;
              return (
                <g key={d.age}>
                  <rect x={x + 1} y={ys(d.count)} width={Math.max(1, bw - 2)} height={h} fill={top ? C.gold : C.ink} opacity={hi && hi.d !== d ? 0.45 : 1} />
                  {top && <text x={x + bw / 2} y={ys(d.count) - 7} textAnchor="middle" className="vz-end">{d.count}</text>}
                  {(d.age % 2 === 1 || top) && !(data[i - 1] === mode || data[i + 1] === mode) && (
                    <text x={x + bw / 2} y={H - P.b + 15} textAnchor="middle" className={top ? 'vz-end' : 'vz-ax'}>{d.age}</text>
                  )}
                </g>
              );
            })}
            <line x1={0} y1={H - P.b} x2={W} y2={H - P.b} stroke={C.ink} />
            <text x={0} y={H - 8} className="vz-axt">Age in peak season</text>
          </svg>
        )}
        {hi && <Tip pos={hi}><b>Age {hi.d.age}</b><span>{hi.d.count.toLocaleString()} players peaked here</span><span>{((hi.d.count / total) * 100).toFixed(1)}% of all players</span></Tip>}
      </div>
    </Section>
  );
}

/* ═══ Dynasties: best five-season team runs ═══ */
function Dynasties({ data }) {
  const max = Math.max(...data.map(d => d.total));
  return (
    <Section title="The best five-year runs"
      note="Each franchise's strongest five consecutive seasons, scored by adding up the REIGN of its qualifying players. Bars are in team colours; the names are the three players who carried the run.">
      <ol className="vz-dyn">
        {data.map((d, i) => {
          const { primary, accent } = teamPalette(d.team);
          return (
            <li key={d.team}>
              <span className="vz-dyn-rank num">{i + 1}</span>
              <span className="vz-dyn-team"><b>{d.team}</b> <span className="num">{d.ys}–{String(d.ye + 1).slice(-2)}</span></span>
              <span className="vz-dyn-track">
                <span className="vz-dyn-bar" style={{ width: `${(d.total / max) * 100}%`, background: primary, borderRightColor: accent }} />
                <span className="vz-dyn-val num">{d.total}</span>
              </span>
              <span className="vz-dyn-top">
                {d.top.map((p, j) => <span key={p.name}>{p.name} <span className="num">+{p.reign}</span>{j < d.top.length - 1 ? ', ' : ''}</span>)}
              </span>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}

/* ═══ Clutch careers: top 25 ═══ */
function ClutchTop25({ data }) {
  const max = Math.max(...data.map(d => d.tot_pts));
  return (
    <Section title="Clutch careers"
      note="The 25 players with the most career points in the clutch: the last five minutes of a game within five points. Regular season and playoffs combined, all eras.">
      <div className="tbl-scroll">
        <table className="tbl vz-clutch">
          <thead>
            <tr>
              <th className="r">#</th>
              <th>Player</th>
              <th className="r" colSpan={2}>Points</th>
              <th className="r">Per game</th>
              <th className="r vz-opt">Plus-minus</th>
              <th className="r vz-opt">Games</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d, i) => (
              <tr key={d.name}>
                <td className="r vz-rank">{i + 1}</td>
                <td className="vz-pname">{d.name}</td>
                <td className="vz-barcell"><span className="vz-bar" style={{ width: `${(d.tot_pts / max) * 100}%` }} /></td>
                <td className="r vz-pts">{d.tot_pts.toLocaleString()}</td>
                <td className="r">{Number(d.avg_ppg).toFixed(1)}</td>
                <td className="r vz-opt">{d.tot_pm >= 0 ? '+' : ''}{d.tot_pm.toLocaleString()}</td>
                <td className="r vz-opt">{d.gp.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}
