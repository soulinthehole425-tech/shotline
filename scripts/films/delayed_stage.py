# Checkpoint, effects, cameras and output for "Delayed". Run through delayed.py.
SET = []; A = SET.append; random.seed(21); RAW[0] = True   # times below are the first cut's; everything after 15.2 is moved 15 s later in one go
A(sh('cylinder', (0, -.5, 0), '#3a352e', id='ground', radius=60, height=1, finish='satin', texture='concrete'))
for i in range(26):
    x, z = random.uniform(-9, 9), random.uniform(-8, 5)
    if abs(x - 1.1) < 1.2 and abs(z) < 1: continue
    A(sh('cylinder', (x, .003 + i*.0002, z), '#2a2f32', id=f'puddle-{i}', radius=random.uniform(.5, 1.6), height=.004, scale=[1, 1, random.uniform(.4, .9)], finish='satin', roughness=.28))
def barrier(i, x, z, ry):
    A(grp(f'barrier-{i}', (x, 0, z), [sh('mesh', (0, 0, 0), '#6d6a62', points=[[-1.2,0,-.32],[1.2,0,-.32],[1.2,0,.32],[-1.2,0,.32],[-1.2,.3,-.2],[1.2,.3,-.2],[1.2,.3,.2],[-1.2,.3,.2],[-1.2,1,-.1],[1.2,1,-.1],[1.2,1,.1],[-1.2,1,.1]],
        faces=[[3,2,6,7],[7,6,10,11],[1,0,4,5],[5,4,8,9],[8,11,10,9],[2,1,5,6],[6,5,9,10],[0,3,7,4],[4,7,11,8]], texture='concrete'), sh('box', (.5, .7, .135), '#7a4326', size=[.5, .3, .01], rotation=[-8, 0, 0], texture='rock')], rotation=[0, ry, 0]))
for i, b in enumerate(((-6, -5.6, 4), (-3.3, -5.9, -3), (3.4, -6, 5), (6.2, -5.4, -12), (-8.5, 3.6, 60), (8.6, -1.5, 80), (9.2, 2.4, 95), (-9.5, -2.6, 85))): barrier(i, *b)
# fence, watchtower, crates, jungle
for i in range(13):
    x = -15 + i*2.5; A(sh('cylinder', (x, 1.5, -8.5), '#4a4e50', id=f'fence-post-{i}', radius=.045, height=3, finish='metal'))
    if i < 12:
        for j in range(7): A(sh('tube', (0, 0, 0), '#3f4446', id=f'fence-{i}-{j}', path=[[x + j*.36, .05, -8.5], [x + min(2.5, j*.36 + 1.1), 2.9, -8.5]], radius=.008, sides=4)); A(sh('tube', (0, 0, 0), '#3f4446', id=f'fence-b-{i}-{j}', path=[[x + 2.5 - j*.36, .05, -8.5], [x + max(0, 1.4 - j*.36), 2.9, -8.5]], radius=.008, sides=4))
A(sh('tube', (0, 0, 0), '#4a4e50', id='fence-rail', path=[[-15, 2.95, -8.5], [15, 2.95, -8.5]], radius=.03))
for a in (0, 1): A(sh('tube', (0, 0, 0), '#5b5f60', id=f'razor-{a}', path=[[-15 + q*.25, 3.15 + .16*math.sin(q*1.25 + a*3), -8.5 + .16*math.cos(q*1.25 + a*3)] for q in range(121)], radius=.01, sides=4))
TWX, TWZ = -6.5, -13
for sx in (-1, 1):
    for sz in (-1, 1): A(sh('tube', (0, 0, 0), '#33302c', id=f'tower-leg-{sx}-{sz}', path=[[TWX + sx*1.9, 0, TWZ + sz*1.9], [TWX + sx*1.3, 7, TWZ + sz*1.3]], radius=.12))
    for h in (0, 2.3, 4.6): A(sh('tube', (0, 0, 0), '#33302c', id=f'tower-x-{sx}-{h}', path=[[TWX - sx*(1.9 - h*.085), h, TWZ + 1.9 - h*.085], [TWX + sx*(1.7 - h*.085), h + 2.3, TWZ + 1.7 - h*.085]], radius=.05))
A(sh('box', (TWX, 7.1, TWZ), '#3a3630', id='tower-deck', size=[3.6, .2, 3.6], texture='metal')); A(sh('box', (TWX, 8.2, TWZ), '#2c2a27', id='tower-cabin', size=[2.4, 2, 2.4], round=.05, texture='metal')); A(sh('cone', (TWX, 9.7, TWZ), '#35312c', id='tower-roof', radius=2.4, height=1, sides=4, rotation=[0, 45, 0]))
for i, (x, z, s) in enumerate(((5.6, -6.9, 1), (6.7, -7.2, 1.1), (6, -6.9, .8), (-10.5, -6.6, 1.2))): A(sh('box', (x, s/2 + (1 if i == 2 else 0), z), '#5a4a33', id=f'crate-{i}', size=[s, s, s], round=.03, rotation=[0, i*17, 0], texture='wood'))
for i in range(46):
    x = random.uniform(-26, 26); z = random.uniform(-26, -11.5); h = random.uniform(6, 12)
    if abs(x - TWX) < 3 and z > -17: continue
    A(sh('tube', (0, 0, 0), '#2b241c', id=f'trunk-{i}', path=[[x, 0, z], [x + random.uniform(-.6, .6), h*.55, z], [x + random.uniform(-1, 1), h, z]], radius=[.32, .22, .1], texture='bark'))
    for j in range(3): A(sh('sphere', (x + random.uniform(-1.8, 1.8), h + random.uniform(-2, 1), z + random.uniform(-1, 1)), random.choice(['#1d3324', '#24402b', '#1a2c22']), id=f'leaf-{i}-{j}', radius=random.uniform(1.5, 2.7), scale=[1.2, .65, 1], facets=True, sides=9))
for i in range(40):
    x, z = random.uniform(-18, 18), random.uniform(-11, -8.9); A(sh('sphere', (x, random.uniform(.2, .7), z), random.choice(['#1d3324', '#29452e']), id=f'bush-{i}', radius=random.uniform(.6, 1.2), scale=[1.2, .8, 1], facets=True, sides=8))
def fern(i, x, y, z, n, L_, an=None):
    kids = []
    for q in range(n):
        a = math.radians(q * 360 / n + 13*i); c, s_ = math.cos(a), math.sin(a); w = .045
        kids.append(sh('mesh', (0, 0, 0), '#21402a', points=[[0,0,0],[c*L_*.4 - s_*w, L_*.5, s_*L_*.4 + c*w],[c*L_*.4 + s_*w, L_*.5, s_*L_*.4 - c*w],[c*L_, L_*.35, s_*L_]], faces=[[0,1,2],[1,3,2],[2,1,0],[2,3,1]]))
    A(grp(f'fern-{i}', (x, y, z), kids))
for i, (x, z) in enumerate(((-8.2, 3.6), (4.9, 2.6), (4.4, -5), (-1.4, -5.3), (-8.9, 1.9), (2.9, -5.4))): fern(i, x, 0, z, 9, .55)
A(sh('box', (.69, 1.1, -4), '#c9ccd2', id='drive-slot', size=[.085, .05, .06], round=.005, finish='metal', animate=on((0, 1), (3.24, 1), (3.27, 0))))
A(sh('box', (1.62, .035, .06), '#c9ccd2', id='drive-left', size=[.12, .03, .07], round=.005, finish='metal', animate=on((0, 0), (41.78, 0), (41.81, 1)))); A(sh('box', (1.62, .0515, .06), '#efe9d8', id='drive-label', size=[.075, .002, .045], animate=on((0, 0), (41.78, 0), (41.81, 1))))
# floodlights, dead until Menace wakes them (BIG 1)
LP = [(-4.6, 5.0, -4.6), (-1.6, 5.4, -5.2), (1.8, 5.4, -5.2), (4.8, 5.0, -4.6)]
for i, (x, y, z) in enumerate(LP):
    A(sh('cylinder', (x, y/2, z), '#3c4043', id=f'lamp-post-{i}', radius=.07, height=y, finish='metal')); A(sh('box', (x, y, z + .12), '#2c2f32', id=f'lamp-head-{i}', size=[.9, .45, .22], round=.04, rotation=[22, 0, 0], finish='metal'))
    t = 15.62 + i*.07; b = 17.0 + (3 - i)*.07
    for j in (-1, 1): A(sh('sphere', (x + j*.21, y - .03, z + .25), '#fff1d2', id=f'lamp-{i}-{j}', radius=.17, scale=[1, 1, .3], glow=5, animate={'path': [{'t': 0, 'scale': 0}, {'t': t, 'scale': 0}, {'t': t + .06, 'scale': [1, 1, .3]}, {'t': t + .12, 'scale': .2}, {'t': t + .2, 'scale': [1, 1, .3]}, {'t': b, 'scale': [1, 1, .3]}, {'t': b + .05, 'scale': [2.2, 2.2, .8]}, {'t': b + .12, 'scale': 0}]}, **({'light': 160, 'reach': 22} if j == 1 else {})))
    for q in range(9):
        a = random.uniform(0, 6.28); v_ = random.uniform(.6, 2.2); p0 = [x, y, z + .3]
        A(sh('sphere', p0, OR, id=f'spark-{i}-{q}', radius=.028, glow=2.5, animate={'path': [{'t': b, 'at': p0, 'scale': 0}, {'t': b + .05, 'scale': 1}, {'t': b + .4, 'at': [x + v_*math.cos(a), y + .5*math.sin(a) - .3, z + 1.1]}, {'t': b + .95, 'at': [x + v_*1.6*math.cos(a), .1, z + 1.8], 'scale': 0}]}))
A(sh('tube', (0, 0, 0), '#17181a', id='cable', path=[[-4.6, 5, -4.6], [-3.1, 4.6, -4.95], [-1.6, 5.4, -5.2], [.1, 4.7, -5.2], [1.8, 5.4, -5.2], [3.3, 4.6, -4.95], [4.8, 5, -4.6]], radius=.025))
def bolt(id, a, b, t0, t1, col=OR, r=.018, n=9, amp=.16, frames=4, glow=2.6, light=0):
    d = sub(b, a)
    for f in range(frames):
        s = t0 + (t1 - t0)*f/frames; e = t0 + (t1 - t0)*(f + 1)/frames
        pts = [add(add(a, mul(d, q/n)), [random.uniform(-amp, amp) if 0 < q < n else 0 for _ in range(3)]) for q in range(n + 1)]
        A(sh('tube', (0, 0, 0), col, id=f'{id}-{f}', path=pts, radius=[r*.6, r, r, r, r*.4], glow=glow, sides=6, animate=on((0, 0), (s, 0), (s + .002, 1), (e - .002, 1), (e, 0))))
    if light: A(sh('sphere', lerp(a, b, .5), col, id=f'{id}-light', radius=.01, glow=1, light=light, reach=9, animate=on((0, 0), (t0, 0), (t0 + .03, 1), (t1 - .04, 1), (t1, 0))))
bolt('bolt-up', [.95, 2.05, -.12], [1.8, 5.2, -5.1], 16.88, 17.16, light=60)
for i in range(3): bolt(f'line-{i}', list(LP[3-i]), list(LP[2-i]), 16.96 + i*.06, 17.2 + i*.05, amp=.12, frames=3)
def splash(id, x, z, t, n, r, h, col='#b9cad2'):
    for k in range(n):
        a = 2*math.pi*k/n + random.uniform(-.2, .2); q = random.uniform(.6, 1.2); hh = h*random.uniform(.5, 1.2)
        p = lambda u, y: [x + r*q*u*math.cos(a), y, z + r*q*u*math.sin(a)]
        A(sh('sphere', (x, .03, z), col, id=f'{id}-{k}', radius=random.uniform(.007, .017), finish='glossy', animate={'path': [{'t': t - .02, 'at': [x, .03, z], 'scale': 0}, {'t': t + .02, 'scale': 1}, {'t': t + .2, 'at': p(.6, hh)}, {'t': t + .32, 'at': p(.85, hh*.8)}, {'t': t + .5, 'at': p(1.15, .02), 'scale': 0}]}))
for i in range(5): splash(f'step-{i}', 4.2 - .57*i - .3, -4 + (.1 if i % 2 else -.1), .4*(i + 1), 9, .3, .16)
splash('sweep', .9, .1, 18.72, 14, .8, .25); splash('fall', 1.6, 0, 19.36, 26, 1.0, .55); splash('land', 1.28, 0, 22.12, 34, 1.5, .8); splash('roll', 1.6, 1.3, 22.35, 12, .6, .25)
splash('knee-a', 2.25, .1, 37.0, 12, .5, .25); splash('knee-b', -.1, 0, 37.0, 12, .5, .25)
for i, (x, y, z, t) in enumerate(((0, 1.52, .06, 12.36), (-.08, 1.5, -.06, 12.89), (-.05, 1.42, .06, 13.43), (-.42, 1.12, .05, 14.18))):   # small hits stay small
    for q in range(8):
        a = random.uniform(0, 6.28); d = random.uniform(.1, .32); A(sh('sphere', (x, y, z), '#cfdce2', id=f'hit-{i}-{q}', radius=.010, finish='glossy', animate={'path': [{'t': t - .02, 'at': [x, y, z], 'scale': 0}, {'t': t + .02, 'scale': 1}, {'t': t + .22, 'at': [x + d*math.cos(a), y + d*math.sin(a) - .03, z + random.uniform(-.1, .2)], 'scale': 0}]}))
# the ground cracks where the metal fist lands
random.seed(9)
for k in range(13):
    a = 2*math.pi*k/13 + random.uniform(-.15, .15); L_ = random.uniform(.45, 1.15); p = [[1.28, .008, 0]]
    for q in range(1, 5): p.append([1.28 + L_*q/4*math.cos(a) + random.uniform(-.05, .05), .008, L_*q/4*math.sin(a) + random.uniform(-.05, .05)])
    A(sh('tube', (0, 0, 0), '#060607', id=f'crack-{k}', path=p, radius=[.024, .02, .013, .008, 0], sides=5, animate=on((0, 0), (22.09, 0), (22.092, 1))))
    b = a + .22; r = random.uniform(.14, .42); A(sh('mesh', (1.28 + r*math.cos(b), .0, r*math.sin(b)), '#3a352e', id=f'slab-{k}', points=[[-.1,0,-.08],[.12,0,-.06],[.08,0,.1],[-.07,0,.09],[-.09,.05,-.07],[.11,.09,-.05],[.07,.08,.09],[-.06,.03,.08]], faces=[[4,7,6,5],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]], rotation=[random.uniform(-14, 14), random.uniform(0, 360), random.uniform(-14, 14)], texture='rock', animate=on((0, 0), (22.09, 0), (22.14, random.uniform(.7, 1.2)))))
# blue takes her suit over
random.seed(5)
for k in range(7):
    a = 2*math.pi*k/7; c = [1.845, 1.16, 1.212]; pts = [c]
    for q in range(1, 6): pts.append([c[0] + .004*q + random.uniform(-.006, .006), c[1] + .055*q*math.sin(a) + random.uniform(-.014, .014), c[2] - .004*q*q*.5 + .035*q*math.cos(a)*(.4 if math.cos(a) > 0 else 1.0) + random.uniform(-.01, .01)])
    for f in range(5): A(sh('tube', (0, 0, 0), BL, id=f'creep-{k}-{f}', path=[pts[f], lerp(pts[f], pts[f+1], .5), pts[f+1]], radius=.0042 - f*.0005, glow=1.8, sides=6, animate=on((0, 0), (25.25 + f*.3 + k*.03, 0), (25.252 + f*.3 + k*.03, 1), (27.36, 1), (27.362, 0))))
A(sh('sphere', (1.8, 1.16, 1.25), BL, id='grab-light', radius=.002, glow=1.5, light=.35, reach=2, animate=on((0, 0), (25.05, 0), (25.4, 1), (27.3, 1), (27.5, 0))))
# everything she has, back through his arm (BIG 3)
random.seed(12)
for k in range(5): bolt(f'back-{k}', [1.72, 1.17, 1.2], [1.24 - .02*k, 1.56 - .03*k, 1.27], 33.0 + k*.02, 34.4, r=.006 + .003*(k % 2), amp=.07, frames=11, light=2.2 if k == 0 else 0, glow=1.5)
for k in range(3): bolt(f'face-{k}', [1.24, 1.5, 1.2], [1.33, 1.72 + .03*k, .98 + .05*k], 33.35 + k*.04, 34.4, r=.0035, n=6, amp=.035, frames=9, glow=1.4)
for k in range(4): bolt(f'her-{k}', [1.72, 1.17, 1.22], [1.88, 1.42 - .1*k, 1.14], 33.0, 34.4, r=.005, n=6, amp=.05, frames=10, glow=1.4)
# broken memories: a hospital light, a hand, a face he can't make out
MX = 400
A(sh('box', (MX, 3.2, 0), '#c8d3d6', id='mem-ceiling', size=[9, .1, 9])); 
A(sh('cylinder', (MX, 3.0, 0), '#e9edee', id='mem-lamp', radius=.95, height=.12, finish='satin'))
for i in range(7):
    a = i*math.pi/3; r = 0 if i == 6 else .56; A(sh('cylinder', (MX + r*math.cos(a), 2.93, r*math.sin(a)), '#f6fbff', id=f'mem-bulb-{i}', radius=.2, height=.05, glow=1.6, **({'light': 9, 'reach': 8} if i == 6 else {})))
A(grp('mem-hand', (MX + 20, 1, 0), hand('memh', 'l', '#b98d74', 4, 'open', 'skin')[0]['children'], rotation=[-28, 0, 0], scale=1.5)); A(sh('cylinder', (MX + 20, 1.24, .02), '#d9e2e4', id='mem-cuff', radius=.07, height=.5, finish='cloth')); A(sh('box', (MX + 20, 1, -2.2), '#dfe8ea', id='mem-wall', size=[7, 5, .1], glow=.35)); A(sh('sphere', (MX + 20.6, 1.8, 1.4), '#ffffff', id='mem-hand-light', radius=.01, light=5, reach=5))
A(grp('mem-face', (MX + 40, 1.6, 0), [sh('lathe', (0, -.135, 0), '#57606a', profile=[[0, 0], [.045, .004], [.066, .04], [.08, .1], [.083, .16], [.075, .21], [0, .262]], scale=[.94, 1, 1.1]), sh('lathe', (0, -.62, 0), '#3d464f', profile=[[0, 0], [.3, .02], [.26, .34], [.09, .42], [.06, .52], [0, .52]], scale=[1, 1, .5]), sh('sphere', (0, .05, -.01), '#2c333a', radius=.093)]))
A(sh('box', (MX + 40, 1.6, -1.4), '#f3f8fa', id='mem-back', size=[6, 4, .1], glow=.6))
def white(id, at, r, t0, t1): A(sh('sphere', at, '#ffffff', id=id, radius=r, glow=4, animate=on((0, 0), (t0, 0), (t1, 1), (t1 + .04, 1), (t1 + .06, 0))))
def late(o):
    for q in (o.get('animate') or {}).get('path', []): q['t'] = sft(q['t'])
    for c in o.get('children', []): late(c)
for o in SET: late(o)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'delayed_yard.py'), encoding='utf-8').read())
# ================= CAMERAS =================
SH = []
WIDE = 1.78 / 2.39
def shot(name, L_, lens, cam, tgt, **k):
    if 'lens_to' in k: k['lens_to'] = round(k['lens_to'] * WIDE, 1)
    if 'split' in k: k['split'] = {**k['split'], 'lens': round(k['split']['lens'] * WIDE, 1)}
    SH.append(dict(name=name, length=L_, lens=round(lens * WIDE, 1), camera=cam, target=tgt, **k))
hd = lambda who, t, dx=0, dy=0, dz=0: [round(c, 3) for c in add(POS[(who, round(sft(t)*12))], [dx, dy, dz])]
mid = lambda t, dx=0, dy=0, dz=0: [round(c, 3) for c in add(lerp(POS[('menace', round(sft(t)*12))], POS[('mara', round(sft(t)*12))], .5), [dx, dy, dz])]
shot('Boots in the rain', 1.6, 30, [4.5, .28, -1.5], [2.5, .85, -4], camera_to=[3.9, .34, -1.7], target_to=[1.7, 1.0, -4], glide='steady', focus='mara', blur=.15)
shot('The drive', 2.4, 44, [1.75, 1.62, -1.75], [.82, 1.2, -4], camera_to=[1.5, 1.55, -2.15], target_to=[.86, 1.27, -4], lens_to=47, focus='mara', blur=.12, rain=0, wind=0)
shot('You are not hidden', 3, 75, hd('mara', 4, 2.2, -.12, .55), hd('mara', 4, 0, -.05, -.04), camera_to=hd('mara', 7, 1.5, -.02, .34), target_to=hd('mara', 7, 0, -.01, -.03), focus='mara-head', blur=.45)
shot('Why are you here', 3, 50, [3.1, 1.74, -.74], [-2.5, 1.32, .05], camera_to=[2.9, 1.72, -.66], target_to=[-2.5, 1.35, .05], focus='menace-head', blur=.3)
shot('The stare', 2, 150, hd('mara', 10, -.72, .004, .06), hd('mara', 10, 0, .009, 0), camera_to=hd('mara', 11.9, -.62, .004, .05), target_to=hd('mara', 11.9, 0, .009, 0),
     split=dict(camera=hd('menace', 10, .72, -.006, -.06), target=hd('menace', 10, 0, -.004, 0), lens=150, camera_to=hd('menace', 11.9, .62, -.008, -.05), target_to=hd('menace', 11.9, 0, -.006, 0)))
shot('She strikes first', 1.55, 52, [.7, 1.38, 4.3], [.42, 1.14, 0], camera_to=[.1, 1.36, 3.8], target_to=[-.08, 1.18, 0], glide='steady', shake=.12)
shot('He is reading her', 1.45, 55, [1.25, 1.75, 1.35], [-.6, 1.4, .02], camera_to=[1.35, 1.72, 1.2], target_to=[-1.1, 1.42, .02], glide='steady', shake=.15, focus='menace-head', blur=.2)
shot('He hits back', 1.3, 46, [.45, 1.3, 3.9], [.12, 1.16, 0], camera_to=[.2, 1.28, 3.5], target_to=[.1, 1.18, 0], glide='steady', shake=.12)
shot('Blow for blow', 1.75, 46, [-1.35, 1.72, 2.5], [.25, 1.3, 0], camera_to=[-1.1, 1.6, 3.0], target_to=[.3, 1.3, .02], glide='steady', shake=.18)
shot('The charged kick', 2.05, 34, [.9, .42, 4.0], [.55, .95, 0], camera_to=[-1.0, .5, 4.3], target_to=[-1.6, .9, 0], shake=[.05, .15])
shot('He tears the light down', 1.4, 30, [-1.1, .4, 2.9], [-2.7, 1.25, .3], camera_to=[-1.3, .5, 3.3], target_to=[-2.6, 1.3, .3], glide='steady', shake=.1)
shot('Under the swing', 1.35, 30, [-1.4, .5, 4.7], [-1.3, .85, .4], camera_to=[-3.2, .45, 4.6], target_to=[-3.3, .75, .5], glide='steady', shake=.12)
shot('Over his head', 1.75, 26, [-3.4, .45, 6.0], [-4.4, 1.55, .9], camera_to=[-2.7, .5, 6.0], target_to=[-3.4, 1.85, .6], glide='steady')
shot('Driven back', 1.55, 38, [-2.2, 1.35, 4.5], [-3.0, 1.15, .5], camera_to=[.4, 1.4, 4.1], target_to=[-.1, 1.25, .1], glide='steady', shake=.15)
shot('Through the window', 1.2, 26, [3.0, .95, 1.5], [.5, 1.35, -1.0], camera_to=[2.6, 1.1, .8], target_to=[.95, 1.3, -2.8], glide='steady', shake=[.1, .45])
shot('She comes back out', 1.3, 26, [2.6, .5, 1.5], [.9, 1.15, -2.8], camera_to=[2.3, .6, 2.6], target_to=[.35, 1.15, -.7], shake=[0, .15])
shot('Metal and lightning', 1.35, 40, [.35, 1.05, 3.7], [.02, 1.32, 0], camera_to=[-.15, 1.15, 3.3], target_to=[.0, 1.3, 0], glide='steady', shake=[.45, .1], rain=0, wind=0)
shot('He wakes the lights', 1.0, 24, [.2, .32, 1.9], [-1.35, 1.6, -.4], camera_to=[.1, .28, 1.7], target_to=[-1.35, 1.75, -.5], glide='steady')
shot('One bolt through the line', 2.1, 24, [.5, .5, 4.4], [.1, 2.1, -1.5], camera_to=[.35, .42, 4.8], target_to=[.1, 2.2, -1.5], glide='steady', shake=[.05, .3])
shot('The sweep', 1.85, 32, [.6, .3, 3.3], [.55, .82, 0], camera_to=[.85, .24, 3.0], target_to=[.8, .6, 0], glide='steady', shake=[.05, .25])
shot('He springs', 1.75, 23, [2.75, .14, 2.5], [.3, 1.25, -.05], camera_to=[2.6, .12, 2.3], target_to=[.4, 2.45, -.05], shake=.05)
shot('The falling fist', .75, 31, [1.15, 6.6, .9], [.85, .6, -.3], camera_to=[1.2, 5.6, 1.1], target_to=[1.1, 0, .2], glide='steady', shake=[0, .5], roll=[0, 5])
shot('She gets up slower', 2.0, 38, [1.4, .5, 4.9], [1.15, .62, .75], camera_to=[1.55, 1.1, 4.1], target_to=[1.4, 1.02, 1.0], focus='mara', blur=.15)
shot('The trap closes', 2.55, 52, [1.05, 1.42, 3.1], [1.56, 1.4, 1.12], camera_to=[1.15, 1.36, 2.75], target_to=[1.62, 1.38, 1.15], focus='menace-wrist-r', blur=.25)
shot('Dark', 3, 64, [1.2, 1.4, 3.7], mid(28, .12, -.06), camera_to=[1.05, 1.3, 2.75], target_to=hd('mara', 30, -.12, -.02), focus='mara-head', blur=.25)
shot('She wanted him connected', 3, 58, [1.2, 1.3, 3.0], [1.6, 1.3, 1.18], camera_to=[.95, 1.52, 2.7], target_to=hd('mara', 33, -.17, -.13), focus='mara', blur=.15)
shot('Everything she has', 1.4, 45, [1.5, 1.4, 3.5], mid(33, 0, -.18), camera_to=[2.0, 1.62, 2.5], target_to=hd('menace', 34, .12, -.04), shake=[.2, .6], lens_to=55)
shot('Memory: a light', .7, 28, [MX + .3, 1.1, .4], [MX, 3, 0], camera_to=[MX - .1, 1.35, .2], target_to=[MX, 3, 0], glide='steady', shake=.2, roll=[-6, 4], visibility=60)
shot('Memory: a hand', .7, 60, [MX + 20.1, .95, 1.9], [MX + 20, .95, 0], camera_to=[MX + 20.05, .95, 1.6], target_to=[MX + 20, .93, 0], glide='steady', shake=.2, visibility=60)
shot('Memory: a face', .8, 85, [MX + 40.1, 1.6, 2.3], [MX + 40, 1.58, 0], camera_to=[MX + 40.05, 1.6, 2.0], target_to=[MX + 40, 1.58, 0], focus=.8, blur=1, glide='steady', shake=.15, visibility=60)
shot("I just don't remember me", 4.4, 40, [1.15, .5, 4.4], [1.1, .8, 0], camera_to=[.95, .8, 3.7], target_to=[1.12, .85, 0], shake=[.35, 0], roll=[3, 0])
shot('She leaves the drive', 4, 32, [-1.25, 1.42, .95], [1.9, .55, 0], camera_to=[-1.0, 1.3, .75], target_to=[2.5, .98, 0], focus='drive-left', blur=.25)
tot = sum(s['length'] for s in SH); assert abs(tot - 60) < 1e-6, tot
for s in SH: s.setdefault('rain', .7); s.setdefault('wind', .1); s.setdefault('visibility', 55)
for s in SH:
    if s['name'].startswith('Memory'): s['rain'] = 0; s['wind'] = 0
L = ['# DELAYED - Menace vs Mara. 60 seconds, night rain, a dead Nulls checkpoint.', '# Built only from Shotline shapes. Story and reasons for every beat: Prompts/Menace-vs-Mara-Story.md',
     '# Poses worked out by scripts/films/delayed.py so grabs and hits line up. Cameras are under shots: at the bottom.', 'film: Delayed', f'fps: {FPS}', 'aspect: 2.39', 'lighting: night', 'wind_dir: [0.4, 0, 0.6]', 'bloom: 0.35', 'fill: 9', '', 'objects:']
dim = _on((0, 1), (9.99, 1), (10, .02), (11.98, .02), (12, 1))   # the stare has its own hard light
for who, sx, key, edge in (('mara', 1, '#ffeedd', '#7f9cba'), ('menace', -1, '#d5e8ff', '#d9a684')):
    h = hd(who, 11); f = -1 if who == 'mara' else 1
    A(sh('sphere', [h[0] + f*.34, h[1] + .16, h[2] + sx*.42], key, id=f'stare-key-{who}', radius=.002, light=.44 if who == 'mara' else .52, reach=1.1, animate=_on((0, 0), (9.99, 0), (10, 1), (11.98, 1), (12, 0))))
    A(sh('sphere', [h[0] + f*.10, h[1] + .05, h[2] - sx*.42], edge, id=f'stare-edge-{who}', radius=.002, light=.10 if who == 'mara' else .07, reach=1.0, animate=_on((0, 0), (9.99, 0), (10, 1), (11.98, 1), (12, 0))))
# soft moonlight from high up so faces and bodies read
A(sh('sphere', (-3, 9, 12), '#b9cfdd', id='moon-front', radius=.01, light=640, reach=45, animate=dim)); A(sh('sphere', (7, 8, 6), '#9fb9cc', id='moon-side', radius=.01, light=130, reach=40, animate=dim)); A(sh('sphere', (3.3, 9.5, -7.4), '#9cc4e6', id='moon-back', radius=.01, light=330, reach=40, animate=dim))
for x in SET + OBJ: emit(x, 2, L)
L.append(''); L.append('shots:')
for s in SH:
    L.append(f'  - name: {json.dumps(s["name"])}'); L += [f'    {k}: {flow(v)}' for k, v in s.items() if k != 'name']
open(os.path.join(OUT, 'scene.yaml'), 'w', encoding='utf-8', newline='\n').write('\n'.join(L) + '\n'); print(len(L), 'lines', N[0], 'parts')
if '--portrait' in sys.argv:   # both fighters standing still, to compare with their sheets
    def still(o):
        a = o.get('animate'); o = {q: v for q, v in o.items() if q != 'animate'}
        if a and a['path'][0].get('scale') == 0: return None
        if 'children' in o: o['children'] = [c for c in map(still, o['children']) if c]
        return o
    P = ['film: Portraits', 'fps: 1', 'aspect: 1.78', 'lighting: night', 'fill: 9', 'bloom: 0.35', 'objects:']
    for x in [sh('box', (1, -.05, 0), '#3a352e', size=[12, .1, 12]), sh('sphere', (-3, 9, 12), '#b9cfdd', radius=.01, light=640, reach=45), sh('sphere', (7, 8, 6), '#9fb9cc', radius=.01, light=130, reach=40), sh('sphere', (3.3, 9.5, -7.4), '#9cc4e6', radius=.01, light=330, reach=40)] + [grp('p-' + w, (i*2, 0, 0), [still(PARTS[w])], scale=SPEC[w]['s']) for i, w in enumerate(('menace', 'mara'))]: emit(x, 2, P)
    P.append('shots:')
    for i, w in enumerate(('menace', 'mara')):
        y = 1.62*SPEC[w]['s'] + .03
        for c, t_, l in (([.25, y + .02, 1.5], [0, y, 0], 85), ([-.85 if w == 'menace' else .85, y, 1.2], [0, y, 0], 85), ([.8, 1.3, 4.6], [0, .98, 0], 50)): P += ['  - name: p', '    length: 1', f'    lens: {l}', f'    camera: {[c[0] + i*2, c[1], c[2]]}', f'    target: {[t_[0] + i*2, t_[1], t_[2]]}']
    os.makedirs(OUT + '-p', exist_ok=True); open(OUT + '-p/scene.yaml', 'w', encoding='utf-8').write('\n'.join(P) + '\n')
if '--check' in sys.argv:   # flow check: jerks, foot slides and sunk limbs, measured on every baked pose
    cuts = [0]; [cuts.append(round(cuts[-1] + s['length'], 3)) for s in SH]
    name = lambda t: SH[max(i for i in range(len(SH)) if cuts[i] <= t + 1e-6)]['name']
    for n, tr_ in TR.items():
        for prop, ks in tr_.items():
            worst = []
            for a, b, c in zip(ks, ks[1:], ks[2:]):
                if c[0] - a[0] > .2: continue
                if isinstance(b[1], (int, float)): continue
                j = max(abs((c[1][i] - b[1][i]) / (c[0] - b[0]) - (b[1][i] - a[1][i]) / (b[0] - a[0])) for i in range(3)) / 12
                if j > (38 if prop == 'rotation' else .16): worst.append((round(j, 2), round(b[0], 2)))
            if worst: print('JERK', n, prop, sorted(worst, reverse=True)[:5])
