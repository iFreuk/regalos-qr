/**
 * Procedural Web Audio API sound effects for gift tapping & Pokemon-TCG-style reveal.
 * Zero external audio assets needed; resumes safely on first user gesture.
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'navidad_qr_muted';
  let ctx = null;
  let muted = false;

  try {
    muted = localStorage.getItem(STORAGE_KEY) === '1';
  } catch (_e) {
    muted = false;
  }

  function ensureContext() {
    if (muted) return null;
    const AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) {
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function isMuted() {
    return muted;
  }

  function setMuted(next) {
    muted = Boolean(next);
    try {
      localStorage.setItem(STORAGE_KEY, muted ? '1' : '0');
    } catch (_e) {}
    return muted;
  }

  function toggleMute() {
    return setMuted(!muted);
  }

  // Pentatonic frequencies climbing in excitement (C5 upwards)
  const TAP_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

  /**
   * Plays a punchy chest hit + ascending crystalline chime.
   * @param {number} tapNumber 1-based tap count
   * @param {number} totalTaps total taps required
   * @param {'basico'|'cool'|'legendario'} rarity
   */
  function playTap(tapNumber, totalTaps, rarity) {
    const ac = ensureContext();
    if (!ac) return;

    const now = ac.currentTime;
    const progress = Math.min(1, tapNumber / Math.max(1, totalTaps));

    // 1. Tactile chest thud (wood/present impact)
    const thudOsc = ac.createOscillator();
    const thudGain = ac.createGain();
    thudOsc.type = 'sine';
    const startFreq = 165 + progress * 45;
    thudOsc.frequency.setValueAtTime(startFreq, now);
    thudOsc.frequency.exponentialRampToValueAtTime(46, now + 0.095);

    thudGain.gain.setValueAtTime(0.32, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    thudOsc.connect(thudGain);
    thudGain.connect(ac.destination);
    thudOsc.start(now);
    thudOsc.stop(now + 0.12);

    // 2. Crisp impact click/crack
    const clickOsc = ac.createOscillator();
    const clickGain = ac.createGain();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(600 + progress * 350, now);
    clickOsc.frequency.exponentialRampToValueAtTime(180, now + 0.04);
    clickGain.gain.setValueAtTime(0.14, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    clickOsc.connect(clickGain);
    clickGain.connect(ac.destination);
    clickOsc.start(now);
    clickOsc.stop(now + 0.05);

    // 3. Ascending magical bell/chime
    const noteIdx = Math.min(TAP_NOTES.length - 1, Math.max(0, tapNumber - 1));
    const chimeFreq = TAP_NOTES[noteIdx];
    const chimeOsc = ac.createOscillator();
    const chimeGain = ac.createGain();
    chimeOsc.type = rarity === 'legendario' ? 'sine' : 'triangle';
    chimeOsc.frequency.setValueAtTime(chimeFreq, now + 0.01);

    chimeGain.gain.setValueAtTime(0.001, now);
    chimeGain.gain.linearRampToValueAtTime(0.16, now + 0.02);
    chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    chimeOsc.connect(chimeGain);
    chimeGain.connect(ac.destination);
    chimeOsc.start(now);
    chimeOsc.stop(now + 0.3);

    // 4. Extra shimmer overtone on cool/legendario or near-open taps
    if (rarity !== 'basico' || progress >= 0.65) {
      const shimmerOsc = ac.createOscillator();
      const shimmerGain = ac.createGain();
      shimmerOsc.type = 'sine';
      shimmerOsc.frequency.setValueAtTime(chimeFreq * 2, now + 0.025);
      shimmerGain.gain.setValueAtTime(0.001, now + 0.02);
      shimmerGain.gain.linearRampToValueAtTime(rarity === 'legendario' ? 0.09 : 0.055, now + 0.04);
      shimmerGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      shimmerOsc.connect(shimmerGain);
      shimmerGain.connect(ac.destination);
      shimmerOsc.start(now + 0.02);
      shimmerOsc.stop(now + 0.36);
    }
  }

  /**
   * Plays a celebratory TCG-style reveal fanfare scaled by rarity.
   * @param {'basico'|'cool'|'legendario'} rarity
   */
  function playReveal(rarity) {
    const ac = ensureContext();
    if (!ac) return;

    const now = ac.currentTime;

    // 1. Sub pop / burst
    const popOsc = ac.createOscillator();
    const popGain = ac.createGain();
    popOsc.type = 'sine';
    popOsc.frequency.setValueAtTime(140, now);
    popOsc.frequency.exponentialRampToValueAtTime(36, now + 0.25);
    popGain.gain.setValueAtTime(0.38, now);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    popOsc.connect(popGain);
    popGain.connect(ac.destination);
    popOsc.start(now);
    popOsc.stop(now + 0.3);

    // 2. Sparkly whoosh noise burst
    const bufferSize = Math.floor(ac.sampleRate * 0.35);
    const noiseBuf = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ac.createBufferSource();
    noise.buffer = noiseBuf;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(4200, now + 0.32);
    filter.Q.value = 1.6;
    const noiseGain = ac.createGain();
    noiseGain.gain.setValueAtTime(0.16, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ac.destination);
    noise.start(now);

    // 3. Celebratory arpeggio + chord
    let notes;
    if (rarity === 'legendario') {
      // Radiant Lydian / Maj9 fanfare
      notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98, 2093.0];
    } else if (rarity === 'cool') {
      notes = [523.25, 659.25, 783.99, 987.77, 1318.51];
    } else {
      notes = [523.25, 659.25, 783.99, 1046.5];
    }

    notes.forEach((freq, idx) => {
      const start = now + 0.04 + idx * 0.065;
      const dur = rarity === 'legendario' ? 0.95 : 0.65;

      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.15, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);

      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    });
  }

  /**
   * Subtle pleasant chime when generating a QR sticker.
   */
  function playGenerate() {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    [587.33, 880].forEach((freq, idx) => {
      const start = now + idx * 0.07;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.09, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  }

  global.GiftSound = {
    isMuted,
    setMuted,
    toggleMute,
    playTap,
    playReveal,
    playGenerate,
  };
})(window);
