import { AnimationMixer, LoadingManager, LoopOnce, Texture, Vector3 } from "https://cdn.jsdelivr.net/npm/three@0.180.0/+esm";
import { FBXLoader } from "https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/loaders/FBXLoader.js/+esm";
import { captureRate, createPoseSolver } from "./previs-mocap-pose.mjs";

const key = name => name.toLowerCase().replace(/[^a-z0-9]/g, "");
const hipsNames = ["hips", "pelvis", "hip", "bip01pelvis"];
const headNames = ["head", "bip01head"];
const aliases = {
  shoulder: ["arm", "upperarm"], elbow: ["forearm", "lowerarm", "elbow"], wrist: ["hand", "wrist"],
  hip: ["upleg", "upperleg", "thigh", "hip"], knee: ["leg", "lowerleg", "shin", "calf", "knee"],
  ankle: ["foot", "ankle"], toe: ["toebase", "toe", "ball", "toes"],
};

function boneMatches(name, alias) {
  const normalized = key(name);
  return normalized === alias || normalized.replace(/\d+$/, "").endsWith(alias);
}

function skeletons(model) {
  const rigs = [];
  model.traverse(hips => {
    if (!hips.isBone || !hipsNames.some(alias => boneMatches(hips.name, alias))) return;
    const bones = [];
    hips.traverse(bone => { if (bone.isBone) bones.push(bone); });
    const seek = names => {
      for (const name of names) {
        const bone = bones.find(candidate => boneMatches(candidate.name, name));
        if (bone) return bone;
      }
    };
    const rig = { hips, head: seek(headNames) };
    for (const [side, short] of [["left", "l"], ["right", "r"]]) {
      for (const [part, names] of Object.entries(aliases)) rig[`${side}${part}`] = seek(names.flatMap(name =>
        [`${side}${name}`, `${name}${side}`, `${name}${short}`, `${short}${name}`]));
    }
    if (Object.entries(rig).every(([part, bone]) => bone || part.endsWith("toe"))) rigs.push(rig);
  });
  return rigs;
}

function readCapture(buffer) {
  const manager = new LoadingManager().addHandler(/.*/, {
    setPath(path) { this.path = path; return this; },
    load() { return new Texture(); },
  });
  globalThis.window = { innerWidth: 640, innerHeight: 360, URL: { createObjectURL: () => "blob:unused" } };
  const model = new FBXLoader(manager).parse(buffer, "");
  const rigs = skeletons(model);
  if (!rigs.length) throw new Error("지원되는 전신 뼈대를 찾지 못했습니다. RGB Mocap의 Generic/Blender 또는 Mixamo FBX로 내보내 주세요.");
  const tracksRig = (clip, rig) => {
    const bones = new Set(Object.values(rig).filter(Boolean).map(bone => bone.name));
    return clip.tracks.some(track => bones.has(track.name.slice(0, track.name.lastIndexOf("."))));
  };
  const animations = model.animations.filter(clip => Number.isFinite(clip.duration) && clip.duration > 0);
  const clip = animations.find(animation => rigs.some(rig => tracksRig(animation, rig)));
  if (!clip) throw new Error("FBX에 재생할 전신 애니메이션이 없습니다.");
  if (clip.duration > 60) throw new Error("FBX는 60초 이하로 잘라서 다시 가져와 주세요. Studio 참조 영상은 한 번에 최대 10초입니다.");
  const rig = rigs.find(candidate => tracksRig(clip, candidate));
  const mixer = new AnimationMixer(model);
  const action = mixer.clipAction(clip).setLoop(LoopOnce, 1);
  action.clampWhenFinished = true;
  action.play();
  const solve = createPoseSolver();
  let origin, scale;
  const sampleCount = Math.ceil(clip.duration * captureRate);
  const frames = Array.from({ length: sampleCount + 1 }, (_, step) => {
    const time = Math.min(step / captureRate, clip.duration);
    mixer.setTime(time);
    model.updateMatrixWorld(true);
    const source = Object.fromEntries(Object.entries(rig).map(([part, bone]) => [part, bone?.getWorldPosition(new Vector3())]));
    source.chest = source.leftshoulder.clone().lerp(source.rightshoulder, .5);
    if (!origin) {
      origin = source.hips.clone();
      const legLength = source.lefthip.distanceTo(source.leftknee) + source.leftknee.distanceTo(source.leftankle);
      scale = .745 / Math.max(1e-5, legLength);
    }
    const travel = source.hips.clone().sub(origin).multiplyScalar(scale);
    return { time, pose: solve(source, travel) };
  });
  return { duration: clip.duration, frames };
}

self.onmessage = ({ data }) => {
  try {
    self.postMessage({ clip: readCapture(data) });
  } catch (error) {
    self.postMessage({ error: error.message.startsWith("FBX") || error.message.startsWith("지원되는") ? error.message : "FBX 파일을 읽지 못했습니다. 애니메이션이 포함된 RGB Mocap FBX인지 확인해 주세요." });
  }
};
