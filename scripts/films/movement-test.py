# The movement test: one person walks in, turns, punches a heavy bag, and the bag swings back into them.
# Writes projects/movement-test/scene.yaml (the new way) and, with a folder given, the same scene made the old way for comparing.
import math, os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
PUNCH, HIT, END = 5.75, 7.61, 10.5; W = 2*math.pi/2.98
def bag(t):   # a hanging weight: pushed at the punch, swings out, comes back, and loses most of its swing when it lands on somebody
    if t < PUNCH: return 0
    u = t - PUNCH; a = 27*(1 - math.exp(-u/.05))
    if t < HIT: return a*math.sin(W*u)*math.exp(-u*.03)
    x0, v0 = 27*math.sin(W*(HIT-PUNCH))*math.exp(-(HIT-PUNCH)*.03), 27*W*math.cos(W*(HIT-PUNCH))*.25
    u = t - HIT; return math.exp(-u*.22)*(x0*math.cos(W*u) + v0/W*math.sin(W*u))
def bag_yaml():
    keys = [(0, 0), (PUNCH, 0)] + [(PUNCH + i/12, bag(PUNCH + i/12)) for i in range(1, int((END - PUNCH)*12) + 1)]
    path = ', '.join('{t: %.3f, rotation: [0, 0, %.2f]}' % k for k in keys)
    return f'''  - id: bag
    shape: group
    position: [1.0, 3.3, 0]
    animate: {{path: [{path}]}}
    children:
      - {{id: chain, shape: cylinder, position: [0, -0.58, 0], radius: 0.012, height: 1.16, color: '#8b8f96', finish: metal}}
      - {{id: bag-body, shape: lathe, position: [0, -2.46, 0], profile: [[0, 0], [0.13, 0.01], [0.172, 0.07], [0.178, 0.5], [0.175, 1.0], [0.168, 1.25], [0.12, 1.31], [0, 1.32]], sides: 48, color: '#5b2a22', finish: satin}}
      - {{id: bag-band, shape: lathe, position: [0, -2.46, 0], profile: [[0.176, 1.0], [0.181, 1.01], [0.179, 1.09], [0.172, 1.1]], sides: 48, color: '#d8d2c4', finish: satin}}
'''
SET = '''film: Movement test
fps: 24
aspect: 1
lighting: day
bloom: 0.15
fill: 1.7
objects:
  - {id: floor, shape: box, position: [0, -0.05, 0], size: [16, 0.1, 14], color: '#8d8a84', texture: concrete}
  - {id: back-wall, shape: box, position: [0, 2.4, -6.2], size: [16, 5, 0.2], color: '#a7a39b', texture: concrete}
  - {id: side-wall, shape: box, position: [-5.6, 2.4, 0], size: [0.2, 5, 14], color: '#99958d', texture: concrete}
  - {id: beam, shape: box, position: [1.0, 3.38, -1.5], size: [0.16, 0.16, 9.4], color: '#4b4f55', finish: metal}
'''
SHOTS = f'''shots:
  - {{name: Movement test, length: {END}, move: static, camera: [0.85, 1.25, 6.2], target: [0.42, 1.0, 0], lens: 70}}
'''
def write(folder, who):
    os.makedirs(folder, exist_ok=True); open(os.path.join(folder, 'scene.yaml'), 'w', encoding='utf-8').write(SET + bag_yaml() + who + SHOTS)
NEW = f'''  - id: figure
    shape: person
    height: 1.82
    position: [-1.5, 0, -4.4]
    rotation: [0, 19, 0]
    skin: '#8a5636'
    hair: '#15100d'
    coat: '#2c4257'
    legs: '#3a4350'
    boots: '#1c1b1b'
    coat_length: 0.56
    braids: 11
    moves:
      - {{t: 0.15, do: walk, to: [0, 0, 0], speed: 1.45}}
      - {{t: 4.05, do: turn, face: 90, guard: true, at: [1, 1.5, 0]}}
      - {{t: {PUNCH}, do: punch, hand: right, at: [0.825, 1.38, 0.02]}}
      - {{t: 6.3, do: relax}}
      - {{t: 6.5, do: look, at: [1.2, 1.5, 5]}}
      - {{t: {HIT}, do: hit, from: [1, 0, 0], power: 0.8, shoulder: right}}
'''
write(os.path.join(ROOT, 'projects', 'movement-test'), NEW)

# The old way, for comparing: the same figure and timing, posed with the tools Shotline had before (walk, swing and path keys).
if len(sys.argv) > 1:
    import subprocess
    fig = subprocess.run(['node', '--no-warnings', os.path.join(HERE, 'movement-old.mjs'), str(PUNCH), str(HIT)], capture_output=True, text=True, encoding='utf-8'); assert fig.returncode == 0, fig.stderr
    write(sys.argv[1], '  - ' + fig.stdout.strip() + '\n')
