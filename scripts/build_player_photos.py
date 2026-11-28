#!/usr/bin/env python3
"""
Build public/data/player_photos.json: one free-licence photo per player, where
a usable one exists, with the credit the licence requires.

Source: each player's main image on Wikidata (property P18), hosted on
Wikimedia Commons. Players are matched by Basketball-Reference player ID
(Wikidata P2685), taken from the public bball-reference-datasets "Player
Totals" file, so a name clash cannot attach the wrong person's photo.

A photo is used only if it is a JPEG or PNG at least MIN_SIDE pixels on its
shorter side. scripts/inputs/photo_overrides.json can replace or remove a
player's photo by hand: {"Player Name": "Commons file name.jpg"} or
{"Player Name": null}.

Run by hand when you want to refresh photos (it needs wikidata.org and
commons.wikimedia.org):  python3 scripts/build_player_photos.py
"""
import csv
import hashlib
import html
import io
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import reign3_compute as R  # noqa: E402

UA = {'User-Agent': 'reign-photo-builder/1.0 (static site build script)'}
TOTALS = 'https://raw.githubusercontent.com/sumitrodatta/bball-reference-datasets/master/Data/Player%20Totals.csv'
MIN_SIDE = 300
OVERRIDES = os.path.join(R.INPUTS, 'photo_overrides.json')
OUT = os.path.join(R.DATA, 'player_photos.json')


def fetch(url, data=None, tries=4):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data=data, headers=UA), timeout=120) as r:
                return r.read().decode('utf-8')
        except Exception as e:  # noqa: BLE001
            err = e
            time.sleep(4 * (i + 1))
    raise err


def player_ids():
    """site player name -> Basketball-Reference id, via (name, season)."""
    ids = defaultdict(Counter)
    for r in csv.DictReader(io.StringIO(fetch(TOTALS))):
        if r['lg'] in ('NBA', 'BAA'):
            ids[(R.norm_name(r['player']), int(r['season']) - 1)][r['player_id']] += 1
    out = defaultdict(Counter)
    for r in R.load_rows():
        c = ids.get((R.norm_name(r['name']), r['year']))
        if c and len(c) == 1:
            out[r['name']][next(iter(c))] += 1
    return {n: c.most_common(1)[0][0] for n, c in out.items()}


def wikidata_images():
    """Basketball-Reference id -> Commons file name of the main image."""
    q = 'SELECT ?b ?image WHERE { ?i wdt:P2685 ?b ; wdt:P18 ?image }'
    d = json.loads(fetch('https://query.wikidata.org/sparql', urllib.parse.urlencode({'query': q, 'format': 'json'}).encode()))
    out = {}
    for b in d['results']['bindings']:
        name = urllib.parse.unquote(b['image']['value'].rsplit('/', 1)[1]).replace('_', ' ')
        out.setdefault(b['b']['value'].split('/')[-1], name)
    return out


def clean(text, limit=70):
    text = re.sub(r'<[^>]+>', '', text or '')
    text = re.sub(r'\s+', ' ', html.unescape(text)).strip()
    half = len(text) // 2
    if half and len(text) % 2 == 0 and text[:half] == text[half:]:   # Commons often repeats 'Unknown author'
        text = text[:half]
    return text if len(text) <= limit else text[:limit - 1].rstrip() + '…'


def commons_info(files):
    info = {}
    files = sorted(set(files))
    for i in range(0, len(files), 50):
        batch = files[i:i + 50]
        data = urllib.parse.urlencode({
            'action': 'query', 'format': 'json', 'prop': 'imageinfo', 'iiprop': 'size|mime|extmetadata',
            'iiextmetadatafilter': 'LicenseShortName|LicenseUrl|Artist',
            'titles': '|'.join('File:' + f for f in batch)}).encode()
        d = json.loads(fetch('https://commons.wikimedia.org/w/api.php', data))
        back = {n['to']: n['from'] for n in d['query'].get('normalized', [])}
        for p in d['query']['pages'].values():
            ii = (p.get('imageinfo') or [None])[0]
            if not ii:
                continue
            em = ii.get('extmetadata', {})
            info[back.get(p['title'], p['title'])[5:]] = {
                'w': ii.get('width'), 'h': ii.get('height'), 'mime': ii.get('mime'),
                'license': clean(em.get('LicenseShortName', {}).get('value'), 40),
                'license_url': em.get('LicenseUrl', {}).get('value') or '',
                'artist': clean(em.get('Artist', {}).get('value'))}
        time.sleep(0.4)
    return info


def main():
    ids = player_ids()
    images = wikidata_images()
    overrides = json.load(open(OVERRIDES, encoding='utf-8')) if os.path.exists(OVERRIDES) else {}
    chosen = {}
    for name, pid in ids.items():
        if pid in images:
            chosen[name] = images[pid]
    for name, f in overrides.items():
        if f is None:
            chosen.pop(name, None)
        else:
            chosen[name] = f
    info = commons_info(chosen.values())
    out = {}
    for name, f in sorted(chosen.items()):
        m = info.get(f)
        if not m or m['mime'] not in ('image/jpeg', 'image/png') or min(m['w'] or 0, m['h'] or 0) < MIN_SIDE:
            continue
        pd = bool(re.search(r'public domain|^PD|^CC0', m['license'] or '', re.I))
        # Commons stores a file under the first hex digits of the MD5 of its
        # name (spaces as underscores); the site builds image URLs from that.
        digest = hashlib.md5(f.replace(' ', '_').encode('utf-8')).hexdigest()
        # [file, author, licence, licence url, 1 if public domain, storage path, width]
        out[name] = [f, m['artist'] or 'Unknown author', m['license'] or 'See file page', m['license_url'],
                     1 if pd else 0, f'{digest[0]}/{digest[:2]}', m['w']]
    json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'{len(out)} players with a photo ({len(ids)} matched to an id, {len(chosen)} with any image); '
          f'{sum(1 for v in out.values() if v[4])} public domain; wrote {os.path.relpath(OUT)}')


if __name__ == '__main__':
    main()
