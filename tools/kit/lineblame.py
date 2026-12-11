"""Per-line coverage breakdown using the frozen scorer v3 (instrumented copy, scorer file untouched).
    python tools/kit/lineblame.py <tag> <cand_dir> [<cand_dir2>]   -> per truth line: approach side offset pattern colour cov"""
import sys, re, json, types
from collections import defaultdict
SRC = __import__('os').environ.get('REBELSMITH_ROOT', __import__('os').path.abspath('..')) + '/roads-t2/tools/truth/score3.py'
s = open(SRC, encoding='utf8').read()
s = s.replace("if __name__ == '__main__':", "if False:")
s = s.replace("cv_ = cc['normal']; L['matched'] += int(cv_.mean() >= 0.5)",
              "cv_ = cc['normal']; L['matched'] += int(cv_.mean() >= 0.5); BLAME.append((o, 'solid', len(cv_), float(cv_.sum())))")
s = s.replace("L['runs'] += 1; L['matched'] += int(run_m > 0 and run_c >= 0.5 * run_m)",
              "L['runs'] += 1; L['matched'] += int(run_m > 0 and run_c >= 0.5 * run_m); BLAME.append((o, r['pattern'], run_m*0.1/STEP, run_c*0.1/STEP))")
m = types.ModuleType('s3'); m.__file__ = SRC; m.BLAME = []
sys.path.insert(0, SRC.rsplit('/', 1)[0])
exec(compile(s, SRC, 'exec'), m.__dict__)
tag = sys.argv[1]
res = {}
for d in sys.argv[2:]:
    m.BLAME.clear(); m.score(tag, d, d.rsplit('/', 2)[-2])
    agg = defaultdict(lambda: [0.0, 0.0]); per = {}
    for o, pat, n, c in m.BLAME:
        k = (o.get('approach', '?'), o.get('side', '?'))
        agg[k][0] += n; agg[k][1] += c
        p = per.setdefault(o['id'], [o.get('approach', '?'), o.get('side', '?'), o.get('offset_m'), o.get('colour'), o.get('pattern'), 0.0, 0.0])
        p[5] += n; p[6] += c
    res[d] = (agg, per)
keys = sorted(set(k for a, _ in res.values() for k in a), key=str)
print('approach/side'.ljust(26) + ''.join(f'{d.rsplit("/",2)[-2][:10]:>16}' for d in res))
for k in keys:
    print(f'{str(k):<26}' + ''.join(f'{a[k][1]*0.25 if k in a else 0:7.0f}/{a[k][0]*0.25 if k in a else 0:<6.0f}  ' for a, _ in res.values()))
if '--per' in sys.argv or True:
    ids = sorted(set(i for _, p in res.values() for i in p))
    print('\nid approach side offset colour pattern | cov per cand (%)')
    for i in ids:
        row = next(p[i] for _, p in res.values() if i in p)
        cs = [(p[i][6] / p[i][5] * 100 if i in p and p[i][5] else -1) for _, p in res.values()]
        print(f'{i} {row[0]:>8} {row[1]:>9} {row[2] if row[2] is not None else "":>7} {row[3]:>7} {row[4]:>14} | ' + ' '.join(f'{c:4.0f}' for c in cs) + f'  len {row[5]*0.25:.0f}')
