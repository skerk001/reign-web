import { useState, useEffect, useMemo } from 'react';
import { formatReign } from '../utils/format';
import { fuzzySearch } from '../utils/fuzzySearch';
import { useJSON, useAllSeasons } from '../hooks/useData';
import { PlayerCrest } from '../components/PlayerArt';
import { PlayerPhoto, PhotoCredit } from '../components/PlayerPhoto';
import { PercentileBars } from '../components/PlayerCharts';
import { reignBg, offBg, defBg, relTsBg, clutchBg, heatStyle } from '../utils/heatmap';
import { teamPalette } from '../utils/playerArt';
import { C } from '../utils/eras';
import EraBadge from '../components/EraBadge';
import Loading, { LoadError } from '../components/Loading';
import './Players.css';

const yl = y => `${y}-${String(y + 1).slice(-2)}`;
const signed = (v, d = 1) => (v == null ? '—' : (v >= 0 ? '+' : '') + Number(v).toFixed(d));

const FEATURED = [
  'LeBron James', 'Michael Jordan', 'Stephen Curry', 'Nikola Jokić',
  'Shai Gilgeous-Alexander', 'Kevin Durant', 'Joel Embiid', 'Giannis Antetokounmpo',
  'Kobe Bryant', 'Tim Duncan', 'Hakeem Olajuwon', "Shaquille O'Neal",
  'Dwyane Wade', 'Chris Paul', 'Larry Bird', 'Magic Johnson',
  'Kareem Abdul-Jabbar', 'Wilt Chamberlain', 'David Robinson', 'Kawhi Leonard',
  'Luka Dončić', 'Charles Barkley', 'Kevin Garnett', 'James Harden',
];

function fS(v) { return v == null ? '—' : Number(v).toFixed(1); }
function fP(v) { if (v == null) return '—'; return v <= 1 ? (v*100).toFixed(1) : Number(v).toFixed(1); }

function Sparkline({ values, w = 100, h = 28, color = C.ink }) {
  if (!values || values.length < 2) return null;
  const max = Math.max(...values, 1); const min = Math.min(...values, 0);
  const range = max - min || 1;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - ((v - min) / range) * (h - 4) - 2}`).join(' ');
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="sparkline" aria-hidden="true">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={w} cy={h - ((values[values.length-1] - min) / range) * (h - 4) - 2} r="2.5" fill={color} />
    </svg>
  );
}

export default function Players({ initialPlayer, onCompare, onPlayerChange }) {
  const { data: seasons, loading, error, retry } = useAllSeasons();
  const [selected, setSelected] = useState(initialPlayer || null);
  const [search, setSearch] = useState('');
  useEffect(() => { if (initialPlayer) setSelected(initialPlayer); }, [initialPlayer]);
  // Report selection changes so App can keep a shareable ?v=player&p=... URL.
  useEffect(() => { if (onPlayerChange) onPlayerChange(selected); }, [selected, onPlayerChange]);

  const allNames = useMemo(() => {
    if (!seasons) return [];
    return [...new Set(seasons.filter(r => r.type === 'RS').map(r => r.name))].sort();
  }, [seasons]);

  const searchResults = useMemo(() => {
    if (!search.trim() || !allNames.length) return [];
    return fuzzySearch(search, allNames, 10);
  }, [search, allNames]);

  // Compute all-player peak rankings from seasons.json for rank badges
  const playerPeaks = useMemo(() => {
    if (!seasons) return {};
    const peaks = {};
    for (const s of seasons) {
      if (s.type !== 'RS') continue;
      if (!peaks[s.name] || s.reign > peaks[s.name]) peaks[s.name] = s.reign;
    }
    const sorted = Object.entries(peaks).sort((a, b) => b[1] - a[1]);
    const ranks = {};
    sorted.forEach(([name], i) => { ranks[name] = i + 1; });
    return ranks;
  }, [seasons]);

  const featuredData = useMemo(() => {
    if (!seasons) return [];
    return FEATURED.map(name => {
      const rs = seasons.filter(r => r.name === name && r.type === 'RS').sort((a, b) => a.year - b.year);
      if (!rs.length) return null;
      const peak = rs.reduce((a, b) => a.reign > b.reign ? a : b);
      const rawTeams = [...new Set(rs.map(r => r.team))];
      const filtered = rawTeams.filter(t => t && !/^\dTM$|^TOT$/.test(t));
      const teams = filtered.length ? filtered : rawTeams;
      const eras = [...new Set(rs.map(r => r.era))];
      const n = rs.length;
      return {
        name,
        teams,
        eras,
        peakTeam: peak.team,
        ys: rs[0].year,
        ye: rs[rs.length - 1].year,
        rp: peak.reign,
        rpo: peak.reign_off,
        rpd: peak.reign_def,
        ap: (rs.reduce((s, r) => s + (r.pts || 0), 0) / n).toFixed(1),
        ar: (rs.reduce((s, r) => s + (r.reb || 0), 0) / n).toFixed(1),
        aa: (rs.reduce((s, r) => s + (r.ast || 0), 0) / n).toFixed(1),
        rank: playerPeaks[name] || '—',
        _spark: rs.map(r => r.reign),
      };
    }).filter(Boolean);
  }, [seasons, playerPeaks]);

  if (error) return <LoadError message="Couldn't load the player data." onRetry={retry} />;
  if (loading) return <Loading message="Loading players" />;
  if (selected) return <PlayerProfile name={selected} seasons={seasons} onBack={() => setSelected(null)} onCompare={onCompare} />;

  return (
    <div className="page pl">
      <div className="band">
        <div className="band-inner">
          <h1 className="band-title">Players</h1>
          <p className="band-lede">
            Career arcs, peak seasons and the offense and defense behind every REIGN score,
            for {allNames.length ? allNames.length.toLocaleString() : '3,600'} players since 1946.
          </p>
          <div className="pl-search-area">
            <input className="field pl-search" type="search" placeholder="Find a player by name" aria-label="Find a player by name"
              value={search} onChange={e => setSearch(e.target.value)} autoComplete="off" />
            {search.trim() && (
              searchResults.length > 0 ? (
                <ul className="pl-results">
                  {searchResults.map(name => (
                    <li key={name}><button onClick={() => { setSelected(name); setSearch(''); }}>{name}</button></li>
                  ))}
                </ul>
              ) : <p className="pl-noresult">No player matches “{search}”. Check the spelling.</p>
            )}
          </div>
        </div>
      </div>

      <div className="wrap">
        <section className="section">
          <div className="section-head">
            <h2 className="h2">Start with these</h2>
            <p className="note">Rank is by best single regular season. The line traces REIGN across the career.</p>
          </div>
          <ul className="pl-grid">
            {[...featuredData].sort((a, b) => a.rank - b.rank).map(c => (
              <li key={c.name}>
                <button className="pl-item" onClick={() => setSelected(c.name)}>
                  <span className="pl-item-rank num">{c.rank}</span>
                  <PlayerCrest name={c.name} team={c.peakTeam} size={30} />
                  <span className="pl-item-id">
                    <strong>{c.name}</strong>
                    <span className="pl-item-meta">{c.teams?.slice(0, 3).join(', ')}, {c.ys}–{String(c.ye + 1).slice(-2)}</span>
                  </span>
                  <Sparkline values={c._spark} w={84} h={30} />
                  <span className="pl-item-peak">
                    <b className="num">{formatReign(c.rp)}</b>
                    <span>peak</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function PlayerProfile({ name, seasons, onBack, onCompare }) {
  const [tableMode, setTableMode] = useState('rs'); // rs | po | rs-clutch | po-clutch
  const [radarMode, setRadarMode] = useState('peak'); // peak or career
  const { data: awards } = useJSON('/data/awards.json');
  const { data: photos } = useJSON('/data/player_photos.json');
  // A photo that fails to load is dropped, so the banner and no credit show.
  const [badPhoto, setBadPhoto] = useState(null);
  const photo = photos?.[name] && photos[name][0] !== badPhoto ? photos[name] : null;
  const playerAwards = useMemo(() => awards?.find(a => a.name === name) || null, [awards, name]);
  const rs = useMemo(() => seasons?.filter(r => r.name === name && r.type === 'RS').sort((a,b) => a.year - b.year) || [], [name, seasons]);
  const po = useMemo(() => seasons?.filter(r => r.name === name && r.type === 'PO').sort((a,b) => a.year - b.year) || [], [name, seasons]);
  const peak = rs.length ? rs.reduce((a,b) => a.reign > b.reign ? a : b) : null;
  const peakPO = po.length ? po.reduce((a,b) => a.reign > b.reign ? a : b) : null;
  const avgReign = rs.length ? rs.reduce((s,r) => s + r.reign, 0) / rs.length : 0;
  const rawTeams = [...new Set(rs.map(r => r.team))];
  const realTeams = rawTeams.filter(t => t && !/^\dTM$|^TOT$/.test(t));
  const teams = realTeams.length ? realTeams : rawTeams;
  const eras = [...new Set(rs.map(r => r.era))];
  const years = rs.length ? `${rs[0].year}–${String(rs[rs.length-1].year+1).slice(-2)}` : '';

  // Skill profile percentiles (vs all qualifying RS seasons)
  const allRS = useMemo(() => seasons?.filter(r => r.type === 'RS' && (r.min || 0) > 15) || [], [seasons]);
  const radarData = useMemo(() => {
    if (!allRS.length || !peak) return null;
    const src = radarMode === 'peak' ? peak : {
      pts: rs.reduce((s,r) => s + (r.pts||0), 0) / rs.length,
      tsp: rs.reduce((s,r) => s + (r.tsp||0), 0) / rs.length,
      ast: rs.reduce((s,r) => s + (r.ast||0), 0) / rs.length,
      reb: rs.reduce((s,r) => s + (r.reb||0), 0) / rs.length,
      reign_def: rs.reduce((s,r) => s + r.reign_def, 0) / rs.length,
      reign: rs.reduce((s,r) => s + r.reign, 0) / rs.length,
      era: rs[0]?.era,
    };

    const pctile = (val, key) => {
      const vals = allRS.map(r => r[key] || 0).filter(v => v !== 0).sort((a,b) => a - b);
      if (!vals.length || val == null) return 50;
      const below = vals.filter(v => v <= val).length;
      return Math.min(99, Math.round((below / vals.length) * 100));
    };

    const scoring = pctile(src.pts, 'pts');
    let tsp = src.tsp || 0;
    const efficiency = pctile(tsp, 'tsp');
    const playmaking = pctile(src.ast, 'ast');
    const rebounding = pctile(src.reb, 'reb');
    const defense = pctile(src.reign_def, 'reign_def');

    const categories = [
      { label: 'Scoring', value: scoring, raw: fS(src.pts) + ' points' },
      { label: 'Efficiency', value: efficiency, raw: fP(tsp) + '% TS' },
      { label: 'Playmaking', value: playmaking, raw: fS(src.ast) + ' assists' },
      { label: 'Rebounding', value: rebounding, raw: fS(src.reb) + ' rebounds' },
      { label: 'Defense', value: defense, raw: (src.reign_def >= 0 ? '+' : '') + src.reign_def?.toFixed?.(1) + ' defense' },
    ];

    return categories;
  }, [allRS, peak, rs, radarMode]);

  if (!rs.length) {
    return (
      <div className="page pl">
        <div className="band"><div className="band-inner">
          <h1 className="band-title">{name}</h1>
          <p className="band-lede">There are no regular seasons on record for this name.</p>
          <div className="band-tools"><button className="btn ghost" onClick={onBack}>All players</button></div>
        </div></div>
      </div>
    );
  }

  const honors = playerAwards ? [
    [playerAwards.mvp, 'MVP'], [playerAwards.fmvp, 'Finals MVP'], [playerAwards.dpoy, 'Defensive Player of the Year'],
    [playerAwards.roy > 0 ? 1 : 0, 'Rookie of the Year'], [playerAwards.all_nba_total, 'All-NBA'],
    [playerAwards.all_def_total, 'All-Defensive'], [playerAwards.all_star, 'All-Star'],
  ].filter(([n]) => n > 0) : [];
  const isClutch = tableMode.includes('clutch');
  const isPO = tableMode.includes('po');

  return (
    <div className="page pl">
      <div className="band">
        <div className="band-inner">
          <div className="prof-top">
            <button className="btn ghost" onClick={onBack}>All players</button>
            {onCompare && <button className="btn" onClick={() => onCompare(name)}>Compare with another player</button>}
          </div>
          <div className="prof-id">
            <PlayerPhoto name={name} team={peak.team} photo={photo} seasons={rs} onFail={setBadPhoto} />
            <div className="prof-idtext">
              <h1 className="band-title prof-name">{name}</h1>
              <p className="prof-meta">
                <span>{teams.join(', ')}</span>
                <span className="num">{years}</span>
                <span>{rs.length} regular {rs.length === 1 ? 'season' : 'seasons'}{po.length > 0 && `, ${po.length} playoff ${po.length === 1 ? 'run' : 'runs'}`}</span>
                <span>{eras.join(' and ')} {eras.length === 1 ? 'era' : 'eras'}</span>
              </p>
              <PhotoCredit photo={photo} />
            </div>
          </div>
          <dl className="prof-stats">
            <div className="prof-stat lead">
              <dd className="num">{formatReign(peak.reign)}</dd>
              <dt>Peak REIGN, {yl(peak.year)}</dt>
            </div>
            <div className="prof-stat off"><dd className="num">{formatReign(peak.reign_off)}</dd><dt>Offense that season</dt></div>
            <div className="prof-stat def"><dd className="num">{formatReign(peak.reign_def)}</dd><dt>Defense that season</dt></div>
            <div className="prof-stat"><dd className="num">{formatReign(avgReign)}</dd><dt>Career average</dt></div>
            {peakPO && <div className="prof-stat"><dd className="num">{formatReign(peakPO.reign)}</dd><dt>Playoff peak, {yl(peakPO.year)}</dt></div>}
          </dl>
        </div>
      </div>

      <div className="wrap">
        <section className="section">
          <div className="section-head">
            <h2 className="h2">Career</h2>
            <p className="note">
              Each bar is a regular season: <span className="key off" />offense and <span className="key def" />defense stack to the REIGN score above it.
              Anything below the line counted against the player. <span className="key gold" />marks the peak.
            </p>
          </div>
          <CareerChart rs={rs} peak={peak} />
        </section>

        {(radarData || honors.length > 0) && (
          <div className={`prof-two${honors.length ? '' : ' solo'}`}>
            {radarData && (
              <section className="section">
                <div className="section-head">
                  <h2 className="h2">Skills</h2>
                  <div className="tools">
                    <div className="seg" role="group" aria-label="Skill profile basis">
                      <button aria-pressed={radarMode === 'peak'} onClick={() => setRadarMode('peak')}>Peak season</button>
                      <button aria-pressed={radarMode === 'career'} onClick={() => setRadarMode('career')}>Career average</button>
                    </div>
                  </div>
                </div>
                <PercentileBars data={radarData} />
              </section>
            )}
            {honors.length > 0 && (
              <section className="section">
                <div className="section-head"><h2 className="h2">Honors</h2></div>
                <ul className="prof-honors">
                  {honors.map(([n, label]) => (
                    <li key={label}><b className="num">{n}</b><span>{label}</span></li>
                  ))}
                  {playerAwards.mvp_share_peak > 0 && (
                    <li className="quiet"><b className="num">{playerAwards.mvp_share_peak.toFixed(3)}</b><span>Best MVP vote share</span></li>
                  )}
                </ul>
              </section>
            )}
          </div>
        )}

        <section className="section">
          <div className="section-head">
            <h2 className="h2">Season log</h2>
            <div className="tools">
              <div className="seg" role="group" aria-label="Season type">
                <button aria-pressed={!isPO} onClick={() => setTableMode(isClutch ? 'rs-clutch' : 'rs')}>Regular season</button>
                {po.length > 0 && <button aria-pressed={isPO} onClick={() => setTableMode(isClutch ? 'po-clutch' : 'po')}>Playoffs</button>}
              </div>
              {rs.some(r => r.clutch_pm != null) && (
                <div className="seg" role="group" aria-label="Stats shown">
                  <button aria-pressed={!isClutch} onClick={() => setTableMode(isPO ? 'po' : 'rs')}>All game</button>
                  <button aria-pressed={isClutch} onClick={() => setTableMode(isPO ? 'po-clutch' : 'rs-clutch')}>Clutch</button>
                </div>
              )}
            </div>
          </div>
          {isClutch
            ? <ClutchTable rows={isPO ? po : rs} isPO={isPO} />
            : <SeasonLog rs={rs} po={po} isPO={isPO} />}
        </section>
      </div>
    </div>
  );
}

// Text colour that stays readable on a team colour.
function onColor(c) {
  if (!/^#[0-9a-f]{6}$/i.test(c)) return '#ffffff';
  const n = parseInt(c.slice(1), 16);
  const l = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return l > 0.6 ? '#000000' : '#ffffff';
}

// Career chart: one column per regular season. Positive offense and defense
// stack upward from the zero line; a negative component hangs below it. The
// strip underneath shows which club each run of seasons was with.
function CareerChart({ rs, peak }) {
  const cols = rs.map(r => {
    const o = r.reign_off || 0, d = r.reign_def || 0;
    return { r, o, d, pos: Math.max(o, 0) + Math.max(d, 0), neg: Math.max(-o, 0) + Math.max(-d, 0) };
  });
  const maxPos = Math.max(...cols.map(c => c.pos), 1);
  const maxNeg = Math.max(...cols.map(c => c.neg), 0);
  const H = 220;
  const px = v => (v / maxPos) * H;
  const negH = Math.ceil(px(maxNeg));
  const runs = [];
  rs.forEach(r => {
    const last = runs[runs.length - 1];
    if (last && last.team === r.team) last.n++;
    else runs.push({ team: r.team, n: 1, from: r.year });
  });
  return (
    <div className="cc-scroll" tabIndex={0} role="group" aria-label="Career chart, one bar per regular season">
      <div className="cc" style={{ minWidth: rs.length * 28, maxWidth: Math.max(rs.length * 72, 320) }}>
        <div className="cc-cols">
          {cols.map(({ r, o, d, pos }) => {
            const isPeak = r === peak;
            return (
              <div className={`cc-col${isPeak ? ' peak' : ''}`} key={r.year}
                title={`${yl(r.year)} ${r.team}: ${formatReign(r.reign)} REIGN, ${formatReign(o)} offense, ${formatReign(d)} defense`}>
                <div className="cc-pos" style={{ height: H + 34 }}>
                  <span className="cc-val num">{r.reign.toFixed(1)}</span>
                  {isPeak && <span className="cc-cap" />}
                  {d > 0 && <span className="cc-bar def" style={{ height: px(d) }} />}
                  {o > 0 && <span className="cc-bar off" style={{ height: px(o) }} />}
                  {pos === 0 && <span className="cc-bar none" />}
                </div>
                <div className="cc-neg" style={{ height: negH }}>
                  {o < 0 && <span className="cc-bar off" style={{ height: px(-o) }} />}
                  {d < 0 && <span className="cc-bar def" style={{ height: px(-d) }} />}
                </div>
                <span className="cc-yr num">’{String(r.year + 1).slice(-2)}</span>
              </div>
            );
          })}
        </div>
        <div className="cc-teams">
          {runs.map(t => {
            const { primary, accent } = teamPalette(t.team);
            return (
              <span key={t.from} className="cc-team" title={t.team}
                style={{ flexGrow: t.n, flexBasis: 0, background: primary, color: onColor(primary), borderTopColor: accent }}>
                {t.team}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function ClutchTable({ rows, isPO }) {
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState('desc');
  const filtered = isPO
    ? rows.filter(r => r.po_clutch_pm != null).sort((a,b) => a.year - b.year)
    : rows.filter(r => r.clutch_pm != null).sort((a,b) => a.year - b.year);

  if (!filtered.length) {
    return <p className="note">No clutch numbers for {isPO ? 'the playoffs' : 'the regular season'}. Play-by-play clutch data starts in 1996-97.</p>;
  }

  const g = (r, field) => isPO ? r[`po_clutch_${field}`] : r[`clutch_${field}`];
  const handleSort = (key) => { if (sortKey===key) setSortDir(d=>d==='desc'?'asc':'desc'); else { setSortKey(key); setSortDir('desc'); } };
  // year/team live on the row itself, not under the clutch_ prefix.
  const sortVal = (r) => sortKey === 'year' ? r.year : sortKey === 'team' ? (r.team || '') : (g(r, sortKey) ?? -999);
  const sorted = sortKey ? [...filtered].sort((a, b) => {
    const av = sortVal(a), bv = sortVal(b);
    if (av === bv) return 0;
    const cmp = (typeof av === 'string' || typeof bv === 'string') ? String(av).localeCompare(String(bv)) : av - bv;
    return sortDir === 'desc' ? -cmp : cmp;
  }) : filtered;
  const th = (label, k, cls = 'r') => sortTh(label, k, cls, sortKey, sortDir, handleSort);
  const pct = (v, d = 1) => (v != null ? (v * 100).toFixed(d) : '—');

  return (
    <>
      <p className="note sl-note">Clutch is the last five minutes of games within five points. Figures are per game.</p>
      <div className="tbl-scroll"><table className="tbl sl">
        <thead><tr>
          {th('Season', 'year', 'sl-yr')}{th('Team', 'team', '')}
          {th('Pts', 'pts')}{th('+/−', 'pm')}{th('Reb', 'reb')}{th('Ast', 'ast')}{th('Stl', 'stl')}{th('Blk', 'blk')}
          {th('FG%', 'fgp')}{th('3P%', 'fg3p')}{th('FT%', 'ftp')}
          {th('TS%', 'ts')}<th className="r">League TS%</th>{th('TS% vs league', 'ts_vs_lg')}
          {th('Win %', 'wpct')}{th('Games', 'gp')}
        </tr></thead>
        <tbody>{sorted.map(r => {
          const pm = g(r,'pm'), ts = g(r,'ts'), lgTs = g(r,'lg_ts'), vLg = g(r,'ts_vs_lg'), wpct = g(r,'wpct');
          return (
            <tr key={r.year}>
              <td className="sl-yr num">{yl(r.year)}</td>
              <td>{r.team}</td>
              <td className="r">{fS(g(r,'pts'))}</td>
              {pm == null ? <td className="r dash">—</td> : <td className="heat" style={heatStyle(clutchBg(pm))}>{signed(pm)}</td>}
              <td className="r">{fS(g(r,'reb'))}</td>
              <td className="r">{fS(g(r,'ast'))}</td>
              <td className="r">{fS(g(r,'stl'))}</td>
              <td className="r">{fS(g(r,'blk'))}</td>
              <td className="r">{pct(g(r,'fgp'))}</td>
              <td className="r">{pct(g(r,'fg3p'))}</td>
              <td className="r">{pct(g(r,'ftp'))}</td>
              <td className="r">{ts != null ? pct(ts, 0) + '%' : '—'}</td>
              <td className="r sl-quiet">{lgTs != null ? lgTs.toFixed(0) + '%' : '—'}</td>
              {vLg == null ? <td className="r dash">—</td> : <td className="heat" style={heatStyle(relTsBg(vLg))}>{signed(vLg, 0)}</td>}
              <td className="r">{wpct != null ? pct(wpct, 0) + '%' : '—'}</td>
              <td className="r">{g(r,'gp') ?? '—'}</td>
            </tr>
          );
        })}</tbody>
      </table></div>
    </>
  );
}

// Sortable header cell: a real button inside the th, with aria-sort.
function sortTh(label, k, cls, sortKey, sortDir, onSort) {
  const active = sortKey === k;
  return (
    <th key={k} className={`sortable ${cls}`} aria-sort={active ? (sortDir === 'desc' ? 'descending' : 'ascending') : undefined}>
      <button className="sort" onClick={() => onSort(k)}>
        {label}<span className="sort-arrow" aria-hidden="true">{sortDir === 'desc' ? '▼' : '▲'}</span>
      </button>
    </th>
  );
}

function heatCell(v, fn, cls = '') {
  if (v == null) return <td className={`r dash ${cls}`}>—</td>;
  return <td className={`heat ${cls}`} style={heatStyle(fn(v))}>{signed(v)}</td>;
}

// Season log: regular-season and playoff REIGN / offense / defense as heat
// cells side by side, then the box score for whichever type is selected.
function SeasonLog({ rs, po, isPO }) {
  const [sortKey, setSortKey] = useState('year');
  const [sortDir, setSortDir] = useState('asc');
  const rsByYr = Object.fromEntries(rs.map(r => [r.year, r]));
  const poByYr = Object.fromEntries(po.map(r => [r.year, r]));
  const act = y => (isPO ? poByYr : rsByYr)[y];
  // column key -> value accessor for a season-year
  const acc = {
    year: y => y,
    rsR: y => rsByYr[y]?.reign, rsO: y => rsByYr[y]?.reign_off, rsD: y => rsByYr[y]?.reign_def,
    poR: y => poByYr[y]?.reign, poO: y => poByYr[y]?.reign_off, poD: y => poByYr[y]?.reign_def,
    pts: y => act(y)?.pts, reb: y => act(y)?.reb, ast: y => act(y)?.ast,
    stl: y => act(y)?.stl, blk: y => act(y)?.blk,
    fgp: y => act(y)?.fgp, fg3p: y => act(y)?.fg3p, tsp: y => act(y)?.tsp, gp: y => act(y)?.gp,
  };
  const allYears = [...new Set([...rs, ...po].map(r => r.year))];
  const years = allYears.sort((a, b) => {
    const av = acc[sortKey]?.(a) ?? -999, bv = acc[sortKey]?.(b) ?? -999;
    return sortDir === 'asc' ? av - bv : bv - av;
  });
  const handleSort = k => {
    if (sortKey === k) setSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortKey(k); setSortDir(k === 'year' ? 'asc' : 'desc'); }
  };
  const th = (label, k, cls = 'r') => sortTh(label, k, cls, sortKey, sortDir, handleSort);
  const hasPreTracking = Math.min(...allYears) < 1973;
  const hasPioneer = rs.some(r => r.era === 'Pioneer');
  const hasPO = po.length > 0;
  const na = why => <span className="dash" title={why}>—</span>;
  return (
    <>
      <p className="note sl-note">
        REIGN, offense and defense are shown for the regular season{hasPO && ' and the playoffs'} side by side.
        The box score is for {isPO ? 'the playoffs' : 'the regular season'}.
        {hasPreTracking && ' The NBA did not record steals or blocks until 1973-74, so earlier seasons show a dash, not a zero.'}
        {hasPioneer && ' Pioneer-era defense (1946–62) has no individual defensive stats behind it and uses a role-based floor, explained under Method.'}
      </p>
      <div className="tbl-scroll"><table className="tbl sl">
        <thead>
          <tr className="sl-groups">
            <th colSpan={2} />
            <th colSpan={3} className="sl-group">Regular season</th>
            {hasPO && <th colSpan={3} className="sl-group">Playoffs</th>}
            <th colSpan={9} className="sl-group box">Box score, {isPO ? 'playoffs' : 'regular season'}</th>
          </tr>
          <tr>
            {th('Season', 'year', 'sl-yr')}<th>Era</th>
            {th('REIGN', 'rsR')}{th('Off', 'rsO')}{th('Def', 'rsD')}
            {hasPO && th('REIGN', 'poR')}{hasPO && th('Off', 'poO')}{hasPO && th('Def', 'poD')}
            {th('Pts', 'pts', 'r sl-gap')}{th('Reb', 'reb')}{th('Ast', 'ast')}{th('Stl', 'stl')}{th('Blk', 'blk')}
            {th('FG%', 'fgp')}{th('3P%', 'fg3p')}{th('TS%', 'tsp')}{th('Games', 'gp')}
          </tr>
        </thead>
        <tbody>{years.map(y => {
          const r = rsByYr[y], p = poByYr[y], a = isPO ? p : r, era = (r || p)?.era || '';
          return (
            <tr key={y}>
              <td className="sl-yr num">{yl(y)}</td>
              <td><EraBadge era={era} /></td>
              {heatCell(r?.reign, reignBg, 'sl-main')}{heatCell(r?.reign_off, offBg)}{heatCell(r?.reign_def, defBg)}
              {hasPO && heatCell(p?.reign, reignBg, 'sl-main sl-po')}{hasPO && heatCell(p?.reign_off, offBg)}{hasPO && heatCell(p?.reign_def, defBg)}
              <td className="r sl-gap">{fS(a?.pts)}</td>
              <td className="r">{y < 1950 ? na('Rebounds were not recorded until 1950-51') : fS(a?.reb)}</td>
              <td className="r">{fS(a?.ast)}</td>
              <td className="r">{y < 1973 ? na('Steals were not recorded until 1973-74') : fS(a?.stl)}</td>
              <td className="r">{y < 1973 ? na('Blocks were not recorded until 1973-74') : fS(a?.blk)}</td>
              <td className="r sl-quiet">{fP(a?.fgp)}</td>
              <td className="r sl-quiet">{y < 1979 ? na('There was no 3-point line until 1979-80') : fP(a?.fg3p)}</td>
              <td className="r sl-quiet">{fP(a?.tsp)}</td>
              <td className="r">{a?.gp ?? '—'}</td>
            </tr>
          );
        })}</tbody>
      </table></div>
    </>
  );
}
