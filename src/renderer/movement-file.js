// Reads a recorded movement (an .fbx from Mixamo) and turns it into plain numbers our people can follow, 60 times a second.
// Works from where the joints are, not from the file's own bone settings, so any size or build of figure will do.
import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

const RATE = 60;
const NEED = ['Hips', 'Spine', 'Neck', 'Head', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'];
const MORE = ['HeadTop_End', 'LeftHandMiddle1', 'LeftHandMiddle2', 'LeftHandMiddle3', 'RightHandMiddle1', 'RightHandMiddle2', 'RightHandMiddle3'];

export function readMovement(data) {
  let root;
  try { root = new FBXLoader().parse(data, ''); } catch (e) { throw new Error(`it isn't an FBX movement Shotline can read (${e.message || e})`); }
  const bones = {};
  root.traverse((o) => { const n = o.name.replace(/^mixamorig\d*[:_]?/i, ''); if (!bones[n]) bones[n] = o; });
  const missing = NEED.filter((n) => !bones[n]);
  if (missing.length) throw new Error(`it has no ${missing.slice(0, 3).join(', ')} joint. Use a movement from mixamo.com, downloaded as FBX`);
  const upper = bones.Spine2 || bones.Spine1 || bones.Spine, clip = (root.animations || []).slice().sort((a, b) => b.duration - a.duration)[0];
  if (!clip || !clip.tracks.length || clip.duration < 0.05) throw new Error('there is no movement in it, only a figure');
  const mixer = new THREE.AnimationMixer(root), act = mixer.clipAction(clip); act.setLoop(THREE.LoopOnce); act.clampWhenFinished = true; act.play();
  const count = Math.max(2, Math.round(clip.duration * RATE) + 1), names = [...NEED, ...MORE.filter((n) => bones[n])], at = Object.fromEntries(names.map((n) => [n, []])), turns = { Hips: [], Chest: [], Head: [] }, v = new THREE.Vector3(), q = new THREE.Quaternion();
  for (let i = 0; i < count; i++) {
    mixer.setTime(Math.min(clip.duration - 1e-4, i / RATE)); root.updateMatrixWorld(true);
    for (const n of names) at[n].push(bones[n].getWorldPosition(v).toArray());
    for (const [n, b] of [['Hips', bones.Hips], ['Chest', upper], ['Head', bones.Head]]) turns[n].push(b.getWorldQuaternion(q).toArray());
  }
  if (Object.values(at).some((row) => row.some((p) => p.some((x) => !Number.isFinite(x))))) throw new Error('some of its numbers are broken');
  return { count, seconds: (count - 1) / RATE, at, turns };
}
const files = new Map();
export const loadMovement = (url) => { if (!files.has(url)) files.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error('it could not be opened'); return r.arrayBuffer(); }).then(readMovement)); return files.get(url); };
