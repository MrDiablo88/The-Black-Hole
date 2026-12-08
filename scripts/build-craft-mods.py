#!/usr/bin/env python3
"""Genera public/data/craft-mods.json: per ogni prodotto del Craft Planner i modificatori di qualità
completi di ogni slot e i valori base del componente, usati dalla "Qualità prevista".

Fonti
- public/data/blueprints.json conserva solo il primo segmento dei modificatori lineari (Q 0-500).
  Nei file originali di StarCitizenWiki/scunpacked-data (blueprints/<chiave>.json) i modificatori
  che arrivano a 1,0 a Q 500 proseguono con un secondo segmento simmetrico (Q 501-1000, da 1,0 a 2-q0):
  verificato il 05/12/2026 su tutti gli 83 prodotti (modificatori, fasce e quantità delle ricette).
- I Power Pips (linear_integer_additive) non sono in blueprints.json: le fasce sono riportate qui
  sotto in PIPS, lette una per una dai file di scunpacked-data.
- Valori base: public/data/components.json (hp e stats del componente con lo stesso nome); consumo quantum da FUEL.
Uso: python3 scripts/build-craft-mods.py
"""
import json, re, os
R = os.path.join(os.path.dirname(__file__), '..', 'public')
key = lambda s: re.sub('[^a-z0-9]', '', s.lower())
# fasce dei Power Pips (Voltage Regulator, Stator Cores) dai file scunpacked-data
A = [[0, 249, -2, -2], [250, 499, -1, -1], [500, 699, 0, 0], [700, 899, 1, 1], [900, 1000, 2, 2]]
B = [[0, 399, -1, -1], [400, 899, 0, 0], [900, 1000, 1, 1]]
C = [[0, 249, -3, -3], [250, 349, -2, -2], [350, 499, -1, -1], [500, 699, 0, 0], [700, 799, 1, 1], [800, 899, 2, 2], [900, 1000, 3, 3]]
PIPS = {'js300': (A, B), 'js400': (A, A), 'fulgur': (A, A), 'js500': (C, A), 'quadracellmx': (C, A), 'lotus': (A, A),
        'fierellcascade': (B, B), 'bolide': (A, B), 'gammamax': (A, B), 'ionburst': (B, B), 'ionsurge': (A, B),
        'ionsurgepro': (A, A), 'newdawn': (A, A)}
# consumo quantum a precisione piena: components.json lo arrotonda a 4 decimali (Colossus 0,0055 invece di 0,005488).
# Valori uguali in scunpacked-data 4.10.3 LIVE (ship-items.json) e sc-gamedata-dumps 5.0.204 PTU, letti l'08/12/2026.
FUEL = {'bolt': 0.01962, 'ts2': 0.14168, 'siren': 0.02058, 'spectre': 0.01862, 'spicule': 0.02071, 'balandin': 0.13524,
        'colossus': 0.005488, 'huracan': 0.006104, 'agni': 0.036064}
# scudi: il database è la 5.0 PTU, ma in LIVE (scunpacked-data 4.10.3 e sc-gamedata-dumps 4.10.201.48085) lo scudo base è diverso.
# nome -> (valore del database, valore LIVE); il sito lo dice sotto la tabella. Da togliere quando la 5.0 diventa LIVE.
SHIELD_LIVE = {'fr86': (126720, 105600), 'guardian': (2527, 2160), 'obscura': (7181, 7480), 'barbican': (86400, 72000),
               'forcewall': (3707, 3168), 'palisade': (2527, 2160), 'fullblock': (126720, 105600), '5sarhada': (3510, 3000),
               '5machimalli': (9600, 10000), '6makozane': (9600, 10000), '7malorica': (9600, 10000), '5caakura': (120000, 100000),
               '6cabila': (120000, 100000), '7canargun': (120000, 100000), '6saarbiter': (3510, 3000), '7saconcord': (3510, 3000)}
LIVE_VER = '4.10.3'
# nome del modificatore nel blueprint -> chiave di gioco
MK = {'Integrity': 'health_maxhealth', 'Quantum Speed': 'quantum_speed', 'Quantum Fuel Burn': 'quantum_fuelrequirement',
      'Max. Shield Strength': 'shield_maxhealth', 'Coolant Rating': 'itemresource_coolantgeneration',
      'Min. Assist Distance': 'radar_minaimassistdistance', 'Max. Assist Distance': 'radar_maxaimassistdistance',
      'Fire Rate': 'weapon_firerate', 'Impact Force': 'weapon_damage', 'Recoil Handling': 'weapon_recoil_handling',
      'Recoil Kick': 'weapon_recoil_kick', 'Recoil Smoothness': 'weapon_recoil_smoothness',
      'Damage Mitigation': 'armor_damagemitigation', 'Max Temp': 'armor_temperaturemax', 'Min Temp': 'armor_temperaturemin',
      'Power Pips': 'itemresource_powergeneration'}
# chiave di gioco -> valore base nel componente
BASE = {'health_maxhealth': lambda d: d.get('hp'), 'itemresource_powergeneration': lambda d: d['stats'].get('powerOutput'),
        'quantum_speed': lambda d: d['stats'].get('driveSpeed'), 'quantum_fuelrequirement': lambda d: d['stats'].get('quantumFuelRequirement'),
        'shield_maxhealth': lambda d: d['stats'].get('MaxShieldHealth'), 'itemresource_coolantgeneration': lambda d: d['stats'].get('coolantOutput')}

cat = json.load(open(os.path.join(R, 'catalog.json')))['c']
bi = json.load(open(os.path.join(R, 'data', 'blueprints-index.json')))
bd = json.load(open(os.path.join(R, 'data', 'blueprints.json')))
ci = json.load(open(os.path.join(R, 'data', 'components-index.json')))['items']
cd = json.load(open(os.path.join(R, 'data', 'components.json')))
bpk, cpk = {}, {}
for b in bi: bpk.setdefault(key(b[1]), []).append(b[0])
for c in ci: cpk.setdefault(key(c[1]), c[0])

def segs(m):
    q0, q1 = m.get('q0'), m.get('q1')
    if q0 is None: return None
    if q1 == 1 and q0 != 1: return [[0, 500, q0, 1], [501, 1000, 1, round(2 - q0, 4)]]
    return [[0, 1000, q0, q1]]

out, miss = {}, []
for r in cat:
    k = key(r[0]); ids = bpk.get(k)
    if not ids: miss.append(r[0]); continue
    # più blueprint con lo stesso nome (es. BroadSpec S2 e S3): vale quello con materiali e quantità della ricetta
    same = lambda i: [[x['c'][0]['name'], x['c'][0]['q']] for x in bd[i]['tiers'][0]['req']['c'] if x.get('c')] == [list(x) for x in r[6]]
    i = next((i for i in ids if same(i)), ids[0])
    slots = bd[i]['tiers'][0]['req']['c']; pip = PIPS.get(k); s = []
    for j, sl in enumerate(slots):
        ms = []
        for m in sl.get('mods', []):
            g = MK.get(m['name'], m['name'])
            if g == 'itemresource_powergeneration':
                if not pip: continue
                ms.append([g, 'add', pip[0] if sl.get('g') == 'Voltage Regulator' else pip[1]])
            else:
                sg = segs(m)
                if sg: ms.append([g, 'linear', sg])
        s.append({'g': sl.get('g') or 'Slot %d' % (j + 1), 'm': ms})
    e = {'s': s, 'b': {}}
    d = cd.get(cpk.get(k))
    if d:
        for g in dict.fromkeys(x[0] for sl in s for x in sl['m']):  # ordine stabile: stesso file a ogni rigenerazione
            v = BASE.get(g, lambda d: None)(d)
            # il valore preciso vale solo finché coincide, arrotondato, con quello del database: se il gioco cambia torna il database
            if g == 'quantum_fuelrequirement' and v is not None and k in FUEL and abs(FUEL[k] - v) <= 5e-5 + 1e-12: v = FUEL[k]
            if v is not None: e['b'][g] = v
    sh = SHIELD_LIVE.get(k)
    if sh and e['b'].get('shield_maxhealth') == sh[0]: e['live'] = {'v': LIVE_VER, 'shield_maxhealth': sh[1]}
    out[k] = e
json.dump({'v': 1, 'fonte': 'StarCitizenWiki/scunpacked-data (blueprints) e components.json', 'p': out},
          open(os.path.join(R, 'data', 'craft-mods.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'prodotti;', 'senza blueprint:', miss)
