#!/usr/bin/env python3
"""Aggiunge a public/data/mining.json la signature radar e la dimensione dei gruppi di ogni roccia.

Per ogni luogo di estrazione (ores[].belts[]) scrive:
- sig: signature della roccia allo scanner (una roccia). Lo scanner somma le rocce di un gruppo: 2 rocce = 2 x sig.
- cl:  [probabilità del gruppo, rocce minime, rocce massime] dal preset di cluster del gioco. Manca quando
       i dati non lo indicano (luoghi letti dal file del pianeta, per ora solo Nyx I della 5.0 di prova).
Con probabilità < 1 la roccia di solito è da sola e solo a volte forma un gruppo (es. [0.25, 1, 2]: massimo x2).

Fonte: voidput/sc-gamedata-dumps, data/game-mining-spawns.json (signature e cluster per luogo e roccia).
Verificato il 12/12/2026: valori identici in 4.10.201.48085 (LIVE) e 5.0.204.47090 (PTU), tranne Nyx I che c'è solo nella 5.0.
Uso: python3 scripts/add-mining-signatures.py <percorso di game-mining-spawns.json>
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
        if cs:  # più voci per lo stesso luogo e roccia: vale il gruppo più grande
            c = max(cs, key=lambda c: (c['maxSize'], c['probability']))
            b['cl'] = [round(c['probability'], 3), c['minSize'], c['maxSize']]
        n += 1
d['signatureSource'] = ('Signature e gruppi di rocce dai dati del gioco (voidput/sc-gamedata-dumps, ' + src['_build'] +
    ', game-mining-spawns.json; uguali in 4.10 LIVE). Le liste «signatures» per minerale vengono da starvein.app, verse-base.com, '
    'obsidiansquad.org, citizen-starter-guide.com e grimhex.net.')
json.dump(d, open(R, 'w'), ensure_ascii=False, indent=1)
print(n, 'luoghi con signature;', miss, 'senza corrispondenza')
