import { useState, useEffect, useMemo } from 'react';
import { formatReign } from '../utils/format';
import { normalize } from '../utils/fuzzySearch';
import { useJSON, useAllSeasons } from '../hooks/useData';
import { PlayerCrest } from '../components/PlayerArt';
import { reignBg, offBg, defBg, relTsBg, heatStyle, goldBg, clutchBg as clutchPMBg } from '../utils/heatmap';
import { ERAS, eraYears } from '../utils/eras';
import HeatLegend from '../components/HeatLegend';
import EraBadge from '../components/EraBadge';
import Succession from '../components/Succession';
import Loading, { LoadError } from '../components/Loading';
import './Rankings.css';

const ERA_OPTIONS = ['All', 'Pioneer', 'Legacy', 'Classic', 'Modern'];

function fmtPct(v) { if (v == null) return '—'; if (v <= 1) return (v * 100).toFixed(1); return Number(v).toFixed(1); }
function fmtStat(v) { if (v == null) return '—'; return Number(v).toFixed(1); }
const signed = (v, d = 1) => (v == null ? '—' : (v >= 0 ? '+' : '') + v.toFixed(d));

function HeatTd({ v, bgFn, children, cls = '' }) {
  return <td className={`heat ${cls}`} style={heatStyle(bgFn(v))}>{children}</td>;
}

// Initial leaderboard state from the URL, so filtered views are shareable
// (?v=rankings&type=PO&win=3yr&era=Modern&data=clutch&cwin=career).
function urlState() {
  const q = new URLSearchParams(location.search);
  return {
    type: q.get('type') === 'PO' ? 'PO' : 'RS',
    win: ['1yr', '3yr', '5yr', 'career'].includes(q.get('win')) ? q.get('win') : '1yr',
    era: ERA_OPTIONS.includes(q.get('era')) ? q.get('era') : 'All',
    data: q.get('data') === 'clutch' ? 'clutch' : 'standard',
    model: q.get('model') === '3' ? 'v3' : 'v1',
    cwin: q.get('cwin') === 'career' ? 'career' : 'season',
  };
}

export default function Rankings({ onPlayerClick }) {
  const init = urlState();
  const [seasonType, setSeasonType] = useState(init.type);
  const [window, setWindow] = useState(init.win);
  const [era, setEra] = useState(init.era);
  const [search, setSearch] = useState('');
  const [sortCol, setSortCol] = useState('reign');
  const [sortDir, setSortDir] = useState('desc');
  const [count, setCount] = useState(100);
  const [dataView, setDataView] = useState(init.data); // standard | clutch
  const [qualified, setQualified] = useState(true); // 1yr view: hide < 15 MPG seasons
  // Playoff single seasons: hide runs under 8 games, so a four-game series
  // cannot top the board. Rows with no games count on file are kept.
  const [minGames, setMinGames] = useState(true);
  const [clutchWindow, setClutchWindow] = useState(init.cwin); // season | career
  const [clutchSort, setClutchSort] = useState('totals'); // totals | averages
  // Which formula scores the table: the live one, or the REIGN 3 preview
  // (single seasons only; see docs/REIGN_3_REPORT.md).
  const [model, setModel] = useState(init.model);
  const v3 = model === 'v3' && dataView === 'standard';

  // Keep the URL shareable as filters change (this component shadows the
  // global `window`, hence bare location/history).
  useEffect(() => {
    const p = new URLSearchParams();
    if (seasonType !== 'RS') p.set('type', seasonType);
    if (window !== '1yr' && dataView === 'standard') p.set('win', window);
    if (era !== 'All') p.set('era', era);
    if (dataView !== 'standard') p.set('data', dataView);
    if (model === 'v3' && dataView === 'standard') p.set('model', '3');
    if (dataView === 'clutch' && clutchWindow !== 'season') p.set('cwin', clutchWindow);
    const qs = p.toString();
    history.replaceState(null, '', qs ? `?v=rankings&${qs}` : location.pathname);
  }, [seasonType, window, era, dataView, clutchWindow, model]);

  // Load data based on toggles
  const careerClutchPath = '/data/career_clutch.json';
  const stretchPath = window === '3yr'
    ? `/data/stretches_${seasonType.toLowerCase()}3.json`
    : window === '5yr'
    ? `/data/stretches_${seasonType.toLowerCase()}5.json`
    : window === 'career'
    ? `/data/career_avg_${seasonType.toLowerCase()}.json`
    : null;

  // Standard leaderboard uses the slim /data/rankings.json index; the full era
  // files (with clutch_*/advanced fields) are fetched only for the Clutch
  // single-season view — keeping the landing download ~69% smaller.
  const needFullSeasons = dataView === 'clutch' && clutchWindow === 'season';
  const needCareerClutch = dataView === 'clutch' && clutchWindow === 'career';
  const { data: rankingsIndex, loading: loadIndex, error: errIndex, retry: retryIndex } = useJSON('/data/rankings.json');
  // Preview scores load only when the toggle asks for them (~1 MB).
  const { data: preview, loading: loadPreview, error: errPreview, retry: retryPreview } = useJSON(v3 ? '/data/reign3_preview.json' : null);
  const previewMap = useMemo(() => {
    if (!preview) return null;
    const m = new Map();
    for (const [name, year, type, off, def] of preview.rows) m.set(`${name}|${year}|${type}`, [off, def]);
    return m;
  }, [preview]);
  const { data: fullSeasons, loading: loadFull, error: errFull, retry: retryFull } = useAllSeasons(needFullSeasons);
  const { data: stretches, loading: loadStretches, error: errStretch, retry: retryStretch } = useJSON(stretchPath);
  // Fetched lazily: career_clutch.json is ~600KB and only the Clutch/Career
  // view reads it — don't pull it onto the landing leaderboard.
  const { data: careerClutch, loading: loadCareerClutch, error: errClutch, retry: retryClutch } = useJSON(needCareerClutch ? careerClutchPath : null);

  const rows = useMemo(() => {
    // Clutch view
    if (dataView === 'clutch') {
      // Career clutch view
      if (clutchWindow === 'career') {
        if (!careerClutch) return [];
        let list = [...careerClutch];
        if (era !== 'All') list = list.filter(r => r.eras && r.eras.includes(era));
        if (search.trim()) { const q = normalize(search); list = list.filter(r => normalize(r.name).includes(q)); }
        const isRS = seasonType === 'RS';
        return list.map(r => ({
          name: r.name, team: (r.teams||[]).slice(0,3).join(' · '), era: r.eras?.[0],
          eras: r.eras, yr_label: `${r.ys}-${String(r.ye+1).slice(-2)}`,
          // Totals
          clutch_tot_pts: isRS ? r.rs_tot_pts : r.po_tot_pts,
          clutch_tot_pm: isRS ? r.rs_tot_pm : r.po_tot_pm,
          clutch_tot_ast: isRS ? r.rs_tot_ast : r.po_tot_ast,
          clutch_gp: isRS ? r.rs_gp : r.po_gp,
          // Averages
          clutch_pts: isRS ? r.rs_avg_pts : r.po_avg_pts,
          clutch_pm: isRS ? r.rs_avg_pm : r.po_avg_pm,
          clutch_wpct: isRS ? r.rs_avg_wpct : r.po_avg_wpct,
          // Seasons
          seasons: isRS ? r.rs_seasons : r.po_seasons,
        })).filter(r => r.clutch_gp > 0);
      }
      
      // Single season clutch view
      if (!fullSeasons) return [];
      const isRS = seasonType === 'RS';
      let list = fullSeasons.filter(r => r.type === seasonType);
      list = list.filter(r => isRS ? r.clutch_pm != null : r.po_clutch_pm != null);
      if (era !== 'All') list = list.filter(r => r.era === era);
      if (search.trim()) { const q = normalize(search); list = list.filter(r => normalize(r.name).includes(q)); }
      return list.map(r => {
        const pre = isRS ? 'clutch_' : 'po_clutch_';
        return {
          name: r.name, team: r.team, year: r.year, era: r.era,
          yr_label: `${r.year}-${String(r.year + 1).slice(-2)}`,
          clutch_pm: r[pre+'pm'], clutch_pts: r[pre+'pts'], clutch_wpct: r[pre+'wpct'],
          clutch_ts: r[pre+'ts'], clutch_lg_ts: r[pre+'lg_ts'], clutch_ts_vs_lg: r[pre+'ts_vs_lg'],
          clutch_gp: r[pre+'gp'],
          clutch_fgp: r[pre+'fgp'], clutch_fg3p: r[pre+'fg3p'], clutch_ftp: r[pre+'ftp'],
          clutch_ast: r[pre+'ast'], clutch_reb: r[pre+'reb'], clutch_stl: r[pre+'stl'], clutch_blk: r[pre+'blk'],
          clutch_tot_pts: r[pre+'tot_pts'] || ((r[pre+'pts']||0) * (r[pre+'gp']||0)),
          clutch_tot_pm: r[pre+'tot_pm'] || ((r[pre+'pm']||0) * (r[pre+'gp']||0)),
        };
      });
    }

    if (window === '1yr') {
      if (!rankingsIndex) return [];
      let list = rankingsIndex.filter(r => r.type === seasonType);
      // The same 15-minute qualifier the rest of the app uses (percentiles,
      // era stats, viz). Toggle off to see every fringe season.
      if (qualified) list = list.filter(r => (r.min || 0) >= 15);
      if (minGames && seasonType === 'PO') list = list.filter(r => r.gp == null || r.gp >= 8);
      if (era !== 'All') list = list.filter(r => r.era === era);
      if (search.trim()) {
        const q = normalize(search);
        list = list.filter(r => normalize(r.name).includes(q));
      }
      if (v3 && !previewMap) return [];
      // Map to uniform row shape
      return list.map(r => {
        const p3 = v3 ? previewMap.get(`${r.name}|${r.year}|${r.type}`) : null;
        const score = p3
          ? { reign: +(p3[0] + p3[1]).toFixed(2), off: p3[0], def: p3[1], cur: r.reign, delta: +(p3[0] + p3[1] - r.reign).toFixed(2) }
          : { reign: r.reign, off: r.reign_off, def: r.reign_def };
        return {
        name: r.name, team: r.team, year: r.year, era: r.era,
        yr_label: `${r.year}-${String(r.year + 1).slice(-2)}`,
        ...score,
        pts: r.pts, reb: r.reb, ast: r.ast, stl: r.stl, blk: r.blk,
        fgp: r.fgp, fg3p: r.fg3p, tsp: r.tsp,
      }; });
    } else if (window === 'career') {
      // Career averages — one row per player
      if (!stretches) return [];
      let list = [...stretches];
      if (era !== 'All') list = list.filter(r => r.eras && r.eras.includes(era));
      if (search.trim()) {
        const q = normalize(search);
        list = list.filter(r => normalize(r.name).includes(q));
      }
      return list.map(r => ({
        name: r.name, teams: r.teams, eras: r.eras,
        yr_label: r.ys != null ? `${r.ys}-${String(r.ye + 1).slice(-2)}` : r.yr_label,
        era: r.eras?.[0] || 'Unknown',
        n: r.n,
        reign: r.avg_reign, off: r.avg_reign_off, def: r.avg_reign_def,
        pts: r.avg_pts, reb: r.avg_reb, ast: r.avg_ast, stl: r.avg_stl, blk: r.avg_blk,
        fgp: r.avg_fgp, fg3p: r.avg_fg3p, tsp: r.avg_tsp,
      }));
    } else {
      // 3yr or 5yr stretches
      if (!stretches) return [];
      let list = [...stretches];
      if (era !== 'All') list = list.filter(r => r.eras && r.eras.includes(era));
      if (search.trim()) {
        const q = normalize(search);
        list = list.filter(r => normalize(r.name).includes(q));
      }
      return list.map(r => ({
        name: r.name, teams: r.teams, eras: r.eras,
        yr_label: r.yr_label, era: r.eras?.[0] || 'Unknown',
        reign: r.avg_reign, off: r.avg_reign_off, def: r.avg_reign_def,
        pts: r.avg_pts, reb: r.avg_reb, ast: r.avg_ast, stl: r.avg_stl, blk: r.avg_blk,
        fgp: r.avg_fgp, fg3p: r.avg_fg3p, tsp: r.avg_tsp,
      }));
    }
  }, [rankingsIndex, fullSeasons, stretches, careerClutch, seasonType, window, era, search, dataView, clutchWindow, qualified, minGames, v3, previewMap]);

  const handleSort = (col) => {
    if (sortCol === col) { setSortDir(d => d === 'desc' ? 'asc' : 'desc'); }
    else { setSortCol(col); setSortDir('desc'); }
  };

  const effectiveSortCol = dataView === 'clutch' && sortCol === 'reign' ? (clutchSort === 'totals' ? 'clutch_tot_pts' : 'clutch_pm') : sortCol;
  const sorted = useMemo(() => {
    const list = [...rows];
    list.sort((a, b) => {
      const av = a[effectiveSortCol] ?? -999, bv = b[effectiveSortCol] ?? -999;
      return sortDir === 'desc' ? bv - av : av - bv;
    });
    return list;
  }, [rows, effectiveSortCol, sortDir]);

  const loading = (dataView === 'standard' && window === '1yr' && loadIndex)
    || (v3 && loadPreview)
    || (needFullSeasons && loadFull)
    || (stretchPath && loadStretches)
    || (needCareerClutch && loadCareerClutch);

  const loadError = errIndex || (v3 && errPreview) || (needFullSeasons && errFull) || (stretchPath && errStretch) || (needCareerClutch && errClutch);
  if (loadError) {
    return <LoadError message="Couldn't load the leaderboard."
      onRetry={() => { retryIndex(); retryPreview(); retryFull(); retryStretch(); retryClutch(); }} />;
  }
  if (!rankingsIndex) return <Loading message="Loading the leaderboard" />;

  const shown = sorted.slice(0, count);
  const clutch = dataView === 'clutch';
  const unit = clutch
    ? (clutchWindow === 'career' ? 'careers' : 'seasons')
    : window === '1yr' ? 'seasons' : window === 'career' ? 'careers' : `${window[0]}-year stretches`;
  const spanHead = (clutch ? clutchWindow === 'career' : window === 'career') ? 'Career' : (!clutch && window !== '1yr') ? 'Stretch' : 'Season';

  // Sortable column header: a real button inside the th, with aria-sort.
  const th = (col, label, cls = '') => {
    const active = effectiveSortCol === col;
    return (
      <th className={`r sortable ${cls}`} aria-sort={active ? (sortDir === 'desc' ? 'descending' : 'ascending') : undefined}>
        <button className="sort" onClick={() => handleSort(col)}>
          {label}<span className="sort-arrow" aria-hidden="true">{sortDir === 'desc' ? '▼' : '▲'}</span>
        </button>
      </th>
    );
  };

  const rowHead = (r, rank) => {
    const team = r.team || (r.teams || []).slice(0, 3).join(', ');
    return (
      <>
        <td className={`rk-rank r${rank === 1 ? ' first' : ''}`}><span>{rank}</span></td>
        <td className="rk-name">
          <button className="rk-name-btn" onClick={() => onPlayerClick?.(r.name)} title={`Open ${r.name}'s profile`}>
            <PlayerCrest name={r.name} team={r.team || (r.teams || [])[0]} size={28} compact />
            <span className="rk-name-txt">
              <strong>{r.name}</strong>
              <span className="rk-sub"><span className="rk-sub-yr">{r.yr_label}</span>{team}</span>
            </span>
          </button>
        </td>
        <td className="rk-wide num">{r.yr_label}</td>
        <td className="rk-wide">{(r.eras || [r.era]).map(e => <EraBadge key={e} era={e} />)}</td>
      </>
    );
  };

  return (
    <div className="page rk">
      <Succession rows={rankingsIndex} onPlayerClick={onPlayerClick} />

      <div className="wrap">
        <div className="section-head rk-head">
          <h2 className="h2">Leaderboard</h2>
          <p className="note">{sorted.length.toLocaleString()} {unit}, {seasonType === 'RS' ? 'regular season' : 'playoffs'}{era !== 'All' ? `, ${era} era` : ''}</p>
        </div>

        <div className="rk-tools">
          <div className="seg" role="group" aria-label="Measure">
            <button aria-pressed={!clutch}
              onClick={() => { setDataView('standard'); setSortCol('reign'); setSortDir('desc'); setCount(100); }}>REIGN</button>
            <button aria-pressed={clutch}
              onClick={() => { setDataView('clutch'); setWindow('1yr'); setSortCol('clutch_tot_pts'); setSortDir('desc'); setCount(100); }}>Clutch</button>
          </div>
          <div className="seg" role="group" aria-label="Season type">
            <button aria-pressed={seasonType === 'RS'} onClick={() => { setSeasonType('RS'); setCount(100); }}>Regular season</button>
            <button aria-pressed={seasonType === 'PO'} onClick={() => { setSeasonType('PO'); setCount(100); }}>Playoffs</button>
          </div>
          {!clutch && (
            <div className="seg" role="group" aria-label="Formula">
              <button aria-pressed={!v3} onClick={() => { setModel('v1'); setSortCol('reign'); setSortDir('desc'); setCount(100); }}>Current</button>
              <button aria-pressed={v3} onClick={() => { setModel('v3'); setWindow('1yr'); setSortCol('reign'); setSortDir('desc'); setCount(100); }}>REIGN 3 preview</button>
            </div>
          )}
          {!clutch && !v3 && (
            <div className="seg" role="group" aria-label="Span">
              {[['1yr', 'Season'], ['3yr', '3 years'], ['5yr', '5 years'], ['career', 'Career']].map(([k, l]) => (
                <button key={k} aria-pressed={window === k}
                  onClick={() => { setWindow(k); setCount(100); setSortCol('reign'); setSortDir('desc'); }}>{l}</button>
              ))}
            </div>
          )}
          {clutch && (
            <div className="seg" role="group" aria-label="Span">
              <button aria-pressed={clutchWindow === 'season'} onClick={() => { setClutchWindow('season'); setCount(100); }}>Season</button>
              <button aria-pressed={clutchWindow === 'career'} onClick={() => { setClutchWindow('career'); setCount(100); }}>Career</button>
            </div>
          )}
          {clutch && (
            <div className="seg" role="group" aria-label="Rank by">
              <button aria-pressed={clutchSort === 'totals'}
                onClick={() => { setClutchSort('totals'); setSortCol('clutch_tot_pts'); setSortDir('desc'); }}>Totals</button>
              <button aria-pressed={clutchSort === 'averages'}
                onClick={() => { setClutchSort('averages'); setSortCol('clutch_pm'); setSortDir('desc'); }}>Per game</button>
            </div>
          )}
          <select className="field" aria-label="Era" value={era} onChange={e => { setEra(e.target.value); setCount(100); }}>
            <option value="All">All eras</option>
            {ERAS.map(e => <option key={e.key} value={e.name}>{e.name}, {eraYears(e)}</option>)}
          </select>
          {!clutch && window === '1yr' && (
            <label className="check" title="Hide seasons under 15 minutes a game">
              <input type="checkbox" checked={qualified} onChange={() => { setQualified(q => !q); setCount(100); }} />
              15+ minutes a game
            </label>
          )}
          {!clutch && window === '1yr' && seasonType === 'PO' && (
            <label className="check" title="Hide playoff runs shorter than 8 games">
              <input type="checkbox" checked={minGames} onChange={() => { setMinGames(g => !g); setCount(100); }} />
              8+ games
            </label>
          )}
          <input className="field rk-search" type="search" placeholder="Find a player" aria-label="Find a player"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        {clutch
          ? <p className="note rk-legend">Clutch is the last five minutes of games within five points.</p>
          : <div className="rk-legend">
              {v3 && (
                <p className="note rk-preview">
                  Preview of the rebuilt formula: raw stats only, weights fitted to on-off impact, single seasons so far.
                  “Current” is the live score for the same season and “Change” is the difference.
                </p>
              )}
              <HeatLegend />
            </div>}

        {loading ? <Loading message="Loading" /> : shown.length === 0 ? (
          <div className="rk-empty">
            <p className="h3">No players match “{search}”.</p>
            <p className="note">Check the spelling, or widen the era and season filters.</p>
            <button className="btn ghost" onClick={() => { setSearch(''); setEra('All'); }}>Clear search and era</button>
          </div>
        ) : (
        <div className={`tbl-scroll rk-scroll${v3 ? ' rk-v3' : ''}`}>
          {clutch ? (
            <table className="tbl rk-tbl">
              <thead>
                <tr>
                  <th className="r">#</th>
                  <th className="rk-name">Player</th>
                  <th className="rk-wide">{spanHead}</th>
                  <th className="rk-wide">Era</th>
                  {th('clutch_tot_pts', 'Points')}
                  {th('clutch_tot_pm', 'Plus-minus')}
                  {th('clutch_pts', 'Pts / game')}
                  {th('clutch_pm', '+/− / game')}
                  {th('clutch_wpct', 'Win %')}
                  {clutchWindow === 'season' && th('clutch_ts_vs_lg', 'TS% vs league')}
                  {clutchWindow === 'season' && th('clutch_ts', 'TS%')}
                  {clutchWindow === 'season' && <th className="r">League TS%</th>}
                  {th('clutch_gp', 'Games')}
                  {clutchWindow === 'career' && <th className="r">Seasons</th>}
                </tr>
              </thead>
              <tbody>
                {shown.map((r, i) => (
                  <tr key={`${r.name}-${r.yr_label}-${i}`}>
                    {rowHead(r, i + 1)}
                    <td className="heat rk-main" style={heatStyle(goldBg(r.clutch_tot_pts, [20, 50, 100, 200]))}>{r.clutch_tot_pts != null ? r.clutch_tot_pts.toFixed(0) : '—'}</td>
                    <td className="heat" style={heatStyle(goldBg(r.clutch_tot_pm, [0, 15, 40, 80]))}>{signed(r.clutch_tot_pm, 0)}</td>
                    <td className="r">{fmtStat(r.clutch_pts)}</td>
                    <HeatTd v={r.clutch_pm} bgFn={clutchPMBg}>{signed(r.clutch_pm)}</HeatTd>
                    <td className="r">{r.clutch_wpct != null ? (r.clutch_wpct * 100).toFixed(0) + '%' : '—'}</td>
                    {clutchWindow === 'season' && <HeatTd v={r.clutch_ts_vs_lg} bgFn={relTsBg}>{signed(r.clutch_ts_vs_lg, 0)}</HeatTd>}
                    {clutchWindow === 'season' && <td className="r">{r.clutch_ts != null ? (r.clutch_ts * 100).toFixed(0) + '%' : '—'}</td>}
                    {clutchWindow === 'season' && <td className="r rk-quiet">{r.clutch_lg_ts != null ? r.clutch_lg_ts.toFixed(0) + '%' : '—'}</td>}
                    <td className="r">{r.clutch_gp ?? '—'}</td>
                    {clutchWindow === 'career' && <td className="r">{r.seasons ?? '—'}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="tbl rk-tbl">
              <thead>
                <tr>
                  <th className="r">#</th>
                  <th className="rk-name">Player</th>
                  <th className="rk-wide">{spanHead}</th>
                  <th className="rk-wide">Era</th>
                  {th('reign', v3 ? 'REIGN 3' : 'REIGN')}
                  {th('off', 'Off')}
                  {th('def', 'Def')}
                  {v3 && th('cur', 'Current', 'rk-gap')}
                  {v3 && th('delta', 'Change')}
                  {th('pts', 'Pts', 'rk-gap')}
                  {th('reb', 'Reb')}
                  {th('ast', 'Ast')}
                  {th('stl', 'Stl')}
                  {th('blk', 'Blk')}
                  {!v3 && th('fgp', 'FG%', 'rk-gap')}
                  {!v3 && th('fg3p', '3P%')}
                  {th('tsp', 'TS%', v3 ? 'rk-gap' : '')}
                </tr>
              </thead>
              <tbody>
                {shown.map((r, i) => {
                  // STL/BLK weren't recorded until 1973-74; those single-season
                  // rows carry literal 0s, which read as "0.0 steals". Show a
                  // dash instead so untracked isn't confused with none.
                  const preTracking = r.year != null && r.year < 1973;
                  const noReb = r.year != null && r.year < 1950;
                  const no3 = r.year != null && r.year < 1979;
                  const na = why => <span className="dash" title={why}>—</span>;
                  return (
                    <tr key={`${r.name}-${r.yr_label}-${i}`}>
                      {rowHead(r, i + 1)}
                      <HeatTd v={r.reign} bgFn={reignBg} cls="rk-main">{formatReign(r.reign)}</HeatTd>
                      <HeatTd v={r.off} bgFn={offBg}>{formatReign(r.off)}</HeatTd>
                      <HeatTd v={r.def} bgFn={defBg}>{formatReign(r.def)}</HeatTd>
                      {v3 && <td className="r rk-gap rk-quiet">{formatReign(r.cur)}</td>}
                      {v3 && <td className={`r rk-delta${r.delta >= 2 ? ' up' : r.delta <= -2 ? ' down' : ''}`}>{formatReign(r.delta)}</td>}
                      <td className="r rk-gap">{fmtStat(r.pts)}</td>
                      <td className="r">{noReb ? na('Rebounds were not recorded until 1950-51') : fmtStat(r.reb)}</td>
                      <td className="r">{fmtStat(r.ast)}</td>
                      <td className="r">{preTracking ? na('Steals were not recorded until 1973-74') : fmtStat(r.stl)}</td>
                      <td className="r">{preTracking ? na('Blocks were not recorded until 1973-74') : fmtStat(r.blk)}</td>
                      {!v3 && <td className="r rk-gap rk-quiet">{fmtPct(r.fgp)}</td>}
                      {!v3 && <td className="r rk-quiet">{no3 ? na('There was no 3-point line until 1979-80') : fmtPct(r.fg3p)}</td>}
                      <td className={`r rk-quiet${v3 ? ' rk-gap' : ''}`}>{fmtPct(r.tsp)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        )}

        {!loading && count < sorted.length && (
          <div className="rk-more">
            <button className="btn ghost" onClick={() => setCount(c => c + 100)}>
              Show 100 more
            </button>
            <span className="note">{(sorted.length - count).toLocaleString()} not shown</span>
          </div>
        )}
      </div>
    </div>
  );
}
