import { AnimationMixer, LoadingManager, LoopOnce, Texture, Vector3 } from "https://cdn.jsdelivr.net/npm/three@0.180.0/+esm";
import { FBXLoader } from "https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/loaders/FBXLoader.js/+esm";
import { blenderPathDuration, blenderPathSteps } from "./blender-camera.mjs";

globalThis.window = { innerWidth: 1920, innerHeight: 1080, URL: { createObjectURL: () => "" } };

function cameraKeyframes(buffer) {
  const manager = new LoadingManager().addHandler(/.*/, {
    setPath() { return this; },
    load() { return new Texture(); },
  });
  const scene = new FBXLoader(manager).parse(buffer, "");
  const cameras = [];
  scene.traverse(object => { if (object.isCamera) cameras.push(object); });
  if (!cameras.length) throw new Error("No FBX camera.");
  const cameraTracks = camera => {
    const names = new Set();
    for (let object = camera; object; object = object.parent) names.add(object.name);
    return scene.animations.find(clip => clip.tracks.some(track => names.has(track.name.slice(0, track.name.lastIndexOf(".")))));
  };
  const camera = cameras.find(cameraTracks) ?? cameras[0];
  const clip = cameraTracks(camera);
  const mixer = clip && new AnimationMixer(scene);
  if (mixer) {
    const action = mixer.clipAction(clip).setLoop(LoopOnce, 1);
    action.clampWhenFinished = true;
    action.play();
  }

  const position = new Vector3();
  const direction = new Vector3();
  return Array.from({ length: mixer ? blenderPathSteps + 1 : 1 }, (_, step) => {
    const progress = step / blenderPathSteps;
    if (mixer) mixer.setTime(progress * clip.duration);
    return {
      time: progress * blenderPathDuration,
      position: camera.getWorldPosition(position).toArray(),
      direction: camera.getWorldDirection(direction).toArray(),
    };
  });
}

self.onmessage = ({ data }) => {
  try {
    self.postMessage(cameraKeyframes(data));
  } catch {
    self.postMessage(null);
  }
};
