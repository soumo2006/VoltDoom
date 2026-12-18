let audioContext;
let muted = false;
let ambienceNodes = null;
let ambienceTimer = null;
let ambienceGain = null;
let lastHoverAt = 0;

const AMBIENCE_VOLUME = 0.78;

function context() {
  if (typeof window === "undefined") return null;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return null;
  audioContext ??= new AudioContext();
  if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
  return audioContext;
}

function createNoiseBuffer(ctx, durationSeconds) {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * durationSeconds);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function scheduleAmbiencePulse(ctx, destination, step) {
  const now = ctx.currentTime + 0.04;
  // Dark D Phrygian progression (D2, Eb2, C2, Bb1, A1, D2, F2, Eb2)
  const bassNotes = [73.42, 77.78, 65.41, 58.27, 55.0, 73.42, 87.31, 77.78];
  const padNotes = [146.83, 155.56, 130.81, 116.54, 110.0, 146.83, 174.61, 155.56];
  const idx = step % bassNotes.length;

  // Ominous pulsing bass swell
  const bassOsc = ctx.createOscillator();
  const bassFilter = ctx.createBiquadFilter();
  const bassGain = ctx.createGain();
  bassOsc.type = "sawtooth";
  bassOsc.frequency.setValueAtTime(bassNotes[idx], now);
  bassFilter.type = "lowpass";
  bassFilter.frequency.setValueAtTime(115, now);
  bassFilter.frequency.exponentialRampToValueAtTime(320, now + 0.8);
  bassFilter.frequency.exponentialRampToValueAtTime(98, now + 1.9);
  bassGain.gain.setValueAtTime(0.0001, now);
  bassGain.gain.linearRampToValueAtTime(0.22, now + 0.45);
  bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.95);
  bassOsc.connect(bassFilter);
  bassFilter.connect(bassGain);
  bassGain.connect(destination);
  bassOsc.start(now);
  bassOsc.stop(now + 2.0);

  // Dystopian fifth/minor-second pad layer
  const padOsc = ctx.createOscillator();
  const padFilter = ctx.createBiquadFilter();
  const padGain = ctx.createGain();
  padOsc.type = "triangle";
  padOsc.frequency.setValueAtTime(padNotes[idx], now);
  padFilter.type = "lowpass";
  padFilter.frequency.setValueAtTime(460, now);
  padGain.gain.setValueAtTime(0.0001, now);
  padGain.gain.linearRampToValueAtTime(0.11, now + 0.7);
  padGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.95);
  padOsc.connect(padFilter);
  padFilter.connect(padGain);
  padGain.connect(destination);
  padOsc.start(now);
  padOsc.stop(now + 2.0);

  // Subtle bunker radar/clock tick every beat
  const tickOsc = ctx.createOscillator();
  const tickGain = ctx.createGain();
  tickOsc.type = "sine";
  tickOsc.frequency.setValueAtTime(step % 2 === 0 ? 520 : 390, now);
  tickGain.gain.setValueAtTime(0.0001, now);
  tickGain.gain.exponentialRampToValueAtTime(0.024, now + 0.005);
  tickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
  tickOsc.connect(tickGain);
  tickGain.connect(destination);
  tickOsc.start(now);
  tickOsc.stop(now + 0.09);
}

function tone(frequency, start, duration, volume, type = "sine", endFrequency) {
  const ctx = context();
  if (!ctx || muted) return;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (endFrequency) {
    oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
  }
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.03);
}

export const soundEngine = {
  async unlock() {
    const ctx = context();
    if (!ctx) return false;
    if (ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }
    return ctx.state === "running";
  },
  isUnlocked() {
    return Boolean(audioContext && audioContext.state === "running");
  },
  setMuted(value) {
    muted = value;
    if (ambienceGain && audioContext) {
      const now = audioContext.currentTime;
      ambienceGain.gain.cancelScheduledValues(now);
      ambienceGain.gain.setTargetAtTime(muted ? 0.0001 : AMBIENCE_VOLUME, now, 0.12);
    }
  },
  repulsor() {
    const ctx = context();
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const chargeEnd = now + 1.65;

    // 1. Hand glove repulsor charge-up whine (dual sweeping oscillators through rising filter)
    const chargeFilter = ctx.createBiquadFilter();
    chargeFilter.type = "bandpass";
    chargeFilter.Q.setValueAtTime(3.2, now);
    chargeFilter.frequency.setValueAtTime(240, now);
    chargeFilter.frequency.exponentialRampToValueAtTime(3600, chargeEnd);

    const chargeGain = ctx.createGain();
    chargeGain.gain.setValueAtTime(0.0001, now);
    chargeGain.gain.exponentialRampToValueAtTime(0.07, now + 0.35);
    chargeGain.gain.exponentialRampToValueAtTime(0.18, chargeEnd - 0.04);
    chargeGain.gain.exponentialRampToValueAtTime(0.0001, chargeEnd + 0.06);

    const oscA = ctx.createOscillator();
    oscA.type = "sawtooth";
    oscA.frequency.setValueAtTime(145, now);
    oscA.frequency.exponentialRampToValueAtTime(1620, chargeEnd);

    const oscB = ctx.createOscillator();
    oscB.type = "triangle";
    oscB.frequency.setValueAtTime(292, now);
    oscB.frequency.exponentialRampToValueAtTime(3240, chargeEnd);

    const shimmer = ctx.createOscillator();
    const shimmerGain = ctx.createGain();
    shimmer.type = "sine";
    shimmer.frequency.setValueAtTime(620, now);
    shimmer.frequency.exponentialRampToValueAtTime(2950, chargeEnd);
    shimmerGain.gain.setValueAtTime(0.0001, now);
    shimmerGain.gain.exponentialRampToValueAtTime(0.06, chargeEnd - 0.05);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, chargeEnd + 0.05);

    oscA.connect(chargeFilter);
    oscB.connect(chargeFilter);
    chargeFilter.connect(chargeGain);
    chargeGain.connect(ctx.destination);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(ctx.destination);

    oscA.start(now);
    oscB.start(now);
    shimmer.start(now);
    oscA.stop(chargeEnd + 0.08);
    oscB.stop(chargeEnd + 0.08);
    shimmer.stop(chargeEnd + 0.08);

    // 2. Repulsor firing blast at chargeEnd (sub-bass thump + plasma noise burst + metallic tail)
    const fireAt = chargeEnd - 0.02;

    const punch = ctx.createOscillator();
    const punchGain = ctx.createGain();
    punch.type = "sine";
    punch.frequency.setValueAtTime(210, fireAt);
    punch.frequency.exponentialRampToValueAtTime(34, fireAt + 0.36);
    punchGain.gain.setValueAtTime(0.0001, fireAt);
    punchGain.gain.exponentialRampToValueAtTime(0.32, fireAt + 0.015);
    punchGain.gain.exponentialRampToValueAtTime(0.0001, fireAt + 0.45);
    punch.connect(punchGain);
    punchGain.connect(ctx.destination);
    punch.start(fireAt);
    punch.stop(fireAt + 0.48);

    const beamNoise = ctx.createBufferSource();
    beamNoise.buffer = createNoiseBuffer(ctx, 0.8);
    const beamFilter = ctx.createBiquadFilter();
    beamFilter.type = "lowpass";
    beamFilter.Q.setValueAtTime(2.4, fireAt);
    beamFilter.frequency.setValueAtTime(5200, fireAt);
    beamFilter.frequency.exponentialRampToValueAtTime(190, fireAt + 0.72);
    const beamGain = ctx.createGain();
    beamGain.gain.setValueAtTime(0.0001, fireAt);
    beamGain.gain.exponentialRampToValueAtTime(0.26, fireAt + 0.02);
    beamGain.gain.exponentialRampToValueAtTime(0.0001, fireAt + 0.75);
    beamNoise.connect(beamFilter);
    beamFilter.connect(beamGain);
    beamGain.connect(ctx.destination);
    beamNoise.start(fireAt);
    beamNoise.stop(fireAt + 0.78);

    const tail = ctx.createOscillator();
    const tailGain = ctx.createGain();
    tail.type = "sawtooth";
    tail.frequency.setValueAtTime(980, fireAt);
    tail.frequency.exponentialRampToValueAtTime(95, fireAt + 0.55);
    tailGain.gain.setValueAtTime(0.0001, fireAt);
    tailGain.gain.exponentialRampToValueAtTime(0.11, fireAt + 0.02);
    tailGain.gain.exponentialRampToValueAtTime(0.0001, fireAt + 0.58);
    tail.connect(tailGain);
    tailGain.connect(ctx.destination);
    tail.start(fireAt);
    tail.stop(fireAt + 0.6);
  },
  startAmbience() {
    const ctx = context();
    if (!ctx || ambienceNodes) return;

    ambienceGain = ctx.createGain();
    const now = ctx.currentTime;
    ambienceGain.gain.setValueAtTime(muted ? 0.0001 : AMBIENCE_VOLUME, now);
    ambienceGain.connect(ctx.destination);

    // Continuous deep bunker sub-drone (D1 + A1)
    const droneA = ctx.createOscillator();
    const droneB = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const droneFilter = ctx.createBiquadFilter();
    const droneGain = ctx.createGain();

    droneA.type = "sawtooth";
    droneA.frequency.setValueAtTime(36.71, now);
    droneB.type = "triangle";
    droneB.frequency.setValueAtTime(55.0, now);

    droneFilter.type = "lowpass";
    droneFilter.frequency.setValueAtTime(155, now);
    droneFilter.Q.setValueAtTime(1.8, now);

    lfo.type = "sine";
    lfo.frequency.setValueAtTime(0.12, now);
    lfoGain.gain.setValueAtTime(60, now);
    lfo.connect(lfoGain);
    lfoGain.connect(droneFilter.frequency);

    droneGain.gain.setValueAtTime(0.0001, now);
    droneGain.gain.linearRampToValueAtTime(0.22, now + 1.4);

    droneA.connect(droneFilter);
    droneB.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(ambienceGain);

    droneA.start(now);
    droneB.start(now);
    lfo.start(now);

    let step = 0;
    scheduleAmbiencePulse(ctx, ambienceGain, step);
    ambienceTimer = window.setInterval(() => {
      if (audioContext && audioContext.state === "running") {
        step += 1;
        scheduleAmbiencePulse(audioContext, ambienceGain, step);
      }
    }, 2000);

    ambienceNodes = { droneA, droneB, lfo };
  },
  stopAmbience() {
    if (ambienceTimer) {
      clearInterval(ambienceTimer);
      ambienceTimer = null;
    }
    if (ambienceNodes) {
      try {
        ambienceNodes.droneA.stop();
        ambienceNodes.droneB.stop();
        ambienceNodes.lfo.stop();
      } catch {
        // Ignore already-stopped oscillators
      }
      ambienceNodes = null;
    }
  },
  // Standard Click: gritty metallic mechanical switch click + subtle low-end bunker relay thud
  click() {
    const ctx = context();
    if (!ctx || muted) return;
    const now = ctx.currentTime;

    // Metallic Geiger / relay snap
    const noise = ctx.createBufferSource();
    noise.buffer = createNoiseBuffer(ctx, 0.03);
    const bandpass = ctx.createBiquadFilter();
    bandpass.type = "bandpass";
    bandpass.frequency.setValueAtTime(2450, now);
    bandpass.Q.setValueAtTime(4.2, now);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.09, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);
    noise.connect(bandpass);
    bandpass.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.03);

    // Sharp mechanical contact transient
    tone(1350, now, 0.022, 0.035, "square", 380);
    // Subtle low-end relay thud
    tone(145, now, 0.055, 0.075, "triangle", 48);
  },
  // Hover: very faint short static burst / analog radio tick (only when already unlocked)
  hover() {
    if (muted || !audioContext || audioContext.state !== "running") return;
    const perfNow = performance.now();
    if (perfNow - lastHoverAt < 75) return;
    lastHoverAt = perfNow;

    const ctx = audioContext;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = createNoiseBuffer(ctx, 0.02);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(3200, now);
    filter.Q.setValueAtTime(2.0, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.022, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.02);

    tone(1850, now, 0.01, 0.012, "sine", 1100);
  },
  // Destructive / Primary Action: heavy industrial bunker button press + brief low-frequency warning hum
  primary() {
    const ctx = context();
    if (!ctx || muted) return;
    const now = ctx.currentTime;

    // Heavy mechanical latch clunk
    const clunkNoise = ctx.createBufferSource();
    clunkNoise.buffer = createNoiseBuffer(ctx, 0.045);
    const clunkFilter = ctx.createBiquadFilter();
    clunkFilter.type = "bandpass";
    clunkFilter.frequency.setValueAtTime(920, now);
    clunkFilter.Q.setValueAtTime(2.2, now);
    const clunkGain = ctx.createGain();
    clunkGain.gain.setValueAtTime(0.14, now);
    clunkGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    clunkNoise.connect(clunkFilter);
    clunkFilter.connect(clunkGain);
    clunkGain.connect(ctx.destination);
    clunkNoise.start(now);
    clunkNoise.stop(now + 0.045);

    tone(175, now, 0.11, 0.14, "triangle", 40);

    // Brief low-frequency warning hum
    const humStart = now + 0.055;
    const humOscA = ctx.createOscillator();
    const humOscB = ctx.createOscillator();
    const humFilter = ctx.createBiquadFilter();
    const humGain = ctx.createGain();
    humOscA.type = "sawtooth";
    humOscA.frequency.setValueAtTime(73.42, humStart);
    humOscB.type = "triangle";
    humOscB.frequency.setValueAtTime(75.1, humStart);
    humFilter.type = "lowpass";
    humFilter.frequency.setValueAtTime(240, humStart);
    humGain.gain.setValueAtTime(0.0001, humStart);
    humGain.gain.linearRampToValueAtTime(0.085, humStart + 0.04);
    humGain.gain.exponentialRampToValueAtTime(0.0001, humStart + 0.36);
    humOscA.connect(humFilter);
    humOscB.connect(humFilter);
    humFilter.connect(humGain);
    humGain.connect(ctx.destination);
    humOscA.start(humStart);
    humOscB.start(humStart);
    humOscA.stop(humStart + 0.38);
    humOscB.stop(humStart + 0.38);
  },
  enter() {
    this.primary();
  },
  prediction(risk) {
    const ctx = context();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (risk === "High") {
      tone(185, now, 0.22, 0.05, "triangle", 130);
      tone(130, now + 0.2, 0.3, 0.045, "triangle", 100);
    } else {
      tone(risk === "Moderate" ? 440 : 523, now, 0.22, 0.035);
      tone(risk === "Moderate" ? 554 : 659, now + 0.13, 0.3, 0.03);
    }
  },
  suggestion() {
    this.primary();
  },
  download() {
    this.primary();
  },
};
