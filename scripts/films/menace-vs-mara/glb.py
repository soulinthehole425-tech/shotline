# Writes a jointed, animated .glb from the points made by rig.py and the motion made by fight.py.
import json, struct
import numpy as np

def write(path, npz, info, rot=None, pos=None, fps=24, clip='Fight'):
    """rot: {bone: [frames,4] xyzw}, pos: {bone: [frames,3]}; bones without motion keep their rest pose."""
    bones, mats = info['bones'], info['mats']; idx = {b[0]: i for i, b in enumerate(bones)}
    views, acc, blob = [], [], bytearray()
    def add(a, kind, target=None, mm=False):
        a = np.ascontiguousarray(a); ct = {'f': 5126, 'H': 5123, 'I': 5125, 'B': 5121}[a.dtype.char if a.dtype.char != 'L' else 'I']
        while len(blob) % 4: blob.append(0)
        v = dict(buffer=0, byteOffset=len(blob), byteLength=a.nbytes)
        if target: v['target'] = target
        views.append(v); blob.extend(a.tobytes()); d = dict(bufferView=len(views) - 1, componentType=ct, count=len(a), type=kind)
        if mm: d['min'] = np.atleast_1d(a.min(0)).tolist(); d['max'] = np.atleast_1d(a.max(0)).tolist()
        acc.append(d); return len(acc) - 1
    at = dict(POSITION=add(npz['P'].astype('f'), 'VEC3', 34962, True), NORMAL=add(npz['N'].astype('f'), 'VEC3', 34962),
              JOINTS_0=add(npz['J'].astype('H'), 'VEC4', 34962), WEIGHTS_0=add(npz['W'].astype('f'), 'VEC4', 34962), COLOR_0=add(npz['C'].astype('f'), 'VEC3', 34962))
    lin = lambda h: [round((int(h[i:i + 2], 16) / 255) ** 2.2, 5) for i in (1, 3, 5)]
    M, prims = [], []
    for k in [k for k in npz.files if k.startswith('F_')]:
        m = mats[k[2:]]; g = dict(name=k[2:], pbrMetallicRoughness=dict(baseColorFactor=lin(m['color']) + [1], metallicFactor=m['metal'], roughnessFactor=m['rough']), doubleSided=k[2:] in ('cape', 'lining', 'glyph'))
        if m['glow']: g['emissiveFactor'] = lin(m['color']); g['extensions'] = dict(KHR_materials_emissive_strength=dict(emissiveStrength=m['glow']))
        M.append(g); prims.append(dict(attributes=at, indices=add(npz[k].reshape(-1).astype('I'), 'SCALAR', 34963), material=len(M) - 1))
    rest = np.array([b[2] for b in bones], float); nodes = []
    for i, (n, p, _) in enumerate(bones): nodes.append(dict(name=n, translation=(rest[i] - (rest[idx[p]] if p else 0)).tolist()))
    for i, (n, p, _) in enumerate(bones):
        if p: nodes[idx[p]].setdefault('children', []).append(i)
    ibm = np.tile(np.eye(4), (len(bones), 1, 1)); ibm[:, :3, 3] = -rest
    skin = dict(joints=list(range(len(bones))), inverseBindMatrices=add(ibm.transpose(0, 2, 1).reshape(-1, 16).astype('f'), 'MAT4'))
    nodes.append(dict(name='body', mesh=0, skin=0)); roots = [i for i, b in enumerate(bones) if not b[1]] + [len(bones)]
    J = dict(asset=dict(version='2.0', generator='Shotline films'), scene=0, scenes=[dict(nodes=roots)], nodes=nodes, meshes=[dict(primitives=prims)], skins=[skin], materials=M, extensionsUsed=['KHR_materials_emissive_strength'])
    if rot or pos:
        n = len(next(iter((rot or pos).values()))); T = add((np.arange(n) / fps).astype('f'), 'SCALAR', None, True); S, C = [], []
        for d, path_, kind in ((rot or {}, 'rotation', 'VEC4'), (pos or {}, 'translation', 'VEC3')):
            for b, v in d.items(): S.append(dict(input=T, output=add(np.asarray(v).astype('f'), kind), interpolation='LINEAR')); C.append(dict(sampler=len(S) - 1, target=dict(node=idx[b], path=path_)))
        J['animations'] = [dict(name=clip, samplers=S, channels=C)]
    while len(blob) % 4: blob.append(0)
    J.update(buffers=[dict(byteLength=len(blob))], bufferViews=views, accessors=acc)
    js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    with open(path, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(blob))); f.write(struct.pack('<I4s', len(js), b'JSON') + js); f.write(struct.pack('<I4s', len(blob), b'BIN\0') + blob)
