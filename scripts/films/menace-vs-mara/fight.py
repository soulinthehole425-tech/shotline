# Menace vs Mara: the whole film. Run with Blender's Python (it has numpy):
#   python fight.py <work folder made by rig.py> <project folder>
# Works out every move, simulates her cape and braids, and writes the project's models and scene.yaml.
import sys, os, json, random
from motion import *
import glb
W_, OUT = sys.argv[1], sys.argv[2]; N = 90 * FPS; random.seed(4)
load = lambda n: (np.load(f'{W_}/{n}.npz'), json.load(open(f'{W_}/{n}.json')))
(mz, mi), (rz, ri) = load('menace'), load('mara')
M, R = Fighter(mi, 1.06), Fighter(ri, .96)
LOW = -7.5                                                # the flooded tunnel under the street
BREAK, LAND = 26.3, 29.4
# The film is one 45-second spine with three extra rounds let into it. Spine times are written as they were and shifted here.
CUTS = [(12.955, 12), (25.461, 14), (31.015, 19)]
spine = lambda t: t + sum(d for c, d in CUTS if t > c)
ACT1, ACT2, ACT3 = (lambda t: 12.95 + t), (lambda t: 37.46 + t), (lambda t: 57.01 + t)
TM[0] = spine; TB, TL = spine(BREAK), spine(LAND)
ground = lambda t: 0 if t < TB + .15 else LOW
AM, AR = M.ank, R.ank
G1, G2 = ('c', -.12, .27, .30), ('c', .13, .24, .42)      # guard: right hand, left hand
HM, HR = .90, .84                                         # hips height in a fighting stance

def feet(F, x, z, yaw, w=.3, lead='L', y=0, wide=.13):
    f, s = np.array([sin(radians(yaw)), cos(radians(yaw))]), np.array([cos(radians(yaw)), -sin(radians(yaw))]); a = F.ank + y; k = 1 if lead == 'L' else -1
    l, r = np.array([x, z]) + f * w * k + s * wide, np.array([x, z]) - f * w * k - s * wide
    return dict(lf=('w', l[0], a, l[1]), rf=('w', r[0], a, r[1]))
def S(F, t, x, z, yaw, h=None, e='', w=.3, lead='L', y=0, **k):   # a stance with both feet on the ground
    F.K(t, e, p=(x, y + (h or (HM if F is M else HR)), z), yaw=yaw, **feet(F, x, z, yaw, w, lead, y), **k)
def move(F, t0, t1, a, b, yaw, stride=.78, y=0, run=False, start=1):
    """Walk or run from a to b (x, z): feet land in turn and stay where they land."""
    a, b = np.array(a, float), np.array(b, float); D = np.linalg.norm(b - a); n = max(2, round(D / (stride * (1.7 if run else 1)))); d = (b - a) / D; sd = np.array([d[1], -d[0]]); T = (t1 - t0) / n; top = (.93 if F is M else .885) if not run else (.88 if F is M else .83)
    k = start
    for i in range(n + 1):
        t = t0 + i * T; c = a + (b - a) * i / n; F.K(t, 'lin', p=(c[0], y + top - (.035 if not run else .06), c[1])); F.K(t, pitch=4 if not run else 20, yaw=yaw, tw=(-9 if k > 0 else 9) * (1.8 if run else 1))
        if i < n: F.K(t + T / 2, py=y + top + (.0 if not run else .07))
        f = 'lf' if k > 0 else 'rf'; s = .1 if k > 0 else -.1
        if i < n:
            q = a + (b - a) * min(1, (i + 1) / n) + d * (.0 if i == n - 1 else .16) + sd * s; g = 'rf' if k > 0 else 'lf'; prev = a + (b - a) * i / n + d * (.16 if i else 0) - sd * s
            F.K(t, **{g: ('w', prev[0], y + F.ank, prev[1])}); F.K(t + T, **{f: ('w', q[0], y + F.ank, q[1])}); F.K(t + T * .1, **{f: ('w', *( (a + (b - a) * max(0, i - 1) / n + d * (.16 if i > 1 else 0) + sd * s)[[0]]), y + F.ank + .02, (a + (b - a) * max(0, i - 1) / n + d * (.16 if i > 1 else 0) + sd * s)[1])})
            if run: m = c + d * .1 + sd * s; F.K(t + T * .5, **{f: ('w', m[0], y + F.ank + .42, m[1])}); F.K(t + T, **{f: ('w', q[0], y + F.ank, q[1])})
        A, B = (.18, .30) if not run else (.27, .05); o = 1 if k > 0 else -1
        if not run: F.K(t, rh=('c', -.24, -.33 + .03 * o, .04 + .2 * o), lh=('c', .24, -.33 - .03 * o, .04 - .2 * o))
        else: F.K(t, rh=('c', -.2, .02 + .1 * o, .16 + .2 * o), lh=('c', .2, .02 - .1 * o, .16 - .2 * o))
        k = -k

for F in (M, R): F.K(0, look=1, fr=.5, fl=.5, roll=0, bend=0, side=0, nod=0, turn=0)
# ---------------------------------------------------------------- 0-7.6  The meeting
move(M, 0, 4.0, (-7.6, 0), (-3.4, 0), 90); move(R, 0, 4.0, (7.4, 0), (3.3, 0), -90, start=-1)
S(M, 4.35, -3.3, 0, 90, .97, w=.12, pitch=0, tw=0, rh=('c', -.27, -.42, .06), lh=('c', .27, -.42, .06), fr=.3, fl=.8, nod=0)
S(R, 4.35, 3.2, 0, -90, .92, w=.1, pitch=0, tw=0, rh=('c', -.25, -.4, .06), lh=('c', .25, -.4, .06), fr=.2, fl=.4)
M.K(4.2, side=0, turn=0); M.K(4.45, side=6); M.K(4.7, side=-5); M.K(4.95, side=0, rh=('c', -.3, -.2, .22), fr=.1); M.K(5.3, fr=1, rh=('c', -.3, -.1, .28))
R.K(4.9, rh=('c', -.25, -.35, .1), fr=.1, nod=8); R.K(5.35, rh=('c', -.1, .16, .34), fr=0, nod=4); R.K(5.65, rh=('c', -.1, .16, .34), fr=.12); R.K(5.95, rh=('c', -.12, .12, .34), fr=1)
for F, x, y in ((M, -3.3, 90), (R, 3.2, -90)):
    S(F, 6.2, x, 0, y, w=.3, rh=G1, lh=G2, pitch=6, fr=1, fl=1, nod=0); S(F, 7.55, x, 0, y, (HM if F is M else HR) - .1, w=.32, pitch=14, rh=G1, lh=G2)
# ---------------------------------------------------------------- 7.6-9.0  The charge and first clash
move(M, 7.65, 8.35, (-3.3, 0), (-1.05, 0), 90, run=True); move(R, 7.65, 8.35, (3.2, 0), (1.0, 0), -90, run=True)
M.K(8.3, rh=('c', -.34, .1, -.3), tw=-42, lh=('c', .1, .2, .5)); S(M, 8.6, -.5, 0, 90, .82, 'hit', w=.42, lead='R', pitch=20, tw=42, rh=('w', -.04, 1.34, .04), lh=('c', .2, .12, .2))
R.K(8.3, rh=('c', -.22, .2, .1), tw=20); S(R, 8.6, .52, 0, -90, .8, 'hit', w=.42, pitch=16, tw=-25, lh=('w', .1, 1.40, .10), rh=('w', .16, 1.22, -.06))
S(M, 8.98, -.58, 0, 90, .82, w=.42, lead='R', pitch=22, tw=40, rh=('w', -.07, 1.34, .04)); S(R, 8.98, .62, 0, -90, .8, w=.42, pitch=14, tw=-25, lh=('w', .07, 1.40, .10), rh=('w', .13, 1.22, -.06))
# ---------------------------------------------------------------- 9.0-12.9  Trading blows (one take)
S(M, 9.2, -.62, 0, 90, w=.28, rh=G1, lh=G2, pitch=6, tw=0); S(R, 9.2, .62, 0, -90, w=.28, rh=G1, lh=G2, pitch=6, tw=10)
#   her jab: he slips it
R.K(9.42, 'hit', lh=('o', 'face', .16, -.12, 0), tw=-28, pitch=12); R.K(9.6, lh=G2); M.K(9.32, side=0, tw=0); M.K(9.43, side=24, tw=-24, bend=8); M.K(9.62, side=4, tw=0)
#   her cross: caught on the metal forearm
R.K(9.62, rh=('c', -.24, .2, .1), tw=-35); R.K(9.82, 'hit', rh=('o', 'face', .3, .05, .02), tw=48, pitch=16); M.K(9.7, rh=G1); M.K(9.81, rh=('c', .02, .34, .34), tw=-14, side=0, pitch=2); R.K(10.0, rh=G1, tw=5, pitch=6)
#   his body hook lands
M.K(10.0, lh=('c', .42, -.05, .05), tw=40, side=-8, py=.84); M.K(10.2, 'hit', lh=('o', 'gut', .16, .12, 0), tw=-46, pitch=14, side=8, py=.8)
R.K(10.19, bend=4, pitch=6, py=.83, px=.62); R.K(10.3, bend=44, pitch=18, py=.8, px=.78, nod=-5); M.K(10.42, lh=G2, tw=-20, side=0)
#   his uppercut: she leans away from it
M.K(10.48, rh=('c', -.2, -.32, .2), tw=-38, py=.76, pitch=16); M.K(10.68, 'hit', rh=('c', .02, .55, .42), tw=36, pitch=-8, py=.97); R.K(10.5, bend=30, pitch=10); R.K(10.67, bend=-32, pitch=-24, px=.8, py=.8, rh=('c', -.3, .1, .2), lh=('c', .3, .1, .2)); M.K(10.95, rh=G1, tw=0, pitch=5, py=HM)
#   her low kick buckles his leg
S(R, 10.95, .66, 0, -90, bend=0, pitch=4, tw=-20, rh=G1, lh=G2); R.K(11.02, rf=('b', -.16, -.42, .12), tw=-30); R.K(11.18, 'hit', rf=('o', 'KneeL', .1, 0, .02), tw=30, pitch=-10, roll=-6, yaw=-68)
M.K(11.17, roll=0, py=HM, px=-.62); M.K(11.3, roll=9, py=.76, pitch=20, side=6); M.K(11.6, roll=0, py=.84)
#   elbow to the jaw
S(R, 11.42, .42, 0, -90, w=.26, tw=30, pitch=8, roll=0, lh=('c', .32, .3, .12)); R.K(11.6, 'hit', lh=('c', -.12, .33, .2), tw=-52, pitch=12, px=.3); R.K(11.8, lh=G2, tw=0)
M.K(11.59, turn=0, bend=0, look=1); M.K(11.7, turn=48, side=16, bend=-14, look=0, pitch=-6, px=-.68); M.K(11.98, turn=8, side=2, bend=6, look=1, pitch=6)
#   spinning back kick sends him sliding
R.K(11.85, yaw=-90, px=.42, py=HR); R.K(12.02, yaw=-235, py=.86, pitch=6, rf=('b', -.12, -.45, .1), lf=('w', .42, AR, .02), rh=G1, lh=('c', .3, .1, .2)); R.K(12.22, 'hit', yaw=-300, py=.93, pitch=-6, roll=-34, rf=('o', 'chest', .1, 0, .02), px=.3, look=1)
R.K(12.34, yaw=-306, roll=-34, py=.92, rf=('o', 'chest', .12, 0, .02)); R.K(12.5, rf=('b', -.14, -.4, .3)); S(R, 12.75, .55, 0, -450, w=.3, roll=0, pitch=8, rh=G1, lh=G2, tw=0)
M.K(12.21, px=-.72, bend=0, pitch=5, py=HM); M.K(12.3, bend=34, pitch=8, px=-.95, py=.84, rh=('c', -.3, 0, .5), lh=('c', .3, 0, .5), nod=-10)
S(M, 12.34, -1.0, 0, 90, .84, w=.36); S(M, 12.95, -3.1, 0, 90, .74, 'out', w=.46, bend=26, pitch=16, tw=0, rh=('c', -.4, -.05, .3), lh=('c', .3, -.42, .42))
# ---------------------------------------------------------------- 12.9-16.6  He takes hold of a car
S(M, 13.35, -3.1, 0, 90, .86, w=.34, bend=4, pitch=4, rh=('c', -.3, -.2, .15), lh=('c', .16, .34, .2), nod=0); M.K(13.6, lh=('c', .3, -.2, .1), side=0)     # wipes his mouth
M.K(13.95, rh=('c', -.45, .1, .2), fr=0, tw=-30, turn=-30, look=.3); M.K(14.5, rh=('c', -.5, .55, .1), tw=-42, bend=-10, py=.92); M.K(14.85, rh=('c', -.45, .66, -.15), tw=-55, bend=-14)
M.K(15.12, 'hit', rh=('c', .1, .3, .6), tw=36, bend=18, pitch=12, look=1, turn=0, py=.82); M.K(15.7, rh=('c', .05, .28, .56), tw=30); S(M, 16.2, -3.1, 0, 90, w=.32, rh=G1, lh=G2, tw=0, bend=0, pitch=6, fr=1)
S(R, 13.3, .75, 0, -450, w=.28, pitch=5, rh=('c', -.2, .1, .3), lh=('c', .2, .08, .34)); S(R, 14.6, .8, 0, -450, .76, w=.36, pitch=16, rh=G1, lh=G2)
move(R, 14.75, 15.2, (.8, 0), (-.5, 0), -450, run=True, start=-1)
#   slides under it on the wet ground
R.K(15.38, py=.3, px=-.85, pitch=-52, tw=0, bend=22, lf=('b', .1, -.82, .3), rf=('b', -.1, -.55, .42), rh=('c', -.35, -.1, -.3), lh=('c', .28, .2, .3), nod=14)
R.K(15.75, 'out', py=.27, px=-1.75, pitch=-56, bend=24, lf=('b', .1, -.82, .3), rf=('b', -.1, -.5, .45), rh=('c', -.4, -.12, -.32)); S(R, 16.15, -2.0, .0, -450, .62, w=.34, pitch=28, bend=10, rh=G1, lh=G2, nod=0)
# ---------------------------------------------------------------- 16.6-18.4  Three spinning kicks in the air
R.K(16.45, py=.55, pitch=30, px=-2.0); R.K(16.62, py=1.0, pitch=6, px=-2.05, lf=('b', .1, -.6, .1), rf=('b', -.1, -.62, -.05)); R.K(16.8, py=1.42, px=-2.2, yaw=-500, pitch=0)
sp = -500
for i, tk in enumerate((17.05, 17.4, 17.78)):
    R.K(tk - .16, rf=('b', -.22, -.38, .2), lf=('b', .1, -.5, -.1)); R.K(tk, 'hit', rf=('o', 'temple', .1, 0, .0)); R.K(tk + .05, rf=('o', 'temple', .08, 0, .0))
    R.K(tk, 'lin', yaw=-450 - 360 * i - 15 - (360 if i else 0) * 0, py=1.36 - .03 * i, px=-2.28 - .05 * i, roll=-28)
    if i < 2: R.K(tk + .17, 'lin', yaw=-450 - 360 * i - 195, py=1.42 - .03 * i, roll=-16)
R.K(16.9, rh=('c', -.3, .05, .2), lh=('c', .3, .1, .15)); R.K(16.75, look=.7)
R.K(18.0, yaw=-1190, py=1.1, px=-2.3, roll=-8, rf=('b', -.14, -.6, .1), lf=('b', .14, -.72, .05)); S(R, 18.2, -2.25, 0, -1170, .62, w=.36, roll=0, pitch=22, look=1); S(R, 18.6, -2.3, 0, -1170, w=.3, pitch=6, rh=G1, lh=G2)
M.K(16.9, rh=G1, tw=0); M.K(17.03, rh=('c', -.02, .44, .3), lh=('c', .1, .36, .3), tw=8, py=.86); M.K(17.12, side=8, px=-3.16); M.K(17.38, rh=('c', -.06, .42, .26), px=-3.2, side=2); M.K(17.47, side=14, px=-3.3, rh=('c', -.2, .1, .4)); M.K(17.6, side=2)
M.K(17.77, turn=0, look=1, bend=0, roll=0, pitch=2, yaw=90); M.K(17.9, turn=60, look=0, side=20, bend=-10, px=-3.4, yaw=112, rh=('c', -.5, .1, .2), lh=('c', .5, 0, .2))
S(M, 18.35, -3.45, 0, 90, .5, w=.4, turn=0, side=0, bend=26, pitch=24, lh=('w', -3.2, .13, .35), rh=('c', -.3, -.2, .2), look=1, e='')
# ---------------------------------------------------------------- 18.4-21.4  The sweep, the falling fist, the roll
M.K(18.62, py=.45, yaw=90, pitch=14, lh=('w', -3.35, .13, .45)); M.K(18.7, rf=('b', -.4, -.3, .05), lf=('w', -3.3, AM, .1)); M.K(18.78, yaw=40, tw=-20); M.K(18.98, 'hit', yaw=-120, tw=10, rf=('b', -.84, -.32, .12)); M.K(19.2, 'out', yaw=-270, rf=('b', -.7, -.34, .1), pitch=10)
S(M, 19.42, -3.35, 0, -270, .55, w=.34, pitch=26, bend=10, rh=G1, lh=G2, tw=0)
R.K(18.93, py=HR, pitch=6, px=-2.3, roll=0, bend=0); R.K(19.12, py=.8, pitch=-48, px=-2.2, lf=('b', .12, -.6, .5), rf=('b', -.12, -.55, .6), rh=('c', -.5, .3, .1), lh=('c', .5, .3, .1), nod=-10)
R.K(19.34, 'hit', py=.17, pitch=-86, px=-1.75, bend=10, lf=('b', .14, -.62, .5), rf=('b', -.14, -.7, .35), rh=('c', -.5, -.1, .05), lh=('c', .5, -.1, .05)); R.K(19.7, py=.17, pitch=-84, px=-1.35, lf=('b', .14, -.6, .42), rf=('b', -.14, -.72, .3)); R.K(20.25, px=-1.2, bend=22, nod=10, pitch=-82, rh=('c', -.3, .1, .4), lh=('c', .3, .1, .4))
MY, RY = -270, -1170
M.K(19.62, py=1.15, px=-3.0, pitch=4, bend=0, rh=('c', -.4, .4, -.1), lh=('c', .3, .3, .4), lf=('b', .12, -.6, -.1), rf=('b', -.12, -.45, .15)); M.K(20.1, py=2.35, px=-2.0, pitch=-10, bend=-16, tw=-34, rh=('c', -.34, .62, -.26), lh=('c', .28, .35, .5), lf=('b', .14, -.42, -.32), rf=('b', -.14, -.36, .22), look=1)
M.K(20.35, py=2.2, px=-1.72, rh=('c', -.34, .64, -.28), bend=-18, tw=-36); M.K(20.62, 'hit', py=.52, px=-1.52, pitch=44, bend=30, tw=34, rh=('w', -.86, .13, .02), lh=('c', .5, .1, -.1), lf=('w', -1.35, AM, .3), rf=('w', -1.95, AM, -.25))
M.K(21.0, py=.5, px=-1.52, pitch=44, bend=30, tw=34, rh=('w', -.86, .13, .02), look=1)
# she rolls clear, toward the camera, and springs up
R.K(20.3, roll=0, pz=0, yaw=RY); R.K(20.62, 'lin', roll=0, pz=.75, px=-1.0, py=.24, yaw=RY)
R.K(20.38, pitch=-82, px=-1.18)
R.K(20.5, lf=('b', .1, -.5, .35), rf=('b', -.1, -.5, .35), rh=('c', -.12, .1, .25), lh=('c', .12, .1, .25), bend=36)
R.K(20.95, 'out', pz=1.35, px=-.55, py=.3, pitch=-40, bend=30, nod=0); S(R, 21.2, .35, 1.05, RY + 12, .5, w=.36, pitch=30, bend=8, rh=G1, lh=G2); S(R, 21.5, .75, .75, RY + 25, w=.3, pitch=6, bend=0)
# ---------------------------------------------------------------- 21.4-24.8  Into the wall, over his head, and down
S(M, 21.25, -1.35, .02, -265, .7, w=.36, pitch=22, bend=14, tw=0, rh=G1, lh=G2); M.K(21.45, yaw=-265); 
S(M, 21.75, .05, .3, -245, .82, w=.4, pitch=18, bend=4, rh=('o', 'throat', .1, -.06, -.04), lh=('o', 'rib', .14, .1, 0), fr=.5, fl=.4, e='hit')
R.K(21.74, pz=.7, px=.75, yaw=RY + 25); R.K(21.9, yaw=RY + 60, bend=12, rh=('o', 'HandR', 0, .02, .05), lh=('c', .3, .1, .3), pitch=-6)
S(M, 21.98, .55, -1.2, -182, .85, w=.4, pitch=16); M.K(21.98, rh=('o', 'throat', .1, -.06, -.04), lh=('o', 'rib', .14, .1, 0)); R.K(21.98, px=.8, pz=-2.0, py=.95, yaw=RY + 88, lf=('b', .12, -.75, .25), rf=('b', -.12, -.7, .35))
S(M, 22.25, .8, -4.36, -180, .86, 'hit', w=.42, pitch=16, tw=10, rh=('o', 'throat', .1, -.06, -.04), lh=('o', 'rib', .14, .1, 0)); R.K(22.25, 'hit', px=.8, pz=-5.24, py=1.02, yaw=RY + 90, pitch=0, bend=0, lf=('b', .14, -.8, .14), rf=('b', -.14, -.78, .2), nod=-12)
R.K(22.36, bend=16, nod=16, pz=-5.24); R.K(22.55, bend=6, nod=0, look=1, pz=-5.26, py=1.02); M.K(22.6, pz=-4.36, pitch=16, tw=10, py=.86, px=.8, yaw=-180, rh=('o', 'throat', .1, -.06, -.04), lh=('o', 'rib', .14, .1, 0))
#   she plants both boots on the wall and goes over him, slow at the top
R.K(22.6, lf=('b', .14, -.6, .1), rf=('b', -.14, -.6, .1), rh=('o', 'ArmL', .02, .05, .1), lh=('o', 'ArmR', .02, -.05, .1)); R.K(22.75, lf=('w', .95, .78, -5.5), rf=('w', .65, .7, -5.5), py=1.1, pz=-5.12, pitch=12, bend=20, yaw=RY + 90)
R.K(22.92, py=1.6, pz=-4.95, pitch=62, lf=('w', .95, .82, -5.5), rf=('w', .65, .74, -5.5)); R.K(23.12, py=2.15, pz=-4.6, pitch=140, lf=('b', .2, -.66, .3), rf=('b', -.2, -.5, .5), bend=4)
R.K(23.12, rh=('o', 'ArmL', .0, .05, .14), lh=('o', 'ArmR', .0, -.05, .14)); R.K(23.35, py=2.36, pz=-4.3, pitch=188, bend=-10, rh=('c', -.55, .25, .1), lh=('c', .55, .25, .1), lf=('b', .32, -.72, .1), rf=('b', -.32, -.7, .1)); R.K(23.62, py=2.16, pz=-3.95, pitch=258, yaw=RY + 90, lf=('b', .14, -.45, .4), rf=('b', -.14, -.45, .4))
R.K(23.5, yaw=RY + 90); R.K(23.9, py=.72, pz=-3.72, pitch=372, yaw=RY + 270, bend=12, look=1); R.K(23.9, **feet(R, .8, -3.68, RY + 270, .16, wide=.2), e='hit')
M.K(22.8, bend=0, tw=0, look=1, pitch=10); M.K(23.0, bend=-10, pitch=-4, rh=('c', -.3, .45, .35), lh=('c', .3, .45, .35)); M.K(23.4, bend=-26, pitch=-6, rh=('c', -.4, .5, .2), lh=('c', .4, .5, .2), look=.6); M.K(23.85, bend=0, pitch=4, rh=('c', -.4, .1, .3), lh=('c', .4, .1, .3), look=0, pz=-4.3)
#   grabs his waist and throws him over backwards
R.K(24.6, **feet(R, .8, -3.68, RY + 270, .16, wide=.2)); R.K(24.84, px=.8, pz=-3.3, py=.3, **feet(R, .8, -3.68, RY + 270, .16, wide=.2)); M.K(24.84, px=.8)
R.K(24.02, rh=('o', 'Spine', -.1, .1, -.04), lh=('o', 'Spine', -.1, -.1, -.04), pitch=376, py=.7, pz=-3.8, bend=16, e='hit'); R.K(24.2, py=.8, pitch=360, pz=-3.8, bend=-6); R.K(24.4, py=.72, pitch=300, pz=-3.62, bend=-22); R.K(24.58, 'hit', py=.42, pitch=252, pz=-3.35, bend=-24)
for t, h in ((24.05, .92), (24.2, 1.15), (24.4, 1.62), (24.58, .92)): R.K(t, rh=('o', 'Spine', -.1, .1, -.04), lh=('o', 'Spine', -.1, -.1, -.04))
M.K(24.05, py=.86, pitch=4, pz=-4.18, yaw=-180, bend=0); M.K(24.2, py=1.16, pitch=-6, pz=-4.12, lf=('b', .14, -.75, .3), rf=('b', -.14, -.7, .4)); M.K(24.4, py=1.62, pitch=-72, pz=-3.55, rh=('c', -.55, .3, .1), lh=('c', .55, .3, .1), lf=('b', .2, -.72, .4), rf=('b', -.2, -.6, .5)); M.K(24.58, 'hit', py=.52, pitch=-150, pz=-2.75, bend=30, lf=('b', .2, -.6, .5), rf=('b', -.2, -.5, .6))
M.K(24.85, py=.18, pitch=-268 + 180 - 4, pz=-2.15, bend=8, lf=('b', .2, -.8, .1), rf=('b', -.2, -.7, .3)) if False else M.K(24.85, py=.2, pitch=-88, pz=-3.0, bend=6, lf=('b', .2, -.78, .2), rf=('b', -.2, -.68, .35))
# ---------------------------------------------------------------- 24.85-26.3  Up again, one more charge, and the street gives way
S(M, 25.0, -2.35, -.2, 90, .5, w=.36, pitch=30, bend=18, tw=0, look=1, rh=G1, lh=('w', -2.0, .13, .15), fr=1, fl=1, e='lin'); S(R, 25.0, 2.35, .1, RY, .5, w=.36, pitch=26, bend=8, rh=G1, lh=G2, tw=0, look=1, e='lin')
for F in (M, R): F.keys['yaw'] = [k for k in F.keys['yaw'] if not (spine(24.86) <= k[0] <= spine(25.0))]
M.K(24.86, 'lin', yaw=90, pitch=30, px=-2.4, pz=-.2, py=.48, **feet(M, -2.35, -.2, 90, .36)); R.K(24.86, 'lin', yaw=RY, pitch=26, px=2.4, pz=.1, py=.48, bend=8, **feet(R, 2.35, .1, RY, .36))
S(M, 25.45, -2.3, -.1, 90, .8, w=.36, pitch=14, bend=4, rh=('c', -.36, -.1, -.1), lh=G2, tw=-24); S(R, 25.45, 2.3, .05, RY, .76, w=.36, pitch=12, bend=2, rh=('c', -.32, -.08, -.1), lh=G2, tw=-24)
move(M, 25.6, 26.05, (-2.3, 0), (-1.0, 0), 90, run=True); move(R, 25.6, 26.05, (2.3, 0), (1.0, 0), RY, run=True)
M.K(26.05, rh=('c', -.36, .15, -.32), tw=-44, lh=G2); R.K(26.05, rh=('c', -.33, .15, -.3), tw=-44, lh=G2)
S(M, 26.3, -.6, 0, 90, .8, 'hit', w=.44, lead='R', pitch=20, tw=46, rh=('w', -.1, 1.32, 0)); S(R, 26.3, .58, 0, RY, .78, 'hit', w=.44, lead='R', pitch=18, tw=46, rh=('w', .1, 1.32, 0))
S(M, 26.52, -.62, 0, 90, .79, w=.44, lead='R', pitch=22, tw=46, rh=('w', -.1, 1.31, 0)); S(R, 26.52, .6, 0, RY, .77, w=.44, lead='R', pitch=20, tw=46, rh=('w', .1, 1.31, 0))
# ---------------------------------------------------------------- 26.5-29.4  Falling, slowed right down, still swinging
fall = lambda t: -(t - 26.52) * .35 - max(0, t - 26.7) ** 2 * .55
for F, x, sgn, q in ((M, -.7, 1, 90), (R, .7, -1, RY)):
    F.K(27.0, p=(x * 1.25, fall(27.0) + .9, 0), pitch=-22, roll=10 * sgn, bend=-12, tw=10, rh=('c', -.5, .35, .1), lh=('c', .5, .3, .15), lf=('b', .18, -.7, .25), rf=('b', -.18, -.55, .4), look=1)
yv = {t: fall(t) + .9 for t in (27.35, 27.6, 27.85, 28.1, 28.35, 28.6)}
R.K(27.4, p=(.55, yv[27.35] + .5, 0), pitch=28, tw=-40, rh=('c', -.34, .3, -.25), roll=0, bend=4, lf=('b', .12, -.6, -.3), rf=('b', -.12, -.5, .2)); R.K(27.65, 'hit', p=(.34, yv[27.6] + .42, 0), rh=('o', 'face', .16, 0, 0), tw=46, pitch=44)
M.K(27.64, p=(-.5, yv[27.6], 0), pitch=-34, turn=0, bend=-6); M.K(27.76, turn=40, look=0, bend=-24, side=12, pitch=-44); M.K(28.05, turn=0, look=1, side=0, bend=6, pitch=-30, rh=('o', 'throat', .1, 0, 0), p=(-.46, yv[28.1], 0))
R.K(28.0, rh=('c', -.3, .1, .3), tw=0, pitch=30, p=(.36, yv[27.85] + .5, 0)); M.K(28.3, yaw=90, roll=0); R.K(28.3, yaw=RY, roll=0)
M.K(28.6, p=(-.42, yv[28.6] + .55, 0), pitch=34, rh=('o', 'throat', .1, 0, 0), lh=('c', .4, .5, -.1), bend=10); R.K(28.6, p=(.38, yv[28.6] - .1, 0), pitch=-52, bend=14, lf=('b', .2, -.6, .4), rf=('b', -.2, -.4, .5), rh=('o', 'HandR', 0, .03, 0), lh=('c', .4, .2, .2))
M.K(28.85, 'hit', lh=('o', 'face', .16, 0, 0), tw=-40); R.K(28.84, turn=0, look=1); R.K(28.95, turn=-45, look=0, bend=-10); M.K(29.05, lh=('c', .4, .3, .2), tw=0, rh=('c', -.4, .3, .2)); 
for F, x, q in ((M, -1.5, 90), (R, 1.5, RY)):
    F.K(29.15, p=(x * .8, LOW + 1.6, 0), pitch=6, bend=10, turn=0, look=1, rh=('c', -.45, .3, .1), lh=('c', .45, .3, .1), lf=('b', .14, -.75, .1), rf=('b', -.14, -.7, .2), tw=0, side=0, roll=0)
    S(F, 29.4, x, 0, q, .42, 'hit', w=.36, y=LOW, pitch=34, bend=22, rh=('c', -.45, -.1, .2), lh=('w', x + (.32 if F is M else -.32), LOW + .14, .2 if F is M else -.2)); S(F, 30.0, x, 0, q, .44, w=.36, y=LOW, pitch=32, bend=24, look=1, rh=('c', -.35, -.25, .25), lh=('w', x + (.32 if F is M else -.32), LOW + .14, .2 if F is M else -.2))
    S(F, 30.7, x, 0, q, w=.3, y=LOW, pitch=8, bend=4, rh=('c', -.24, -.2, .22), lh=('c', .24, -.2, .25)); S(F, 31.0, x, 0, q, .8 if F is M else .75, w=.34, y=LOW, pitch=14, bend=2, rh=G1, lh=G2)
# ---------------------------------------------------------------- 31-34.6  Everything they have left
move(M, 31.05, 31.4, (-1.5, 0), (-.62, 0), 90, y=LOW, run=True); move(R, 31.05, 31.4, (1.5, 0), (.6, 0), RY, y=LOW, run=True)
Y = LOW
S(M, 31.45, -.6, 0, 90, y=Y, w=.3, pitch=8, rh=G1, lh=('c', .4, .25, .05), tw=36); S(R, 31.45, .58, 0, RY, y=Y, w=.3, pitch=8, rh=G1, lh=G2, tw=0)
def hitface(A, B, t, h, side=1, k=1):                   # A lands a punch on B
    o = -side; A.K(t - .16, **{h: ('c', (-.36 if h == 'rh' else .36), .2, -.05)}, tw=(-38 if h == 'rh' else 38)); A.K(t, 'hit', **{h: ('o', 'face', .16, 0, 0)}, tw=(44 if h == 'rh' else -44)); A.K(t + .05, **{h: ('o', 'face', .13, 0, 0)}); A.K(t + .24, **{h: G1 if h == 'rh' else G2}, tw=0)
    B.K(t - .02, turn=0, look=1, side=0, bend=2); B.K(t + .09, turn=o * 46 * k, look=0, side=o * 15 * k, bend=-12 * k); B.K(t + .34, turn=0, look=1, side=0, bend=2)
def hitgut(A, B, t, h):
    A.K(t - .15, **{h: ('c', (-.42 if h == 'rh' else .42), -.12, .0)}, tw=(-36 if h == 'rh' else 36), py=Y + .82 if A is M else Y + .78); A.K(t, 'hit', **{h: ('o', 'gut', .15, 0, 0)}, tw=(44 if h == 'rh' else -44)); A.K(t + .22, **{h: G1 if h == 'rh' else G2}, tw=0, py=Y + (HM if A is M else HR))
    B.K(t - .02, bend=2, pitch=8); B.K(t + .1, bend=38, pitch=16); B.K(t + .36, bend=2, pitch=8)
hitface(M, R, 31.62, 'lh', 1); hitface(R, M, 31.95, 'rh', 1); hitgut(M, R, 32.3, 'rh'); 
R.K(32.62, lf=('b', .14, -.36, .3), pitch=0); R.K(32.75, 'hit', lf=('o', 'gut', .3, 0, -.3), pitch=-8, bend=8, tw=-10); R.K(32.95, **feet(R, .58, 0, RY, .3, y=Y), e=''); M.K(32.74, bend=2, pitch=8, px=-.6); M.K(32.86, bend=40, pitch=18, px=-.74); M.K(33.1, bend=4, pitch=8, px=-.62)
hitface(R, M, 33.25, 'lh', -1)
hitface(M, R, 33.6, 'rh', -1, 1.2)
#   both at once
for A in (M, R): A.K(33.95, rh=('c', -.36, .2, -.1), tw=-40, look=1, turn=0, side=0)
for A, B in ((M, R), (R, M)): A.K(34.12, 'hit', rh=('o', 'face', .15, -.03, -.01), tw=44, pitch=14); A.K(34.13, turn=0, look=1, side=0, bend=0); A.K(34.24, turn=-40, look=0, side=-16, bend=-8, rh=('o', 'face', .15, -.03, -.01), tw=44)
for F, x, q in ((M, -1, 90), (R, 1, RY)):
    S(F, 34.4, x * .7, 0, q, y=Y, w=.32, pitch=2); S(F, 34.95, x * 3.4, 0, q, .7 if F is M else .66, 'out', y=Y, w=.44, pitch=22, bend=16, look=1, turn=0, side=0, tw=0, rh=('c', -.4, -.1, .25), lh=('c', .3, -.35, .35))
# ---------------------------------------------------------------- 34.9-38.6  Everything into one punch
    S(F, 35.5, x * 3.4, 0, q, .84 if F is M else .79, y=Y, w=.38, pitch=6, bend=2, rh=('c', -.38, -.18, .1), lh=('c', .3, -.1, .3), tw=-14); S(F, 36.3, x * 3.4, 0, q, .78 if F is M else .73, y=Y, w=.44, pitch=12, bend=4, rh=('c', -.4, -.08, -.18), lh=('c', .2, .2, .45), tw=-38)
    move(F, 36.45, 37.2, (x * 3.4, 0), (x * 1.15, 0), q, y=Y, run=True); F.K(36.5, rh=('c', -.4, 0, -.3)); F.keys['rh'] = [k for k in F.keys['rh'] if not (spine(36.51) < k[0] < spine(37.3))]; F.K(37.2, rh=('c', -.36, .16, -.34), tw=-50, lh=('c', .15, .25, .5))
    F.K(37.5, p=(x * .85, Y + 1.12, 0), pitch=12, bend=-4, rh=('c', -.36, .2, -.34), tw=-52, lf=('b', .14, -.5, .35), rf=('b', -.14, -.62, -.4)); F.K(37.85, 'hit', p=(x * .6, Y + 1.2, 0), rh=('w', x * .1, Y + 1.72, 0), tw=48, pitch=24, bend=6, lh=('c', .4, .05, -.05), lf=('b', .14, -.55, .1), rf=('b', -.14, -.66, -.42))
    F.K(38.55, p=(x * .62, Y + 1.24, 0), rh=('w', x * .105, Y + 1.74, 0), tw=46, pitch=26, lf=('b', .14, -.52, .06), rf=('b', -.14, -.64, -.46))
# ---------------------------------------------------------------- 38.6-43.4  Past each other. Silence.
M.K(38.9, p=(.4, Y + .9, .35), pitch=20, rh=('c', -.1, .2, .5), tw=30); R.K(38.9, p=(-.4, Y + .88, -.35), pitch=20, rh=('c', -.1, .2, .5), tw=30)
S(M, 39.3, 1.7, .4, 90, .62, 'out', y=Y, w=.5, lead='R', pitch=26, bend=10, rh=('c', -.05, .1, .5), lh=('c', .4, -.1, -.1), tw=26, look=0, nod=0); S(R, 39.3, -1.7, -.4, RY, .58, 'out', y=Y, w=.5, lead='R', pitch=24, bend=8, rh=('c', -.05, .1, .48), lh=('c', .4, -.1, -.1), tw=26, look=0, nod=0)
for F, x, z, q in ((M, 1.75, .4, 90), (R, -1.75, -.4, RY)): S(F, 40.4, x, z, q, .64 if F is M else .6, y=Y, w=.5, lead='R', pitch=24, bend=12, rh=('c', -.12, -.1, .4), lh=('c', .36, -.3, .0), tw=16, look=0, nod=10)
S(M, 41.0, 1.8, .4, 90, .9, y=Y, w=.2, lead='R', pitch=4, bend=8, tw=0, rh=('c', -.27, -.38, .06), lh=('c', .27, -.38, .06), nod=12, fr=.4, fl=.4); S(R, 41.1, -1.8, -.4, RY, .85, y=Y, w=.2, lead='R', pitch=4, bend=8, tw=0, rh=('c', -.25, -.36, .06), lh=('c', .25, -.36, .06), nod=12, fr=.1, fl=.4)
M.K(41.5, py=Y + .9); R.K(41.6, py=Y + .85)
M.K(41.95, 'hit', py=Y + .52, pitch=14, bend=18, rf=('w', 2.1, Y + AM, .3), lf=('w', 1.5, Y + AM + .04, .55), lh=('c', .2, -.28, .4), rh=('c', -.2, -.4, .3)); M.K(45, py=Y + .52); R.K(42.2, 'hit', py=Y + .48, pitch=12, bend=18, rf=('w', -2.1, Y + AR, -.3), lf=('w', -1.5, Y + AR + .04, -.55), lh=('c', .1, -.1, .32), rh=('c', -.2, -.4, .3)); R.K(45, py=Y + .48)
M.K(42.4, nod=12, turn=0, tw=0); R.K(42.5, nod=12, turn=0, tw=0); M.K(42.9, turn=-62, nod=2, tw=-22, bend=8); R.K(42.95, turn=-62, nod=2, tw=-22, bend=8)

exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rounds.py'), encoding='utf-8').read())
TM[0] = spine
PM, PR = simulate(M, R, N, ground)
def wind(t): return (1.2, 0, .8) if t < TB else (0, 12.5, 0) if t < TL - .1 else (-15, 1.5, 0) if ACT3(RIDE) < t < ACT3(OFF) else (.1, 0, 0)
crot, cpos = cloth(R, PR, ground, wind)
rm, pm = tracks(M, PM); rr, pr = tracks(R, PR); rr.update(crot); pr.update(cpos)
os.makedirs(OUT + '/models', exist_ok=True); glb.write(OUT + '/models/menace.glb', mz, mi, rm, pm); glb.write(OUT + '/models/mara.glb', rz, ri, rr, pr)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'stage.py'), encoding='utf-8').read())

# how smooth is it? list anything that moves faster than a real blow could between two frames, away from the cuts
CT = np.cumsum([0] + [float(q.split('length: ')[1].split(',')[0]) for q in SH])
for nm, PP in (('Menace', PM), ('Mara', PR)):
    for b in ('Hips', 'Head', 'HandR', 'HandL', 'FootR', 'FootL'):
        q = np.array([p[1][b] for p in PP]); v_ = np.linalg.norm(np.diff(q, axis=0), axis=1) * FPS; lim = 13 if b in ('Hips', 'Head') else 24
        for i in np.where(v_ > lim)[0]:
            if np.min(np.abs(CT - (i + 1) / FPS)) > 1 / FPS: print(f'  fast: {nm} {b} {v_[i]:.0f} m/s at {i / FPS:.2f}s')

import json
if len(sys.argv) > 3: json.dump(dict(fx=sorted(FX), hits=sorted([float(h[0]), c, float(h[2]) if len(h) > 2 else 1.0] for c, v in hits.items() for h in v), cuts=[float(c) for c in CT]), open(sys.argv[3], 'w'))
