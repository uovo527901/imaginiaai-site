const wavRate = 16_000;
const maxSamples = wavRate * 3.8;

function wave(samples, length) {
  const audio = new ArrayBuffer(44 + length * 2);
  const header = new DataView(audio);
  header.setUint32(0, 0x52494646);
  header.setUint32(4, audio.byteLength - 8, true);
  header.setUint32(8, 0x57415645);
  header.setUint32(12, 0x666d7420);
  header.setUint32(16, 16, true);
  header.setUint16(20, 1, true);
  header.setUint16(22, 1, true);
  header.setUint32(24, wavRate, true);
  header.setUint32(28, wavRate * 2, true);
  header.setUint16(32, 2, true);
  header.setUint16(34, 16, true);
  header.setUint32(36, 0x64617461);
  header.setUint32(40, length * 2, true);
  for (let index = 0; index < length; index++) header.setInt16(44 + index * 2, samples[index], true);
  return audio;
}

class PromptVoiceProcessor extends AudioWorkletProcessor {
  samples = new Int16Array(maxSamples);
  length = 0;
  spoken = 0;
  quiet = 0;
  phase = 0;
  sum = 0;
  count = 0;
  ended = false;

  constructor() {
    super();
    this.port.onmessage = ({ data }) => {
      if (data !== "flush" || this.ended) return;
      this.ended = true;
      this.send();
      this.port.postMessage("flushed");
    };
  }

  send() {
    if (this.spoken >= wavRate * 0.055) {
      const audio = wave(this.samples, this.length);
      this.port.postMessage(audio, [audio]);
    }
    this.length = this.spoken = this.quiet = 0;
  }

  process(inputs) {
    if (this.ended) return false;
    const channel = inputs[0]?.[0];
    if (!channel?.length) return true;
    let energy = 0;
    for (const sample of channel) energy += sample * sample;
    const speaking = energy / channel.length > 0.000064;

    for (const sample of channel) {
      this.sum += sample;
      this.count++;
      this.phase += wavRate;
      if (this.phase < sampleRate) continue;
      this.phase -= sampleRate;
      const average = Math.max(-1, Math.min(1, this.sum / this.count));
      this.samples[this.length++] = Math.round(average * 32767);
      this.sum = this.count = 0;
      if (speaking) {
        this.spoken++;
        this.quiet = 0;
      } else this.quiet++;
      if (this.length === maxSamples || (this.length >= wavRate * 2.1 && this.quiet >= wavRate * 0.18)) this.send();
    }
    return true;
  }
}

registerProcessor("studio-prompt-voice", PromptVoiceProcessor);
