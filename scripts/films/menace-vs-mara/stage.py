# The street, the tunnel under it, the sparks and the cameras. Run from inside fight.py, so it knows where everyone is.
L = []; nid = [0]
def fm(x): x = round(float(x), 3); return str(int(x)) if x == int(x) else str(x)
def v(a): return '[' + ', '.join(fm(x) for x in a) + ']'
def val(x): return v(x) if isinstance(x, (list, tuple, np.ndarray)) else ('true' if x else 'false') if isinstance(x, bool) else fm(x) if isinstance(x, (int, float, np.floating)) else f'"{x}"' if str(x).startswith('#') else str(x)
def path(ks): return '{path: [' + ', '.join('{t: ' + fm(t) + ''.join(f', {k}: {val(q)}' for k, q in d.items()) + '}' for t, d in ks) + ']}'
def o(shape, pos, anim=None, id=None, kids=None, raw=False, **k):
    if anim and not raw: anim = [(TM[0](t), d) for t, d in anim]
    nid[0] += 1; s = '{id: ' + (id or f'{shape}-{nid[0]}') + f', shape: {shape}, position: {v(pos)}'
    for a, b in k.items():
        s += f', {a}: ' + ('[' + ', '.join(v(q) for q in b) + ']' if a in ('path', 'points', 'faces', 'profile') else val(b))
    if anim: s += ', animate: ' + path(anim)
    if kids is not None: s += ', children: [' + ', '.join(kids) + ']'
    s += '}'; return s
def add(*a, **k): L.append('  - ' + o(*a, **k))
def note(s): L.append('  # ' + s)
rnd = random.uniform
BLUE, ORANGE = '#1f6bff', '#ff5a0c'
note('--- The street ---')
WET = dict(color='#23272e', texture='concrete', finish='glossy', roughness=.3)
for x, z, w, d in ((-14.5, 0, 23, 13), (14.5, 0, 23, 13), (0, -4.45, 6, 4.1), (0, 4.45, 6, 4.1)): add('box', (x, -.175, z), size=(w, .35, d), **WET)
add('box', (0, -.12, 9.5), size=(52, .5, 6), color='#3a3f47', texture='concrete', finish='satin'); add('box', (0, -.02, -6.2), size=(52, .3, 1.4), color='#3a3f47', texture='concrete', finish='satin')
for i in range(30):
    x, z = rnd(-12, 12), rnd(-4.6, 6)
    if abs(x) < 3.8 and abs(z) < 3.2: continue
    add('cylinder', (x, .004, z), radius=rnd(.5, 1.4), height=.008, scale=(1.5, 1, rnd(.5, .9)), color='#0d1118', finish='glossy', roughness=.03)
for x in range(-20, 21, 4):
    if abs(x) > 3: add('box', (x, .004, 2.9), size=(1.8, .008, .12), color='#9aa1a8', texture='concrete')
note('back wall: brick shops, shutters, neon')
FR = -5.72
for i, (x, w, h, c) in enumerate([(-19, 8, 11, '#3b3036'), (-11.5, 7, 9, '#30343d'), (-4.6, 6.8, 13, '#4a3a38'), (2.2, 6.8, 10, '#3d4149'), (9.2, 7.2, 14, '#43353a'), (17, 8.4, 9.5, '#2f343d')]):
    add('box', (x, h / 2, FR - 3), size=(w, h, 6), color=c, texture='concrete')
    add('box', (x, h - .2, FR - 2.9), size=(w + .3, .4, 6.3), color='#1d2026')
    for f in range(1, int(h // 3)):
        for k in range(3):
            lit = random.random() < .3; wx = x - w / 3.1 + k * w / 3.1
            add('box', (wx, f * 3 + 1.7, FR + .01), size=(1.25, 1.5, .1), color='#15181d'); add('box', (wx, f * 3 + 1.7, FR + .05), size=(1.05, 1.3, .06), **(dict(color=random.choice(['#8fb7d9', '#6f93b5', '#b7c4cf']), glow=.16) if lit else dict(color='#0c1016', finish='glossy')))
            add('box', (wx, f * 3 + .9, FR + .12), size=(1.4, .1, .25), color='#22262d')
        if random.random() < .7: add('box', (x + rnd(-1, 1) * w / 3, f * 3 + .55, FR + .3), size=(.9, .6, .5), round=.04, color='#5a5f66', finish='satin', texture='metal')
for x, w in ((-11.5, 3.6), (-5.2, 3), (5.2, 2.6), (9.6, 3.4)):                                # roller shutters
    add('box', (x, 1.45, FR + .03), size=(w, 2.9, .1), color='#2a2e36', finish='satin')
    for j in range(13): add('box', (x, .25 + j * .21, FR + .1), size=(w - .2, .13, .05), round=.03, color='#4b525c', finish='metal', roughness=.5)
add('box', (.8, 1.5, FR + .06), size=(3.2, 3, .12), id='slam-wall', color='#565b63', texture='concrete')
for x in (-8.3, -1.4, 7.1, 12.9): add('cylinder', (x, 4.5, FR + .14), radius=.07, height=9, color='#4a3f3a', finish='metal', roughness=.6)
def neon(x, y, w, h, c, power, reach=9, id=None):
    add('box', (x, y, FR + .22), size=(w, h, .16), round=.05, color='#12141a', finish='glossy'); q = .045
    for a in ((x, y + h / 2 - .1, w - .2, q), (x, y - h / 2 + .1, w - .2, q), (x - w / 2 + .1, y, q, h - .2), (x + w / 2 - .1, y, q, h - .2)): add('box', (a[0], a[1], FR + .33), size=(a[2], a[3], .04), color=c, glow=1.3)
    if w > h:
        for j in range(int(w / .42) - 1): add('box', (x - w / 2 + .42 + j * .42, y, FR + .33), size=(.05 if j % 3 else .24, h * .42, .04), rotation=(0, 0, [0, 18, 0, -18][j % 4]), color=c, glow=1.5)
    else:
        for j in range(int(h / .5) - 1): add('box', (x, y - h / 2 + .5 + j * .5, FR + .33), size=(w * .42, .05, .04), rotation=(0, 0, [0, 25, -25][j % 3]), color=c, glow=1.5); add('box', (x, y - h / 2 + .36 + j * .5, FR + .33), size=(.05, .2, .04), color=c, glow=1.5)
    add('sphere', (x, y, FR + 1.0), radius=.01, color=c, glow=.5, light=power, reach=reach)
neon(-5.2, 3.5, 2.7, .8, '#2f8dff', 34); neon(5.1, 3.6, 2.4, .8, '#ff2f6d', 26); neon(-9.1, 5, .8, 3, '#19d3c5', 22); neon(10.8, 4.6, .8, 3, '#7d5cff', 22)
note('street lamps')
def lamp(x, z, side, power):
    add('cylinder', (x, 2.9, z), radius=.07, top=.05, height=5.8, color='#23272d', finish='metal', roughness=.5); add('tube', (x, 5.8, z), path=[(0, 0, 0), (0, .3, .4 * side), (0, .3, 1.3 * side)], radius=.05, color='#23272d', finish='metal'); add('box', (x, 6.05, z + 1.5 * side), size=(.24, .1, .6), round=.04, color='#2b2f36'); add('box', (x, 5.99, z + 1.5 * side), size=(.18, .03, .5), color='#dfeaff', glow=2, light=power, reach=17)
lamp(-3.9, -5.0, 1, 60); lamp(6.4, 6.6, -1, 55); lamp(-10.6, 6.6, -1, 50); lamp(13, -5.0, 1, 40)
add('sphere', (0, 4.8, 6.6), radius=.01, color='#8fb4ff', glow=.1, light=75, reach=17)                           # soft fill from the camera side
note('barriers, rusted fence, watchtower, clutter')
def barrier(x, z, yaw): add('mesh', (x, 0, z), rotation=(0, yaw, 0), points=[(-1, 0, -.3), (1, 0, -.3), (1, 0, .3), (-1, 0, .3), (-1, .3, -.18), (1, .3, -.18), (1, .3, .18), (-1, .3, .18), (-1, .85, -.09), (1, .85, -.09), (1, .85, .09), (-1, .85, .09)], faces=[(3, 2, 6, 7), (7, 6, 10, 11), (11, 10, 9, 8), (5, 4, 8, 9), (1, 0, 4, 5), (0, 3, 7, 4), (4, 7, 11, 8), (2, 1, 5, 6), (6, 5, 9, 10)], color='#787d83', texture='concrete')
for q in ((-9.5, 2.6, 80), (-10.2, -.6, 96), (12.6, 3.4, 84), (13.2, .8, 97), (12.4, -2.6, 70), (8.6, -4.7, 8), (-7.2, 5.4, 4)): barrier(*q)
for x0 in (-13.2, 15.5):
    for z in np.arange(-5.4, 7, 2.4): add('cylinder', (x0, 1.5, z), radius=.045, height=3, color='#6a4a3a', finish='metal', roughness=.7)
    for y in (.1, 1.5, 2.95): add('cylinder', (x0, y, .6), rotation=(90, 0, 0), radius=.03, height=12.2, color='#6a4a3a', finish='metal', roughness=.7)
    for k in range(34):
        z = -5.4 + k * .36
        for s in (1, -1): add('tube', (x0, 0, z), path=[(0, .1, 0 if s > 0 else 1.6), (0, 2.95, 1.6 if s > 0 else 0)], radius=.009, sides=4, color='#7d6a5e', finish='metal', roughness=.6)
add('box', (22, 8.4, -2), size=(3, 2.4, 3), color='#23272e', finish='satin'); add('box', (22, 10, -2), size=(3.8, .3, 3.8), color='#1a1d22'); add('box', (20.45, 8.7, -2), size=(.1, .8, 2.4), color='#bcd6ff', glow=.7)
for x in (20.8, 23.2):
    for z in (-3.2, -.8): add('cylinder', (x, 3.6, z), radius=.12, height=7.2, color='#2c3036', finish='metal', roughness=.6)
for i, (x, z, s) in enumerate([(-7.9, -5.0, .5), (-7.3, -5.1, .38), (7.9, -5.1, .55), (8.5, -4.9, .4), (3.3, -5.1, .42)]): add('box', (x, s / 2 + .1, z), size=(s * 1.3, s, s), rotation=(0, i * 23, 0), color=['#5b4a3a', '#4c5058'][i % 2], texture='wood')
add('box', (-1.6, .85, -5.05), size=(1.9, 1.35, 1.0), round=.05, color='#2f4a48', finish='satin', texture='metal'); add('box', (-1.6, 1.58, -5.05), size=(2.0, .1, 1.1), round=.04, color='#223634', finish='satin')
for i in range(5): add('tube', (-14 + i * 6.3, 0, 0), path=[(0, 8.2, -5.7), (1.2, 7.1 - i % 2 * .4, 1), (2.2, 8.4, 9)], radius=.022, color='#0c0e12')
note('buildings behind the camera and the city beyond')
for i in range(8): add('box', (-24 + i * 6.8, 5 + i % 3, 14.5), size=(6.6, 10 + 2 * (i % 3), 5), color='#262a32', texture='concrete')
for i in range(56):
    x, z = rnd(-120, 120), rnd(-130, -22) if i < 40 else rnd(-60, 60); x = x if i < 40 else random.choice((-1, 1)) * rnd(40, 120); h = rnd(18, 62); w = rnd(6, 13)
    add('box', (x, h / 2 - 2, z), size=(w, h, w), color='#10151f')
    for k in range(5): add('box', (x + rnd(-.38, .38) * w, rnd(.3, .95) * h - 2, z + w / 2 + .05), size=(rnd(.5, 2.4), rnd(.25, .8), .1), color=random.choice(['#7fa6cc', '#5877a8', '#a7b9c9', '#ff5a7a']), glow=.35)
note('--- The car he throws ---')
def car():
    k = lambda *a, **q: o(*a, **q); c = dict(color='#4a5a68', finish='glossy', roughness=.3); d = dict(color='#0c1016', finish='glossy', roughness=.05); z = []
    z += [k('box', (0, .42, 0), size=(4.3, .5, 1.75), round=.16, **c), k('box', (0, .68, 0), size=(4.1, .22, 1.66), round=.1, **c), k('mesh', (-.15, .75, 0), points=[(-1.35, 0, -.76), (1.25, 0, -.76), (.6, .62, -.62), (-.95, .62, -.62), (-1.35, 0, .76), (1.25, 0, .76), (.6, .62, .62), (-.95, .62, .62)], faces=[(4, 5, 6, 7), (1, 0, 3, 2), (5, 1, 2, 6), (0, 4, 7, 3), (3, 7, 6, 2)], **d), k('box', (-.33, 1.39, 0), size=(1.6, .05, 1.26), round=.02, **c), k('box', (0, .2, 0), size=(3.6, .2, 1.5), color='#15171b')]
    for x in (-1.35, 1.35):
        for y in (-.82, .82): z += [k('cylinder', (x, .32, y), rotation=(90, 0, 0), radius=.33, height=.24, color='#111316', finish='satin'), k('cylinder', (x, .32, y * 1.04), rotation=(90, 0, 0), radius=.19, height=.22, color='#8b929b', finish='metal')]
    for y in (-.6, .6): z += [k('box', (2.13, .55, y), size=(.06, .14, .36), color='#dfeaff', glow=.5), k('box', (-2.13, .58, y), size=(.06, .12, .4), color='#ff1f2f', glow=1.4)]
    return z
cp = [(0, (-6.6, 0, -3.5), (0, 4, 0)), (14.0, (-6.6, 0, -3.5), (0, 4, 0)), (14.2, (-6.55, .25, -3.4), (4, 2, -5)), (14.6, (-6.3, 1.5, -3.0), (14, -8, 8)), (15.0, (-6.6, 2.1, -2.7), (22, -14, 14)), (15.12, (-6.2, 2.1, -2.5), (20, -12, 10)), (15.3, (-2.6, 1.75, -1.75), (-6, -4, -10)), (15.5, (.9, 1.2, -.35), (-60, 0, -14)), (15.72, (5.2, .9, .1), (-130, 6, -16)), (15.95, (9.6, 1.1, .3), (-196, 12, -8)), (16.2, (11.6, 1.45, .4), (-182, 16, 0)), (45, (11.7, 1.42, .4), (-180, 16, 0))]
add('group', cp[0][1], id='car', anim=[(t, dict(at=p, rotation=r)) for t, p, r in cp], kids=car())
note('--- The street breaks ---')
fallen = lambda t: 0 if t < BREAK + .1 else fall(max(t, 26.52)) if t < 28.6 else fall(28.6) - (t - 28.6) * 6
for i in range(6):
    for j in range(4):
        x, z = -2.5 + i, -1.8 + j * 1.2; d1 = math.hypot(x + .9, z) if False else hypot(x + .9, z); d2 = hypot(x, z); k = rnd(1.25, 1.9); t0 = BREAK + .08 + d2 * .1; r1 = [max(-9, min(9, (z) * 7 / (d1 + .4))), 0, max(-9, min(9, -(x + .9) * 7 / (d1 + .4)))] if d1 < 1.9 else [0, 0, 0]; dy = -.1 if d1 < .8 else -.03 if d1 < 1.9 else 0; sp_ = [rnd(-70, 70) for _ in range(3)]; tilt = [q * 1.6 for q in r1]
        ks = [(0, dict(at=(x, -.175, z), rotation=(0, 0, 0))), (20.6, dict(at=(x, -.175, z), rotation=(0, 0, 0))), (20.68, dict(at=(x, -.175 + dy, z), rotation=r1)), (t0, dict(at=(x, -.175 + dy, z), rotation=r1))]
        for q in np.arange(t0 + .3, 29.6, .3):
            u = q - t0; y = -.175 + dy + min(0, fallen(q)) * k; ks.append((q, dict(at=(x * (1 + .1 * u), max(y, LOW - .4 + .1 * (i + j) % .5), z * (1 + .12 * u)), rotation=[a + s * u for a, s in zip(r1, sp_)])))
            if y < LOW - .1: ks.append((q + .25, dict(at=(x * 1.4, LOW - .9, z * 1.4), scale=1))); ks.append((q + .3, dict(scale=0))); break
        add('box', (x, -.175, z), size=(1.0, .35, 1.2), anim=ks, **WET)
for i in range(11):                                       # cracks where his fist lands
    a = i * 2 * pi / 11 + rnd(-.2, .2); p = [(-.86, .012, .02)]; q = 0
    for s in range(4): q += rnd(.16, .5); a += rnd(-.45, .45); p.append((-.86 + cos(a) * q, .012, .02 + sin(a) * q))
    add('tube', (0, 0, 0), path=p, radius=[.045, .03, .022, .012, 0], sides=5, color='#050608', scale=0, anim=[(20.6, dict(scale=0)), (20.64, dict(scale=1)), (BREAK + .1, dict(scale=1)), (BREAK + .14, dict(scale=0))])
note('--- The flooded tunnel ---')
add('box', (0, LOW - .2, 1.5), size=(60, .3, 16), color='#15191d', texture='concrete'); add('box', (0, LOW + .02, 1.5), size=(60, .06, 16), id='water', color='#070c10', finish='glossy', roughness=.16)
add('box', (0, -3.9, -5.2), size=(60, 7.2, .5), color='#3c454b', texture='concrete'); add('box', (0, -3.9, 9.6), size=(60, 7.2, .5), color='#3c454b', texture='concrete')
for j in range(4): add('box', (0, LOW + .9 + j * .55, -4.93), size=(60, .5, .06), round=.02, color=['#5d7a78', '#53706f'][j % 2], finish='glossy')
for x in range(-24, 25, 6):
    X = x + 3
    add('box', (X, -3.9, -4.1), size=(.8, 7.2, .8), round=.06, color='#4c565c', texture='concrete'); add('box', (X, LOW + .25, -4.1), size=(1.1, .6, 1.1), round=.05, color='#3a4247', texture='concrete'); add('box', (X, -.65, 2), size=(.5, .5, 14), color='#2f363b', texture='concrete')
    add('box', (x, LOW + 3.6, -4.86), size=(1.5, .1, .1), color='#58e6d2', glow=1.5, **(dict(light=26, reach=11) if abs(x) in (0, 12) else {}))
for y, z, r in ((-1.3, -4.6, .16), (-1.7, -4.65, .1), (-1.0, 8.9, .18)): add('cylinder', (0, y, z), rotation=(0, 0, 90), radius=r, height=60, color='#5e4a3e', finish='metal', roughness=.6)
for x0 in (-17, 17):                                     # dead metro cars, dark but for one strip of light
    add('box', (x0, LOW + 1.7, -1.6), size=(14, 2.7, 2.7), round=.25, color='#59636b', finish='satin', texture='metal'); add('box', (x0, LOW + 1.0, -1.6), size=(14.04, .22, 2.74), color='#1d5fa8', finish='satin')
    for k in range(6): add('box', (x0 - 5.6 + k * 2.25, LOW + 2.1, -.23), size=(1.4, .9, .06), round=.03, color='#0a0e12', finish='glossy')
add('sphere', (0, -.9, .4), radius=.01, color='#a9c6ff', glow=.1, scale=0, light=30, reach=11, anim=[(BREAK, dict(scale=0)), (BREAK + 1, dict(scale=1))]); add('sphere', (.5, LOW + 3, 7.5), radius=.01, color='#7fb0ff', glow=.1, light=120, reach=18)
for x in (-5.5, 5.5): add('sphere', (x, LOW + 3.1, 2.2), radius=.01, color='#8fb8ff', glow=.1, light=75, reach=14)
for i in range(22): add('mesh', (rnd(-7, 7), LOW + rnd(-.12, .1), rnd(-3.6, -1.8)), rotation=(rnd(0, 360), rnd(0, 360), rnd(0, 360)), points=[(-.4, -.2, -.3), (.45, -.15, -.25), (.3, -.2, .4), (-.35, -.18, .3), (0, .3, 0)], faces=[(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (3, 2, 1, 0)], color='#33383f', texture='concrete', scale=0, anim=[(29.0, dict(scale=0)), (29.3, dict(scale=1))])

note('--- Fighters ---')
for n in ('menace', 'mara'): L.append(f'  - {{id: {n}, shape: model, file: models/{n}.glb, keep_origin: true, clip: Fight}}')
BP = lambda who, b, t: point((PM if who is M else PR)[min(N - 1, max(0, int(round(TM[0](t) * FPS))))], b)
note('--- Sparks, water and power ---')
hits = {BLUE: [], ORANGE: [], '#dfe9ff': []}
FX = []                                                   # (film time, kind, strength) for the soundtrack
def flash(p, t, c, r=.12, big=1.0, hold=.03, fade=.12, power=True):
    FX.append((float(TM[0](t)), 'flash', float(big)))
    add('sphere', p, radius=r * .7, color=c, glow=1.3, scale=0, anim=[(t - .03, dict(scale=0)), (t, dict(scale=big)), (t + hold, dict(scale=big)), (t + hold + fade, dict(scale=0))])
    if power: hits[c].append((TM[0](t), p, hold + fade + .1))
def sparks(p, t, c, n=9, sp=4.5, dirn=None, life=.3, size=.012):
    FX.append((float(TM[0](t)), 'sparks', float(n)))
    for _ in range(n):
        d = np.array([random.gauss(0, 1), random.gauss(.4, .8), random.gauss(0, 1)]); d = unit(d + (np.array(dirn) * 1.4 if dirn is not None else 0)); s = rnd(.4, 1) * sp; f = life * rnd(.6, 1.2); q = np.array(p) + d * s * f - np.array([0, 2.2 * f * f, 0]); ln = rnd(.05, .16)
        add('tube', p, path=[tuple(-d * ln), (0, 0, 0)], radius=[0, size], sides=5, color=c, glow=2.2, scale=0, anim=[(t - .02, dict(at=p, scale=0)), (t + .01, dict(scale=1)), (t + f * .6, dict(scale=.8)), (t + f, dict(at=q, scale=0))])
def splash(p, t, n=8, sp=2.2, size=.022, up=1.0):
    for _ in range(n):
        a = rnd(0, 2 * pi); s = rnd(.3, 1) * sp; f = rnd(.28, .5) * (1 + .15 * sp); u = rnd(.5, 1) * sp * .55 * up; q = [np.array(p) + np.array([cos(a) * s * f * k, u * 4 * k * (1 - k) * f * 1.6, sin(a) * s * f * k]) for k in (0, .25, .5, .75, 1)]; r = size * rnd(.3, .75)
        add('sphere', p, radius=r, sides=8, scale=0, color='#a9c0d4', finish='glossy', roughness=.05, anim=[(t - .02, dict(at=q[0], scale=0)), (t + .02, dict(scale=(.7, 1.7, .7)))] + [(t + f * k, dict(at=w)) for k, w in zip((.25, .5, .75), q[1:4])] + [(t + f * .8, dict(scale=(.8, 1.2, .8))), (t + f, dict(at=q[4], scale=0))])
def ring(p, t, c, size, dur, thick=.03, rot=(0, 0, 0), glow=1.5):
    pts = [(cos(a), 0, sin(a)) for a in [k * pi / 16 for k in range(33)]]
    add('tube', p, rotation=rot, path=pts, radius=thick / max(1, size) * 1.3, sides=6, color=c, scale=0, **(dict(glow=glow) if glow else dict(finish='glossy', roughness=.05)), anim=[(t - .02, dict(scale=0)), (t, dict(scale=(.15, 1, .15))), (t + dur * .4, dict(scale=(size * .65, .8, size * .65))), (t + dur, dict(scale=(size, .15, size))), (t + dur + .04, dict(scale=0))])
def trail(who, bone, t0, t1, c, r=.035, off=(0, 0, 0), fade=.16):
    t0, t1 = TM[0](t0), TM[0](t1); fr = range(int(t0 * FPS), int(t1 * FPS) + 1); ps = []
    for i in fr:
        Q = (PM if who is M else PR)[i]; ps.append(tuple(Q[1][bone] + Q[0][bone] @ np.array(off)))
    for a in range(len(ps) - 1):
        k = (a + 1) / len(ps); t = t0 + (a + 1) / FPS; A, B = np.array(ps[max(0, a - 1)]), np.array(ps[a + 1])
        if np.linalg.norm(A - B) < .02: continue
        add('tube', (0, 0, 0), path=[tuple(A), ps[a], tuple(B)], radius=[r * k * .5, r * k * .7, r * k * .8], sides=6, color=c, glow=1.3, scale=0, raw=True, anim=[(t - .03, dict(scale=0)), (t, dict(scale=1)), (t + fade * .5, dict(scale=1)), (t + fade, dict(scale=0))])
def jag(a, b, n=7, amp=.12): a, b = np.array(a), np.array(b); return [tuple(a + (b - a) * k / n + (0 if k in (0, n) else 1) * np.array([rnd(-amp, amp) for _ in range(3)])) for k in range(n + 1)]
def arcs(fa, fb, t0, t1, c, every=.07, r=.012, amp=.12):
    t = t0
    while t < t1:
        a, b = fa(t), fb(t); add('tube', (0, 0, 0), path=jag(a, b, 13, amp * .7), radius=[r * .6, r * .4, r * .6, r * .3, 0], sides=5, color=c, glow=2.6, scale=0, anim=[(t - .01, dict(scale=0)), (t, dict(scale=1)), (t + every * .8, dict(scale=1)), (t + every * .8 + .01, dict(scale=0))]); t += every
def orb(who, bone, t0, t1, c, r0, r1, power, off=(0, -.06, .02), rise=.4):
    ks = []; t0, t1 = TM[0](t0), TM[0](t1)
    for i in range(int(t0 * FPS), int(t1 * FPS) + 1):
        Q = (PM if who is M else PR)[min(N - 1, i)]; t = i / FPS; g = min(1, (t - t0) / rise) * min(1, max(0, (t1 - t) / .1)); s = (r0 + (r1 - r0) * (t - t0) / (t1 - t0)) * g * (1 + .12 * sin(t * 40)); ks.append((t, dict(at=Q[1][bone] + Q[0][bone] @ np.array(off), scale=max(0, s))))
    ks.append((ks[-1][0] + .04, dict(at=ks[-1][1]['at'], scale=0)))
    p = ks[0][1]['at']; add('sphere', p, radius=.024, color=c, glow=2, scale=0, raw=True, anim=ks); add('sphere', p, radius=.004, color=c, glow=.2, scale=0, light=power * .28, reach=6, raw=True, anim=[(t, dict(at=d['at'], scale=min(1, d['scale']))) for t, d in ks])

# walking and running splashes, from where their feet really land
for who, P_ in ((M, PM), (R, PR)):
    for b in ('FootR', 'FootL'):
        last = -1
        for i in range(2, N - 1):
            t = i / FPS; g = LOW if t > TL - .02 else 0
            if TB + .1 < t < TL - .02 or ACT3(RIDE) - .2 < t < ACT3(OFF) + .2 or t - last < .22: continue
            y0, y1 = P_[i - 1][1][b][1] - g - who.ank, P_[i][1][b][1] - g - who.ank
            if y0 > .02 >= y1: last = t; TM[0] = lambda q: q; p = P_[i][1][b].copy(); p[1] = g + .05; w = g < 0; splash(p, t, 5 if not w else 8, 1.3 if not w else 2.2, .014 if not w else .02); ring(p, t, '#9db4c8', .55 if not w else .9, .5, .008, glow=0)
TM[0] = spine; ME = np.array
#  7.6-9.0 first clash
orb(M, 'HandR', 7.7, 9.0, BLUE, .5, 1.1, 16); orb(R, 'HandL', 7.8, 9.0, ORANGE, .5, 1.0, 14)
c0 = ME((.02, 1.36, .06)); flash(c0, 8.6, '#dfe9ff', .13, 1.3, .06, .2); sparks(c0, 8.6, ORANGE, 16, 6); sparks(c0, 8.6, BLUE, 16, 6); ring(c0, 8.6, ORANGE, 2.4, .38, .018, (90, 0, 0)); ring((0, .05, 0), 8.62, '#a9c0d4', 3.4, .6, .03, glow=0); splash((0, .06, 0), 8.61, 40, 4.4, .024, .7); arcs(lambda t: c0 + ME((rnd(-.1, .1), 0, 0)), lambda t: c0 + ME((rnd(-.7, .7), rnd(-.7, .7), rnd(-.4, .4))), 8.6, 8.98, BLUE); arcs(lambda t: c0, lambda t: c0 + ME((rnd(-.7, .7), rnd(-.7, .7), rnd(-.4, .4))), 8.62, 8.98, ORANGE)
#  body blows: spray and a small burst where they land
def blow(p, t, c='#dfe9ff', n=7, drops=9, d=None): flash(p, t, c, .05, 1, .02, .08); sparks(p, t, c, n, 3.6, d, .22, .008); splash(p, t, drops, 2.0, .013)
blow(BP(R, 'gut', 10.2), 10.2); blow(BP(M, 'HandR', 9.82), 9.82, ORANGE, 12, 6); blow(BP(M, 'KneeL', 11.18), 11.18); blow(BP(M, 'face', 11.6), 11.6, '#dfe9ff', 6, 14, (-1, .3, 0)); blow(BP(M, 'chest', 12.22), 12.22, ORANGE, 18, 22, (-1, .2, 0)); trail(R, 'FootR', 12.02, 12.26, ORANGE, .045, (0, -.05, .05)); ring(BP(M, 'chest', 12.22), 12.22, ORANGE, 1.2, .24, .012, (90, 0, 0))
for t in np.arange(12.36, 12.8, .06):                     # his boots skid
    for b in ('FootR', 'FootL'): p = BP(M, b, t); p[1] = .05; splash(p, t, 4, 1.7, .016)
#  13.9-16.2 the car
hand = lambda t: BP(M, 'TipR', t)
def carat(t):
    for a, b in zip(cp, cp[1:]):
        if a[0] <= t <= b[0]: f = (t - a[0]) / (b[0] - a[0]); return ME(a[1]) * (1 - f) + ME(b[1]) * f + ME((rnd(-1.6, 1.6), rnd(.3, 1.2), rnd(-.7, .7)))
orb(M, 'HandR', 13.9, 15.25, BLUE, .4, 1.5, 26)
for _ in range(3): arcs(hand, carat, 14.0 + _ * .02, 15.12, BLUE, .08, .016, .3)
for _ in range(2): arcs(carat, carat, 14.0 + _ * .03, 15.6, BLUE, .09, .018, .3)
for t in np.arange(15.22, 15.95, .05): p = BP(R, 'Hips', t); p[1] = .05; p[0] += .1; splash(p, t, 7, 2.6, .02, .8)
for t, x in ((15.9, 9.2), (16.0, 10.4)): splash((x, .1, .3), t, 14, 4, .03); sparks((x, .6, .3), t, '#ffb46a', 22, 7, (1, .5, 0), .5, .014)
hits['#dfe9ff'].append((TM[0](15.9), ME((9.2, 1, 1.4)), .3))
#  16.6-17.9 spinning kicks
for i, tk in enumerate((17.05, 17.4, 17.78)): trail(R, 'FootR', tk - .28, tk + .04, ORANGE, .05, (0, -.06, .06), .24); p = BP(R, 'FootR', tk); blow(p, tk, ORANGE, 16 if i < 2 else 26, 10, (-1, .2, .3)); hits[BLUE].append((TM[0](tk), p, .1))
orb(R, 'FootR', 16.75, 18.0, ORANGE, .4, .8, 16, (0, -.05, .06)); splash((-2.25, .05, 0), 18.18, 16, 2.4, .02)
#  18.8-21.4 sweep, falling fist
for t in np.arange(18.8, 19.2, .042): p = BP(M, 'FootR', t); p[1] = .06; splash(p, t, 7, 2.4, .02)
blow(BP(R, 'FootL', 18.95), 18.96); splash((-1.75, .05, 0), 19.33, 34, 3.2, .024); ring((-1.7, .05, 0), 19.33, '#a9c0d4', 1.7, .5, .02, glow=0)
orb(M, 'HandR', 19.6, 20.75, BLUE, .5, 1.9, 40); trail(M, 'HandR', 20.36, 20.63, BLUE, .06); arcs(lambda t: BP(M, 'HandR', t), lambda t: BP(M, 'HandR', t) + ME((rnd(-.5, .5), rnd(-.5, .5), rnd(-.5, .5))), 19.8, 20.62, BLUE)
c1 = ME((-.86, .06, .02)); flash(c1, 20.62, BLUE, .22, 1.2, .05, .2); sparks(c1, 20.62, BLUE, 26, 7, (0, .8, 0), .4); ring(c1, 20.62, BLUE, 2.6, .42, .02); splash(c1, 20.63, 60, 5, .028, 1.3)
def rubble(p, t, n, sp, size=.09, end=None):
    for _ in range(n):
        a = rnd(0, 2 * pi); s = rnd(.3, 1) * sp; f = rnd(.45, .8); u = rnd(.6, 1.2) * sp * .5; g = p[1]; q = [ME(p) + ME([cos(a) * s * f * k, max(0, u * 4 * k * (1 - k) * f), sin(a) * s * f * k]) for k in (0, .25, .5, .75, 1)]; r = size * rnd(.4, 1.2); ks = [(t - .02, dict(at=q[0], scale=0, rotation=(0, 0, 0))), (t + .02, dict(scale=1))] + [(t + f * k, dict(at=w, rotation=[k * rnd(-400, 400) for _ in range(3)])) for k, w in zip((.25, .5, .75, 1), q[1:])] + [(end or t + 2.5, dict(scale=1)), ((end or t + 2.5) + .05, dict(scale=0))]
        add('mesh', p, points=[(-r, -r * .6, -r * .7), (r, -r * .5, -r * .8), (r * .7, -r * .6, r), (-r * .9, -r * .5, r * .7), (rnd(-.3, .3) * r, r * .8, 0)], faces=[(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (3, 2, 1, 0)], color='#4a4f57', texture='concrete', scale=0, anim=ks)
rubble(c1, 20.62, 26, 4.2, end=BREAK)
#  22.25 the wall
w0 = ME((.8, 1.45, FR + .13)); flash(w0 + ME((0, 0, .1)), 22.25, '#dfe9ff', .1, 1, .03, .12); splash(w0, 22.25, 30, 3, .018); rubble(w0, 22.25, 18, 2.6, .06)
for i in range(13):
    a = i * 2 * pi / 13 + rnd(-.2, .2); p = [(.8, 1.42, FR + .125)]; q = 0
    for s in range(4): q += rnd(.12, .4); a += rnd(-.4, .4); p.append((.8 + cos(a) * q, 1.42 + sin(a) * q, FR + .125))
    add('tube', (0, 0, 0), path=p, radius=[.03, .02, .014, .008, 0], sides=5, color='#0a0b0d', scale=0, anim=[(22.23, dict(scale=0)), (22.27, dict(scale=1))])
orb(R, 'FootR', 22.75, 23.7, ORANGE, .3, .8, 12, (0, -.05, .06)); orb(R, 'FootL', 22.75, 23.7, ORANGE, .3, .8, 12, (0, -.05, .06)); splash((.8, .8, FR + .15), 22.93, 16, 2.4, .016); trail(R, 'FootL', 23.0, 23.7, ORANGE, .03, (0, -.06, .06), .3); trail(R, 'FootR', 23.0, 23.7, ORANGE, .03, (0, -.06, .06), .3)
p = BP(M, 'Chest', 24.62); p[1] = .06; splash(p, 24.6, 60, 4.4, .028); ring(p, 24.6, '#a9c0d4', 2.8, .6, .03, glow=0); rubble(p, 24.6, 10, 2.6, .05); hits['#dfe9ff'].append((TM[0](24.6), p + ME((0, .8, .8)), .2))
#  25.4-26.6 the collision that breaks the street
orb(M, 'HandR', 25.48, 26.6, BLUE, .5, 2.0, 34); orb(R, 'HandR', 25.48, 26.6, ORANGE, .5, 2.0, 34)
c2 = ME((0, 1.33, 0)); flash(c2, 26.3, '#dfe9ff', .2, 1.4, .1, .22); sparks(c2, 26.3, BLUE, 26, 8, (1, .2, 0), .4); sparks(c2, 26.3, ORANGE, 26, 8, (-1, .2, 0), .4); ring(c2, 26.3, '#dfe9ff', 3, .3, .02, (90, 0, 0)); ring((0, .06, 0), 26.32, '#a9c0d4', 5, .6, .05, glow=0); splash((0, .06, 0), 26.32, 60, 6, .03, 1.2); arcs(lambda t: c2, lambda t: c2 + ME((rnd(.2, 1.4), rnd(-1.2, .8), rnd(-.8, .8))), 26.3, 26.62, ORANGE, .05); arcs(lambda t: c2, lambda t: c2 + ME((rnd(-1.4, -.2), rnd(-1.2, .8), rnd(-.8, .8))), 26.3, 26.62, BLUE, .05)
#  the fall: hanging rain and broken street
for i in range(70):
    a, d, y = rnd(0, 2 * pi), rnd(.8, 2.5), rnd(-1.2, 3); k = rnd(.75, 1.1); add('sphere', (cos(a) * d, y, sin(a) * d), radius=rnd(.012, .028), sides=8, color='#b5cbe0', finish='glossy', roughness=.05, scale=0, anim=[(26.6, dict(scale=0)), (26.7, dict(scale=(.8, 1.4, .8)))] + [(t, dict(at=(cos(a) * d, max(LOW, y + fallen(t) * k), sin(a) * d))) for t in (26.6, 27, 27.4, 27.8, 28.2, 28.6, 28.9, 29.2)] + [(29.15, dict(scale=(.8, 1.6, .8))), (29.2, dict(scale=0))])
orb(R, 'HandR', 27.1, 27.85, ORANGE, .5, 1.6, 26); blow(BP(R, 'HandR', 27.65), 27.65, ORANGE, 22, 20, (-1, .2, 0)); orb(M, 'HandR', 27.95, 29.1, BLUE, .4, 1.0, 20); blow(BP(M, 'HandL', 28.85), 28.85, '#dfe9ff', 10, 14)
for x in (-1.5, 1.5): splash((x, LOW + .06, 0), 29.39, 70, 6.5, .034, 1.5); ring((x, LOW + .07, 0), 29.4, '#a9c0d4', 3.4, .8, .05, glow=0); ring((x, LOW + .07, 0), 29.52, '#a9c0d4', 2.4, .9, .03, glow=0)
hits['#dfe9ff'].append((TM[0](29.4), ME((0, LOW + 1.2, 1.5)), .3))
#  31-34.3
for a, t, d in ((R, 31.62, (1, .2, 0)), (M, 31.95, (-1, .2, 0)), (M, 33.25, (-1, .2, 0)), (R, 33.6, (1, .2, 0))): blow(BP(a, 'face', t), t, ORANGE if a is M else BLUE, 13, 16, d)
blow(BP(R, 'gut', 32.3), 32.3, BLUE, 12, 14); blow(BP(M, 'gut', 32.75), 32.75, ORANGE, 12, 14)
for a in (M, R): blow(BP(a, 'face', 34.12), 34.12, ORANGE if a is M else BLUE, 24, 30)
splash((0, LOW + .06, 0), 34.14, 40, 4, .026)
for x in (-1, 1):
    for t in np.arange(34.45, 34.9, .06): p = BP(M if x < 0 else R, 'FootR', t); p[1] = LOW + .06; splash(p, t, 5, 2.4, .02)
#  35-38.6 the last punch: water rises, everything hangs
orb(M, 'HandR', 35.2, 38.56, BLUE, .5, 2.2, 34); orb(R, 'HandR', 35.2, 38.56, ORANGE, .5, 2.2, 34)
for who, c in ((M, BLUE), (R, ORANGE)):
    for k in range(3): arcs(lambda t: BP(who, 'HandR', t), lambda t: BP(who, random.choice(['Head', 'ElR', 'KneeR', 'ArmL', 'Hips']), t) + ME((rnd(-.3, .3), rnd(-.3, .3), rnd(-.3, .3))), 35.4 + k * .03, 36.4, c, .09, .012, .14)
    for k in range(4): arcs(lambda t: BP(who, 'FootL', t), lambda t: (lambda q: ME((q[0] + rnd(-1.8, 1.8), LOW + .08, q[2] + rnd(-1.6, 1.6))))(BP(who, 'FootL', t)), 35.5 + k * .04, 36.4, c, .11, .012, .1)
    arcs(lambda t: BP(who, 'HandR', t), lambda t: BP(who, 'HandR', t) + ME((rnd(-.6, .6), rnd(-.6, .6), rnd(-.6, .6))), 36.4, 38.5, c, .07, .014, .12)
for i in range(130):
    x, z, h = rnd(-5, 5), rnd(-2.8, 3.4), rnd(.2, 2.9); t0 = 35.3 + rnd(0, .9); d = unit(ME((x, (h - 1.6) * .6, z)) + 1e-6); p0, p1 = ME((x, LOW, z)), ME((x, LOW + h, z)); q = p1 + d * rnd(4, 7); q[1] = max(LOW, q[1] - 1); s = (1, 1.15, 1)
    add('sphere', p0, radius=rnd(.012, .036), sides=10, color='#b5cbe0', finish='glossy', roughness=.03, scale=0, anim=[(t0, dict(at=p0, scale=0)), (t0 + .15, dict(scale=s)), (t0 + 1.4, dict(at=p1 - ME((0, .12, 0)))), (38.55, dict(at=p1, scale=s)), (38.8, dict(at=p1 + (q - p1) * .7, scale=(1.6, 1.0, 1.6))), (39.1, dict(at=q, scale=0))])
c3 = ME((0, LOW + 1.73, 0)); flash(c3, 37.85, '#dfe9ff', .16, 1.3, .64, .06); arcs(lambda t: c3, lambda t: c3 + ME((rnd(-1.3, -.1), rnd(-1.2, 1), rnd(-.9, .9))), 37.85, 38.55, BLUE, .05, .016, .16); arcs(lambda t: c3, lambda t: c3 + ME((rnd(.1, 1.3), rnd(-1.2, 1), rnd(-.9, .9))), 37.87, 38.55, ORANGE, .05, .016, .16); sparks(c3, 37.86, BLUE, 24, 3, (1, 0, 0), .7); sparks(c3, 37.86, ORANGE, 24, 3, (-1, 0, 0), .7); ring(c3, 37.86, '#dfe9ff', 1.7, .68, .014, (90, 0, 0))
flash(c3, 38.56, '#dfe9ff', .5, 3.4, .08, .3); ring(c3, 38.58, BLUE, 7, .5, .05, (82, 0, 14)); ring(c3, 38.62, ORANGE, 7, .5, .05, (98, 0, -14)); ring((0, LOW + .1, 0), 38.6, '#a9c0d4', 9, .7, .16, glow=0); ring((0, LOW + .1, 0), 38.7, '#a9c0d4', 7, .8, .1, glow=0); splash((0, LOW + .08, 0), 38.6, 120, 9, .04, 1.2); sparks(c3, 38.57, BLUE, 30, 9, None, .6, .018); sparks(c3, 38.57, ORANGE, 30, 9, None, .6, .018)
for x in (-2, 2): splash((x * .85, LOW + .06, 0), 39.05, 18, 3, .024)
splash((2.1, LOW + .06, .4), 41.95, 14, 1.8, .02); splash((-2.1, LOW + .06, -.4), 42.2, 14, 1.8, .02)
for i in range(46): x, z, t = rnd(-3, 3), rnd(-2.3, 2.3), rnd(39.4, 44.6); f = .62; add('tube', (x, -.5, z), path=[(0, 0, 0), (0, .3, 0)], radius=.006, sides=4, color='#b5cbe0', glow=.18, scale=0, anim=[(t, dict(at=(x, -.5, z), scale=0)), (t + .02, dict(scale=1)), (t + f, dict(at=(x, LOW + .05, z), scale=1)), (t + f + .01, dict(scale=0))]); ring((x, LOW + .06, z), t + f, '#8ea6ba', .3, .45, .005, glow=0)
# ---- the extra rounds
COL = dict(o=ORANGE, b=BLUE, w='#dfe9ff', x='#dfe9ff')
for rnd_, t, who, where, c, k in BLOWS:
    TM[0] = {1: ACT1, 2: ACT2, 3: ACT3}[rnd_]; c = COL[c]; train = rnd_ == 3 and RIDE < t < OFF
    if isinstance(who, str):
        p = ME(where, float)
        if who == 'ground':
            flash(p, t, c, .07 * k ** .5); sparks(p, t, c if c != '#dfe9ff' else '#cfe0ff', int(8 * k), 3.4 + k, (0, .7, 0), .35); ring(p, t, '#a9c0d4' if not train else c, .8 * k, .45, .02, glow=0 if not train else 1.2)
            splash(p, t, int((22 if not train else 7) * k), 1.6 + k, .022)
            if not train and c != '#dfe9ff': rubble(p, t, int(5 * k), 1.8 + .5 * k, .06, end=t + 1.2)
        else:
            flash(p, t, c, .17, 1.2, .1, .2); ring(p, t, c, 2.4, .4, .02, (90, 0, 0)); sparks(p, t, BLUE, 26, 7); sparks(p, t, ORANGE, 26, 7); splash(p, t, 30, 4, .02)
            arcs(lambda q: p, lambda q: p + ME((rnd(-1, 0), rnd(-.8, .8), rnd(-.6, .6))), t, t + .36, BLUE, .05); arcs(lambda q: p, lambda q: p + ME((rnd(0, 1), rnd(-.8, .8), rnd(-.6, .6))), t, t + .36, ORANGE, .05)
    else:
        q0 = BP(M if who is R else R, 'Hips', t); p = BP(who, where, t); d = p - q0; d[1] = .4; blow(p, t, c, int(9 * k), int(10 * k), d)
        if k > 1.5: ring(p, t, c, .5 * k, .24, .012, (90, 0, 0))
TM[0] = ACT1
trail(R, 'KneeR', .8, 1.0, ORANGE, .035); trail(R, 'FootR', 3.6, 3.92, ORANGE, .04, (0, -.05, .08), .25); trail(M, 'HandR', 4.02, 4.22, BLUE, .05); trail(R, 'FootR', 6.2, 6.42, ORANGE, .045, (0, -.05, .06)); trail(R, 'FootR', 7.62, 7.8, ORANGE, .04)
for t in ME([3.62, 3.68, 3.74, 3.8, 3.86, 3.92]): p = BP(R, 'FootR', t); p[1] = .06; splash(p, t, 7, 2.4, .02)
for t in np.arange(9.4, 9.8, .06): p = BP(R, 'FootR', t); p[1] = .05; splash(p, t, 6, 2, .018)
for t in np.arange(11.34, 11.7, .05): p = BP(M, 'FootR', t); p[1] = .05; splash(p, t, 7, 2.2, .02)
orb(M, 'HandR', 5.0, 5.4, BLUE, .4, 1, 14)
TM[0] = ACT2; ROCK = lambda q: [(-q, -q * .7, -q * .8), (q, -q * .8, -q), (q * .8, -q * .6, q), (-q * .9, -q * .8, q * .8), (q * .2, q, -q * .1), (-q * .6, q * .7, q * .3)]; RF = [(0, 1, 4), (1, 2, 4), (2, 3, 5), (2, 5, 4), (3, 0, 5), (0, 4, 5), (3, 2, 1, 0)]
orb(M, 'HandR', .4, 3.2, BLUE, .4, 1.2, 24)
for i, (t0, t1) in enumerate(CHUNKS):
    q = .24 + .04 * i; g = ME((-2.9 + .5 * i, -.2, (-.9, .8, -.7, .6)[i])); hov = ME((-2.7 + .15 * i, 1.7 + .2 * (i % 2), (-.8, .7, -.6, .5)[i])); aim = [ME((2.35, 1.36, -.12)), ME((1.62, 1.22, .02)), ME((2.0, 1.42, .1)), ME((2.3, 1.42, 0))][i]; far = ME(aim) + (ME(aim) - hov) * 1.6; hit = i in (1, 2)
    ks = [(0, dict(at=g, rotation=(0, 0, 0), scale=0)), (.45 + i * .1, dict(at=g, scale=0)), (.5 + i * .1, dict(scale=1)), (1.1 + i * .08, dict(at=hov, rotation=(40, 60 * i, 30))), (t0, dict(at=hov + ME((0, .12, 0)), rotation=(90, 90 * i, 60))), (t1, dict(at=aim, rotation=(300, 90 * i, 200), scale=1))] + ([(t1 + .02, dict(scale=0))] if hit else [(t1 + .45, dict(at=far, rotation=(700, 90 * i, 500), scale=1)), (t1 + .5, dict(scale=0))])
    add('mesh', g, id=f'chunk-{i}', points=ROCK(q), faces=RF, color='#575d66', texture='concrete', scale=0, anim=ks); arcs(lambda t: BP(M, 'HandR', t), lambda t: hov + ME((rnd(-.2, .2), rnd(-.2, .2), rnd(-.2, .2))), .6 + i * .1, t0, BLUE, .09, .013)
    rubble(tuple(g * ME((1, 0, 1)) + ME((0, .03, 0))), .5 + i * .1, 4, 1.2, .05, end=1.6)
    if hit: flash(aim, t1, ORANGE, .1); sparks(aim, t1, ORANGE, 20, 6, (-1, .3, 0)); rubble(tuple(aim), t1, 16, 3.4, .07, end=t1 + 1)
orb(R, 'HandR', 2.05, 2.35, ORANGE, .5, 1, 16); trail(R, 'FootR', 2.62, 2.88, ORANGE, .045, (0, -.05, .06), .25)
def wave(x0, x1, t0, t1, h, wide=2.1):                     # a rolling wall of water: curling tongues, foam and spray
    for k in range(760):                                  # each drop rides the wave: up its back, over the lip and down its face
        z = rnd(-wide, wide); hh = h * (1 - .7 * (z / wide) ** 2); a0 = rnd(0, 1); r = rnd(.006, .021) * (1.3 - .7 * a0); ks = [(t0, dict(at=(x0, .02, z), scale=0))]
        for q in range(1, 8):
            u = q / 7; a = min(1, a0 * min(1, u * 2.2)); lip = max(0, a - .6) / .4; t = t0 + (t1 - t0) * u; ks.append((t, dict(at=(x0 + (x1 - x0) * u + rnd(-.1, .1) - lip * .5 + .15 * (1 - a), .03 + hh * sin(a * pi * .55), z + rnd(-.05, .05)), scale=(1.1, 1.9, 1.1) if a < .8 else (2.2, .9, 1.2))))
        ks += [(t1 + rnd(.2, .4), dict(at=(x1 - rnd(.1, 1.4), .02, z * 1.2), scale=.4)), (t1 + .42, dict(scale=0))]
        add('sphere', (x0, 0, z), radius=r, sides=8, color=random.choice(['#a9c9de', '#c4dcea', '#86aecb']), finish='glossy', roughness=.08, scale=0, anim=ks)
    for q in np.arange(t0 + .05, t1, .04): u = (q - t0) / (t1 - t0); splash((x0 + (x1 - x0) * u, h * .8 * min(1, u * 3), rnd(-1.2, 1.2)), q, 14, 2.8, .024)
wave(1.5, -1.9, 3.82, 4.62, 1.75); splash((-1.9, .8, 0), 4.62, 70, 5, .028); orb(R, 'HandR', 4.2, 4.8, ORANGE, .5, 1.6, 26); trail(R, 'HandR', 4.52, 4.72, ORANGE, .045)
trail(R, 'FootL', 7.7, 8.1, ORANGE, .035, (0, -.05, .06), .3); trail(R, 'FootR', 7.7, 8.1, ORANGE, .035, (0, -.05, .06), .3); trail(M, 'FootR', 9.16, 9.34, BLUE, .04); orb(M, 'FootR', 10.9, 11.7, BLUE, .4, 1.3, 22, (0, .1, .02)); orb(R, 'FootR', 10.9, 11.7, ORANGE, .4, 1.3, 22, (0, .1, .02)); ring((-.62, .06, 0), 11.26, '#a9c0d4', 4, .6, .04, glow=0); splash((-.62, .06, 0), 11.26, 50, 5, .026)
for t in np.arange(12.16, 12.46, .05):
    for w in (M, R): p = BP(w, 'FootR', t); p[1] = .05; splash(p, t, 6, 2.2, .02)
# ---- the train, in its own stretch of tunnel at z = 60
TM[0] = ACT3; Y3 = LOW; note('--- The train ---')
add('sphere', (-24, LOW + 2.2, 2.4), radius=.5, color='#eaf2ff', glow=3, scale=0, light=160, reach=40, anim=[(.4, dict(at=(-29, LOW + 2.2, 2.4), scale=0)), (.6, dict(scale=.15)), (2.2, dict(at=(-15, LOW + 2.2, 2.4), scale=1.6)), (2.31, dict(scale=0))])
for i in range(16): ring((rnd(-3, 3), LOW + .07, rnd(-1.5, 2)), .5 + i * .1, '#9db4c8', .8, .5, .012, glow=0)
for x0 in (-17.4, 0, 17.4):
    kids = [o('box', (0, -.1, 0), size=(17, .2, 2.7), round=.08, color='#4d565f', finish='satin', texture='metal'), o('box', (0, -1.4, 0), size=(17, 2.5, 3.0), round=.12, color='#5a646d', finish='satin', texture='metal'), o('box', (0, -1.9, 0), size=(17.04, .22, 3.06), color='#1f66c0', finish='satin')]
    for k in range(9): kids += [o('box', (-7.2 + k * 1.8, .015, 0), size=(.07, .05, 2.6), color='#3b434b', finish='metal'), o('box', (-7.2 + k * 1.8, -1.0, 1.52), size=(1.2, .8, .05), round=.03, color='#dbe8ff', glow=.55)]
    for z in (-1.15, 1.15): kids.append(o('box', (0, .03, z), size=(16.8, .06, .1), color='#39414a', finish='metal'))
    for x in (-5.8, 6.1): kids.append(o('box', (x, .16, 0), size=(1.8, .3, 1.3), round=.06, color='#454e57', finish='satin'))
    add('group', (x0, LOW, Z), kids=kids)
for x in (-8.7, 8.7): add('box', (x, LOW - 1.3, Z), size=(.5, 2.2, 2.2), color='#14171b')
for z in (-4.4, 4.4): add('box', (0, LOW + .6, Z + z), size=(130, 8, .3), color='#2b3238', texture='concrete')
add('box', (0, LOW + 4.5, Z), size=(130, .3, 9), color='#262c32', texture='concrete'); add('box', (0, LOW - 3.2, Z), size=(130, .3, 9), color='#101316')
SPD, GAP = 24.0, 7.0
i = 0; t = RIDE - 2.7
while t < 16.2:
    k = [o('box', (0, 0, -4.1), size=(.5, 8, .4), color='#4b565e', texture='concrete'), o('box', (0, 0, 4.1), size=(.5, 8, .4), color='#4b565e', texture='concrete'), o('box', (0, 3.8, 0), size=(.5, .4, 8.4), color='#4b565e', texture='concrete')]
    if i % 2: k += [o('box', (0, 2.2, z), size=(1.3, .12, .1), color=['#58e6d2', '#8fb8ff'][i // 2 % 2], glow=1.6) for z in (-3.86, 3.86)]
    add('group', (58, LOW + .6, Z), scale=0, kids=k, anim=[(t - .01, dict(at=(58, LOW + .6, Z), scale=0)), (t, dict(at=(58, LOW + .6, Z), scale=1)), (t + 116 / SPD, dict(at=(-58, LOW + .6, Z), scale=1)), (t + 116 / SPD + .01, dict(scale=0))]); i += 1; t += GAP / SPD
for j in range(3):                                        # three lamps sweep past again and again
    ks = [(0, dict(at=(16, LOW + 2.7, Z + 2.8), scale=0)), (RIDE - .02, dict(scale=0)), (RIDE - .01, dict(scale=1))]; per = 32 / SPD; t = RIDE - per * j / 3
    while t < OFF: ks += [(max(RIDE, t) + .002, dict(at=(16 - max(0, RIDE - t) * SPD, LOW + 2.7, Z + (2.8, -2.6, 2.4)[j]))), (t + per, dict(at=(-16, LOW + 2.7, Z + (2.8, -2.6, 2.4)[j])))]; t += per
    ks.sort(key=lambda q: q[0]); add('sphere', (16, LOW + 2.7, Z), radius=.01, color=['#7fe6d8', '#9fc0ff', '#7fd8ff'][j], glow=.2, scale=0, light=48, reach=13, anim=ks + [(OFF, dict(scale=1)), (OFF + .01, dict(scale=0))])
add('sphere', (.4, LOW + 2.4, Z + 3.4), radius=.01, color='#a9c4ff', glow=.1, light=70, reach=13)
bx = lambda t: .3 - (t - BEAM) * 15
add('box', (40, LOW + 1.55, Z), size=(.6, .5, 8), id='low-beam', color='#69747c', texture='concrete', scale=0, anim=[(BEAM - 2, dict(at=(bx(BEAM - 2), LOW + 1.55, Z), scale=0)), (BEAM - 1.99, dict(scale=1)), (BEAM + 1.2, dict(at=(bx(BEAM + 1.2), LOW + 1.55, Z), scale=1)), (BEAM + 1.21, dict(scale=0))])
add('box', (40, LOW + 1.32, Z), size=(.64, .06, 8), color='#ff3148', glow=1.2, scale=0, anim=[(BEAM - 2, dict(at=(bx(BEAM - 2), LOW + 1.32, Z), scale=0)), (BEAM - 1.99, dict(scale=1)), (BEAM + 1.2, dict(at=(bx(BEAM + 1.2), LOW + 1.32, Z), scale=1)), (BEAM + 1.21, dict(scale=0))])
for i in range(150):                                      # spray streaming over the roof
    t = rnd(RIDE, OFF - .5); y, z = rnd(.1, 3), rnd(-2.6, 3); add('tube', (12, LOW + y, Z + z), path=[(0, 0, 0), (rnd(.3, .8), 0, 0)], radius=.005, sides=4, color='#b5cbe0', glow=.25, scale=0, anim=[(t - .01, dict(at=(12, LOW + y, Z + z), scale=0)), (t, dict(scale=1)), (t + 1, dict(at=(-12, LOW + y - .3, Z + z), scale=1)), (t + 1.01, dict(scale=0))])
trail(R, 'FootR', 6.76, 6.95, ORANGE, .045, (0, -.05, .06)); orb(M, 'HandR', 7.5, 8.75, BLUE, .5, 1.6, 34)
for k in range(5): arcs(lambda t: ME((-1.2, LOW + .05, Z)), lambda t: ME((-1.2 + min(4.2, (t - 7.9) * 7) * rnd(.7, 1), LOW + .06, Z + rnd(-.9, .9))), 7.92 + k * .02, 8.7, BLUE, .06, .017, .13)
trail(R, 'FootR', 8.5, 8.84, ORANGE, .05, (0, -.05, .06), .25)
for t in np.arange(10.14, 11.0, .045): p = BP(R, 'Hips', t); p[1] = LOW + .05; sparks(p, t, '#ffd9b0' if rnd(0, 1) < .3 else ORANGE, 6, 4.5, (-1, .35, rnd(-.5, .5)), .35, .009)
orb(R, 'HandR', 11.1, 12.7, ORANGE, .4, 1.4, 26); orb(M, 'ElR', 11.3, 12.7, BLUE, .4, 1.0, 16)
for k in range(3): arcs(lambda t: BP(M, 'HandR', t), lambda t: BP(M, 'ArmR', t) + ME((rnd(-.2, .2), rnd(-.2, .2), rnd(-.2, .2))), 11.3 + k * .03, 12.7, ORANGE if k % 2 else BLUE, .08, .012, .13)
orb(M, 'HandR', 14.3, 15.98, BLUE, .5, 1.7, 40); orb(R, 'HandR', 14.3, 15.98, ORANGE, .5, 1.7, 40)
for t in np.arange(15.6, 16.8, .05):
    for z in (-1.5, 1.5): sparks((rnd(-5, 6), LOW - .3, Z + z), t, '#ffd9b0', 5, 6, (1, .6, 0), .4, .01)
for t in np.arange(17.24, 17.6, .06):
    for w in (M, R): p = BP(w, 'FootR', t); p[1] = LOW + .06; splash(p, t, 8, 2.8, .024)
TM[0] = spine
# three lamps shared by every hit: they jump to each one and flare
for c, hs in hits.items():
    ks = [(0, dict(at=(0, 1, 0), scale=0))]
    for t, p, d in sorted(hs, key=lambda q: q[0]):
        if ks[-1][0] >= t - .05: ks = [k for k in ks if k[0] < t - .06]
        p = ME(p, float) + ME((0, .15, .35)); g = (LOW if t > TB + 1 else 0) + 1.0; p[1] = max(p[1], g); ks += [(t - .045, dict(at=p, scale=0)), (t, dict(at=p, scale=1)), (t + d * .4, dict(at=p, scale=.7)), (t + d, dict(at=p, scale=0))]
    add('sphere', (0, 1, 0), radius=.003, color=c, glow=.2, scale=0, light=6.5, reach=7, raw=True, anim=ks)

# ---------------------------------------------------------------- Cameras
SH, clock = [], [0.0]
def shot(name, end, cam, tgt, to=None, tto=None, lens=30, **k):
    s = f'  - {{name: {name}, length: {fm(TM[0](end) - clock[0])}, lens: {fm(lens)}, camera: {v(cam)}, target: {v(tgt)}'
    if to is not None: s += f', camera_to: {v(to)}'
    if tto is not None: s += f', target_to: {v(tto)}'
    for a, b in k.items(): s += f', {a}: ' + (b if isinstance(b, str) else val(b))
    SH.append(s + '}'); clock[0] = TM[0](end)
def near(who, b, t, az, el, d): q = BP(who, b, t); return q, q + d * ME((sin(radians(az)) * cos(radians(el)), sin(radians(el)), cos(radians(az)) * cos(radians(el))))
def side(a, t0, t1, h=1.1, d=3.2, lens=28, side_=1, swing=0.0, low=None, **k):
    """A side-on camera that keeps both fighters in frame from t0 to t1."""
    c0, c1 = ((BP(M, 'Hips', t) + BP(R, 'Hips', t)) / 2 for t in (t0, t1)); g = LOW if TM[0](t0) > TB else 0; y = g + (low if low is not None else h)
    shot(a, t1, (c0[0] - swing, y, c0[2] + d * side_), (c0[0], g + h, c0[2]), (c1[0] + swing, y, c1[2] + d * side_), (c1[0], g + h, c1[2]), lens, **k)
def ROUND(n):
    RN = dict(rain=.85, wind=.12, visibility=150); DRY = dict(visibility=90); Y = LOW
    TM[0] = {1: ACT1, 2: ACT2, 3: ACT3}[n]
    if n == 1:
        side('She does not wait', .01, 1.05, 1.05, 3.7, 24, low=.4, shake=[.1, .7], **RN)
        side('Faster', 1.05, 2.58, 1.2, 2.5, 30, swing=.3, glide='steady', shake=.22, **RN)
        q = BP(M, 'Chest', 2.75); shot('Closer', 3.42, q + ME((1.0, .1, 1.9)), q + ME((.45, .1, 0)), q + ME((1.5, 0, 2.1)), q + ME((.55, .05, 0)), 32, shake=[.5, .2], **RN)
        side('Sweep, hammer, gone', 3.42, 4.66, .95, 4.0, 23, low=.3, shake=[.05, .7], **RN)
        side('Over her hip', 4.66, 5.96, 1.0, 3.7, 25, swing=.4, low=.75, shake=[.1, .8], **RN)
        shot('Heel drop', 6.72, (1.9, .3, 2.6), (.3, .75, 0), (2.3, .35, 2.7), (.6, .75, 0), 24, shake=[.6, .3], **RN)
        side('Caught', 6.72, 7.96, 1.15, 2.7, 29, swing=-.4, shake=.25, **RN)
        shot('The swing', 9.0, (.9, 2.5, 3.3), (.7, .85, 0), (-.6, 1.05, 3.7), (.2, 1.0, 0), 24, glide='steady', shake=.12, **RN)
        shot('She lands', 9.86, (4.6, .35, 1.5), (1.8, .95, 0), (5.0, .3, 1.2), (2.6, .6, 0), 25, shake=[.3, .1], **RN)
        q, c = near(R, 'face', 10.08, -62, 4, .95); shot('One breath', 10.24, c, q, c * .9 + q * .1, q, 46, focus=.9, blur=.35, **RN)
        shot('Dropkick', 12.0, (1.2, .55, 3.6), (.6, 1.0, 0), (-1.7, .4, 4.1), (-1.6, .8, 0), 23, shake=[.2, .5], **RN)
    if n == 2:
        shot('The street comes up', 1.4, (-4.9, .45, 1.9), (-1.6, 1.3, 0), (-4.6, .7, 1.7), (-1.6, 1.45, 0), 24, shake=[0, .3], **RN)
        shot('Four of them', 3.55, (-4.5, 1.35, 2.7), (1.4, 1.15, 0), (-1.0, 1.25, 2.7), (2.0, 1.0, 0), 27, shake=.25, **RN)
        shot('A wall of water', 4.42, (3.6, .5, 2.5), (.6, .9, 0), (2.4, .45, 3.0), (-.6, 1.05, 0), 21, shake=[.2, .6], **RN)
        shot('Through it', 5.2, (-.9, .7, 3.4), (-1.5, 1.15, 0), (-1.7, .75, 3.0), (-2.0, 1.15, 0), 25, shake=[.7, .2], **RN)
        shot('The clinch', 7.06, (-2.15, 1.3, 1.9), (-2.15, 1.3, 0), (-1.5, 1.42, 1.75), (-2.12, 1.38, 0), 32, glide='steady', shake=.2, **RN)
        shot('Up and over', 8.6, (-1.6, .7, 3.9), (-1.8, 1.25, 0), (-.7, .6, 4.1), (-.9, .9, 0), 24, shake=[.05, .8], **RN)
        side('Both boots', 8.6, 9.6, .95, 3.4, 26, low=.35, shake=[.1, .7], **RN)
        side('Turn and run', 9.6, 11.1, 1.0, 4.6, 22, low=.5, shake=.25, **RN)
        shot('Shin to shin', 11.68, (-1.5, 1.15, 2.6), (-.62, 1.15, 0), (.4, 1.0, 2.6), (-.62, 1.15, 0), 26, glide='steady', shake=[1, .2], **RN)
        shot('Apart', 12.62, (0, .6, 6.2), (0, 1.0, 0), (0, .5, 5.5), (0, .8, 0), 21, shake=[.5, .1], **RN)
        q, c = near(M, 'face', 13.0, 60, -6, .95); shot('Neither one is smiling', 13.3, c, q, c * .94 + q * .06, q, 45, focus=.9, blur=.35, **RN)
        q, c = near(R, 'face', 13.7, -58, -4, .95); shot('Neither one is done', 14.0, c, q, c * .94 + q * .06, q, 45, focus=.9, blur=.35, **RN)
    if n == 3:
        shot('Something is coming', 1.3, (2.7, Y + 1.3, 1.5), (-2.4, Y + 1.25, .2), (2.55, Y + 1.25, 1.35), (-2.6, Y + 1.3, .3), 28, shake=[.05, .5], visibility=70)
        shot('Jump', 2.3, (.4, Y + .5, 5.6), (0, Y + 1.2, 0), (0, Y + .7, 5.2), (0, Y + 1.7, 0), 23, shake=[.5, .9], visibility=70)
        shot('On the roof', 3.62, (4.6, Y + 1.7, Z + 2.9), (0, Y + .7, Z), (3.9, Y + 1.15, Z + 3.2), (0, Y + .8, Z), 22, shake=.3, **DRY)
        side('Close quarters at speed', 3.62, 5.45, 1.2, 2.9, 27, swing=.3, shake=.3, glide='steady', **DRY)
        q, c = near(M, 'face', 5.7, 66, -4, .95); shot('He sees it first', 5.86, c, q, c, q, 42, focus=.9, blur=.3, shake=.25, **DRY)
        shot('Under the beam', 6.62, (.2, Y + .75, Z + 3.0), (.05, Y + .85, Z), (-.1, Y + .7, Z + 2.8), (0, Y + .85, Z), 24, shake=.3, **DRY)
        side('Feet first', 6.62, 7.6, 1.1, 3.1, 25, low=.5, shake=[.2, .6], **DRY)
        shot('The current', 8.86, (-3.4, Y + .6, Z + 2.0), (-.4, Y + .95, Z), (-2.9, Y + .7, Z + 2.5), (-.7, Y + 1.0, Z), 22, shake=[.4, .5], **DRY)
        side('Slam', 8.86, 10.1, 1.05, 3.3, 25, low=.6, shake=[.3, .9], **DRY)
        shot('Dragged', 11.04, (1.7, Y + .4, Z + 1.7), (-.5, Y + .4, Z), (3.7, Y + .4, Z + 1.7), (1.4, Y + .4, Z), 24, glide='steady', shake=.5, **DRY)
        shot('She takes the arm', 12.4, (1.9, Y + 1.5, Z + 2.5), (1.3, Y + .45, Z), (1.2, Y + 1.0, Z + 2.3), (1.3, Y + .5, Z), 28, shake=[.2, .6], **DRY)
        shot('One-handed', 13.7, (.6, Y + .4, Z + 3.7), (1.2, Y + 1.15, Z), (1.1, Y + .5, Z + 3.8), (1.6, Y + .95, Z), 23, shake=[.2, .7], **DRY)
        shot('One long look', 14.8, (-1.3, Y + 1.35, Z + 1.1), (2.4, Y + .9, Z), (-1.2, Y + 1.3, Z + .95), (2.4, Y + .95, Z), 32, shake=.25, **DRY)
        shot('The punch that stops the train', 16.0, (1.2, Y + .5, Z + 3.6), (1.2, Y + 1.15, Z), (1.2, Y + .8, Z + 2.8), (1.2, Y + 1.2, Z), 24, shake=[.2, 1], **DRY)
        shot('Brakes', 16.9, (4.6, Y + 1.0, Z + 3.4), (2.0, Y + 1.4, Z), (7.6, Y + 1.0, Z + 3.4), (6.6, Y + 1.7, Z), 21, glide='steady', shake=1, **DRY)
        shot('Back into the water', 18.2, (0, Y + .4, 5.4), (0, Y + .9, 0), (0, Y + .55, 4.6), (0, Y + .75, 0), 22, shake=[1, .05], visibility=60)
        shot('Still here', 19.0, (2.45, Y + 1.5, .8), (-1.4, Y + 1.15, 0), (2.35, Y + 1.45, .7), (-1.4, Y + 1.2, 0), 32, visibility=60)
    TM[0] = spine
RAIN = dict(rain=.85, wind=.12, visibility=150)
T_ = LOW
shot('Two strangers, 2.5 blocks of rain'.replace('2.5 blocks', 'one street'), 2.5, (-1.5, 4.6, 9.3), (0, 1.5, -1), (0, 1.1, 8.6), (0, 1.5, -1.5), 21, **RAIN)
shot('Boots', 4.2, (-7.9, .3, 1.0), (1, .95, 0), (-6.6, .26, .8), (2, 1.0, 0), 28, glide='steady', **RAIN)
q, c = near(M, 'face', 4.6, 62, -4, .92); q2, c2_ = near(M, 'face', 4.9, 48, -2, .8); shot('Menace', 4.95, c, q, c2_, q2, 50, focus=.82, blur=.35, **RAIN)
q, c = near(R, 'HandR', 5.6, -64, 3, 1.15); shot('Three fingers', 6.1, c + ME((0, .1, 0)), q + ME((.06, .13, 0)), c * .92 + q * .08 + ME((0, .1, 0)), q + ME((.06, .15, 0)), 42, focus=1.05, blur=.35, **RAIN)
up = ME((0, .035, 0)); ER0, ER1, EM0, EM1 = (BP(w, 'face', t) + up for w in (R, M) for t in (6.12, 7.55))
shot('Eyes', 7.6, ER0 + ME((-.56, 0, 0)), ER0, ER1 + ME((-.44, 0, 0)), ER1, 62, split='{' + f'camera: {v(EM0 + ME((.60, 0, 0)))}, target: {v(EM0)}, camera_to: {v(EM1 + ME((.48, 0, 0)))}, target_to: {v(EM1)}, lens: 62' + '}', **RAIN)
shot('The charge', 8.5, (.3, .3, 4.9), (0, 1.0, 0), (.0, .42, 3.2), (0, 1.15, 0), 20, shake=[.1, .5], **RAIN)
shot('First clash', 9.0, (.35, 1.05, 2.1), (0, 1.3, 0), (-.35, 1.1, 1.75), (0, 1.32, 0), 27, shake=[1, .15], glide='steady', **RAIN)
shot('Trading blows, one take', 12.0, (.05, 1.25, 3.3), (0, 1.12, 0), (-.25, 1.02, 2.75), (-.1, 1.12, 0), 31, shake=.16, glide='steady', **RAIN)
shot('Spinning back kick', 12.95, (.7, .7, 3.4), (-.4, 1.15, 0), (-1.3, .5, 3.7), (-1.6, 1.0, 0), 23, shake=[.5, .1], **RAIN)
ROUND(1)
q, c = near(M, 'face', 13.6, 60, -8, 1.15); shot('He wipes his mouth', 14.0, c, q - ME((0, .05, 0)), c * .92 + q * .08, q, 40, focus=1.05, blur=.35, **RAIN)
shot('The car comes up', 15.1, (2.1, 1.05, 1.15), (-3.6, 1.35, -1.4), (1.6, .75, .95), (-4.2, 1.7, -1.5), 27, shake=[0, .5], **RAIN)
shot('Under it', 16.2, (-.4, .5, 4.4), (-.8, 1.1, -.4), (-1.6, .4, 3.4), (-1.9, .75, 0), 21, shake=[.4, .1], **RAIN)
shot('Three kicks', 18.05, (-1.4, .55, 3.7), (-2.6, 1.3, 0), (-3.7, .8, 3.1), (-2.75, 1.45, 0), 27, shake=.22, glide='steady', **RAIN)
shot('The sweep', 19.45, (-1.6, .3, 3.0), (-2.8, .72, 0), (-2.0, .26, 2.7), (-2.3, .55, 0), 25, shake=[.05, .4], **RAIN)
shot('He leaps', 20.36, (-.15, .32, .75), (-2.2, 1.35, 0), (-.05, .24, .6), (-1.85, 2.2, 0), 21, **RAIN)
shot('The falling fist', 21.35, (.9, 2.5, 3.3), (-.9, .75, .3), (1.1, .9, 3.9), (-.5, .45, .5), 25, shake=[.9, .1], **RAIN)
shot('Into the wall', 22.58, (3.9, 1.5, .9), (.6, 1.1, .1), (3.7, 1.25, -3.5), (.8, 1.25, -4.6), 24, shake=[.15, .8], **RAIN)
shot('Over his head', 23.96, (4.5, .9, -4.9), (.8, 1.5, -4.5), (4.2, 1.2, -3.0), (.8, 1.5, -4.1), 23, glide='steady', **RAIN)
shot('Suplex', 24.86, (4.6, .8, -3.4), (.8, 1.1, -3.8), (4.2, .5, -2.9), (.8, .85, -3.4), 25, shake=[.05, .8], **RAIN)
shot('Up again', 25.46, (-3.9, 1.5, 1.0), (1.2, .8, 0), (-3.7, 1.35, .8), (1.4, 1.0, 0), 30, **RAIN)
ROUND(2)
shot('From above', 26.06, (.01, 6.6, .9), (0, 0, 0), (.01, 5.2, .7), (0, 0, 0), 24, roll=[0, 10], **RAIN)
shot('The street gives way', 26.62, (.3, .7, 2.5), (0, 1.15, 0), (-.2, .6, 2.1), (0, 1.1, 0), 24, shake=[1, .6], glide='steady', **RAIN)
shot('Falling', 28.05, (.9, 3.7, 2.4), (0, 1.0, 0), (.5, 2.0, 2.6), (0, yv[27.85] + .4, 0), 24, glide='steady', roll=[-6, 10], rain=.4, visibility=150)
FA, FB = BP(M, 'Chest', 28.07)[1], BP(M, 'Chest', 29.1)[1]
shot('Still swinging', 29.12, (.2, FA + .2, 3.3), (0, FA + .1, 0), (.2, FB + .1, 3.6), (0, FB, 0), 24, glide='steady', shake=.2, visibility=60)
shot('Impact', 30.45, (0, T_ + .35, 5.4), (0, T_ + 1.0, 0), (0, T_ + .55, 4.3), (0, T_ + .75, 0), 22, shake=[1, .02], visibility=60)
shot('Get up', 31.01, (-2.5, T_ + 1.55, .75), (1.4, T_ + 1.25, 0), (-2.35, T_ + 1.5, .68), (1.4, T_ + 1.3, 0), 34, visibility=60)
ROUND(3)
shot('Everything left', 32.55, (.3, T_ + 1.3, 2.6), (0, T_ + 1.28, 0), (-.3, T_ + 1.35, 2.3), (0, T_ + 1.3, 0), 29, shake=.35, glide='steady', visibility=60)
shot('Knee', 33.1, (.9, T_ + .6, 2.6), (0, T_ + 1.15, 0), (.6, T_ + .65, 2.4), (-.05, T_ + 1.2, 0), 25, roll=9, shake=[.5, .2], visibility=60)
q = BP(M, 'face', 33.4); shot('Through his eyes', 33.98, q + ME((.42, .06, .16)), BP(R, 'face', 33.4) - ME((0, .1, 0)), None, None, 16, shake=[.3, .8], visibility=60)
shot('Same time', 34.95, (.15, T_ + 1.5, 1.9), (0, T_ + 1.5, 0), (0, T_ + .9, 5.4), (0, T_ + 1.0, 0), 28, shake=[.9, .1], visibility=60)
shot('Everything into one punch', 36.42, (0, T_ + .3, 6.6), (0, T_ + 1.2, 0), (0, T_ + .5, 5.6), (0, T_ + 1.15, 0), 20, shake=[0, .4], visibility=60)
shot('Her run', 37.25, (5.4, T_ + 1.0, 1.7), (0, T_ + 1.15, 0), (3.2, T_ + .7, 1.9), (-.3, T_ + 1.25, 0), 24, shake=.4, visibility=60)
shot('Frozen', 38.56, (-2.3, T_ + .8, 2.6), (0, T_ + 1.45, 0), (2.0, T_ + 1.75, 2.8), (0, T_ + 1.6, 0), 24, glide='steady', visibility=60)
shot('Shockwave', 39.6, (0, T_ + 2.9, 7.6), (0, T_ + 1.0, 0), (0, T_ + 2.4, 7.0), (0, T_ + .9, 0), 20, shake=[1, .1], visibility=60)
shot('Silence', 41.9, (0, T_ + .8, 5.6), (0, T_ + 1.0, 0), (0, T_ + .75, 4.7), (0, T_ + .95, 0), 29, visibility=60)
q = BP(M, 'face', 43.0); shot('Neither one', 45, q + ME((1.0, -.02, .75)), q + ME((-.35, -.03, -.1)), q + ME((.92, .0, .68)), q + ME((-.35, -.03, -.1)), 34, focus='1.2', blur=.25, visibility=60)
head = '''# MENACE VS MARA - two strangers, one rain-soaked street. Neither backs down.
# The fighters are jointed models whose whole fight is stored inside their files (models/*.glb, clip "Fight").
# Generated by scripts/films/menace-vs-mara (rig.py builds the bodies, fight.py the moves, stage.py the street and cameras).
# Everything below can still be edited here: cameras, lights, weather and set. Format reference: AGENTS.md in this folder.
film: Menace vs Mara
fps: 24
aspect: 1.7778
lighting: night
wind_dir: [0.6, 0, 0.8]
bloom: 0.3
fill: 3.4

objects:
'''
open(OUT + '/scene.yaml', 'w', encoding='utf-8', newline='\n').write(head + '\n'.join(L) + '\n\nshots:\n' + '\n'.join(SH) + '\n')
print('objects', len(L), 'shots', len(SH), 'length', clock[0], 'size', os.path.getsize(OUT + '/scene.yaml') // 1024, 'KB')
