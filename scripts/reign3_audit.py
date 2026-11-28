#!/usr/bin/env python3
"""
Scorecard harness for the REIGN 3 audit (docs/REIGN_3_AUDIT_LOG.md).

Everything here runs on NON-LOCKBOX seasons only (start year not ending in 3
or 7) unless --lockbox is passed, which is done once, at the end.

Primary metrics, each with a season-clustered bootstrap:
  a  team-changers: this season's REIGN vs next season's net on-off (Spearman)
  b  out-of-sample on-off: box estimate with weights fitted on even seasons,
     tested on odd seasons (Spearman). The box estimate excludes the on-off
     nudge, which would otherwise contain the target.
  c  team additivity: five times the minutes-weighted mean of a team's box
     estimates vs team net rating, both centred within season, odd seasons,
     even-season weights (Pearson).
     The team-defense share and on-off nudge are excluded: both contain team
     results, so including them would be circular.
  t  team before-and-after: for players who changed teams, this season's
     score (scaled by minutes played) vs the new team's change in net rating
     minus the old team's, each taken beyond what its previous rating alone
     predicts (Pearson). Team ratings exist from 1950-51, so this is the one
     metric that reaches seasons before on-off data (1996-97).
Guardrails d, e, f are computed by guardrails().
"""
import csv
import json
import os
import sys
from collections import defaultdict

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import reign3_compute as R  # noqa: E402

LOCK = lambda y: y % 10 in (3, 7)
OPEN = lambda y: not LOCK(y)
N_BOOT = 400
RNG_SEED = 20261128


def rankdata(v):
    """Average ranks (ties share the mean rank)."""
    v = np.asarray(v, float)
    order = v.argsort(kind='mergesort')
    r = np.empty(len(v))
    r[order] = np.arange(len(v), dtype=float)
    _, inv, cnt = np.unique(v, return_inverse=True, return_counts=True)
    sums = np.zeros(len(cnt))
    np.add.at(sums, inv, r)
    return (sums / cnt)[inv]


def spearman(x, y):
    return float(np.corrcoef(rankdata(x), rankdata(y))[0, 1])


def pearson(x, y):
    return float(np.corrcoef(x, y)[0, 1])


class Model:
    """One engine configuration, scored and reduced to scorecard rows."""

    def __init__(self, rows, score_kw=None, season_ok=OPEN, label='model', controls=(), adjust=None, lockbox=False):
        """adjust(model) -> (box_extra, post): box_extra(row) is added to the
        even-fit box estimate in metrics b and c; post() rewrites r['r3'] for
        covered rows after scoring."""
        self.rows, self.label, self.ok = rows, label, season_ok
        # lockbox=True: weights still come from non-lockbox seasons, but the
        # metrics are read on the lockbox seasons, which no fit has seen.
        ev = LOCK if lockbox else season_ok
        self.ev, self.lockbox = ev, lockbox
        kw = dict(score_kw or {})
        list(R.standardize(rows))
        self.w, self.n_cal = R.calibrate(rows, use=season_ok, controls=controls)
        self.w_even, _ = R.calibrate(rows, use=lambda y: season_ok(y) and y % 2 == 0, controls=controls)
        kw.setdefault('fit_ok', season_ok)
        self.info = R.score(rows, self.w, **kw)
        self.kw = kw
        stats = list(self.w)
        extra = lambda r: 0.0
        if adjust:
            extra, post = adjust(self)
            post()
        box = lambda r, w: sum(w[s] * (r['_z'].get(s) or 0.0) for s in stats) + (extra(r) if w is self.w_even else 0.0)
        rs = {(r['name'], r['year']): r for r in rows if r['type'] == 'RS'}
        # a: team changers
        a = []
        for (n, y), r in rs.items():
            nx = rs.get((n, y + 1))
            pair_ok = (LOCK(y) or LOCK(y + 1)) if lockbox else (season_ok(y) and season_ok(y + 1))
            if not nx or not pair_ok or not R.qualified(r):
                continue
            if not nx['_onoff'] or nx['_onoff'][0] < 1000 or y < 1995:
                continue
            if r.get('team') == nx.get('team') and not R.is_combined(r.get('team')):
                continue
            a.append((y, r['r3'][2], nx['_onoff'][1]))
        # b: out-of-sample box prediction of on-off
        wb = self.w if lockbox else self.w_even
        b = [(r['year'], box(r, wb), r['_onoff'][1]) for r in rs.values()
             if ev(r['year']) and (lockbox or r['year'] % 2 == 1) and R.CAL_YEARS[0] <= r['year'] <= R.CAL_YEARS[1]
             and r['_onoff'] and r['_onoff'][0] >= 1500]
        # c: team additivity on test seasons
        c = self._teams(rs, lambda r: box(r, wb))
        self.A, self.B, self.C = (np.array(v, float) for v in (a, b, c))
        self.T = np.array(self._moves(rs, lockbox), float)
        self.scores = {k: r['r3'] for k, r in rs.items()}

    def _teams(self, rs, value):
        ratings = {}
        for t in csv.DictReader(open(os.path.join(R.INPUTS, 'team_ratings.csv'), encoding='utf-8')):
            if t['o_rtg'] not in ('NA', ''):
                ratings[(t['abbreviation'], int(t['season']) - 1)] = float(t['o_rtg']) - float(t['d_rtg'])
        agg, wsum = defaultdict(float), defaultdict(float)
        for era in ('classic', 'modern'):
            for raw in RAW[era]:
                y = raw['year']
                if (raw['type'] != 'RS' or y < R.CAL_YEARS[0] or y > R.CAL_YEARS[1] or not self.ev(y)
                        or (not self.lockbox and y % 2 == 0) or R.is_combined(raw.get('team'))):
                    continue
                r = rs.get((raw['name'], y))
                key = next(((cd, y) for cd in [raw['team']] + R.TEAM_ALIAS.get(raw['team'], []) if (cd, y) in ratings), None)
                wt = (R.num(raw.get('min')) or 0) * (R.num(raw.get('gp')) or 0)
                if not r or not key or wt <= 0:
                    continue
                agg[key] += wt * value(r)
                wsum[key] += wt
        out = []
        for key, v in agg.items():
            top = max(w for k, w in wsum.items() if k[1] == key[1])
            if wsum[key] >= 0.8 * top:
                out.append([key[1], 5 * v / wsum[key], ratings[key]])
        # Centre within season: drift between seasons in the average box
        # estimate is not additivity (audit log, correction 3).
        for y in {o[0] for o in out}:
            grp = [o for o in out if o[0] == y]
            mx, my = sum(o[1] for o in grp) / len(grp), sum(o[2] for o in grp) / len(grp)
            for o in grp:
                o[1] -= mx
                o[2] -= my
        return out

    def _moves(self, rs, lockbox):
        """Rows (season, score x minutes share, new team's change - old team's
        change) for players who moved between two full seasons. Each team's
        change is the part its previous net rating does not predict: good
        teams slip and bad teams recover whoever comes or goes, and stars
        tend to leave good teams."""
        net = {}
        for t in csv.DictReader(open(os.path.join(R.INPUTS, 'team_ratings.csv'), encoding='utf-8')):
            if t['o_rtg'] not in ('NA', ''):
                net[(t['abbreviation'], int(t['season']) - 1)] = float(t['o_rtg']) - float(t['d_rtg'])
        ok2 = (lambda y: LOCK(y) or LOCK(y + 1)) if lockbox else (lambda y: self.ok(y) and self.ok(y + 1))
        # year-to-year persistence of team net rating, from the same seasons
        pairs = [(v, net[(c, y + 1)]) for (c, y), v in net.items() if (c, y + 1) in net and ok2(y)]
        x = np.array([p[0] for p in pairs]); z = np.array([p[1] for p in pairs])
        rho = float((x * z).sum() / (x * x).sum()) if len(pairs) else 1.0
        self.team_persistence = rho
        beyond = lambda c, y: net[(c, y + 1)] - rho * net[(c, y)]
        out, shares = [], []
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
            out.append([y, r['r3'][2] * share, beyond(t1, y) - beyond(t0, y)])
            shares.append(share)
        m = sum(shares) / len(shares) if shares else 1.0
        for o in out:
            o[1] /= m
        return out

    def metrics(self):
        return {'a': spearman(self.A[:, 1], self.A[:, 2]), 'b': spearman(self.B[:, 1], self.B[:, 2]),
                'c': pearson(self.C[:, 1], self.C[:, 2]),
                't': pearson(self.T[:, 1], self.T[:, 2]),
                'n': (len(self.A), len(self.B), len(self.C), len(self.T))}


RAW = {}


def load():
    for era in ('classic', 'modern'):
        RAW[era] = json.load(open(os.path.join(R.DATA, f'seasons_{era}.json')))
    rows = R.load_rows()
    R.prepare(rows, R.load_team_def(), R.load_on_off(), R.load_positions())
    return rows


def _boot(models, key, fn):
    """Season-clustered bootstrap. Returns per-model arrays of the statistic
    over identical resamples, so differences are paired."""
    rng = np.random.default_rng(RNG_SEED)
    data = [getattr(m, key) for m in models]
    seasons = np.unique(data[0][:, 0])
    idx = [{s: np.where(d[:, 0] == s)[0] for s in seasons} for d in data]
    out = [[] for _ in models]
    for _ in range(N_BOOT):
        pick = rng.choice(seasons, len(seasons))
        for i, d in enumerate(data):
            rows_ = np.concatenate([idx[i][s] for s in pick])
            out[i].append(fn(d[rows_, 1], d[rows_, 2]))
    return [np.array(o) for o in out]


def compare(base, new):
    """Scorecard for `new` against `base`, with 95% paired intervals."""
    res = {}
    for key, fn in (('A', spearman), ('B', spearman), ('C', pearson), ('T', pearson)):
        bb, nn = _boot([base, new], key, fn)
        d = nn - bb
        res[key.lower()] = {
            'base': fn(getattr(base, key)[:, 1], getattr(base, key)[:, 2]),
            'new': fn(getattr(new, key)[:, 1], getattr(new, key)[:, 2]),
            'base_ci': tuple(np.percentile(bb, [2.5, 97.5])), 'new_ci': tuple(np.percentile(nn, [2.5, 97.5])),
            'diff_ci': tuple(np.percentile(d, [2.5, 97.5]))}
        lo, hi = res[key.lower()]['diff_ci']
        res[key.lower()]['verdict'] = 'better' if lo > 0 else 'worse' if hi < 0 else 'same'
    return res


def show(res, label=''):
    print(label)
    for k in 'abct':
        v = res[k]
        print(f"  {k}: {v['base']:.4f} -> {v['new']:.4f}   diff 95% [{v['diff_ci'][0]:+.4f}, {v['diff_ci'][1]:+.4f}]  {v['verdict']}"
              f"   (new 95% [{v['new_ci'][0]:.3f}, {v['new_ci'][1]:.3f}])")


def guardrails(model, f_trials=True):
    """d: boundary jumps; e: 99th percentile by decade; f: top-50 retention."""
    rows, ok = model.rows, model.ok
    Q = [r for r in rows if r['type'] == 'RS' and R.qualified(r) and ok(r['year'])]
    idx = {(r['name'], r['year']): r['r3'][2] for r in Q}

    def jump(y, gap):
        d = [idx[(n, y + gap)] - v for (n, yy), v in idx.items() if yy == y and (n, y + gap) in idx]
        return (sum(d) / len(d)) if len(d) >= 20 else None
    out = {'d': {}}
    # Boundaries next to a lockbox season are measured across a two-season gap.
    for b, gap in ((1962, 2), (1972, 2), (1995, 1), (2012, 2)):
        near = [abs(j) for y in range(b - 5, b + 6) if y != b and ok(y) and ok(y + gap)
                for j in [jump(y, gap)] if j is not None]
        j = jump(b, gap)
        out['d'][b] = (j, max(near), abs(j) - max(near))
    dec = defaultdict(list)
    for r in Q:
        dec[r['year'] // 10 * 10].append(r['r3'][2])
    p99 = {d: R.quantile(v, .99) for d, v in sorted(dec.items())}
    out['e'] = (p99, max(p99.values()) - min(p99.values()))
    if f_trials:
        base = {(r['name'], r['year']) for r in sorted(Q, key=lambda r: -r['r3'][2])[:50]}
        worst = (50, '')
        trials = []
        for s in model.w:
            for m in (0.75, 1.25):
                w = dict(model.w)
                w[s] *= m
                trials.append((f'{s} x{m}', w, {}))
        kw0 = dict(share=R.TEAM_DEF_SHARE, share_early=R.TEAM_DEF_SHARE_EARLY, onoff_k=R.ONOFF_K, off_spread=R.OFF_SPREAD)
        kw0.update({k: v for k, v in model.kw.items() if k != 'fit_ok'})
        for k in ('share', 'share_early', 'onoff_k', 'off_spread'):
            for m in (0.75, 1.25):
                if kw0[k] is None:
                    continue
                kw = dict(kw0)
                kw[k] = kw0[k] * m
                trials.append((f'{k} x{m}', model.w, kw))
        for label, w, kw in trials:
            kk = dict(model.kw)
            kk.update(kw)
            R.score(rows, w, field='_t', **kk)
            keep = len(base & {(r['name'], r['year']) for r in sorted(Q, key=lambda r: -r['_t'][2])[:50]})
            if keep < worst[0]:
                worst = (keep, label)
        out['f'] = worst
    return out


def show_guard(g, label=''):
    print(label)
    for b, (j, normal, margin) in g['d'].items():
        print(f"  d {b}: jump {j:+.2f}  normal {normal:.2f}  margin {margin:+.2f}")
    print('  e p99 by decade:', {d: round(v, 1) for d, v in g['e'][0].items()}, 'range %.2f' % g['e'][1])
    if 'f' in g:
        print('  f worst top-50 retention:', g['f'])


def boot_ci(model, key, fn):
    return tuple(np.percentile(_boot([model], key, fn)[0], [2.5, 97.5]))


def lockbox_report(rows):
    inside = Model(rows, label='non-lockbox')
    locked = Model(rows, label='lockbox', lockbox=True)
    print('weights (fitted on non-lockbox seasons):', {k: round(v, 3) for k, v in locked.w.items()})
    for name, m in (('non-lockbox', inside), ('LOCKBOX', locked)):
        mt = m.metrics()
        print(name, 'n', mt['n'])
        for k, key, fn in (('a', 'A', spearman), ('b', 'B', spearman), ('c', 'C', pearson), ('t', 'T', pearson)):
            lo, hi = boot_ci(m, key, fn)
            print(f'  {k}: {mt[k]:.4f}  95% [{lo:.3f}, {hi:.3f}]')
    # guardrails d and e on the full data, one-season gaps
    Q = [r for r in rows if r['type'] == 'RS' and R.qualified(r)]
    idx = {(r['name'], r['year']): r['r3'][2] for r in Q}
    jump = lambda y: (lambda d: sum(d) / len(d))([idx[(n, y + 1)] - v for (n, yy), v in idx.items() if yy == y and (n, y + 1) in idx])
    for b in (1962, 1972, 1995, 2012):
        near = max(abs(jump(y)) for y in range(b - 4, b + 5) if y != b)
        print(f'  d {b}: jump {jump(b):+.2f}  normal {near:.2f}  margin {abs(jump(b)) - near:+.2f}')
    dec = defaultdict(list)
    for r in Q:
        dec[r['year'] // 10 * 10].append(r['r3'][2])
    p99 = {d: round(R.quantile(v, .99), 1) for d, v in sorted(dec.items())}
    print('  e p99 by decade (all seasons):', p99, 'range %.2f' % (max(p99.values()) - min(p99.values())))


if __name__ == '__main__':
    rows = load()
    if '--lockbox' in sys.argv:
        lockbox_report(rows)
        sys.exit()
    base = Model(rows, label='current engine')
    print('weights', {k: round(v, 3) for k, v in base.w.items()}, 'n_cal', base.n_cal)
    print(base.metrics())
    show(compare(base, base), 'self-comparison (interval widths)')
    print('team persistence used for metric t: %.3f' % base.team_persistence)
    for lab, lo, hi in (('1950-51 to 1972-73', 1950, 1972), ('1973-74 to 1995-96', 1973, 1995), ('from 1996-97', 1996, 2100)):
        sub = base.T[(base.T[:, 0] >= lo) & (base.T[:, 0] <= hi)]
        if len(sub) >= 30:
            bs = [pearson(sub[i, 1], sub[i, 2]) for i in
                  (np.random.default_rng(RNG_SEED + k).integers(0, len(sub), len(sub)) for k in range(400))]
            print(f'  t {lab}: {pearson(sub[:, 1], sub[:, 2]):+.3f}  95% [{np.percentile(bs, 2.5):+.3f}, {np.percentile(bs, 97.5):+.3f}]  n={len(sub)}')
    show_guard(guardrails(base), 'guardrails')
