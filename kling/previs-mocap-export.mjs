import { previsMp4Limit } from "./previs-export.mjs";

const library = "https://cdn.jsdelivr.net/npm/mediabunny@1.66.7/dist/bundles/mediabunny.mjs";
const frameRate = 25;

export async function renderMotionMp4(shot, draw, motionDuration, signal, studio) {
  const { BufferTarget, CanvasSource, EncodedAudioPacketSource, EncodedPacket, Mp4OutputFormat, Output, canEncodeVideo } = await import(library);
  signal.throwIfAborted();
  const sourceDuration = Math.max(2, motionDuration);
  const duration = studio ? Math.max(3, Math.min(10, sourceDuration)) : sourceDuration;
  const canvas = document.createElement("canvas");
  canvas.width = studio ? 1280 : shot.width;
  canvas.height = studio ? 720 : shot.height;
  const bitmap = canvas.getContext("2d", { alpha: false });
  const videoOptions = { width: canvas.width, height: canvas.height, bitrate: studio ? 370_000 : 1_000_000 };
  if (!bitmap || !await canEncodeVideo("avc", videoOptions)) {
    throw new Error("이 브라우저에서는 MP4를 만들 수 없습니다. 최신 Chrome 또는 Edge의 HTTPS 페이지에서 다시 시도해 주세요.");
  }
  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target });
  const video = new CanvasSource(canvas, { codec: "avc", bitrate: videoOptions.bitrate, bitrateMode: "constant" });
  output.addVideoTrack(video, { frameRate });
  const audio = studio ? new EncodedAudioPacketSource("aac") : undefined;
  if (audio) output.addAudioTrack(audio);
  const cancel = () => { void output.cancel().catch(() => {}); };
  signal.addEventListener("abort", cancel, { once: true });
  try {
    signal.throwIfAborted();
    await output.start();
    const audioDuration = 1024 / 48_000;
    const audioData = Uint8Array.of(0x01, 0x18, 0x20, 0x07);
    const audioConfig = { decoderConfig: { codec: "mp4a.40.2", sampleRate: 48_000, numberOfChannels: 1, description: Uint8Array.of(0x11, 0x88) } };
    let audioIndex = 0;
    for (let frame = 0; frame < Math.ceil(duration * frameRate); frame++) {
      signal.throwIfAborted();
      const timestamp = frame / frameRate;
      const frameDuration = Math.min(1 / frameRate, duration - timestamp);
      draw(sourceDuration > duration ? timestamp * sourceDuration / duration : Math.min(timestamp, sourceDuration));
      bitmap.drawImage(shot, 0, 0, canvas.width, canvas.height);
      await video.add(timestamp, frameDuration);
      while (audio && audioIndex * audioDuration < timestamp + frameDuration) {
        const time = audioIndex * audioDuration;
        await audio.add(new EncodedPacket(audioData, "key", time, Math.min(audioDuration, duration - time)), audioIndex === 0 ? audioConfig : undefined);
        audioIndex++;
      }
    }
    video.close();
    audio?.close();
    await output.finalize();
    const clip = new Blob([target.buffer], { type: "video/mp4" });
    if (!target.buffer || !clip.size || (studio && clip.size > previsMp4Limit)) {
      throw new Error("Studio 참조 영상의 크기가 너무 큽니다. 동작을 조금 더 짧게 캡처해 주세요.");
    }
    return clip;
  } catch (error) {
    await output.cancel().catch(() => {});
    throw error;
  } finally {
    signal.removeEventListener("abort", cancel);
  }
}
