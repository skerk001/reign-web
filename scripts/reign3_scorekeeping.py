#!/usr/bin/env python3
"""
Scorekeeper check against team ratings (docs/REIGN_3_AUDIT_LOG.md,
"Scorekeeper check against team offence"). Tests T1-T4 were written into the
audit log before this was run.

  python3 scripts/reign3_scorekeeping.py            non-lockbox seasons
  python3 scripts/reign3_scorekeeping.py lockbox    the same readings on the lockbox

Nothing here prints an individual player's score.
"""
import os
import sys
from collections import defaultdict

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import reign3_audit as A  # noqa: E402
import reign3_assists as S  # noqa: E402
import reign3_compute as R  # noqa: E402

OFF = ['scor', 'eff', 'ast', 'tov', 'oreb']
DEF = ['stl', 'blk', 'dreb']
EARLY_OFF, EARLY_DEF, LATE = (1977, 1995), (1973, 1995), (1996, 2024)


def raw(r, s):
    """The stat as recorded: league-relative value with the trust discount removed."""
    v = S.z(r, s)
    return None if v is None else v / R.reliability(s, r['year'])


def teams(rows, use, stats, first):
    """One record per team-season: minutes-weighted roster sums, times five."""
    rt = S.ratings()
    league = defaultdict(list)
    for (c, y), v in rt.items():
        league[y].append(v)
    members = defaultdict(list)
    for r in rows:
        if r['type'] != 'RS' or not (first <= r['year'] <= LATE[1]) or not use(r['year']):
            continue
        if any(raw(r, s) is None for s in stats):
            continue
        for t, m in r.get('_st') or []:
            if (t, r['year']) in rt and m > 0:
                members[(t, r['year'])].append((m, r))
    top_w = defaultdict(float)
    for (t, y), ms in members.items():
        top_w[y] = max(top_w[y], sum(m for m, _ in ms))
    out = []
    for (t, y), ms in members.items():
        W = sum(m for m, _ in ms)
        if W < 0.8 * top_w[y]:
            continue
        lg = league[y]
        rec = {'year': y,
               'off': rt[(t, y)][0] - np.mean([a for a, _ in lg]),
               'def': np.mean([b for _, b in lg]) - rt[(t, y)][1]}
        for s in stats:
            rec[s] = 5 * sum(m * raw(r, s) for m, r in ms) / W
        if 'ast' in stats:
            big = [(raw(r, 'ast'), m) for m, r in ms if m >= 1500]
            if big:
                zt, mt = max(big)
                rec['ast_top'] = 5 * mt * zt / W
                rec['ast_rest'] = rec['ast'] - rec['ast_top']
            rec['reign_off'] = 5 * sum(m * r['r3'][0] for m, r in ms) / W
        out.append(rec)
    return out


def coefs(recs, cols, target):
    if len(recs) < len(cols) + 8:
        return np.full(len(cols), np.nan)
    return S.wfit([[t[c] for c in cols] for t in recs], [t[target] for t in recs], np.ones(len(recs)))[1]


def by_era(recs, cols, target, early, reading):
    """reading(early coefficients, late coefficients) -> vector; with a season-clustered interval."""
    recs = [t for t in recs if all(c in t for c in cols)]
    ys = np.array([t['year'] for t in recs])

    def f(idx):
        sub = [recs[i] for i in idx]
        e = coefs([t for t in sub if early[0] <= t['year'] <= early[1]], cols, target)
        l = coefs([t for t in sub if LATE[0] <= t['year'] <= LATE[1]], cols, target)
        return np.asarray(reading(e, l), float)
    est = f(np.arange(len(recs)))
    bs = S.boot(ys, f)
    n_e = sum(early[0] <= y <= early[1] for y in ys)
    return est, bs, n_e, len(ys) - n_e


def ratio_line(name, est, bs):
    lo, hi = S.ci(bs)
    flag = '  *' if hi < 1 or lo > 1 else ''
    return f'    {name:22s} {est:.2f}  [{lo:.2f}, {hi:.2f}]{flag}'


def main():
    lock = len(sys.argv) > 1 and sys.argv[1] == 'lockbox'
    use = A.LOCK if lock else A.OPEN
    label = 'LOCKBOX seasons' if lock else 'non-lockbox seasons'
    rows = A.load()
    A.Model(rows, label='current engine')   # scores every row; weights from non-lockbox seasons
    S.attach_teammates(rows)                # roster stints

    off = teams(rows, use, OFF, EARLY_OFF[0])
    dfn = teams(rows, use, DEF, EARLY_DEF[0])

    # T1
    k = len(OFF)
    est, bs, ne, nl = by_era(off, OFF, 'off', EARLY_OFF, lambda e, l: list(e) + list(l) + list(e - l) + [e[2] / l[2]])
    print(f'\n== T1. Team offence on roster stats as recorded, {label} ({ne} early, {nl} late team-seasons)')
    print('    stat    early coefficient            late coefficient             early minus late')
    for i, s in enumerate(OFF):
        print(f'    {s:5s}  {S.fmt(est[i], bs[:, i]):28s} {S.fmt(est[k + i], bs[:, k + i]):28s} {S.fmt(est[2 * k + i], bs[:, 2 * k + i])}')
    print(ratio_line('assists, early / late', est[3 * k], bs[:, 3 * k]))

    # T2
    k = len(DEF)
    est, bs, ne, nl = by_era(dfn, DEF, 'def', EARLY_DEF,
                             lambda e, l: list(e) + list(l) + list(e - l) + [e[0] / l[0], e[1] / l[1]])
    print(f'\n== T2. Team defence on roster stats as recorded, {label} ({ne} early, {nl} late team-seasons)')
    print('    stat    early coefficient            late coefficient             early minus late')
    for i, s in enumerate(DEF):
        print(f'    {s:5s}  {S.fmt(est[i], bs[:, i]):28s} {S.fmt(est[k + i], bs[:, k + i]):28s} {S.fmt(est[2 * k + i], bs[:, 2 * k + i])}')
    print(ratio_line('steals, early / late', est[3 * k], bs[:, 3 * k]))
    print(ratio_line('blocks, early / late', est[3 * k + 1], bs[:, 3 * k + 1]))

    # T3
    cols = ['scor', 'eff', 'ast_top', 'ast_rest', 'tov', 'oreb']
    est, bs, ne, nl = by_era(off, cols, 'off', EARLY_OFF,
                             lambda e, l: [e[2], e[3], l[2], l[3], e[2] - e[3], l[2] - l[3], (e[2] - e[3]) - (l[2] - l[3])])
    print(f'\n== T3. The top passer and the rest of the roster, {label} ({ne} early, {nl} late team-seasons)')
    for i, nm in enumerate(('early: top passer', 'early: rest', 'late: top passer', 'late: rest',
                            'early: top minus rest', 'late: top minus rest', 'early gap minus late gap')):
        print(f'    {nm:26s} {S.fmt(est[i], bs[:, i])}')

    # T4
    est, bs, ne, nl = by_era(off, ['reign_off'], 'off', EARLY_OFF, lambda e, l: [e[0], l[0], e[0] - l[0]])
    print(f'\n== T4. Team offence on the sum of REIGN offence scores, {label} ({ne} early, {nl} late team-seasons)')
    for i, nm in enumerate(('early slope', 'late slope', 'early minus late')):
        print(f'    {nm:26s} {S.fmt(est[i], bs[:, i])}')


if __name__ == '__main__':
    main()
