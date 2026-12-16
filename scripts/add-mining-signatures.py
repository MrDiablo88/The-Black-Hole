#!/usr/bin/env python3
"""Adds the scanner signature and cluster size of every rock to public/data/mining.json.

For every mining location (ores[].belts[]) it writes:
- sig: scanner signature of a single rock. The scanner adds up the rocks of a cluster: 2 rocks = 2 x sig.
- cl:  [cluster probability, min rocks, max rocks] from the game's cluster preset. Missing when the data
       does not provide it (locations read from the planet file, currently only Nyx I in the 5.0 test build).
With probability < 1 the rock is usually alone and only sometimes forms a cluster (e.g. [0.25, 1, 2]: up to x2).

Source: voidput/sc-gamedata-dumps, data/game-mining-spawns.json.
Usage: python3 scripts/add-mining-signatures.py <path to game-mining-spawns.json>
"""
import json, os, sys, collections

R = os.path.join(os.path.dirname(__file__), '..', 'public', 'data', 'mining.json')
src = json.load(open(sys.argv[1]))
locs = src['locations']
locs = list(locs.values()) if isinstance(locs, dict) else locs
by = collections.defaultdict(list)
for l in locs:
    for e in l.get('entries', []):
        if 'rock' in e: by[(l.get('place'), e['rock'])].append(e)

d = json.load(open(R))
n = miss = 0
for o in d['ores'].values():
    for b in o['belts']:
        E = by.get((b.get('place'), b['rock']))
        b.pop('sig', None); b.pop('cl', None)
        if not E: miss += 1; continue
        b['sig'] = E[0]['signature']
        cs = [e['cluster'] for e in E if e.get('cluster')]
        if cs:  # several entries for the same location and rock: keep the largest cluster
            c = max(cs, key=lambda c: (c['maxSize'], c['probability']))
            b['cl'] = [round(c['probability'], 3), c['minSize'], c['maxSize']]
        n += 1
d['signatureSource'] = ('Signature e gruppi di rocce dai dati del gioco (voidput/sc-gamedata-dumps, ' + src['_build'] +
    ', game-mining-spawns.json; uguali in 4.10 LIVE). Le liste «signatures» per minerale vengono da starvein.app, verse-base.com, '
    'obsidiansquad.org, citizen-starter-guide.com e grimhex.net. Aphorite, Dolivine e Beradom usano il valore del gioco.')
json.dump(d, open(R, 'w'), ensure_ascii=False, indent=1)
print(n, 'luoghi con signature;', miss, 'senza corrispondenza')
