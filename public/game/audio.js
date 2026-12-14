/**
 * AudioEngine — Web Audio API Synthesized SFX (with Master Volume) + Web Speech API (pt-BR)
 * Preserves all original Missão Porcentagem sounds: clicks, fill/drain, hint, error,
 * success, victory, 3-star brass fanfare, badge chime, laser zap & plasma energy shots.
 */

export function createAudioEngine() {
  let ctx = null;
  let masterGain = null;
  let sfxEnabled = true;
  let sfxVolume = 0.75; // 0.0 - 1.0
  let voiceEnabled = true;
  let autoReadEnabled = true;
  let preferredVoice = null;
  let lastSpokenText = '';

  // Restore saved accessibility audio preferences
  try {
    const saved = JSON.parse(localStorage.getItem('sala_tecnica_audio_prefs_v2') || '{}');
    if (typeof saved.sfxEnabled === 'boolean') sfxEnabled = saved.sfxEnabled;
    if (typeof saved.sfxVolume === 'number') sfxVolume = Math.max(0, Math.min(1, saved.sfxVolume));
    if (typeof saved.voiceEnabled === 'boolean') voiceEnabled = saved.voiceEnabled;
    if (typeof saved.autoReadEnabled === 'boolean') autoReadEnabled = saved.autoReadEnabled;
  } catch {}

  function savePrefs() {
    try {
      localStorage.setItem('sala_tecnica_audio_prefs_v2', JSON.stringify({
        sfxEnabled, sfxVolume, voiceEnabled, autoReadEnabled
      }));
    } catch {}
  }

  function ensureContext() {
    if (!sfxEnabled || sfxVolume <= 0.001) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(sfxVolume, ctx.currentTime);
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (masterGain) {
      masterGain.gain.setValueAtTime(sfxEnabled ? sfxVolume : 0, ctx.currentTime);
    }
    return ctx;
  }

  function getOut(audio, dest) {
    return dest || masterGain || audio.destination;
  }

  function playTone(freq, duration, type = 'sine', volume = 0.14, delay = 0, endFreq = null, dest = null) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(getOut(audio, dest));
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playBrassNote(freq, duration, volume = 0.11, delay = 0, dest = null) {
    const audio = ensureContext();
    if (!audio) return;
    const target = getOut(audio, dest);
    const now = audio.currentTime + delay;

    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(1.8, now);
    filter.frequency.setValueAtTime(Math.min(700, freq * 1.4), now);
    filter.frequency.exponentialRampToValueAtTime(Math.min(3400, freq * 5.2), now + 0.045);
    filter.frequency.exponentialRampToValueAtTime(Math.min(2000, freq * 3.0), now + duration);

    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.025);
    gain.gain.setValueAtTime(volume * 0.85, now + Math.max(0.03, duration * 0.72));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const osc1 = audio.createOscillator();
    const osc2 = audio.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 1.004, now);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(target);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.04);
    osc2.stop(now + duration + 0.04);
  }

  function playTimpani(freq, duration, volume = 0.2, delay = 0, dest = null) {
    const audio = ensureContext();
    if (!audio) return;
    const target = getOut(audio, dest);
    const now = audio.currentTime + delay;

    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 1.45, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.07);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.92, now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(target);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  function playCymbalShimmer(duration, volume = 0.055, delay = 0, dest = null) {
    const audio = ensureContext();
    if (!audio) return;
    const target = getOut(audio, dest);
    const now = audio.currentTime + delay;
    const sampleCount = Math.max(1, Math.floor(audio.sampleRate * duration));
    const buffer = audio.createBuffer(1, sampleCount, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = audio.createBufferSource();
    noise.buffer = buffer;

    const hp = audio.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(4800, now);

    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    noise.connect(hp);
    hp.connect(gain);
    gain.connect(target);
    noise.start(now);
    noise.stop(now + duration + 0.02);
  }

  function loadBrazilianVoice() {
    if (!('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return;
    preferredVoice =
      voices.find(v => v.lang.toLowerCase() === 'pt-br' && /google|luciana|maria|daniel/i.test(v.name)) ||
      voices.find(v => v.lang.toLowerCase() === 'pt-br') ||
      voices.find(v => v.lang.toLowerCase().startsWith('pt')) ||
      null;
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    loadBrazilianVoice();
    window.speechSynthesis.onvoiceschanged = loadBrazilianVoice;
  }

  return {
    isEnabled: () => sfxEnabled,
    getVolume: () => sfxVolume,
    isVoiceEnabled: () => voiceEnabled,
    isAutoReadEnabled: () => autoReadEnabled,
    setVolume(vol) {
      sfxVolume = Math.max(0, Math.min(1, Number(vol)));
      sfxEnabled = sfxVolume > 0.001;
      if (masterGain && ctx) {
        masterGain.gain.setValueAtTime(sfxVolume, ctx.currentTime);
      }
      savePrefs();
      return sfxVolume;
    },
    toggleSfx() {
      sfxEnabled = !sfxEnabled;
      if (sfxEnabled && sfxVolume < 0.1) sfxVolume = 0.75;
      if (masterGain && ctx) {
        masterGain.gain.setValueAtTime(sfxEnabled ? sfxVolume : 0, ctx.currentTime);
      }
      savePrefs();
      if (sfxEnabled) this.playClick();
      return sfxEnabled;
    },
    toggleVoice() {
      voiceEnabled = !voiceEnabled;
      if (!voiceEnabled) this.stopSpeech();
      savePrefs();
      return voiceEnabled;
    },
    toggleAutoRead() {
      autoReadEnabled = !autoReadEnabled;
      savePrefs();
      return autoReadEnabled;
    },
    playClick() {
      playTone(540, 0.07, 'triangle', 0.12, 0, 720);
    },
    playFill(ratio) {
      const base = 260 + Math.max(0, Math.min(1, ratio)) * 420;
      playTone(base, 0.11, 'sine', 0.13, 0, base * 1.18);
      playTone(base * 1.5, 0.07, 'triangle', 0.05, 0.03);
    },
    playDrain(ratio) {
      const base = 300 + Math.max(0, Math.min(1, ratio)) * 340;
      playTone(base, 0.11, 'sine', 0.11, 0, base * 0.82);
    },
    playHint() {
      playTone(523.25, 0.12, 'sine', 0.12, 0);
      playTone(659.25, 0.18, 'sine', 0.12, 0.09);
    },
    playError() {
      playTone(300, 0.15, 'triangle', 0.13, 0, 260);
      playTone(235, 0.22, 'triangle', 0.13, 0.14, 210);
    },
    playSuccess() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        playTone(n, 0.18, 'triangle', 0.14, idx * 0.075);
      });
    },
    playVictory() {
      const melody = [
        { f: 523.25, d: 0.14, t: 0.0 },
        { f: 659.25, d: 0.14, t: 0.12 },
        { f: 783.99, d: 0.14, t: 0.24 },
        { f: 1046.5, d: 0.26, t: 0.36 },
        { f: 783.99, d: 0.14, t: 0.56 },
        { f: 1046.5, d: 0.45, t: 0.70 }
      ];
      melody.forEach(m => playTone(m.f, m.d, 'triangle', 0.15, m.t));
    },
    playThreeStarFanfare() {
      const audio = ensureContext();
      if (!audio) return;

      const comp = audio.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-14, audio.currentTime);
      comp.knee.setValueAtTime(18, audio.currentTime);
      comp.ratio.setValueAtTime(6, audio.currentTime);
      comp.connect(getOut(audio, null));

      const lead = [
        { f: 392.00, d: 0.11, t: 0.00 },
        { f: 392.00, d: 0.11, t: 0.11 },
        { f: 392.00, d: 0.11, t: 0.22 },
        { f: 523.25, d: 0.34, t: 0.34 },
        { f: 659.25, d: 0.18, t: 0.68 },
        { f: 783.99, d: 0.34, t: 0.86 },
        { f: 659.25, d: 0.16, t: 1.22 },
        { f: 783.99, d: 0.16, t: 1.38 },
        { f: 880.00, d: 0.20, t: 1.54 },
        { f: 987.77, d: 0.20, t: 1.74 },
        { f: 1046.50, d: 0.95, t: 1.94 }
      ];
      lead.forEach(n => playBrassNote(n.f, n.d, 0.13, n.t, comp));

      const chords = [
        { notes: [261.63, 329.63, 392.00], d: 0.48, t: 0.34 },
        { notes: [293.66, 392.00, 493.88], d: 0.34, t: 0.86 },
        { notes: [349.23, 440.00, 523.25], d: 0.36, t: 1.54 },
        { notes: [261.63, 329.63, 392.00, 523.25, 659.25], d: 1.05, t: 1.94 }
      ];
      chords.forEach(ch => {
        ch.notes.forEach(f => playBrassNote(f, ch.d, 0.058, ch.t, comp));
      });

      const drums = [
        { f: 98.0,  d: 0.20, t: 0.00, v: 0.16 },
        { f: 130.8, d: 0.36, t: 0.34, v: 0.24 },
        { f: 98.0,  d: 0.28, t: 0.86, v: 0.19 },
        { f: 98.0,  d: 0.20, t: 1.74, v: 0.20 },
        { f: 130.8, d: 0.65, t: 1.94, v: 0.28 }
      ];
      drums.forEach(dr => playTimpani(dr.f, dr.d, dr.v, dr.t, comp));

      const sparkles = [1046.5, 1318.5, 1568.0, 2093.0, 2637.0, 3136.0];
      sparkles.forEach((freq, idx) => {
        playTone(freq, 0.42, 'sine', 0.075, 1.96 + idx * 0.055, null, comp);
      });

      playCymbalShimmer(0.75, 0.048, 1.94, comp);
    },
    playBadgeUnlock() {
      const notes = [880.0, 1108.73, 1318.51, 1760.0];
      notes.forEach((f, idx) => {
        playTone(f, 0.24, 'sine', 0.11, idx * 0.065);
      });
      playTone(2217.46, 0.32, 'triangle', 0.06, 0.24);
    },
    playLaserZap(pitchScale = 1.0) {
      const audio = ensureContext();
      if (!audio) return;
      const now = audio.currentTime;
      const dur = 0.16;

      const filter = audio.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(3.2, now);
      filter.frequency.setValueAtTime(2200 * pitchScale, now);
      filter.frequency.exponentialRampToValueAtTime(420 * pitchScale, now + dur);

      const gain = audio.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      const oscSaw = audio.createOscillator();
      oscSaw.type = 'sawtooth';
      oscSaw.frequency.setValueAtTime(1480 * pitchScale, now);
      oscSaw.frequency.exponentialRampToValueAtTime(210 * pitchScale, now + dur);

      const oscSine = audio.createOscillator();
      oscSine.type = 'sine';
      oscSine.frequency.setValueAtTime(1920 * pitchScale, now);
      oscSine.frequency.exponentialRampToValueAtTime(320 * pitchScale, now + dur);

      oscSaw.connect(filter);
      oscSine.connect(filter);
      filter.connect(gain);
      gain.connect(getOut(audio, null));

      oscSaw.start(now);
      oscSine.start(now);
      oscSaw.stop(now + dur + 0.02);
      oscSine.stop(now + dur + 0.02);
    },
    playEnergyShot(tankRatio = 0.5) {
      const audio = ensureContext();
      if (!audio) return;
      const now = audio.currentTime;
      const clamped = Math.max(0, Math.min(1, tankRatio));
      const dur = 0.24;

      const bodyOsc = audio.createOscillator();
      const bodyGain = audio.createGain();
      bodyOsc.type = 'triangle';
      bodyOsc.frequency.setValueAtTime(580 + clamped * 340, now);
      bodyOsc.frequency.exponentialRampToValueAtTime(92, now + dur);
      bodyGain.gain.setValueAtTime(0.0001, now);
      bodyGain.gain.linearRampToValueAtTime(0.22, now + 0.008);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      bodyOsc.connect(bodyGain);
      bodyGain.connect(getOut(audio, null));
      bodyOsc.start(now);
      bodyOsc.stop(now + dur + 0.02);

      const laserOsc = audio.createOscillator();
      const laserFilter = audio.createBiquadFilter();
      const laserGain = audio.createGain();
      laserOsc.type = 'sawtooth';
      laserOsc.frequency.setValueAtTime(1320 + clamped * 560, now);
      laserOsc.frequency.exponentialRampToValueAtTime(260, now + 0.19);
      laserFilter.type = 'lowpass';
      laserFilter.Q.setValueAtTime(4.0, now);
      laserFilter.frequency.setValueAtTime(3400, now);
      laserFilter.frequency.exponentialRampToValueAtTime(480, now + 0.19);
      laserGain.gain.setValueAtTime(0.0001, now);
      laserGain.gain.linearRampToValueAtTime(0.13, now + 0.006);
      laserGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
      laserOsc.connect(laserFilter);
      laserFilter.connect(laserGain);
      laserGain.connect(getOut(audio, null));
      laserOsc.start(now);
      laserOsc.stop(now + 0.21);

      const sampleCount = Math.max(1, Math.floor(audio.sampleRate * 0.045));
      const buf = audio.createBuffer(1, sampleCount, audio.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        ch[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
      }
      const noise = audio.createBufferSource();
      noise.buffer = buf;
      const bp = audio.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2600, now);
      const nGain = audio.createGain();
      nGain.gain.setValueAtTime(0.11, now);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(getOut(audio, null));
      noise.start(now);
      noise.stop(now + 0.05);
    },
    playButtonLaserClick(btnIndex = 0) {
      const scale = 0.85 + (btnIndex % 6) * 0.095;
      this.playLaserZap(scale);
    },
    speak(text, onStateChange, force = false) {
      if (!force && !voiceEnabled) return;
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      const cleanText = String(text || '').replace(/<[^>]+>/g, ' ').replace(/___/g, 'espaço em branco').replace(/\s+/g, ' ').trim();
      if (!cleanText) return;
      lastSpokenText = cleanText;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(cleanText);
        utter.lang = 'pt-BR';
        utter.rate = 0.95;
        utter.pitch = 1.03;
        if (preferredVoice) utter.voice = preferredVoice;
        utter.onstart = () => onStateChange && onStateChange(true);
        utter.onend = () => onStateChange && onStateChange(false);
        utter.onerror = () => onStateChange && onStateChange(false);
        window.speechSynthesis.speak(utter);
      } catch {
        onStateChange && onStateChange(false);
      }
    },
    repeatLastSpeech(onStateChange) {
      if (lastSpokenText) {
        this.speak(lastSpokenText, onStateChange, true);
      }
    },
    stopSpeech() {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try { window.speechSynthesis.cancel(); } catch {}
      }
    }
  };
}
