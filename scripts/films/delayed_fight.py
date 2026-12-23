# The look of both fighters, the checkpoint, the fight and the cameras for "Delayed". Run through delayed.py.
W_ = lambda x, y, z: ('w', x, y, z)
B_ = lambda x, y, z: ('b', x, y, z)
G_ = lambda x, y, z: ('l', x, y, z)
# ================= THE FIGHT (one continuous performance; cameras cut around it) =================
# Menace stays on the left (-x), Mara on the right (+x), for the whole film.
def walk(t0, t1, x0, x1, z, yaw, n, first=1, extra=None):
    """n even steps with planted feet"""
    out = []; d = 1 if x1 > x0 else -1; st = (x1 - x0) / n; side = first
    fx = {1: x0, -1: x0}; dt = (t1 - t0) / n
    for i in range(n + 1):
        x = x0 + st * i
        if i: fx[side] = x + st * (.42 if i < n else .12); side = -side
        zl = .1 * (1 if yaw < 0 else -1)
        out.append((t0 + dt * i, dict(x=x, z=z, yaw=yaw, h=.9, sp=[5, 5 * side, 0], LF=W_(fx[1], .09, z + zl), RF=W_(fx[-1], .09, z - zl),
            LH=B_(.27, -.03, .2 * side), RH=B_(-.27, -.03, -.2 * side), **(extra or {}))))
    return out
HANG = dict(LH=B_(.27, -.05, .07), RH=B_(-.27, -.05, .07))
CON = (0.55, 1.12, -4)   # the drive's slot on the dead console
# --- Mara ---
play('mara', 0, 4, *walk(-.5, 2.0, 4.2, 1.35, -4, -90, 5, extra=dict(cape=14)),
     (2.6, dict(x=1.22, z=-4, yaw=-90, sp=[10, -8, 0], LH=W_(.78, 1.13, -3.98), cape=3, look=W_(.6, 1.1, -4), LF=W_(1.1, .09, -3.9), RF=W_(1.35, .09, -4.12))),
     (3.0, dict(LH=W_(.69, 1.13, -3.99))), (3.25, dict(LH=W_(.70, 1.13, -3.99))), (3.8, dict(LH=W_(.98, 1.2, -3.9), sp=[4, 4, 0], look=W_(.95, 1.25, -3.9))), (4.2, dict(LH=W_(1.0, 1.2, -3.9))))
fM = dict(LF=W_(1.75, .09, -.12), RF=W_(1.5, .09, .13))
play('mara', 4, 7, (4, dict(x=1.6, z=0, yaw=90, h=.92, sp=[3, 0, 0], LH=B_(.2, .12, .3), RH=B_(-.27, -.05, .05), look=B_(0, .6, 2), cape=2, LF=W_(1.65, .09, -.1), RF=W_(1.52, .09, .1))),
     (5.0, dict(look=B_(0, .72, 3), LH=B_(.26, 0, .12))), (5.6, dict(sp=[2, 0, 0])), (7, dict(look=B_(-.35, .72, 3), sp=[2, -4, 0])))
SA = dict(LF=W_(1.28, .09, .13), RF=W_(1.75, .09, -.14))
play('mara', 7, 34.4,
     (7, dict(x=1.6, z=0, yaw=-60, h=.92, sp=[3, 10, 0], cape=6, **HANG, LF=W_(1.5, .09, .16), RF=W_(1.7, .09, -.12), look=W_(-3, 1.6, 0))),
     (7.9, dict(yaw=-90, sp=[4, 0, 0], LF=W_(1.42, .09, .13), RF=W_(1.75, .09, -.13), cape=2)), (9.4, dict(h=.91)),
     (10.0, dict(x=1.56, h=.885, sp=[7, 0, 0], look=W_(-1, 1.6, 0))), (11.9, dict(**GUARD, x=1.55) | SA | dict(h=.875, sp=[9, 0, 0])),
     # she strikes first: step-in left jab, right hook, left elbow, kick
     (12.05, dict(x=1.4, h=.83, sp=[14, 16, 0], LH=B_(.16, .42, .2))), (12.35, dict(x=.78, h=.85, sp=[14, -26, 0], LH=W_(.11, 1.5, .05), LF=W_(.42, .09, .13), RF=W_(1.15, .09, -.14), cape=26)),
     (12.62, dict(x=.72, sp=[12, -20, 0], LH=B_(.14, .46, .3), RH=B_(-.38, .42, .02))), (12.88, dict(x=.62, h=.84, sp=[14, 34, 4], RH=W_(.03, 1.5, -.05), LF=W_(.25, .09, .14), RF=W_(.95, .09, -.16))),
     (13.15, dict(x=.5, sp=[14, 24, 0], RH=B_(-.13, .42, .3), LH=B_(.36, .5, .1))), (13.42, dict(x=.36, sp=[16, -30, -4], LH=B_(.05, .5, .30), LF=W_(.05, .09, .15), RF=W_(.72, .09, -.15), cape=14)),
     (13.75, dict(x=.42, h=.9, sp=[-4, -16, 0], LH=B_(.2, .4, .3), RF=W_(.62, .09, -.16))), (13.98, dict(x=.42, h=.94, sp=[-10, 12, 0], LF=W_(.2, .75, .05))), (14.18, dict(h=.95, sp=[-18, 14, 0], LF=W_(-.36, 1.08, .04), cape=22)),
     (14.45, dict(x=.55, h=.88, sp=[4, 0, 0], LF=W_(.32, .3, .12))), (14.75, dict(x=.8, sp=[12, 0, 0], h=.85, LF=W_(.52, .09, .14), RF=W_(1.05, .09, -.16), LH=GUARD['LH'], RH=GUARD['RH'])),
     (15.3, dict(x=1.1, LF=W_(.82, .09, .14), RF=W_(1.38, .09, -.16), look=W_(-1, 1.9, 0))),
     # blinded, then one bolt through the line
     (15.75, dict(sp=[6, 8, 0], h=.86)), (15.98, dict(x=1.2, sp=[-6, 22, 0], LH=W_(.93, 1.66, .02), look=W_(3, 1.2, 1.5), cape=10)), (16.45, dict(sp=[2, 16, 0], h=.83)),
     (16.72, dict(sp=[-6, -10, 0], LH=W_(1.5, 1.3, .34), look=W_(0, 3.5, -2.5), h=.84)), (16.92, dict(sp=[-8, -22, 0], LH=W_(.95, 1.98, -.12), h=.9, look=W_(.2, 4, -3))), (17.35, dict(h=.89)),
     (17.95, dict(sp=[8, 0, 0], h=.86, LH=B_(.14, .4, .34), look=W_(-.5, 1.2, 0), cape=2)),
     # swept: both feet leave the ground, she lands flat
     (18.62, dict(x=1.12, sp=[10, -6, 0], LF=W_(.84, .09, .14), RF=W_(1.38, .09, -.16), look=W_(-.3, .5, 0))), (18.8, dict(LF=W_(1.2, .28, .3), RF=W_(1.5, .24, .1), sp=[4, 6, 0], lift=0)),
     (19.05, dict(x=1.2, h=.78, p=[-42, 0, 4], sp=[8, 0, 0], LF=W_(.55, .85, .2), RF=W_(.6, .62, -.05), LH=B_(.5, .5, .2), RH=B_(-.45, .4, .1), look=B_(0, .8, 2), cape=-10)),
     (19.38, dict(x=1.28, h=.17, p=[-84, 0, 0], sp=[2, 0, 0], LF=W_(.5, .5, .2), RF=W_(.55, .3, -.12), LH=W_(1.55, .08, .52), RH=B_(-.36, .1, -.04), cape=0)),
     (19.62, dict(h=.15, LF=W_(.62, .1, .2), RF=W_(.72, .12, -.16), p=[-86, 0, 0])), (20.3, dict(sp=[16, 0, 0], look=W_(-1.2, 1.2, 0), LH=W_(1.75, .1, .42), RF=W_(.85, .09, -.16))),
     (21.3, dict(sp=[14, 0, 0], look=W_(.4, 3.6, 0))), (21.72, dict(sp=[6, 0, 0], look=W_(.9, 3, 0), p=[-86, 8, 0], LH=B_(.12, .34, .2), RH=B_(-.1, .3, .18), LF=W_(.62, .12, .15), RF=W_(.66, .12, -.02))),
     (21.92, dict(z=.35, p=[-88, 100, 0], LF=B_(.08, -.82, .05), RF=B_(-.08, -.84, .04), look=None)), (22.12, dict(z=.95, p=[-88, 230, 0], h=.16)), (22.4, dict(z=1.4, p=[-88, 350, 0])),
     # up again, slower
     (22.75, dict(z=1.55, p=[-88, 360, 0], sp=[20, 0, 0], LH=W_(1.8, .1, 1.9), RH=B_(-.2, .2, .2), look=W_(.6, 1, .3), lift=0)),
     (23.3, dict(x=1.75, h=.32, p=[-30, 360, 0], sp=[34, 0, 0], LF=W_(1.25, .09, 1.6), RF=W_(1.5, .09, 1.2), LH=W_(1.95, .1, 1.75), cape=6)),
     (23.95, dict(x=1.72, z=1.3, h=.58, p=[6, 360, 0], sp=[34, 6, 0], LH=W_(1.62, .55, 1.5), LF=W_(1.45, .09, 1.45), RF=W_(1.95, .12, 1.1))),
     (24.45, dict(x=1.78, z=1.15, h=.85, p=[0, 360, 0], sp=[18, 0, 0], LH=B_(.18, .3, .3), RH=B_(-.16, .2, .22), look=W_(1, 1.6, 1.0), lift=1)),
     (24.85, dict(x=1.84, z=1.05, h=.88, sp=[4, -6, 0], LF=W_(1.62, .09, 1.22), RF=W_(2.05, .09, .92), LH=B_(.34, .4, .25))),
     (25.05, dict(x=1.95, sp=[16, -4, 0], h=.86, LH=B_(.36, .3, .28), RH=B_(-.3, .15, .1), look=W_(1.2, 1.3, 1.1), cape=-6)), (26.2, dict(sp=[12, 4, 0], look=W_(1.2, 1.5, 1.05), cape=2)),
     (27.0, dict(x=1.93, sp=[10, 0, 0], LH=B_(.32, .1, .16), h=.86)), (27.9, dict(h=.81, sp=[17, 2, 3], LH=B_(.29, 0, .12), RH=B_(-.27, 0, .1), look=W_(1.2, 1.12, 1.55))), (29.0, dict(h=.8, sp=[16, 0, 2])),
     # the turn: she wanted him connected
     (29.6, dict()), (30.3, dict(sp=[15, 0, 0], look=W_(1.5, 1.12, 1.3))), (30.9, dict(LH=B_(.26, .1, .26))), (31.45, dict(LH=W_(1.66, 1.11, 1.28), sp=[14, 0, 0])), (32.0, dict(h=.84, sp=[10, 0, 0])), (32.5, dict(look=W_(1.2, 1.66, 1.03), h=.86, sp=[8, 0, 0])),
     (33.0, dict(h=.86)), (33.35, dict(sp=[2, 0, 0], h=.88, cape=24)), (34.4, dict(sp=[-4, 0, 0], h=.88, cape=34)))
KM = dict(h=.5, LF=W_(2.2, .09, .22), RF=W_(2.75, .12, -.1), sp=[30, 0, 0])
play('mara', 36.6, 45,
     (36.6, dict(x=2.1, z=0, yaw=-90, h=.8, p=[-14, 0, 0], sp=[6, 0, 0], LH=B_(.45, .4, .3), RH=B_(-.4, .3, .2), LF=W_(1.75, .2, .15), RF=W_(2.1, .15, -.12), cape=-20, look=W_(0, 1.4, 0))),
     (37.0, dict(x=2.45, h=.52, p=[0, 0, 0], sp=[30, 0, 0], LF=W_(2.18, .09, .16), RF=W_(2.85, .12, -.12), LH=B_(.24, .02, .3), RH=B_(-.16, .08, .16), cape=4)),
     (37.5, dict(h=.48, sp=[36, 0, 0], look=W_(1.8, .4, 0))), (39.2, dict(sp=[26, 0, 0], look=W_(0, 1.0, 0))), (40.7, dict(sp=[20, 0, 0])),
     # she leaves the drive and walks
     (41.2, dict(h=.55, sp=[30, 0, 0], LH=W_(1.85, .5, .1), look=W_(1.6, .1, .05))), (41.75, dict(x=2.3, h=.5, sp=[48, 0, 0], LH=W_(1.62, .16, .06))), (42.1, dict(sp=[34, 0, 0], h=.62, LH=W_(1.95, .55, .15), look=W_(0, 1, 0))),
     (42.7, dict(x=2.45, h=.9, sp=[6, 0, 0], yaw=-60, LF=W_(2.3, .09, .16), RF=W_(2.6, .09, -.12), LH=B_(.27, -.03, .06), RH=B_(-.27, -.03, .06), look=None)),
     (43.1, dict(x=2.75, yaw=60, LF=W_(2.62, .09, -.1), RF=W_(3.05, .09, .1), cape=8)), (43.55, dict(x=3.15, yaw=88, LF=W_(3.5, .09, -.1), RF=W_(3.05, .09, .1), LH=B_(.27, -.03, -.1), RH=B_(-.27, -.03, .16), cape=12)),
     (44.05, dict(x=3.65, RF=W_(4.02, .09, .1), LH=B_(.27, -.03, .16), RH=B_(-.27, -.03, -.1))), (44.55, dict(x=4.15, LF=W_(4.5, .09, -.1), LH=B_(.27, -.03, -.1), RH=B_(-.27, -.03, .16))), (45.05, dict(x=4.65, RF=W_(5.0, .09, .1), LH=B_(.27, -.03, .16))))
# --- Menace ---
play('menace', 0, 10, (0, dict(x=-9, z=.2, yaw=90, h=.92, sp=[4, 0, 0], **HANG, LF=W_(-8.95, .09, .1), RF=W_(-9.05, .09, .34), look=W_(1.6, 1.5, 0))), (6.6, dict()),
     *walk(6.9, 9.5, -8.6, -4.0, 0, 90, 6, extra=dict(look=W_(1.6, 1.6, 0))), (10, dict(sp=[4, 0, 0], **HANG)))
play('menace', 10, 34.4,
     (10, dict(x=-.63, z=0, yaw=90, h=.91, sp=[4, 0, 0], **HANG, look=W_(1.5, 1.6, 0), LF=W_(-.32, .09, -.13), RF=W_(-.8, .09, .14))),
     (11.9, dict(**{**GUARD, 'LF': W_(-.32, .09, -.14), 'RF': W_(-.8, .09, .15), 'h': .9, 'sp': [6, 0, 0]})),
     # he only blocks, giving ground, eyes dropping to the flicker
     (12.12, dict(sp=[6, 6, 0])), (12.35, dict(x=-.6, sp=[0, 18, 0], RH=W_(-.07, 1.52, .03), h=.86)), (12.6, dict(RH=B_(-.12, .42, .3), look=W_(.7, 1.15, .1))),
     (12.88, dict(x=-.7, sp=[2, -20, 0], LH=W_(-.15, 1.52, -.05), LF=W_(-.45, .09, -.14), RF=W_(-1.0, .09, .15), look=W_(.7, 1.55, 0))), (13.15, dict(LH=B_(.13, .44, .34))),
     (13.42, dict(x=-.66, h=.84, sp=[-2, 20, 0], RH=W_(-.14, 1.42, .06), look=W_(.4, 1.12, .1))), (13.8, dict(RH=B_(-.14, .4, .3), LF=W_(-.6, .09, -.14), RF=W_(-1.15, .09, .15), x=-.82)),
     (14.18, dict(x=-.92, h=.83, sp=[10, 8, 0], RH=W_(-.5, 1.12, .09), LH=W_(-.5, 1.16, -.09), look=W_(.4, 1.12, .1))), (14.55, dict(x=-1.15, sp=[6, 0, 0], LF=W_(-.88, .09, -.14), RF=W_(-1.42, .09, .15), RH=B_(-.2, .2, .26), LH=B_(.2, .2, .26))),
     (15.05, dict(x=-1.32, h=.91, LF=W_(-1.08, .09, -.14), RF=W_(-1.55, .09, .15), sp=[2, 0, 0], RH=B_(-.27, .0, .12), LH=B_(.27, -.03, .08), look=W_(1.1, 1.3, 0))),
     # wakes every dead floodlight
     (15.35, dict(RH=B_(-.34, .3, .3))), (15.65, dict(sp=[-4, -10, 0], RH=B_(-.58, .74, .16), h=.93)), (16.8, dict(sp=[-4, -8, 0])), (17.05, dict(sp=[6, 4, 0], RH=B_(-.3, .5, .3), look=W_(0, 3, -3))),
     # the lights were the bait: low, fast, round
     (17.5, dict(x=-1.2, h=.8, sp=[20, 0, 0], RH=B_(-.2, .3, .3), look=W_(1.1, .6, 0), LF=W_(-.7, .09, -.14), RF=W_(-1.55, .09, .15))),
     (18.05, dict(x=-.45, h=.62, sp=[30, 14, 0], LF=W_(-.1, .09, -.12), RF=W_(-.95, .1, .2), lift=1)), (18.35, dict(x=-.1, h=.42, hz=0, sp=[34, 24, 0], yaw=80, LF=W_(-.02, .09, -.08), RF=W_(-.55, .12, .6), LH=W_(-.2, .1, -.5), RH=B_(-.3, .3, .2), lift=0)),
     (18.6, dict(h=.4, yaw=95, sp=[26, 0, 0], RF=W_(.5, .12, .55))), (18.76, dict(yaw=125, sp=[18, -20, 0], RF=W_(1.05, .16, .22))), (18.98, dict(yaw=150, RF=W_(1.05, .2, -.35), sp=[20, -24, 0])),
     (19.3, dict(yaw=140, h=.44, RF=W_(.55, .12, -.5))), (19.8, dict(x=-.35, yaw=95, h=.62, sp=[18, 0, 0], RF=W_(-.75, .09, .15), LF=W_(-.2, .09, -.14), LH=B_(.2, .2, .28), RH=B_(-.2, .2, .26), look=W_(1.2, .3, 0))),
     # crouch, spring high, hang, drop
     (20.35, dict(x=-.45, yaw=90, h=.72, sp=[14, 0, 0])), (20.8, dict(x=-.42, h=.46, sp=[44, 0, 0], LH=B_(.34, .0, -.2), RH=B_(-.36, .05, -.22), look=W_(1.2, .6, 0))),
     (20.96, dict(x=-.36, y=.06, h=.92, sp=[8, 0, 0], LH=B_(.25, .7, .3), RH=B_(-.34, .5, .0), LF=G_(.1, .07, .05), RF=G_(-.12, .07, -.12))),
     (21.2, dict(x=-.1, y=1.45, sp=[-6, 16, 0], LH=B_(.2, .7, .35), RH=B_(-.36, .8, -.1), LF=G_(.1, .5, .12), RF=G_(-.12, .2, -.3), look=W_(1.2, .1, 0))),
     (21.5, dict(x=.2, y=2.3, sp=[-16, 26, 0], RH=B_(-.32, .95, -.18), LF=G_(.1, .62, .22), RF=G_(-.12, .4, -.36))), (21.72, dict(x=.36, y=2.32, sp=[-18, 28, 0], RH=B_(-.3, .98, -.2))),
     (21.98, dict(x=.58, y=.95, sp=[22, -6, 0], RH=B_(-.12, .6, .42), LH=B_(.34, .3, -.05), LF=G_(.12, .5, .25), RF=G_(-.12, .35, -.3))),
     (22.12, dict(x=.68, y=0, h=.5, sp=[58, -16, 0], RH=W_(1.28, .14, 0), LF=W_(.9, .09, -.22), RF=W_(.3, .12, .16), LH=B_(.4, .2, -.1))), (22.6, dict(h=.47, sp=[60, -16, 0])),
     (23.0, dict(h=.52, look=W_(1.6, .5, 1.5), sp=[52, -10, 0])), (23.45, dict(yaw=60, h=.66, sp=[34, 0, 0], RH=B_(-.2, .1, .34), LH=B_(.24, .1, .2), lift=1, look=W_(1.75, 1, 1.4))),
     (24.0, dict(x=.75, z=.45, yaw=62, h=.82, sp=[18, 0, 0], LF=W_(1.0, .09, .5), RF=W_(.5, .09, .45), RH=B_(-.22, .1, .25))), (24.5, dict(x=.98, z=.8, yaw=80, h=.86, sp=[14, 12, 0], RF=W_(1.02, .09, 1.1), RH=B_(-.3, .25, .1), look=W_(1.8, 1.15, 1.1))),
     (24.85, dict(x=1.18, z=1.0, yaw=90, sp=[16, -4, 0], RH=B_(-.24, .3, .3), LF=W_(1.42, .09, .82), RF=W_(.98, .09, 1.18))),
     (25.02, dict(x=1.27, z=1.03, sp=[14, 22, 0], RH=W_(1.66, 1.15, 1.17), LH=B_(.28, .1, .12))), (26.4, dict(sp=[10, 18, 0], h=.88)), (27.2, dict(x=1.3, h=.89, sp=[8, 16, 0], RH=W_(1.65, 1.12, 1.17), look=W_(1.9, 1.5, 1.05))),
     (29.5, dict(sp=[10, 16, 0], RH=W_(1.65, 1.1, 1.17))), (31.4, dict(look=W_(1.7, 1.15, 1.2))), (31.75, dict(sp=[-4, 12, 0], x=1.25)), (32.1, dict(sp=[8, 18, 0], x=1.28, RH=W_(1.65, 1.12, 1.17))), (32.45, dict(sp=[-8, 10, 0], x=1.24, look=W_(1.9, 1.55, 1.05))),
     (33.0, dict(sp=[2, 14, 0], RH=W_(1.65, 1.14, 1.17))), (33.25, dict(sp=[-14, 10, 0], h=.86, look=W_(1.9, 2.2, 1.05), LH=B_(.42, .3, .2))), (34.4, dict(sp=[-20, 10, 0], h=.84, LH=B_(.46, .36, .18))))
play('menace', 36.6, 45,
     (36.6, dict(x=.1, z=0, yaw=90, h=.8, p=[-16, 0, 0], sp=[4, 0, 0], LH=B_(.45, .4, .3), RH=B_(-.45, .4, .3), LF=W_(.4, .2, -.13), RF=W_(.1, .15, .14), look=W_(1.5, 2, 0))),
     (37.0, dict(x=-.2, h=.5, p=[0, 0, 0], sp=[34, 0, 0], LF=W_(-.75, .12, -.16), RF=W_(.12, .09, .16), LH=B_(.2, .1, .3), RH=W_(.3, .14, .3))), (37.6, dict(h=.47, sp=[42, 0, 0], look=W_(.4, 0, 0))),
     (38.6, dict(sp=[34, 0, 0], look=W_(.6, .3, 0))), (39.4, dict(sp=[24, 0, 0], look=W_(2.3, 1.0, 0))), (41, dict(sp=[22, 0, 0])), (41.8, dict(look=W_(1.62, .05, .05))), (42.6, dict(look=W_(2.8, 1.3, 0))), (43.6, dict(look=W_(2.4, .8, 0))),
     (44.0, dict(look=W_(1.62, .05, .05), sp=[30, 0, 0])), (45, dict(sp=[32, 0, 0])))
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'delayed_brawl.py'), encoding='utf-8').read())
for who in SPEC:
    bake(who)
    for prop, ks in TR[f'{who}-head'].items():   # heads turn softly, never snap
        for _ in range(2):
            v = [k[1] for k in ks]
            for i in range(1, len(ks) - 1):
                if ks[i+1][0] - ks[i-1][0] < .2 and max(abs(v[i+1][n] - v[i-1][n]) for n in range(3)) < 170 and min(ks[i][0] - ks[i-1][0], ks[i+1][0] - ks[i][0]) > .06: ks[i] = (ks[i][0], [(v[i-1][n] + 2*v[i][n] + v[i+1][n]) / 4 for n in range(3)])
# ================= THE TWO FIGHTERS, FROM THEIR SHEETS =================
def m(color, **k): return dict(color=color, **k)
def hand(id, side, col, fing, kind, fin):
    sx = 1 if side == 'l' else -1; inn = -sx; k = []; zs = [.032, .011, -.011, -.031][:fing]
    k.append(sh('box', (0, -.045, 0 if fing == 4 else .008), col, size=[.034, .085, .088 if fing == 4 else .066], round=.014, finish=fin))
    if kind == 'fist':
        for z in zs: k += [sh('capsule', (0, -.095, z), col, radius=.0125, height=.05, finish=fin), sh('capsule', (inn*.02, -.108, z), col, rotation=[0, 0, 90], radius=.012, height=.046, finish=fin), sh('capsule', (inn*.036, -.09, z), col, radius=.0115, height=.042, finish=fin)]
        k.append(sh('capsule', (inn*.03, -.07, .04), col, rotation=[20, 0, inn*35], radius=.013, height=.06, finish=fin)); return k
    for n, z in enumerate(zs): k += [sh('capsule', (inn*.004, -.118, z*1.25), col, rotation=[-z*300, 0, 0], radius=.0118, height=.068, finish=fin), sh('capsule', (inn*.012, -.165, z*1.6), col, rotation=[-z*330, 0, inn*12], radius=.0105, height=.056, finish=fin)]
    k.append(sh('capsule', (inn*.01, -.07, .062), col, rotation=[-48, 0, 0], radius=.013, height=.075, finish=fin))
    return [grp(id + '-bend', (0, -.01, 0), [grp(id + '-twist', (0, 0, 0), k, rotation=[0, 90 * -sx, 0])], rotation=[-34, 0, 0])]
def hands(who, side, col, fing, opens, fin):
    def tog(first):  # open between the given times, fist otherwise
        ks = [(0, 0 if first else 1)]
        for a, b in sorted([(sft(a), sft(b)) for a, b in opens] + NEWOPEN.get((who, side), [])): ks += [(a, 0 if first else 1), (a + .1, 1 if first else 0), (b, 1 if first else 0), (b + .1, 0 if first else 1)]
        return _on(*ks)
    i = f'{who}-hand-{side}'
    return [grp(i + '-fist', (0, 0, 0), hand(i + 'f', side, col, fing, 'fist', fin), animate=tog(False)), grp(i + '-open', (0, 0, 0), hand(i + 'o', side, col, fing, 'open', fin), animate=tog(True))] if opens or (who, side) in NEWOPEN else [grp(i, (0, 0, 0), hand(i, side, col, fing, 'fist', fin))]
OR, BL = '#ff7a1c', '#4aa8ff'
def off(d): return on((0, 1), (27 + d, 1), (27.06 + d, 0))    # orange marks die when he takes her suit
def mark(shape, pos, d=0, **k): return sh(shape, pos, OR, glow=k.pop('glow', 1.1), animate=off(d), **k)
def circ(pos, r, d=0, rot=(0, 0, 0), th=.0042, anim=None):
    pts = [[round(r * math.cos(a), 4), round(r * math.sin(a), 4), 0] for a in [i * math.pi / 10 for i in range(21)]]
    return sh('tube', pos, OR, rotation=list(rot), path=pts, radius=th, glow=1.1, animate=anim or off(d))
BROW = {'menace': [(.008, .0275), (.018, .0288), (.031, .0342), (.044, .0383), (.057, .0355)], 'mara': [(.009, .0305), (.018, .0315), (.031, .0372), (.045, .0425), (.058, .0398)]}   # pulled down for the glare
def brow_y(who, ax):
    b = BROW[who]; ax = max(b[0][0], min(b[-1][0], ax)); i = max(j for j in range(len(b)) if b[j][0] <= ax); return curve([q[0] for q in b], [q[1] for q in b], i, ax)
def head_shape(who, glare=False):
    """one continuous sculpted face: rings of (half width, front, back) with nose, sockets, cheekbones, lips and jaw pushed out of it"""
    M = who == 'menace'
    R = [(-.137, .001, .062, .058), (-.131, .026, .083, .03), (-.116, .040, .090, -.004), (-.095, .053, .089, -.035), (-.07, .062, .087, -.055), (-.04, .068, .088, -.075), (0, .073, .089, -.088),
         (.03, .075, .088, -.094), (.06, .075, .089, -.096), (.085, .070, .081, -.09), (.11, .052, .058, -.068), (.124, .028, .028, -.036), (.129, .001, .0, -.004)]
    if not M: R = [(-.128, .001, .060, .056), (-.123, .021, .082, .03), (-.109, .034, .089, -.004), (-.09, .047, .088, -.035), (-.067, .058, .087, -.055), (-.04, .0665, .088, -.075), (-.008, .0725, .089, -.086), (.03, .0735, .088, -.093), (.06, .073, .088, -.095), (.085, .067, .079, -.089), (.106, .050, .056, -.067), (.119, .027, .027, -.036), (.124, .001, .0, -.004)]
    if M: R = [(y, w + {-.131: .010, -.116: .011, -.095: .005, -.07: .002, -.04: -.001, 0: -.002}.get(y, 0), f, k) for y, w, f, k in R]
    ys = [q[0] for q in R]
    def prof(y):
        i = max(0, min(len(R) - 2, max([0] + [j for j in range(len(R)) if ys[j] <= y]))); return [curve(ys, [q[n] for q in R], i, y) for n in (1, 2, 3)]
    g = lambda d, s_: math.exp(-(d / s_)**2 / 2)
    nk = [(-.2, 0), (-.046, 0), (-.037, .004), (-.031, .015), (-.023, .0225), (-.01, .018), (.01, .011), (.03, .005), (.05, 0), (.2, 0)]
    nb = 1.0 if M else 1.18
    def bump(x, y):
        i = max(j for j in range(len(nk)) if nk[j][0] <= y); h = curve([q[0] for q in nk], [q[1] for q in nk], i, y); ax = abs(x)
        z = h * g(x, (.0062 + (.0035 if y < -.012 else .0035 * max(0, 1 - (y + .012) / .03))) * nb)
        z += .0085 * nb * g(ax - .0125 * nb, .0052) * g(y + .0255, .0062) - .0085 * g(ax - .033, .0135) * g(y - .021, .0095) + (.008 if M else .004) * g(ax - .031, .02) * g(y - (.042 if M else .047), .007)
        z += (.0055 if M else .0062) * g(ax - .047, .014) * g(y + .008, .013) - (.003 if M else .0025) * g(ax - .045, .012) * g(y + .045, .013) + (.0045 if M else .0095) * g(x, .0175) * g(y + .0512, .0042) + (.005 if M else .011) * g(x, .0155) * g(y + .0645, .0050)
        if glare and y > -.03:   # brow ridge pushed down and in, creases between the brows, across the bridge, under the eyes and over the forehead
            ax = math.sqrt(x*x + .0022**2); by = brow_y(who, ax); in_ = min(1, max(0, (.064 - ax) / .012))
            z += .0058 * g(y - by - .001, .0050) * in_ + .0030 * g(ax - .010, .0045) * g(y - by, .006)
            for x0, d_ in ((.0052, .0019), (.0098, .0010)): z -= d_ * g(ax - x0 - .10 * (y - .036), .00095) * g(y - .038, .0085)
            z -= .0016 * g(y - .0195 - .10 * ax, .0011) * g(x, .0062) + .0011 * g(y - .0145, .001) * g(x, .0058)
            ey = .0195 - (.0100 if M else .0118) + 5.5 * (ax - .033)**2; z -= .0017 * g(y - ey, .0011) * g(ax - .031, .013) - .0012 * g(y - ey - .0026, .0018) * g(ax - .031, .012)
            for y0, d_ in ((.0595, .0013), (.0685, .0010)): z -= d_ * g(y - y0 - .0022 * math.cos(ax * 95), .0011) * g(x, .030)
            z -= .0012 * g(y - .0165 + .45 * (ax - .056), .0009) * g(ax - .0585, .005) + .0010 * g(y - .0215 - .25 * (ax - .056), .0009) * g(ax - .0590, .005)
        return z - .0035 * g(x, .016) * g(y + .078, .005) + (.007 * g(x, .019) * g(y + .115, .012) if M else .005 * g(x, .013) * g(y + .108, .011))
    def pt(y, th):
        w, f, k = prof(y); c, s_ = math.cos(th), math.sin(th); zc = min(f, max(k, -.008)); x = w * s_
        return [x, y, zc + (f - zc) * c**.82 + bump(x, y) * min(1, c * 2.2)] if c > 1e-9 else [x, y, zc + (zc - k) * c]
    def surf(x, y, o=0):
        w = prof(y)[0]; p = pt(y, math.asin(max(-.98, min(.98, x / max(w, 1e-4))))); return [round(x, 5), round(y, 5), round(p[2] + o, 5)]
    return pt, surf
def grid(P_, n, **k):
    m_ = len(P_) // n; return dict(points=[[round(c, 5) for c in q] for q in P_], faces=[[j*n + i, j*n + i + 1, (j+1)*n + i + 1, (j+1)*n + i] for j in range(m_ - 1) for i in range(n - 1)], facets=False, **k)
def face(who, skin, dark, iris, lips, nose, brow, glare=False):
    M = who == 'menace'; pt, surf = head_shape(who, glare); n = 141 if glare else 57
    ths = [math.copysign(abs(u)**(1.6 if glare else 1.45), u) * (1.9 if glare else math.pi) for u in [i / (n - 1) * 2 - 1 for i in range(n)]]
    y0, y1 = (-.137, .129) if M else (-.128, .124)
    rows = [-.137, -.134, -.131, -.126, -.12] + [-.114 + .0068*i for i in range(6)] + [-.074 + .0029*i for i in range(22)] + [-.008 + .0055*i for i in range(14)] + [.071, .08, .089, .098, .106, .113, .119, .124, .127, .129]
    if glare: rows = [q for q in rows if q < -.006 or q > .075] + [-.005 + .0010*i for i in range(80)]; rows.sort()
    k = [sh('mesh', (0, 0, 0), skin, finish='skin', **grid([pt(y, t) for y in [y0] + [q for q in rows if y0 < q < y1] + [y1] for t in ths], n))]
    if M:   # stubble: the same surface, a touch darker
        random.seed(4); P_, F_ = [], []
        while len(F_) < 1300:
            t, y = random.uniform(-1.6, 1.6), random.uniform(-.128, -.036); x = pt(y, t)[0]
            if y > -.050 - .016*min(1, abs(t)/.5) + .030*max(0, abs(t) - .9) and not (abs(x) < .024 and -.047 < y < -.038): continue
            if abs(x) < .027 and -.068 < y < -.049: continue
            a, b, c = pt(y, t - .0045), pt(y, t + .0045), pt(y - .0016, t); o = len(P_)
            for q in (a, b, c): P_.append([round(q[0]*1.004, 5), round(q[1], 5), round(q[2] + .0005, 5)])
            F_.append([o, o + 2, o + 1])
        k.append(sh('mesh', (0, 0, 0), '#4a3830', points=P_, faces=F_))
    # lips, following the sculpted mouth
    for up in (True, False):
        P_ = []
        for v in (0, .33, .66, 1):
            for i in range(15):
                u = i / 7 - 1; e = 1 - u*u; hh = ((.0058 if M else .0092) * (1 - .18*math.exp(-(u/.16)**2)) if up else -(.0062 if M else .0118)) * e**.8
                P_.append(surf(u * (.0245 if M else .0262), -.0572 + hh*v, .0009))
        if not up: P_ = [q for j in (3, 2, 1, 0) for q in P_[j*15:(j+1)*15]]
        k.append(sh('mesh', (0, 0, 0), lips, finish='satin', **grid(P_, 15)))
    k.append(sh('tube', (0, 0, 0), '#2a1210', path=[surf(x, -.0573 - .0006*(abs(x) > .018), .0011) for x in (-.0235, -.016, -.008, 0, .008, .016, .0235)], radius=[.0004, .0009, .0009, .0009, .0009, .0009, .0004], sides=5))
    for sx in (1, -1):   # almond eyes set in the sockets
        L_ = .0152 if M else .0172; cx, cy = sx*(.0325 if M else .0335), .0195; ha, hb = ((.0040, .0034) if M else (.0056, .0044)) if glare else (.0053, .0040) if M else (.0082, .0054)
        lid = lambda u, a: (a * max(0, 1 - u*u)**.62) * (1 + (.30*u if glare and a > 0 else 0)) + ((.0014 if M else .0030) if glare else .0008 if M else .0026)*u   # outer corner sits a little higher; in the glare the inner lid is pressed down
        ez = lambda x, y: surf(x, y, .0012 + .0030*max(0, 1 - ((x - cx)/L_)**2))
        def pat(us, lo, hi, col, o=0, **kw):
            P_ = [[q[0], q[1], q[2] + o] for v in (0, .25, .5, .75, 1) for u in us for q in [ez(cx + sx*u*L_, cy + lo(u) + (hi(u) - lo(u))*v)]]
            f = grid(P_, len(us), **kw)
            if sx < 0: f['faces'] = [q[::-1] for q in f['faces']]
            return sh('mesh', (0, 0, 0), col, **f)
        k.append(pat([i/8 - 1 for i in range(17)], lambda u: lid(u, -hb), lambda u: lid(u, ha), '#cfc9c2', finish='satin'))
        up_ = .0013 if glare else .0008   # irises ride up under the lid when he or she looks out from under the brow
        rings = ((.0068 if M else .0080, dark, .0003), (.0059 if M else .0070, iris, .0006), (.0027 if M else .0034, '#040404', .0009))
        if glare: rings = ((.0067 if M else .0076, dark, .0002), (.0061 if M else .0069, ('#3d6f94' if M else '#5a2f10'), .0004), (.0051 if M else .0058, ('#7fb6dc' if M else '#93571f'), .0006), (.0036 if M else .0043, ('#c4e6fa' if M else '#c98a3a'), .0008), (.0021 if M else .0025, '#020202', .0010))
        for rad, col, o in rings:
            cr = lambda u: math.sqrt(max(0, rad*rad - (u*L_)**2)); k.append(pat([math.sin(q/24*math.pi/2)*rad/L_ for q in range(-24, 25)] if glare else [q/8*rad/L_ for q in range(-8, 9)], lambda u: max(lid(u, -hb), -cr(u) + up_), lambda u: min(lid(u, ha), cr(u) + up_), col, o, finish='satin'))
        if glare:
            random.seed(7)
            for q in range(34):   # fine streaks in the iris
                a = 2*math.pi*q/34; r0, r1 = (.0023, .0056) if M else (.0027, .0063); pp = [(r*math.cos(a + .05), r*math.sin(a + .05) + up_) for r in (r0, (r0 + r1)/2, r1*random.uniform(.8, 1))]
                if all(lid(x_/L_, -hb) + .0002 < y_ < lid(x_/L_, ha) - .0002 for x_, y_ in pp): k.append(sh('tube', (0, 0, 0), random.choice(('#dff3ff', '#2f5f86') if M else ('#e0a552', '#4a240b')), path=[[c_ + (.0011 if i_ == 2 else 0) for i_, c_ in enumerate(ez(cx + x_, cy + y_))] for x_, y_ in pp], radius=[.0001, .00016, .0001], sides=4))
            k.append(pat([i/8 - 1 for i in range(17)], lambda u: max(lid(u, -hb), lid(u, ha) - .0015*max(0, 1 - u*u)**.4), lambda u: lid(u, ha), '#1a0f0d', .0012))   # shadow the lid throws on the eye
        k.append(sh('sphere', [c_ + (.0014 if i_ == 2 else 0) for i_, c_ in enumerate(ez(cx + .0019, cy + .0021))] if glare else ez(cx + .0022, cy + .003), '#ffffff', radius=.00055 if glare else .0009, glow=.7 if glare else 1))
        E_ = lambda a, o, m_: [[q[0], q[1], q[2] + o] for u in (-1.03, -.75, -.4, 0, .4, .75, 1.08) for q in [ez(cx + sx*u*L_, cy + lid(max(-1, min(1, u)), a) + m_)]]
        k += [sh('tube', (0, 0, 0), '#0c0808', path=E_(ha, .0006, .0004), radius=[.0004, .0011, .0015, .0016, .0017, .0017, .0005] if M else [.0005, .0014, .0019, .0022, .0025, .0027, .0008], sides=6), sh('tube', (0, 0, 0), skin, path=E_(-hb, .0, -.0012), radius=[.0006, .0012, .0014, .0014, .0014, .0012, .0006], finish='skin', sides=6) if not glare else
              sh('tube', (0, 0, 0), skin, path=[[q_[0], q_[1], q_[2] + o_] for u, m_, o_ in ((-1.25, -.0004, -.0020), (-1.0, -.0010, -.0006), (-.6, -.0012, 0), (0, -.0012, 0), (.6, -.0012, 0), (1.0, -.0008, -.0005), (1.25, .0002, -.0020)) for q_ in [ez(cx + sx*u*L_, cy + lid(max(-1, min(1, u)), -hb) + m_)]], radius=[.0004, .0010, .0014, .0015, .0014, .0010, .0004], finish='skin', sides=8)]
        if not glare: k.append(sh('tube', (0, 0, 0), skin, path=E_(ha, .0002, .0036), radius=[.0008, .0018, .0024, .0025, .0024, .0019, .0008], finish='skin', sides=8))
        if glare:   # brows drawn hair by hair, a heavy fold over each eye, wet lower rim, lashes
            random.seed(11 + sx); hairs = []
            for q in range(330):
                t = (q + random.random()) / 330; ax = lerp(BROW[who][0][0] - .001, BROW[who][-1][0], t); wd = (.0033 if M else .0027) * (1 - .75*max(0, t - .45)/.55); y_ = brow_y(who, ax) + random.uniform(-wd, wd)
                l_ = random.uniform(.0050, .0085) * (1 - .3*t); an = math.radians(lerp(72, 8, min(1, t*2.2)) + random.uniform(-14, 14) - 14*(y_ > brow_y(who, ax)))
                pp = [surf(sx*(ax + l_*f*math.cos(an)), y_ + l_*f*math.sin(an)*(.8 if y_ < brow_y(who, ax) else .35), o) for f, o in ((0, 0), (.5, .0012), (1, .0009))]
                hairs.append(sh('tube', (0, 0, 0), random.choice((brow, '#0c0808', '#241815')), path=pp, radius=[.00012, .00025, .00004], sides=4))
            k.append(grp(f'{who}-glare-brow-{sx}', (0, 0, 0), hairs, animate={'path': [{'t': 0, 'at': [0, 0, 0]}, {'t': 10.5, 'at': [0, 0, 0]}, {'t': 11.6, 'at': [-sx*.0008, -.0013, .0003]}]}))
            k.append(sh('tube', (0, 0, 0), skin, path=[[q_[0], q_[1], q_[2] + o_] for u, m_, o_ in ((-1.22, .0006, -.0024), (-1.0, .0014, -.0008), (-.7, .0021, 0), (-.35, .0026, 0), (0, .0029, 0), (.4, .0031, 0), (.8, .0027, 0), (1.08, .0012, -.0006), (1.3, -.0004, -.0024)) for q_ in [ez(cx + sx*u*L_, cy + lid(max(-1, min(1, u)), ha) + m_)]], radius=[.0006, .0014, .0023, .0028, .0030, .0029, .0024, .0015, .0005], finish='skin', sides=10))
            for q in range(26):
                u = -.75 + 1.72*q/25; b0 = ez(cx + sx*u*L_, cy + lid(u, ha) + .0003); l_ = (.0030 if M else .0052)*(.5 + .5*max(0, u + .6)); k.append(sh('tube', (0, 0, 0), '#070505', path=[b0, [b0[0] + sx*l_*.25*(u + .3), b0[1] + l_*.10, b0[2] + l_*.6], [b0[0] + sx*l_*.5*(u + .3), b0[1] + l_*.42, b0[2] + l_*.8]], radius=[.00026, .0002, .00005], sides=4))
        else: k.append(sh('tube', (0, 0, 0), brow, path=[surf(sx*x, y, .0008) for x, y in (((.010, .031), (.02, .0345), (.032, .040), (.044, .0425), (.056, .038)) if M else ((.011, .0375), (.02, .0415), (.032, .0475), (.045, .0495), (.057, .043)))], radius=[.003, .0042, .004, .003, .0008] if M else [.0022, .0034, .0032, .0023, .0006], sides=7))
        k.append(sh('sphere', (sx*(.083 if M and sx > 0 else .0755), .002, -.006), skin, radius=.026, scale=[.32, 1, .62], rotation=[-8, sx*18, 0], finish='skin'))
        k.append(sh('sphere', surf(sx*.0065*nose, -.0325, -.0012), '#1a0b09', radius=.0026, scale=[1.2, .6, .7]))
    if glare:   # rain on the skin
        random.seed(23)
        for q in range(26):
            x, y = random.uniform(-.058, .058), random.uniform(-.004, .07); 
            if abs(y - .0195) < .012 and abs(abs(x) - .033) < .022: continue
            r_ = random.uniform(.0004, .0009); k.append(sh('sphere', surf(x, y, .0001), '#dfe8ec' if M else '#a8683e', radius=r_, scale=[1, random.uniform(1, 1.9), .7], finish='glossy'))
    talk = {'mara': [5.2, 6.7], 'menace': [8.3, 9.3]}[who]; ks = [(0, 0)]
    def say(a, b):
        t = a; q = 0
        while t < b: ks.append((round(t, 2), 0 if q % 3 == 2 else [1, (.55, 1)[q % 2], 1])); t += .13; q += 1
        ks.append((round(b + .1, 2), 0))
    say(*talk)
    if M: say(38.7, 40.6)
    c = surf(0, -.0585, -.0018); k.append(sh('sphere', c, '#170605', radius=.0125, scale=[1, .36, .34], animate=on(*[(t, v if v == 0 else [1, .36*v[1], .34]) for t, v in ks])))
    return k
GL = (10, 48)   # the glare: from the split-screen stare until his memories break in
def faces(who, *a):
    calm = face(who, *a); st = random.getstate(); hard = face(who, *a, glare=True); random.setstate(st)
    return [grp(f'{who}-face-calm', (0, 0, 0), calm, animate=_on((0, 1), (GL[0] - .002, 1), (GL[0], 0), (GL[1], 0), (GL[1] + .002, 1))), grp(f'{who}-face-glare', (0, 0, 0), hard, animate=_on((0, 0), (GL[0] - .002, 0), (GL[0], 1), (GL[1], 1), (GL[1] + .002, 0)))]
def limb(col, r0, r1, L, **k): return sh('lathe', (0, .02, 0), col, rotation=[180, 0, 0], profile=[[0, 0], [r0*.9, .012], [r0, L*.28], [r1*1.02, L*.8], [r1, L + .02], [0, L + .035]], **k)
PARTS = {}
def build(who):
    M = who == 'menace'; S = SPEC[who]
    skin = '#c79b80' if M else '#9a5c39'; suit = '#34332f' if M else '#2e2b2d'; k = []
    fab = dict(finish='matte') if M else dict(finish='satin')
    # legs
    legs = []
    for side, sx in (('l', 1), ('r', -1)):
        foot = [sh('box', (0, -.045, .055), '#17171a', size=[.092, .085, .25], round=.03, finish='satin'), sh('box', (0, -.083, .05), '#0d0d0f', size=[.098, .024, .265], round=.01), sh('cylinder', (0, .05, -.01), '#17171a', radius=.056, height=.17, finish='satin')]
        if not M: foot.append(sh('box', (0, -.07, -.055), '#0d0d0f', size=[.06, .045, .06], round=.01))
        foot += [sh('box', (0, .02 + .03 * i, .046 - .002*i), '#44444b' if M else '#5a3a22', size=[.05, .007, .012]) for i in range(4)]
        shin = [limb(suit, .066 if M else .058, .05 if M else .043, S['sn'], **fab), sh('box', (0, .0, .055), '#4b4c52' if M else '#1b1a1e', size=[.1, .15, .045], round=.02, finish='satin'), joint(f'{who}-foot-{side}', (0, -S['sn'], 0), foot)]
        if M: shin.append(sh('box', (0, -.16, .052), '#3a3b40', size=[.075, .16, .03], round=.012, finish='satin'))
        else: shin += [circ((0, 0, .082), .022, .3), mark('box', (0, -.2, .056), .32, size=[.006, .2, .005])]
        th = [limb(suit, .096 if M else .086, .066 if M else .058, S['th'], **fab), joint(f'{who}-shin-{side}', (0, -S['th'], 0), shin)]
        if M: th.append(sh('box', (sx*.095, -.2, 0), '#202126', size=[.05, .17, .13], round=.015, **fab))
        else: th += [mark('tube', (0, 0, 0), .24, path=[[sx*.035, -.03, .083], [sx*.03, -.16, .087], [0, -.26, .081], [.004, -.4, .064]], radius=.0036), circ((sx*.02, -.2, .087), .026, .26)] + ([sh('box', (-.092, -.17, 0), '#151417', size=[.04, .15, .07], round=.012, finish='satin')] if sx < 0 else [])
        legs.append(joint(f'{who}-leg-{side}', (sx * S['hip'], -.02, 0), th))
    # torso
    T = []
    if M:
        T += [sh('lathe', (0, -.06, 0), suit, profile=[[0, 0], [.148, .01], [.146, .1], [.16, .2], [.2, .34], [.218, .44], [.19, .53], [.11, .59], [0, .61]], scale=[1, 1, .62], finish='satin'),
              sh('lathe', (0, .5, -.005), '#202126', profile=[[.1, 0], [.082, .05], [.086, .105], [.076, .105], [.07, .05]], scale=[1, 1, .95], finish='satin')]
        for i in range(5): T.append(sh('box', (0, .06 + i*.055, .108 + i*.004), '#34353b', size=[.2 + i*.012, .042, .025], round=.01, finish='satin'))
        for sx in (1, -1):
            T += [sh('box', (sx*.085, .385, .115), '#36373d', size=[.14, .13, .04], round=.02, rotation=[-6, sx*10, 0], finish='satin'), sh('tube', (0, 0, 0), '#17181b', path=[[sx*.12, .55, .02], [sx*.125, .5, .105], [sx*.06, .3, .142], [sx*.12, .1, .118]], radius=.013), sh('box', (sx*.1, .43, .143), '#8d7a5c', size=[.035, .028, .012], round=.004, finish='metal'),
                  sh('box', (sx*.1, .35, -.115), '#34353b', size=[.13, .22, .03], round=.015, finish='satin')]
        T += [sh('box', (0, .28, -.13), '#3d3e45', size=[.09, .34, .04], round=.012, finish='satin')]
    else:
        T += [sh('lathe', (0, -.06, 0), suit, profile=[[0, 0], [.15, .01], [.152, .08], [.118, .2], [.13, .31], [.155, .41], [.15, .5], [.075, .58], [0, .59]], scale=[1, 1, .68], finish='satin')]
        T += [sh('sphere', (sx*.062, .345, .068), suit, radius=.064, scale=[1, 1, .8], finish='satin') for sx in (1, -1)]
        T += [sh('lathe', (0, .5, 0), '#1c1a1e', profile=[[.085, 0], [.058, .045], [.06, .085], [.053, .085], [.05, .04]], finish='satin'), sh('box', (0, .43, .095), '#17151a', size=[.27, .045, .03], round=.012, finish='satin')]
        T += [sh('box', (sx*.1, .43, .112), '#8a5a2c', size=[.045, .05, .012], round=.006, finish='metal') for sx in (1, -1)]
        T += [circ((0, .385, .128), .03, .12), circ((0, .385, .128), .015, .12), mark('tube', (0, 0, 0), .15, path=[[0, .56, .064], [0, .47, .1], [0, .385, .13], [0, .25, .092], [0, .12, .086], [0, -.02, .104]], radius=.0036)]
        T += [circ((0, y, z), .010, .16 + i*.02) for i, (y, z) in enumerate(((.31, .115), (.25, .096), (.19, .09), (.13, .09)))] + [circ((0, .03, .104), .026, .28)]
        for sx in (1, -1): T += [mark('tube', (0, 0, 0), .2, path=[[sx*.02, .36, .13], [sx*.08, .29, .1], [sx*.1, .18, .06], [sx*.12, .06, .062]], radius=.003)]
        # the weak mark on her left ribs: flickers, gets grabbed, dies first
        fl = []
        for a, b in ((4.9, 5.0), (5.12, 5.3), (6.2, 6.3), (12.7, 12.8), (13.5, 13.62), (14.3, 14.45), (14.55, 14.62), (17.0, 17.25), (19.4, 19.7), (22.9, 23.0), (23.2, 23.5), (24.1, 24.3), (24.7, 24.8)): fl += [(a, 1), (a + .03, 0), (b, 0), (b + .03, 1)]
        T += [circ((.108, .235, .062), .034, rot=(0, 52, 0), th=.006, anim=on((0, 1), *fl, (26.9, 1), (26.95, 0))), circ((.108, .235, .062), .015, rot=(0, 52, 0), th=.005, anim=on((0, 1), *fl, (26.9, 1), (26.95, 0)))]
    # belt
    T0 = [sh('cylinder', (0, .02, 0), '#17171a', radius=.165 if M else .152, height=.055, scale=[1, 1, .74], finish='satin'), sh('box', (0, .02, .122 if M else .112), '#6b6c72' if M else '#7a5128', size=[.06, .045, .015], round=.006, finish='metal')]
    if M: T0 += [sh('box', (sx*x, .0, z), '#25262b', size=[.075, .09, .05], round=.012, finish='satin') for sx in (1, -1) for x, z in ((.1, .1), (.155, .03))]
    else: T0 += [sh('capsule', (.09 + .035*i, .0, .092 - .03*i), '#1a181c', radius=.02, height=.1, finish='satin') for i in range(3)] + [sh('cylinder', (.09 + .035*i, .03, .092 - .03*i), '#8a5a2c', radius=.0208, height=.008, finish='metal') for i in range(3)]
    T0.append(sh('sphere', (0, -.02, -.005), suit, radius=.15 if M else .148, scale=[1, .72, .76], finish='satin' if not M else 'cloth'))
    # head
    if M:
        H = faces(who, skin, '#241a18', '#a9d3ee', '#9a6457', .95, '#1d1614')
        H += [sh('sphere', (-.006, .053, -.018), '#17131a', radius=.090, scale=[.93, .97, 1.06], finish='satin'), sh('sphere', (.0115, .036, -.014), '#75695f', radius=.0885, scale=[.96, .98, 1.0], finish='matte')]
        random.seed(8)
        for i in range(120):
            a = random.uniform(-1.35, .42); b = random.uniform(-1.15, 1.0)      # across, front to back
            n_ = [math.sin(a)*math.cos(b*.9), math.cos(a)*math.cos(b*.9), math.sin(b)]; r0 = [-.004 + n_[0]*.082, .052 + n_[1]*.083, -.018 + n_[2]*.090]
            long = a < -.25; L_ = random.uniform(.07, .125) if long else random.uniform(.045, .075); fwd = max(0, n_[2])
            flow_ = norm([-.40 - .3*random.random(), -.85 if long else .05, .45*fwd - .35*max(0, -n_[2]) + random.uniform(-.2, .2)])
            lift = add(r0, mul(n_, .020 + .012*random.random())); mid_ = add(lift, mul(flow_, L_*.5)); tip = add(add(mid_, mul(flow_, L_*.45)), [0, -.028 if long else -.004, 0])
            for q in (mid_, tip):    # never through the face
                if q[2] > .03 and q[1] < .06: q[2] = max(q[2], .100 - abs(q[0])*.25)
            H.append(sh('tube', (0, 0, 0), random.choice(['#1d181f', '#2a232b', '#141116']), path=[mul(r0, 1), lift, mid_, tip], radius=[.0085, .0080, .0052, 0], finish='satin', sides=6))
        for i in range(46):   # the fringe: from the hairline down over his right eye
            u = i / 45; x0 = -.066 + .112*u + random.uniform(-.004, .004); L_ = (.105 - .062*u) * random.uniform(.8, 1.15); sw = -.020 - .022*u + random.uniform(-.008, .008)
            y0 = .098 + .016*(1 - ((x0 + .008)/.062)**2); z0 = .066 - 5*max(0, abs(x0) - .02)**2 * 3
            zf = lambda x, y: head_shape(who)[1](max(-.066, min(.06, x)), min(y, .1), 0)[2]
            p1 = [x0 + sw*.25, y0 + .012, z0 + .018]; p2 = [x0 + sw*.6, y0 - L_*.5, 0]; p3 = [x0 + sw, y0 - L_, 0]; p2[2] = zf(p2[0], p2[1]) + .014; p3[2] = zf(p3[0], p3[1]) + .009
            H.append(sh('tube', (0, 0, 0), random.choice(['#1d181f', '#2a232b', '#141116']), path=[[x0, y0, z0 - .008], p1, p2, p3], radius=[.0065, .0066, .0046, 0], finish='satin', sides=6))
        H += [sh('sphere', (.083, .045, .035), BL, radius=.0062, glow=1.6), sh('cylinder', (.082, .045, .034), '#3a3c42', rotation=[0, 0, 90], radius=.011, height=.008, finish='metal')]
        H += [sh('cylinder', (.083, y, z), '#4a4c52', rotation=[0, 0, 90], radius=.006, height=.009, finish='metal') for y, z in ((.075, -.005), (.055, -.035), (.09, -.04))]
        sf = head_shape(who)[1]
        for q in ([(.047, .003), (.05, -.018), (.049, -.04)], [(-.043, .06), (-.041, .045), (-.0405, .032)], [(-.043, .008), (-.045, -.006), (-.047, -.02)], [(.022, -.03), (.036, -.026), (.048, -.032)]): H.append(sh('tube', (0, 0, 0), '#9a5a4c', path=[sf(x, y, .0006) for x, y in q], radius=[.0004, .0013, .0004], sides=5))
    else:
        H = faces(who, skin, '#1c0f08', '#a5642a', '#96503f', 1.18, '#150e0d')
        H += [sh('sphere', (0, .050, -.020), '#120d0f', radius=.0885, scale=[.955, .985, 1.05], finish='matte')]
        for i in range(13):    # tight cornrows running back from the hairline
            u = (i - 6) / 6; a = u * 1.28; c, q = math.cos(a), math.sin(a)
            H.append(sh('tube', (0, 0, 0), ('#231a1e', '#1b1418')[i % 2], path=[[q*.070, .050 + c*.030 + .006, .071 - .022*abs(u)], [q*.079, .050 + c*.058, .048 - .02*abs(u)], [q*.0845, .050 + c*.083, .0], [q*.083, .050 + c*.078, -.05], [q*.066, .050 + c*.048, -.095], [q*.045, .035 + c*.01, -.112]], radius=[.0015, .0058, .0074, .0076, .0074, .006], finish='satin', sides=8))
        random.seed(3)
        def braid(x, y, z, dx, dz, L_):
            p = [[x + dx*q + .005*math.sin(q*9 + x*60), y - L_*q, z + dz*q + .004*math.cos(q*7 + x*80)] for q in [k/9 for k in range(10)]]
            o = [sh('tube', (0, 0, 0), random.choice(['#231a1e', '#1b1418']), path=p, radius=[(.0068 if k % 2 else .0056) * (1 - .35*k/9) for k in range(10)], finish='satin', sides=7)]
            return o + ([sh('cylinder', tuple(p[7]), '#c07f3a', radius=.0062, height=.011, finish='metal')] if random.random() < .5 else [])
        for i in range(13): H += braid(-.074 + .01233*i, .035, -.098 + .02*abs(i - 6)/6, (-.074 + .01233*i)*.4, -.03, random.uniform(.30, .40))
        for sx in (1, -1):
            for j in range(4): H += braid(sx*(.079 + .002*j), .050 - .006*j, .012 - .024*j, sx*.026, .035 - .02*j, .30 + .02*j)
            pts = [[0, .013*math.cos(a), .013*math.sin(a)] for a in [q*math.pi/6 for q in range(13)]]
            H.append(sh('tube', (sx*.089, -.036, .002), '#c08a48', path=pts, radius=.0018, finish='metal'))
        H.append(sh('tube', (0, 0, 0), '#7d1210', path=[head_shape(who)[1](x, y, .0008) for x, y in ((.0085, -.034), (.0095, -.041), (.0095, -.049), (.0105, -.056))], radius=[.0014, .0019, .0017, .0012], finish='glossy', animate=on((0, 0), (27.7, 0), (28.6, 1))))
    # arms
    arms = []
    for side, sx in (('l', 1), ('r', -1)):
        if M and side == 'r':
            up = [sh('sphere', (.004, -.012, 0), '#26262a', radius=.083, scale=[1, 1.05, 1], finish='satin'), sh('sphere', (-.012, .0, .002), '#b9a88e', radius=.082, scale=[.96, .92, 1], finish='satin'), sh('box', (-.062, -.095, .015), '#b9a88e', size=[.03, .10, .07], round=.013, finish='satin'), sh('cylinder', (-.082, -.02, .02), '#3a3b41', rotation=[0, 0, 90], radius=.022, height=.02, finish='metal'), sh('sphere', (-.093, -.02, .02), BL, radius=.009, glow=1.3),
                  limb('#3a3836', .066, .047, S['a'], finish='satin'), sh('box', (-.045, -.14, .02), '#8a6a44', size=[.02, .13, .05], round=.008, finish='metal'), sh('box', (-.02, -.15, .05), BL, size=[.016, .075, .006], glow=1.2), sh('capsule', (.035, -.14, -.01), '#7d6546', radius=.012, height=.2, finish='satin')]
            fo = [sh('cylinder', (0, 0, 0), '#8a6a44', rotation=[0, 0, 90], radius=.045, height=.1, finish='metal'), limb('#3a3836', .060, .042, S['b'], finish='satin'), sh('box', (0, -.13, -.045), '#6d6f78', size=[.05, .17, .02], round=.008, finish='metal'), sh('box', (-.047, -.13, .0), BL, size=[.006, .1, .016], glow=1.2), sh('cylinder', (0, -.245, 0), '#8a6a44', radius=.046, height=.022, finish='metal')]
            fo.append(grp('menace-wrist-r', (0, -S['b'], 0), hands(who, side, '#4d4a46', 4, [(15.35, 17.1), (24.6, 34.5), (36.5, 36.9)], 'metal')))
        elif M:
            up = [sh('lathe', (0, .07, 0), skin, rotation=[180, 0, 0], profile=[[0, 0], [.045, .006], [.076, .04], [.084, .08], [.076, .13], [.069, .17], [.073, .21], [.064, .27], [.052, .33], [.05, S['a'] + .07], [0, S['a'] + .09]], finish='skin')]
            fo = [sh('sphere', (0, 0, 0), skin, radius=.045, finish='skin'), limb(skin, .061, .038, S['b'], finish='skin'), sh('cylinder', (0, -.235, 0), '#17171a', radius=.042, height=.07, finish='satin'), grp('menace-wrist-l', (0, -S['b'], 0), hands(who, side, '#17171a', 4, [], 'satin'))]
        else:
            up = [sh('sphere', (sx*.006, -.005, 0), '#1d1b1f', radius=.07, scale=[1, .95, 1.05], finish='satin'), limb(suit, .05, .038, S['a'], finish='satin'), circ((sx*.068, -.01, .012), .034, .05, rot=(0, 90, 0)), circ((sx*.069, -.01, .012), .018, .05, rot=(0, 90, 0)), mark('tube', (0, 0, 0), .08, path=[[sx*.06, -.05, .015], [sx*.052, -.14, .012], [sx*.04, -.26, .008]], radius=.0032)]
            fo = [sh('sphere', (0, 0, 0), suit, radius=.039, finish='satin'), limb(suit, .042, .03, S['b'], finish='satin'), mark('tube', (0, 0, 0), .03, path=[[sx*.042, -.03, .008], [sx*.042, -.12, .008], [sx*.032, -.22, .005]], radius=.003), circ((sx*.043, -.09, .008), .017, .04, rot=(0, 90, 0)), sh('cylinder', (0, -.225, 0), '#151417', radius=.036, height=.05, finish='satin')]
            fo.append(grp(f'mara-wrist-{side}', (0, -S['b'], 0), hands(who, side, '#1a181c' if side == 'l' else '#1a181c', 4 if side == 'l' else 2, [], 'satin') + ([grp('drive-held', (.0, -.1, .03), [sh('box', (0, 0, 0), '#c9ccd2', size=[.022, .05, .085], round=.005, finish='metal'), sh('box', (.012, 0, 0), '#e8e2d0', size=[.002, .03, .055])], animate=on((0, 0), (3.24, 0), (3.27, 1), (6.9, 1), (6.95, 0), (41.05, 0), (41.1, 1), (41.78, 1), (41.82, 0)))] if side == 'l' else [])))
        up.append(joint(f'{who}-fore-{side}', (0, -S['a'], 0), fo)); arms.append(joint(f'{who}-arm-{side}', (sx * S['sh'], .49, 0), up))
    T += arms + [sh('lathe', (0, .47, -.012), skin, profile=[[.1, 0], [.068, .06], [.06, .13], [.062, .2], [.05, .235], [0, .24]] if M else [[.08, 0], [.054, .06], [.047, .13], [.05, .2], [.04, .235], [0, .24]], finish='skin'), joint(f'{who}-head', (0, .7, .01), H)]
    if not M:   # hooded cape, black outside, burnt orange inside
        def sheet(off_, col, **kk):
            P_, F_ = [], []; n, r = 14, 9
            for j in range(r):
                q = j / (r - 1)
                for i in range(n):
                    u = i / (n - 1) * 2 - 1; w = .2 + .19*q; fold = .022*q*math.sin(i*2.3 + .6)
                    P_.append([round(w*math.sin(u*1.35)*1.05, 3), round(.06 - 1.02*q, 3), round(-(.075 + .15*q)*math.cos(u*1.35) - .035 + fold + off_, 3)])
            for j in range(r - 1):
                for i in range(n - 1): a = j*n + i; f = [a, a + 1, a + n + 1, a + n]; F_.append(f if off_ == 0 else f[::-1])
            return sh('mesh', (0, 0, 0), col, points=P_, faces=F_, facets=False, **kk)
        cape = [sheet(0, '#1d1a1a', finish='matte'), sheet(.012, '#b04a16', finish='cloth'), sh('tube', (0, 0, 0), OR, path=[[0, .0, -.125], [0, -.3, -.185], [0, -.75, -.245]], radius=.004, glow=1.1, animate=off(.34)),
                sh('mesh', (0, -.36, -.215), OR, points=[[0, .07, 0], [.045, 0, 0], [0, -.07, 0], [-.045, 0, 0]], faces=[[0, 1, 2, 3], [3, 2, 1, 0]], glow=1.6, animate=on((0, 1), (27.36, 1), (27.42, 0), (43.5, 0), (43.56, 1), (43.66, 0), (43.8, 0), (43.86, 1)))]
        T += [joint('mara-cape', (0, .5, 0), cape), sh('tube', (0, 0, 0), '#1d1a1a', path=[[.15, .47, .07], [.165, .53, 0], [.11, .56, -.085], [0, .55, -.13], [-.11, .56, -.085], [-.165, .53, 0], [-.15, .47, .07]], radius=[.02, .036, .05, .06, .05, .036, .02], finish='matte'),
              sh('tube', (0, 0, 0), '#b04a16', path=[[.12, .49, .085], [.135, .555, .01], [.09, .585, -.06], [0, .585, -.09], [-.09, .585, -.06], [-.135, .555, .01], [-.12, .49, .085]], radius=[.008, .02, .028, .034, .028, .02, .008], finish='cloth')]
    pel = joint(f'{who}-pelvis', (0, .9, 0), T0 + legs + [joint(f'{who}-torso', (0, 0, 0), T)])
    a = path(who); PARTS[who] = pel; return grp(who, a['path'][0].get('at', [0, 0, 0]), [pel], scale=S['s'], animate=a)
OBJ = [build('menace'), build('mara')]
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'delayed_stage.py'), encoding='utf-8').read())
