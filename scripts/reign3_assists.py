#!/usr/bin/env python3
"""
Assist and era review for REIGN 3 (docs/REIGN_3_AUDIT_LOG.md, "Assist and era
review"). Every test here was written into the audit log before it was run.

  python3 scripts/reign3_assists.py diag        tests A-H on non-lockbox seasons
  python3 scripts/reign3_assists.py cand        scorecard for gated candidates
  python3 scripts/reign3_assists.py lockbox     the same readings on the lockbox

Nothing here prints an individual player's score.
"""
import csv
import math
import os
import sys
from collections import defaultdict
from contextlib import contextmanager

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import reign3_audit as A  # noqa: E402
import reign3_compute as R  # noqa: E402
import reign3_teammates as T  # noqa: E402

STATS = R.OFF_STATS + R.DEF_STATS + ['min']
NB = 400
PERIODS = ((1996, 2004), (2005, 2014), (2015, 2024))


# ───────────────────────── small tools ─────────────────────────

def wfit(X, y, w):
    """Weighted least squares with an intercept. Returns (b0, coef)."""
    X = np.column_stack([np.ones(len(y)), np.asarray(X, float)])
    s = np.sqrt(np.asarray(w, float))
    beta = np.linalg.lstsq(X * s[:, None], np.asarray(y, float) * s, rcond=None)[0]
    return beta[0], beta[1:]


def ci(v):
    lo, hi = np.nanpercentile(np.asarray(v, float), [2.5, 97.5])   # a resample can leave a period empty
    return lo, hi


def fmt(est, bs, digits=2):
    lo, hi = ci(bs)
    flag = '  *' if lo > 0 or hi < 0 else ''
    return f'{est:+.{digits}f}  [{lo:+.{digits}f}, {hi:+.{digits}f}]{flag}'


def wmean(v, w):
    v, w = np.asarray(v, float), np.asarray(w, float)
    return float((v * w).sum() / w.sum()) if w.sum() > 0 else float('nan')


def boot(seasons, fn):
    return T.boot(seasons, fn, n=NB, seed=A.RNG_SEED)


def z(r, s):
    return r['_z'].get(s)


def has_all(r, stats=STATS):
    return all(z(r, s) is not None for s in stats)


def cal_sample(rows, ok, parity=None):
    return [r for r in rows if r['type'] == 'RS' and R.CAL_YEARS[0] <= r['year'] <= R.CAL_YEARS[1]
            and ok(r['year']) and r['_onoff'] and r['_onoff'][0] >= R.CAL_MIN_MP and has_all(r)
            and (parity is None or r['year'] % 2 == parity)]


def fit_rows(sample, stats=STATS, extra=()):
    X = [[z(r, s) for s in stats] + [f(r) for f in extra] for r in sample]
    return wfit(X, [r['_onoff'][1] for r in sample], [r['_onoff'][0] for r in sample])


def sample_S(rows, ok):
    return [r for r in rows if r['type'] == 'RS' and R.CAL_YEARS[0] <= r['year'] <= R.CAL_YEARS[1]
            and ok(r['year']) and r['_onoff'] and r['_onoff'][0] >= 1500 and has_all(r)]


def attach_residuals(rows, lockbox=False):
    """r['_res'] = measured on-off minus an out-of-sample box estimate."""
    if lockbox:   # weights from every non-lockbox season, read on the lockbox
        b0, c = fit_rows(cal_sample(rows, A.OPEN))
        S = sample_S(rows, A.LOCK)
        for r in S:
            r['_res'] = r['_onoff'][1] - (b0 + sum(c[i] * z(r, s) for i, s in enumerate(STATS)))
        return S
    S = sample_S(rows, A.OPEN)
    for parity in (0, 1):
        b0, c = fit_rows(cal_sample(rows, A.OPEN, parity))
        for r in S:
            if r['year'] % 2 != parity:
                r['_res'] = r['_onoff'][1] - (b0 + sum(c[i] * z(r, s) for i, s in enumerate(STATS)))
    return S


# ───────────────────────── A: calibration by level ─────────────────────────

def cells(S):
    az = np.array([z(r, 'ast') for r in S]); sz = np.array([z(r, 'scor') for r in S])
    a80, s80 = np.quantile(az, .8), np.quantile(sz, .8)
    a50, s50 = np.median(az), np.median(sz)
    return {'HA-LS (top fifth assists, below-median scoring)': (az >= a80) & (sz < s50),
            'LA-HS (below-median assists, top fifth scoring)': (az < a50) & (sz >= s80)}


def test_A(S, label):
    """Residuals are centred on the minutes-weighted mean of S inside every
    resample (the intercept is fitted on a wider sample, so S as a whole sits
    slightly off zero). Two intervals: seasons resampled, and players
    resampled, since the same players recur in a cell year after year. A
    reading is starred only if both exclude zero (reviewer findings 1, 2)."""
    print(f'\n== A. Mean residual (measured on-off minus box estimate), {label}; n={len(S)}')
    res = np.array([r['_res'] for r in S]); mp = np.array([r['_onoff'][0] for r in S])
    ys = np.array([r['year'] for r in S])
    names = {n: k for k, n in enumerate(sorted({r['name'] for r in S}))}
    pid = np.array([names[r['name']] for r in S])
    print(f'  minutes-weighted mean residual of all of S before centring: {wmean(res, mp):+.3f}')

    def line(m):
        f = lambda i: wmean(res[i][m[i]], mp[i][m[i]]) - wmean(res[i], mp[i])
        est = f(np.arange(len(S)))
        (l1, h1), (l2, h2) = ci(boot(ys, f)), ci(boot(pid, f))
        star = '  *' if (l1 > 0 and l2 > 0) or (h1 < 0 and h2 < 0) else ''
        return f'{est:+.2f}  seasons [{l1:+.2f}, {h1:+.2f}]  players [{l2:+.2f}, {h2:+.2f}]{star}'
    for stat in ('ast', 'scor', 'stl'):
        v = np.array([z(r, stat) for r in S])
        b = np.digitize(v, np.quantile(v, [.2, .4, .6, .8]))
        print(f'  fifths of {stat} z (lowest to highest):')
        for k in range(5):
            m = b == k
            print(f'    {k + 1}: mean z {v[m].mean():+.2f}  n={m.sum():4d}  residual {line(m)}')
    for name, m in cells(S).items():
        print(f'  {name}: n={m.sum()} rows, {len(set(pid[m]))} players  residual {line(m)}')


# ───────────────────────── B / F: shape ─────────────────────────

EXTRA = {
    'B1 assist hinge max(z-1,0)': lambda r: max(z(r, 'ast') - 1.0, 0.0),
    'B2 assist z x scoring z': lambda r: z(r, 'ast') * z(r, 'scor'),
    'F1 steal hinge max(z-1,0)': lambda r: max(z(r, 'stl') - 1.0, 0.0),
}


def test_B(rows, ok=A.OPEN, label='non-lockbox'):
    """Fitted on S, as registered (the first run used the wider 500-minute
    calibration sample; reviewer finding 4). Gate: both intervals exclude zero."""
    print(f'\n== B/F. Added shape terms, fitted on S ({label}), free sign')
    C0 = sample_S(rows, ok)
    ys = np.array([r['year'] for r in C0])
    names = {n: k for k, n in enumerate(sorted({r['name'] for r in C0}))}
    pid = np.array([names[r['name']] for r in C0])
    out = {}
    for name, f in EXTRA.items():
        X = np.array([[z(r, s) for s in STATS] + [f(r)] for r in C0])
        y = np.array([r['_onoff'][1] for r in C0]); w = np.array([r['_onoff'][0] for r in C0])
        est = wfit(X, y, w)[1][-1]
        g = lambda i: wfit(X[i], y[i], w[i])[1][-1]
        (l1, h1), (l2, h2) = ci(boot(ys, g)), ci(boot(pid, g))
        out[name] = (l1 > 0 and l2 > 0) or (h1 < 0 and h2 < 0)
        print(f'  {name}: coefficient {est:+.3f}  seasons [{l1:+.3f}, {h1:+.3f}]  players [{l2:+.3f}, {h2:+.3f}]'
              f'   gate {"PASSES" if out[name] else "fails"}')
    return out


# ───────────────────────── C: stability ─────────────────────────

def role_groups(sample):
    d = np.array([z(r, 'ast') - z(r, 'dreb') for r in sample])
    lo, hi = np.quantile(d, [1 / 3, 2 / 3])
    return {'bigs': d < lo, 'wings': (d >= lo) & (d < hi), 'playmakers': d >= hi}


def test_C(rows):
    print('\n== C. Stability of the weights (non-lockbox calibration seasons)')
    C0 = cal_sample(rows, A.OPEN)
    X = np.array([[z(r, s) for s in STATS] for r in C0])
    y = np.array([r['_onoff'][1] for r in C0]); w = np.array([r['_onoff'][0] for r in C0])
    ys = np.array([r['year'] for r in C0])
    show = ['scor', 'eff', 'ast', 'tov', 'stl', 'min']
    ix = [STATS.index(s) for s in show]
    full = wfit(X, y, w)[1]
    bs = boot(ys, lambda i: wfit(X[i], y[i], w[i])[1])
    print('  all seasons, 95% interval over season resamples:')
    for s, i in zip(show, ix):
        print(f'    {s:5s} {fmt(full[i], bs[:, i], 3)}')
    ia, isc, im = STATS.index('ast'), STATS.index('scor'), STATS.index('min')
    ratio = bs[:, ia] / bs[:, isc]
    print(f'    assist weight / scoring-volume weight: {full[ia] / full[isc]:.2f}  [{np.percentile(ratio, 2.5):.2f}, {np.percentile(ratio, 97.5):.2f}]')
    cc = np.corrcoef(bs[:, [ia, isc, im]].T)
    print(f'    correlation of estimates: assist~scoring {cc[0, 1]:+.2f}, assist~minutes {cc[0, 2]:+.2f}, scoring~minutes {cc[1, 2]:+.2f}')
    print('  by period:')
    for lo, hi in PERIODS:
        m = (ys >= lo) & (ys <= hi)
        c = wfit(X[m], y[m], w[m])[1]
        print(f'    {lo}-{hi} n={m.sum():5d}  ' + '  '.join(f'{s} {c[i]:+.2f}' for s, i in zip(show, ix)))
    print('  by role group (thirds of assist z minus defensive-rebound z):')
    for g, m in role_groups(C0).items():
        c = wfit(X[m], y[m], w[m])[1]
        b2 = boot(ys, lambda i: wfit(X[i][m[i]], y[i][m[i]], w[i][m[i]])[1][[ia, isc]])
        print(f'    {g:10s} n={m.sum():5d}  ' + '  '.join(f'{s} {c[i]:+.2f}' for s, i in zip(show, ix))
              + f'   assist [{np.percentile(b2[:, 0], 2.5):+.2f}, {np.percentile(b2[:, 0], 97.5):+.2f}]'
              + f' scoring [{np.percentile(b2[:, 1], 2.5):+.2f}, {np.percentile(b2[:, 1], 97.5):+.2f}]')


# ───────────────────────── W: team totals ─────────────────────────

_NET = None


def ratings():
    global _NET
    if _NET is None:
        _NET = {}
        for t in csv.DictReader(open(os.path.join(R.INPUTS, 'team_ratings.csv'), encoding='utf-8')):
            if t['o_rtg'] not in ('NA', ''):
                _NET[(t['abbreviation'], int(t['season']) - 1)] = (float(t['o_rtg']), float(t['d_rtg']))
    return _NET


def team_fit(rows, use, years=(1977, 2024)):
    """Each stat's worth from team offensive and defensive ratings. Same idea
    as R.calibrate_team, restricted to the seasons `use` allows, with traded
    players placed by their stints."""
    rt = ratings()
    league = defaultdict(list)
    for (c, y), v in rt.items():
        league[y].append(v)
    stats = R.OFF_STATS + R.DEF_STATS
    agg, wsum = defaultdict(lambda: np.zeros(len(stats))), defaultdict(float)
    for r in rows:
        if r['type'] != 'RS' or not (years[0] <= r['year'] <= years[1]) or not use(r['year']) or not has_all(r, stats):
            continue
        for t, m in r.get('_st') or []:
            if (t, r['year']) in rt and m > 0:
                agg[(t, r['year'])] += m * np.array([z(r, s) for s in stats])
                wsum[(t, r['year'])] += m
    Xo, yo, Xd, yd = [], [], [], []
    no = len(R.OFF_STATS)
    for key, v in agg.items():
        if wsum[key] < 0.8 * max(w for k, w in wsum.items() if k[1] == key[1]):
            continue
        lg = league[key[1]]
        mo, md = np.mean([a for a, _ in lg]), np.mean([b for _, b in lg])
        m = 5 * v / wsum[key]
        Xo.append(m[:no]); yo.append(rt[key][0] - mo)
        Xd.append(m[no:]); yd.append(-(rt[key][1] - md))
    if len(yo) < 100:
        raise RuntimeError(f'team fit has only {len(yo)} team-seasons; were stints attached?')
    co = wfit(Xo, yo, np.ones(len(yo)))[1]; cd = wfit(Xd, yd, np.ones(len(yd)))[1]
    w = dict(zip(stats, list(co) + list(cd)))
    return {s: (float(v) if v * R.SIGN.get(s, 1) > 0 else 0.0) for s, v in w.items()}, len(yo)


def test_W(rows, base):
    tw, n = team_fit(rows, A.OPEN)
    print(f'\n== W. Weights from team ratings (1977-78 on, non-lockbox, {n} team-seasons) beside the on-off weights')
    for s in R.OFF_STATS + R.DEF_STATS:
        print(f'    {s:5s} on-off {base.w[s]:+.3f}   team {tw[s]:+.3f}   mean (W1) {(base.w[s] + tw[s]) / 2:+.3f}')
    print(f'    assist/scoring ratio: on-off {base.w["ast"] / base.w["scor"]:.2f}, team {tw["ast"] / tw["scor"] if tw["scor"] else float("nan"):.2f}')


# ───────────────────────── D: movers ─────────────────────────

def movers(rows, ok2):
    rt = ratings()
    net = {k: v[0] - v[1] for k, v in rt.items()}
    pairs = [(v, net[(c, y + 1)]) for (c, y), v in net.items() if (c, y + 1) in net and ok2(y)]
    x = np.array([p[0] for p in pairs]); zz = np.array([p[1] for p in pairs])
    rho = float((x * zz).sum() / (x * x).sum())
    beyond = lambda c, y: net[(c, y + 1)] - rho * net[(c, y)]
    rs = {(r['name'], r['year']): r for r in rows if r['type'] == 'RS'}
    out = []
    for (n, y), r in rs.items():
        nx = rs.get((n, y + 1))
        if (not nx or not ok2(y) or not R.qualified(r) or not R.qualified(nx)
                or R.is_combined(r.get('team')) or R.is_combined(nx.get('team'))
                or (R.num(r.get('gp')) or 0) < 40 or (R.num(nx.get('gp')) or 0) < 40):
            continue
        t0, t1 = R.canon(r['team'], y), R.canon(nx['team'], y + 1)
        if t0 == t1 or any(k not in net for k in ((t0, y), (t0, y + 1), (t1, y), (t1, y + 1))):
            continue
        share = ((R.num(r['min']) or 0) * r['gp'] + (R.num(nx['min']) or 0) * nx['gp']) / 2
        out.append({'y': y, 'r': r, 'share': share, 'dv': beyond(t1, y) - beyond(t0, y)})
    m = np.mean([o['share'] for o in out])
    for o in out:
        o['share'] /= m
    return out


def test_D(rows, w, ok2, label):
    mv = movers(rows, ok2)
    print(f'\n== D. Team change when players move, {label}; {len(mv)} moves')
    for lab, lo, hi in (('1950-51 to 1972-73 (description only)', 1950, 1972), ('1973-74 to 1995-96', 1973, 1995), ('1996-97 on', 1996, 2100)):
        sub = [o for o in mv if lo <= o['y'] <= hi]
        if len(sub) < 30:
            print(f'  {lab}: n={len(sub)}, too few'); continue
        ys = np.array([o['y'] for o in sub]); dv = np.array([o['dv'] for o in sub]); sh = np.array([o['share'] for o in sub])
        tot = np.array([o['r']['_off_c'] + o['r']['_def_c'] for o in sub])
        za = lambda s: np.array([(z(o['r'], s) or 0.0) for o in sub])
        ast = w['ast'] * za('ast'); sco = w['scor'] * za('scor') + w['eff'] * za('eff')
        stl = w['stl'] * za('stl') if lo >= 1973 else np.zeros(len(sub))
        rest = tot - ast - sco - stl
        print(f'  {lab}: n={len(sub)}')
        # D2 components
        cols = [ast * sh, sco * sh, rest * sh] + ([stl * sh] if lo >= 1973 else [])
        X = np.column_stack(cols)
        est = wfit(X, dv, np.ones(len(dv)))[1]
        bs = boot(ys, lambda i: wfit(X[i], dv[i], np.ones(len(i)))[1])
        names = ['assist part', 'scoring part (volume + efficiency)', 'everything else'] + (['steal part'] if lo >= 1973 else [])
        for k, nm in enumerate(names):
            print(f'    D2 coefficient, {nm}: {fmt(est[k], bs[:, k], 3)}')
        print(f'    D2 assist minus scoring: {fmt(est[0] - est[1], bs[:, 0] - bs[:, 1], 3)}')
        if lo >= 1973:
            print(f'    D2 steal minus everything else: {fmt(est[3] - est[2], bs[:, 3] - bs[:, 2], 3)}')
        if lo < 1973:
            continue
        # D1 groups
        sc = np.array([o['r']['r3'][2] for o in sub]) * sh
        az, sz = za('ast'), za('scor')
        ha = (az >= np.quantile(az, 2 / 3)) & (sz < np.median(sz))
        la = (az < np.median(az)) & (sz >= np.quantile(sz, 2 / 3))

        def gap(i):
            b0, c = wfit(sc[i][:, None], dv[i], np.ones(len(i)))
            res = dv[i] - (b0 + c[0] * sc[i])
            return np.array([res[ha[i]].mean(), res[la[i]].mean()])
        g = gap(np.arange(len(sub))); bs = boot(ys, gap)
        print(f'    D1 mean residual, HA-LS movers (n={ha.sum()}): {fmt(g[0], bs[:, 0])}')
        print(f'    D1 mean residual, LA-HS movers (n={la.sum()}): {fmt(g[1], bs[:, 1])}')
        print(f'    D1 HA-LS minus LA-HS: {fmt(g[0] - g[1], bs[:, 0] - bs[:, 1])}')
        print(f'    mean score of the two groups: HA-LS {np.mean([o["r"]["r3"][2] for o, k in zip(sub, ha) if k]):+.1f}, '
              f'LA-HS {np.mean([o["r"]["r3"][2] for o, k in zip(sub, la) if k]):+.1f}')


# ───────────────────────── E: teammates ─────────────────────────

def attach_teammates(rows):
    """r['_tm_ts']: minutes-weighted true shooting of the rest of the roster,
    relative to the league that season. r['_elite']: an elite scorer among them."""
    on_off = R.load_on_off()
    lg = defaultdict(lambda: [0.0, 0.0])
    for r in rows:
        if r['type'] == 'RS' and r['_f'].get('_ts'):
            m = (R.num(r.get('min')) or 0) * (R.num(r.get('gp')) or 0)
            lg[r['year']][0] += m * r['_f']['_ts']; lg[r['year']][1] += m
    q = lambda r: (r['_f']['_ts'] - lg[r['year']][0] / lg[r['year']][1]) if r['_f'].get('_ts') and lg[r['year']][1] else 0.0
    R.teammate_strength(rows, on_off, quality=q)
    elite = defaultdict(list)
    for r in rows:
        if r['type'] != 'RS':
            continue
        r['_tm_ts'] = r.get('_ts_same')
        if (z(r, 'scor') or 0) >= 1.5:
            for t, m in r.get('_st') or []:
                if m >= 1500:
                    elite[(t, r['year'])].append(r['name'])
    for r in rows:
        if r['type'] == 'RS' and r.get('_st'):
            t = max(r['_st'], key=lambda s: s[1])[0]
            r['_elite'] = any(n != r['name'] for n in elite.get((t, r['year']), []))


def test_E(rows, S, ok, label):
    print(f'\n== E. Dependence on teammates, {label}')
    rs = {(r['name'], r['year']): r for r in rows if r['type'] == 'RS'}
    pr = []
    for (n, y), r in rs.items():
        nx = rs.get((n, y + 1))
        if (not nx or not ok(y) or not R.qualified(r) or not R.qualified(nx) or nx['_mins'] < 1000
                or r.get('_tm_ts') is None or nx.get('_tm_ts') is None or z(r, 'ast') is None or z(nx, 'ast') is None):
            continue
        t0, t1 = {t for t, _ in r['_st']}, {t for t, _ in nx['_st']}
        if len(t0) == 1 and t0 == t1:
            continue
        pr.append((y, nx['_tm_ts'] - r['_tm_ts'], z(nx, 'ast') - z(r, 'ast'), z(nx, 'scor') - z(r, 'scor')))
    pr = np.array(pr)
    sd = pr[:, 1].std()
    for k, nm in ((2, 'assist z'), (3, 'scoring z')):
        est = T.slope(pr[:, 1], pr[:, k]) * sd
        bs = boot(pr[:, 0], lambda i: T.slope(pr[i, 1], pr[i, k]) * pr[i, 1].std())
        print(f'  E1 change in {nm} per one SD better-shooting teammates ({len(pr)} team changes): {fmt(est, bs, 3)}')
    az = np.array([z(r, 'ast') for r in S]); top = az >= np.quantile(az, .8)
    res = np.array([r['_res'] for r in S]); mp = np.array([r['_onoff'][0] for r in S]); ys = np.array([r['year'] for r in S])
    el = np.array([bool(r.get('_elite')) for r in S])

    def diff(i):
        a, b = top[i] & el[i], top[i] & ~el[i]
        return wmean(res[i][a], mp[i][a]) - wmean(res[i][b], mp[i][b])
    bs = boot(ys, diff)
    print(f'  E2 top fifth of assists: residual with an elite scorer on the roster (n={(top & el).sum()}) '
          f'{wmean(res[top & el], mp[top & el]):+.2f}, without (n={(top & ~el).sum()}) {wmean(res[top & ~el], mp[top & ~el]):+.2f}')
    print(f'     difference: {fmt(diff(np.arange(len(S))), bs)}')


# ───────────────────────── G: scorekeeping ─────────────────────────

def test_G(rows, ok):
    print('\n== G. Team assists per made field goal (summed player rows; traded seasons left out)')
    agg = defaultdict(lambda: [0.0, 0.0])
    for r in rows:
        a, f, g = R.num(r.get('ast')), R.num(r.get('fgm')), R.num(r.get('gp'))
        if r['type'] != 'RS' or R.is_combined(r.get('team')) or None in (a, f, g) or not ok(r['year']):
            continue
        agg[(r['team'], r['year'])][0] += a * g; agg[(r['team'], r['year'])][1] += f * g
    med = defaultdict(list)
    for (t, y), (a, f) in agg.items():
        med[y].append(f)
    by = defaultdict(list)
    for (t, y), (a, f) in agg.items():
        if f > 0.7 * np.median(med[y]):   # relative, so short seasons are kept (reviewer finding 7)
            by[y].append(a / f)
    sds = {y: np.std(v) for y, v in by.items() if len(v) >= 8}
    for lab, lo, hi in (('1973-1983', 1973, 1983), ('1984-1995', 1984, 1995), ('1996-2024', 1996, 2024)):
        yy = [y for y in sds if lo <= y <= hi]
        level = np.mean([np.mean(by[y]) for y in yy]); sd = np.mean([sds[y] for y in yy])
        print(f'  {lab}: league level {level:.3f}, between-team SD {sd:.4f} (relative {sd / level:.3f}), seasons {len(yy)}')
    pre = np.array([sds[y] for y in sds if 1984 <= y <= 1995]); post = np.array([sds[y] for y in sds if 1996 <= y <= 2024])
    raw = post.mean() / pre.mean()
    rng = np.random.default_rng(A.RNG_SEED)
    bs = [rng.choice(post, len(post)).mean() / rng.choice(pre, len(pre)).mean() for _ in range(2000)]
    f = min(1.0, raw)
    print(f'  ratio of spreads {raw:.3f}  [{np.percentile(bs, 2.5):.3f}, {np.percentile(bs, 97.5):.3f}]; implied trust f = {f:.3f} (capped at 1); '
          f'current 0.92; gate for G1 {"PASSES" if abs(f - 0.92) > 0.03 else "fails"} on the point estimate')
    return f


# ───────────────────────── H: eras ─────────────────────────

def test_H(rows, base, ok, label):
    print(f'\n== H. Era comparability, {label}')
    Q = [r for r in rows if r['type'] == 'RS' and R.in_pool(r) and ok(r['year'])]
    by = defaultdict(list)
    for r in Q:
        by[r['year']].append(r)
    dec = lambda y: y // 10 * 10
    decs = sorted({dec(y) for y in by})
    rng = np.random.default_rng(A.RNG_SEED)
    pool = {d: np.mean([len(by[y]) for y in by if dec(y) == d]) for d in decs}
    n0 = min(len(by[y]) for y in by if y >= 1950)   # the smallest season, so every season is drawn down (reviewer finding 12)
    print(f'  H1/H2 by decade (season means). Equal pool = {n0} players (the smallest season from 1950-51) drawn 500 times.')
    print('    decade  pool   1st    5th   20th  median  >=15  >=20   p99 | 1st@equal 5th@equal | top-five OFF  DEF')
    summ = {}
    for d in decs:
        yy = [y for y in by if dec(y) == d]
        rec = defaultdict(list)
        for y in yy:
            v = np.sort(np.array([r['r3'][2] for r in by[y]]))[::-1]
            rec['n'].append(len(v)); rec['t1'].append(v[0]); rec['t5'].append(v[4]); rec['t20'].append(v[min(19, len(v) - 1)])
            rec['med'].append(np.median(v)); rec['c15'].append((v >= 15).sum()); rec['c20'].append((v >= 20).sum())
            rec['p99'].append(np.quantile(v, .99))
            k = min(n0, len(v))
            dr = np.array([np.sort(rng.choice(v, k, replace=False))[::-1][:5] for _ in range(500)])
            rec['e1'].append(dr[:, 0].mean()); rec['e5'].append(dr[:, 4].mean())
            top5 = sorted(by[y], key=lambda r: -r['r3'][2])[:5]
            rec['o'].append(np.mean([r['r3'][0] for r in top5])); rec['dd'].append(np.mean([r['r3'][1] for r in top5]))
        m = {k: float(np.mean(v)) for k, v in rec.items()}
        summ[d] = m
        print(f"    {d}s  {m['n']:5.0f} {m['t1']:6.1f} {m['t5']:6.1f} {m['t20']:6.1f} {m['med']:6.1f} {m['c15']:5.1f} {m['c20']:5.1f} {m['p99']:6.1f} |"
              f" {m['e1']:8.1f} {m['e5']:9.1f} | {m['o']:10.1f} {m['dd']:5.1f}")
    early = [d for d in decs if d in (1950, 1960)]; late = [d for d in decs if d in (2010, 2020)]
    if early and late:
        raw = np.mean([summ[d]['t1'] for d in late]) - np.mean([summ[d]['t1'] for d in early])
        eq = np.mean([summ[d]['e1'] for d in late]) - np.mean([summ[d]['e1'] for d in early])
        print(f'  H2 rise in the top score, 1950s-60s to 2010s-20s: {raw:+.2f} as scored, {eq:+.2f} at equal pool size '
              f'({100 * (1 - eq / raw):.0f}% of the rise is pool size)')
        raw5 = np.mean([summ[d]['t5'] for d in late]) - np.mean([summ[d]['t5'] for d in early])
        eq5 = np.mean([summ[d]['e5'] for d in late]) - np.mean([summ[d]['e5'] for d in early])
        print(f'     same for the 5th score: {raw5:+.2f} as scored, {eq5:+.2f} at equal pool size')
    print('  H3 shape of each input z among qualified players: skew / 99th percentile')
    stats = ['scor', 'eff', 'ast', 'tov', 'stl', 'blk', 'dreb', 'min']
    print('    decade  ' + '  '.join(f'{s:>11s}' for s in stats))
    for d in decs:
        line = []
        for s in stats:
            v = np.array([z(r, s) for r in Q if dec(r['year']) == d and z(r, s) is not None])
            if len(v) < 50:
                line.append('          -'); continue
            sk = float(((v - v.mean()) ** 3).mean() / v.std() ** 3)
            line.append(f'{sk:+.2f}/{np.quantile(v, .99):.2f}')
        print(f'    {d}s  ' + '  '.join(f'{x:>11s}' for x in line))
    print('  H3 what the top five are made of (points per 100, season means of the five):')
    parts = ['scor', 'eff', 'ast', 'tov', 'oreb', 'min', 'stl', 'blk', 'dreb/reb', 'team def', 'on-off adj']
    print('    decade  ' + ' '.join(f'{p:>9s}' for p in parts))
    w = base.w
    for d in decs:
        acc = defaultdict(list)
        for y in [y for y in by if dec(y) == d]:
            for r in sorted(by[y], key=lambda r: -r['r3'][2])[:5]:
                for s in ('scor', 'eff', 'ast', 'tov', 'oreb', 'min', 'stl', 'blk'):
                    acc[s].append(w[s] * (z(r, s) or 0.0) if (s not in ('stl', 'blk') or y >= 1973) else 0.0)
                acc['dreb/reb'].append(w['dreb'] * ((z(r, 'dreb') if y >= 1973 else z(r, 'reb')) or 0.0))
                acc['team def'].append(r['_team_term']); acc['on-off adj'].append(r['_nudge'])
        print(f'    {d}s  ' + ' '.join(f'{np.mean(acc[p]):9.2f}' for p in parts))


def test_H4(rows, base, ok, ok2, label):
    print(f'\n== H4. Does the same score mean the same team impact in every period? {label}')
    R.score(rows, base.w, onoff_k=0, field='_nn', fit_ok=A.OPEN)
    R.score(rows, base.w, fit_ok=A.OPEN)   # restore the shipped composites
    S = sample_S(rows, ok)
    x = np.array([r['_nn'][2] for r in S]); y = np.array([r['_onoff'][1] for r in S]); mp = np.array([r['_onoff'][0] for r in S])
    ys = np.array([r['year'] for r in S])
    per = np.array([next(k for k, (lo, hi) in enumerate(PERIODS) if lo <= yy <= hi) for yy in ys])
    top = np.zeros(len(S), bool)
    for yy in np.unique(ys):
        idx = np.where(ys == yy)[0]
        top[idx[np.argsort(-x[idx])[:20]]] = True

    def stats_(i):
        b0, c = wfit(x[i][:, None], y[i], mp[i])
        res = y[i] - (b0 + c[0] * x[i])
        out = []
        for k in range(3):
            m = per[i] == k
            if m.sum() < 30:
                out += [np.nan, np.nan]; continue
            out.append(wfit(x[i][m][:, None], y[i][m], mp[i][m])[1][0])
            mt = m & top[i]
            out.append(wmean(res[mt], mp[i][mt]))
        return np.array(out)
    est = stats_(np.arange(len(S))); bs = boot(ys, stats_)
    print('  (i) on-off regressed on the score without its on-off adjustment')
    for k, (lo, hi) in enumerate(PERIODS):
        print(f'    {lo}-{hi}: slope {fmt(est[2 * k], bs[:, 2 * k], 3)}   top-20 residual {fmt(est[2 * k + 1], bs[:, 2 * k + 1])}')
    for a, b in ((2, 0), (2, 1), (1, 0)):
        print(f'    {PERIODS[a][0]}s minus {PERIODS[b][0]}s: slope {fmt(est[2 * a] - est[2 * b], bs[:, 2 * a] - bs[:, 2 * b], 3)}'
              f'   top-20 residual {fmt(est[2 * a + 1] - est[2 * b + 1], bs[:, 2 * a + 1] - bs[:, 2 * b + 1])}')
    mv = movers(rows, ok2)
    yy = np.array([o['y'] for o in mv]); dv = np.array([o['dv'] for o in mv])
    sc = np.array([o['r']['r3'][2] * o['share'] for o in mv])
    bands = ((1973, 1995), (1996, 2100))   # as registered (reviewer finding 5)

    def sl(i):
        return np.array([T.slope(sc[i][(yy[i] >= lo) & (yy[i] <= hi)], dv[i][(yy[i] >= lo) & (yy[i] <= hi)]) for lo, hi in bands])
    est = sl(np.arange(len(mv))); bs = boot(yy, sl)
    print('  (ii) movers: team change per point of score x minutes share')
    for k, (lo, hi) in enumerate(bands):
        print(f'    {lo}-{min(hi, 2024)}: slope {fmt(est[k], bs[:, k], 3)}  n={((yy >= lo) & (yy <= hi)).sum()}')
    print(f'    1996 on minus 1973-1995: {fmt(est[1] - est[0], bs[:, 1] - bs[:, 0], 3)}')


# ───────────────────────── candidates ─────────────────────────

@contextmanager
def patched(std_post=None, cal_post=None, off=(), deff=(), ast_trust=None):
    """Temporarily change the engine: extra derived z-scores, extra box terms
    with a free sign, a transform of the fitted weights, or the assist trust."""
    o_std, o_cal = R.standardize, R.calibrate
    o_off, o_def, o_sign, o_rel = list(R.OFF_STATS), list(R.DEF_STATS), dict(R.SIGN), dict(R.RELIABILITY['ast'])

    def std(rows):
        out = list(o_std(rows))
        if std_post:
            for r in rows:
                std_post(r)
        return iter(out)

    def cal(rows, **kw):
        w, n = o_cal(rows, **kw)
        return (cal_post(w, kw) if cal_post else w), n
    try:
        R.standardize, R.calibrate = std, cal
        R.OFF_STATS[:] = o_off + list(off); R.DEF_STATS[:] = o_def + list(deff)
        for s in list(off) + list(deff):
            R.SIGN[s] = 0   # free sign: the guardrail never drops it
        if ast_trust is not None:
            # 1984-85 to 1995-96 only, as registered; earlier seasons keep 0.92 (reviewer finding 8)
            R.RELIABILITY['ast'] = {1983: 0.92, 1984: ast_trust, 1996: 1.0}
        yield
    finally:
        R.standardize, R.calibrate = o_std, o_cal
        R.OFF_STATS[:] = o_off; R.DEF_STATS[:] = o_def
        R.SIGN.clear(); R.SIGN.update(o_sign)
        R.RELIABILITY['ast'] = o_rel


def derive(name, f, needs):
    def post(r):
        r['_z'][name] = f(r) if all(z(r, s) is not None for s in needs) else None
    return post


def candidates(rows, f_trust):
    def w1(w, kw):
        tw, _ = team_fit(rows, kw.get('use') or (lambda y: True))
        out = dict(w)
        for s in R.OFF_STATS + R.DEF_STATS:
            if s in tw:
                out[s] = (w[s] + tw[s]) / 2
        return out

    def cap_eff(r):
        if z(r, 'eff') is not None:
            r['_z']['eff'] = max(-3.0, min(3.0, r['_z']['eff']))
    b1 = derive('ast_hi', EXTRA['B1 assist hinge max(z-1,0)'], ['ast'])
    b2 = derive('ast_x_scor', EXTRA['B2 assist z x scoring z'], ['ast', 'scor'])
    f1 = derive('stl_hi', EXTRA['F1 steal hinge max(z-1,0)'], ['stl'])

    def both(r):
        b1(r); b2(r)
    return {
        'B1': dict(std_post=b1, off=['ast_hi']),
        'B2': dict(std_post=b2, off=['ast_x_scor']),
        'B1+B2': dict(std_post=both, off=['ast_hi', 'ast_x_scor']),
        'F1': dict(std_post=f1, deff=['stl_hi']),
        'W1': dict(cal_post=w1),
        'G1': dict(ast_trust=f_trust),
        'Hc': dict(std_post=cap_eff),
    }


def run_candidates(rows, names, f_trust, lockbox=False):
    base = A.Model(rows, label='current engine', lockbox=lockbox)
    attach_teammates(rows)   # stints, which the team fit behind W1 needs
    cands = candidates(rows, f_trust)
    for nm in names:
        with patched(**cands[nm]):
            new = A.Model(rows, label=nm, lockbox=lockbox)
            A.show(A.compare(base, new), f'\n-- candidate {nm} ({"LOCKBOX" if lockbox else "non-lockbox"})')
            print('   weights:', {k: round(v, 3) for k, v in new.w.items()})
            if not lockbox:
                A.show_guard(A.guardrails(new, f_trials=False), '   guardrails')
        A.Model(rows, label='restore')   # leave rows scored by the shipped engine


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else 'diag'
    rows = A.load()
    if mode == 'cand':
        names = sys.argv[2].split(',')
        f = float(sys.argv[3]) if len(sys.argv) > 3 else 0.92
        run_candidates(rows, names, f, lockbox='--lockbox' in sys.argv)
        return
    lock = mode == 'lockbox'
    ok = A.LOCK if lock else A.OPEN
    ok2 = (lambda y: A.LOCK(y) or A.LOCK(y + 1)) if lock else (lambda y: A.OPEN(y) and A.OPEN(y + 1))
    label = 'LOCKBOX seasons' if lock else 'non-lockbox seasons'
    base = A.Model(rows, label='current engine')   # weights and scale from non-lockbox seasons
    print('weights (non-lockbox fit):', {k: round(v, 3) for k, v in base.w.items()})
    attach_teammates(rows)
    S = attach_residuals(rows, lockbox=lock)
    test_A(S, label)
    test_B(rows, ok, label)
    if not lock:
        test_C(rows)
        test_W(rows, base)
    test_D(rows, base.w, ok2, label)
    test_E(rows, S, ok2 if lock else (lambda y: A.OPEN(y) and A.OPEN(y + 1)), label)
    if not lock:
        test_G(rows, ok)
    test_H(rows, base, ok, label)
    test_H4(rows, base, ok, ok2, label)


if __name__ == '__main__':
    main()
