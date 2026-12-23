# Regenerate with: python scripts/films/delayed.py projects/delayed
# Writes scene.yaml for "Delayed" (Menace vs Mara). Shotline shapes only: no models, no other 3D program.
# This file only works out where hands and feet go, so grabs, steps and hits line up. Shotline draws everything.
import math, random, sys, os, json
OUT = sys.argv[1]; FPS = 24; random.seed(4)
# ---------- small vector / rotation kit ----------
def add(a, b): return [a[i] + b[i] for i in range(3)]
def sub(a, b): return [a[i] - b[i] for i in range(3)]
def mul(a, k): return [x * k for x in a]
def dot(a, b): return sum(a[i] * b[i] for i in range(3))
def cross(a, b): return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]
def ln(a): return math.sqrt(dot(a, a))
def norm(a): n = ln(a) or 1; return mul(a, 1 / n)
def lerp(a, b, q): return [a[i] + (b[i] - a[i]) * q for i in range(3)] if isinstance(a, (list, tuple)) else a + (b - a) * q
def mm(A, B): return [[sum(A[i][k] * B[k][j] for k in range(3)) for j in range(3)] for i in range(3)]
def mv(A, p): return [sum(A[i][k] * p[k] for k in range(3)) for i in range(3)]
def tr(A): return [[A[j][i] for j in range(3)] for i in range(3)]
def Rx(d): c, s = math.cos(math.radians(d)), math.sin(math.radians(d)); return [[1,0,0],[0,c,-s],[0,s,c]]
def Ry(d): c, s = math.cos(math.radians(d)), math.sin(math.radians(d)); return [[c,0,s],[0,1,0],[-s,0,c]]
def Rz(d): c, s = math.cos(math.radians(d)), math.sin(math.radians(d)); return [[c,-s,0],[s,c,0],[0,0,1]]
def E(r): return mm(Rx(r[0]), mm(Ry(r[1]), Rz(r[2])))
def euler(M):
    y = math.asin(max(-1, min(1, M[0][2])))
    return [math.degrees(math.atan2(-M[1][2], M[2][2])), math.degrees(y), math.degrees(math.atan2(-M[0][1], M[0][0]))]
def near(r, p):  # the same turn written so it stays closest to the previous one
    if p is None: return r
    best = None
    for c in (r, [r[0] + 180, 180 - r[1], r[2] + 180]):
        c = [c[i] + 360 * round((p[i] - c[i]) / 360) for i in range(3)]
        d = sum(abs(c[i] - p[i]) for i in range(3))
        if best is None or d < best[0]: best = (d, c)
    return best[1]
ease = lambda q: q * q * (3 - 2 * q)
# ---------- the two bodies ----------
SPEC = {'menace': dict(s=1.03, sh=.225, a=.29, b=.27, hip=.105, th=.45, sn=.44),
        'mara':   dict(s=.97,  sh=.185, a=.28, b=.26, hip=.09,  th=.45, sn=.44)}
SEG = {'menace': [], 'mara': []}
BASE = dict(x=0, z=0, y=0, yaw=0, h=.9, hz=0, p=[0, 0, 0], sp=[6, 0, 0], LH=('b', .3, -.05, .08), RH=('b', -.3, -.05, .08),
            LF=('l', .13, .09, .05), RF=('l', -.13, .09, -.03), look=None, cape=0, lift=1)
GUARD = dict(LH=('b', .13, .46, .36), RH=('b', -.12, .42, .30), LF=('l', .12, .09, .24), RF=('l', -.15, .09, -.22), h=.86, sp=[12, 0, 0])
def play(who, t0, t1, *keys):
    ks, cur = [], dict(BASE)
    for t, d in keys: cur = {**cur, **d}; ks.append((t, cur))
    SEG[who].append((t0, t1, ks))
def frame(who, k):
    s = SPEC[who]['s']; R0 = Ry(k['yaw']); O = [k['x'], k['y'], k['z']]
    Rp = mm(R0, E(k['p'])); P = add(O, mv(R0, mul([0, k['h'], k['hz']], s)))
    return s, R0, O, Rp, P, mm(Rp, E(k['sp']))
def resolve(who, k, tgt):
    s, R0, O, Rp, P, Rt = frame(who, k); v = list(tgt[1:])
    return v if tgt[0] == 'w' else add(O, mv(R0, mul(v, s))) if tgt[0] == 'l' else add(P, mv(Rt, mul(v, s)))
def ik(S, T, a, b, pole, Rpar, knee):
    d = sub(T, S); L = max(abs(a - b) + .02, min(ln(d), (a + b) * .992)); d = norm(d)
    p = norm(sub(pole, mul(d, dot(pole, d))))
    ca = max(-1, min(1, (a*a + L*L - b*b) / (2*a*L))); u = add(mul(d, ca), mul(p, math.sqrt(1 - ca*ca)))
    low = norm(sub(mul(d, L), mul(u, a))); c = max(-1, min(1, dot(u, low))); th = math.acos(c)
    Y = mul(u, -1); Z = norm(add(low, mul(Y, c))) if not knee else norm(sub(mul(u, c), low)); X = cross(Y, Z)
    M = [[X[i], Y[i], Z[i]] for i in range(3)]; ang = math.degrees(th) * (1 if knee else -1)
    return mm(tr(Rpar), M), ang, mm(M, Rx(ang))
TR = {}
def rec(name, t, prop, v): TR.setdefault(name, {}).setdefault(prop, []).append((round(t, 4), v))
def slope(ts, vs, i):
    n = len(ts)
    if i == 0 or i == n - 1: return 0.0
    h0, h1 = ts[i] - ts[i-1], ts[i+1] - ts[i]
    if h0 <= 0 or h1 <= 0: return 0.0
    d0, d1 = (vs[i] - vs[i-1]) / h0, (vs[i+1] - vs[i]) / h1
    if d0 * d1 <= 0: return 0.0
    return 3 * (h0 + h1) / ((2*h1 + h0) / d0 + (h1 + 2*h0) / d1)
def curve(ts, vs, i, t):  # vs: values at keys, flowing and never overshooting
    if i >= len(ts) - 1 or t <= ts[0]: return vs[min(i, len(ts) - 1)] if t > ts[0] else vs[0]
    if isinstance(vs[0], (list, tuple)): return [curve(ts, [v[n] for v in vs], i, t) for n in range(3)]
    h = ts[i+1] - ts[i]; q = (t - ts[i]) / h; m0, m1 = slope(ts, vs, i), slope(ts, vs, i + 1)
    return (1+2*q)*(1-q)**2*vs[i] + q*(1-q)**2*h*m0 + q*q*(3-2*q)*vs[i+1] + q*q*(q-1)*h*m1
POS = {}  # where each head is, for the cameras
GRIP = {}  # where each hand is, for things they hold
NUM = ('x','z','y','yaw','h','hz','p','sp','cape')
def bake(who):
    sp = SPEC[who]
    for t0, t1, ks in sorted(SEG[who], key=lambda g: g[0]):
        ts = [t0 + i / 12 for i in range(int(round((t1 - t0) * 12)))] + [t1 - 1 / 24]; last = {}; T_ = [k[0] for k in ks]
        for t in ts:
            i = max([0] + [j for j in range(len(ks)) if ks[j][0] <= t + 1e-6])
            lo = max(0, i - 1); hi = min(len(ks), i + 3); W = ks[lo:hi]; wt = T_[lo:hi]; wi = i - lo
            k = {n: (curve(T_, [q[1][n] for q in ks], i, t) if n in NUM else ks[i][1][n]) for n in BASE}
            k['sp'] = [k['sp'][0] + .9 * math.sin(t * 2.6 + (who == 'mara')), k['sp'][1], k['sp'][2]]  # breathing
            s, R0, O, Rp, P, Rt = frame(who, k)
            if abs(t*12-round(t*12))<1e-6: POS[(who, round(t*12))] = add(P, mv(Rt, mul([0, .725, .03], s)))
            aim = lambda nm: curve(wt, [resolve(who, k, q[1][nm]) for q in W], wi, t)
            def put(j, M):
                e = near(euler(M), last.get(j)); last[j] = e; rec(f'{who}-{j}', t, 'rotation', e)
            rec(who, t, 'at', O); rec(who, t, 'rotation', [0, k['yaw'], 0])
            rec(f'{who}-pelvis', t, 'at', [0, k['h'], k['hz']]); rec(f'{who}-pelvis', t, 'rotation', k['p']); rec(f'{who}-torso', t, 'rotation', k['sp'])
            if who == 'mara': rec('mara-cape', t, 'rotation', [k['cape'] + 1.5 * math.sin(t * 3.1), 0, 1.2 * math.sin(t * 2.3)])
            for side, sx in (('l', 1), ('r', -1)):
                n = side.upper()
                S = add(P, mv(Rt, mul([sx * sp['sh'], .49, 0], s))); T = aim(n + 'H')
                M, a, Wf = ik(S, T, sp['a']*s, sp['b']*s, mv(Rt, norm([sx*.55, -.8, -.5])), Rt, False)
                GRIP.setdefault((who, side), []).append((t, add(S, add(mv(mm(Rt, M), [0, -sp['a']*s, 0]), mv(Wf, [0, -(sp['b'] + .1)*s, 0])))))
                put(f'arm-{side}', M); rec(f'{who}-fore-{side}', t, 'rotation', [a, 0, 0])
                H = add(P, mv(Rp, mul([sx * sp['hip'], -.02, 0], s))); T = aim(n + 'F')
                if i + 1 < len(ks) and ks[i][1][n+'F'][0] != 'b' and k['lift']:
                    A, B = resolve(who, ks[i][1], ks[i][1][n+'F']), resolve(who, ks[i+1][1], ks[i+1][1][n+'F']); step = math.hypot(A[0]-B[0], A[2]-B[2])
                    if step > .1: T[1] += min(.14, step * .2) * math.sin(math.pi * (t - T_[i]) / (T_[i+1] - T_[i]))
                M, a, Wd = ik(H, T, sp['th']*s, sp['sn']*s, mv(Rp, norm([sx*.12, .15, 1])), Rp, True)
                put(f'leg-{side}', M); rec(f'{who}-shin-{side}', t, 'rotation', [a, 0, 0])
                put(f'foot-{side}', [[1,0,0],[0,1,0],[0,0,1]] if abs((k['p'][0] + 180) % 360 - 180) > 45 else mm(tr(Wd), R0))
            y = p = 0
            HP = add(P, mv(Rt, mul([0, .72, 0], s)))
            L_ = [resolve(who, k, q[1]['look'] or ('b', 0, .72, 3)) for q in W]; d = mv(tr(Rt), norm(sub(curve(wt, L_, wi, t), HP)))
            y = max(-65, min(65, math.degrees(math.atan2(d[0], d[2])))); p = max(-38, min(38, -math.degrees(math.asin(max(-1, min(1, d[1]))))))
            put('head', mm(Ry(y), Rx(p)))
def prune(ks, tol, eased):
    out, i = [ks[0]], 0
    while i < len(ks) - 1:
        j = i + 1
        while j + 1 < len(ks) and j - i < 40:
            c = j + 1; ok = ks[c][0] - ks[i][0] > 0
            for m in range(i + 1, c):
                q = (ks[m][0] - ks[i][0]) / (ks[c][0] - ks[i][0]); q = ease(q) if eased else q
                if max(abs(lerp(ks[i][1], ks[c][1], q)[n] - ks[m][1][n]) for n in range(3)) > tol: ok = False; break
            if not ok: break
            j = c
        out.append(ks[j]); i = j
    return out
def rn(v): return round(v, 5) if abs(v) < 1 else round(v, 3)
def path(name):
    m = {}
    for prop, ks in TR.get(name, {}).items():
        for t, v in prune(ks, .004 if prop == 'at' else .5, prop != 'at'): m.setdefault(t, {})[prop] = v
    return {'path': [{'t': t, **m[t]} for t in sorted(m)]}
def on(*ks): return {'path': [{'t': t, 'scale': s} for t, s in ks]}   # grow / shrink / blink
def flow(v):
    if isinstance(v, dict): return '{' + ', '.join(f'{k}: {flow(x)}' for k, x in v.items()) + '}'
    if isinstance(v, (list, tuple)): return '[' + ', '.join(flow(x) for x in v) + ']'
    if isinstance(v, bool): return 'true' if v else 'false'
    return json.dumps(v) if isinstance(v, str) and v.startswith('#') else str(rn(v) if isinstance(v, float) else v)
def emit(o, ind, L):
    pad = ' ' * ind
    if 'children' not in o: L.append(f'{pad}- {flow(o)}'); return
    L.append(f'{pad}- id: {o["id"]}'); L += [f'{pad}  {k}: {flow(v)}' for k, v in o.items() if k not in ('id', 'children')]
    L.append(f'{pad}  children:'); [emit(c, ind + 4, L) for c in o['children']]
N = [0]
def sh(shape, pos=(0, 0, 0), color='#222222', id=None, **k):
    N[0] += 1; return {'id': id or f'p{N[0]}', 'shape': shape, 'position': list(pos), **k, 'color': color}
def grp(id, pos, kids, **k): return {'id': id, 'shape': 'group', 'position': list(pos), **k, 'children': kids}
def joint(id, pos, kids):
    return grp(id, pos, kids, animate=path(id))
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'delayed_fight.py'), encoding='utf-8').read())
