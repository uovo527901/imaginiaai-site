export const captureLimit = 10;

export function waitForMedia(video, name, signal, start, timeoutMessage = "영상 프레임을 읽는 데 시간이 너무 오래 걸립니다.") {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const timeout = setTimeout(() => finish(new Error(timeoutMessage)), 12_000);
    const onEvent = () => finish();
    const onError = () => finish(new Error("이 영상 형식을 브라우저에서 재생할 수 없습니다."));
    const onAbort = () => finish(signal.reason);
    function finish(error) {
      clearTimeout(timeout);
      video.removeEventListener(name, onEvent);
      video.removeEventListener("error", onError);
      signal.removeEventListener("abort", onAbort);
      if (error) reject(error);
      else resolve();
    }
    video.addEventListener(name, onEvent, { once: true });
    video.addEventListener("error", onError, { once: true });
    signal.addEventListener("abort", onAbort, { once: true });
    try {
      start();
      if (video.error) onError();
    } catch (error) { finish(error); }
  });
}

export async function prepareMocapVideo(video, url, signal) {
  await waitForMedia(video, "loadedmetadata", signal, () => { video.src = url; }, "영상 정보를 읽는 데 시간이 너무 오래 걸립니다.");
  if (!Number.isFinite(video.duration) || video.duration <= 0 || !video.videoWidth || !video.videoHeight) {
    throw new Error("영상 길이나 화면 크기를 확인할 수 없습니다. 다른 영상 파일을 선택해 주세요.");
  }
  if (video.duration > captureLimit) throw new Error("10초 이하로 줄여주세요");
}
