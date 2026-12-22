# Regenerate with: python scripts/films/heavens-edge.py projects/heavens-edge
# Writes projects/heavens-edge/scene.yaml: the choreography is worked out here so every strike, slash and spark lines up.
import math, random, sys, os
random.seed(11)
OUT = sys.argv[1]
L = []
def o(s): L.append('  ' + s)
def v(a): return '[' + ', '.join(fmt(x) for x in a) + ']'
def fmt(x):
    x = round(float(x), 3)
    return str(int(x)) if x == int(x) else str(x)
def keys(ks):  # ks: list of (t, dict)
    out = []
    for t, d in ks:
        parts = [f't: {fmt(t)}'] + [f'{k}: {v(val) if isinstance(val, (list, tuple)) else fmt(val)}' for k, val in d.items()]
        out.append('{' + ', '.join(parts) + '}')
    return '{path: [' + ', '.join(out) + ']}'

# ---------------- Choreography ----------------
# Clash points: (time, x, y) where the blades meet; A stands 0.75 m to the -x side, B to the +x side.
CL = [(10.5, 0, 0), (13.9, 0, 0), (14.6, 0.2, 0), (15.3, 0.6, 0), (16.0, 1.0, 0), (16.8, 1.3, 0),
      (19.6, 0, 18), (22.2, 0, 60), (24.0, 0, 112), (25.6, 0, 150), (27.0, 0, 152), (28.2, 0, 151.5)]
P = (6, 161, 0)  # the final collision
STYLE = {13.9: 'over', 14.6: 'across', 15.3: 'rise', 16.0: 'back', 16.8: 'over', 19.6: 'across', 22.2: 'over',
         24.0: 'across', 25.6: 'over', 27.0: 'across', 28.2: 'over', 10.5: 'over'}
WIND = {'over': [-195, 0, 0], 'across': [-90, 0, -85], 'rise': [-15, 0, -20], 'back': [-90, 0, 70]}
HIT = {'over': [-65, 0, 0], 'across': [-90, 0, 45], 'rise': [-150, 0, 10], 'back': [-90, 0, -55]}
GUARD, LOW, UP, BIND = [-80, 0, 5], [-35, 0, -8], [-185, 0, 0], [-100, 0, 18]

def fighter(side):
    s = -1 if side == 'A' else 1          # which side of the clash point
    yaw = 90 if side == 'A' else -90
    root, pose, rarm, larm, lleg, rleg = [], [], [], [], [], []
    def at(t, x, y, z=0, r=None):
        d = {'at': [x, y, z]}
        d['rotation'] = [0, r if r is not None else yaw, 0]
        root.append((t, d))
    def P_(t, pitch=0, roll=0): pose.append((t, {'rotation': [pitch, 0, roll]}))
    def R(t, a): rarm.append((t, {'rotation': a}))
    def Lf(t, a): larm.append((t, {'rotation': a}))
    def legs(t, l, r): lleg.append((t, {'rotation': [l, 0, 0]})); rleg.append((t, {'rotation': [r, 0, 0]}))
    x0 = 7 * s
    # Standoff
    at(0, x0, 0); P_(0); R(0, LOW); Lf(0, [-10, 0, 18]); legs(0, -12, 12)
    at(9.5, x0, 0); R(8.4, LOW); R(9.1, GUARD); P_(9.4, 5); legs(9.4, -18, 18)
    # The dash and first clash
    at(10.5, CL[0][1] + 0.75 * s, 0); P_(9.8, 28); P_(10.45, 12); R(10.1, UP); R(10.5, BIND); Lf(10.1, [-60, 0, 30]); legs(10.0, -35, 30); legs(10.5, -25, 22)
    at(11.3, 0.7 * s, 0); at(12.0, 0.8 * s, 0); P_(11.9, 14); R(12.0, BIND)
    at(12.4, 3.2 * s, 0); P_(12.4, -12); R(12.4, [-60, 0, 0]); legs(12.4, -10, 25)
    # Exchanges
    for (t, cx, cy) in CL[1:6]:
        st = STYLE[t]
        at(t - 0.35, cx + 1.05 * s, cy); R(t - 0.33, WIND[st]); P_(t - 0.3, -6)
        at(t, cx + 0.75 * s, cy); R(t, HIT[st]); P_(t, 16); legs(t, -28, 24)
    at(17.2, 1.3 + 0.75 * s, 0); at(17.6, (3.0 if s < 0 else 5.0) * (1 if s > 0 else -1) * (-1 if s < 0 else 1) * -1 if False else (-2.5 if s < 0 else 4.5), 0)
    R(17.6, GUARD); P_(17.6, 0)
    at(18.05, -2.5 if s < 0 else 4.5, 0); P_(17.95, 22); legs(17.95, -40, -40)   # crouch
    # Launch: up and spiralling round each other
    at(18.4, -2.3 if s < 0 else 4.3, 2.5); P_(18.4, -8); legs(18.4, 10, 25); R(18.4, [-150, 0, 0]); Lf(18.4, [-170, 0, 20])
    at(19.0, 1.5 * s, 10, 1.0 * -s)
    t, cx, cy = CL[6]; R(t - 0.3, WIND['across']); at(t, cx + 0.75 * s, cy); R(t, HIT['across']); P_(t, 15)
    at(20.3, 1.5 * s, 26, -1.2 * -s); R(20.3, UP); P_(20.3, -5)
    at(21.0, 1.0 * s, 36)
    for (t, cx, cy) in CL[7:9]:
        st = STYLE[t]
        at(t - 0.4, cx + 1.3 * s, cy - 6); R(t - 0.35, WIND[st]); P_(t - 0.4, -10)
        at(t, cx + 0.75 * s, cy); R(t, HIT[st]); P_(t, 18)
    at(23.0, 1.4 * s, 82, 0.8 * s)
    at(24.6, 1.2 * s, 140); at(25.0, 1.0 * s, 148); R(24.6, GUARD); P_(24.8, 0); legs(24.8, -15, 20)
    # Sky duel
    t, cx, cy = CL[9]; R(t - 0.3, WIND['over']); at(t, cx + 0.75 * s, cy); R(t, HIT['over']); P_(t, 15)
    at(26.2, 6 * s, 151 if s < 0 else 149); P_(26.2, -10); R(26.2, [-90, 0, -80])
    t, cx, cy = CL[10]; P_(26.5, 62); legs(26.5, 25, 40); at(t, cx + 0.75 * s, cy); R(t, HIT['across']); P_(t, 15); legs(t, -20, 20)
    if s < 0: at(27.6, -1.2, 151); R(27.7, GUARD)
    else: at(27.6, 1.0, 154.6); R(27.7, UP); P_(27.6, 30)
    t, cx, cy = CL[11]; at(t, cx + 0.75 * s, cy); R(t, HIT['over'] if s > 0 else BIND); P_(t, 12)
    at(29.0, 12 * s, 150); P_(28.8, -15); R(29.0, GUARD)
    if s < 0:
        # Sunbreaker: charge overhead, then bring it down
        R(29.4, UP); Lf(29.4, [-172, 0, -12]); P_(29.4, -8); legs(29.4, -10, 15)
        at(31.0, -12, 150.4); R(31.0, [-200, 0, 0]); P_(31.0, -14)
        R(31.25, [-70, 0, 0]); P_(31.25, 22); Lf(31.25, [-80, 0, 20]); at(31.25, -11.8, 150)
        at(33.0, -12, 150); P_(32.4, 0); R(32.6, GUARD); Lf(32.6, [-10, 0, 18])
        # Looks up at the storm
        P_(36.4, -14); R(36.6, [-110, 0, 5]); at(39.0, -12, 150)
        # Final strike
        P_(39.5, 70); legs(39.5, 25, 45); R(39.6, [-90, 0, -85]); at(39.4, -12, 150)
        at(41.0, P[0] - 0.75, P[1]); R(41.0, BIND); P_(41.0, 12); legs(41.0, -25, 20)
        at(45.0, P[0] - 0.7, P[1] + 0.06)
    else:
        # Hit by the Sunbreaker: blown back, tumbling
        at(31.35, 12, 150); P_(31.35, 0); R(31.35, GUARD)
        P_(31.7, -120, 20); P_(32.05, -240, 30); P_(32.4, -360, 0); R(31.6, [-20, 0, 30]); Lf(31.6, [-150, 0, 50])
        at(32.4, 32, 163); at(33.0, 30, 165.5); P_(33.0, -360); legs(32.4, 30, -20)
        # Storm calls: rises and lifts the sword to the sky
        at(35.0, 30, 180); R(34.0, GUARD); R(34.7, [-182, 0, 0]); Lf(34.7, [-150, 0, 25]); P_(34.7, -368); legs(34.7, -10, 15)
        R(38.5, [-182, 0, 0]); R(39.1, UP)
        # Final strike: dives on Old Sun
        at(39.4, 30, 180); P_(39.5, -290); R(39.6, [-195, 0, 0]); legs(39.5, 25, 45)
        at(41.0, P[0] + 0.75, P[1]); R(41.0, BIND); P_(41.0, -348); legs(41.0, -25, 20)
        at(45.0, P[0] + 0.7, P[1] - 0.06)
    return dict(root=sorted(root, key=lambda k: k[0]), pose=sorted(pose, key=lambda k: k[0]), rarm=sorted(rarm, key=lambda k: k[0]),
                larm=sorted(larm, key=lambda k: k[0]), lleg=sorted(lleg, key=lambda k: k[0]), rleg=sorted(rleg, key=lambda k: k[0]))

def merge(ks):  # same time twice: keep the later one's fields together
    out = {}
    for t, d in ks: out.setdefault(round(t, 3), {}).update(d)
    return sorted(out.items())

def body(p, side, f):
    sun = side == 'A'
    skin = '#7a4d36' if sun else '#6a4230'
    robe, robe2, sash = ('#d9832b', '#2a211c', '#9c2a1e') if sun else ('#2d2a5c', '#5d5f66', '#d9d4cc')
    edge = '#ffc65a' if sun else '#9b8cff'
    o(f'- id: {p}')
    o('  shape: group')
    o(f'  position: {v(f["root"][0][1]["at"])}')
    o(f'  rotation: {v(f["root"][0][1]["rotation"])}')
    o(f'  animate: {keys(merge(f["root"]))}')
    o('  children:')
    o(f'    - id: {p}-pose')
    o('      shape: group')
    o('      position: [0, 0, 0]')
    o(f'      animate: {keys(merge(f["pose"]))}')
    o('      children:')
    c = lambda s: o('        ' + s)
    for leg, xs, k in (('l', 0.1, 'lleg'), ('r', -0.1, 'rleg')):
        c(f'- id: {p}-leg-{leg}')
        c('  shape: group')
        c(f'  position: [{xs}, 0.92, 0]')
        c(f'  animate: {keys(merge(f[k]))}')
        c('  children:')
        c(f'    - {{id: {p}-thigh-{leg}, shape: capsule, position: [0, -0.42, 0], radius: 0.095, height: 0.86, color: "{robe2}", finish: cloth, texture: fabric}}')
        c(f'    - {{id: {p}-foot-{leg}, shape: box, position: [0, -0.88, 0.05], size: [0.1, 0.07, 0.25], round: 0.03, color: "#16120f", finish: satin}}')
    c(f'- {{id: {p}-skirt, shape: lathe, position: [0, 0.32, 0], profile: [[0.3, 0], [0.25, 0.3], [0.2, 0.62], [0.17, 0.7]], scale: [1, 1, 0.82], color: "{robe}", finish: cloth, texture: fabric}}')
    c(f'- {{id: {p}-torso, shape: lathe, position: [0, 0.95, 0], profile: [[0, 0], [0.19, 0.02], [0.21, 0.3], [0.24, 0.47], [0.14, 0.58], [0, 0.6]], scale: [1, 1, 0.72], color: "{robe}", finish: cloth, texture: fabric}}')
    c(f'- {{id: {p}-sash, shape: cylinder, position: [0, 1.02, 0], radius: 0.205, height: 0.1, scale: [1, 1, 0.76], color: "{sash}", finish: cloth, texture: fabric}}')
    c(f'- {{id: {p}-neck, shape: cylinder, position: [0, 1.58, 0], radius: 0.052, height: 0.12, color: "{skin}", finish: skin, texture: skin}}')
    c(f'- {{id: {p}-head, shape: sphere, position: [0, 1.7, 0.01], radius: 0.11, scale: [0.9, 1.06, 1], color: "{skin}", finish: skin, texture: skin}}')
    c(f'- {{id: {p}-nose, shape: sphere, position: [0, 1.69, 0.11], radius: 0.022, color: "{skin}", finish: skin}}')
    for ex in (0.04, -0.04):
        n = "l" if ex > 0 else "r"
        c(f'- {{id: {p}-eye-{n}, shape: sphere, position: [{ex}, 1.715, 0.088], radius: 0.018, scale: [1, 0.7, 0.8], color: "#e9e2d6", finish: glossy}}')
        c(f'- {{id: {p}-pupil-{n}, shape: sphere, position: [{ex}, 1.715, 0.101], radius: 0.009, color: "#120c09", finish: glossy}}')
    c(f'- {{id: {p}-mouth, shape: box, position: [0, 1.635, 0.098], size: [0.05, 0.008, 0.01], round: 0.003, color: "#3a1d16"}}')
    W = '#f1ece4'
    if sun:
        c(f'- {{id: {p}-hair, shape: sphere, position: [0, 1.715, -0.022], radius: 0.112, scale: [0.93, 1.02, 0.98], color: "{W}", finish: satin, texture: fabric}}')
        c(f'- {{id: {p}-topknot, shape: sphere, position: [0, 1.83, -0.04], radius: 0.05, color: "{W}", finish: satin}}')
        c(f'- {{id: {p}-beard, shape: lathe, position: [0, 1.64, 0.075], rotation: [196, 0, 0], profile: [[0, 0], [0.075, 0.02], [0.07, 0.14], [0.045, 0.27], [0, 0.38]], scale: [1, 1, 0.55], color: "{W}", finish: satin, texture: fabric}}')
        for mx in (1, -1):
            c(f'- {{id: {p}-brow-{"l" if mx > 0 else "r"}, shape: tube, path: [[{0.015 * mx}, 1.75, 0.1], [{0.06 * mx}, 1.758, 0.092], [{0.1 * mx}, 1.735, 0.07]], radius: [0.012, 0.01, 0.004], color: "{W}"}}')
    else:
        c(f'- {{id: {p}-scalp, shape: sphere, position: [0, 1.725, 0.0], radius: 0.104, scale: [0.93, 1.02, 0.99], color: "{skin}", finish: glossy, texture: skin}}')
        for mx in (1, -1):
            n = "l" if mx > 0 else "r"
            c(f'- {{id: {p}-whisker-{n}, shape: tube, path: [[{0.02 * mx}, 1.655, 0.105], [{0.07 * mx}, 1.64, 0.11], [{0.11 * mx}, 1.5, 0.085], [{0.13 * mx}, 1.32, 0.07], [{0.12 * mx}, 1.18, 0.09]], radius: [0.016, 0.013, 0.009, 0.005, 0], color: "{W}"}}')
            c(f'- {{id: {p}-brow-{n}, shape: tube, path: [[{0.015 * mx}, 1.752, 0.1], [{0.07 * mx}, 1.76, 0.09], [{0.12 * mx}, 1.7, 0.06], [{0.14 * mx}, 1.62, 0.05]], radius: [0.013, 0.01, 0.006, 0], color: "{W}"}}')
            c(f'- {{id: {p}-ear-{n}, shape: sphere, position: [{0.1 * mx}, 1.7, 0], radius: 0.026, scale: [0.5, 1, 0.8], color: "{skin}", finish: skin}}')
        c(f'- {{id: {p}-goatee, shape: lathe, position: [0, 1.605, 0.085], rotation: [190, 0, 0], profile: [[0, 0], [0.025, 0.01], [0.018, 0.1], [0, 0.16]], color: "{W}", finish: satin}}')
    for arm, sx, k in (('r', -0.25, 'rarm'), ('l', 0.25, 'larm')):
        c(f'- id: {p}-arm-{arm}')
        c('  shape: group')
        c(f'  position: [{sx}, 1.45, 0]')
        c(f'  animate: {keys(merge(f[k]))}')
        c('  children:')
        c(f'    - {{id: {p}-sleeve-{arm}, shape: lathe, position: [0, 0.04, 0], rotation: [180, 0, 0], profile: [[0, 0], [0.075, 0.01], [0.1, 0.25], [0.16, 0.5], [0.15, 0.56]], color: "{robe}", finish: cloth, texture: fabric}}')
        c(f'    - {{id: {p}-hand-{arm}, shape: sphere, position: [0, -0.6, 0.01], radius: 0.047, scale: [0.85, 1.1, 1], color: "{skin}", finish: skin, texture: skin}}')
        if arm == 'r':
            c(f'    - id: {p}-sword')
            c('      shape: group')
            c('      position: [0, -0.6, 0.01]')
            c('      rotation: [30, 0, 0]')
            c('      children:')
            c(f'        - {{id: {p}-grip, shape: cylinder, position: [0, 0, 0.02], rotation: [90, 0, 0], radius: 0.022, height: 0.26, color: "{"#3a1c12" if sun else "#141414"}", finish: satin, texture: fabric}}')
            c(f'        - {{id: {p}-guard, shape: cylinder, position: [0, 0, 0.16], rotation: [90, 0, 0], radius: 0.07, height: 0.02, color: "{"#c9a24a" if sun else "#8f939b"}", finish: metal}}')
            if sun:  # a broad curved saber
                c(f'        - {{id: {p}-blade, shape: mesh, points: [[0, 0.03, 0.17], [0, -0.04, 0.17], [0, -0.07, 0.75], [0, -0.02, 1.02], [0, 0.04, 0.9], [0, 0.035, 0.5]], faces: [[0, 1, 2, 5], [5, 2, 4], [4, 2, 3]], color: "#d8dde3", finish: chrome, facets: false}}')
                c(f'        - {{id: {p}-edge, shape: tube, path: [[0, -0.045, 0.2], [0, -0.072, 0.72], [0, -0.025, 1.0]], radius: 0.007, color: "{edge}", glow: 1.6}}')
            else:  # a long straight sword with a tassel
                c(f'        - {{id: {p}-blade, shape: box, position: [0, 0, 0.66], size: [0.01, 0.042, 1.0], color: "#dfe3ea", finish: chrome}}')
                c(f'        - {{id: {p}-edge, shape: box, position: [0, 0, 0.67], size: [0.014, 0.012, 1.0], color: "{edge}", glow: 1.6}}')
                c(f'        - {{id: {p}-tassel, shape: tube, path: [[0, 0, -0.11], [0, -0.08, -0.16], [0, -0.22, -0.18]], radius: [0.012, 0.016, 0.02], color: "#7b1d2a", finish: cloth}}')

def flash(i, at, t, r, color, peak, hold=0.08, fade=0.3, glow=3):
    o(f'- {{id: fx-{i}, shape: sphere, position: {v(at)}, radius: {r}, color: "{color}", glow: {glow}, animate: {keys([(t - 0.04, {"scale": 0}), (t + 0.05, {"scale": peak}), (t + 0.05 + hold, {"scale": peak}), (t + 0.05 + hold + fade, {"scale": 0})])}}}')

def arc(i, at, t, color, start, end, plane='xy', r=1.15):
    pts = []
    for k in range(9):
        a = math.radians(start + (end - start) * k / 8)
        pts.append([r * math.cos(a), r * math.sin(a), 0] if plane == 'xy' else [r * math.cos(a), 0, r * math.sin(a)])
    o(f'- {{id: slash-{i}, shape: tube, position: {v(at)}, path: [{", ".join(v(p) for p in pts)}], radius: [0.01, 0.05, 0.07, 0.05, 0.01], color: "{color}", glow: 1.7, animate: {keys([(t - 0.12, {"scale": 0}), (t - 0.04, {"scale": 1}), (t + 0.12, {"scale": 1}), (t + 0.34, {"scale": 0})])}}}')

def ring(i, at, t, color, size, dur, rot=(0, 0, 0), thick=0.2, glow=1.6):
    pts = [[math.cos(a), 0, math.sin(a)] for a in [k * math.pi / 12 for k in range(25)]]
    sc = lambda s: [s, 1, s]
    o(f'- {{id: ring-{i}, shape: tube, position: {v(at)}, rotation: {v(rot)}, path: [{", ".join(v(p) for p in pts)}], radius: {thick}, color: "{color}", glow: {glow}, animate: {keys([(t - 0.03, {"scale": 0}), (t, {"scale": sc(1)}), (t + dur, {"scale": sc(size)}), (t + dur + 0.12, {"scale": 0})])}}}')

def wave(i, at, t, color, size, dur, n=40, thick=0.35, glow=1.8):
    for k in range(n):
        a = 2 * math.pi * k / n; ln = 2 * math.pi * size / n * 0.75
        c0 = [at[0] + math.cos(a) * 8, at[1], at[2] + math.sin(a) * 8]
        c1 = [at[0] + math.cos(a) * size, at[1], at[2] + math.sin(a) * size]
        o(f'- {{id: wave-{i}-{k}, shape: capsule, position: {v(c0)}, rotation: [0, {fmt(90 - math.degrees(a))}, 90], radius: {thick}, height: {fmt(ln)}, color: "{color}", glow: {glow}, scale: 0, animate: {keys([(t - 0.03, {"at": c0, "scale": 0}), (t, {"scale": [1, 0.03, 1]}), (t + dur * 0.45, {"scale": 1}), (t + dur, {"at": c1, "scale": 1}), (t + dur + 0.25, {"scale": 0})])}}}')

def bolt(i, at, t, color='#d7ccff', top=(10, 160, -4), flick=(0, 0.12, 0.2, 0.34)):
    random.seed(hash(i) % 1000 if False else sum(map(ord, i)))
    n, pts = 12, []
    for k in range(n + 1):
        q = 1 - k / n
        j = 0 if k in (0, n) else 2.2 * q + 0.4
        pts.append([top[0] * q + random.uniform(-j, j), top[1] * q, top[2] * q + random.uniform(-j, j)])
    a, b, c_, d = flick
    o(f'- {{id: bolt-{i}, shape: tube, position: {v(at)}, path: [{", ".join(v(p) for p in pts)}], radius: 0.18, color: "{color}", glow: 3, animate: {keys([(t + a - 0.02, {"scale": 0}), (t + a, {"scale": 1}), (t + b, {"scale": 1}), (t + b + 0.03, {"scale": 0}), (t + c_, {"scale": 0}), (t + c_ + 0.02, {"scale": 1}), (t + d, {"scale": 1}), (t + d + 0.05, {"scale": 0})])}}}')

# ---------------- Write it ----------------
head = """# HEAVEN'S EDGE - two old masters settle it on a mountain peak, then take it into the sky.
# Old Sun (saffron robes, golden saber): his Sunbreaker blows the clouds apart.
# Old Storm (indigo robes, violet sword): his Heaven's Weeping calls down lightning and rain.
# Choreography generated so every strike, slash and spark lands together. Format reference: AGENTS.md in this folder.
film: Heaven's Edge
fps: 24
aspect: 2.39
lighting: golden-hour
wind_dir: [0.6, 0, 1]
bloom: 0.5

objects:
  # --- The peak ---"""
o('- {id: plateau, shape: cylinder, position: [0, -1.5, 0], radius: 24, top: 22, height: 3, color: "#6e655d", texture: rock}')
o('- {id: floor, shape: cylinder, position: [0, 0.01, 0], radius: 15, height: 0.03, color: "#8c8379", texture: concrete, finish: satin}')
o('- {id: floor-ring, shape: cylinder, position: [0, 0.015, 0], radius: 3.2, height: 0.03, color: "#6d5a4a", texture: rock, finish: satin}')
o('- {id: mountain, shape: lathe, position: [0, -700, 0], profile: [[0, 0], [520, 0], [330, 240], [160, 470], [60, 640], [28, 697], [0, 699]], color: "#5f5750", texture: rock}')
for i in range(7):
    a = math.radians(15 + i * 51); h = [5.5, 3.2, 6.2, 2.1, 4.6, 3.8, 1.4][i]
    o(f'- {{id: pillar-{i}, shape: cylinder, position: {v([17.5 * math.cos(a), h / 2, 17.5 * math.sin(a)])}, radius: 0.65, top: 0.6, height: {h}, color: "#857b70", texture: rock, finish: satin}}')
o('- {id: old-tree, shape: tube, position: [-13, 0, -11], path: [[0, 0, 0], [0.6, 3, 0.4], [-0.6, 6, 0.2], [0.8, 8.5, -0.4], [3, 10, -1]], radius: [0.9, 0.6, 0.45, 0.32, 0.12], color: "#4a3a2e", texture: bark}')
for i, (p, r) in enumerate([([1.5, 10.5, -1], 3.4), ([-1.5, 9.5, 0.5], 2.8), ([3.8, 9.8, -1.6], 2.4), ([0.5, 12, -0.5], 2.2)]):
    o(f'- {{id: tree-crown-{i}, shape: sphere, position: {v([-13 + p[0], p[1], -11 + p[2]])}, radius: {r}, scale: [1.2, 0.6, 1], color: "#2f4a2c", facets: true, sides: 9}}')
random.seed(5)
for i in range(16):
    a = math.radians(i * 22.5 + random.uniform(-8, 8)); d = random.uniform(650, 1500); H = random.uniform(430, 760)
    x, z = d * math.cos(a), d * math.sin(a)
    o(f'- {{id: peak-{i}, shape: lathe, position: {v([x, -700, z])}, profile: [[0, 0], [{fmt(H * 0.8)}, 0], [{fmt(H * 0.42)}, {fmt(H * 0.55)}], [{fmt(H * 0.13)}, {fmt(H * 0.9)}], [0, {fmt(H)}]], color: "#5b5452", texture: rock, facets: true, sides: 9}}')
    o(f'- {{id: snowcap-{i}, shape: cone, position: {v([x, -700 + H * 0.95, z])}, radius: {fmt(H * 0.075)}, height: {fmt(H * 0.11)}, color: "#eef0f2", texture: snow, facets: true, sides: 9}}')
o('- {id: valley, shape: cylinder, position: [0, -705, 0], radius: 3000, height: 10, color: "#3c4a32", texture: grass}')

o('# --- The cloud layer (blown apart by the Sunbreaker) ---')
random.seed(21)
puffs = [((0, 82, 0), 24)]
while len(puffs) < 70:
    a = random.uniform(0, 2 * math.pi); d = random.uniform(40, 270)
    x, z = d * math.cos(a), d * math.sin(a)
    if x < -200 and abs(z) < 120: continue  # keep the sun's way to the peak clear
    puffs.append(((x, random.uniform(70, 96), z), random.uniform(14, 30)))
for i, ((x, y, z), r) in enumerate(puffs):
    d = math.hypot(x, z) or 1; ux, uz = (x / d, z / d) if d > 1 else (1, 0)
    push = random.uniform(160, 260); t0 = 31.75 + math.dist((x, y, z), (-12, 151, 0)) / 260
    sc = [1, 0.42, 1]
    o(f'- {{id: cloud-{i}, shape: sphere, position: {v([x, y, z])}, radius: {fmt(r)}, scale: {v(sc)}, color: "#f6efe6", facets: true, sides: 12, animate: {keys([(t0, {"at": [x, y, z], "scale": sc}), (t0 + 1.8, {"at": [x + ux * push, y + 15, z + uz * push], "scale": 0})])}}}')
    for k in range(2):
        ox, oz, oy, rr = random.uniform(-0.8, 0.8) * r, random.uniform(-0.8, 0.8) * r, random.uniform(2, 7), r * random.uniform(0.5, 0.75)
        sc2 = [1, 0.55, 1]
        o(f'- {{id: cloud-{i}-{k}, shape: sphere, position: {v([x + ox, y + oy, z + oz])}, radius: {fmt(rr)}, scale: {v(sc2)}, color: "#fbf6ef", facets: true, sides: 12, animate: {keys([(t0, {"at": [x + ox, y + oy, z + oz], "scale": sc2}), (t0 + 1.8, {"at": [x + ox + ux * push, y + oy + 18, z + oz + uz * push], "scale": 0})])}}}')

o('# --- Storm clouds called by Heaven\'s Weeping ---')
o(f'- {{id: storm-deck, shape: sphere, position: [20, 430, 0], radius: 1400, scale: 0, color: "#5d626e", animate: {keys([(33.9, {"scale": 0}), (35.6, {"scale": [1, 0.05, 1]})])}}}')
random.seed(33)
for i in range(44):
    a = random.uniform(0, 2 * math.pi); d = random.uniform(0, 300)
    x, z = 20 + d * math.cos(a), d * math.sin(a); y = random.uniform(300, 340); r = random.uniform(55, 100)
    t0 = 33.9 + random.uniform(0, 1.0)
    o(f'- {{id: storm-cloud-{i}, shape: sphere, position: {v([x, y, z])}, radius: {fmt(r)}, scale: 0, color: "#727784", facets: true, sides: 11, animate: {keys([(t0, {"scale": 0}), (t0 + 1.4, {"scale": [1, 0.22, 1]})])}}}')

o('# --- The fighters ---')
A, B = fighter('A'), fighter('B')
body('sun', 'A', A)
body('storm', 'B', B)

o('# --- Clashes: sparks and glowing slash arcs ---')
for i, (t, cx, cy) in enumerate(CL):
    st = STYLE[t]
    flash(f'clash-{i}', [cx, cy + 1.75, 0], t, 0.15, '#fff3d0', 1.1, hold=0.04, fade=0.2, glow=1.8)
    if st in ('over', 'rise'):
        arc(f'sun-{i}', [cx - 0.75, cy + 1.45, 0], t, '#ffc65a', 120, -25)
        arc(f'storm-{i}', [cx + 0.75, cy + 1.45, 0], t, '#a493ff', 60, 205)
    else:
        arc(f'sun-{i}', [cx - 0.75, cy + 1.5, 0], t, '#ffc65a', -80, 50, plane='xz')
        arc(f'storm-{i}', [cx + 0.75, cy + 1.5, 0], t, '#a493ff', 260, 130, plane='xz')
ring('ground', [0, 0.06, 0], 10.5, '#ffd79a', 13, 0.55, thick=0.12, glow=1.2)
ring('launch', [1.0, 0.06, 0], 18.2, '#e8d9c4', 16, 0.7, thick=0.25, glow=0.8)

o('# --- Sunbreaker ---')
for i in range(10):
    a = i * 0.63; r0 = 6 + (i % 3)
    sx, sy, sz = -12 + r0 * math.cos(a), 152.9 + r0 * 0.5 * math.sin(a * 2), r0 * math.sin(a)
    t0 = 29.5 + i * 0.1
    o(f'- {{id: mote-{i}, shape: sphere, position: {v([sx, sy, sz])}, radius: 0.05, color: "#ffd77a", glow: 2, scale: 0, animate: {keys([(t0, {"at": [sx, sy, sz], "scale": 0}), (t0 + 0.2, {"scale": 1}), (t0 + 1.0, {"at": [-12, 152.9, 0.2], "scale": 0.6}), (t0 + 1.05, {"scale": 0})])}}}')
o(f'- {{id: sun-orb, shape: sphere, position: [-12, 152.9, 0.2], radius: 0.3, color: "#ffd36b", glow: 1.8, scale: 0, animate: {keys([(29.4, {"scale": 0}), (30.8, {"scale": 1}), (31.05, {"scale": 1.5}), (31.2, {"scale": 0})])}}}')
o(f'- {{id: sun-beam, shape: cylinder, position: [0, 151.3, 0], rotation: [0, 0, 90], radius: 0.28, height: 23, color: "#ffcf5e", glow: 1.6, scale: 0, animate: {keys([(31.12, {"scale": [0, 0, 0]}), (31.25, {"scale": [1, 1, 1]}), (31.55, {"scale": [1.4, 1, 1.4]}), (31.9, {"scale": 0})])}}}')
flash('sun-hit', [12, 151.4, 0], 31.32, 1, '#ffe39a', 4.5, hold=0.12, fade=0.5, glow=2.2)
wave('sunbreaker', [-12, 151.4, 0], 31.5, '#ffcf6a', 230, 2.6, n=48, thick=0.5)

o("# --- Heaven's Weeping ---")
bolt('call-1', [30, 182.8, 0.1], 35.38, top=(-30, 120, -20))
bolt('call-2', [30, 182.8, 0.1], 35.7, top=(25, 110, 18))
flash('storm-burst', [30, 181.6, 0], 35.72, 1, '#b7a6ff', 1.8, hold=0.1, fade=0.5, glow=1.6)
wave('storm', [30, 181.6, 0], 35.72, '#a493ff', 60, 1.5, n=32, thick=0.25, glow=1.5)
for i, (pos, t, top) in enumerate([([-70, 120, -140], 37.3, (25, 160, 10)), ([110, 100, -90], 38.5, (-20, 170, -8)), ([-40, 125, -60], 40.2, (18, 150, 0)), ([60, 140, -40], 43.6, (-15, 140, 6)), ([-90, 110, 60], 44.4, (20, 160, -10))]):
    bolt(f'sky-{i}', pos, t, top=top)

o('# --- The final strike ---')
flash('final', [P[0], P[1] + 1.6, 0], 41.0, 1, '#fff8ea', 12, hold=0.12, fade=0.55)
ring('final', [P[0], P[1] + 1.6, 0], 41.02, '#e9ddff', 16, 0.7, rot=(0, 0, 90), thick=0.06, glow=2)
arc('final-sun', [P[0] - 0.75, P[1] + 1.5, 0], 41.0, '#ffc65a', -80, 50, plane='xz')
arc('final-storm', [P[0] + 0.75, P[1] + 1.45, 0], 41.0, '#a493ff', 60, 205)

shots = f"""
shots:
  - {{name: The peak, length: 4, lens: 24, camera: [-22, 6, 27], target: [0, 2.5, 0], move: push-in, amount: 0.5, wind: 0.15, visibility: 2500}}
  - {{name: Old Sun, length: 3, lens: 85, follow: sun, camera: [2.2, 1.8, -2.4], target: [0, 1.66, 0], move: push-in, amount: 0.4, focus: sun-head, blur: 0.6, wind: 0.2}}
  - {{name: Old Storm, length: 2.5, lens: 85, follow: storm, camera: [-2.6, 1.72, 1.9], target: [0, 1.66, 0], move: push-in, amount: 0.4, focus: storm-head, blur: 0.6, wind: 0.2}}
  - {{name: First clash, length: 4.5, lens: 20, camera: [-3, 0.6, 6.5], target: [0, 1.5, 0], move: orbit-right, amount: 0.5}}
  - {{name: Steel storm, length: 3.5, lens: 50, camera: [0.8, 1.7, 7.2], target: [0.8, 1.35, 0], move: truck-right, amount: 0.4}}
  - {{name: Launch, length: 3.5, lens: 20, follow: sun, camera: [6, 1.2, 12], target: [1.2, 2.4, 0], move: crane-down, amount: 0.4, visibility: 2500}}
  - {{name: Through the clouds, length: 4, lens: 28, follow: storm, camera: [-6, 9, 8], target: [-0.6, 1.2, 0], visibility: 2500}}
  - {{name: Sky duel, length: 4, lens: 35, camera: [-9, 154, 14], target: [0, 151, 0], move: orbit-right, amount: 0.8, visibility: 2500}}
  - {{name: Sunbreaker, length: 2.5, lens: 40, camera: [-3.5, 152.6, 7.5], target: [-11, 152, 0], move: push-in, amount: 0.3, focus: sun-head, blur: 0.3, visibility: 2500}}
  - {{name: The sky clears, length: 2.5, lens: 24, camera: [-45, 330, 70], target: [0, 88, 0], move: crane-up, amount: 0.2, visibility: 3000}}
  - {{name: Storm calls, length: 2.3, lens: 24, camera: [24, 175.5, 9], target: [30, 182.5, 0], move: push-in, amount: 0.3, visibility: 2500}}
  - {{name: Heaven weeps, length: 2.7, lighting: overcast, rain: [0.15, 0.85], wind: [0.2, 0.45], visibility: [2500, 700], camera: [-30, 146, 14], target: [8, 165, 0], lens: 24, move: push-in, amount: 0.25}}
  - {{name: Final strike, length: 2.6, lens: 35, lighting: overcast, rain: 1, wind: 0.45, visibility: 600, follow: sun, camera: [-2.8, 1.6, 4.6], target: [4, 1.6, 0]}}
  - {{name: Locked, length: 3.4, lens: 40, lighting: overcast, rain: 1, wind: 0.35, visibility: 600, camera: [{P[0]}, {P[1] + 1.6}, 8.5], target: [{P[0]}, {P[1] + 1.5}, 0], move: push-in, amount: 0.35}}
"""
os.makedirs(OUT, exist_ok=True)
open(os.path.join(OUT, 'scene.yaml'), 'w', encoding='utf-8', newline='\n').write(head + '\n' + '\n'.join(L) + '\n' + shots)
print('objects lines', len(L))
