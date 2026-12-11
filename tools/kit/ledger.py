"""Witness ledger for one build: every chosen piece with the witnesses that chose it, the pieces the grammar replaced,
and the per-approach outcome against the frozen truth (and a reference candidate).
    python tools/kit/ledger.py <place> <tag> [<ref_cand_dir>] > tools/kit/ledger/<place>-<tag>.md"""
import sys, json, re, subprocess
RS = __import__('os').environ.get('REBELSMITH_ROOT', __import__('os').path.abspath('..'))  # the folder that holds the worktrees
ROOT=RS+'/roads-k1'
TAG={'nwblvd':'nwblvd@2025','basslake-nw':'basslake-nw@2025','zachary':'zachary@2022','larch':'larch@2025'}
place,tag=sys.argv[1:3];ref=sys.argv[3] if len(sys.argv)>3 else None
d=f'{ROOT}/work/k1/{place}/{tag}'
txt=open(f'{d}/plan.txt',encoding='utf8').read().splitlines()
sc=json.load(open(f'{d}/score3.json'))
h=sc['headline'];L=sc['types']['lines']
print(f'# Witness ledger: {place} {tag}\n')
print(f"Score (v3, labels {sc['labels']}): lines {h['lines_normal']*100:.0f}% (loose {h['lines_loose']*100:.0f}%), dash {L['dash_instances_matched']}/{L['dashes']} (score {h['dash_score']*100:.0f}%), extras {h['extras_m2']:.0f} m2, violations {h['violations_union_m2']:.1f} m2\n")
print('## Chosen pieces (station-solved, then refit / refined)\n')
print('Witnesses: kind and lane topology from the per-station Viterbi over LiDAR kerbs/ridges, paint peaks and the OSM/HPMS prior; '
      'raised-median faces from the LiDAR ridge pair (`faces`); widths snapped to the standards grid.\n')
print('```')
for l in txt:
    if (l.startswith('n:') and ' rms ' in l) or re.match(r'^ +\d+-\d+ ',l): print(l)
print('```\n')
print('## Junction pieces\n')
print('```')
for l in txt:
    if l.startswith('slip '): print(l)
print('```\n')
print('## Grammar decisions (pieces replaced or re-read)\n')
dec=[l for l in txt if 'took the separator' in l or 'opening' in l or 'nose' in l]
print('\n'.join('- '+l.strip() for l in dec) if dec else '- none')
if ref:
    out=subprocess.run([sys.executable,f'{ROOT}/tools/kit/lineblame.py',TAG[place],ref,f'{d}/cand'],capture_output=True,text=True).stdout
    print('\n## Outcome per approach (truth line metres covered: reference | this build)\n')
    print('```');print(out.split('\nid ')[0].strip());print('```')
    rows=[]
    for l in out.splitlines():
        if '|' in l and l.startswith('L'):
            a,b=l.split('|');c=b.split();rows.append(((float(c[0])-float(c[1]))*float(c[3])/100,l))
    print('\n## Largest losses against the reference\n\n```')
    for r in sorted(rows,reverse=True)[:10]: print(f'{r[0]:6.1f} {r[1]}')
    print('```')
