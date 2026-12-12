// Web Audio API Luxury Commercial BGM, Synced Cinema SFX & Video Voiceover Mixer

export const SFX_OPTIONS = [
  { key: 'none', label: '없음' },
  { key: 'pop-bubble', label: '🫧 톡! 귀여운 팝 (자막/강조 등장)' },
  { key: 'ding-chime', label: '🔔 띵동! 정답·핵심 포인트' },
  { key: 'cash-register', label: '💰 짤랑! 특가·할인·결제' },
  { key: 'camera-shutter', label: '📸 찰칵! 카메라 셔터 (비포/애프터)' },
  { key: 'whoosh-fast', label: '⚡ 쉭! 빠른 숏폼 전환 스윕' },
  { key: 'riser-build', label: '📈 슈우욱! 기대감 텐션 업' },
  { key: 'vine-boom', label: '💥 둥! 예능·충격 팩트체크 붐' },
  { key: 'type-click', label: '⌨️ 타닥! 타이핑·스펙 공개' },
  { key: 'sparkle-magic', label: '✨ 샤라랑! 뷰티·감성 반짝임' },
  { key: 'alert-ping', label: '🚨 삐빅! 주의·필독 경고' },
  { key: 'plate-slam', label: '🏋️ 20kg 원판 드랍 슬램 (크로스핏)' },
  { key: 'barbell-clank', label: '🔩 올림픽 바벨 철컥 장착' },
  { key: 'chalk-whoosh', label: '💨 초크 폭발 휩 스윕' },
  { key: 'droplet', label: '💧 물방울 공명 (인트로)' },
  { key: 'metallic-click', label: '⚙️ 정밀 메탈/다이얼 틱' },
  { key: 'water-whoosh', label: '🌊 수면·공기 시네마 스윕' },
  { key: 'bass-drop', label: '🔊 딥 서브 임팩트 붐' },
  { key: 'luxury-swell', label: '🖤 럭셔리 신스 스웰 (엔딩)' },
];

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.ttsGain = null;
    this.clipAudioGain = null;
    this.voiceAnalyser = null;
    this.masterAnalyser = null;
    this._analyserBuf = null;
    this._smoothedVoiceLevel = 0;
    this.streamDest = null;

    this.customBgmBuffer = null;
    this.voiceBuffer = null;

    this.videoSourceMap = new WeakMap();
    this.waveformCache = new Map();
    this.activeSources = [];
    this.schedulerTimer = null;
    this.isPlaying = false;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.bgmGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.ttsGain = this.ctx.createGain();
      this.clipAudioGain = this.ctx.createGain();
      this.streamDest = this.ctx.createMediaStreamDestination();

      this.bgmGain.gain.value = 0.28; // Cleanly ducked under voiceover
      this.sfxGain.gain.value = 0.55;
      this.ttsGain.gain.value = 1.0;
      this.clipAudioGain.gain.value = 1.0;

      this.bgmGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.ttsGain.connect(this.masterGain);
      this.clipAudioGain.connect(this.masterGain);

      // Real-time audio-reactive analysers for Talking Avatar (PNGTuber)
      this.voiceAnalyser = this.ctx.createAnalyser();
      this.voiceAnalyser.fftSize = 256;
      this.voiceAnalyser.smoothingTimeConstant = 0.65;
      this.ttsGain.connect(this.voiceAnalyser);
      this.clipAudioGain.connect(this.voiceAnalyser);

      this.masterAnalyser = this.ctx.createAnalyser();
      this.masterAnalyser.fftSize = 256;
      this.masterAnalyser.smoothingTimeConstant = 0.7;
      this.masterGain.connect(this.masterAnalyser);
      this._analyserBuf = new Float32Array(256);

      this.masterGain.connect(this.ctx.destination);
      this.masterGain.connect(this.streamDest);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  /**
   * Connects an HTMLVideoElement's audio track (e.g. Flow's Korean studio narration)
   * into the Web Audio mixer so it plays live AND gets recorded into the final MP4 export!
   */
  attachVideoElementAudio(videoEl) {
    if (!videoEl) return;
    this.ensureContext();
    if (this.videoSourceMap.has(videoEl)) return;
    try {
      const src = this.ctx.createMediaElementSource(videoEl);
      src.connect(this.clipAudioGain);
      this.videoSourceMap.set(videoEl, src);
    } catch {
      // ignore if already attached
    }
  }

  getAudioStream() {
    this.ensureContext();
    return this.streamDest.stream;
  }

  /**
   * Returns a smooth real-time voice/speech energy value in [0.0 .. 1.0] for Audio-Reactive Talking Avatar!
   * Reads live Web Audio voiceAnalyser (TTS + Video Clip Voice), with fallback to voiceBuffer RMS and gentle master BGM pulse.
   */
  getVoiceLevel(globalTimeSec = 0, isPlaying = false) {
    if (!isPlaying) {
      this._smoothedVoiceLevel *= 0.8;
      return this._smoothedVoiceLevel < 0.01 ? 0 : this._smoothedVoiceLevel;
    }

    let peak = 0;
    if (this.voiceAnalyser && this._analyserBuf) {
      try {
        this.voiceAnalyser.getFloatTimeDomainData(this._analyserBuf);
        let sum = 0;
        for (let i = 0; i < this._analyserBuf.length; i++) {
          const v = this._analyserBuf[i];
          sum += v * v;
        }
        const rms = Math.sqrt(sum / this._analyserBuf.length);
        peak = Math.min(1, rms * 5.2);
      } catch {}
    }

    // Also inspect decoded voiceBuffer directly for ultra-crisp TTS lip-sync even during export
    if (peak < 0.08 && this.voiceBuffer && globalTimeSec >= 0 && globalTimeSec < this.voiceBuffer.duration) {
      const sr = this.voiceBuffer.sampleRate;
      const ch = this.voiceBuffer.getChannelData(0);
      const idx = Math.floor(globalTimeSec * sr);
      const win = Math.min(512, ch.length - idx);
      if (win > 0) {
        let sum = 0;
        for (let i = 0; i < win; i += 4) {
          const s = ch[idx + i];
          sum += s * s;
        }
        const rms = Math.sqrt(sum / (win / 4));
        peak = Math.max(peak, Math.min(1, rms * 5.5));
      }
    }

    // If no voice track is playing at this instant, gently react to master mix (BGM beats) at low amplitude
    if (peak < 0.04 && this.masterAnalyser && this._analyserBuf) {
      try {
        this.masterAnalyser.getFloatTimeDomainData(this._analyserBuf);
        let sum = 0;
        for (let i = 0; i < this._analyserBuf.length; i++) {
          const v = this._analyserBuf[i];
          sum += v * v;
        }
        const rms = Math.sqrt(sum / this._analyserBuf.length);
        peak = Math.max(peak, Math.min(0.45, rms * 2.1));
      } catch {}
    }

    // Fast attack, smooth natural decay
    const alpha = peak > this._smoothedVoiceLevel ? 0.55 : 0.22;
    this._smoothedVoiceLevel = this._smoothedVoiceLevel * (1 - alpha) + peak * alpha;
    return this._smoothedVoiceLevel;
  }

  setBgmVolume(vol01) {
    this.ensureContext();
    this.bgmGain.gain.setTargetAtTime(Math.max(0, Math.min(1, vol01)), this.ctx.currentTime, 0.05);
  }

  setSfxVolume(vol01) {
    this.ensureContext();
    this.sfxGain.gain.setTargetAtTime(Math.max(0, Math.min(1, vol01)), this.ctx.currentTime, 0.05);
  }

  setClipAudioEnabled(enabled) {
    if (!this.clipAudioGain || !this.ctx) return;
    this.clipAudioGain.gain.setTargetAtTime(enabled ? 1.0 : 0.0, this.ctx.currentTime, 0.025);
  }

  setClipAudioGain(gain01) {
    if (!this.clipAudioGain || !this.ctx) return;
    const g = Math.max(0, Math.min(1.5, gain01));
    this.clipAudioGain.gain.setTargetAtTime(g, this.ctx.currentTime, 0.018);
  }

  /**
   * Computes smooth per-scene clip gain honoring:
   *  - Global keepClipAudio toggle
   *  - Per-scene clipVolume (0..100%)
   *  - Per-scene Mute Range [audioMuteStart, audioMuteEnd] (silences bad syllables like "바디포스-" cleanly!)
   *  - 45ms smooth fade-in/out at clip edges (prevents audio clicks on cut switches)
   */
  computeSceneClipGain(scene, clipTime, globalEnabled, globalVol01 = 1.0) {
    if (!globalEnabled || !scene) return 0;
    const sceneVol = (scene.clipVolume != null ? Number(scene.clipVolume) : 100) / 100;
    const vol = Math.max(0, Math.min(2.25, sceneVol * Math.max(0, Number(globalVol01) || 0)));
    if (vol <= 0.001) return 0;

    const mStart = scene.audioMuteStart != null && scene.audioMuteStart !== '' ? Number(scene.audioMuteStart) : null;
    const mEnd = scene.audioMuteEnd != null && scene.audioMuteEnd !== '' ? Number(scene.audioMuteEnd) : null;
    if (mStart != null && mEnd != null && mEnd > mStart + 0.02) {
      const fadeIn = Math.max(0, Math.min(2.0, scene.audioMuteFadeIn != null && scene.audioMuteFadeIn !== '' ? Number(scene.audioMuteFadeIn) : 0.08));
      const fadeOut = Math.max(0, Math.min(2.0, scene.audioMuteFadeOut != null && scene.audioMuteFadeOut !== '' ? Number(scene.audioMuteFadeOut) : 0.08));
      if (clipTime >= mStart && clipTime <= mEnd) return 0;
      if (fadeIn > 0.004 && clipTime > mStart - fadeIn && clipTime < mStart) {
        const t = (mStart - clipTime) / fadeIn; // 1 -> 0 approaching silence
        return vol * (t * t * (3 - 2 * t));
      }
      if (fadeOut > 0.004 && clipTime > mEnd && clipTime < mEnd + fadeOut) {
        const t = (clipTime - mEnd) / fadeOut; // 0 -> 1 leaving silence
        return vol * (t * t * (3 - 2 * t));
      }
    }

    const cStart = Number(scene.clipStart) || 0;
    const cEnd = Number(scene.clipEnd) || Number(scene.duration) || 3;
    const edgeFade = 0.045;
    let edge = 1;
    if (clipTime < cStart + edgeFade) edge = Math.max(0, (clipTime - cStart) / edgeFade);
    else if (clipTime > cEnd - edgeFade) edge = Math.max(0, (cEnd - clipTime) / edgeFade);
    return vol * edge;
  }

  /**
   * Checks whether TTS or clip voice is speaking at `globalTimeSec`, smoothly ducks BGM,
   * and applies BGM fade-in / fade-out envelope cleanly for both live playback and export!
   */
  updateAutoDucking({
    globalTimeSec,
    totalDurationSec = 0,
    clipGain,
    baseBgmVol01,
    enableBgm,
    autoDuck,
    enableTts,
    bgmFadeIn = 0,
    bgmFadeOut = 0,
  }) {
    if (!this.bgmGain || !this.ctx) return;
    if (!enableBgm) {
      this.bgmGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
      return;
    }
    let speaking = clipGain > 0.08;
    if (!speaking && enableTts && this.voiceBuffer && globalTimeSec < this.voiceBuffer.duration) {
      const sr = this.voiceBuffer.sampleRate;
      const ch = this.voiceBuffer.getChannelData(0);
      const idx = Math.floor(globalTimeSec * sr);
      const win = Math.min(480, ch.length - idx);
      if (win > 0) {
        let sum = 0;
        for (let i = 0; i < win; i += 4) {
          const s = ch[idx + i];
          sum += s * s;
        }
        if (Math.sqrt(sum / (win / 4)) > 0.018) speaking = true;
      }
    }
    let env = 1.0;
    const fi = Math.max(0, Number(bgmFadeIn) || 0);
    const fo = Math.max(0, Number(bgmFadeOut) || 0);
    if (fi > 0.05 && globalTimeSec < fi) {
      env *= Math.max(0, Math.min(1, globalTimeSec / fi));
    }
    if (fo > 0.05 && totalDurationSec > 0 && globalTimeSec > totalDurationSec - fo) {
      env *= Math.max(0, Math.min(1, (totalDurationSec - globalTimeSec) / fo));
    }
    const target = (autoDuck && speaking ? baseBgmVol01 * 0.42 : baseBgmVol01) * env;
    this.bgmGain.gain.setTargetAtTime(Math.max(0, Math.min(1, target)), this.ctx.currentTime, 0.06);
  }

  /**
   * Decodes a video/audio URL, slices [clipStart, clipEnd], downsamples to 16kHz mono PCM WAV,
   * and returns Base64 so Gemini STT can transcribe cleanly with minimal payload!
   */
  async extractClipWavBase64(url, clipStart = 0, clipEnd = null) {
    if (!url) throw new Error('오디오를 추출할 영상/음성 소스가 없습니다.');
    this.ensureContext();
    const resp = await fetch(url);
    const arr = await resp.arrayBuffer();
    const decoded = await this.ctx.decodeAudioData(arr);
    const srcSr = decoded.sampleRate;
    const srcCh = decoded.getChannelData(0);
    const sSec = Math.max(0, Math.min(decoded.duration - 0.1, Number(clipStart) || 0));
    const eSec = clipEnd != null ? Math.min(decoded.duration, Math.max(sSec + 0.2, Number(clipEnd))) : decoded.duration;
    const sliceDur = Math.max(0.2, Math.min(45, eSec - sSec)); // cap single STT slice to 45s for fast inline upload

    const targetSr = 16000;
    const outLen = Math.max(1600, Math.floor(sliceDur * targetSr));
    const startIdx = Math.floor(sSec * srcSr);
    const ratio = srcSr / targetSr;
    const pcm16 = new Int16Array(outLen);
    for (let i = 0; i < outLen; i++) {
      const idx = Math.min(srcCh.length - 1, startIdx + Math.floor(i * ratio));
      const v = Math.max(-1, Math.min(1, srcCh[idx] || 0));
      pcm16[i] = v < 0 ? v * 0x8000 : v * 0x7fff;
    }

    const wavBuf = new ArrayBuffer(44 + pcm16.byteLength);
    const view = new DataView(wavBuf);
    const writeStr = (off, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
    };
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + pcm16.byteLength, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, targetSr, true);
    view.setUint32(28, targetSr * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, pcm16.byteLength, true);
    new Uint8Array(wavBuf, 44).set(new Uint8Array(pcm16.buffer));

    const bytes = new Uint8Array(wavBuf);
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return { base64: btoa(binary), duration: sliceDur };
  }

  /**
   * Auto-JumpCut / Dead-Air Trimmer: analyzes RMS energy in 20ms frames and removes
   * silent intros, boring trailing dead air, and long silent pauses inside a clip!
   */
  async analyzeActiveSpeechSegments(url, { clipStart = 0, clipEnd = null, minSilenceSec = 0.55, minClipSec = 0.45, padSec = 0.1 } = {}) {
    if (!url) return { segments: [], removedSec: 0, totalDur: 0 };
    this.ensureContext();
    const resp = await fetch(url);
    const arr = await resp.arrayBuffer();
    const buf = await this.ctx.decodeAudioData(arr);
    const sr = buf.sampleRate;
    const ch = buf.getChannelData(0);
    const sSec = Math.max(0, Number(clipStart) || 0);
    const eSec = clipEnd != null ? Math.min(buf.duration, Number(clipEnd)) : buf.duration;
    const spanSec = Math.max(0.2, eSec - sSec);

    const frameSec = 0.02;
    const frameSamples = Math.max(64, Math.floor(sr * frameSec));
    const startSample = Math.floor(sSec * sr);
    const endSample = Math.min(ch.length, Math.floor(eSec * sr));
    const numFrames = Math.floor((endSample - startSample) / frameSamples);
    if (numFrames < 5) return { segments: [{ start: sSec, end: eSec }], removedSec: 0, totalDur: spanSec };

    const rms = new Float32Array(numFrames);
    let maxRms = 0.001;
    for (let f = 0; f < numFrames; f++) {
      let sum = 0;
      const base = startSample + f * frameSamples;
      for (let i = 0; i < frameSamples; i += 2) {
        const v = ch[base + i] || 0;
        sum += v * v;
      }
      const val = Math.sqrt(sum / (frameSamples / 2));
      rms[f] = val;
      if (val > maxRms) maxRms = val;
    }

    // Adaptive silence threshold (works for both quiet studio mics and loud phone mics!)
    const thresh = Math.max(0.012, maxRms * 0.11);
    const active = new Uint8Array(numFrames);
    for (let f = 0; f < numFrames; f++) {
      active[f] = rms[f] >= thresh ? 1 : 0;
    }

    // Bridge short pauses (< minSilenceSec) so natural breathing stays smooth
    const maxSilentFrames = Math.max(3, Math.round(minSilenceSec / frameSec));
    let i = 0;
    while (i < numFrames) {
      if (active[i] === 0) {
        let j = i;
        while (j < numFrames && active[j] === 0) j++;
        if (i > 0 && j < numFrames && j - i < maxSilentFrames) {
          for (let k = i; k < j; k++) active[k] = 1;
        }
        i = j;
      } else {
        i++;
      }
    }

    // Extract active intervals with gentle padding
    const rawSegs = [];
    let f = 0;
    while (f < numFrames) {
      if (active[f] === 1) {
        let g = f;
        while (g < numFrames && active[g] === 1) g++;
        const segStart = Math.max(sSec, sSec + f * frameSec - padSec);
        const segEnd = Math.min(eSec, sSec + g * frameSec + padSec);
        if (segEnd - segStart >= minClipSec) {
          if (rawSegs.length && segStart <= rawSegs[rawSegs.length - 1].end + 0.08) {
            rawSegs[rawSegs.length - 1].end = segEnd;
          } else {
            rawSegs.push({ start: Number(segStart.toFixed(2)), end: Number(segEnd.toFixed(2)) });
          }
        }
        f = g;
      } else {
        f++;
      }
    }

    if (!rawSegs.length) {
      return { segments: [{ start: Number(sSec.toFixed(2)), end: Number(eSec.toFixed(2)) }], removedSec: 0, totalDur: spanSec };
    }
    const keptDur = rawSegs.reduce((acc, seg) => acc + (seg.end - seg.start), 0);
    return {
      segments: rawSegs,
      removedSec: Math.max(0, Number((spanSec - keptDur).toFixed(2))),
      totalDur: spanSec,
    };
  }

  /**
   * Finds the sharpest/loudest transient audio peak (finger snap, clap, impact beat)
   * within [clipStart, clipEnd] for 1-click Match-Cut trimming.
   */
  async findStrongestAudioPeak(url, { clipStart = 0, clipEnd = null } = {}) {
    if (!url) return { hasAudio: false, peakTime: 0, peakAmp: 0, duration: 0 };
    try {
      this.ensureContext();
      const resp = await fetch(url);
      const arr = await resp.arrayBuffer();
      let buf;
      try {
        buf = await this.ctx.decodeAudioData(arr);
      } catch {
        return { hasAudio: false, peakTime: 0, peakAmp: 0, duration: 0 };
      }
      const sr = buf.sampleRate;
      const ch = buf.getChannelData(0);
      const sSec = Math.max(0, Number(clipStart) || 0);
      const eSec = clipEnd != null ? Math.min(buf.duration, Number(clipEnd)) : buf.duration;
      const startSample = Math.floor(sSec * sr);
      const endSample = Math.min(ch.length, Math.floor(eSec * sr));
      if (endSample - startSample < Math.floor(sr * 0.1)) {
        return { hasAudio: false, peakTime: sSec, peakAmp: 0, duration: buf.duration };
      }

      const win = Math.max(64, Math.floor(sr * 0.025));
      const winPeaks = [];
      for (let i = startSample; i < endSample; i += win) {
        let p = 0;
        const limit = Math.min(endSample, i + win);
        for (let j = i; j < limit; j++) {
          const a = Math.abs(ch[j]);
          if (a > p) p = a;
        }
        winPeaks.push({ t: i / sr, amp: p });
      }
      if (!winPeaks.length) {
        return { hasAudio: false, peakTime: sSec, peakAmp: 0, duration: buf.duration };
      }

      let bestScore = 0;
      let bestIdx = 0;
      let maxAmp = 0;
      for (let k = 0; k < winPeaks.length; k++) {
        const cur = winPeaks[k].amp;
        if (cur > maxAmp) maxAmp = cur;
        const prev = k > 0 ? winPeaks[k - 1].amp : 0;
        const prev2 = k > 1 ? winPeaks[k - 2].amp : 0;
        const localBase = (prev + prev2) * 0.5;
        const transientBonus = Math.max(0, cur - localBase) * 0.65;
        const score = cur + transientBonus;
        if (score > bestScore) {
          bestScore = score;
          bestIdx = k;
        }
      }

      return {
        hasAudio: maxAmp >= 0.05,
        peakTime: Number(winPeaks[bestIdx].t.toFixed(2)),
        peakAmp: Number(winPeaks[bestIdx].amp.toFixed(3)),
        maxAmp: Number(maxAmp.toFixed(3)),
        duration: Number(buf.duration.toFixed(3)),
      };
    } catch {
      return { hasAudio: false, peakTime: 0, peakAmp: 0, duration: 0 };
    }
  }

  /**
   * Extracts normalized waveform bars (cached per URL) for the interactive Scene Audio Waveform Editor
   */
  async extractWaveformPeaks(url, numBars = 120) {
    if (!url) return null;
    if (this.waveformCache.has(url)) return this.waveformCache.get(url);
    try {
      this.ensureContext();
      const resp = await fetch(url);
      const arr = await resp.arrayBuffer();
      const buf = await this.ctx.decodeAudioData(arr);
      const ch = buf.getChannelData(0);
      const blockSize = Math.max(1, Math.floor(ch.length / numBars));
      const peaks = new Float32Array(numBars);
      let maxP = 0.001;
      for (let b = 0; b < numBars; b++) {
        let peak = 0;
        const start = b * blockSize;
        const end = Math.min(ch.length, start + blockSize);
        for (let i = start; i < end; i += 3) {
          const v = Math.abs(ch[i]);
          if (v > peak) peak = v;
        }
        peaks[b] = peak;
        if (peak > maxP) maxP = peak;
      }
      for (let b = 0; b < numBars; b++) peaks[b] = peaks[b] / maxP;
      const result = { duration: buf.duration, peaks };
      this.waveformCache.set(url, result);
      return result;
    } catch {
      return null;
    }
  }

  setTtsEnabled(enabled) {
    if (!this.ttsGain || !this.ctx) return;
    this.ttsGain.gain.setTargetAtTime(enabled ? 1.0 : 0.0, this.ctx.currentTime, 0.03);
  }

  clearVoice() {
    this.voiceBuffer = null;
  }

  async loadCustomBgm(file) {
    this.ensureContext();
    const arr = await file.arrayBuffer();
    this.customBgmBuffer = await this.ctx.decodeAudioData(arr);
  }

  async loadVoiceFromArrayBuffer(arrayBuffer) {
    this.ensureContext();
    this.voiceBuffer = await this.ctx.decodeAudioData(arrayBuffer.slice(0));
    return this.voiceBuffer.duration;
  }

  /**
   * Splits ONE single multi-scene WAV (1 API call!) on its longest silent pauses into per-scene `_voiceClip`s,
   * then runs `rebuildSyncedVoiceTrack()` with WSOLA pitch-preserving sync!
   */
  async splitSingleWavIntoSyncedScenes(arrayBuffer, scenes, sceneIndices, syncMode = 'fit-speed') {
    this.ensureContext();
    const rawBuf = await this.ctx.decodeAudioData(arrayBuffer.slice(0));
    const sr = rawBuf.sampleRate;
    const ch = rawBuf.getChannelData(0);

    const count = sceneIndices?.length || 0;
    if (count <= 1) {
      if (count === 1) {
        const trimmed = await this.decodeTrimmedVoiceClip(arrayBuffer);
        scenes[sceneIndices[0]]._voiceClip = trimmed;
        return this.rebuildSyncedVoiceTrack(scenes, syncMode);
      }
      this.voiceBuffer = rawBuf;
      return { duration: rawBuf.duration, adjustedCount: 0, splitOk: false };
    }

    // Analyze energy in 20ms windows to find the exact (count - 1) longest pause gaps!
    const winSize = Math.floor(sr * 0.02);
    const numWins = Math.floor(ch.length / winSize);
    const isQuiet = new Uint8Array(numWins);
    const thresh = 0.014;
    for (let w = 0; w < numWins; w++) {
      let sum = 0;
      const base = w * winSize;
      for (let i = 0; i < winSize; i++) {
        const s = ch[base + i];
        sum += s * s;
      }
      if (Math.sqrt(sum / winSize) < thresh) isQuiet[w] = 1;
    }

    let firstLoud = 0;
    while (firstLoud < numWins && isQuiet[firstLoud]) firstLoud++;
    let lastLoud = numWins - 1;
    while (lastLoud > firstLoud && isQuiet[lastLoud]) lastLoud--;

    const gaps = [];
    let gStart = -1;
    for (let w = firstLoud; w <= lastLoud; w++) {
      if (isQuiet[w] && gStart === -1) gStart = w;
      else if (!isQuiet[w] && gStart !== -1) {
        const len = w - gStart;
        if (len >= 6) gaps.push({ start: gStart, end: w, len, mid: Math.floor((gStart + w) / 2) });
        gStart = -1;
      }
    }

    const needed = count - 1;
    if (gaps.length < needed) {
      // Fallback: keep clean single WAV cleanly without losing audio
      this.voiceBuffer = rawBuf;
      return { duration: rawBuf.duration, adjustedCount: 0, splitOk: false };
    }

    const splitGaps = [...gaps]
      .sort((a, b) => b.len - a.len)
      .slice(0, needed)
      .sort((a, b) => a.mid - b.mid);

    scenes.forEach((s) => { s._voiceClip = null; });
    let curStart = Math.max(0, firstLoud * winSize - Math.floor(sr * 0.02));
    for (let i = 0; i < count; i++) {
      const curEnd =
        i < needed
          ? Math.min(ch.length, splitGaps[i].start * winSize + Math.floor(sr * 0.03))
          : Math.min(ch.length, (lastLoud + 1) * winSize + Math.floor(sr * 0.04));
      const sliceLen = Math.max(1, curEnd - curStart);
      const samples = new Float32Array(sliceLen);
      samples.set(ch.subarray(curStart, curStart + sliceLen));
      scenes[sceneIndices[i]]._voiceClip = { samples, sampleRate: sr, duration: sliceLen / sr };

      if (i < needed) {
        curStart = Math.max(0, splitGaps[i].end * winSize - Math.floor(sr * 0.02));
      }
    }

    const res = this.rebuildSyncedVoiceTrack(scenes, syncMode);
    return { ...res, splitOk: true };
  }

  /**
   * Decodes one scene's WAV and strips leading/trailing dead air so sync starts immediately on the cut!
   */
  async decodeTrimmedVoiceClip(arrayBuffer) {
    if (!arrayBuffer) return null;
    this.ensureContext();
    const buf = await this.ctx.decodeAudioData(arrayBuffer.slice(0));
    const sr = buf.sampleRate;
    const ch = buf.getChannelData(0);
    const thresh = 0.012;
    let start = 0;
    while (start < ch.length && Math.abs(ch[start]) < thresh) start++;
    let end = ch.length - 1;
    while (end > start && Math.abs(ch[end]) < thresh) end--;

    // Keep tiny 25ms natural breath padding on both sides
    start = Math.max(0, start - Math.floor(sr * 0.025));
    end = Math.min(ch.length, end + Math.floor(sr * 0.04));
    const len = Math.max(1, end - start);
    const trimmed = new Float32Array(len);
    trimmed.set(ch.subarray(start, end));
    return { samples: trimmed, sampleRate: sr, duration: len / sr };
  }

  /**
   * Pitch-preserving WSOLA time-scaler (speeds up speech cleanly without chipmunk pitch shift!)
   */
  _timeScaleWSOLA(samples, sampleRate, speedFactor) {
    if (speedFactor <= 1.02) return samples;
    const winLen = Math.floor(sampleRate * 0.028); // 28ms Hann window
    const synHop = Math.floor(winLen / 2); // 50% overlap
    const anaHop = Math.max(1, Math.round(synHop * speedFactor));
    const searchMax = Math.floor(sampleRate * 0.005); // +-5ms phase correlation window

    const outLen = Math.max(winLen, Math.ceil(samples.length / speedFactor) + winLen);
    const out = new Float32Array(outLen);
    const norm = new Float32Array(outLen);

    const win = new Float32Array(winLen);
    for (let i = 0; i < winLen; i++) {
      win[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (winLen - 1)));
    }

    let outPos = 0;
    let inPos = 0;

    while (inPos + winLen < samples.length && outPos + winLen < outLen) {
      let bestOffset = 0;
      if (outPos > 0) {
        let bestCorr = -Infinity;
        for (let d = -searchMax; d <= searchMax; d += 2) {
          const cand = inPos + d;
          if (cand < 0 || cand + synHop >= samples.length) continue;
          let corr = 0;
          for (let j = 0; j < synHop; j += 2) {
            corr += out[outPos + j] * samples[cand + j];
          }
          if (corr > bestCorr) {
            bestCorr = corr;
            bestOffset = d;
          }
        }
      }

      const srcPos = Math.max(0, Math.min(samples.length - winLen, inPos + bestOffset));
      for (let i = 0; i < winLen; i++) {
        out[outPos + i] += samples[srcPos + i] * win[i];
        norm[outPos + i] += win[i];
      }

      outPos += synHop;
      inPos += anaHop;
    }

    const finalLen = Math.min(outLen, outPos + synHop);
    const res = new Float32Array(finalLen);
    for (let i = 0; i < finalLen; i++) {
      res[i] = norm[i] > 1e-4 ? out[i] / norm[i] : out[i];
    }
    return res;
  }

  /**
   * Builds ONE master AudioBuffer synced 100% accurately to every scene's start timestamp.
   * syncMode:
   *  - 'fit-speed': keeps video cut durations locked & pitch-preservingly speeds up any overflowing voice line to fit cleanly!
   *  - 'fit-duration': keeps voice 1.0x natural speed & expands scene.duration to fit the voice cleanly!
   */
  rebuildSyncedVoiceTrack(scenes, syncMode = 'fit-speed') {
    this.ensureContext();
    const firstClip = scenes.find((s) => s._voiceClip?.samples)?.['_voiceClip'];
    if (!firstClip) {
      this.voiceBuffer = null;
      return { duration: 0, adjustedCount: 0 };
    }

    const sr = firstClip.sampleRate || 24000;
    let adjustedCount = 0;

    // Pass 1: if 'fit-duration', expand scenes whose voice is longer than scene.duration
    if (syncMode === 'fit-duration') {
      for (const sc of scenes) {
        if (sc._voiceClip?.duration) {
          const needed = Number((sc._voiceClip.duration + 0.3).toFixed(1));
          if (needed > (Number(sc.duration) || 3)) {
            sc.duration = needed;
            adjustedCount++;
          }
        }
      }
    }

    // Compute total timeline duration
    let totalSec = 0;
    const starts = scenes.map((sc) => {
      const st = totalSec;
      totalSec += Math.max(0.5, Number(sc.duration) || 3.0);
      return st;
    });

    const outLen = Math.ceil((totalSec + 0.4) * sr);
    const outBuf = this.ctx.createBuffer(1, outLen, sr);
    const outData = outBuf.getChannelData(0);

    for (let i = 0; i < scenes.length; i++) {
      const sc = scenes[i];
      const clip = sc._voiceClip;
      if (!clip || !clip.samples) continue;

      const sceneDur = Math.max(0.5, Number(sc.duration) || 3.0);
      const leadPad = 0.08; // start crisp right after cut enters
      const availSec = Math.max(0.4, sceneDur - leadPad - 0.14); // leave 0.14s clean breath before next cut

      let pcm = clip.samples;
      if (syncMode === 'fit-speed' && clip.duration > availSec) {
        const factor = Math.min(1.42, clip.duration / availSec);
        pcm = this._timeScaleWSOLA(pcm, sr, factor);
        adjustedCount++;
      }

      const destOffset = Math.floor((starts[i] + leadPad) * sr);
      const maxCopy = Math.min(pcm.length, Math.floor((sceneDur - leadPad - 0.04) * sr));
      const fade = Math.min(Math.floor(sr * 0.015), Math.floor(maxCopy / 4));

      for (let k = 0; k < maxCopy && destOffset + k < outLen; k++) {
        let env = 1;
        if (k < fade) env = k / fade;
        else if (k > maxCopy - fade) env = (maxCopy - k) / fade;
        outData[destOffset + k] += pcm[k] * env;
      }
    }

    this.voiceBuffer = outBuf;
    return { duration: totalSec, adjustedCount };
  }

  async loadVoiceFromFile(file) {
    const arr = await file.arrayBuffer();
    return this.loadVoiceFromArrayBuffer(arr);
  }

  /**
   * Triggers a crisp procedural Cinema SFX right on scene start / transition
   */
  triggerSfx(type) {
    if (!type || type === 'none') return;
    this.ensureContext();
    const t = this.ctx.currentTime + 0.01;

    if (type === 'plate-slam') {
      // Heavy 20kg rubber bumper plate drop onto CrossFit rubber floor + controlled dead-bounce thump!
      const hitAt = (startTime, power) => {
        const sub = this.ctx.createOscillator();
        const sg = this.ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(145, startTime);
        sub.frequency.exponentialRampToValueAtTime(28, startTime + 0.24);
        sg.gain.setValueAtTime(0.85 * power, startTime);
        sg.gain.exponentialRampToValueAtTime(0.001, startTime + 0.42);
        sub.connect(sg);
        sg.connect(this.sfxGain);
        sub.start(startTime);
        sub.stop(startTime + 0.45);

        // Low-passed rubber mat impact thud noise
        const dur = 0.18;
        const nLen = Math.floor(this.ctx.sampleRate * dur);
        const nBuf = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
        const nd = nBuf.getChannelData(0);
        for (let i = 0; i < nLen; i++) nd[i] = (Math.random() * 2 - 1) * Math.exp(-i / (nLen * 0.22));
        const ns = this.ctx.createBufferSource();
        ns.buffer = nBuf;
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(420, startTime);
        lp.frequency.exponentialRampToValueAtTime(95, startTime + dur);
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(0.7 * power, startTime);
        ng.gain.exponentialRampToValueAtTime(0.001, startTime + dur);
        ns.connect(lp);
        lp.connect(ng);
        ng.connect(this.sfxGain);
        ns.start(startTime);
      };
      hitAt(t, 1.0);
      hitAt(t + 0.19, 0.36); // authentic rubber dead-bounce settle
    } else if (type === 'barbell-clank') {
      // Crisp Olympic stainless sleeve metallic clack + ring
      const freqs = [1680, 2940, 4420, 6100];
      freqs.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.exponentialRampToValueAtTime(f * 0.94, t + 0.14);
        g.gain.setValueAtTime(0.28 / (idx * 0.55 + 1), t);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 0.18);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.2);
      });
      // Solid heavy lock thud right underneath
      const thud = this.ctx.createOscillator();
      const tg = this.ctx.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(190, t);
      thud.frequency.exponentialRampToValueAtTime(52, t + 0.09);
      tg.gain.setValueAtTime(0.42, t);
      tg.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      thud.connect(tg);
      tg.connect(this.sfxGain);
      thud.start(t);
      thud.stop(t + 0.14);
    } else if (type === 'chalk-whoosh') {
      // High-energy kinetic chalk puff & fast whip-pan air cut
      const dur = 0.42;
      const bufSize = Math.floor(this.ctx.sampleRate * dur);
      const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 1.6;
      bp.frequency.setValueAtTime(380, t);
      bp.frequency.exponentialRampToValueAtTime(3200, t + 0.14);
      bp.frequency.exponentialRampToValueAtTime(520, t + dur);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.46, t + 0.1);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      noise.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain);
      noise.start(t);
    } else if (type === 'droplet') {
      // Crystal water droplet plink (rapid pitch rise) + deep dark studio resonance
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, t);
      osc.frequency.exponentialRampToValueAtTime(1480, t + 0.08);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.45, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.38);

      // Deep sub resonance under droplet
      const sub = this.ctx.createOscillator();
      const sg = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(92, t + 0.04);
      sub.frequency.exponentialRampToValueAtTime(42, t + 0.9);
      sg.gain.setValueAtTime(0.38, t + 0.04);
      sg.gain.exponentialRampToValueAtTime(0.001, t + 1.0);
      sub.connect(sg);
      sg.connect(this.sfxGain);
      sub.start(t + 0.04);
      sub.stop(t + 1.05);
    } else if (type === 'metallic-click') {
      // Luxury watch / precision hardware click-tick (3 crisp micro-ticks)
      [0, 0.14, 0.28].forEach((delay, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(2400 + idx * 320, t + delay);
        osc.frequency.exponentialRampToValueAtTime(900, t + delay + 0.035);
        g.gain.setValueAtTime(idx === 0 ? 0.34 : 0.2, t + delay);
        g.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.045);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(t + delay);
        osc.stop(t + delay + 0.05);
      });
    } else if (type === 'water-whoosh') {
      // Filtered velvet pink-noise sweep (luxury air/water transition)
      const dur = 0.85;
      const bufSize = Math.floor(this.ctx.sampleRate * dur);
      const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 2.4;
      filter.frequency.setValueAtTime(280, t);
      filter.frequency.exponentialRampToValueAtTime(1600, t + 0.42);
      filter.frequency.exponentialRampToValueAtTime(340, t + dur);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.32, t + 0.35);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);

      noise.connect(filter);
      filter.connect(g);
      g.connect(this.sfxGain);
      noise.start(t);
    } else if (type === 'bass-drop') {
      // Deep cinema trailer sub boom (Apple / Nike reveal impact)
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(115, t);
      osc.frequency.exponentialRampToValueAtTime(34, t + 0.65);
      g.gain.setValueAtTime(0.65, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.95);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 1.0);
    } else if (type === 'luxury-swell') {
      // Ethereal shimmering harmonic chord swell (Chanel / Dior outro)
      const freqs = [293.66, 440.0, 587.33, 880.0]; // D minor / open 5th shimmer
      freqs.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.09 / (idx * 0.4 + 1), t + 0.65);
        g.gain.exponentialRampToValueAtTime(0.001, t + 1.9);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 2.0);
      });
    } else if (type === 'pop-bubble') {
      // Cute short-form subtitle/sticker pop
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, t);
      osc.frequency.exponentialRampToValueAtTime(860, t + 0.075);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.55, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.15);
    } else if (type === 'ding-chime') {
      // Bright quiz/key-point bell ding (C6 + G6 harmonics)
      [1046.5, 1567.98].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t + idx * 0.055);
        g.gain.setValueAtTime(0.001, t + idx * 0.055);
        g.gain.linearRampToValueAtTime(idx === 0 ? 0.36 : 0.28, t + idx * 0.055 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.055 + 0.7);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(t + idx * 0.055);
        osc.stop(t + idx * 0.055 + 0.75);
      });
    } else if (type === 'cash-register') {
      // Commerce sale cha-ching (metallic rattle + bright high shimmer)
      [1850, 2637, 3520].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        const d = idx * 0.05;
        osc.frequency.setValueAtTime(freq, t + d);
        g.gain.setValueAtTime(0.001, t + d);
        g.gain.linearRampToValueAtTime(0.32, t + d + 0.008);
        g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.55);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(t + d);
        osc.stop(t + d + 0.58);
      });
    } else if (type === 'camera-shutter') {
      // Crisp DSLR shutter click-clack
      [0, 0.07].forEach((d, idx) => {
        const bufSize = Math.floor(this.ctx.sampleRate * 0.045);
        const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.value = idx === 0 ? 2800 : 1900;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.65, t + d);
        g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.045);
        noise.connect(hp);
        hp.connect(g);
        g.connect(this.sfxGain);
        noise.start(t + d);
      });
    } else if (type === 'whoosh-fast') {
      // Snappy 0.28s Reels whip transition swoosh
      const dur = 0.28;
      const bufSize = Math.floor(this.ctx.sampleRate * dur);
      const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 1.4;
      bp.frequency.setValueAtTime(500, t);
      bp.frequency.exponentialRampToValueAtTime(4200, t + 0.11);
      bp.frequency.exponentialRampToValueAtTime(450, t + dur);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.5, t + 0.09);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      noise.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain);
      noise.start(t);
    } else if (type === 'riser-build') {
      // Anticipation pitch riser (0.9s)
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(980, t + 0.85);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(400, t);
      lp.frequency.exponentialRampToValueAtTime(3600, t + 0.85);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.24, t + 0.78);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.92);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.95);
    } else if (type === 'vine-boom') {
      // Comedy / Shock Fact-check Vine Boom!
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, t);
      osc.frequency.exponentialRampToValueAtTime(32, t + 0.35);
      g.gain.setValueAtTime(0.9, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.15);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 1.2);
    } else if (type === 'type-click') {
      // Rapid 4-stroke mechanical keyboard typing click
      [0, 0.06, 0.12, 0.19].forEach((d, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(1600 + (idx % 2) * 350, t + d);
        osc.frequency.exponentialRampToValueAtTime(420, t + d + 0.025);
        g.gain.setValueAtTime(0.2, t + d);
        g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.03);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(t + d);
        osc.stop(t + d + 0.035);
      });
    } else if (type === 'sparkle-magic') {
      // Beauty / Aesthetic ascending harp sparkle shimmer
      [1046.5, 1318.5, 1567.98, 2093.0, 2637.0].forEach((freq, idx) => {
        const d = idx * 0.055;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t + d);
        g.gain.setValueAtTime(0.001, t + d);
        g.gain.linearRampToValueAtTime(0.18, t + d + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.55);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(t + d);
        osc.stop(t + d + 0.6);
      });
    } else if (type === 'alert-ping') {
      // Attention-grabbing double warning ping
      [0, 0.13].forEach((d) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(920, t + d);
        g.gain.setValueAtTime(0.001, t + d);
        g.gain.linearRampToValueAtTime(0.35, t + d + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.11);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(t + d);
        osc.stop(t + d + 0.12);
      });
    }
  }

  stop() {
    this.isPlaying = false;
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    for (const src of this.activeSources) {
      try {
        src.stop();
      } catch {
        // ignore
      }
    }
    this.activeSources = [];
  }

  start({
    preset,
    volume,
    offsetSec = 0,
    bgmStartOffset = 0,
    bgmFadeIn = 0,
    enableBgm = true,
    enableTts = true,
    enableClipAudio = true,
    sfxVolume = 0.55,
    enableSfx = true,
    ttsPlaybackRate = 1.0,
    bgmPlaybackRate = 1.0,
  }) {
    this.stop();
    this.ensureContext();
    this.isPlaying = true;
    const initBgmVol = enableBgm ? (bgmFadeIn > 0.05 && offsetSec < bgmFadeIn ? volume * Math.max(0.02, offsetSec / bgmFadeIn) : volume) : 0;
    this.setBgmVolume(initBgmVol);
    this.setSfxVolume(enableSfx ? sfxVolume : 0);
    this.setTtsEnabled(enableTts);
    this.setClipAudioEnabled(enableClipAudio);

    if (enableTts && this.voiceBuffer && offsetSec < this.voiceBuffer.duration) {
      const vSrc = this.ctx.createBufferSource();
      vSrc.buffer = this.voiceBuffer;
      vSrc.playbackRate.value = Math.max(0.05, Math.min(16, Number(ttsPlaybackRate) || 1.0));
      vSrc.connect(this.ttsGain);
      vSrc.start(0, offsetSec);
      this.activeSources.push(vSrc);
    }

    if (!enableBgm || preset === 'none') return;

    if (preset === 'custom' && this.customBgmBuffer) {
      const bSrc = this.ctx.createBufferSource();
      bSrc.buffer = this.customBgmBuffer;
      bSrc.loop = true;
      bSrc.playbackRate.value = Math.max(0.05, Math.min(16, Number(bgmPlaybackRate) || 1.0));
      bSrc.connect(this.bgmGain);
      const startOff = Math.max(0, Number(bgmStartOffset) || 0);
      const loopOffset = (startOff + Math.max(0, offsetSec)) % Math.max(0.1, this.customBgmBuffer.duration);
      bSrc.start(0, loopOffset);
      this.activeSources.push(bSrc);
      return;
    }

    this._startProceduralBeat(preset);
  }

  _startProceduralBeat(preset) {
    const bpm =
      preset === 'chanel-minimal'
        ? 76
        : preset === 'vlog-lofi'
        ? 84
        : preset === 'luxury'
        ? 88
        : preset === 'nike-dark'
        ? 94
        : preset === 'trap'
        ? 96
        : preset === 'cafe-bossa'
        ? 102
        : preset === 'info-clean'
        ? 104
        : preset === 'cute-marimba'
        ? 108
        : preset === 'lookbook'
        ? 110
        : preset === 'pet-bouncy'
        ? 116
        : 126;
    const stepDur = 60 / bpm / 4;
    let step = 0;
    let nextNoteTime = this.ctx.currentTime + 0.04;
    const scheduleAhead = 0.18;

    const triggerStep = (time, s) => {
      const barStep = s % 16;
      const chordIdx = Math.floor(s / 16) % 4;

      if (preset === 'vlog-lofi') {
        // Warm honeymoon / travel vlog Lo-Fi Rhodes & mellow acoustic groove (84 BPM)
        const chords = [
          [261.63, 329.63, 392.0, 493.88], // Cmaj7
          [220.0, 261.63, 329.63, 392.0],  // Am7
          [174.61, 220.0, 261.63, 329.63], // Fmaj7
          [196.0, 246.94, 293.66, 329.63], // G6
        ];
        if (barStep === 0) {
          this._bass(time, chords[chordIdx][0] / 2, stepDur * 13, 0.22, 'sine');
          for (let i = 0; i < 3; i++) {
            this._pad(time + i * 0.025, chords[chordIdx][i], stepDur * 14, 0.068);
          }
        }
        if (barStep === 0 || barStep === 10) this._kick(time, 0.48, 44);
        if (barStep === 4 || barStep === 12) this._snare(time, 0.13);
        if (barStep % 2 === 0) this._hihat(time, barStep % 4 === 0 ? 0.065 : 0.038);
        if (barStep === 6 || barStep === 14) {
          this._bellNote(time, chords[chordIdx][barStep === 6 ? 3 : 2], 0.065);
        }
      } else if (preset === 'cafe-bossa') {
        // Cozy cafe & foodie acoustic bossa groove (102 BPM)
        const chords = [
          [261.63, 329.63, 392.0, 440.0],  // C6
          [220.0, 261.63, 329.63, 392.0],  // Am7
          [293.66, 349.23, 440.0, 523.25], // Dm7
          [196.0, 246.94, 349.23, 392.0],  // G7
        ];
        if (barStep === 0 || barStep === 6 || barStep === 10) {
          this._bass(time, chords[chordIdx][0] / 2, stepDur * 3.5, 0.22, 'triangle');
        }
        if (barStep === 0 || barStep === 3 || barStep === 6 || barStep === 10 || barStep === 12) {
          this._marimbaNote(time, chords[chordIdx][1], 0.10, 0.26);
          this._marimbaNote(time, chords[chordIdx][2], 0.08, 0.26);
        }
        if (barStep === 0 || barStep === 8) this._kick(time, 0.42, 52);
        if (barStep % 2 === 1) this._hihat(time, 0.075);
      } else if (preset === 'cute-marimba') {
        // Warm, adorable baby & family xylophone / marimba melody (108 BPM)
        const mel = [
          [523.25, 659.25, 783.99, 659.25],
          [587.33, 698.46, 880.0, 698.46],
          [523.25, 659.25, 783.99, 1046.5],
          [493.88, 587.33, 783.99, 587.33],
        ];
        const roots = [130.81, 146.83, 130.81, 196.0];
        if (barStep === 0 || barStep === 8) {
          this._bass(time, roots[chordIdx], stepDur * 6, 0.18, 'sine');
        }
        if (barStep === 0 || barStep === 4 || barStep === 8 || barStep === 12) {
          const note = mel[chordIdx][barStep / 4];
          this._marimbaNote(time, note, 0.14, 0.34);
        }
        if (barStep === 6 || barStep === 14) {
          this._bellNote(time, mel[chordIdx][1] * 1.5, 0.045);
        }
        if (barStep === 0) this._kick(time, 0.34, 58);
        if (barStep === 4 || barStep === 12) this._hihat(time, 0.05);
      } else if (preset === 'pet-bouncy') {
        // Playful cat/dog pizzicato bouncy comedy groove (116 BPM)
        const riff = [
          [392.0, 493.88, 587.33, 493.88],
          [349.23, 440.0, 523.25, 440.0],
          [329.63, 392.0, 493.88, 392.0],
          [293.66, 392.0, 493.88, 587.33],
        ];
        if (barStep % 4 === 0) this._kick(time, 0.5, 62);
        if (barStep === 4 || barStep === 12) this._snare(time, 0.18);
        if (barStep % 2 === 1) this._hihat(time, 0.065);
        if (barStep === 0 || barStep === 3 || barStep === 6 || barStep === 10 || barStep === 14) {
          const idx = Math.floor(barStep / 4) % 4;
          this._marimbaNote(time, riff[chordIdx][idx], 0.15, 0.16);
        }
        if (barStep === 0 || barStep === 8) {
          this._bass(time, riff[chordIdx][0] / 2, stepDur * 2.5, 0.22, 'triangle');
        }
      } else if (preset === 'info-clean') {
        // Clean modern tech/tips minimal pulse (stays crisp under narration!)
        const roots = [110.0, 130.81, 146.83, 123.47];
        if (barStep === 0 || barStep === 8) this._kick(time, 0.52, 48);
        if (barStep === 4 || barStep === 12) this._snare(time, 0.16);
        if (barStep % 2 === 0) this._hihat(time, 0.055);
        if (barStep === 0) this._bass(time, roots[chordIdx], stepDur * 10, 0.2, 'sine');
        if (barStep === 2 || barStep === 6 || barStep === 10 || barStep === 14) {
          this._marimbaNote(time, roots[chordIdx] * (barStep === 10 ? 4 : 3), 0.09, 0.18);
        }
      } else if (preset === 'chanel-minimal') {
        // Luxury perfume CF: sparse glass piano harmonics + warm deep sub bed (leaves room for Korean narration!)
        const chords = [
          [146.83, 220.0, 293.66, 349.23], // Dm9 feel
          [130.81, 196.0, 261.63, 329.63], // Cmaj7
          [116.54, 174.61, 233.08, 293.66], // Bbmaj7
          [110.0, 164.81, 220.0, 277.18], // A7sus
        ];
        if (barStep === 0) {
          this._bass(time, chords[chordIdx][0] / 2, stepDur * 14, 0.24, 'sine');
          this._pad(time, chords[chordIdx][1], stepDur * 15, 0.085);
          this._pad(time, chords[chordIdx][2], stepDur * 15, 0.065);
        }
        // Delicate glass piano chime notes
        if (barStep === 0 || barStep === 6 || barStep === 10) {
          const noteIdx = barStep === 0 ? 3 : barStep === 6 ? 2 : 1;
          this._bellNote(time, chords[chordIdx][noteIdx] * 2, 0.09);
        }
        if (barStep === 0) this._kick(time, 0.55, 34);
      } else if (preset === 'nike-dark') {
        // High-end dark sports commercial pulse (heartbeat sub + cinematic tension strings)
        if (barStep === 0 || barStep === 3) this._kick(time, 0.92, 36);
        if (barStep === 8) this._snare(time, 0.26);
        if (barStep % 4 === 2) this._hihat(time, 0.08);
        const roots = [55.0, 55.0, 49.0, 61.74];
        if (barStep === 0) {
          this._bass(time, roots[chordIdx], stepDur * 12, 0.34, 'triangle');
          this._pad(time, roots[chordIdx] * 4, stepDur * 15, 0.09);
          this._pad(time, roots[chordIdx] * 6, stepDur * 15, 0.06);
        }
      } else if (preset === 'luxury') {
        if (barStep === 0) this._kick(time, 0.85, 36);
        if (barStep === 8) this._kick(time, 0.48, 40);
        if (barStep === 4 || barStep === 12) this._hihat(time, 0.06);
        const luxChords = [
          [146.83, 174.61, 220.0],
          [130.81, 164.81, 196.0],
          [116.54, 146.83, 174.61],
          [110.0, 138.59, 164.81],
        ];
        if (barStep === 0) {
          for (const freq of luxChords[chordIdx]) this._pad(time, freq, stepDur * 15.5, 0.1);
          this._bass(time, luxChords[chordIdx][0] / 2, stepDur * 7, 0.28, 'sine');
        }
      } else if (preset === 'energy') {
        if (barStep % 4 === 0) this._kick(time, 0.9);
        if (barStep === 4 || barStep === 12) this._snare(time, 0.45);
        if (barStep % 2 === 1) this._hihat(time, 0.16);
        const roots = [55, 65.41, 73.42, 61.74];
        if (barStep % 2 === 0) this._bass(time, roots[chordIdx], stepDur * 1.4, 0.32, 'sawtooth');
        const arp = [220, 261.63, 329.63, 392.0];
        if (barStep % 4 === 2) this._pluck(time, arp[(chordIdx + barStep) % arp.length] * 2, 0.14);
      } else if (preset === 'trap') {
        if (barStep === 0 || barStep === 7 || barStep === 10) this._kick(time, 1.0, 42);
        if (barStep === 8) this._snare(time, 0.55);
        if (barStep % 2 === 0 || barStep >= 13) this._hihat(time, barStep >= 13 ? 0.18 : 0.12);
        const roots = [49, 49, 55, 43.65];
        if (barStep === 0 || barStep === 10) this._bass(time, roots[chordIdx], stepDur * 3.2, 0.36, 'triangle');
      } else {
        if (barStep === 0 || barStep === 10) this._kick(time, 0.65, 52);
        if (barStep === 4 || barStep === 12) this._hihat(time, 0.14);
        const chords = [
          [220, 261.63, 329.63],
          [196, 246.94, 293.66],
          [174.61, 220, 261.63],
          [164.81, 196, 246.94],
        ];
        if (barStep === 0) {
          for (const freq of chords[chordIdx]) this._pad(time, freq, stepDur * 15, 0.08);
        }
      }
    };

    this.schedulerTimer = setInterval(() => {
      if (!this.isPlaying || !this.ctx) return;
      while (nextNoteTime < this.ctx.currentTime + scheduleAhead) {
        triggerStep(nextNoteTime, step);
        nextNoteTime += stepDur;
        step++;
      }
    }, 45);
  }

  _marimbaNote(time, freq, vol = 0.12, dur = 0.24) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, time + dur);
    osc.connect(g);
    g.connect(this.bgmGain);
    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  _bellNote(time, freq, vol = 0.08) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0008, time + 1.35);
    osc.connect(g);
    g.connect(this.bgmGain);
    osc.start(time);
    osc.stop(time + 1.4);
  }

  _kick(time, vol = 0.8, endFreq = 48) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, time);
    osc.frequency.exponentialRampToValueAtTime(endFreq, time + 0.12);
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
    osc.connect(gain);
    gain.connect(this.bgmGain);
    osc.start(time);
    osc.stop(time + 0.24);
  }

  _snare(time, vol = 0.4) {
    const bufSize = this.ctx.sampleRate * 0.12;
    const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1100;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain);
    noise.start(time);
  }

  _hihat(time, vol = 0.15) {
    const bufSize = this.ctx.sampleRate * 0.04;
    const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6500;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.035);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain);
    noise.start(time);
  }

  _bass(time, freq, dur, vol = 0.28, type = 'sawtooth') {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, time);
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  _pluck(time, freq, vol = 0.12) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
    osc.connect(gain);
    gain.connect(this.bgmGain);
    osc.start(time);
    osc.stop(time + 0.18);
  }

  _pad(time, freq, dur, vol = 0.08) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.28);
    gain.gain.linearRampToValueAtTime(0.001, time + dur);
    osc.connect(gain);
    gain.connect(this.bgmGain);
    osc.start(time);
    osc.stop(time + dur + 0.05);
  }
}
