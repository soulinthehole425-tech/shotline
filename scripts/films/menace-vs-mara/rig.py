# Builds the two fighters. Run: blender -b --python rig.py -- <work folder>
# Menace is sculpted here from his master sheet; Mara's sculpt is loaded from mara-source.glb.
# Output: <work>/<name>.npz: points, normals, faces per material, and which bones move each point.
import bpy as B, sys, os, json, random
import numpy as np
from math import *
from mathutils import Vector
OUT = sys.argv[sys.argv.index('--') + 1]; HERE = os.path.dirname(os.path.abspath(__file__))
random.seed(7)
B.ops.wm.read_factory_settings(use_empty=True)
sc = B.context.scene
V = lambda p: Vector((p[0], -p[2], p[1])) * .01      # centimetres, y up, facing +z
MATS = {}                                            # name -> colour, roughness, metalness, glow
def mat(name, h, r=.5, m=0, glow=0):
    MATS[name] = dict(color=h, rough=r, metal=m, glow=glow); B.data.materials.new(name); return name
TAG = ['']
def put(o, ma):
    o.data.materials.clear(); o.data.materials.append(B.data.materials[ma]); o['tag'] = TAG[0]
    if o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True
    return o
def mesh(vs, fs, ma, sub=0):
    d = B.data.meshes.new('m'); d.from_pydata(list(map(V, vs)), [], fs); d.update()
    o = B.data.objects.new('m', d); sc.collection.objects.link(o); put(o, ma)
    if sub: z = o.modifiers.new('s', 'SUBSURF'); z.levels = z.render_levels = sub
    return o
def ball(c, sz, ma, ang=0, seg=20):
    B.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=max(8, seg // 2), location=V(c)); o = B.context.object
    o.scale = Vector((sz[0], sz[2], sz[1])) * .01; o.rotation_euler.y = ang; return put(o, ma)
def tube(pts, r, ma, loop=False, res=2):
    d = B.data.curves.new('c', 'CURVE'); d.dimensions = '3D'; d.resolution_u = 3; d.bevel_depth = .01; d.bevel_resolution = res; d.use_fill_caps = True
    a = d.splines.new('BEZIER'); a.bezier_points.add(len(pts) - 1); a.use_cyclic_u = loop
    for i, (q, p) in enumerate(zip(a.bezier_points, pts)):
        q.co = V(p); q.handle_left_type = q.handle_right_type = 'AUTO'; q.radius = r[i] if type(r) == list else r
    o = B.data.objects.new('c', d); sc.collection.objects.link(o); return put(o, ma)
def loft(rings, ma, n=26, sub=1):
    vs = [(x + rx * sin(i * tau / n), y, z + rz * cos(i * tau / n)) for y, x, z, rx, rz in rings for i in range(n)]
    f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(rings) - 1) for i in range(n)]
    f += [tuple(reversed(range(n))), tuple(range(n * (len(rings) - 1), n * len(rings)))]
    return mesh(vs, f, ma, sub)
def box(c, s, ma, rot=(0, 0, 0), bev=.35):
    B.ops.mesh.primitive_cube_add(size=1, location=V(c)); o = B.context.object
    o.scale = Vector((s[0], s[2], s[1])) * .01; o.rotation_euler = (radians(rot[0]), radians(-rot[2]), radians(rot[1]))
    B.ops.object.transform_apply(location=False, rotation=False, scale=True)
    z = o.modifiers.new('b', 'BEVEL'); z.width = bev * .01; z.segments = 2; z.harden_normals = False
    put(o, ma); o.data.use_auto_smooth = True; return o
G = lambda x, w: exp(-(x / w) ** 2)

def menace():
    skin, tan = mat('skin', '#c48f72', .55), mat('stubble', '#94705c', .7)
    lid, lip, dark = mat('lid', '#8a5a48', .6), mat('lip', '#9b6353', .55), mat('crease', '#3b1f1a', .7)
    hair, hair2 = mat('hair', '#1a1213', .42), mat('hair2', '#33191a', .42)
    eye, iris, pupil = mat('eye', '#e9e6e2', .25), mat('iris', '#3d8dff', .2, 0, .8), mat('pupil', '#08090c', .2)
    vest, strap = mat('vest', '#1d1c21', .62), mat('strap', '#37302c', .5)
    trou, boot = mat('trousers', '#25242a', .78), mat('boot', '#121114', .34)
    steel, gun, bronze = mat('steel', '#8d8f99', .28, .9), mat('gunmetal', '#3b3b43', .33, .85), mat('bronze', '#8a6236', .32, .9)
    shell, blue = mat('shell', '#b3a087', .38, .25), mat('blue', '#0a55ff', .3, 0, 5)
    glove = mat('glove', '#17161a', .45)
    H = 175; k = 1.05
    prof = [(-12.4, 2.6, 5.2, 4), (-11.6, 4.3, 3.6, 6), (-10, 6.1, 1.6, 7.7), (-8, 6.75, .6, 8.2), (-6, 7.05, 0, 8.7), (-3, 7.5, -.3, 9), (-1, 7.6, -.45, 9.1), (1, 7.4, -.5, 9.45), (3, 7.6, -.55, 9.5), (6, 7.85, -1, 9.2), (8, 7.2, -1, 8.1), (10, 5.5, -1, 6.4), (11.4, 2, -1, 3), (11.6, .1, -1, .1)]
    def P(y):
        for a, b in zip(prof, prof[1:]):
            if a[0] <= y <= b[0]: return [u + (v - u) * (y - a[0]) / (b[0] - a[0]) for u, v in zip(a[1:], b[1:])]
        return prof[-1][1:]
    def sculpt(x, y):
        u = abs(x)
        return (1.25 * G(y - 1.5 - .1 * u, .95) * G(u - 2.7, 2.6) - 1.05 * G(y, 1.0) * G(u - 3.1, 1.8) + .75 * G(y + 2.4, 1.5) * G(u - 4.9, 1.7) - .62 * G(y + 5.4, 1.9) * G(u - 5.0, 1.4)
                + .3 * G(y + 6.6, 1.4) * G(x, 2.6) + .85 * G(y + 10.2, 1.5) * G(x, 2.7) - .3 * G(y + 8.3, .7) * G(x, 2.2) + G(x, 1.15) * (1.75 * G(y + .8, 2.6) + 2.35 * G(y + 3.45, 1.35)) + 1.1 * G(y + 3.9, .85) * G(u - 1.3, .8))
    TAG[0] = 'Head'
    rows, n = [], 80
    for j in range(66):
        y = -12.4 + 24 * j / 65; rx, z, rz = P(y)
        for i in range(n):
            a = i * tau / n; x = rx * sin(a); c = cos(a); rows.append((x * k, H + y * .9, (z + rz * c + max(c, 0) ** 2 * sculpt(x, y)) * k))
    fs = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(65) for i in range(n)]
    o = mesh(rows, fs + [tuple(reversed(range(n)))], skin)
    o['paint'] = 1
    L = lambda p, r, m, loop=False: tube([(x * k, H + y * .9, z * k) for x, y, z in p], r, m, loop)
    for s in (-1, 1):
        S = lambda p, r, m: L([(s * x, y, z) for x, y, z in p], r, m)
        ball((s * 7.9, H - 1, -.4), (1.1, 2.5, 1.5), skin, -s * .12); ball((s * 8.3, H - 1, .5), (.5, 1.5, .6), lid)
        S([(1.0, .95, 10.2), (2.4, 1.15, 10.1), (4.7, 2.25, 8.7), (6.3, 1.7, 6.6)], [.3, .62, .52, .08], hair)
        ball((s * 3.25, H, 7.75), (1.85, .72, .95), eye, -s * .1)
        ball((s * 3.1, H, 8.68), (.66, .66, .14), iris); ball((s * 3.1, H, 8.79), (.3, .32, .08), pupil)
        S([(1.4, -.15, 8.85), (2.7, .62, 8.95), (3.9, .62, 8.7), (5.1, .2, 7.6)], [.09, .24, .26, .06], lid)
        S([(1.5, -.3, 8.75), (3, -.68, 8.72), (4.3, -.42, 8.4), (5.1, .1, 7.5)], [.05, .2, .17, .03], lid)
        S([(1.6, -4.3, 9.6), (3.1, -6.0, 8.5), (3.5, -7.4, 7.9)], [.02, .12, .02], tan)
    L([(-2.7, -7.05, 9.0), (-.9, -6.55, 9.9), (0, -6.68, 10), (.9, -6.55, 9.9), (2.7, -7.05, 9.0)], [.02, .24, .2, .24, .02], lip)
    L([(-2.4, -7.1, 9.1), (0, -7.5, 9.85), (2.4, -7.1, 9.1)], [.02, .36, .02], lip)
    L([(-2.9, -7.2, 8.9), (-1, -6.9, 9.95), (1, -6.9, 9.95), (2.9, -7.2, 8.9)], [.03, .08, .08, .03], dark)
    # scar under his right eye
    L([(-2.4, -1.8, 9.2), (-4.4, -3.4, 8.3), (-5.6, -5.2, 6.8)], [.04, .13, .03], lid)
    # shaved sides with cyber plates, glowing node at the left temple
    for s in (-1, 1):
        for (y0, y1, a0, a1) in [(2.6, 5.4, 62, 86), (2.6, 5.6, 89, 116), (5.8, 8.2, 68, 104)]:
            q = []
            for yy in (y0, (y0 + y1) / 2, y1):
                rx, z, rz = P(yy)
                for d in range(6):
                    a = radians(a0 + (a1 - a0) * d / 5); q.append((s * (rx + .28) * sin(a) * k, H + yy * .9, (z + (rz + .28) * cos(a)) * k))
            f = [(j * 6 + i, j * 6 + i + 1, j * 6 + 7 + i, j * 6 + 6 + i) for j in (0, 1) for i in range(5)]
            o = mesh(q, f if s > 0 else [t[::-1] for t in f], gun if a0 != 89 else steel); z = o.modifiers.new('t', 'SOLIDIFY'); z.thickness = .004; z.offset = 1
        ball((s * 7.35 * k, H + 2.6, 4.2), (.55, .8, .8), gun)
    ball((7.55 * k, H + 2.6, 4.35), (.5, .58, .58), blue); ball((8.35 * k, H + 4.6, -1.5), (.35, .45, .45), blue)
    # hair: a messy strip on top, falling forward over his right eye
    ball((0, H + 6.2, -1.6), (6.5 * k, 5.6, 8.9 * k), hair)
    for i in range(150):
        u, v = random.uniform(-1, 1), random.random(); x = u * 5.6; z = 6.5 - v * 15.5
        y = 10.9 - .055 * x * x - .035 * (z + 1) ** 2; q = 1 - v
        dx, dy, dz = u * 2.2 + random.uniform(-1.6, 1.6) - 1.5 * q, random.uniform(1.8, 4.6) * (.5 + .7 * v), 2.8 * q - 2.6 * v + random.uniform(-1, 1)
        e = (x + dx * 1.7, y + dy * (.25 if q > .75 else .9), z + dz * 1.9)
        L([(x * .9, y - 1, z), (x + dx * .6, y + dy, z + dz * .7), e], [.62, .5, .03], hair2 if i % 5 == 0 else hair)
    for i in range(26):                                # fringe, swept to his right
        x = -6.4 + i * .42 + random.uniform(-.3, .3); d = random.uniform(3.5, 11.5) * (1 if x < -1 else .5 if x < 2 else .3); g = random.uniform(-.5, .8)
        L([(x + 1.6, 9.6, 4.5), (x + .9, 9.8 + g, 9.2), (x - .6, 8.6 - d * .45, 10.6 + g), (x - 1.9 - random.random(), 8.2 - d, 9.6 + g)], [.8, .85, .55, .02], hair2 if i % 4 == 0 else hair)
    for i in range(16):
        x = random.uniform(-4.5, 4.5); L([(x, 6, -9), (x * 1.2, 3, -11.6), (x * 1.3, random.uniform(-5, -1), -11.5)], [.75, .6, .04], hair)
    TAG[0] = 'Neck'
    loft([(148, 0, -1, 9.5, 8), (154, 0, -1, 6.9, 7), (162, 0, -.3, 6.4, 6.7), (166, 0, 0, 6.3, 7)], skin)
    TAG[0] = 'Torso'
    loft([(94, 0, 0, 16.5, 11.5), (100, 0, 0, 17, 12), (110, 0, 0, 15.8, 11.3), (118, 0, .3, 16.6, 11.8), (128, 0, .6, 19.6, 13.2), (138, 0, .6, 22, 14), (146, 0, 0, 21.4, 12.4), (152, 0, -.6, 13.5, 9.6), (156, 0, -.5, 9.3, 8.6)], vest)
    for s in (-1, 1):
        ball((s * 9, 137, 9.2), (9.2, 7.6, 5.4), vest); ball((s * 9.5, 150.3, -1.5), (9, 3.6, 7), vest)   # chest and traps
        tube([(s * 17, 150, 3), (s * 15, 141, 12.7), (s * 11, 128, 14), (s * 8, 112, 12.4)], .95, strap); tube([(s * 6, 153, 7), (s * 5, 142, 14.2), (s * 4, 126, 14)], .55, strap)
        tube([(s * 16, 150, -5), (s * 12, 140, -12.9), (s * 7, 124, -13), (s * 9, 106, -11.6)], 1.0, strap)
        for y in (141, 128): box((s * (15.2 if y > 135 else 11.3), y, 13.4), (3, 2.2, 1.2), gun, (0, s * 22, 0))
    for i in range(4): box((0, 113 + i * 5.2, 12.6 + .35 * i), (19 - i, 3.6, 2.2), strap, bev=.7); box((0, 113 + i * 5.2, 13.9 + .35 * i), (4, 2.2, .9), gun)
    for i in range(6): box((0, 108 + i * 7, -13.2 - .35 * min(i, 3)), (7.5, 5.6, 3), gun, bev=.8)               # spine plates
    for a in range(5): tube([(9.8 * sin(j * tau / 24), 154.4 + a * 1.5 + 1.2 * -cos(j * tau / 24), 9.2 * cos(j * tau / 24) - .8) for j in range(24)], 1.05, vest if a % 2 else strap, True)
    loft([(96, 0, 0, 18, 13), (98, 0, 0, 18.6, 13.4), (103, 0, 0, 18.1, 13)], strap); box((0, 99.7, 13.7), (7, 5, 1.6), steel)
    for a in (38, 72, 108, 145, 215, 252, 288, 322): box((18.8 * sin(radians(a)), 97.5, 13.6 * cos(radians(a))), (7.4, 9.5, 4.6), vest, (0, a, 0), .8); box((20.6 * sin(radians(a)), 99.5, 15.4 * cos(radians(a))), (3, 1.6, 1.2), gun, (0, a, 0))
    # arms: the left is bare muscle, the right is the machine
    for s in (-1, 1):
        R = s < 0; t = 'R' if R else 'L'; X = 24.5 * s
        TAG[0] = 'Arm' + t
        if not R:
            loft([(117, X, 0, 5.2, 5.4), (122, X, .3, 6.3, 6.9), (129, X, .6, 7, 7.9), (136, X, .2, 6.9, 7.5), (142, X, 0, 7.9, 8.2), (148, X * .94, 0, 7, 7.4), (151, X * .84, 0, 3.6, 5)], skin)
            tube([(X + 6.5, 133, 2), (X + 6.8, 127, 1), (X + 5.6, 121, 2)], [.05, .16, .04], lid)
        else:
            ball((X * .97, 143.5, 0), (8.9, 9.3, 9.2), shell, 0, 28)
            for r in (0, 1, 2): tube([(X * .97 + 9.1 * sin(a) * cos(r * 1.05), 143.5 + 9.45 * cos(a), 9.4 * sin(a) * sin(r * 1.05)) for a in [j * tau / 22 for j in range(22)]], .17, dark, True)
            ball((X - 8.6, 143, 1.5), (1, 1.9, 1.9), gun); ball((X - 9.2, 143, 1.5), (.7, 1.0, 1.0), blue)
            loft([(117, X, 0, 5, 5.2), (121, X, 0, 5.7, 6), (129, X, 0, 6.5, 6.8), (136, X, 0, 6.2, 6.6)], gun)
            for (dx, dz, m) in [(-5.6, 2.8, steel), (4.9, 3.6, bronze), (-3.6, -5.2, bronze), (3.4, -5.4, steel), (-1, 6.6, shell)]: loft([(119, X + dx * .85, dz * .85, 1.5, 1.5), (122, X + dx, dz, 2.4, 2.4), (132, X + dx, dz, 2.6, 2.6), (136, X + dx * .85, dz * .85, 1.5, 1.5)], m, 12)
            tube([(X - 6.9, 122, 4.6), (X - 7.5, 131, 4.6)], .75, blue); tube([(X + .9, 121, 7.6), (X + 1.1, 130, 8.6)], .7, blue)
        TAG[0] = 'El' + t
        if not R:
            loft([(91, X, 0, 3.4, 3.1), (96, X, 0, 3.9, 3.8), (106, X, .2, 5.9, 5.7), (112, X, .3, 6.2, 6), (117, X, 0, 5.4, 5.5), (120, X, 0, 4.8, 5)], skin)
            loft([(90, X, 0, 4.2, 3.9), (92, X, 0, 4.7, 4.4), (97, X, 0, 4.9, 4.7), (98, X, 0, 4.6, 4.4)], glove)
        else:
            ball((X, 118, 0), (5.4, 5.4, 5.6), gun); ball((X - 5.4, 118, 0), (1.7, 3, 3), bronze); ball((X + 5.4, 118, 0), (1.7, 3, 3), bronze)
            loft([(90, X, 0, 3.8, 3.5), (96, X, 0, 4.4, 4.2), (108, X, 0, 6.2, 6), (115, X, 0, 5.5, 5.5)], gun)
            for (dx, dz, m) in [(-5.3, 1.8, steel), (5, 2.2, steel), (0, 5.6, shell), (-2.6, -5, bronze), (2.8, -5, bronze)]: loft([(93, X + dx * .72, dz * .72, 1.2, 1.2), (97, X + dx * .82, dz * .82, 2, 2), (108, X + dx, dz, 2.7, 2.7), (113, X + dx * .85, dz * .85, 1.4, 1.4)], m, 12)
            tube([(X - 5, 96, 4), (X - 6.6, 109, 4.8)], .8, blue); tube([(X + 4.4, 97, 4.2), (X + 5.4, 107, 5)], .7, blue)
            loft([(91, X, 0, 4.5, 4.2), (93, X, 0, 4.9, 4.6), (95, X, 0, 4.5, 4.2)], blue, 18)
        TAG[0] = 'Hand' + t; gm = gun if R else glove
        ball((X, 85, 0), (4.6, 6.6, 2.7), gm)
        if R: box((X, 86, -2.4), (6, 6.4, 1.4), steel, bev=.6); ball((X, 86, -3.3), (1.3, 1.3, .5), blue)
        for j in range(4):
            x = X + s * (j - 1.5) * 2.15; h = 71 - 1.3 * (j == 1) - .7 * (j == 2) + 1.7 * (j == 3)
            tube([(x, 83, 0), (x, 79, 0), (x, 75.4, .2)], [1.32, 1.26, 1.12], gm); tube([(x, 75.6, .2), (x, h + 1, .6), (x, h, .8)], [1.12, 1.0, .72], steel if R else skin)
            ball((x, 80.3, -.5), (1.35, 1.25, 1.35), bronze if R else gm, seg=12)
        TAG[0] = 'Thumb' + t
        tube([(X - s * 2.6, 87, .4), (X - s * 5, 83.4, .8), (X - s * 5.9, 80, 1.2)], [1.9, 1.6, 1.3], gm); tube([(X - s * 5.9, 80.3, 1.2), (X - s * 6.3, 77.3, 1.7)], [1.25, .85], steel if R else skin)
        # legs
        Y = 10 * s; TAG[0] = 'Leg' + t
        loft([(51, Y, .6, 6.9, 7.4), (56, Y, .6, 7.3, 7.9), (70, Y, .3, 8.8, 9.6), (84, Y * .95, 0, 9.9, 11.4), (96, Y * .8, 0, 9.3, 11.6), (101, Y * .75, 0, 8.4, 11)], trou)
        box((s * 19, 77, .5), (4.6, 15, 10), vest, (0, 0, -s * 3), .9); box((s * 21, 80, .5), (1.2, 3, 7), gun)
        for y in (69, 85): loft([(y, Y * .97, 0, 9.6, 10.7), (y + 1.4, Y * .97, 0, 9.9, 11), (y + 2.8, Y * .97, 0, 9.7, 10.8)], strap)
        TAG[0] = 'Knee' + t
        loft([(17, Y, -.4, 6.6, 6.9), (24, Y, -.6, 7.3, 7.8), (36, Y, -.8, 7.9, 8.7), (46, Y, 0, 7.1, 7.6), (53, Y, .5, 7, 7.4)], trou)
        ball((Y, 52, 5.2), (6, 7.4, 4.6), gun); box((Y, 52.5, 9.3), (6.4, 8.4, 2), steel, (6, 0, 0), .9)
        for j in range(3): box((Y, 41 - j * 7, 8), (7.8 - j * .5, 6, 2.2), gun, (-2, 0, 0), .8)
        tube([(Y + s * 7.6, 45, 2), (Y + s * 8, 30, 1)], 1.0, bronze if R else gun)
        TAG[0] = 'Foot' + t
        loft([(8, Y, 0, 6.5, 7.8), (14, Y, -.4, 6.8, 7.6), (24, Y, -.6, 7.6, 8.3), (28, Y, -.6, 8, 8.7), (30, Y, -.6, 7.5, 8.2)], boot)
        loft([(0, Y, 5, 6.9, 15), (2.6, Y, 5, 7.3, 15.3), (3.2, Y, 5, 6.7, 14.6), (7, Y, 4.6, 6.6, 14), (11, Y, 2, 6.4, 10), (14, Y, 0, 6.1, 7.2)], boot)
        box((Y, 1.4, 5), (12.6, 2.6, 27), gun, bev=.9); ball((Y, 5.6, 14.5), (6.1, 4.2, 5.4), gun)
        for j in range(5): tube([(Y - 3.4, 12 + j * 3.2, 7.4 - .2 * j), (Y, 12.4 + j * 3.2, 8.7 - .25 * j), (Y + 3.4, 12 + j * 3.2, 7.4 - .2 * j)], .32, strap)
    h = .01
    bones = [('Hips', None, (0, 100, 0)), ('Spine', 'Hips', (0, 113, 0)), ('Chest', 'Spine', (0, 128, 0)), ('Head', 'Chest', (0, 160, 0))]
    for s, t in ((-1, 'R'), (1, 'L')):
        X = 24.5 * s; Y = 10 * s
        bones += [('Arm' + t, 'Chest', (X * .9, 145, 0)), ('El' + t, 'Arm' + t, (X, 118, 0)), ('Hand' + t, 'El' + t, (X, 91, 0)), ('Fing' + t, 'Hand' + t, (X, 80.5, 0)), ('Tip' + t, 'Fing' + t, (X, 75.6, .1)), ('Thumb' + t, 'Hand' + t, (X - s * 3, 86, .5)),
                  ('Leg' + t, 'Hips', (Y, 97, 0)), ('Knee' + t, 'Leg' + t, (Y, 52, .5)), ('Foot' + t, 'Knee' + t, (Y, 10, -.4))]
    return bones, {}

def mara():
    B.ops.import_scene.gltf(filepath=os.path.join(HERE, 'mara-source.glb'))
    look = {'Warm umber': ('#8f5a3c', .5, 0, 0), 'Lids': ('#6b3d2a', .6, 0, 0), 'Muted rose': ('#7a3a34', .5, 0, 0), 'Creases': ('#331815', .7, 0, 0), 'Midnight': ('#120f14', .36, 0, 0), 'Graphite': ('#1d191f', .36, 0, 0), 'Strands': ('#342c33', .4, 0, 0),
            'Iris': ('#c26a22', .2, 0, .5), 'Ivory': ('#ece2d8', .25, 0, 0), 'Obsidian': ('#0b090c', .2, 0, 0), 'Copper filaments': ('#ff4a06', .3, 0, 3.2), 'Burnt orange': ('#c24a14', .7, 0, 0), 'Ballistic armor': ('#26242b', .42, .3, 0),
            'Graphite steel': ('#5b5a63', .3, .85, 0), 'Webbing': ('#2b2625', .6, 0, 0), 'Twill': ('#19171d', .7, 0, 0), 'Glove leather': ('#1c1a20', .38, 0, 0), 'Boot leather': ('#141318', .3, 0, 0)}
    for o in list(sc.objects):
        if o.type != 'MESH': continue
        t = o.name.split('__')[0]
        if t == 'Cape': B.data.objects.remove(o); continue
        o['tag'] = {'Face': 'Head', 'Hair': 'Hair'}.get(t, t)
        for m in o.data.materials:
            n = m.name.split('.')[0]; c = look.get(n, ('#26242b', .5, 0, 0)); MATS[n] = dict(color=c[0], rough=c[1], metal=c[2], glow=c[3])
    ember = 'Copper filaments'
    # glyphs from her sheet: a sigil on the chest and rings on the shoulders
    circ = lambda c, r, f, w: tube([f(c, r, a * tau / 20) for a in range(20)], w, ember, True, 1)
    front = lambda c, r, a: (c[0] + r * sin(a), c[1] + r * cos(a), c[2])
    TAG[0] = 'Torso'; circ((0, 129, 12.6), 2.6, front, .2); circ((0, 129, 12.7), 1.2, front, .15); tube([(0, 137, 11.3), (0, 129, 12.9), (0, 118, 10.9), (0, 104, 10)], .17, ember)
    back = lambda c, r, a: (c[0] + r * sin(a), c[1] + r * cos(a), c[2])
    for s, t in ((-1, 'R'), (1, 'L')):
        TAG[0] = 'Arm' + t
        for r in (3.6, 2.2): circ((s * 24.2, 137, .6), r, lambda c, r, a: (c[0] - s * .06 * r * r, c[1] + r * cos(a), c[2] + r * sin(a)), .19)
    # cape, moved by simulated cloth points
    TAG[0] = 'Cape'
    MATS['cape'] = dict(color='#17151a', rough=.8, metal=0, glow=0); MATS['lining'] = dict(color='#b8430f', rough=.6, metal=0, glow=0)
    MATS['glyph'] = dict(color='#ff4a06', rough=.3, metal=0, glow=2.2)
    for n in ('cape', 'lining', 'glyph'): B.data.materials.new(n)
    bones = [('Hips', None, (0, 95, 0)), ('Spine', 'Hips', (0, 106, 0)), ('Chest', 'Spine', (0, 118, 0)), ('Head', 'Chest', (0, 148, 0))]
    for s, t in ((-1, 'R'), (1, 'L')):
        bones += [('Arm' + t, 'Chest', (s * 17.8, 135.4, 0)), ('El' + t, 'Arm' + t, (s * 21, 108.6, 0)), ('Hand' + t, 'El' + t, (s * 22, 79, 0)), ('Fing' + t, 'Hand' + t, (s * 22, 72, 0)), ('Tip' + t, 'Fing' + t, (s * 22, 68.4, .3)), ('Thumb' + t, 'Hand' + t, (s * 19.5, 76, .1)),
                  ('Leg' + t, 'Hips', (s * 8.9, 92.5, 0)), ('Knee' + t, 'Leg' + t, (s * 8.9, 51.1, .8)), ('Foot' + t, 'Knee' + t, (s * 8.9, 10, 0))]
    CX, CY = 7, 9                                       # cloth points across and down
    grid = np.zeros((CY, CX, 3))
    for j in range(CY):
        for i in range(CX):
            u = i / (CX - 1) * 2 - 1; v = j / (CY - 1); w = 17 + 17 * v
            grid[j, i] = (u * w, 145 - 98 * v - 5 * (1 - abs(u)) * v, -11.5 + 5.5 * u * u * (1 - v) - 5 * v)
            bones.append((f'Cape{j}_{i}', None, tuple(grid[j, i])))
    from numpy import interp
    NU, NV = 31, 41
    def at(u, v):
        a, b = u * (CX - 1), v * (CY - 1); i, j = min(int(a), CX - 2), min(int(b), CY - 2); f, g = a - i, b - j
        return (grid[j, i] * (1 - f) + grid[j, i + 1] * f) * (1 - g) + (grid[j + 1, i] * (1 - f) + grid[j + 1, i + 1] * f) * g
    for side, ma in ((-.25, 'cape'), (.25, 'lining')):
        vs = [tuple(at(i / (NU - 1), j / (NV - 1)) + np.array((0, 0, side))) for j in range(NV) for i in range(NU)]
        fs = [(j * NU + i, j * NU + i + 1, (j + 1) * NU + i + 1, (j + 1) * NU + i) for j in range(NV - 1) for i in range(NU - 1)]
        mesh(vs, fs if side < 0 else [f[::-1] for f in fs], ma)
    P = lambda x, y: tuple(at((x + 1) / 2, y) + np.array((0, 0, -.55)))
    tube([P(0, .06 + .86 * i / 14) for i in range(15)], .22, 'glyph', False, 1)
    for cy, r in ((.28, 5.5), (.28, 3), (.5, 2.4)): tube([tuple(np.array(P(r * sin(a) / 26, cy)) + np.array((0, r * cos(a), 0))) for a in [i * tau / 20 for i in range(20)]], .2, 'glyph', True, 1)
    HB = [(0, 169, -13), (0, 165, -17.5), (0, 158, -18), (0, 151, -18), (0, 144, -18.5), (0, 137, -19)]
    for i, p in enumerate(HB): bones.append((f'Braid{i}', None, p))
    return bones, dict(cape=(CY, CX), braid=len(HB))

ss = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
def weights(tag, p, bones, info):
    ids = {b[0]: i for i, b in enumerate(bones)}; y = {b[0]: b[2][1] for b in bones}; n = len(p); W = np.zeros((n, len(bones)))
    def split(lo, hi, yy, half):                        # below yy follows lo, above follows hi
        f = ss((p[:, 1] - (yy - half)) / (2 * half)); W[:, ids[lo]] += 1 - f; W[:, ids[hi]] += f
    t = tag[-1]
    if tag == 'Torso':
        a = ss((p[:, 1] - (y['Spine'] - 6)) / 10); b = ss((p[:, 1] - (y['Chest'] - 6)) / 10)
        W[:, ids['Hips']] = 1 - a; W[:, ids['Spine']] = a - a * b; W[:, ids['Chest']] = a * b
    elif tag == 'Neck': split('Chest', 'Head', y['Head'] - 1, 5)
    elif tag == 'Head': W[:, ids['Head']] = 1
    elif tag == 'Hair':
        W[:, ids['Head']] = 1
        q = p[:, 2] < -14.2 if p[:, 1].min() < 150 else np.zeros(n, bool)
        ys = np.array([y[f'Braid{i}'] for i in range(info['braid'])])
        for k in np.where(q)[0]:
            v = np.interp(p[k, 1], ys[::-1], np.arange(len(ys))[::-1]); i = min(int(v), len(ys) - 2); f = v - i; s = float(ss(np.array((-14.2 - p[k, 2]) / 2.2)))
            W[k] = 0; W[k, ids['Head']] = 1 - s; W[k, ids[f'Braid{i}']] += s * (1 - f); W[k, ids[f'Braid{i + 1}']] += s * f
    elif tag == 'Cape':
        CY, CX = info['cape']; g = np.array([b[2] for b in bones if b[0].startswith('Cape')]); base = ids['Cape0_0']
        d = np.linalg.norm(p[:, None, :2] - g[None, :, :2], axis=2); near = np.argsort(d, 1)[:, :4]
        for k in range(n):
            w = 1 / (d[k, near[k]] ** 2 + .8); W[k, base + near[k]] = w / w.sum()
    elif tag.startswith('Arm'):
        split('El' + t, 'Arm' + t, y['El' + t], 4.5)
    elif tag.startswith('El'):
        split('El' + t, 'Arm' + t, y['El' + t], 4.5)
    elif tag.startswith('Hand'):
        a = ss((p[:, 1] - (y['Fing' + t] - 1.4)) / 2.8); b = ss((p[:, 1] - (y['Tip' + t] - 1)) / 2); s = -1 if t == 'R' else 1
        W[:, ids['Hand' + t]] = a; W[:, ids['Fing' + t]] = (1 - a) * b; W[:, ids['Tip' + t]] = (1 - a) * (1 - b)
        if info.get('cape'):                            # Mara's thumbs are part of her hand pieces
            q = (p[:, 0] * s < 18.9)
            if q.mean() > .5: W[:] = 0; f = ss((y['Thumb' + t] + 1 - p[:, 1]) / 3); W[:, ids['Thumb' + t]] = f; W[:, ids['Hand' + t]] = 1 - f
    elif tag.startswith('Thumb'): f = ss((y[tag] + 1 - p[:, 1]) / 3); W[:, ids[tag]] = f; W[:, ids['Hand' + t]] = 1 - f
    elif tag.startswith('Leg'):
        split('Knee' + t, 'Leg' + t, y['Knee' + t], 5); f = ss((p[:, 1] - y['Leg' + t] + 5) / 12) * .75; W *= (1 - f)[:, None]; W[:, ids['Hips']] += f
    elif tag.startswith('Knee'): split('Knee' + t, 'Leg' + t, y['Knee' + t], 5)
    elif tag.startswith('Foot'): split('Foot' + t, 'Knee' + t, 13, 5)
    else: raise Exception(tag)
    return W

def save(name, build):
    MATS.clear(); bones, info = build(); B.context.view_layer.update(); dg = B.context.evaluated_depsgraph_get(); mats = {}
    P, N, J, Wt, Co, count = [], [], [], [], [], 0
    for o in list(sc.objects):
        if o.type not in ('MESH', 'CURVE'): continue
        e = o.evaluated_get(dg); m = e.to_mesh(); m.calc_loop_triangles()
        if not m.vertices: continue
        w = o.matrix_world; nm = w.to_3x3().inverted().transposed()
        p = np.array([(w @ v.co)[:] for v in m.vertices]) * 100; p = np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1)
        q = np.array([(nm @ v.normal).normalized()[:] for v in m.vertices]); q = np.stack([q[:, 0], q[:, 2], -q[:, 1]], 1)
        W = weights(o['tag'], p, bones, info); top = np.argsort(-W, 1)[:, :4]; ww = np.take_along_axis(W, top, 1); ww /= ww.sum(1, keepdims=True)
        for t in m.loop_triangles:
            mn = m.materials[min(t.material_index, len(m.materials) - 1)].name.split('.')[0]; mats.setdefault(mn, []).append([i + count for i in t.vertices])
        c = np.ones((len(p), 3))
        if o.get('paint'):                              # Menace's stubble and tired eyes, brushed on softly
            y, x, z = (p[:, 1] - 175) / .9, np.abs(p[:, 0]), p[:, 2]
            beard = ss((-4.6 - .28 * np.maximum(0, 3.4 - x) - y) / 2.2) * ss((z + 2.5) / 4) * (1 - .8 * np.exp(-(x / 2.6) ** 2 - ((y + 6.9) / .9) ** 2)); beard = np.maximum(beard, .8 * ss((x - 5.6) / 1.2) * ss((-1.5 - y) / 2) * ss((z + .5) / 2) * ss((7 - z) / 2))
            tired = np.exp(-((x - 3.2) / 2.3) ** 2 - ((y + .3) / 1.7) ** 2) * (z > 4)
            c = c - beard[:, None] * np.array((.36, .33, .27)) - tired[:, None] * np.array((.26, .38, .36))
        Co.append(c); P.append(p * .01); N.append(q); J.append(top); Wt.append(ww); count += len(p); e.to_mesh_clear()
    np.savez(os.path.join(OUT, name + '.npz'), P=np.concatenate(P), N=np.concatenate(N), J=np.concatenate(J), W=np.concatenate(Wt), C=np.concatenate(Co), **{'F_' + k: np.array(v) for k, v in mats.items()})
    json.dump(dict(bones=[(b[0], b[1], [x * .01 for x in b[2]]) for b in bones], mats=MATS, info=info), open(os.path.join(OUT, name + '.json'), 'w'))
    print('SAVED', name, count, 'points', sum(map(len, mats.values())), 'faces')
    for o in list(sc.objects): B.data.objects.remove(o)
os.makedirs(OUT, exist_ok=True)
save('menace', menace); save('mara', mara)
