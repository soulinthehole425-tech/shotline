# The guard booth and the effects of the extra fight in "Delayed". Times here are real film times. Run through delayed_stage.py.
random.seed(33)
BZ, BF = -5.0, -2.9; WX0, WX1, WY0, WY1 = .2, 1.88, .95, 2.08   # back wall, front wall, window opening
WALL, TRIM = '#59605a', '#2f3432'
def wall(id, x0, x1, y0, y1, z0, z1, col=WALL, **k): A(sh('box', ((x0+x1)/2, (y0+y1)/2, (z0+z1)/2), col, id=id, size=[abs(x1-x0), abs(y1-y0), abs(z1-z0)], texture=k.pop('texture', 'metal'), **k))
wall('booth-floor', -.35, 2.15, .0, .02, BZ, BF, '#2c2b28', texture='concrete')
wall('booth-back', -.35, 2.15, 0, 2.5, BZ - .06, BZ); wall('booth-left', -.41, -.35, 0, 2.5, BZ, BF)
wall('booth-sill', -.35, 2.15, 0, WY0, BF - .06, BF); wall('booth-lintel', -.35, 2.15, WY1, 2.5, BF - .06, BF); wall('booth-front-l', -.35, WX0, WY0, WY1, BF - .06, BF); wall('booth-front-r', WX1, 2.15, WY0, WY1, BF - .06, BF)
wall('booth-right-a', 2.09, 2.15, 0, 2.5, -3.45, BF); wall('booth-right-b', 2.09, 2.15, 0, 2.5, BZ, -4.55); wall('booth-right-top', 2.09, 2.15, 2.15, 2.5, -4.55, -3.45)
A(sh('box', (.9, 2.58, -3.9), '#353b39', id='booth-roof', size=[3.1, .1, 2.9], rotation=[3, 0, 1.5], texture='metal')); A(sh('box', (.9, 2.5, -2.46), TRIM, id='booth-gutter', size=[3.1, .06, .05], rotation=[3, 0, 1.5], finish='metal'))
for id, p, z_ in (('frame-b', (1.04, WY0, BF + .01), [1.76, .05, .11]), ('frame-t', (1.04, WY1, BF + .01), [1.76, .05, .09]), ('frame-l', (WX0, 1.515, BF + .01), [.05, 1.15, .09]), ('frame-r', (WX1, 1.515, BF + .01), [.05, 1.15, .09])): A(sh('box', p, TRIM, id=id, size=z_, round=.01, finish='satin'))
A(grp('booth-door', (2.16, 0, -4.55), [sh('box', (0, 1.05, -.5), '#4a514c', size=[.05, 2.08, .98], texture='metal'), sh('box', (.03, 1.5, -.5), '#11161a', size=[.02, .5, .5], finish='glossy')], rotation=[0, -38, 2]))
for i in range(4): A(sh('box', (.1 + i*.55, .3, BF + .006), '#8a6a22' if i % 2 else '#26241f', id=f'booth-stripe-{i}', size=[.5, .16, .01], texture='metal'))
# the guard's computer: desk, tilted cracked screen, keyboard, card reader with the drive in it
A(grp('desk', (.42, 0, -4), [sh('box', (0, .5, 0), '#3b3f42', size=[.5, 1, 1.3], round=.02, texture='metal'), sh('box', (.02, 1.02, 0), '#26292b', size=[.6, .045, 1.4], round=.012, finish='satin'),
    sh('box', (.12, 1.065, .02 - .36), '#15171a', size=[.17, .025, .42], round=.006, finish='satin', rotation=[0, 0, -4])] + [sh('box', (.065 + a*.034, 1.083, -.5 + b*.033), '#5c6266', size=[.026, .008, .026], round=.003) for a in range(4) for b in range(11)]
    + [sh('box', (.17, 1.07, 0), '#23272a', size=[.2, .07, .2], round=.01, finish='satin'), sh('box', (.262, 1.08, 0), '#050506', size=[.02, .045, .08]), sh('box', (.17, 1.108, .0), '#7c8387', size=[.16, .005, .16], finish='metal')]))
on_off = lambda *ks: _on(*ks)
A(grp('monitor', (.3, 1.05, -4.33), [sh('cylinder', (0, .05, 0), '#1b1d1f', radius=.045, height=.12), sh('box', (0, .33, 0), '#1b1e20', size=[.09, .44, .62], round=.02, finish='satin'), sh('box', (.047, .33, 0), '#0a1013', size=[.006, .37, .55], finish='glossy'),
    grp('screen-on', (.052, .33, 0), [sh('box', (0, 0, 0), '#4b6f6c', size=[.004, .36, .54], glow=.55)] + [sh('box', (.004, .13 - q*.045, -.2 + w/2), '#d6efe6', size=[.002, .014, w], glow=1.1) for q, w in enumerate((.3, .19, .36, .24, .1, .31, .2))], animate=on_off((0, 1), (.7, 1), (.702, 0), (.8, 0), (.802, 1), (2.2, 1), (2.202, 0), (2.28, 0), (2.282, 1), (3.3, 1), (3.302, 0), (3.42, 0), (3.422, 1), (3.5, 1), (3.502, 0)))]
    + [sh('tube', (0, 0, 0), '#dfe9e6', path=[[.058, .40, .1], [.058, .40 + .1*math.sin(a) , .1 + .1*math.cos(a)], [.058, .40 + d*math.sin(a + .15), .1 + d*math.cos(a + .15)]], radius=.0016, sides=4) for a, d in ((.4, .12), (1.7, .1), (2.6, .3), (3.6, .28), (4.6, .24), (5.5, .16))], rotation=[0, -24, 0]))
A(sh('sphere', (1.0, 1.95, -4.45), '#a9d6cb', id='screen-light', radius=.004, light=1.5, reach=4, animate=on_off((0, 1), (3.3, 1), (3.33, 0))))
A(sh('sphere', (1.5, 2.2, -3.3), '#b9cfdd', id='booth-fill', radius=.004, light=3, reach=3.4))
A(sh('box', (-.2, .4, -4.7), '#4a3f2e', id='booth-crate', size=[.3, .8, .5], texture='wood')); A(sh('cylinder', (1.75, .5, -4.75), '#3b4145', id='booth-stool', radius=.17, height=.05)); A(sh('cylinder', (1.75, .25, -4.75), '#3b4145', id='booth-stool-leg', radius=.025, height=.5))
A(sh('box', (1.3, 1.55, BZ + .012), '#8d8a7c', id='booth-map', size=[.7, .5, .01], rotation=[0, 0, -3])); A(sh('box', (.55, 1.62, BZ + .012), '#77746a', id='booth-notice', size=[.3, .4, .01], rotation=[0, 0, 5]))
# the pane: already cracked; it breaks when she goes through at 26.86
BR = 26.86; hx, hy = 1.05, 1.5
for i, (a, d) in enumerate(((.3, .8), (1.0, .5), (1.8, .5), (2.7, .75), (3.6, .8), (4.5, .5), (5.4, .6))):
    A(sh('tube', (0, 0, 0), '#b8c8cc', id=f'pane-crack-{i}', path=[[1.66, 1.9, BF - .02], [max(WX0, min(WX1, 1.66 + d*.25*math.cos(a + .1))), max(WY0, min(WY1, 1.9 + d*.25*math.sin(a + .1))), BF - .02], [max(WX0, min(WX1, 1.66 + d*.5*math.cos(a))), max(WY0, min(WY1, 1.9 + d*.5*math.sin(a))), BF - .02]], radius=.0012, sides=4, animate=on_off((0, 1), (1.598, 1), (1.6, 0), (4, 0), (4.002, 1), (BR, 1), (BR + .01, 0))))
tri = lambda s_: [[0, s_, 0], [s_*random.uniform(.5, .9), -s_*.5, 0], [-s_*random.uniform(.4, .8), -s_*random.uniform(.3, .7), 0], [0, 0, .006]]
TF = [[0, 1, 3], [1, 2, 3], [2, 0, 3], [2, 1, 0]]
for i in range(70):
    x, y = random.uniform(WX0, WX1), random.uniform(WY0, WY1); s_ = random.uniform(.025, .1); inn = i % 3 != 0; vz = random.uniform(.5, 1.5) * (-1 if inn else .8); vx = (x - hx)*random.uniform(.5, 1.3); fall = .42 + (y - .9)*.12
    A(sh('mesh', (x, y, BF), '#bcd0d6', id=f'glass-{i}', points=tri(s_), faces=TF, finish='glossy', glow=.12, animate={'path': [{'t': 0, 'at': [x, y, BF], 'rotation': [0, 0, 0], 'scale': 0}, {'t': BR, 'at': [x, y, BF], 'scale': 0}, {'t': BR + .005, 'scale': 1}, {'t': BR + .16, 'at': [x + vx*.35, y + .07, BF + vz*.38]}, {'t': BR + fall, 'at': [x + vx*.8, .02, BF + vz], 'rotation': [random.uniform(200, 700), random.uniform(100, 500), 90]}]}))
for i in range(11):   # teeth left in the frame
    a = i / 11 * 2*math.pi; x = max(WX0 + .03, min(WX1 - .03, 1.04 + 1.3*math.cos(a))); y = max(WY0 + .03, min(WY1 - .03, 1.515 + .9*math.sin(a)))
    A(sh('mesh', (x, y, BF - .02), '#a9bec5', id=f'tooth-{i}', points=[[0, .05, 0], [.04, -.04, 0], [-.045, -.03, 0], [(1.04 - x)*.16, (1.515 - y)*.3, .003]], faces=[[0, 1, 3], [1, 2, 3], [2, 0, 3], [0, 3, 1], [1, 3, 2], [2, 3, 0]], finish='glossy', animate=on_off((0, 0), (BR, 0), (BR + .005, 1))))
# rain pouring off the edge of the roof
for i in range(30):
    x = -.55 + i*.1 + random.uniform(-.04, .04); per = random.uniform(.55, .75); t = random.uniform(0, .6); ks = [{'t': 0, 'at': [x, 2.45, -2.44], 'scale': 0}]
    for a, b in ((0, 1.6), (24.6, 28.6)):
        t = a + random.uniform(.02, .6)
        while t + per < b: ks += [{'t': t, 'at': [x, 2.45, -2.44], 'scale': 0}, {'t': t + .02, 'scale': 1}, {'t': t + per - .02, 'at': [x, .05, -2.42], 'scale': 1}, {'t': t + per, 'at': [x, .05, -2.42], 'scale': 0}]; t += per + .03
    A(sh('capsule', (x, 2.45, -2.44), '#a9bcc4', id=f'drip-{i}', radius=.004, height=random.uniform(.12, .3), finish='glossy', animate={'path': ks}))
barrier('run', -5.7, 1.75, 90)
# ---------- the work light he rips out and swings ----------
GR = GRIP[('menace', 'r')]
def grip(t):
    j = max(1, min(len(GR) - 1, next((i for i, g in enumerate(GR) if g[0] >= t), len(GR) - 1))); a, b = GR[j-1], GR[j]
    return lerp(a[1], b[1], max(0, min(1, (t - a[0]) / (b[0] - a[0]))))
hold = 1.2; base = grip(20.6)
DIR = [(20.9, 90, 90), (21.1, 110, 55), (21.3, 140, 30), (21.55, 165, 8), (21.72, 150, 2), (21.84, 105, -2), (21.95, 45, -3), (22.05, -5, -2), (22.16, -50, 0), (22.24, -75, 0)]   # t, compass angle, tilt up
def pole_dir(t):
    if t <= DIR[0][0]: return [0, 1, 0]
    i = max(j for j in range(len(DIR)) if DIR[j][0] <= t + 1e-6); a = [d[1] for d in DIR]; e = [d[2] for d in DIR]; T_ = [d[0] for d in DIR]
    a_, e_ = math.radians(curve(T_, a, i, t)), math.radians(curve(T_, e, i, t)); return [math.cos(e_)*math.cos(a_), math.sin(e_), math.cos(e_)*math.sin(a_)]
def aim_y(d): return [math.degrees(math.atan2(d[2], math.hypot(d[0], d[1]) if abs(d[2]) < 2 else 1)), 0, 0]
def rot_for(d, prev):   # turn +Y onto d, lamp face kept level
    X = cross(d, [0, 0, 1]) if abs(d[2]) < .95 else cross(d, [0, 1, 0]); X = norm(X); Z = cross(X, d); return near(euler([[X[i], d[i], Z[i]] for i in range(3)]), prev)
ks = [{'t': 0, 'at': [round(base[0], 3), hold, round(base[2], 3)], 'rotation': [0, 0, 0]}, {'t': 20.88, 'at': [round(base[0], 3), hold, round(base[2], 3)], 'rotation': [0, 0, 0]}]; pr = [0, 0, 0]; t = 20.92
def qrot(d):   # shortest turn from straight up, so it never flips
    ax = cross([0, 1, 0], d); s_ = ln(ax); c = d[1]
    if s_ < 1e-5: return [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
    u = mul(ax, 1/s_); K = [[0, -u[2], u[1]], [u[2], 0, -u[0]], [-u[1], u[0], 0]]; K2 = mm(K, K)
    return [[(i == j) + s_*K[i][j] + (1 - c)*K2[i][j] for j in range(3)] for i in range(3)]
while t < 22.24:
    pr = near(euler(qrot(pole_dir(t))), pr); ks.append({'t': round(t, 4), 'at': [round(c, 3) for c in grip(t)], 'rotation': [round(c, 1) for c in pr]}); t += 1/24
g = grip(22.2); ks += [{'t': 22.45, 'at': [g[0] + .5, .75, -1.6], 'rotation': [pr[0] - 25, pr[1] + 60, pr[2]]}, {'t': 22.68, 'at': [g[0] + .8, .1, -2.7], 'rotation': [near(euler(qrot([.9, 0, -.43])), pr)[q] for q in range(3)]}]
lit = _on((0, 0), (20.62, 0), (20.64, 1), (20.7, 1), (20.72, 0), (20.77, 0), (20.79, 1), (22.6, 1), (22.62, 0), (22.68, 0), (22.7, .8), (22.75, 0))
A(grp('work-light', (base[0], hold, base[2]), [sh('cylinder', (0, -.1, 0), '#8f7a2c', radius=.024, height=2.2, finish='metal'), sh('box', (0, 1.05, 0), '#23272a', size=[.42, .26, .16], round=.03, finish='metal'), sh('box', (0, 1.05, .082), '#6d7679', size=[.36, .2, .01], finish='glossy'),
    grp('work-light-on', (0, 1.05, .09), [sh('box', (0, 0, 0), '#eaf5ff', size=[.35, .19, .012], glow=4), sh('sphere', (0, 0, .15), '#eaf5ff', radius=.01, light=11, reach=9)], animate=lit)], animate={'path': ks}))
A(sh('cylinder', (base[0], .03, base[2]), '#2c3032', id='work-light-foot', radius=.2, height=.06, finish='metal')); A(sh('tube', (0, 0, 0), '#141516', id='work-light-cable', path=[[base[0], .05, base[2]], [base[0] - .5, .02, 1.3], [-4.2, .02, 1.0], [-6.2, .02, .2]], radius=.014))
def burst(id, c, t, n, d, col=OR, r=.016, g_=2.6):   # sparks thrown out from a point
    for q in range(n):
        a, b = random.uniform(0, 6.28), random.uniform(-.5, 1.2); v = d*random.uniform(.4, 1.1); e = [c[0] + v*math.cos(a)*math.cos(b), max(.03, c[1] + v*math.sin(b)), c[2] + v*math.sin(a)*math.cos(b)]
        A(sh('sphere', c, col, id=f'{id}-{q}', radius=r*random.uniform(.5, 1), glow=g_, animate={'path': [{'t': 0, 'at': c, 'scale': 0}, {'t': t, 'at': c, 'scale': 0}, {'t': t + .01, 'scale': 1}, {'t': t + .16, 'at': lerp(c, e, .75)}, {'t': t + .45, 'at': [e[0], max(.03, e[1] - .35), e[2]], 'scale': 0}]}))
burst('tear', [base[0], .1, base[2]], 20.92, 14, .7); burst('drop', [g[0] + .8, .12, -2.7], 22.68, 12, .8)
# ---------- her power in the strikes: small and quick ----------
def zap(id, c, t, d, n=3, dur=.12, light=1.1, r=.008):
    for q in range(n):
        a = 2*math.pi*q/n + random.uniform(-.4, .4); bolt(f'{id}-{q}', c, [c[0] + d*.5*math.cos(a), c[1] + d*math.sin(a), c[2] + d*.6*math.cos(a + 1)], t, t + dur, r=r, n=6, amp=d*.18, frames=3, glow=1.8, light=light if q == 0 else 0)
    burst(id + '-s', c, t, 7, d*1.3, r=.012)
zap('body', [-.2, 1.18, .02], 15.87, .3); zap('elbow', [-.05, 1.52, .04], 16.53, .28); zap('palm', [-.26, 1.28, .1], 17.29, .32)
for q in range(6): bolt(f'leg-{q}', [1.42 - .02*(q % 3), .8 - .1*(q % 2), .12], [1.0 - .04*q, .12 + .05*(q % 3), .15], 18.14 + q*.08, 18.4 + q*.09, r=.006, n=7, amp=.05, frames=3, glow=1.8, light=2.5 if q % 2 == 0 else 0)
zap('kick', [-.28, 1.24, .02], 19.1, .75, n=9, dur=.38, light=12, r=.014)
for i in range(9): splash(f'skid-{i}', -.8 - .23*i, .18 if i % 2 else -.16, 19.14 + i*.075, 6, .45, .3)
for i in range(10): splash(f'slide-{i}', -1.75 - .24*i, .95 + (.12 if i % 2 else -.1), 21.8 + i*.068, 6, .5, .32)
splash('flip-land', -2.6, .67, 24.46, 18, .8, .4); splash('clash-ring', 0, 0, 29.52, 40, 2.4, .5)
for i, (x, z) in enumerate(((.12, .14), (.55, -.05), (-.2, .28), (-1.35, .3), (-.35, .1), (.95, -.5), (.35, .1))): splash(f'foot-{i}', x, z, (15.3, 17.95, 25.4, 25.1, 25.65, 28.66, 28.8)[i], 7, .3, .16)
# ---------- metal against lightning: rain hangs still, then blows outward ----------
C = [0, 1.46, 0]; T0_, T1_ = 28.8, 29.52
for q in range(9):
    a = 2*math.pi*q/9 + random.uniform(-.2, .2); L_ = random.uniform(.35, .8); bolt(f'clash-{q}', C, [L_*.55*math.cos(a) + .12, 1.46 + L_*math.sin(a), L_*.5*math.sin(a*2.3)], T0_ + .03*(q % 3), T1_, col=OR, r=.009, n=7, amp=.08, frames=9, glow=1.7)
for q in range(4): bolt(f'clash-blue-{q}', [-.1, 1.46, .02], [-.5 - .05*q, 1.62 - .12*q, .1], T0_ + .05, T1_, col=BL, r=.005, n=6, amp=.04, frames=8, glow=1.4)
A(sh('sphere', (.12, 1.5, .3), OR, id='clash-light', radius=.004, light=6, reach=8, animate=_on((0, 0), (T0_, 0), (T0_ + .02, 1.0), (T0_ + .12, .6), (T1_ - .02, .7), (T1_, 1.0), (T1_ + .2, 0)))); A(sh('sphere', C, '#fff0dc', id='clash-core', radius=.045, glow=3, animate=_on((0, 0), (T0_, 0), (T0_ + .02, 1.4), (T0_ + .12, .55), (T1_ - .04, .7), (T1_, 1.9), (T1_ + .1, 0))))
for q in range(330):
    a, y = random.uniform(0, 6.28), random.uniform(.1, 2.9); r_ = random.uniform(.45, 3.2); r_ = min(r_, .9) if math.sin(a) > .15 else r_; p = lambda k, dy=0: [round(r_*k*math.cos(a), 3), round(max(.03, y + dy + (y - 1.46)*(k - 1)*.6), 3), round(r_*k*math.sin(a), 3)]
    A(sh('capsule', p(1), '#bfd3dc', id=f'hang-{q}', radius=random.uniform(.004, .008), height=random.uniform(.02, .05), finish='glossy', glow=.15, animate={'path': [{'t': 0, 'at': p(1), 'rotation': [0, 0, 0], 'scale': 0}, {'t': 28.64, 'at': p(1, .05), 'scale': 0}, {'t': 28.65, 'scale': 1}, {'t': 28.8, 'at': p(1)}, {'t': 29.5, 'at': p(1.09, -.07), 'rotation': [0, 0, 0]}, {'t': 29.56, 'rotation': [0, -math.degrees(a), 90]}, {'t': 29.82, 'at': p(2.4), 'scale': 1}, {'t': 29.95, 'at': p(2.9), 'scale': 0}]}))
