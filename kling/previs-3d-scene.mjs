import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js";
import { createShapeDrag } from "./previs-shape-drag.mjs";
import { createTransformHandles } from "./previs-transform-handles.mjs";
import { createCaptureRig, poseAtTime } from "./previs-mocap-pose.mjs";

export const shotWidth = 640;
export const shotHeight = 360;
const shotAspect = shotWidth / shotHeight;
const gridSize = 12;
const wallPosition = new THREE.Vector3(2.25, 1.25, .9);
const wallSize = new THREE.Vector3(.22, 2.5, 5.6);
const stageTarget = new THREE.Vector3(0, .35, .5);
const aimOffset = new THREE.Vector3(0, 1.08, 0);
const guideLayer = 1;
const selectionColor = 0xffb48a;
const snapColor = 0xa7f0cd;

function box(parent, size, position, color) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshLambertMaterial({ color }));
  mesh.position.set(...position);
  parent.add(mesh);
  return mesh;
}

function placeableWallGeometry(type) {
  const width = 2.2, height = 2.5, depth = .22;
  if (type === "wall") return new THREE.BoxGeometry(width, height, depth);

  const left = -width / 2, right = width / 2, bottom = -height / 2, top = height / 2;
  const profile = new THREE.Shape();
  profile.moveTo(left, bottom);
  if (type === "door-wall") {
    const halfOpening = .54, lintel = bottom + 2.12;
    profile.lineTo(-halfOpening, bottom);
    profile.lineTo(-halfOpening, lintel);
    profile.lineTo(halfOpening, lintel);
    profile.lineTo(halfOpening, bottom);
  }
  profile.lineTo(right, bottom);
  profile.lineTo(right, top);
  profile.lineTo(left, top);
  profile.closePath();

  if (type === "window-wall") {
    const halfOpening = .68, halfHeight = .52;
    const opening = new THREE.Path();
    opening.moveTo(-halfOpening, -halfHeight);
    opening.lineTo(-halfOpening, halfHeight);
    opening.lineTo(halfOpening, halfHeight);
    opening.lineTo(halfOpening, -halfHeight);
    opening.closePath();
    profile.holes.push(opening);
  }

  const geometry = new THREE.ExtrudeGeometry(profile, { depth, bevelEnabled: false });
  geometry.translate(0, 0, -depth / 2);
  Object.assign(geometry.parameters, { width, height, depth });
  return geometry;
}

function makeRenderer(canvas, options) {
  return new THREE.WebGLRenderer({ canvas, antialias: true, ...options });
}

export function createPrevisScene(stageCanvas, shotCanvas) {
  const stageRenderer = makeRenderer(stageCanvas);
  stageRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  let shotRenderer;
  try {
    shotRenderer = makeRenderer(shotCanvas, { preserveDrawingBuffer: true });
  } catch (error) {
    stageRenderer.dispose();
    stageRenderer.forceContextLoss();
    throw error;
  }
  shotRenderer.setSize(shotWidth, shotHeight, false);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x111720);
  scene.add(new THREE.HemisphereLight(0xf0f4fa, 0x777c86, 2.1));
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
  keyLight.position.set(-3, 7, 4);
  scene.add(keyLight);
  const floor = box(scene, [12, .08, 12], [0, -.06, .5], 0x242a32);
  floor.material.color.multiplyScalar(.65);
  const grid = new THREE.GridHelper(gridSize, 24, 0x454f5d, 0x313843);
  grid.position.z = .5;
  scene.add(grid);
  const wall = box(scene, wallSize.toArray(), wallPosition.toArray(), 0x656a70);
  const wallBounds = new THREE.Box3();
  const wallInverse = new THREE.Matrix4();
  const wallHalfSize = new THREE.Vector3();
  const wallStart = new THREE.Vector3();
  const wallEnd = new THREE.Vector3();

  const subject = new THREE.Group();
  scene.add(subject);
  const head = box(subject, [.36, .38, .34], [0, 1.63, 0], 0x5db9fb);
  box(subject, [.5, .61, .28], [0, 1.11, 0], 0x318fea);
  for (const side of [-1, 1]) {
    box(subject, [.14, .56, .2], [side * .34, 1.08, 0], 0x318fea);
    box(subject, [.2, .78, .24], [side * .135, .4, 0], 0x2866ba);
  }
  const personParts = [...subject.children];
  const captureRigs = new WeakMap();
  const motions = new Map();
  let motionPreview;
  function showMotion(person, pose) {
    if (pose && !captureRigs.has(person)) captureRigs.set(person, createCaptureRig(person));
    captureRigs.get(person)?.show(pose);
  }

  function endMotionPreview() {
    if (motionPreview && !motions.has(motionPreview.person)) showMotion(motionPreview.person);
    motionPreview = undefined;
  }

  const spawnColumns = [-1, 1, 0, -2, -3, -4];
  const objectAngles = new Map([[subject, { x: 0, y: 0, z: 0 }], [wall, { x: 0, y: 0, z: 0 }]]);
  const objectBounds = new THREE.Box3();
  const overviewPoint = new THREE.Vector3();
  let backOfStage = -5.5;
  let nextSpawn = 0;
  const faceBounds = [];
  for (const horizontal of [-.18, .18]) {
    for (const vertical of [-.19, .19]) {
      for (const depth of [-.17, .17]) {
        faceBounds.push(new THREE.Vector3(horizontal, vertical, depth).add(head.position));
      }
    }
  }

  const rig = new THREE.Group();
  scene.add(rig);
  box(rig, [.35, .24, .34], [0, 0, 0], 0x8a8d92);
  box(rig, [.2, .16, .17], [0, 0, -.23], 0x777b81);
  box(rig, [.12, .08, .14], [0, .16, .04], 0xa9acb0);
  const heading = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, -.32), new THREE.Vector3(0, 0, -.9)]),
    new THREE.LineDashedMaterial({ color: 0xa9b5c4, dashSize: .09, gapSize: .06 }),
  );
  heading.computeLineDistances();
  rig.add(heading);
  rig.traverse(object => object.layers.set(guideLayer));

  const orthographicStage = new THREE.OrthographicCamera(-6, 6, 5, -5, .1, 50);
  const perspectiveStage = new THREE.PerspectiveCamera(50, 1, .1, 100);
  orthographicStage.layers.enable(guideLayer);
  perspectiveStage.layers.enable(guideLayer);
  let stage = orthographicStage;
  let stageView;
  const handles = createTransformHandles(stageCanvas);
  const orbitOffset = new THREE.Vector3();
  const orbitAngles = new THREE.Spherical();
  const shot = new THREE.PerspectiveCamera(43, shotAspect, .1, 35);
  const aim = new THREE.PerspectiveCamera();
  const target = new THREE.Vector3();
  const point = new THREE.Vector3();
  const facing = new THREE.Quaternion();
  const ray = new THREE.Ray();
  const mouseRay = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const intersection = new THREE.Vector3();
  const offset = new THREE.Vector3();
  const headCorner = new THREE.Vector3();
  let shapeDrag;
  let shapeSnapped = false;

  function aimAtSubject(frame) {
    aim.position.copy(frame.position);
    aim.lookAt(target.copy(subject.position).add(aimOffset));
    frame.rotation.copy(aim.quaternion);
  }

  const frames = [[-1.35, 1.35, 4.4], [-.25, 1.4, 4.05], [.95, 1.45, 3.7]].map(position => {
    const frame = { position: new THREE.Vector3(...position), rotation: new THREE.Quaternion() };
    aimAtSubject(frame);
    return frame;
  });

  function guide(object) {
    object.layers.set(guideLayer);
    scene.add(object);
    return object;
  }

  const pathLines = frames.slice(1).map(() => {
    const line = guide(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
      new THREE.LineBasicMaterial({ color: 0xf2a079 }),
    ));
    line.frustumCulled = false;
    return line;
  });
  const markers = frames.map(() => guide(new THREE.Mesh(
    new THREE.SphereGeometry(.075, 10, 8), new THREE.MeshBasicMaterial({ color: 0xf2a079, depthTest: false }),
  )));
  const selection = guide(new THREE.BoxHelper(rig, selectionColor));

  function setStageView(view) {
    stageView = view;
    const { zoom } = stage;
    stage = view === "perspective" ? perspectiveStage : orthographicStage;
    stage.zoom = zoom;
    if (view === "top") stage.position.set(stageTarget.x, 12, stageTarget.z);
    else if (view === "front") stage.position.set(stageTarget.x, stageTarget.y, 12);
    else stage.position.set(-6.7, 6, 9);
    stage.up.set(...(view === "top" ? [0, 0, -1] : [0, 1, 0]));
    stage.lookAt(stageTarget);
    stage.updateMatrixWorld();
    resize();
  }
  setStageView("overview");

  function resize() {
    const { clientWidth: width, clientHeight: height } = stageCanvas;
    if (!width || !height) return;
    const aspect = width / height;
    const perspective = stage.isPerspectiveCamera;
    const distance = perspective ? stage.position.distanceTo(stageTarget) : 0;
    const halfFovTangent = perspective ? Math.tan(THREE.MathUtils.degToRad(stage.fov / 2)) : 0;
    let fittedDistance = stage.near;
    let left = Infinity, right = -Infinity, bottom = Infinity, top = -Infinity;
    for (const [horizontal, vertical, depth] of [
      [-6, 0, backOfStage], [6, 0, backOfStage], [-6, 0, 6.5], [6, 0, 6.5],
      [6, 4.25, backOfStage], [-6, 4.25, backOfStage],
    ]) {
      overviewPoint.set(horizontal, vertical, depth).applyMatrix4(stage.matrixWorldInverse);
      if (perspective) {
        const extent = Math.max(Math.abs(overviewPoint.x) / aspect, Math.abs(overviewPoint.y));
        fittedDistance = Math.max(fittedDistance, distance + overviewPoint.z + 1.08 * extent / halfFovTangent);
        continue;
      }
      left = Math.min(left, overviewPoint.x);
      right = Math.max(right, overviewPoint.x);
      bottom = Math.min(bottom, overviewPoint.y);
      top = Math.max(top, overviewPoint.y);
    }
    if (perspective) {
      stage.aspect = aspect;
      stage.position.sub(stageTarget).setLength(fittedDistance).add(stageTarget);
      stage.updateMatrixWorld();
    } else {
      const halfHeight = Math.max(top - bottom, (right - left) / aspect) * .54;
      const centerX = (left + right) / 2;
      const centerY = (bottom + top) / 2;
      stage.left = centerX - halfHeight * aspect;
      stage.right = centerX + halfHeight * aspect;
      stage.top = centerY + halfHeight;
      stage.bottom = centerY - halfHeight;
    }
    stage.updateProjectionMatrix();
    stageRenderer.setSize(width, height, false);
  }

  function poseAt(time) {
    time = Math.min(time, frames.length - 1);
    const section = Math.min(Math.floor(time), frames.length - 2);
    const blend = time - section;
    const start = frames[section];
    const end = frames[section + 1];
    shot.position.copy(point.lerpVectors(start.position, end.position, blend));
    shot.quaternion.copy(facing.slerpQuaternions(start.rotation, end.rotation, blend));
    shot.updateMatrixWorld();
  }

  function cropsFace(animated = false) {
    const capturedHead = animated && captureRigs.get(subject)?.head;
    if (capturedHead && capturedHead !== head) capturedHead.updateWorldMatrix(true, false);
    return faceBounds.some(corner => {
      if (capturedHead && capturedHead !== head) {
        headCorner.set(corner.x / .36, (corner.y - head.position.y) / .38, corner.z / .34).applyMatrix4(capturedHead.matrixWorld);
      } else headCorner.copy(corner).applyMatrix4(subject.matrixWorld);
      headCorner.project(shot);
      return Math.abs(headCorner.x) >= 1 || Math.abs(headCorner.y) >= 1 || Math.abs(headCorner.z) >= 1;
    });
  }

  function hitsWall(start, end) {
    wallStart.copy(start).applyMatrix4(wallInverse);
    wallEnd.copy(end).applyMatrix4(wallInverse);
    if (wallBounds.containsPoint(wallStart) || wallBounds.containsPoint(wallEnd)) return true;
    ray.origin.copy(wallStart);
    ray.direction.subVectors(wallEnd, wallStart);
    const length = ray.direction.length();
    if (!length) return false;
    ray.direction.divideScalar(length);
    return !!ray.intersectBox(wallBounds, intersection) && intersection.distanceToSquared(wallStart) <= length * length;
  }

  function checkPath(selectedFrame) {
    subject.updateMatrixWorld();
    wall.updateMatrixWorld();
    wallInverse.copy(wall.matrixWorld).invert();
    wallHalfSize.setScalar(.2).divide(wall.scale).addScaledVector(wallSize, .5);
    wallBounds.max.copy(wallHalfSize);
    wallBounds.min.copy(wallHalfSize).negate();
    let blockedByWall = false;
    for (const [index, line] of pathLines.entries()) {
      const start = frames[index].position;
      const end = frames[index + 1].position;
      const blocked = hitsWall(start, end);
      const positions = line.geometry.attributes.position;
      positions.setXYZ(0, start.x, start.y, start.z);
      positions.setXYZ(1, end.x, end.y, end.z);
      positions.needsUpdate = true;
      line.material.color.setHex(blocked ? 0xff5c6c : 0xf2a079);
      blockedByWall ||= blocked;
    }
    for (const [index, marker] of markers.entries()) {
      marker.position.copy(frames[index].position);
      marker.visible = index !== selectedFrame;
    }
    for (let sample = 0; sample <= 120; sample++) {
      poseAt(sample / 60);
      if (cropsFace()) return { face: true, wall: blockedByWall };
    }
    return { face: false, wall: blockedByWall };
  }

  function renderStage(selectedObject) {
    handles.render(selectedObject?.isMesh ? selectedObject : undefined, stage);
    stageRenderer.render(scene, stage);
  }

  function zoomStage(delta, selectedObject) {
    const zoom = THREE.MathUtils.clamp(stage.zoom * Math.exp(-delta * .0015), .5, 2);
    if (zoom === stage.zoom) return;
    stage.zoom = zoom;
    stage.updateProjectionMatrix();
    renderStage(selectedObject);
  }

  function orbitStage(horizontal, vertical, selectedObject) {
    if (stage.isOrthographicCamera) stageView = "overview";
    orbitAngles.setFromVector3(orbitOffset.subVectors(stage.position, stageTarget));
    orbitAngles.theta -= horizontal * .008;
    orbitAngles.phi -= vertical * .008;
    orbitAngles.makeSafe();
    stage.position.copy(orbitOffset.setFromSpherical(orbitAngles)).add(stageTarget);
    stage.up.set(0, 1, 0);
    stage.lookAt(stageTarget);
    stage.updateMatrixWorld();
    renderStage(selectedObject);
  }

  function render(time, selectedObject) {
    poseAt(time);
    for (const [person, clip] of motions) showMotion(person, poseAtTime(clip, time));
    if (motionPreview) showMotion(motionPreview.person, motionPreview.pose);
    rig.position.copy(shot.position);
    rig.quaternion.copy(shot.quaternion);
    selection.visible = !!selectedObject;
    if (selection.visible) selection.setFromObject(stageObject(selectedObject));
    renderStage(selectedObject);
    shotRenderer.render(scene, shot);
    return cropsFace(true) || wallBounds.containsPoint(wallStart.copy(shot.position).applyMatrix4(wallInverse));
  }

  function pointRay(event) {
    const bounds = stageCanvas.getBoundingClientRect();
    pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1, 1 - (event.clientY - bounds.top) / bounds.height * 2);
    mouseRay.setFromCamera(pointer, stage);
  }

  function pickObject(event, frameIndex) {
    pointRay(event);
    mouseRay.layers.enable(guideLayer);
    const hit = mouseRay.intersectObjects([...rig.children.filter(child => child.isMesh), ...objectAngles.keys()], true)[0];
    let object = hit?.object;
    while (object && object !== rig && !objectAngles.has(object)) object = object.parent;
    if (object === rig) object = "camera";
    if (object === subject) object = "subject";
    if (!object) {
      let nearest = 22;
      for (const candidate of ["camera", ...objectAngles.keys()]) {
        if (candidate.isMesh) continue;
        if (candidate === "camera") point.copy(objectPosition(candidate, frameIndex));
        else point.copy(aimOffset).applyMatrix4(candidate.matrixWorld);
        point.project(stage);
        const distance = Math.hypot((pointer.x - point.x) * stageCanvas.clientWidth / 2, (pointer.y - point.y) * stageCanvas.clientHeight / 2);
        if (distance >= nearest) continue;
        nearest = distance;
        object = candidate === subject ? "subject" : candidate;
      }
    }
    return object;
  }

  function stageObject(object) {
    return object === "camera" ? rig : object === "subject" ? subject : object;
  }

  function objectPosition(object, frameIndex) {
    return object === "camera" ? frames[frameIndex].position : stageObject(object).position;
  }

  function moveTo(position, horizontal, depth) {
    position.x = THREE.MathUtils.clamp(horizontal, -4.5, 4.5);
    position.z = THREE.MathUtils.clamp(depth, -4, 5);
  }

  function groundObject(object) {
    object.position.y -= objectBounds.setFromObject(object).min.y;
  }

  function maxScalePercent(shape, axis) {
    const dimension = { x: "width", y: "height", z: "depth" }[axis];
    return Math.floor(gridSize * 100 / shape.geometry.parameters[dimension]);
  }

  function createObject(type, horizontal, depth) {
    let object;
    if (type === "person") {
      object = subject.clone(false);
      object.add(...personParts.map(part => part.clone()));
      object.position.set(horizontal, 0, depth);
      object.rotation.set(0, 0, 0);
      scene.add(object);
    } else if (type === "wall" || type === "door-wall" || type === "window-wall") {
      const geometry = placeableWallGeometry(type);
      object = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color: 0x656a70 }));
      object.position.set(horizontal, geometry.parameters.height / 2, depth);
      scene.add(object);
    } else {
      object = box(scene, [.6, 1.2, .5], [horizontal, .6, depth], 0x85888d);
    }
    object.userData.previsType = type;
    objectAngles.set(object, { x: 0, y: 0, z: 0 });
    return object;
  }

  function snapshotTransform(object) {
    return { position: object.position.toArray(), scale: object.scale.toArray(), angles: { ...objectAngles.get(object) } };
  }

  function restoreTransform(object, { position, scale, angles }) {
    object.position.fromArray(position);
    object.scale.fromArray(scale);
    object.rotation.set(...[angles.x, angles.y, angles.z].map(degrees => THREE.MathUtils.degToRad(degrees % 360)));
    objectAngles.set(object, { ...angles });
  }

  const stageObjects = () => [...objectAngles.keys()].filter(object => object !== wall);

  return {
    resize, render, checkPath, setStageView,
    get stageView() { return stageView; },
    motionTargetIndex(selection) { return stageObjects().indexOf(stageObject(selection)); },
    motionSelectionAt(index) { return index === 0 ? "subject" : stageObjects()[index]; },
    motionTarget(selection) {
      const object = stageObject(selection);
      return object === subject || (object?.userData.previsType === "person" && objectAngles.has(object)) ? object : undefined;
    },
    previewMotion(person, pose) { motionPreview = { person, pose }; },
    endMotionPreview,
    setMotion(person, clip) { motions.set(person, clip); },
    get motionDuration() { return Math.max(0, ...Array.from(motions.values(), clip => clip.duration)); },
    get motionKeyframes() { return Array.from(motions.values()).reduce((total, clip) => total + clip.frames.length, 0); },
    snapshot() {
      return {
        frames: frames.map(({ position, rotation }) => ({ position: position.toArray(), rotation: rotation.toArray() })),
        objects: stageObjects().map(object => ({
          type: object === subject ? "subject" : object.userData.previsType,
          ...snapshotTransform(object),
          ...(motions.has(object) && { motion: motions.get(object) }),
        })),
        wall: snapshotTransform(wall),
        nextSpawn, backOfStage,
      };
    },
    restore(state) {
      endMotionPreview();
      for (const person of motions.keys()) showMotion(person);
      motions.clear();
      for (const object of objectAngles.keys()) {
        if (object === subject || object === wall) continue;
        scene.remove(object);
        objectAngles.delete(object);
        if (object.isMesh) {
          object.geometry.dispose();
          object.material.dispose();
        }
      }
      frames.forEach(({ position, rotation }, index) => {
        position.fromArray(state.frames[index].position);
        rotation.fromArray(state.frames[index].rotation);
      });
      restoreTransform(wall, state.wall ?? { position: wallPosition.toArray(), scale: [1, 1, 1], angles: { x: 0, y: 0, z: 0 } });
      for (const entry of state.objects) {
        const { type, position } = entry;
        const object = type === "subject" ? subject : createObject(type, position[0], position[2]);
        restoreTransform(object, entry);
        if (entry.motion) motions.set(object, entry.motion);
      }
      nextSpawn = state.nextSpawn;
      backOfStage = state.backOfStage;
      resize();
    },
    addObject(type) {
      let horizontal, depth;
      do {
        horizontal = spawnColumns[nextSpawn % spawnColumns.length];
        depth = -.8 - Math.floor(nextSpawn / spawnColumns.length) * .9;
        nextSpawn++;
      } while (Math.hypot(horizontal - subject.position.x, depth - subject.position.z) < .85);
      if (depth - 2 < backOfStage) {
        backOfStage = depth - 2;
        resize();
      }
      return createObject(type, horizontal, depth);
    },
    objectAngles: object => objectAngles.get(stageObject(object)),
    affectsPath: object => object === "camera" || object === "subject" || object === wall,
    orbitStage,
    zoomStage,
    pickObject,
    startTransform: handles.start,
    maxScalePercent,
    scaleShape(shape, axis, percent) {
      shape.scale[axis] = THREE.MathUtils.clamp(Math.round(percent), 25, maxScalePercent(shape, axis)) / 100;
      groundObject(shape);
    },
    rotateObject(selection, axis, degrees) {
      const object = stageObject(selection);
      const angles = objectAngles.get(object);
      angles[axis] = degrees;
      object.rotation[axis] = THREE.MathUtils.degToRad(degrees % 360);
      if (captureRigs.has(object)) showMotion(object);
      groundObject(object);
    },
    aimAt: frameIndex => aimAtSubject(frames[frameIndex]),
    height: frameIndex => frames[frameIndex].position.y,
    setHeight: (frameIndex, height) => { frames[frameIndex].position.y = height; },
    nudge(object, frameIndex, horizontal, depth) {
      const position = objectPosition(object, frameIndex);
      moveTo(position, position.x + horizontal, position.z + depth);
    },
    startDrag(event, frameIndex) {
      const object = pickObject(event, frameIndex);
      if (!object) return;
      if (object === wall) return wall;
      const position = objectPosition(object, frameIndex);
      const front = stageView === "front";
      dragPlane.normal.set(0, front ? 0 : 1, front ? 1 : 0);
      dragPlane.constant = -dragPlane.normal.dot(position);
      if (!mouseRay.ray.intersectPlane(dragPlane, intersection)) return;
      offset.subVectors(position, intersection);
      if (object.isMesh) {
        const targets = [...objectAngles.keys()].filter(candidate => candidate.isMesh && candidate !== object);
        shapeDrag = createShapeDrag(object, targets, grid.position, gridSize);
      }
      return object;
    },
    drag(event, object, frameIndex) {
      if (object === wall) return false;
      pointRay(event);
      if (!mouseRay.ray.intersectPlane(dragPlane, intersection)) return;
      const horizontal = intersection.x + offset.x;
      const depth = intersection.z + offset.z;
      if (object.isMesh && shapeDrag) {
        shapeSnapped = shapeDrag(horizontal, depth);
        selection.material.color.setHex(shapeSnapped ? snapColor : selectionColor);
      } else moveTo(objectPosition(object, frameIndex), horizontal, depth);
    },
    endDrag() {
      shapeDrag = undefined;
      if (!shapeSnapped) return;
      shapeSnapped = false;
      selection.material.color.setHex(selectionColor);
      stageRenderer.render(scene, stage);
    },
  };
}
