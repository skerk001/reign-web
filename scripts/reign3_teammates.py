#!/usr/bin/env python3
"""
Teammate-strength harness for REIGN 3 (docs/REIGN_3_AUDIT_LOG.md,
"Teammate-strength review").

Teammate strength = minutes-weighted mean quality of the other players on a
player's team, leaving him out. Quality is a teammate's box-only estimate,
either over his previous three seasons ("recent") or this season ("same").
Teammates are weighted by the minutes they actually played for that team this
season, which is how injuries enter: a teammate who missed most of the year
counts for little.
"""
import csv
import os
import sys
from collections import defaultdict

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import reign3_audit as A  # noqa: E402
import reign3_compute as R  # noqa: E402

_RATED = None


def canon(team, year):
    """Season-file team code -> the code used in team_ratings for that year."""
    global _RATED
    if _RATED is None:
        _RATED = {(t['abbreviation'], int(t['season']) - 1)
                  for t in csv.DictReader(open(os.path.join(R.INPUTS, 'team_ratings.csv'), encoding='utf-8'))}
    for c in [team] + R.TEAM_ALIAS.get(team, []):
        if (c, year) in _RATED:
            return c
    return team


def stints(r, on_off):
    """[(team, minutes)] for a regular-season row."""
    y, total = r['year'], (R.num(r.get('min')) or 0) * (R.num(r.get('gp')) or 0)
    if not R.is_combined(r.get('team')):
        return [(canon(r['team'], y), total)]
    if r.get('_stints'):
        return [(canon(t, y), m) for t, m in r['_stints'] if m > 0]
    parts = [(t, mp) for t, mp, _ in on_off.get((R.norm_name(r['name']), y), []) if not R.is_combined(t) and mp > 0]
    if parts:
        return [(canon(t, y), mp) for t, mp in parts]
    teams = r.get('_split_teams') or []
    return [(canon(t, y), total / len(teams)) for t in teams] if teams else []


def attach(rows, on_off, quality=None):
    """Set r['_ts_recent'], r['_ts_same'] (points per 100) on RS rows.
    `quality(r)` is a teammate's same-season quality; default box-only."""
    quality = quality or (lambda r: r['_off_box'] + r['_def_box'])
    rs = [r for r in rows if r['type'] == 'RS']
    by_player = defaultdict(dict)
    for r in rs:
        by_player[r['name']][r['year']] = r
    first = defaultdict(list)
    for r in rs:
        r['_q'] = quality(r)
        r['_mins'] = (R.num(r.get('min')) or 0) * (R.num(r.get('gp')) or 0)
    for r in rs:   # recent = minutes-weighted mean of the previous three seasons
        prev = [by_player[r['name']][y] for y in (r['year'] - 1, r['year'] - 2, r['year'] - 3) if y in by_player[r['name']]]
        w = sum(p['_mins'] for p in prev)
        r['_q_recent'] = sum(p['_q'] * p['_mins'] for p in prev) / w if w > 0 else None
        if r['_q_recent'] is None and r['_mins'] > 0:
            first[r['year']].append(r)
    rookie = {y: sum(x['_q'] * x['_mins'] for x in v) / sum(x['_mins'] for x in v) for y, v in first.items()}
    for r in rs:
        if r['_q_recent'] is None:
            r['_q_recent'] = rookie.get(r['year'], 0.0)
    team = defaultdict(lambda: [0.0, 0.0, 0.0])   # minutes, sum q_recent, sum q_same
    for r in rs:
        r['_st'] = stints(r, on_off)
        for t, m in r['_st']:
            agg = team[(t, r['year'])]
            agg[0] += m
            agg[1] += m * r['_q_recent']
            agg[2] += m * r['_q']
    for r in rs:
        num_r = num_s = den = 0.0
        for t, m in r['_st']:
            tm, sr, ss = team[(t, r['year'])]
            others = tm - m
            if others <= 0:
                continue
            num_r += m * (sr - m * r['_q_recent']) / others
            num_s += m * (ss - m * r['_q']) / others
            den += m
        r['_ts_recent'] = num_r / den if den else None
        r['_ts_same'] = num_s / den if den else None
    return team


def pairs(rows, ok=A.OPEN, min_next=1000):
    """Consecutive qualified regular seasons, split into movers and stayers."""
    rs = {(r['name'], r['year']): r for r in rows if r['type'] == 'RS'}
    move, stay = [], []
    for (n, y), r in rs.items():
        nx = rs.get((n, y + 1))
        if not nx or not ok(y) or not ok(y + 1) or not R.qualified(r) or not R.qualified(nx):
            continue
        if nx['_mins'] < min_next or r.get('_ts_recent') is None or nx.get('_ts_recent') is None:
            continue
        t0, t1 = {t for t, _ in r['_st']}, {t for t, _ in nx['_st']}
        (stay if (len(t0) == 1 and t0 == t1) else move).append((r, nx))
    return move, stay


def slope(x, y):
    x, y = np.asarray(x, float), np.asarray(y, float)
    x = x - x.mean()
    return float((x * (y - y.mean())).sum() / (x * x).sum())


def boot(seasons, fn, n=400, seed=20261128):
    """Season-clustered bootstrap of fn(index array)."""
    rng = np.random.default_rng(seed)
    seasons = np.asarray(seasons)
    uniq = np.unique(seasons)
    where = {s: np.where(seasons == s)[0] for s in uniq}
    out = []
    for _ in range(n):
        idx = np.concatenate([where[s] for s in rng.choice(uniq, len(uniq))])
        out.append(fn(idx))
    return np.array(out)


def scorecard(rows, field=lambda r: r['r3'], ok=A.OPEN, ts='_ts_recent'):
    """Metrics b and c, with the arrays needed for paired bootstraps."""
    move, stay = pairs(rows, ok)
    out = {'n_move': len(move), 'n_stay': len(stay)}
    ys = np.array([r['year'] for r, _ in move])
    dts = np.array([nx[ts] - r[ts] for r, nx in move])
    out['_move'] = (ys, dts, np.array([[field(nx)[i] - field(r)[i] for i in range(3)] for r, nx in move]),
                    np.array([[field(r)[2], field(nx)[2]] for r, nx in move]))
    out['_stay'] = (np.array([r['year'] for r, _ in stay]), np.array([[field(r)[2], field(nx)[2]] for r, nx in stay]))
    for i, k in enumerate(('off', 'def', 'total')):
        out['b_' + k] = slope(dts, out['_move'][2][:, i])
    out['c'] = (float(np.corrcoef(out['_stay'][1].T)[0, 1]) - float(np.corrcoef(out['_move'][3].T)[0, 1]))
    return out
