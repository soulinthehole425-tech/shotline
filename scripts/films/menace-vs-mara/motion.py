# The motion system: key poses in, joint rotations out. Hands and feet are aimed at places (or at the other fighter),
# and the elbows and knees are solved to reach them, so feet stay planted and hits land where they should.
import numpy as np
from math import *
FPS = 24
TM = [lambda t: t]                                       # which part of the film the times being written belong to
def Rx(a): c, s = cos(radians(a)), sin(radians(a)); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def Ry(a): c, s = cos(radians(a)), sin(radians(a)); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def Rz(a): c, s = cos(radians(a)), sin(radians(a)); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
unit = lambda v: v / max(1e-9, np.linalg.norm(v))
ss = lambda x: (lambda q: q * q * (3 - 2 * q))(min(1, max(0, x)))
def quat(m):
    t = np.trace(m)
    if t > 0: s = sqrt(t + 1) * 2; q = [(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, s / 4]
    else:
        i = int(np.argmax(np.diag(m))); j, k = (i + 1) % 3, (i + 2) % 3; s = sqrt(max(1e-12, 1 + m[i, i] - m[j, j] - m[k, k])) * 2
        q = [0] * 4; q[i] = s / 4; q[j] = (m[j, i] + m[i, j]) / s; q[k] = (m[k, i] + m[i, k]) / s; q[3] = (m[k, j] - m[j, k]) / s
    return np.array(q)
SC = ['px', 'py', 'pz', 'yaw', 'pitch', 'roll', 'bend', 'tw', 'side', 'nod', 'turn', 'look', 'fr', 'fl', 'open']
LI = ['rh', 'lh', 'rf', 'lf']

class Fighter:
    def __init__(s, info, sc):
        s.b = {b[0]: np.array(b[2]) for b in info['bones']}; s.par = {b[0]: b[1] for b in info['bones']}; s.sc = sc
        s.keys = {k: [] for k in SC + LI}; s.lunge = []; s.info = info
        L = lambda a, b: np.linalg.norm(s.b[a] - s.b[b])
        s.arm = L('ArmR', 'ElR'), L('ElR', 'HandR'); s.leg = L('LegR', 'KneeR'), L('KneeR', 'FootR'); s.ank = s.b['FootR'][1]
    def K(s, t, e='', **k):
        """One key. p=(x,y,z) hips; hands/feet: ('c',x,y,z) from the chest, ('b',..) from the hips, ('w',..) in the world, ('o',point,back,dx,dy,dz) on the other fighter."""
        t = TM[0](t)
        if 'p' in k: p = k.pop('p'); k.update(px=p[0], py=p[1], pz=p[2])
        for n, v in k.items(): s.keys[n].append((t, v, e))
    def compile(s):
        for n in s.keys: s.keys[n].sort(key=lambda q: q[0])
        s.slope = {}
        for n in SC:
            q = s.keys[n]; m = [0.0] * len(q)
            for i in range(1, len(q) - 1):
                h0, h1 = q[i][0] - q[i - 1][0], q[i + 1][0] - q[i][0]
                if min(h0, h1) <= 1e-6: continue
                d0, d1 = (q[i][1] - q[i - 1][1]) / h0, (q[i + 1][1] - q[i][1]) / h1
                if d0 * d1 > 0: w1, w2 = 2 * h1 + h0, h1 + 2 * h0; m[i] = (w1 + w2) / (w1 / d0 + w2 / d1)
            s.slope[n] = m
    def seg(s, n, t):
        q = s.keys[n]
        if not q: return None
        if t <= q[0][0]: return q[0], q[0], 0, 0
        for i in range(len(q) - 1):
            if q[i][0] <= t < q[i + 1][0]: return q[i], q[i + 1], (t - q[i][0]) / (q[i + 1][0] - q[i][0]), i
        return q[-1], q[-1], 0, len(q) - 1
    def val(s, n, t, d=0.0):
        r = s.seg(n, t)
        if r is None: return d
        a, b, f, i = r
        if a is b: return a[1]
        if 'hit' in b[2]: return a[1] + (b[1] - a[1]) * f ** 2.1
        if 'lin' in b[2]: return a[1] + (b[1] - a[1]) * f
        if 'out' in b[2]: return a[1] + (b[1] - a[1]) * (1 - (1 - f) ** 2.2)
        h = b[0] - a[0]; m0, m1 = s.slope[n][i] * h, s.slope[n][i + 1] * h
        return (2 * f ** 3 - 3 * f ** 2 + 1) * a[1] + (f ** 3 - 2 * f ** 2 + f) * m0 + (3 * f ** 2 - 2 * f ** 3) * b[1] + (f ** 3 - f ** 2) * m1
    def solve(s, t, opp, ground):
        v = {n: s.val(n, t) for n in SC}; b = s.b; R, P = {}, {}
        H = Ry(v['yaw']) @ Rx(v['pitch']) @ Rz(v['roll']); R['Hips'] = H; P['Hips'] = np.array([v['px'], v['py'], v['pz']]) + sum((w * (ss((t - h + .16) / .16) if t < h else 1 - ss((t - h - .04) / .22)) for h, w in s.lunge if h - .16 < t < h + .26), np.zeros(3))
        half = Rx(v['bend'] / 2) @ Ry(v['tw'] / 2) @ Rz(v['side'] / 2)
        R['Spine'] = H @ half; P['Spine'] = P['Hips'] + H @ (b['Spine'] - b['Hips'])
        R['Chest'] = R['Spine'] @ half; P['Chest'] = P['Spine'] + R['Spine'] @ (b['Chest'] - b['Spine'])
        P['Head'] = P['Chest'] + R['Chest'] @ (b['Head'] - b['Chest'])
        nod, turn = v['nod'], v['turn']
        if opp is not None and v['look'] > 0:
            d = R['Chest'].T @ unit(point(opp, 'face') - (P['Head'] + R['Chest'] @ np.array([0, .13, 0]))); yw = degrees(atan2(d[0], d[2])); pt = -degrees(asin(max(-1, min(1, d[1]))))
            back = 1 - ss((abs(yw) - 85) / 50); k = v['look'] * back
            turn += k * max(-65, min(65, yw)); nod += k * max(-42, min(38, pt))
        R['Head'] = R['Chest'] @ Ry(turn) @ Rx(nod)
        fwd = unit(np.array([H[0, 2], 0, H[2, 2]]) + 1e-9)
        def place(spec, foot):
            k = spec[0]
            if k == 'c': return P['Chest'] + R['Chest'] @ np.array(spec[1:4]) * s.sc
            if k == 'b': return P['Hips'] + H @ np.array(spec[1:4]) * s.sc
            if k == 'w': return np.array(spec[1:4], float)
            if k == 'o':
                q = point(opp, spec[1]) if opp is not None else P['Hips'] + fwd * .8 + np.array([0, .4, 0]); d = q - P['Hips']; d[1] = 0; d = unit(d); side = np.array([d[2], 0, -d[0]])
                return q - d * spec[2] + (side * spec[3] + np.array([0, spec[4], 0]) if len(spec) > 3 else 0)
        def limb(n, foot):
            r = s.seg(n, t); a, c, f, _ = r
            A = place(a[1], foot)
            if a is c: return A
            C = place(c[1], foot); u = f ** 2.1 if 'hit' in c[2] else 1 - (1 - f) ** 2.2 if 'out' in c[2] else ss(f); q = A + (C - A) * u
            if foot and a[1][0] == 'w' == c[1][0]:
                d = np.linalg.norm((C - A)[[0, 2]])
                if d > .1 and abs(C[1] - A[1]) < .05: q[1] += min(.17, .22 * d + .02) * sin(pi * u)
            if not foot and a[1][0] == 'c' == c[1][0] and 'arc' in c[2]: q = q + R['Chest'] @ np.array([(-1 if n == 'rh' else 1) * .16 * sin(pi * u), 0, 0])
            return q
        def ik(p, q, la, lb, pole, sgn):
            d = q - p; D = np.linalg.norm(d); D2 = min(D, (la + lb) * .998); D2 = max(D2, abs(la - lb) + .06); u = unit(d); q = p + u * D2
            w = pole - u * (pole @ u)
            w = unit(w) if np.linalg.norm(w) > 1e-4 else unit(np.cross(u, [1, 0, .01]))
            c = (la * la + D2 * D2 - lb * lb) / (2 * la * D2); m = p + u * la * c + w * la * sqrt(max(0, 1 - c * c))
            def frame(a, z):
                y = -unit(a); z = z - y * (z @ y); z = unit(z); return np.stack([np.cross(y, z), y, z], 1)
            return m, q, frame(m - p, w * sgn), frame(q - m, w * sgn)
        for T, sx, hn, fn in (('R', -1, 'rh', 'rf'), ('L', 1, 'lh', 'lf')):
            sh = P['Chest'] + R['Chest'] @ (b['Arm' + T] - b['Chest']); q = limb(hn, False)
            rel = R['Chest'].T @ unit(q - sh); reach = max(0, np.linalg.norm(q - sh) - .97 * sum(s.arm)); sh = sh + unit(q - sh) * min(.07, reach)       # the shoulder rolls into a long punch
            pole = R['Chest'] @ np.array([sx * (.55 + .5 * max(0, rel[1])), -.75 + .5 * max(0, rel[1]), -.45]); m, q, A, B_ = ik(sh, q, *s.arm, pole, -1)
            P['Arm' + T], P['El' + T], P['Hand' + T] = sh, m, q; R['Arm' + T], R['El' + T] = A, B_
            curl = v['fr' if T == 'R' else 'fl']; R['Hand' + T] = B_ @ Rx(6 * curl) ; R['Fing' + T] = R['Hand' + T] @ Rx(84 * curl); R['Tip' + T] = R['Fing' + T] @ Rx(98 * curl); R['Thumb' + T] = R['Hand' + T] @ Ry(sx * -35 * curl) @ Rx(42 * curl)
            for a, c in (('Fing', 'Hand'), ('Tip', 'Fing'), ('Thumb', 'Hand')): P[a + T] = P[c + T] + R[c + T] @ (b[a + T] - b[c + T])
            hp = P['Hips'] + H @ (b['Leg' + T] - b['Hips']); q = limb(fn, True); pole = H @ np.array([sx * .22, .12, 1.0]); m, q, A, B_ = ik(hp, q, *s.leg, pole, 1)
            P['Leg' + T], P['Knee' + T], P['Foot' + T] = hp, m, q; R['Leg' + T], R['Knee' + T] = A, B_
            flat = 1 - ss((q[1] - ground - s.ank - .03) / .16); up = H[1, 1] > .3; flat = flat if up else 0
            y = -B_[:, 1]; lift = Ry(v['yaw'] + sx * -14) @ Rx(12 * (1 - flat)); air = B_ @ Rx(28)
            M = lift * flat + air * (1 - flat); z = unit(M[:, 2]); yy = unit(M[:, 1] - z * (M[:, 1] @ z)); R['Foot' + T] = np.stack([np.cross(yy, z), yy, z], 1)
        return R, P
POINTS = dict(face=('Head', (0, .12, .06)), temple=('Head', (0, .14, 0)), chin=('Head', (0, .04, .08)), gut=('Spine', (0, .0, .11)), chest=('Chest', (0, .13, .13)), rib=('Chest', (0, 0, .1)), throat=('Head', (0, -.02, .05)))
def point(o, name):
    R, P = o
    if name in POINTS: b, off = POINTS[name]; return P[b] + R[b] @ np.array(off)
    return P[name].copy()

def simulate(A, B_, N, ground):
    A.compile(); B_.compile(); pa = [None] * N; pb = [None] * N
    for i in range(N): t = i / FPS; pa[i] = A.solve(t, None, ground(t)); pb[i] = B_.solve(t, None, ground(t))
    for n in range(5):
        if n in (2, 3):                                   # a blow that would fall short: step into it, so it lands
            for F, me, them in ((A, pa, pb), (B_, pb, pa)):
                for limb in LI:
                    for t, spec, e in F.keys[limb]:
                        if spec[0] != 'o' or 'hit' not in e: continue
                        i = min(N - 1, int(round(t * FPS))); q = point(them[i], spec[1]); h = me[i][1]['Hips']; d = q - h; d[1] = 0; d = unit(d); end = me[i][1][('Hand' if limb[1] == 'h' else 'Foot') + limb[0].upper()]; gap = (q - end) @ d - spec[2]
                        if gap > .02:
                            F.lunge.append((t, d * min(.5, gap)))
                            if n == 3 and gap > .12: print(f'  short by {gap:.2f} m at {t:.2f}s ({limb} to {spec[1]})')
        qa = [A.solve(i / FPS, pb[i], ground(i / FPS)) for i in range(N)]; qb = [B_.solve(i / FPS, qa[i], ground(i / FPS)) for i in range(N)]; pa, pb = qa, qb
    return pa, pb

def tracks(F, poses):
    rot, pos = {}, {'Hips': [], 'ArmR': [], 'ArmL': []}
    for R, P in poses:
        for n, m in R.items(): rot.setdefault(n, []).append(quat(R[F.par[n]].T @ m if F.par[n] else m))
        pos['Hips'].append(P['Hips'])
        for a in ('ArmR', 'ArmL'): pos[a].append(R['Chest'].T @ (P[a] - P['Chest']))
    for n in rot:
        q = np.array(rot[n])
        for i in range(1, len(q)):
            if q[i] @ q[i - 1] < 0: q[i] = -q[i]
        rot[n] = q
    return rot, {k: np.array(v) for k, v in pos.items()}

def cloth(F, poses, ground, wind, cuts=()):
    """Mara's cape and braids: points joined by threads, pulled by gravity, wind and her own movement, kept outside her body."""
    CY, CX = F.info['info']['cape']; nb = F.info['info']['braid']; b = F.b; N = len(poses); SUB = 5
    g0 = np.array([b[f'Cape{j}_{i}'] for j in range(CY) for i in range(CX)]); br0 = np.array([b[f'Braid{i}'] for i in range(nb)])
    link = []
    I = lambda j, i: j * CX + i
    for j in range(CY):
        for i in range(CX):
            for dj, di in ((0, 1), (1, 0), (1, 1), (1, -1), (0, 2), (2, 0)):
                if j + dj < CY and 0 <= i + di < CX: link.append((I(j, i), I(j + dj, i + di)))
    base = len(g0); link += [(base + i, base + i + 1) for i in range(nb - 1)] + [(base + i, base + i + 2) for i in range(nb - 2)]
    link = np.array(link); rest = np.concatenate([g0, br0]); L = np.linalg.norm(rest[link[:, 0]] - rest[link[:, 1]], axis=1); soft = np.where(link[:, 0] >= base, .5, .5)
    pin = np.zeros(len(rest), bool); pin[:CX] = True; pin[base:base + 2] = True
    def anchor(R, P):
        q = np.zeros_like(rest); q[:base] = P['Chest'] + (rest[:base] - b['Chest']) @ R['Chest'].T; q[base:] = P['Head'] + (rest[base:] - b['Head']) @ R['Head'].T; return q
    x = anchor(*poses[0]); old = x.copy(); out = np.zeros((N, len(rest), 3)); prev = x.copy(); cnt = np.bincount(link.ravel(), minlength=len(rest)).astype(float)
    def settle(x, old, a0, a1, bodies0, bodies1, t, n, turn):
        dt = 1 / FPS / n
        for k in range(n):
            f = (k + 1) / n; w = wind(t); vel = (x - old) * .965; old = x.copy()
            gust = np.array(w) * (1 + .5 * np.sin(t * 5 + x[:, :1] * 3 + x[:, 1:2] * 2))
            up = (x - (a0 + (a1 - a0) * f)[CX // 2]) @ turn[:, 1]; heavy = np.where((up > .0) & (w[1] < 5), -34.0, 0)[:, None] * np.array([[0, 1, 0]]) - np.where((up > .0) & (w[1] < 5), 16.0, 0)[:, None] * turn[:, 2][None]
            x = x + vel + dt * dt * (np.array([0, -9.0, 0]) + gust + heavy); x[pin] = (a0 + (a1 - a0) * f)[pin]
            for _ in range(7):
                d = x[link[:, 1]] - x[link[:, 0]]; l = np.maximum(1e-6, np.linalg.norm(d, axis=1)); c = (d * ((l - L) / l * .5)[:, None]); far = np.zeros_like(x)
                np.add.at(far, link[:, 0], c); np.add.at(far, link[:, 1], -c); x = x + far / cnt[:, None] * 2.6; x[pin] = (a0 + (a1 - a0) * f)[pin]
            back = (x - (a0 + (a1 - a0) * f)[CX // 2]) @ turn[:, 2]; m = (back > .0) & ~pin; m[base:] = False; x[m] -= turn[:, 2] * (back[m] * .35)[:, None]   # the cape stays behind her
            for (c0, r), (c1, _) in zip(bodies0, bodies1):
                c = c0 + (c1 - c0) * f; d = x - c; l = np.linalg.norm(d, axis=1); m = (l < r) & ~pin; x[m] = c + d[m] / np.maximum(1e-6, l[m])[:, None] * r
            x[:, 1] = np.maximum(x[:, 1], ground(t) + .025)
            step = x - old; sp = np.linalg.norm(step, axis=1); m = sp > .22; x[m] = old[m] + step[m] / sp[m][:, None] * .22 if m.any() else x[m]
            t += dt
        return x, old
    def bodies(R, P):
        q = [(P['Chest'] + R['Chest'] @ np.array([sx, y, 0]), r) for sx, y, r in ((-.08, .1, .145), (.08, .1, .145), (0, -.03, .15))] + [(P['Hips'] + R['Hips'] @ np.array([sx, -.03, 0]), .165) for sx in (-.05, .05)]
        for T in 'RL': q += [(P['Knee' + T] * k + P['Leg' + T] * (1 - k), .115) for k in (.3, .65, 1)] + [((P['Knee' + T] + P['Foot' + T]) / 2, .1), (P['El' + T], .07)]
        return q
    a = anchor(*poses[0]); bd = bodies(*poses[0])
    for _ in range(40): x, old = settle(x, old, a, a, bd, bd, 0, 2, poses[0][0]['Chest'])
    for i in range(N):
        a1 = anchor(*poses[i]); b1 = bodies(*poses[i]); jump = a1[0] - a[0]
        if np.linalg.norm(jump) > 1.2: x, old, a, bd = x + jump, old + jump, a + jump, b1   # a cut to somewhere else: the cloth comes along
        x, old = settle(x, old, a, a1, bd, b1, i / FPS, SUB, poses[i][0]['Chest']); a, bd = a1, b1; out[i] = x
    rot, pos = {}, {}
    G = out[:, :base].reshape(N, CY, CX, 3); G0 = g0.reshape(CY, CX, 3)
    def frames(G):
        du = np.gradient(G, axis=-2); dv = -np.gradient(G, axis=-3); u = du / np.maximum(1e-9, np.linalg.norm(du, axis=-1, keepdims=True)); n = np.cross(u, dv); n /= np.maximum(1e-9, np.linalg.norm(n, axis=-1, keepdims=True)); v = np.cross(n, u); return np.stack([u, v, n], -1)
    Fr, F0 = frames(G), frames(G0)
    for j in range(CY):
        for i in range(CX):
            n = f'Cape{j}_{i}'; pos[n] = G[:, j, i]; q = np.array([quat(Fr[k, j, i] @ F0[j, i].T) for k in range(N)])
            for k in range(1, N):
                if q[k] @ q[k - 1] < 0: q[k] = -q[k]
            rot[n] = q
    for i in range(nb):
        n = f'Braid{i}'; pos[n] = out[:, base + i]; q = []
        for k in range(N):
            j = min(i, nb - 2); y0 = unit(br0[j] - br0[j + 1]); y1 = unit(out[k, base + j] - out[k, base + j + 1]); h = poses[k][0]['Head'] @ y0; c = np.cross(h, y1); d = h @ y1; K = np.array([[0, -c[2], c[1]], [c[2], 0, -c[0]], [-c[1], c[0], 0]])
            q.append(quat((np.eye(3) + K + K @ K / max(.05, 1 + d)) @ poses[k][0]['Head']))
        for k in range(1, N):
            if q[k] @ q[k - 1] < 0: q[k] = -q[k]
        rot[n] = np.array(q)
    return rot, pos
