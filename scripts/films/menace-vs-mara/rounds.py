# The three extra rounds. Times start at 0 in each round. Both fighters come in and go out exactly where the spine left them.
def strike(A, B, t, h, tgt='face', y=0, back=.16, dodge=None, k=1, wind=.15):
    """One blow. dodge: None = it lands, 'block', 'duck', 'slip'."""
    s = 1 if h[0] == 'r' else -1; hb = HM if B is M else HR
    if h[1] == 'h':
        A.K(t - wind, **{h: ('c', -s * .37, .2 if tgt != 'gut' else -.1, -.06)}, tw=-s * 38); A.K(t, 'hit', **{h: ('o', tgt, back, 0, 0)}, tw=s * 44); A.K(t + .05, **{h: ('o', tgt, back - .03, 0, 0)}, tw=s * 44); A.K(t + .2, **{h: G1 if s > 0 else G2}, tw=0)
    if dodge == 'block': B.K(t - .1, rh=('c', -.02, .36, .3), lh=('c', .1, .3, .32), tw=-6, bend=6); B.K(t + .06, bend=-4); B.K(t + .22, rh=G1, lh=G2, tw=0, bend=2)
    elif dodge == 'duck': B.K(t - .14, py=y + hb, bend=2, pitch=6); B.K(t, py=y + hb - .3, bend=26, pitch=20); B.K(t + .2, py=y + hb, bend=2, pitch=6)
    elif dodge == 'slip': B.K(t - .12, side=0); B.K(t, side=s * 24, tw=s * 18); B.K(t + .18, side=0, tw=0)
    elif tgt == 'gut': B.K(t - .02, bend=2, pitch=8); B.K(t + .09, bend=38 * k, pitch=16); B.K(t + .32, bend=2, pitch=8)
    else: B.K(t - .02, turn=0, look=1, side=0, bend=2); B.K(t + .08, turn=-s * 46 * k, look=0, side=-s * 15 * k, bend=-12 * k); B.K(t + .3, turn=0, look=1, side=0, bend=2)
BLOWS = []                                                # (round, time, who is hit, where, colour of the attacker, strength) for sparks and sound
def rebase(F, t, a, b): F.K(t, yaw=a); F.K(t + .002, 'lin', yaw=b)
air = dict(lf=('b', .14, -.66, .1), rf=('b', -.14, -.6, -.1))

# ------------------------------------------------------------------------------------------------ Round 1: speed (12 s)
TM[0] = ACT1; A = 1; Q = -450
S(M, .3, -3.1, 0, 90, .84, w=.36, bend=6, pitch=10, rh=G1, lh=G2, look=1); S(R, .06, .55, 0, Q, w=.3, pitch=10, rh=G1, lh=G2, look=1)
move(R, .1, .62, (.55, 0), (-1.45, 0), Q, run=True)
#   flying knee into his crossed arms
R.K(.7, py=.98, px=-1.65, pitch=0, tw=0); R.K(.84, py=1.2, px=-2.0, rf=('b', -.1, -.4, .2), lf=('b', .12, -.72, -.2)); R.K(.98, 'hit', py=1.2, px=-2.55, pitch=-8, rf=('b', -.1, -.36, .22), lf=('b', .12, -.62, -.42), rh=('c', -.34, .1, -.1), lh=('c', .3, .3, .2))
M.K(.8, rh=('c', .04, .16, .33), lh=('c', -.02, .08, .31), pitch=14, py=.82); S(M, .98, -3.12, 0, 90, .8, w=.4, bend=10); M.K(1.0, rh=('c', .04, .16, .33), lh=('c', -.02, .08, .31)); S(M, 1.34, -3.7, 0, 90, .8, 'out', w=.46, bend=18, pitch=12, rh=('c', -.02, .2, .32), lh=('c', .1, .1, .32)); S(R, 1.24, -2.78, 0, Q, .7, w=.34, pitch=16, rh=G1, lh=G2); BLOWS.append((A, .98, M, 'rib', 'o', 1.6))
S(M, 1.48, -3.68, 0, 90, w=.32, bend=2, pitch=8, rh=G1, lh=G2); S(R, 1.45, -2.72, 0, Q, w=.3, pitch=8)
#   three or four moves a second
for a, b, t, h, g, d in ((R, M, 1.62, 'lh', 'face', 'block'), (R, M, 1.86, 'rh', 'face', 'slip'), (M, R, 2.14, 'lh', 'face', 'duck'), (R, M, 2.42, 'rh', 'gut', None), (R, M, 2.72, 'lh', 'face', None), (M, R, 3.08, 'rh', 'chest', 'block')):
    strike(a, b, t, h, g, dodge=d)
    if d in (None, 'block'): BLOWS.append((A, t, b, g if d is None else 'HandR', 'o' if a is R else 'b', .8))
S(R, 3.06, -2.72, 0, Q); S(R, 3.36, -2.15, 0, Q, .74, 'out', w=.4, pitch=14)
#   she sweeps low; he goes over it and brings both fists down; she is already gone
R.K(3.5, py=.42, pitch=20, bend=14, px=-2.3, lh=('w', -2.0, .12, .35), yaw=Q, rf=('b', -.4, -.3, .1), lf=('w', -2.35, AR, -.12)); R.K(3.62, 'lin', yaw=Q - 60); R.K(3.86, 'lin', yaw=Q - 300, rf=('b', -.84, -.3, .15), px=-2.45); R.K(4.0, yaw=Q - 360, rf=('b', -.4, -.34, .2), pitch=20)
M.K(3.5, py=.78, px=-3.45, pitch=12, **feet(M, -3.45, 0, 90, .3)); M.K(3.76, py=1.55, px=-3.2, pitch=6, bend=10, lf=('b', .16, -.34, .2), rf=('b', -.16, -.32, .1), rh=('c', -.12, .6, .1), lh=('c', .1, .6, .1), tw=0); M.K(3.98, py=1.62, px=-2.95, bend=-14, rh=('c', -.07, .62, -.12), lh=('c', .06, .62, -.12))
M.K(4.2, 'hit', py=.6, px=-2.85, pitch=38, bend=34, rh=('w', -2.2, .16, .04), lh=('w', -2.2, .18, -.06), **feet(M, -2.85, 0, 90, .34)); M.K(4.42, py=.6, px=-2.85, pitch=38, bend=34, rh=('w', -2.2, .16, .04), lh=('w', -2.2, .18, -.06)); BLOWS.append((A, 4.2, 'ground', (-2.2, .06, 0), 'b', 2.2))
rebase(R, 4.005, Q - 360, Q); R.K(4.03, py=.6, px=-2.3, pitch=-10, bend=-10, rh=('c', -.3, .5, .1), lh=('c', .3, .5, .1), **feet(R, -2.3, 0, Q, .15)); R.K(4.2, py=1.15, px=-1.85, pitch=-100, bend=-20, lf=('b', .12, -.6, .4), rf=('b', -.12, -.5, .5)); R.K(4.4, py=1.05, px=-1.3, pitch=-235, rh=('c', -.2, .62, .1), lh=('c', .2, .62, .1), lf=('b', .12, -.8, .1), rf=('b', -.12, -.7, .2)); R.K(4.62, py=.7, px=-.85, pitch=-345, bend=10, **feet(R, -.85, 0, Q, .3)); R.K(4.75, pitch=-352)
R.K(4.752, 'lin', pitch=8); S(R, 4.95, -.8, 0, Q, pitch=8, w=.3, rh=G1, lh=G2, tw=0, bend=2)
#   he storms in; she turns under his arm and throws him over her hip
S(M, 4.62, -2.8, 0, 90, .84, w=.32, pitch=14, bend=4, rh=G1, lh=G2, tw=0); move(M, 4.68, 5.12, (-2.8, 0), (-1.45, 0), 90, run=True); M.K(5.12, rh=('c', -.34, .24, -.1), tw=-30); M.K(5.3, 'hit', rh=('o', 'temple', .1, .16, .1), tw=36, px=-1.3, pitch=16, **feet(M, -1.3, 0, 90, .3, 'R'))
R.K(5.16, yaw=Q, py=HR, px=-.8); R.K(5.34, yaw=Q + 180, py=.62, px=-.86, pitch=26, bend=16, rh=('o', 'HandR', .02, 0, 0), lh=('o', 'ElR', .02, 0, 0), look=0); R.K(5.36, **feet(R, -.86, 0, Q + 180, .1, wide=.2)); R.K(5.6, py=.7, pitch=52, bend=36, rh=('o', 'HandR', .0, 0, 0), lh=('o', 'ElR', .02, 0, 0)); R.K(5.86, py=.66, pitch=46, bend=30, rh=('o', 'HandR', .0, 0, 0), lh=('o', 'ElR', .02, 0, 0)); R.K(6.0, rh=('c', -.2, 0, .3), lh=('c', .2, 0, .3), look=1); R.K(6.0, **feet(R, -.86, 0, Q + 180, .1, wide=.2))
M.K(5.36, look=1, pitch=22, py=.92, px=-1.16); M.K(5.5, py=1.3, px=-.86, pitch=88, look=0, bend=14, rh=('c', -.12, .36, .42), lh=('c', .4, .2, .2), lf=('b', .2, -.72, -.1), rf=('b', -.2, -.6, -.3)); M.K(5.68, py=1.22, px=-.3, pitch=180, lf=('b', .24, -.74, .1), rf=('b', -.24, -.6, .3)); M.K(5.86, 'hit', py=.2, px=.35, pitch=270, bend=8, lf=('b', .22, -.72, .3), rf=('b', -.2, -.6, .42), lh=('c', .5, 0, .05), rh=('c', -.4, .2, .3)); BLOWS.append((A, 5.88, 'ground', (.2, .06, 0), 'w', 2.4))
#   heel drop: he rolls and springs up behind it
R.K(6.05, yaw=Q + 180, py=HR, px=-.55, pitch=4, bend=0, lf=('w', -.45, AR, .1)); R.K(6.22, py=.92, pitch=-16, rf=('b', -.1, .15, .72), rh=('c', -.3, .1, .2), lh=('c', .3, .1, .2)); R.K(6.4, 'hit', py=.78, px=-.3, pitch=14, rf=('w', .4, .1, 0)); R.K(6.55, rf=('w', .4, .1, 0)); BLOWS.append((A, 6.4, 'ground', (.42, .06, 0), 'o', 1.6))
M.K(6.12, pitch=270, px=.38, pz=0, roll=0, look=0); M.K(6.36, pitch=300, px=.95, py=.36, bend=40, pz=-.1, lf=('b', .14, -.4, .42), rf=('b', -.14, -.36, .42), rh=('c', -.2, .1, .3), lh=('c', .2, .1, .3)); M.K(6.62, py=.55, px=1.45, pitch=372, bend=16, yaw=90, pz=0, look=0); M.K(6.62, **feet(M, 1.45, 0, 90, .3)); M.K(6.635, pitch=372); M.K(6.637, 'lin', pitch=12); M.K(6.9, yaw=270, look=1, py=.84, pitch=8); S(M, 6.94, 1.35, 0, 270, .86, w=.34, bend=4, rh=G1, lh=G2)
S(R, 6.82, -.1, 0, Q + 180, w=.3, pitch=8, rh=G1, lh=G2, look=1); S(R, 7.0, .35, 0, Q + 180, w=.3)
#   trading at arm's length, then he catches her kick and swings her clean off the ground
for a, b, t, h, g in ((M, R, 7.16, 'lh', 'face'), (R, M, 7.42, 'rh', 'face')): strike(a, b, t, h, g); BLOWS.append((A, t, b, g, 'o' if a is R else 'b', 1))
R.K(7.6, rf=('b', -.16, -.42, .12), tw=-20, py=.86); R.K(7.78, 'hit', rf=('o', 'rib', .2, 0, 0), tw=20, pitch=-24, lf=('w', .4, AR, .05), roll=0); M.K(7.66, rh=G1, lh=G2, tw=0, bend=2, look=1, turn=0, side=0); M.K(7.8, rh=('o', 'FootR', -.03, .06, 0), lh=('o', 'FootR', -.03, -.06, 0), bend=10); BLOWS.append((A, 7.78, M, 'HandR', 'w', .7))
C0 = (.95, 0)
for i in range(13):
    f = i / 12; t = 7.98 + .98 * f ** .8; th = 180 + 540 * f; r_ = .95 + .2 * min(1, f * 4); d = (cos(radians(th)), sin(radians(th))); cx = 1.3 - 1.7 * f; e = 'lin' if i else ''
    M.K(t, e, yaw=270 - 540 * f, px=cx - d[0] * .12, pz=-d[1] * .12, pitch=-6, bend=-4, py=.84); R.K(t, e, yaw=Q + 180 - 540 * f, px=cx + d[0] * r_, pz=d[1] * r_, py=.72 + .42 * ss(f * 3), pitch=-40 - 44 * ss(f * 4))
    M.K(t, rh=('o', 'FootR', -.03, .03, 0), lh=('o', 'FootL', -.03, -.03, 0))
    if i % 2 == 0: M.K(t, **feet(M, cx - d[0] * .1, -d[1] * .1, 270 - 540 * f, .12, wide=.2))
R.K(8.1, lf=('b', .08, -.84, .12), rf=('b', -.08, -.84, .12), rh=('c', -.5, .5, .0), lh=('c', .5, .5, .0), bend=-6, look=0); R.K(8.94, lf=('b', .08, -.84, .12), rf=('b', -.08, -.84, .12), rh=('c', -.5, .5, .0), lh=('c', .5, .5, .0), bend=-6)
rebase(M, 8.975, -270, 90); rebase(R, 8.975, Q - 360, Q); M.K(9.1, rh=('c', -.3, .2, .45), lh=('c', .3, .2, .45), px=-.42, pz=0); S(M, 9.4, -.55, 0, 90, .84, w=.36, pitch=10, bend=6, rh=G1, lh=G2)
R.K(9.12, py=1.3, px=1.7, pz=0, pitch=-150, bend=10); R.K(9.12, lf=('b', .12, -.5, .4), rf=('b', -.12, -.45, .4), rh=('c', -.3, .1, .3), lh=('c', .3, .1, .3)); R.K(9.36, 'hit', py=.5, px=2.35, pitch=-332, bend=16, **feet(R, 2.35, 0, Q, .38)); R.K(9.39, pitch=-334); R.K(9.392, 'lin', pitch=26); S(R, 9.8, 3.0, 0, Q, .48, 'out', w=.42, pitch=30, bend=14, lh=('w', 2.62, .13, .2), rh=('c', -.4, .1, -.1), look=1); BLOWS.append((A, 9.37, 'ground', (2.3, .06, 0), 'w', 1.2))
#   one breath, then a running dropkick puts him back where he started
S(R, 10.1, 3.0, 0, Q, .6, w=.4, pitch=26, bend=8, rh=('c', -.3, 0, .1), lh=('c', .2, .1, .3)); move(R, 10.2, 10.72, (3.0, 0), (.95, 0), Q, run=True); R.K(10.84, py=1.15, px=.55, pitch=-40, tw=0, lf=('b', .1, -.4, .3), rf=('b', -.1, -.4, .3), rh=('c', -.4, .3, .1), lh=('c', .4, .3, .1))
R.K(10.98, 'hit', py=1.18, px=.36, pitch=-74, lf=('o', 'chest', .1, .1, 0), rf=('o', 'chest', .1, -.1, 0)); R.K(11.04, lf=('o', 'chest', .08, .1, 0), rf=('o', 'chest', .08, -.1, 0)); BLOWS.append((A, 10.98, M, 'chest', 'o', 2.4)); R.K(11.3, 'hit', py=.2, px=.7, pitch=-80, bend=16, lf=('b', .12, -.6, .4), rf=('b', -.12, -.55, .4), rh=('c', -.45, 0, 0), lh=('c', .45, 0, 0)); R.K(11.5, py=.4, px=.75, pitch=-30, bend=30, **feet(R, .75, 0, Q, .3)); S(R, 11.8, .75, 0, Q, .8, w=.3, pitch=12, bend=4, rh=G1, lh=G2)
M.K(10.9, rh=('c', -.1, .2, .4), lh=('c', .2, .15, .4)); M.K(10.97, bend=4, px=-.55, py=.86); S(M, 11.0, -.6, 0, 90, .86, w=.34); M.K(11.12, bend=40, pitch=4, px=-1.0, py=.95, lf=('b', .14, -.62, .5), rf=('b', -.14, -.6, .55), rh=('c', -.3, .1, .5), lh=('c', .3, .1, .5)); M.K(11.32, py=.5, px=-1.95, **feet(M, -1.95, 0, 90, .4)); S(M, 11.7, -3.0, 0, 90, .56, 'out', w=.46, bend=26, pitch=24, rh=('c', -.4, -.05, .3), lh=('w', -2.6, .13, .25)); S(M, 11.97, -3.1, 0, 90, .7, w=.46, bend=26, pitch=18, rh=('c', -.4, -.05, .3), lh=('c', .3, -.42, .42)); S(R, 11.97, .75, 0, Q, w=.28, pitch=8, rh=('c', -.2, .1, .3), lh=('c', .2, .08, .34))

# ------------------------------------------------------------------------------------------------ Round 2: power (14 s)
TM[0] = ACT2; A = 2; Q = RY
S(M, .1, -2.3, 0, 90, .82, w=.36, pitch=10, rh=G1, lh=G2, tw=0, look=1, turn=0, side=0, bend=2, roll=0, pz=0); S(R, .1, 2.3, 0, Q, .78, w=.36, pitch=10, rh=G1, lh=G2, tw=0, look=1, turn=0, side=0, bend=2, roll=0, pz=0)
#   he drags broken concrete out of the street and fires it at her
M.K(.5, rh=('c', -.4, -.3, .3), fr=0, bend=14, py=.76); M.K(1.1, rh=('c', -.42, .55, .3), bend=-8, py=.9, tw=-16)
CHUNKS = []
for i, t in enumerate((1.45, 1.95, 2.45, 2.95)):
    M.K(t - .2, rh=('c', -.45, .4, -.05), tw=-34); M.K(t, 'hit', rh=('c', -.02, .26, .6), tw=34, bend=8, py=.84); CHUNKS.append((t, t + .3))
M.K(3.3, rh=G1, tw=0, fr=1, bend=2, py=HM)
R.K(1.6, side=0, px=2.3, pz=0); R.K(1.75, side=30, pz=.35, tw=20, bend=14); R.K(1.98, side=0, pz=.1, tw=0, bend=2)                                        # leans out of the way
R.K(2.1, tw=-40, rh=('c', -.36, .2, -.1), pitch=10); R.K(2.25, 'hit', rh=('c', -.04, .3, .56), tw=44); R.K(2.45, rh=G1, tw=0)                      # punches one to pieces
R.K(2.56, py=HR, yaw=Q); R.K(2.76, py=1.1, yaw=Q - 180, rf=('b', -.1, .1, .75), lf=('b', .1, -.7, 0), pitch=-14); R.K(2.96, py=HR, yaw=Q - 360, pitch=8); R.K(2.55, **feet(R, 2.3, 0, Q, .3)); R.K(2.95, **feet(R, 2.3, 0, Q, .3)); rebase(R, 2.98, Q - 360, Q)    # spinning crescent kick
R.K(3.1, py=HR, pitch=8); R.K(3.26, py=.42, pitch=36, bend=26); R.K(3.45, py=.7, pitch=20, bend=6)                                             # the last goes over her head
#   she stamps the flood into a wall of water, and comes through it
R.K(3.62, rf=('b', -.14, -.2, .45), py=.9, pitch=-6, lf=('w', 2.15, AR, .1)); R.K(3.8, 'hit', rf=('w', 1.95, AR, -.1), py=.66, pitch=24, bend=10); BLOWS.append((A, 3.8, 'ground', (1.7, .06, 0), 'o', 2.4)); M.K(3.95, rh=G1, lh=G2, py=HM, bend=2); M.K(4.15, rh=('c', -.05, .42, .32), lh=('c', .1, .42, .3), bend=-6, pitch=0)
move(R, 3.95, 4.35, (2.1, 0), (-.1, 0), Q, run=True, start=-1); R.K(4.5, py=1.2, px=-.75, pitch=26, tw=-46, rh=('c', -.36, .26, -.25), lh=('c', .2, .2, .4), lf=('b', .12, -.5, .1), rf=('b', -.12, -.66, -.4)); R.K(4.68, 'hit', py=1.12, px=-1.3, pitch=34, tw=46, rh=('o', 'face', .15, 0, 0), lh=('c', .4, 0, -.1)); R.K(4.74, rh=('o', 'face', .12, 0, 0), tw=46); BLOWS.append((A, 4.68, M, 'face', 'o', 2.2))
M.K(4.5, rh=('c', -.2, .2, .4), lh=('c', .25, .1, .4), bend=0); M.K(4.67, turn=0, look=1, side=0); M.K(4.78, turn=44, look=0, side=18, bend=-26, pitch=-6, px=-2.4); S(M, 4.66, -2.3, 0, 90, .86, w=.34); S(M, 5.1, -2.9, 0, 90, .8, 'out', w=.44, turn=0, look=1, side=0, bend=8, pitch=12, rh=G1, lh=G2); S(R, 5.0, -1.75, 0, Q, .72, w=.36, pitch=16, rh=G1, lh=G2, tw=0, bend=4)
#   the clinch: knee, headbutt, headbutt
S(M, 5.4, -2.5, 0, 90, .86, w=.3, pitch=10, rh=('o', 'ArmL', .03, -.02, .06), lh=('o', 'ArmR', .03, .02, .06), bend=8); S(R, 5.4, -1.86, 0, Q, .82, w=.3, pitch=10, rh=('o', 'ElL', .04, 0, 0), lh=('o', 'ElR', .04, 0, 0), bend=6)
M.K(5.56, rf=('b', -.1, -.5, -.1)); M.K(5.74, 'hit', rf=('b', -.06, -.34, .3), py=.94, pitch=-6); R.K(5.73, bend=6, py=.82); R.K(5.84, bend=34, py=.9, px=-1.78); BLOWS.append((A, 5.74, R, 'gut', 'b', 1.3)); M.K(5.98, py=.86, pitch=6, **feet(M, -2.5, 0, 90, .3)); R.K(6.06, bend=2, py=.84, px=-1.86)
M.K(6.12, bend=-22, nod=-14); M.K(6.28, 'hit', bend=26, nod=20, pitch=14, px=-2.36); BLOWS.append((A, 6.28, R, 'face', 'b', 1.2)); R.K(6.27, bend=0, nod=0); R.K(6.36, bend=-24, nod=-26); M.K(6.5, bend=4, nod=0, px=-2.46, pitch=8)
R.K(6.6, bend=-24, nod=-16); R.K(6.76, 'hit', bend=30, nod=22, pitch=16, px=-1.98); M.K(6.75, bend=2, nod=0); M.K(6.85, bend=-24, nod=-26); BLOWS.append((A, 6.76, M, 'face', 'o', 1.4)); R.K(7.0, bend=2, nod=0, pitch=8, px=-1.86)
for F in (M, R):
    a = ('ArmL', -.02) if F is M else ('ElL', 0); F.K(6.95, rh=('o', a[0], .03, a[1], .05 if F is M else 0), lh=('o', 'ArmR' if F is M else 'ElR', .03, -a[1], .05 if F is M else 0))
#   she climbs his chest, locks her legs round his neck and whips him over
S(M, 7.2, -2.46, 0, 90, .88, w=.34, pitch=2, bend=-4, nod=0); R.K(7.12, py=.66, pitch=10, **feet(R, -1.8, 0, Q, .2)); R.K(7.34, py=1.42, px=-1.92, pitch=-20, bend=20, lf=('b', .24, -.36, .42), rf=('b', -.24, -.36, .42), rh=('o', 'Head', .04, .06, .1), lh=('o', 'Head', .04, -.06, .1))
R.K(7.54, py=1.66, px=-2.1, pitch=-12, bend=14, lf=('b', .1, -.32, .62), rf=('b', -.1, -.32, .62)); M.K(7.54, rh=('o', 'LegL', .02, .06, 0), lh=('o', 'LegR', .02, -.06, 0), bend=-10); R.K(7.74, py=1.6, px=-1.92, pitch=-70, bend=-20, rh=('c', -.4, .6, 0), lh=('c', .4, .6, 0)); M.K(7.76, bend=14, pitch=20, py=.84)
R.K(7.98, py=1.0, px=-1.45, pitch=-150, bend=-26, rh=('c', -.25, .72, .1), lh=('c', .25, .72, .1)); M.K(7.98, pitch=96, px=-1.95, py=1.0, bend=20, lf=('b', .2, -.75, -.1), rf=('b', -.2, -.6, -.25), rh=('c', -.4, .4, .2), lh=('c', .4, .4, .2), look=0); M.K(8.18, pitch=190, px=-1.1, py=1.05); R.K(8.2, py=.5, px=-.95, pitch=-230, bend=10, lf=('b', .14, -.55, .45), rf=('b', -.14, -.55, .45)); M.K(8.38, 'hit', pitch=268, px=-.15, py=.2, bend=6, lf=('b', .2, -.72, .3), rf=('b', -.2, -.62, .4)); BLOWS.append((A, 8.38, 'ground', (-.2, .06, 0), 'w', 2.8))
R.K(8.44, py=.5, px=-1.35, pitch=-338, bend=18, **feet(R, -1.35, 0, Q, .3)); R.K(8.46, pitch=-340); R.K(8.462, 'lin', pitch=20); R.K(8.4, look=0)
#   he is on the far side of her now: up onto the metal arm, both boots into her chest
R.K(8.6, yaw=Q); S(R, 8.9, -1.35, 0, Q + 180, .8, w=.32, pitch=10, rh=G1, lh=G2, look=1); M.K(8.62, pitch=268, px=-.1, py=.22); M.K(8.62, yaw=90); move(R, 8.95, 9.2, (-1.35, 0), (-.95, 0), Q + 180)
M.K(8.88, pitch=214, py=.62, px=-.1, bend=24, rh=('w', .15, .1, .05), lh=('c', .4, .3, .2), lf=('b', .12, -.36, .42), rf=('b', -.12, -.36, .42)); M.K(9.14, pitch=222, py=.86, px=-.12, rh=('w', .15, .1, .05), bend=10); M.K(9.3, 'hit', pitch=232, py=.92, px=-.22, bend=-6, lf=('o', 'chest', .1, .1, 0), rf=('o', 'chest', .1, -.1, 0), rh=('w', .15, .1, .05)); BLOWS.append((A, 9.3, R, 'chest', 'b', 2.2))
S(R, 9.29, -.95, 0, Q + 180, .82, w=.3, pitch=6, bend=2, rh=G1, lh=G2, tw=0); R.K(9.42, py=1.15, px=-1.45, pitch=-40, bend=30, look=0, lf=('b', .14, -.5, .5), rf=('b', -.14, -.45, .55), rh=('c', -.3, .1, .5), lh=('c', .3, .1, .5)); R.K(9.66, py=1.05, px=-2.1, pitch=-190, bend=10); R.K(9.9, 'hit', py=.5, px=-2.6, pitch=-336, bend=16, **feet(R, -2.6, 0, Q + 180, .4)); R.K(9.93, pitch=-338); R.K(9.932, 'lin', pitch=22); S(R, 10.2, -2.9, 0, Q + 180, .56, 'out', w=.44, pitch=28, bend=12, look=1, lh=('w', -2.5, .13, .2), rh=('c', -.4, .1, -.1))
M.K(9.5, pitch=250, py=.7, px=.1, rh=('w', .15, .1, .05), lf=('b', .14, -.6, .4), rf=('b', -.14, -.6, .4)); M.K(9.72, pitch=330, py=.42, px=.55, bend=36, rh=('c', -.3, .1, .3), lh=('c', .3, .1, .3)); M.K(9.95, pitch=376, py=.6, px=1.0, bend=12, **feet(M, 1.0, 0, 90, .3)); M.K(9.96, pitch=376); M.K(9.962, 'lin', pitch=16); M.K(9.97, yaw=90); S(M, 10.25, 1.3, 0, 270, .84, w=.34, pitch=10, bend=4, rh=G1, lh=G2, look=1)
#   both run, both kick: shin against shin
S(R, 10.45, -2.85, 0, Q + 180, .72, w=.36, pitch=20, bend=4, rh=G1, lh=G2); S(M, 10.45, 1.5, 0, 270, .8, w=.34, pitch=16); move(R, 10.5, 10.98, (-2.85, 0), (-1.25, 0), Q + 180, run=True); move(M, 10.5, 10.98, (1.5, 0), (-.05, 0), 270, run=True); K2 = ME2 = (-.62, 1.32, .12)
for F, x, y0, sg in ((M, -.02, 270, 1), (R, -1.24, Q + 180, 1)):
    F.K(11.06, rf=('b', -.3, -.35, .1), tw=-24, yaw=y0 - 20, rh=G1, lh=G2); F.K(11.24, 'hit', rf=('w', -.62, 1.34, .1 if F is M else -.02), yaw=y0 + 62, roll=22, py=.94, pitch=-10, tw=10, px=x, lf=('w', x, F.ank, .0), rh=('c', -.4, -.1, .1), lh=('c', .2, .2, .3)); F.K(11.62, rf=('w', -.62, 1.33, .1 if F is M else -.02), yaw=y0 + 62, roll=22, py=.93, pitch=-10, px=x)
BLOWS.append((A, 11.24, 'air', (-.62, 1.36, .06), 'x', 3))
#   the shock throws them round each other and apart, back to their own sides
for F, x0, x1, y0, y1, z in ((M, -.02, -2.3, 270, 90 + 360, -1.0), (R, -1.24, 2.3, Q + 180, Q + 360, 1.0)):
    F.K(11.7, roll=22); F.K(11.86, py=1.25, px=(x0 * .6 + x1 * .4), pz=z, roll=0, yaw=(y0 + y1) / 2 + 30, pitch=8, rf=('b', -.14, -.45, .1), lf=('b', .14, -.55, .1), rh=('c', -.45, .2, .1), lh=('c', .45, .2, .1), look=0); h = .55
    S(F, 12.15, x1 * .85, z * .4, y1, h, 'hit', w=.42, pitch=26, bend=14, tw=0); S(F, 12.45, x1, 0, y1, .56, 'out', w=.44, pitch=28, bend=16, look=1, rh=('c', -.4, 0, .1), lh=('w', x1 + (.42 if F is M else -.42), .13, .15)); rebase(F, 12.47, y1, y1 - 360)
    S(F, 13.2, x1, 0, y1 - 360, .62, w=.42, pitch=26, bend=16, rh=('c', -.36, -.1, .15), lh=('c', .28, -.3, .36)); S(F, 13.9, x1, 0, y1 - 360, HM - .08 if F is M else HR - .06, w=.36, pitch=12, bend=4, rh=G1, lh=G2)

# ------------------------------------------------------------------------------------------------ Round 3: the train (19 s)
TM[0] = ACT3; A = 3; Q = RY; Y = LOW; RIDE, OFF, Z = 2.3, 16.9, 60.0
def cut(F, t, x0, z0, x1, z1): F.K(t - .002, px=x0, pz=z0); F.K(t + .001, 'lin', px=x1, pz=z1)
for F, x, q in ((M, -1.5, 90), (R, 1.5, Q)):
    h = .8 if F is M else .75; o_ = 1 if F is M else -1
    S(F, .05, x, 0, q, h, w=.34, y=Y, pitch=14, bend=2, rh=G1, lh=G2, look=1, turn=0, tw=0, side=0, roll=0)
    F.K(.55, look=1, turn=0); F.K(.85, look=0, turn=(0 if F is R else -62) if False else (55 if F is R else 60), nod=-4, tw=8); F.K(1.45, turn=(55 if F is R else 60), look=0, py=Y + h + .06, pitch=6); S(F, 1.75, x, 0, q, h - .18, w=.34, y=Y, pitch=26, bend=16); F.K(2.05, py=Y + 1.5, pitch=6, bend=-4, turn=0, look=1, rh=('c', -.4, .5, .1), lh=('c', .4, .5, .1), lf=('b', .14, -.6, .0), rf=('b', -.14, -.45, .15)); F.K(2.298, py=Y + 2.5)
    F.K(2.29, **air); cut(F, RIDE, x, 0, x * 1.5, Z); F.K(RIDE + .001, 'lin', py=Y + 1.7, pitch=8); F.K(RIDE + .002, 'lin', lf=('b', .14, -.7, .1), rf=('b', -.14, -.6, .2))
    S(F, 2.65, x * 1.4, Z, q, .48, 'hit', w=.42, y=Y, pitch=30, bend=18, tw=0, rh=('c', -.45, .1, .0), lh=('w', x * 1.4 + .36 * o_, Y + .13, Z + .15 * o_)); S(F, 3.0, x * 1.4, Z, q, .5, w=.42, y=Y, pitch=30, bend=18, look=1, turn=0, nod=0, lh=('w', x * 1.4 + .36 * o_, Y + .13, Z + .15 * o_)); S(F, 3.6, x * 1.35, Z, q, h - .04, w=.4, y=Y, pitch=18, bend=4, rh=G1, lh=G2)
    move(F, 3.75, 4.1, (x * 1.35, Z), (x * .38, Z), q, y=Y, run=True); S(F, 4.15, x * .36, Z, q, y=Y, w=.32, pitch=10, rh=G1, lh=G2, tw=0)
for a, b, t, h, g, d in ((M, R, 4.34, 'rh', 'face', 'slip'), (R, M, 4.62, 'lh', 'gut', None), (R, M, 4.88, 'rh', 'face', 'block'), (M, R, 5.18, 'lh', 'face', None)): strike(a, b, t, h, g, y=Y, dodge=d); BLOWS.append((A, t, b, g if d is None else 'HandR', 'o' if a is R else 'b', 1)) if d != 'slip' else 0
#   a roof beam. He sees it first; she reads it in his eyes and bends backwards underneath
S(M, 5.5, -.6, Z, 90, y=Y, w=.32, pitch=8, rh=G1, lh=G2, bend=2); S(R, 5.5, .6, Z, Q, y=Y, w=.32, pitch=8, rh=G1, lh=G2, bend=2, look=1, side=0, turn=0); M.K(5.62, nod=0); M.K(5.75, nod=-12); BEAM = 6.3
S(M, 5.95, -.65, Z, 90, y=Y, w=.36); M.K(6.12, py=Y + .4, pitch=40, bend=34, nod=-10, rh=('c', -.35, -.2, .3), lh=('w', -.3, Y + .12, Z + .2)); M.K(6.5, py=Y + .4, pitch=40, bend=34, nod=-10, rh=('c', -.35, -.2, .3), lh=('w', -.3, Y + .12, Z + .2)); S(M, 6.8, -.6, Z, 90, .8, y=Y, w=.34, pitch=12, bend=4, nod=0, rh=G1, lh=G2)
S(R, 5.98, .6, Z, Q, y=Y, w=.3); R.K(6.2, py=Y + .56, pitch=-52, bend=-34, px=.42, rh=('c', -.55, .25, .0), lh=('c', .55, .25, .0), look=0, nod=-14); R.K(6.52, py=Y + .54, pitch=-56, bend=-36, px=.42, rh=('c', -.55, .25, 0), lh=('c', .55, .25, 0)); S(R, 6.52, .42, Z, Q, .54, y=Y, w=.36)
#   she comes up out of it feet first
R.K(6.72, py=Y + .7, pitch=-30, bend=0, look=1, nod=0, rf=('b', -.12, -.3, .4), rh=('c', -.4, .1, .1), lh=('c', .4, .1, .1)); R.K(6.92, 'hit', rf=('o', 'chin', .1, 0, 0), py=Y + .84, pitch=-46, bend=8); BLOWS.append((A, 6.92, M, 'chin', 'o', 1.8)); M.K(6.91, bend=2, nod=0, look=1); M.K(7.02, bend=-34, nod=-26, look=0, px=-.75); S(M, 7.0, -.62, Z, 90, .88, y=Y, w=.34); S(M, 7.45, -1.7, Z, 90, .78, 'out', y=Y, w=.44, bend=10, pitch=14, nod=0, look=1, rh=('c', -.4, .1, .2), lh=('c', .4, .1, .2)); S(R, 7.3, .3, Z, Q, .8, y=Y, w=.34, pitch=10, bend=2, rh=G1, lh=G2)
#   he plants the metal hand and sends the train's own current down the roof at her; she cartwheels over it
M.K(7.65, rh=('c', -.4, .5, 0), py=Y + .9, tw=-26); M.K(7.9, 'hit', rh=('w', -1.2, Y + .1, Z), py=Y + .48, pitch=38, bend=26, tw=20); S(M, 7.9, -1.7, Z, 90, .48, y=Y, w=.42); M.K(8.7, rh=('w', -1.2, Y + .1, Z), pitch=38, bend=26, tw=20, py=Y + .48); BLOWS.append((A, 7.9, 'ground', (-1.2, Y + .04, Z), 'b', 2))
R.K(8.0, py=Y + .66, pitch=20, px=.3, roll=0, pz=Z); R.K(8.2, py=Y + 1.45, pitch=70, px=.05, bend=10, rh=('c', -.3, .5, .3), lh=('c', .3, .5, .3), lf=('b', .2, -.72, -.1), rf=('b', -.2, -.5, .3), look=0); R.K(8.42, py=Y + 1.75, pitch=190, px=-.35, bend=0); R.K(8.64, 'lin', py=Y + 1.45, pitch=300, px=-.68, lf=('b', .1, -.4, .4), rf=('b', -.1, -.8, .2)); R.K(8.8, 'hit', py=Y + 1.0, px=-.9, pitch=352, rf=('o', 'ArmL', .1, 0, .06), look=1); BLOWS.append((A, 8.8, M, 'ArmL', 'o', 2)); R.K(8.82, pitch=354); R.K(8.822, 'lin', pitch=-6)
M.K(8.79, side=0); M.K(8.92, side=20, py=Y + .4, bend=34, look=1); S(R, 9.1, -.62, Z, Q, .74, y=Y, w=.34, pitch=12, rh=G1, lh=G2)
#   he catches her by the collar and slams her into the roof
S(M, 9.2, -1.5, Z, 90, .8, y=Y, w=.36, pitch=12, bend=4, tw=0, side=0, rh=G1, lh=G2); M.K(9.42, 'hit', rh=('o', 'chest', .08, 0, .06), lh=('o', 'gut', .12, 0, 0), px=-1.3); S(R, 9.4, -.62, Z, Q, .82, y=Y, w=.3, pitch=6); R.K(9.45, rh=('o', 'HandR', .0, .04, 0), lh=('o', 'ElR', .02, 0, 0)); M.K(9.7, py=Y + .92, bend=-14, pitch=-4, rh=('o', 'chest', .08, 0, .06), lh=('o', 'gut', .12, 0, 0)); R.K(9.7, py=Y + 1.45, px=-.75, pitch=-20, lf=('b', .14, -.6, .3), rf=('b', -.14, -.5, .4))
R.K(9.96, 'hit', py=Y + .18, px=-.35, pitch=-88, bend=6, lf=('b', .2, -.66, .3), rf=('b', -.2, -.6, .4)); M.K(9.96, 'hit', py=Y + .52, px=-1.0, pitch=48, bend=26, rh=('o', 'chest', .04, 0, .06), lh=('c', .4, .1, .1), **feet(M, -1.05, Z, 90, .36, y=Y)); BLOWS.append((A, 9.96, 'ground', (-.1, Y + .04, Z), 'b', 2.8))
#   and drags her along the wet steel toward the edge
M.K(10.1, px=-1.0, py=Y + .54); R.K(10.1, px=-.35)
for F, x0 in ((M, -1.0), (R, -.35)): F.K(10.15, 'lin', px=x0); F.K(11.0, 'out', px=x0 + 1.9)
M.K(10.12, rh=('o', 'chest', .04, 0, .06), pitch=46, bend=26); M.K(11.02, rh=('o', 'chest', .04, 0, .06), pitch=46, bend=26); M.K(10.11, lf=('b', .16, -.42, .1), rf=('b', -.16, -.42, -.42)); M.K(11.0, lf=('b', .16, -.42, .1), rf=('b', -.16, -.42, -.42))
#   she traps the metal arm between her legs and pours everything into it
R.K(11.0, pitch=-88, rh=('o', 'HandR', 0, .03, 0), lh=('o', 'ElR', .02, 0, 0), bend=8, look=1); R.K(11.3, lf=('o', 'ArmR', -.06, .16, .1), rf=('o', 'chest', .02, -.14, .16), bend=20, py=Y + .2); R.K(12.35, lf=('o', 'ArmR', -.06, .16, .1), rf=('o', 'chest', .02, -.14, .16), bend=4, py=Y + .3, pitch=-88, rh=('o', 'HandR', 0, .03, 0), lh=('o', 'ElR', .02, 0, 0)); M.K(11.35, pitch=50, bend=20, rh=('o', 'chest', .1, 0, .1), lh=('c', .3, .1, .3), look=1); M.K(12.3, pitch=44, bend=30, nod=10, rh=('o', 'chest', .1, 0, .1), py=Y + .5)
#   he lifts her on that same arm, one-handed, and she lets go at the top
M.K(12.34, px=.9, **feet(M, .85, Z, 90, .36, y=Y)); R.K(12.36, px=1.55); M.K(12.75, py=Y + .92, pitch=-4, bend=-10, nod=0, rh=('o', 'gut', .06, 0, 0), lh=('c', .4, .2, .1)); R.K(12.75, py=Y + 1.85, px=1.3, pitch=-70, bend=20, lf=('o', 'ArmR', -.02, .16, .1), rf=('o', 'chest', .04, -.14, .2)); M.K(12.95, py=Y + .94, bend=-14); R.K(12.95, py=Y + 1.95, px=1.3, pitch=-74)
M.K(13.02, rh=('o', 'gut', .06, 0, 0)); M.K(13.2, 'hit', py=Y + .54, pitch=40, bend=30, rh=('w', 1.55, Y + .12, Z), px=.85); M.K(13.4, rh=('w', 1.55, Y + .12, Z), pitch=40, bend=30, py=Y + .54); BLOWS.append((A, 13.2, 'ground', (1.55, Y + .04, Z), 'b', 2.4)); R.K(13.0, lf=('b', .14, -.5, .4), rf=('b', -.14, -.45, .4), rh=('c', -.3, .3, .2), lh=('c', .3, .3, .2)); R.K(13.22, py=Y + 1.6, px=1.9, pitch=-190, bend=0); R.K(13.5, 'hit', py=Y + .5, px=2.45, pitch=-334, bend=14, **feet(R, 2.45, Z, Q, .4, y=Y)); R.K(13.52, pitch=-336); R.K(13.522, 'lin', pitch=24)
#   one long look. Then the punch that stops the train
S(M, 13.9, -.2, Z, 90, .7, y=Y, w=.42, pitch=22, bend=10, rh=('c', -.4, -.1, .1), lh=('c', .3, -.2, .35), tw=0); S(R, 13.8, 2.6, Z, Q, .6, y=Y, w=.42, pitch=26, bend=10, rh=('c', -.36, -.1, .1), lh=('c', .3, -.2, .32)); S(M, 14.7, -.2, Z, 90, .78, y=Y, w=.42, pitch=14, bend=4, rh=('c', -.4, .0, -.18), tw=-34); S(R, 14.7, 2.6, Z, Q, .72, y=Y, w=.42, pitch=14, bend=4, rh=('c', -.38, .0, -.18), tw=-34)
move(M, 14.8, 15.25, (-.2, Z), (.65, Z), 90, y=Y, run=True); move(R, 14.8, 15.25, (2.6, Z), (1.85, Z), Q, y=Y, run=True)
for F, x, q, o_ in ((M, .6, 90, 1), (R, 1.82, Q, -1)):
    F.K(15.28, rh=('c', -.36, .16, -.3), tw=-46, lh=G2); S(F, 15.5, x, Z, q, .8 if F is M else .78, 'hit', y=Y, w=.44, lead='R', pitch=20, tw=46, rh=('w', 1.22 - .1 * o_, Y + 1.33, Z)); S(F, 15.95, x, Z, q, .79 if F is M else .77, y=Y, w=.44, lead='R', pitch=22, tw=46, rh=('w', 1.22 - .1 * o_, Y + 1.32, Z))
BLOWS.append((A, 15.5, 'air', (1.22, Y + 1.33, Z), 'x', 3.4))
#   the brakes lock and both of them keep going
for F, x, q, o_ in ((M, .6, 90, 1), (R, 1.82, Q, -1)):
    F.K(16.2, px=x + .8, py=Y + 1.3, pitch=30 * o_, tw=0, bend=0, rh=('c', -.5, .3, .1), lh=('c', .5, .3, .1), **air, look=0); F.K(16.55, px=x + 3.2, py=Y + 1.9, pitch=110 * o_, roll=20); F.K(16.89, px=x + 6, py=Y + 1.7, pitch=190 * o_, roll=0)
    s0 = -1.1 if F is M else 1.0; F.K(OFF - .003, pitch=190 * o_, px=x + 6, pz=Z); F.K(OFF + .001, 'lin', px=s0, pz=0, py=Y + 1.6, pitch=-60 * o_ if F is M else 60 * -o_ * -1); F.K(OFF + .002, 'lin', lf=('b', .14, -.6, .3), rf=('b', -.14, -.5, .4), rh=('c', -.45, .2, .1), lh=('c', .45, .2, .1))
    S(F, 17.2, s0 * 1.1, 0, q, .46, 'hit', y=Y, w=.42, pitch=32, bend=18, roll=0, rh=('c', -.45, 0, .1), lh=('w', s0 * 1.1 + .36 * o_, Y + .13, .15 * o_), look=1); S(F, 17.65, x * 0 + (-1.5 if F is M else 1.5), 0, q, .48, 'out', y=Y, w=.44, pitch=30, bend=18, lh=('w', (-1.5 if F is M else 1.5) + .36 * o_, Y + .13, .15 * o_), rh=('c', -.42, 0, .1)); BLOWS.append((A, 17.2, 'ground', (s0 * 1.1, Y + .06, 0), 'w', 2))
    S(F, 18.2, -1.5 if F is M else 1.5, 0, q, .54, y=Y, w=.42, pitch=30, bend=18, rh=('c', -.35, -.25, .2), lh=('c', .3, -.3, .3)); S(F, 18.92, -1.5 if F is M else 1.5, 0, q, .8 if F is M else .75, y=Y, w=.34, pitch=14, bend=2, rh=G1, lh=G2)
Y = LOW
