import { useState, useMemo, useRef, useEffect } from 'react';
import { formatReign, seasonLabel } from '../utils/format';
import { useAllSeasons } from '../hooks/useData';
import { ERAS as ERA_LIST, C, eraYears } from '../utils/eras';
import { reignBg, heatStyle } from '../utils/heatmap';
import EraBadge from '../components/EraBadge';
import Loading, { LoadError } from '../components/Loading';
import './Eras.css';

// Names, years and colours come from the shared era list; the copy lives here.
const COPY = {
  Pioneer: { tagline: 'Where it all began',
    desc: 'The birth of professional basketball. Set shots, no three-point line, few recorded stats, and the game\'s first dynasties. George Mikan and the Minneapolis Lakers dominated. Wilt and Russell arrived at the end and changed everything.' },
  Legacy: { tagline: 'The golden age',
    desc: 'The great era of individual dominance: Jordan, Magic, Bird, Kareem, Wilt, Russell, Oscar. The ABA merger, the three-point line in 1979, and the rise of modern defense. Physical play and isolation scoring defined the game.' },
  Classic: { tagline: 'Peak isolation ball',
    desc: 'Isolation-heavy offenses, zone defense legalized in 2001, hand-checking banned in 2004. Kobe, Duncan, Shaq, Garnett, Nash\'s Suns and LeBron\'s rise. The lowest-scoring stretch in modern history gave way to the analytics revolution.' },
  Modern: { tagline: 'The analytics revolution',
    desc: 'The three-point explosion, pace and space, positionless basketball. Curry changed the game. Load management, superteams, and the most efficient offenses in history.' },
};
const ERAS = ERA_LIST.map(e => ({ ...e, id: e.name, years: [e.start, e.end], ...COPY[e.name] }));

// Width of an element, so charts can draw at real pixel size and keep their
// text legible on a phone instead of scaling a fixed viewBox down.
function useWidth(initial = 600) {
  const ref = useRef(null);
  const [w, setW] = useState(initial);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setW(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

function fS(v) { return v == null ? '—' : Number(v).toFixed(1); }
function fP(v) { if (v == null) return '—'; return v <= 1 ? (v * 100).toFixed(1) : Number(v).toFixed(1); }

/* ═══ TEN BEST SEASONS OF AN ERA ═══ */
function TopPlayers({ players }) {
  if (!players.length) return null;
  return (
    <div className="tbl-scroll">
      <table className="tbl er-top">
        <thead>
          <tr>
            <th className="r">#</th><th>Player</th><th>Season</th>
            <th className="r">REIGN</th><th className="r">Pts</th><th className="r">Reb</th><th className="r">Ast</th>
          </tr>
        </thead>
        <tbody>
          {players.slice(0, 10).map((p, i) => (
            <tr key={p.name + p.year}>
              <td className="r er-rank">{i + 1}</td>
              <td className="er-top-name">{p.name}</td>
              <td className="num">{seasonLabel(p.year)}</td>
              <td className="heat" style={heatStyle(reignBg(p.reign))}>{formatReign(p.reign)}</td>
              <td className="r">{fS(p.pts)}</td>
              <td className="r">{fS(p.reb)}</td>
              <td className="r">{fS(p.ast)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ═══ ERA EVOLUTION CHART (SVG) ═══ */
function EvolutionChart({ seasons, stat, label, since, unit, seasonType, minYear }) {
  const [hover, setHover] = useState(null);
  const [ref, W] = useWidth(600);
  const { yearData, leaders } = useMemo(() => {
    const norm = v => (stat === 'tsp' && v <= 1) ? v * 100 : v;
    const byYear = {}, eraPeak = {};
    for (const s of seasons) {
      if (s.type !== (seasonType || 'RS') || (s.min || 0) < 15) continue;
      if (minYear && s.year < minYear) continue; // stat not recorded yet; zeros would fake a flat line
      const val = norm(s[stat] || 0);
      (byYear[s.year] ||= []).push(val);
      if (val > 0 && (!eraPeak[s.era] || val > eraPeak[s.era].val)) eraPeak[s.era] = { val, name: s.name, year: s.year };
    }
    const yearData = Object.entries(byYear).map(([yr, vals]) => ({ year: +yr, avg: vals.reduce((a, b) => a + b, 0) / vals.length })).sort((a, b) => a.year - b.year);
    const leaders = ERAS.map(e => eraPeak[e.id] ? { ...eraPeak[e.id], era: e.id } : null).filter(Boolean);
    return { yearData, leaders };
  }, [seasons, stat, seasonType, minYear]);

  if (yearData.length < 3) return null;
  const narrow = W < 460;
  const H = 250, PAD = { t: 62, r: 12, b: 26, l: 40 };
  const plotW = Math.max(60, W - PAD.l - PAD.r), plotH = H - PAD.t - PAD.b;
  const vals = yearData.map(d => d.avg);
  const minV = Math.min(...vals) * 0.92, maxV = Math.max(...vals) * 1.06, range = maxV - minV || 1;
  const y0 = yearData[0].year, y1 = yearData[yearData.length - 1].year;
  const x = yr => PAD.l + ((yr - y0) / (y1 - y0 || 1)) * plotW;
  const y = v => PAD.t + plotH - ((v - minV) / range) * plotH;
  const dec = stat === 'tsp' ? 0 : 1;

  const path = yearData.map(d => `${x(d.year).toFixed(1)},${y(d.avg).toFixed(1)}`).join(' ');
  const areaPath = `${x(y0)},${PAD.t + plotH} ${path} ${x(y1)},${PAD.t + plotH}`;
  const bands = ERAS.map(e => ({ id: e.id, x1: x(Math.max(e.years[0], y0)), x2: x(Math.min(e.years[1] + 1, y1)) })).filter(b => b.x2 > b.x1);

  // Record-holder labels share one lane above the plot. Spread them so they
  // never collide: push right, then pull back from the right edge.
  const half = narrow ? 34 : 44, gap = half * 2 + 4;
  const marks = [...leaders].sort((a, b) => a.year - b.year).map(L => ({ ...L, px: x(L.year), lx: x(L.year) }));
  marks.forEach((m, i) => { m.lx = Math.max(half, i ? Math.max(m.lx, marks[i - 1].lx + gap) : m.lx); });
  for (let i = marks.length - 1; i >= 0; i--) {
    const cap = i === marks.length - 1 ? W - half : marks[i + 1].lx - gap;
    marks[i].lx = Math.min(marks[i].lx, cap);
  }

  const pick = clientX => {
    const r = ref.current.getBoundingClientRect();
    const vx = clientX - r.left;
    const yr = Math.max(y0, Math.min(y1, Math.round(y0 + ((vx - PAD.l) / plotW) * (y1 - y0))));
    const d = yearData.find(p => p.year === yr);
    if (d) setHover(d);
  };
  const tickEvery = narrow ? 20 : 10;
  const axis = { fill: C.muted, fontSize: 11, style: { fontVariantNumeric: 'tabular-nums' } };

  return (
    <figure className="er-chart">
      <figcaption className="er-chart-head">
        <h3 className="h3">{label}</h3>
        {since && <span className="note">{since}</span>}
        <span className="er-chart-read num" aria-live="polite">
          {hover ? <><b>{seasonLabel(hover.year)}</b> league average {hover.avg.toFixed(dec)}{unit}</> : null}
        </span>
      </figcaption>
      <div className="er-chart-plot" ref={ref}
        onPointerMove={e => pick(e.clientX)} onPointerDown={e => pick(e.clientX)} onPointerLeave={() => setHover(null)}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img"
          aria-label={`${label}: league average by season, ${y0} to ${y1}`}>
          <polygon points={areaPath} fill={C.wash} />
          {/* era boundaries, named once along the baseline */}
          {bands.slice(1).map(b => <line key={b.id} x1={b.x1} y1={PAD.t} x2={b.x1} y2={PAD.t + plotH} stroke={C.line} />)}
          {bands.map((b, i) => b.x2 - b.x1 > 46 && <text key={b.id} x={b.x1 + (i > 0 ? 5 : 0)} y={PAD.t + plotH - 6} fill={C.muted} fontSize="11">{b.id}</text>)}
          <line x1={PAD.l} y1={PAD.t + plotH} x2={W - PAD.r} y2={PAD.t + plotH} stroke={C.ink} />
          <polyline points={path} fill="none" stroke={C.ink} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {/* axis */}
          <text x={PAD.l - 6} y={PAD.t + 8} textAnchor="end" {...axis}>{maxV.toFixed(dec)}{unit}</text>
          <text x={PAD.l - 6} y={PAD.t + plotH} textAnchor="end" {...axis}>{minV.toFixed(dec)}{unit}</text>
          {yearData.filter(d => d.year % tickEvery === 0).map(d => <text key={d.year} x={x(d.year)} y={H - 8} textAnchor="middle" {...axis}>{d.year}</text>)}
          {/* each era's best single season */}
          {marks.map(m => (
            <g key={m.name + m.year}>
              <polyline points={`${m.px},${PAD.t} ${m.px},${PAD.t - 8} ${m.lx},${PAD.t - 14} ${m.lx},44`} fill="none" stroke="#b5b5b5" strokeWidth="1" />
              <circle cx={m.lx} cy="42" r="4" fill={C.gold} stroke={C.ink} strokeWidth="1" />
              <text x={m.lx} y="14" textAnchor="middle" fontSize="13" fontWeight="700" fill={C.ink} style={{ fontVariantNumeric: 'tabular-nums' }}>{m.val.toFixed(dec)}{unit}</text>
              <text x={m.lx} y="29" textAnchor="middle" fontSize={narrow ? 10 : 11} fill={C.ink2} style={{ fontStretch: '75%' }}>{m.name.split(' ').pop()} ’{String(m.year + 1).slice(-2)}</text>
            </g>
          ))}
          {/* hover guide */}
          {hover && <g pointerEvents="none"><line x1={x(hover.year)} y1={PAD.t} x2={x(hover.year)} y2={PAD.t + plotH} stroke={C.ink} strokeDasharray="2 3" /><circle cx={x(hover.year)} cy={y(hover.avg)} r="4" fill="#ffffff" stroke={C.ink} strokeWidth="2" /></g>}
        </svg>
      </div>
    </figure>
  );
}

/* ═══ ERA COMPARISON TABLE ═══ */
function EraComparisonTable({ eraStats }) {
  const stats = [
    { label: 'Points per game', key: 'avgPts', fmt: fS },
    { label: 'Rebounds per game', key: 'avgReb', fmt: fS },
    { label: 'Assists per game', key: 'avgAst', fmt: fS },
    { label: 'True shooting', key: 'avgTs', fmt: v => fP(v) + '%' },
    { label: 'Threes made per game', key: 'avg3pm', fmt: fS },
    { label: 'Minutes per game', key: 'avgMin', fmt: fS },
    { label: 'Average REIGN', key: 'avgReign', fmt: formatReign },
    { label: 'Best REIGN', key: 'peakReign', fmt: formatReign },
    { label: 'Players', key: 'players', fmt: v => v.toLocaleString() },
  ];

  return (
    <div className="tbl-scroll">
      <table className="tbl er-comp">
        <thead>
          <tr>
            <th>Average qualifying season</th>
            {ERAS.map(era => <th key={era.id} className="r"><EraBadge era={era.id} /></th>)}
          </tr>
        </thead>
        <tbody>
          {stats.map(stat => {
            const vals = ERAS.map(era => eraStats[era.id]?.[stat.key]);
            const validVals = vals.filter(v => v != null && typeof v === 'number');
            const best = validVals.length ? Math.max(...validVals) : null;
            return (
              <tr key={stat.key}>
                <td className="er-comp-label">{stat.label}</td>
                {ERAS.map((era, i) => {
                  const v = vals[i];
                  const isMax = v != null && typeof v === 'number' && v === best;
                  return (
                    <td key={era.id} className={`r${isMax ? ' er-best' : ''}`}>
                      {v != null ? stat.fmt(v) : <span className="dash">—</span>}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ═══ MAIN ERA EXPLORER ═══ */
export default function EraExplorer() {
  const { data: seasons, loading, error, retry } = useAllSeasons();
  const [selectedEra, setSelectedEra] = useState(null);
  const [seasonType, setSeasonType] = useState('RS');

  // Compute era stats
  const eraStats = useMemo(() => {
    if (!seasons) return {};
    const stats = {};
    for (const era of ERAS) {
      const filtered = seasons.filter(s => s.type === seasonType && s.era === era.id && (s.min || 0) > 15);
      if (!filtered.length) continue;
      const n = filtered.length;
      const peak = filtered.reduce((a, b) => a.reign > b.reign ? a : b);
      stats[era.id] = {
        avgPts: filtered.reduce((s, r) => s + (r.pts || 0), 0) / n,
        avgReb: filtered.reduce((s, r) => s + (r.reb || 0), 0) / n,
        avgAst: filtered.reduce((s, r) => s + (r.ast || 0), 0) / n,
        avgTs: filtered.reduce((s, r) => s + (r.tsp || 0), 0) / n,
        avg3pm: filtered.reduce((s, r) => s + (r.fg3m || 0), 0) / n,
        avgMin: filtered.reduce((s, r) => s + (r.min || 0), 0) / n,
        avgReign: filtered.reduce((s, r) => s + r.reign, 0) / n,
        peakReign: peak.reign,
        peakPlayer: peak.name,
        peakYear: peak.year,
        peakTeam: peak.team,
        peakOff: peak.reign_off,
        peakDef: peak.reign_def,
        players: new Set(filtered.map(r => r.name)).size,
        seasonCount: n,
      };
    }
    return stats;
  }, [seasons, seasonType]);

  // Top players per era
  const eraTopPlayers = useMemo(() => {
    if (!seasons) return {};
    const tops = {};
    for (const era of ERAS) {
      const filtered = seasons.filter(s => s.type === seasonType && s.era === era.id);
      const playerBest = {};
      for (const s of filtered) {
        if (!playerBest[s.name] || s.reign > playerBest[s.name].reign) {
          playerBest[s.name] = s;
        }
      }
      tops[era.id] = Object.values(playerBest).sort((a, b) => b.reign - a.reign);
    }
    return tops;
  }, [seasons, seasonType]);

  if (error) return <LoadError message="Couldn't load the season data." onRetry={retry} />;
  if (loading) return <Loading message="Loading the eras" />;

  const activeEra = selectedEra ? ERAS.find(e => e.id === selectedEra) : null;
  const activeStats = activeEra ? eraStats[activeEra.id] : null;
  const type = seasonType === 'RS' ? 'regular season' : 'playoff';
  const runs = seasonType === 'RS' ? 'regular seasons' : 'playoff runs';

  return (
    <div className="page eras">
      <div className="band">
        <div className="band-inner">
          <h1 className="band-title">Eras</h1>
          <p className="band-lede">
            The stats that exist changed over 80 years: no steals or blocks before 1973, no three-point line before 1979.
            So REIGN fits a separate model to each of four eras, and scores players against their own.
          </p>
          <div className="band-tools">
            <div className="seg" role="group" aria-label="Season type">
              <button aria-pressed={seasonType === 'RS'} onClick={() => setSeasonType('RS')}>Regular season</button>
              <button aria-pressed={seasonType === 'PO'} onClick={() => setSeasonType('PO')}>Playoffs</button>
            </div>
          </div>
        </div>
      </div>

      <div className="wrap">
        {/* Era timeline: column width follows the number of seasons */}
        <div className="er-strip" role="group" aria-label="Choose an era">
          {ERAS.map(era => {
            const isActive = selectedEra === era.id;
            const stats = eraStats[era.id];
            return (
              <button key={era.id} className="er-col" aria-pressed={isActive}
                style={{ flexGrow: era.years[1] - era.years[0] + 1, '--era': era.color }}
                onClick={() => setSelectedEra(isActive ? null : era.id)}>
                <span className="er-col-years num">{eraYears(era)}</span>
                <span className="er-col-name">{era.id}</span>
                <span className="er-col-tag">{era.tagline}</span>
                {stats && (
                  <span className="er-col-best">
                    <span className="er-col-score num">{formatReign(stats.peakReign)}</span>
                    <span className="er-col-who">{stats.peakPlayer}<br /><span className="num">{seasonLabel(stats.peakYear)}</span></span>
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <p className="note er-strip-note">
          Each column is as wide as its era is long. The gold figure is the era's best {type} REIGN. Select an era for its ten best seasons.
        </p>

        {/* Era detail view */}
        {activeEra && (
          <section className="er-detail" aria-label={`${activeEra.id} era`}>
            <div className="er-detail-text">
              <h2 className="h2">{activeEra.id} era</h2>
              <p className="er-detail-desc">{activeEra.desc}</p>
              {activeStats && (
                <p className="note">
                  {activeStats.players.toLocaleString()} players and {activeStats.seasonCount.toLocaleString()} qualifying {runs}.
                </p>
              )}
            </div>
            <div className="er-detail-top">
              <h3 className="h3">Ten best seasons, one per player</h3>
              <TopPlayers players={eraTopPlayers[activeEra.id] || []} />
            </div>
          </section>
        )}

        {/* Cross-era comparison table */}
        <section className="section">
          <div className="section-head">
            <h2 className="h2">Era by era</h2>
            <p className="note">Averages across {runs} of more than 15 minutes a game. The highest figure in each row is bold.</p>
          </div>
          <EraComparisonTable eraStats={eraStats} />
        </section>

        {/* Evolution charts */}
        <section className="section">
          <div className="section-head">
            <h2 className="h2">How the game changed</h2>
            <p className="note">The line is the league average each season. Gold dots mark each era's single best season for that stat. Point at a chart to read any year.</p>
          </div>
          <div className="er-grid">
            <EvolutionChart seasons={seasons} seasonType={seasonType} stat="pts" label="Points per game" unit="" />
            <EvolutionChart seasons={seasons} seasonType={seasonType} stat="tsp" label="True shooting" unit="%" />
            <EvolutionChart seasons={seasons} seasonType={seasonType} stat="fg3m" label="Threes made per game" since="Since 1979-80" unit="" minYear={1979} />
            <EvolutionChart seasons={seasons} seasonType={seasonType} stat="ast" label="Assists per game" unit="" />
            <EvolutionChart seasons={seasons} seasonType={seasonType} stat="reb" label="Rebounds per game" since="Recorded since 1950-51" unit="" minYear={1950} />
            <EvolutionChart seasons={seasons} seasonType={seasonType} stat="stl" label="Steals per game" since="Recorded since 1973-74" unit="" minYear={1973} />
            <EvolutionChart seasons={seasons} seasonType={seasonType} stat="blk" label="Blocks per game" since="Recorded since 1973-74" unit="" minYear={1973} />
            <EvolutionChart seasons={seasons} seasonType={seasonType} stat="reign" label="Average REIGN" unit="" />
          </div>
        </section>
      </div>
    </div>
  );
}
