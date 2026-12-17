const draftKey = 'imaginiaai:previs:scene:v1';

export function emptySceneDraft() {
  return {
    people: [], props: [], setItems: [], offsets: {}, selection: {},
    camera: { position: null, orbit: { yaw: 0, pitch: 0 }, height: 1.2, distance: 1.1, view: 'front', aim: false, stageZoom: 1 },
    timeline: { time: 0, path: [{ x: 0, z: 520, h: 1.35, label: '1.35m' }, { x: 520, z: -80, h: 1.8, label: '하이 1.8m' }, { x: -520, z: -80, h: .9, label: '0.9m' }] },
  };
}

export function loadSceneDraft() {
  const empty = emptySceneDraft();
  try {
    const draft = JSON.parse(localStorage.getItem(draftKey));
    if (!Array.isArray(draft?.people) || !Array.isArray(draft.props) || !Array.isArray(draft.setItems)) return empty;
    return { ...empty, ...draft, camera: { ...empty.camera, ...draft.camera }, timeline: { ...empty.timeline, ...draft.timeline } };
  } catch {
    return empty;
  }
}

export function saveSceneDraft(draft) {
  try {
    const saved = JSON.stringify(draft);
    if (localStorage.getItem(draftKey) !== saved) localStorage.setItem(draftKey, saved);
    return true;
  } catch {
    return false;
  }
}
