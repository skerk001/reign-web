import React, { useState, useEffect, useMemo, useRef } from 'react';
import { formatReign, seasonLabel } from '../utils/format';
import { fuzzySearch } from '../utils/fuzzySearch';
import { useJSON, useAllSeasons } from '../hooks/useData';
import { PlayerCrest } from '../components/PlayerArt';
import { PercentileBars } from '../components/PlayerCharts';
import { reignBg, offBg, defBg, heatStyle } from '../utils/heatmap';
import { C } from '../utils/eras';
import Loading, { LoadError } from '../components/Loading';
import './Compare.css';

/* ═══ HELPERS ═══ */
function fS(v) { return v == null ? '—' : Number(v).toFixed(1); }
function fP(v) { if (v == null) return '—'; return v <= 1 ? (v * 100).toFixed(1) : Number(v).toFixed(1); }

// Identity colours for the players being compared. Chosen to stay clear of
// offense red and defense blue: ink, deep gold, mid grey (dashed in line charts).
const PLAYER_COLORS = ['#000000', '#b98600', '#6e6e6e'];
const lastName = n => n.split(' ').pop();

const POPULAR_COMPARISONS = [
  ['Michael Jordan', 'LeBron James'],
  ['Stephen Curry', 'Magic Johnson'],
  ['Nikola Jokić', 'Hakeem Olajuwon'],
  ['Kevin Durant', 'Larry Bird'],
  ['Kobe Bryant', 'Dwyane Wade'],
  ['Shai Gilgeous-Alexander', 'Michael Jordan'],
  ['Giannis Antetokounmpo', 'Tim Duncan'],
  ['Wilt Chamberlain', 'Shaquille O\'Neal'],
  ['Luka Dončić', 'LeBron James'],
];

/* ═══ PLAYER SEARCH SLOT ═══ */
function PlayerSlot({ index, selectedName, allNames, allPlayerPeaks, onSelect, onClear }) {
  const [search, setSearch] = useState('');
  const [focused, setFocused] = useState(false);
  const inputRef = useRef(null);

  const results = useMemo(() => {
    if (!search.trim() || !allNames.length) return [];
    return fuzzySearch(search, allNames, 12);
  }, [search, allNames]);

  const id = `cmp-slot-${index}`;
  return (
    <div className="cmp-slot">
      <label className="cmp-slot-label" htmlFor={id}>
        Player {index + 1}
      </label>
      <div className="cmp-slot-box">
        <input
          id={id}
          ref={inputRef}
          className={`field cmp-search${selectedName ? ' has-player' : ''}`}
          type="text"
          autoComplete="off"
          placeholder={selectedName || 'Search for a player'}
          value={search}
          onChange={e => setSearch(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 200)}
        />
        {selectedName && (
          <button className="cmp-clear" aria-label={`Remove ${selectedName}`} onClick={() => { onClear(); setSearch(''); }}>×</button>
        )}
        {focused && results.length > 0 && (
          <div className="cmp-results">
            {results.map(name => {
              const peak = allPlayerPeaks?.[name];
              return (
                <button key={name} className="cmp-result" onClick={() => { onSelect(name); setSearch(''); }}>
                  <span>{name}</span>
                  <span className="cmp-result-meta num">{peak != null ? `Peak ${formatReign(peak)}` : ''}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/* ═══ STAT CELL: the better value prints bold with a small marker; only the
   REIGN rows carry heat. ═══ */
function StatCell({ v, best, stat }) {
  const isWinner = v != null && v === best;
  const mark = isWinner ? <i className="cmp-mark" aria-hidden="true" /> : null;
  if (stat.heatFn && v != null) {
    return (
      <td className={`heat cmp-v${isWinner ? ' win' : ''}`} style={heatStyle(stat.heatFn(v))}>
        {stat.fmt(v)}{mark}
      </td>
    );
  }
  return (
    <td className={`cmp-v num${isWinner ? ' win' : v != null ? ' lose' : ''}`}>
      {stat.fmt(v)}{mark}{isWinner && <span className="cmp-sr"> (better)</span>}
    </td>
  );
}

/* ═══ STAT TABLE (Hero Section) ═══ */
function StatTable({ players, seasons, allPlayerRanks, stretches3, stretches5, seasonType, awards, useOppAdj }) {
  const playerData = useMemo(() => {
    return players.map(name => {
      const playerSeasons = seasons?.filter(r => r.name === name && r.type === seasonType) || [];
      const allRS = seasons?.filter(r => r.name === name && r.type === 'RS').sort((a, b) => a.year - b.year) || [];
      
      // Use adjusted REIGN for playoffs when enabled
      const getReign = (s) => (useOppAdj && seasonType === 'PO' && s.reign_adj != null) ? s.reign_adj : s.reign;

      const peak = playerSeasons.length ? playerSeasons.reduce((a, b) => getReign(a) > getReign(b) ? a : b) : null;
      const avgReign = playerSeasons.length ? playerSeasons.reduce((s, r) => s + getReign(r), 0) / playerSeasons.length : null;
      const avgPts = playerSeasons.length ? playerSeasons.reduce((s, r) => s + (r.pts || 0), 0) / playerSeasons.length : null;
      const avgReb = playerSeasons.length ? playerSeasons.reduce((s, r) => s + (r.reb || 0), 0) / playerSeasons.length : null;
      const avgAst = playerSeasons.length ? playerSeasons.reduce((s, r) => s + (r.ast || 0), 0) / playerSeasons.length : null;
      const avgStl = playerSeasons.length ? playerSeasons.reduce((s, r) => s + (r.stl || 0), 0) / playerSeasons.length : null;
      const avgBlk = playerSeasons.length ? playerSeasons.reduce((s, r) => s + (r.blk || 0), 0) / playerSeasons.length : null;
      const avgTs = playerSeasons.length ? playerSeasons.reduce((s, r) => s + (r.tsp || 0), 0) / playerSeasons.length : null;
      const avgFgp = playerSeasons.length ? playerSeasons.reduce((s, r) => s + (r.fgp || 0), 0) / playerSeasons.length : null;
      const avgFg3p = playerSeasons.filter(r => r.fg3p > 0).length
        ? playerSeasons.filter(r => r.fg3p > 0).reduce((s, r) => s + r.fg3p, 0) / playerSeasons.filter(r => r.fg3p > 0).length
        : null;

      const rawTeams = [...new Set(allRS.map(r => r.team))];
      const realTeams = rawTeams.filter(t => t && !/^\dTM$|^TOT$/.test(t));
      const teams = (realTeams.length ? realTeams : rawTeams).slice(0, 3).join(', ');
      const years = allRS.length ? `${allRS[0].year}–${String(allRS[allRS.length - 1].year + 1).slice(-2)}` : '';
      const playerAwards = awards?.find(a => a.name === name) || null;

      return {
        name, peak, seasons: playerSeasons,
        n: playerSeasons.length,
        avgReign, avgPts, avgReb, avgAst, avgStl, avgBlk, avgTs, avgFgp, avgFg3p,
        peakOff: peak?.reign_off, peakDef: peak?.reign_def,
        teams, years,
        rank: allPlayerRanks?.[name] ?? null,
        awards: playerAwards,
      };
    });
  }, [players, seasons, allPlayerRanks, seasonType, awards, useOppAdj]);

  const n = playerData.length;

  const statGroups = [
    {
      label: 'REIGN',
      stats: [
        { label: 'Peak REIGN', key: 'peakReign', get: d => d.peak ? (useOppAdj && seasonType === 'PO' && d.peak.reign_adj != null ? d.peak.reign_adj : d.peak.reign) : null, fmt: formatReign, higher: true, heatFn: reignBg },
        { label: 'Peak offense', key: 'peakOff', get: d => d.peak ? (useOppAdj && seasonType === 'PO' && d.peak.reign_off_adj != null ? d.peak.reign_off_adj : d.peak.reign_off) : null, fmt: formatReign, higher: true, heatFn: offBg },
        { label: 'Peak defense', key: 'peakDef', get: d => d.peak ? (useOppAdj && seasonType === 'PO' && d.peak.reign_def_adj != null ? d.peak.reign_def_adj : d.peak.reign_def) : null, fmt: formatReign, higher: true, heatFn: defBg },
        { label: 'Career average', key: 'avgReign', get: d => d.avgReign, fmt: formatReign, higher: true, heatFn: reignBg },
        { label: 'Best 3-year average', key: 'r3', get: d => {
          const s = stretches3?.find(r => r.name === d.name);
          return s?.avg_reign ?? null;
        }, fmt: formatReign, higher: true, heatFn: reignBg },
        { label: 'Best 5-year average', key: 'r5', get: d => {
          const s = stretches5?.find(r => r.name === d.name);
          return s?.avg_reign ?? null;
        }, fmt: formatReign, higher: true, heatFn: reignBg },
        { label: 'Career total', key: 'rc', get: d => {
          if (!d.seasons.length) return null;
          return d.seasons.reduce((s, r) => {
            const v = (useOppAdj && seasonType === 'PO' && r.reign_adj != null) ? r.reign_adj : r.reign;
            return s + v;
          }, 0);
        }, fmt: v => v == null ? '—' : v.toFixed(0), higher: true },
      ],
    },
    {
      label: 'Per game',
      stats: [
        { label: 'Points', key: 'avgPts', get: d => d.avgPts, fmt: fS, higher: true },
        { label: 'Rebounds', key: 'avgReb', get: d => d.avgReb, fmt: fS, higher: true },
        { label: 'Assists', key: 'avgAst', get: d => d.avgAst, fmt: fS, higher: true },
        { label: 'Steals', key: 'avgStl', get: d => d.avgStl, fmt: fS, higher: true },
        { label: 'Blocks', key: 'avgBlk', get: d => d.avgBlk, fmt: fS, higher: true },
      ],
    },
    {
      label: 'Shooting',
      stats: [
        { label: 'True shooting %', key: 'avgTs', get: d => d.avgTs, fmt: fP, higher: true },
        { label: 'Field goal %', key: 'avgFgp', get: d => d.avgFgp, fmt: fP, higher: true },
        { label: '3-point %', key: 'avgFg3p', get: d => d.avgFg3p, fmt: fP, higher: true },
      ],
    },
    {
      label: 'Longevity',
      stats: [
        { label: 'Seasons', key: 'n', get: d => d.n, fmt: v => v ?? '—', higher: true },
      ],
    },
    {
      label: 'Career totals',
      stats: [
        { label: 'Points', key: 'carPts', get: d => d.seasons.length ? Math.round(d.seasons.reduce((s, r) => s + (r.pts || 0) * (r.gp || 0), 0)) : null, fmt: v => v == null ? '—' : Number(v).toLocaleString(), higher: true },
        { label: 'Rebounds', key: 'carReb', get: d => d.seasons.length ? Math.round(d.seasons.reduce((s, r) => s + (r.reb || 0) * (r.gp || 0), 0)) : null, fmt: v => v == null ? '—' : Number(v).toLocaleString(), higher: true },
        { label: 'Assists', key: 'carAst', get: d => d.seasons.length ? Math.round(d.seasons.reduce((s, r) => s + (r.ast || 0) * (r.gp || 0), 0)) : null, fmt: v => v == null ? '—' : Number(v).toLocaleString(), higher: true },
        { label: 'Steals', key: 'carStl', get: d => d.seasons.length ? Math.round(d.seasons.reduce((s, r) => s + (r.stl || 0) * (r.gp || 0), 0)) : null, fmt: v => v == null ? '—' : Number(v).toLocaleString(), higher: true },
        { label: 'Blocks', key: 'carBlk', get: d => d.seasons.length ? Math.round(d.seasons.reduce((s, r) => s + (r.blk || 0) * (r.gp || 0), 0)) : null, fmt: v => v == null ? '—' : Number(v).toLocaleString(), higher: true },
        { label: 'Games', key: 'carGP', get: d => d.seasons.length ? Math.round(d.seasons.reduce((s, r) => s + (r.gp || 0), 0)) : null, fmt: v => v == null ? '—' : Number(v).toLocaleString(), higher: true },
      ],
    },
    {
      label: 'Awards',
      stats: [
        { label: 'MVP', key: 'mvp', get: d => d.awards?.mvp || 0, fmt: v => v === 0 ? '—' : `${v}×`, higher: true },
        { label: 'Finals MVP', key: 'fmvp', get: d => d.awards?.fmvp || 0, fmt: v => v === 0 ? '—' : `${v}×`, higher: true },
        { label: 'Defensive Player of the Year', key: 'dpoy', get: d => d.awards?.dpoy || 0, fmt: v => v === 0 ? '—' : `${v}×`, higher: true },
        { label: 'All-NBA', key: 'allnba', get: d => d.awards?.all_nba_total || 0, fmt: v => v === 0 ? '—' : `${v}×`, higher: true },
        { label: 'All-Defense', key: 'alldef', get: d => d.awards?.all_def_total || 0, fmt: v => v === 0 ? '—' : `${v}×`, higher: true },
        { label: 'All-Star', key: 'allstar', get: d => d.awards?.all_star || 0, fmt: v => v === 0 ? '—' : `${v}×`, higher: true },
        { label: 'MVP vote share, career', key: 'mvpshare', get: d => d.awards?.mvp_share_total || 0, fmt: v => v === 0 ? '—' : v.toFixed(2), higher: true },
        { label: 'MVP vote share, best season', key: 'mvppeak', get: d => d.awards?.mvp_share_peak || 0, fmt: v => v === 0 ? '—' : v.toFixed(3), higher: true },
      ],
    },
  ];

  // Win tally: rows where each player has the better number.
  const { tally, rowCount } = useMemo(() => {
    const scores = playerData.map(() => 0);
    let rows = 0;
    statGroups.forEach(group => {
      group.stats.forEach(stat => {
        const vals = playerData.map(d => stat.get(d));
        const validVals = vals.filter(v => v != null);
        if (!validVals.length) return;
        rows++;
        const best = stat.higher ? Math.max(...validVals) : Math.min(...validVals);
        vals.forEach((v, i) => { if (v === best && v != null) scores[i]++; });
      });
    });
    return { tally: scores, rowCount: rows };
  }, [playerData, statGroups]);

  const crestData = useMemo(() => playerData.map(d => {
    const ps = seasons?.filter(r => r.name === d.name && r.type === seasonType) || [];
    if (!ps.length) return null;
    const pk = ps.reduce((a, b) => (b.reign > a.reign ? b : a));
    return { team: pk.team };
  }), [playerData, seasons, seasonType]);

  const spanWord = seasonType === 'PO' ? 'playoff runs' : 'seasons';

  return (
    <div>
      <p className="cmp-tally display">
        {playerData.map((d, i) => (
          <span className="cmp-tally-item" key={d.name} style={{ color: PLAYER_COLORS[i] }}>
            {lastName(d.name)} <span className="cmp-tally-n">{tally[i]}</span>
          </span>
        ))}
      </p>
      <p className="note cmp-tally-note">
        Rows won out of the {rowCount} below. A square marks the better number in each row.
      </p>

      <div className="tbl-scroll">
        <table className={`tbl cmp-tbl cmp-n${n}`}>
          <thead>
            <tr>
              <th scope="col"><span className="cmp-sr">Stat</span></th>
              {playerData.map((d, i) => (
                <th scope="col" className="cmp-ph" key={d.name}>
                  <span className="cmp-ph-top" style={{ borderTopColor: PLAYER_COLORS[i] }}>
                    {crestData[i] && <PlayerCrest name={d.name} team={crestData[i].team} size={34} className="cmp-ph-crest" />}
                    <span className="cmp-ph-name display">{d.name}</span>
                  </span>
                  <span className="cmp-ph-meta">{d.teams}</span>
                  <span className="cmp-ph-meta num">{d.years}, {d.n} {spanWord}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {statGroups.map(group => (
              <React.Fragment key={group.label}>
                <tr className="cmp-group">
                  <th colSpan={n + 1} scope="colgroup" className="h3">{group.label}</th>
                </tr>
                {group.stats.map(stat => {
                  const vals = playerData.map(d => stat.get(d));
                  const validVals = vals.filter(v => v != null);
                  const best = validVals.length ? (stat.higher ? Math.max(...validVals) : Math.min(...validVals)) : null;
                  return (
                    <tr key={stat.key}>
                      <th scope="row" className="cmp-rl">{stat.label}</th>
                      {vals.map((v, i) => <StatCell key={i} v={v} best={best} stat={stat} />)}
                    </tr>
                  );
                })}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ═══ PEAK WINDOW BARS ═══ */
function PeakBars({ players, seasons, stretches3, stretches5, seasonType, useOppAdj }) {
  const getR = (s) => (useOppAdj && seasonType === 'PO' && s.reign_adj != null) ? s.reign_adj : s.reign;
  const maxReign = useMemo(() => {
    let max = 0;
    players.forEach(name => {
      const ps = seasons?.filter(r => r.name === name && r.type === seasonType) || [];
      if (ps.length) {
        const peak = ps.reduce((a, b) => getR(a) > getR(b) ? a : b);
        max = Math.max(max, getR(peak) || 0);
      }
    });
    if (stretches3) {
      players.forEach(name => {
        const s = stretches3.find(r => r.name === name);
        if (s) max = Math.max(max, s.avg_reign || 0);
      });
    }
    if (stretches5) {
      players.forEach(name => {
        const s = stretches5.find(r => r.name === name);
        if (s) max = Math.max(max, s.avg_reign || 0);
      });
    }
    return max * 1.1 || 30;
  }, [players, seasons, stretches3, stretches5, seasonType, useOppAdj]);

  const windows = [
    {
      title: 'One season',
      sub: 'Best single season',
      getData: (name) => {
        const ps = seasons?.filter(r => r.name === name && r.type === seasonType) || [];
        if (!ps.length) return null;
        const peak = ps.reduce((a, b) => getR(a) > getR(b) ? a : b);
        return { val: getR(peak), years: seasonLabel(peak.year) };
      },
    },
    {
      title: 'Three seasons',
      sub: 'Best three-season average',
      getData: (name) => {
        const s = stretches3?.find(r => r.name === name);
        if (!s) return null;
        return { val: s.avg_reign, years: s.yr_label || '—' };
      },
    },
    {
      title: 'Five seasons',
      sub: 'Best five-season average',
      getData: (name) => {
        const s = stretches5?.find(r => r.name === name);
        if (!s) return null;
        return { val: s.avg_reign, years: s.yr_label || '—' };
      },
    },
  ];

  return (
    <div className="cmp-peaks">
      {windows.map(w => {
        const allData = players.map(name => w.getData(name));
        const allVals = allData.map(d => d?.val || 0);
        const bestVal = Math.max(...allVals);
        return (
          <div className="cmp-peak" key={w.title}>
            <div className="cmp-peak-head">
              <h3 className="h3">{w.title}</h3>
              <p className="note">{w.sub}</p>
            </div>
            <div className="cmp-peak-rows">
              {players.map((name, i) => {
                const d = allData[i];
                const val = d?.val || 0;
                const pct = Math.max(0.5, (val / maxReign) * 100);
                const isWinner = val === bestVal && val > 0;
                return (
                  <div className={`cmp-bar-row${isWinner ? ' win' : ''}`} key={name}>
                    <span className="cmp-bar-name">{lastName(name)}</span>
                    <span className="cmp-bar-track">
                      <span className="cmp-bar-fill" style={{ '--p': pct / 100, background: PLAYER_COLORS[i] }} />
                      <span className="cmp-bar-val num">{d ? formatReign(val) : 'No data'}</span>
                    </span>
                    <span className="cmp-bar-years num">{d?.years || ''}</span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ═══ CAREER TRAJECTORY OVERLAY ═══ */
function TrajectoryChart({ players, seasons, seasonType, useOppAdj }) {
  const [hoveredPt, setHoveredPt] = useState(null);
  const getR = (s) => (useOppAdj && seasonType === 'PO' && s.reign_adj != null) ? s.reign_adj : s.reign;

  const playerSeasons = useMemo(() => {
    return players.map(name =>
      (seasons?.filter(r => r.name === name && r.type === seasonType) || []).sort((a, b) => a.year - b.year)
    );
  }, [players, seasons, seasonType]);

  const allYears = useMemo(() => {
    const ys = new Set();
    playerSeasons.forEach(ps => ps.forEach(r => ys.add(r.year)));
    return [...ys].sort();
  }, [playerSeasons]);

  if (allYears.length < 2) return null;

  const W = 1100, H = 440, PAD = { t: 40, r: 28, b: 44, l: 56 };
  const plotW = W - PAD.l - PAD.r, plotH = H - PAD.t - PAD.b;
  const allVals = playerSeasons.flat().map(r => getR(r));
  const maxV = Math.max(...allVals, 5), minV = Math.min(...allVals, -2), range = maxV - minV || 1;
  const x = yr => PAD.l + ((yr - allYears[0]) / (allYears[allYears.length - 1] - allYears[0] || 1)) * plotW;
  const y = v => PAD.t + plotH - ((v - minV) / range) * plotH;

  const step = range > 25 ? 10 : range > 12 ? 5 : 2;
  const gridLines = [];
  for (let v = Math.ceil(minV / step) * step; v <= maxV; v += step) gridLines.push(v);

  // Each line is labelled at its own peak, so the chart reads without the legend.
  const peaks = playerSeasons.map(ps => (ps.length ? ps.reduce((a, b) => (getR(b) > getR(a) ? b : a)) : null));

  return (
    <div className="cmp-traj">
      <ul className="cmp-legend">
        {players.map((name, i) => (
          <li key={name}>
            <svg width="28" height="10" aria-hidden="true">
              <line x1="0" y1="5" x2="28" y2="5" stroke={PLAYER_COLORS[i]} strokeWidth="3" strokeDasharray={i === 2 ? '6 4' : undefined} />
            </svg>
            {name}
          </li>
        ))}
      </ul>
      <div className="cmp-traj-scroll">
      <svg viewBox={`0 0 ${W} ${H}`} className="cmp-traj-svg" preserveAspectRatio="xMidYMid meet" role="img"
        aria-label={`REIGN by season for ${players.join(', ')}`}>
        {/* Grid */}
        {gridLines.map(v => (
          <g key={v}>
            <line x1={PAD.l} y1={y(v)} x2={W - PAD.r} y2={y(v)} stroke={v === 0 ? C.ink : C.line} strokeWidth="1" />
            <text x={PAD.l - 10} y={y(v) + 5} textAnchor="end" className="cmp-tick">{v > 0 ? '+' : ''}{v}</text>
          </g>
        ))}

        {/* Player lines, drawn last-to-first so player one sits on top */}
        {playerSeasons.map((ps, i) => ({ ps, i })).reverse().map(({ ps, i }) => {
          if (ps.length < 2) return null;
          const path = ps.map(r => `${x(r.year)},${y(getR(r))}`).join(' ');
          return (
            <polyline key={i} points={path} fill="none" stroke={PLAYER_COLORS[i]} strokeWidth="3"
              strokeLinejoin="round" strokeLinecap="round" strokeDasharray={i === 2 ? '8 6' : undefined} />
          );
        })}

        {/* Dots */}
        {playerSeasons.map((ps, i) =>
          ps.map(r => {
            const on = hoveredPt?.pi === i && hoveredPt?.r?.year === r.year;
            return (
              <g key={`${i}-${r.year}`}
                onMouseEnter={() => setHoveredPt({ pi: i, r })}
                onMouseLeave={() => setHoveredPt(null)}>
                <circle cx={x(r.year)} cy={y(getR(r))} r="14" fill="transparent" />
                <circle cx={x(r.year)} cy={y(getR(r))} r={on ? 7 : 4}
                  fill={PLAYER_COLORS[i]} stroke="#ffffff" strokeWidth="2" />
              </g>
            );
          })
        )}

        {/* Peak labels */}
        {peaks.map((r, i) => r && (
          <text key={i} x={Math.max(PAD.l + 40, Math.min(W - PAD.r - 40, x(r.year)))} y={y(getR(r)) - 14}
            textAnchor="middle" className="cmp-peak-label" fill={PLAYER_COLORS[i]}>
            {lastName(players[i])} {formatReign(getR(r))}
          </text>
        ))}

        {/* Hover tooltip */}
        {hoveredPt && (() => {
          const { pi, r } = hoveredPt;
          const tx = Math.max(170, Math.min(W - 170, x(r.year)));
          const ty = y(getR(r)) < H / 2 ? y(getR(r)) + 22 : y(getR(r)) - 86;
          const ts = (r.tsp || 0) <= 1 ? ((r.tsp || 0) * 100).toFixed(0) : (r.tsp || 0).toFixed(0);
          return (
            <g pointerEvents="none">
              <rect x={tx - 165} y={ty} width="330" height="64" rx="3" fill="#ffffff" stroke={C.ink} />
              <rect x={tx - 165} y={ty} width="6" height="64" fill={PLAYER_COLORS[pi]} />
              <text x={tx - 147} y={ty + 26} className="cmp-tip-1">
                {lastName(players[pi])}, {seasonLabel(r.year)}: {formatReign(getR(r))}
              </text>
              <text x={tx - 147} y={ty + 49} className="cmp-tip-2">
                {fS(r.pts)} pts, {fS(r.reb)} reb, {fS(r.ast)} ast, {ts}% true shooting
              </text>
            </g>
          );
        })()}

        {/* Year labels */}
        {allYears.filter((_, i) => i % Math.max(1, Math.floor(allYears.length / 14)) === 0 || i === allYears.length - 1).map(yr => (
          <text key={yr} x={x(yr)} y={H - 14} textAnchor="middle" className="cmp-tick">{"'" + String(yr + 1).slice(-2)}</text>
        ))}
      </svg>
      </div>
    </div>
  );
}

/* ═══ RADAR OVERLAY ═══ */
function RadarOverlay({ players, seasons, seasonType, stretches3, stretches5, useOppAdj }) {
  const [radarWindow, setRadarWindow] = useState('peak');
  const getR = (s) => (useOppAdj && seasonType === 'PO' && s.reign_adj != null) ? s.reign_adj : s.reign;
  const getDef = (s) => (useOppAdj && seasonType === 'PO' && s.reign_def_adj != null) ? s.reign_def_adj : (s.reign_def || 0); // peak | 3yr | 5yr | career

  const allFiltered = useMemo(() => seasons?.filter(r => r.type === seasonType && (r.min || 0) > 15) || [], [seasons, seasonType]);

  const playerRadars = useMemo(() => {
    return players.map(name => {
      const ps = seasons?.filter(r => r.name === name && r.type === seasonType) || [];
      if (!ps.length) return null;

      let src;
      let windowLabel;
      if (radarWindow === 'peak') {
        src = ps.reduce((a, b) => getR(a) > getR(b) ? a : b);
        windowLabel = seasonLabel(src.year);
      } else if (radarWindow === '3yr') {
        const s = stretches3?.find(r => r.name === name);
        if (s) {
          src = { pts: s.avg_pts, tsp: s.avg_tsp, ast: s.avg_ast, reb: s.avg_reb,
                  reign_def: s.avg_reign_def, reign: s.avg_reign };
          windowLabel = s.yr_label;
        } else {
          src = ps.reduce((a, b) => getR(a) > getR(b) ? a : b);
          windowLabel = 'best season';
        }
      } else if (radarWindow === '5yr') {
        const s = stretches5?.find(r => r.name === name);
        if (s) {
          src = { pts: s.avg_pts, tsp: s.avg_tsp, ast: s.avg_ast, reb: s.avg_reb,
                  reign_def: s.avg_reign_def, reign: s.avg_reign };
          windowLabel = s.yr_label;
        } else {
          src = ps.reduce((a, b) => getR(a) > getR(b) ? a : b);
          windowLabel = 'best season';
        }
      } else {
        const n = ps.length;
        src = {
          pts: ps.reduce((s, r) => s + (r.pts || 0), 0) / n,
          tsp: ps.reduce((s, r) => s + (r.tsp || 0), 0) / n,
          ast: ps.reduce((s, r) => s + (r.ast || 0), 0) / n,
          reb: ps.reduce((s, r) => s + (r.reb || 0), 0) / n,
          reign_def: ps.reduce((s, r) => s + getDef(r), 0) / n,
          reign: ps.reduce((s, r) => s + getR(r), 0) / n,
        };
        windowLabel = 'Career';
      }

      const pctile = (val, key) => {
        const vals = allFiltered.map(r => r[key] || 0).filter(v => v !== 0).sort((a, b) => a - b);
        if (!vals.length || val == null) return 50;
        return Math.min(99, Math.round(vals.filter(v => v <= val).length / vals.length * 100));
      };

      return {
        windowLabel,
        cats: [
          { label: 'Scoring', value: pctile(src.pts, 'pts'), raw: fS(src.pts) + ' pts' },
          { label: 'Efficiency', value: pctile(src.tsp, 'tsp'), raw: fP(src.tsp) + '% TS' },
          { label: 'Playmaking', value: pctile(src.ast, 'ast'), raw: fS(src.ast) + ' ast' },
          { label: 'Rebounding', value: pctile(src.reb, 'reb'), raw: fS(src.reb) + ' reb' },
          { label: 'Defense', value: pctile(src.reign_def, 'reign_def'), raw: formatReign(src.reign_def) + ' def' },
        ],
      };
    });
  }, [players, seasons, allFiltered, seasonType, radarWindow, stretches3, stretches5, useOppAdj]);

  if (playerRadars.some(r => r === null)) return null;

  return (
    <div>
      <div className="seg cmp-skill-seg" role="group" aria-label="Best stretch of">
        {[['peak', 'Best season'], ['3yr', '3 years'], ['5yr', '5 years'], ['career', 'Career']].map(([w, l]) => (
          <button key={w} aria-pressed={radarWindow === w} onClick={() => setRadarWindow(w)}>{l}</button>
        ))}
      </div>
      <div className="cmp-skills">
        {playerRadars.map((pr, pi) => (
          <div className="cmp-skill-col" key={pi}>
            <h3 className="cmp-skill-name display" style={{ color: PLAYER_COLORS[pi] }}>{players[pi]}</h3>
            <p className="note num cmp-skill-win">{pr.windowLabel}</p>
            <PercentileBars data={pr.cats} accent={PLAYER_COLORS[pi]} />
          </div>
        ))}
      </div>
    </div>
  );
}


/* ═══ MAIN COMPARE PAGE ═══ */
export default function Compare({ initialPlayer, initialCompare, onClearInitial, onPlayersChange }) {
  const { data: seasons, loading: loadSeasons, error: seasonsError, retry: retrySeasons } = useAllSeasons();
  const { data: awards } = useJSON('/data/awards.json');

  const [seasonType, setSeasonType] = useState('RS');
  const [useOppAdj, setUseOppAdj] = useState(false);
  const [selectedPlayers, setSelectedPlayers] = useState(() => {
    if (initialCompare?.length >= 2) return [initialCompare[0], initialCompare[1], initialCompare[2] || null].slice(0, 3);
    return [initialPlayer || null, null];
  });
  const [showThird, setShowThird] = useState(() => initialCompare?.length >= 3);

  // Handle initialPlayer changes from outside
  useEffect(() => {
    if (initialPlayer) {
      setSelectedPlayers(prev => {
        if (prev.includes(initialPlayer)) return prev;
        return [initialPlayer, prev[1] || null];
      });
      if (onClearInitial) onClearInitial();
    }
  }, [initialPlayer]);

  // Sync selected players to URL
  useEffect(() => {
    const active = selectedPlayers.filter(Boolean);
    if (active.length >= 1 && onPlayersChange) {
      onPlayersChange(active);
    }
  }, [selectedPlayers]);

  // Stretch data paths
  const s3Path = `/data/stretches_${seasonType.toLowerCase()}3.json`;
  const s5Path = `/data/stretches_${seasonType.toLowerCase()}5.json`;
  const { data: stretches3 } = useJSON(s3Path);
  const { data: stretches5 } = useJSON(s5Path);

  const allNames = useMemo(() => {
    if (!seasons) return [];
    return [...new Set(seasons.filter(r => r.type === 'RS').map(r => r.name))].sort();
  }, [seasons]);

  // Compute peak REIGN and ranks from seasons.json (single source of truth)
  const { allPlayerPeaks, allPlayerRanks } = useMemo(() => {
    if (!seasons) return { allPlayerPeaks: {}, allPlayerRanks: {} };
    const peaks = {};
    for (const s of seasons) {
      if (s.type !== 'RS') continue;
      if (!peaks[s.name] || s.reign > peaks[s.name]) peaks[s.name] = s.reign;
    }
    const sorted = Object.entries(peaks).sort((a, b) => b[1] - a[1]);
    const ranks = {};
    sorted.forEach(([name], i) => { ranks[name] = i + 1; });
    return { allPlayerPeaks: peaks, allPlayerRanks: ranks };
  }, [seasons]);

  const activePlayers = useMemo(() => selectedPlayers.filter(Boolean), [selectedPlayers]);

  const handleSelect = (index, name) => {
    setSelectedPlayers(prev => {
      const next = [...prev];
      next[index] = name;
      return next;
    });
  };

  const handleClear = (index) => {
    setSelectedPlayers(prev => {
      const next = [...prev];
      next[index] = null;
      return next;
    });
  };

  const handlePopular = (names) => {
    setSelectedPlayers(names.length >= 3 ? [names[0], names[1], names[2]] : [names[0], names[1]]);
    setShowThird(names.length >= 3);
  };

  const handleAddThird = () => {
    if (!showThird) {
      setShowThird(true);
      setSelectedPlayers(prev => prev.length < 3 ? [...prev, null] : prev);
    }
  };

  const handleRemoveThird = () => {
    setShowThird(false);
    setSelectedPlayers(prev => prev.slice(0, 2));
  };

  if (seasonsError) return <LoadError message="Couldn't load the comparison." onRetry={retrySeasons} />;
  if (loadSeasons) return <Loading message="Loading careers" />;

  const slots = showThird ? 3 : 2;
  const slotsArr = selectedPlayers.slice(0, slots);
  // Pad to correct length
  while (slotsArr.length < slots) slotsArr.push(null);

  const hasComparison = activePlayers.length >= 2;
  const spanNote = seasonType === 'PO'
    ? (useOppAdj ? 'Playoffs, adjusted for opponent strength' : 'Playoffs')
    : 'Regular season';

  const exportPng = async () => {
    const el = document.getElementById('cmp-export-zone');
    if (!el) return;
    try {
      const html2canvas = (await import('html2canvas')).default;
      // html2canvas can't draw the font's width axis, so the copy it captures is
      // switched to normal-width type (.cmp-exporting) and laid out at desktop width.
      const canvas = await html2canvas(el, {
        backgroundColor: '#ffffff', scale: 2, useCORS: true, windowWidth: 1280,
        onclone: doc => doc.getElementById('cmp-export-zone')?.classList.add('cmp-exporting'),
      });
      const link = document.createElement('a');
      link.download = `REIGN_${activePlayers.join('_vs_')}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (e) { console.error('Export failed:', e); }
  };

  return (
    <div className="page cmp">
      <div className="band">
        <div className="band-inner">
          <h1 className="band-title">Compare</h1>
          <p className="band-lede">Put two or three players side by side: REIGN, box score, awards, best stretches and the shape of each career.</p>

          <div className="band-tools cmp-pickers">
            {slotsArr.map((name, i) => (
              <PlayerSlot
                key={i}
                index={i}
                selectedName={name}
                allNames={allNames}
                allPlayerPeaks={allPlayerPeaks}
                onSelect={(n) => handleSelect(i, n)}
                onClear={() => handleClear(i)}
              />
            ))}
            {!showThird
              ? <button className="btn ghost cmp-third" onClick={handleAddThird}>Add a third player</button>
              : <button className="btn ghost cmp-third" onClick={handleRemoveThird}>Remove third player</button>}
          </div>

          {hasComparison && (
            <div className="band-tools">
              <div className="seg" role="group" aria-label="Season type">
                <button aria-pressed={seasonType === 'RS'} onClick={() => setSeasonType('RS')}>Regular season</button>
                <button aria-pressed={seasonType === 'PO'} onClick={() => setSeasonType('PO')}>Playoffs</button>
              </div>
              {seasonType === 'PO' && (
                <label className="check cmp-check">
                  <input type="checkbox" checked={useOppAdj} onChange={e => setUseOppAdj(e.target.checked)} />
                  Adjust for opponent strength
                </label>
              )}
              <button className="btn cmp-export" onClick={exportPng}>Save as image</button>
            </div>
          )}
        </div>
      </div>

      <div className="wrap">
        {/* Empty state */}
        {!hasComparison && (
          <div className="section cmp-empty">
            <h2 className="h2">Pick two players</h2>
            <p className="note">Search for each player above, or start from one of these matchups.</p>
            <div className="cmp-examples">
              {POPULAR_COMPARISONS.map((pair, i) => (
                <button key={i} className="btn ghost" onClick={() => handlePopular(pair)}>
                  {lastName(pair[0])} and {lastName(pair[1])}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ═══ COMPARISON CONTENT ═══ */}
        {hasComparison && (
          <>
            {/* Export zone: this part is captured for "Save as image" */}
            <div id="cmp-export-zone">
              <div className="section">
                <div className="section-head">
                  <h2 className="h2">By the numbers</h2>
                  <p className="note">{spanNote}</p>
                </div>
                <StatTable players={activePlayers} seasons={seasons} allPlayerRanks={allPlayerRanks} stretches3={stretches3} stretches5={stretches5} seasonType={seasonType} awards={awards} useOppAdj={useOppAdj} />
              </div>

              <div className="section">
                <div className="section-head">
                  <h2 className="h2">Best stretches</h2>
                  <p className="note">{spanNote}. Bars show REIGN.</p>
                </div>
                <PeakBars
                  players={activePlayers}
                  seasons={seasons}
                  stretches3={stretches3}
                  stretches5={stretches5}
                  seasonType={seasonType}
                  useOppAdj={useOppAdj}
                />
              </div>
            </div>

            <div className="section">
              <div className="section-head">
                <h2 className="h2">Career arcs</h2>
                <p className="note">{spanNote}. REIGN in each season; point at a dot for that year's line.</p>
              </div>
              <TrajectoryChart players={activePlayers} seasons={seasons} seasonType={seasonType} useOppAdj={useOppAdj} />
            </div>

            <div className="section">
              <div className="section-head">
                <h2 className="h2">Skill profile</h2>
                <p className="note">{spanNote}</p>
              </div>
              <RadarOverlay players={activePlayers} seasons={seasons} seasonType={seasonType} stretches3={stretches3} stretches5={stretches5} useOppAdj={useOppAdj} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
