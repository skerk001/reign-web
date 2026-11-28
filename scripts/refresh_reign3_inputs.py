#!/usr/bin/env python3
"""
Refresh the three external inputs REIGN 3 reads, from the public
bball-reference-datasets collection (Basketball-Reference data):

  scripts/inputs/team_ratings.csv   team offensive/defensive rating by season
  scripts/inputs/on_off.csv         net on-off per 100 possessions (1996-97 on)
  scripts/inputs/mvp_shares.csv     MVP voting shares (validation only)

Only the columns the engine reads are kept. A file is replaced only if the
download parses and is at least as long as what is already committed, so a
bad fetch cannot shrink history. positions_pre1973.csv is historical and is
not refreshed.
"""
import csv
import io
import os
import sys
import urllib.request

BASE = 'https://raw.githubusercontent.com/sumitrodatta/bball-reference-datasets/master/Data/'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'inputs')

JOBS = [
    ('Team%20Summaries.csv', 'team_ratings.csv', ['season', 'abbreviation', 'w', 'l', 'mov', 'o_rtg', 'd_rtg'],
     lambda r: r['lg'] in ('NBA', 'BAA') and r['abbreviation'] not in ('NA', '')),
    ('Player%20Award%20Shares.csv', 'mvp_shares.csv', ['season', 'player', 'share', 'winner'],
     lambda r: r['award'] == 'nba mvp'),
    ('Player%20Play%20By%20Play.csv', 'on_off.csv', ['season', 'player', 'team', 'mp', 'net_plus_minus_per_100_poss'],
     lambda r: r['lg'] == 'NBA' and r['net_plus_minus_per_100_poss'] not in ('NA', '')),
]


def main():
    failed = 0
    for src, dst, cols, keep in JOBS:
        path = os.path.join(OUT, dst)
        try:
            with urllib.request.urlopen(BASE + src, timeout=60) as resp:
                text = resp.read().decode('utf-8')
            rows = [r for r in csv.DictReader(io.StringIO(text)) if keep(r)]
            have = sum(1 for _ in open(path, encoding='utf-8')) - 1 if os.path.exists(path) else 0
            if len(rows) < have:
                raise ValueError(f'{len(rows)} rows, fewer than the {have} already committed')
            with open(path, 'w', newline='', encoding='utf-8') as f:
                w = csv.writer(f)
                w.writerow(cols)
                for r in rows:
                    w.writerow([r[c] for c in cols])
            print(f'{dst}: {len(rows)} rows (was {have})')
        except Exception as e:  # noqa: BLE001
            failed += 1
            print(f'{dst}: not refreshed ({e})', file=sys.stderr)
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
