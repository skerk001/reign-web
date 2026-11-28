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

canon, stints, attach = R.canon, R.stints, R.teammate_strength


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
