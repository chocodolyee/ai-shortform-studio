// High-Resolution 1080x1920 9:16 Video & Thumbnail Exporter

import { getTotalDuration, getSceneAtTime, renderFrame, resetTransitionCache, setFrameExactMode, computeSpeedRamp } from './templates.js';

function pickSupportedMimeType() {
  const candidates = [
    { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mime: 'video/mp4;codecs=avc1,mp4a.40.2', ext: 'mp4' },
    { mime: 'video/mp4', ext: 'mp4' },
    { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mime: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' },
  ];
  for (const c of candidates) {
    if (window.MediaRecorder && MediaRecorder.isTypeSupported(c.mime)) {
      return c;
    }
  }
  return { mime: '', ext: 'webm' };
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function exportThumbnail(canvas, productName) {
  const safeName = (productName || 'shortform_studio').replace(/[^\w가-힣-]+/g, '_');
  canvas.toBlob((blob) => {
    if (!blob) return;
    triggerDownload(blob, `${safeName}_썸네일.png`);
  }, 'image/png');
}

/**
 * Renders & exports clean 4:5 (1080x1350) Instagram Card News Carousel PNG slides!
 * Supports single-slide export (onlyIndex) or full-deck batch export with slide numbers + SWIPE badge.
 */
export async function exportCardNewsSlides({ state, includeChrome = true, onlyIndex = null, onProgress = null }) {
  if (!state.scenes.length) throw new Error('내보낼 씬이 없습니다.');
  const off = document.createElement('canvas');
  off.width = 1080;
  off.height = 1350;
  const oCtx = off.getContext('2d');

  const indices =
    onlyIndex != null && onlyIndex >= 0 && onlyIndex < state.scenes.length
      ? [onlyIndex]
      : state.scenes.map((_, i) => i);

  const safeName = (state.product.name || '숏폼_카드뉴스').replace(/[^\w가-힣-]+/g, '_');
  const total = state.scenes.length;

  // Compute each scene's start timestamp
  const starts = [];
  let acc = 0;
  for (const sc of state.scenes) {
    starts.push(acc);
    acc += Math.max(0.2, Number(sc.duration) || 2.5);
  }

  let exported = 0;
  for (const idx of indices) {
    const sc = state.scenes[idx];
    const dur = Math.max(0.2, Number(sc.duration) || 2.5);
    const sampleTime = starts[idx] + Math.min(dur * 0.45, 0.9); // fully entered subtitle & clean mid-action frame

    // If the scene uses a video clip, seek cleanly to its mid-frame and wait for seeked event!
    const asset = state.assets.find((a) => a.id === sc.assetId);
    if (asset?.type === 'video' && asset.videoEl) {
      const cStart = Number(sc.clipStart) || 0;
      const cEnd = sc.clipEnd != null ? Number(sc.clipEnd) : (asset.videoEl.duration || dur);
      const targetT = Math.min(Math.max(cStart, cEnd - 0.1), cStart + Math.min((cEnd - cStart) * 0.45, 0.9));
      await new Promise((resolve) => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          resolve();
        };
        asset.videoEl.addEventListener('seeked', finish, { once: true });
        setTimeout(finish, 450);
        try { asset.videoEl.currentTime = targetT; } catch { finish(); }
      });
    }

    const slideState = {
      ...state,
      playback: { ...state.playback, isPlaying: false },
      design: { ...state.design, aspectRatio: '4:5', subtitleAnim: 'none' },
      _cardNewsSlide: includeChrome ? { index: idx, total, showSwipe: true } : null,
    };

    resetTransitionCache();
    renderFrame(oCtx, slideState, sampleTime, false);

    const blob = await new Promise((resolve) => off.toBlob(resolve, 'image/png'));
    if (blob) {
      const slideNum = String(idx + 1).padStart(2, '0');
      triggerDownload(blob, `${safeName}_카드뉴스_${slideNum}.png`);
      exported++;
    }
    if (onProgress) onProgress(exported, indices.length);
    if (indices.length > 1) await new Promise((r) => setTimeout(r, 260));
  }

  return { exportedCount: exported, width: 1080, height: 1350 };
}

// ============================================================================
// WebCodecs Frame-Exact Zero-Stutter MP4 Engine (H.264 + AAC, fixed 30/60 fps)
// Every frame is rendered at an exact timestamp after an exact video seek, so the
// output never freezes at the start or stutters at cuts — even in a background tab.
// ============================================================================
const CONST_SPEED_MUL = { '0.5x': 0.5, '0.75x': 0.75, normal: 1.0, '1.5x': 1.5, '2.0x': 2.0 };
const AUDIO_SAMPLE_RATE = 48000;
const clampNum = (v, min, max) => Math.max(min, Math.min(max, v));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function canUseWebCodecs() {
  return (
    typeof VideoEncoder === 'function' &&
    typeof AudioEncoder === 'function' &&
    typeof VideoFrame === 'function' &&
    typeof AudioData === 'function' &&
    typeof OfflineAudioContext === 'function'
  );
}

function seekExact(videoEl, t) {
  return new Promise((resolve) => {
    if (!videoEl || !Number.isFinite(t)) return resolve();
    if (Math.abs(videoEl.currentTime - t) < 0.0005 && !videoEl.seeking && videoEl.readyState >= 2) return resolve();
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      videoEl.removeEventListener('seeked', finish);
      resolve();
    };
    const timer = setTimeout(finish, 2500);
    videoEl.addEventListener('seeked', finish);
    try { videoEl.currentTime = t; } catch { finish(); }
  });
}

// Mirrors templates.js drawImageWithMotion() clip-time math exactly (constant speeds + speed ramps).
function computeClipTargetTime(scene, localTime, localProgress, vidDurIn) {
  const vidDur = Math.max(0.2, vidDurIn || 3);
  const clipStart = clampNum(Number(scene.clipStart) || 0, 0, Math.max(0, vidDur - 0.1));
  const rawEnd = scene.clipEnd != null && Number(scene.clipEnd) > 0 ? Number(scene.clipEnd) : vidDur;
  const clipEnd = clampNum(rawEnd, Math.min(vidDur, clipStart + 0.1), vidDur);
  const span = Math.max(0.1, clipEnd - clipStart);
  const mul = CONST_SPEED_MUL[scene.speedMode || 'normal'];
  if (mul != null) {
    return clampNum(clipStart + localTime * mul, clipStart, Math.max(clipStart, Math.min(vidDur - 0.03, clipEnd - 0.02)));
  }
  const { mappedP } = computeSpeedRamp(scene.speedMode, localProgress);
  return clampNum(clipStart + mappedP * span, clipStart, Math.max(clipStart, clipEnd - 0.03));
}

async function pickVideoEncoderConfig(width, height, fps, bitrate) {
  const base = {
    width,
    height,
    bitrate: Math.max(3_000_000, Number(bitrate) || 14_000_000),
    framerate: fps,
    latencyMode: 'realtime',
    avc: { format: 'avc' },
  };
  // Constrained Baseline first (0 B-frames, max compatibility), then Main/High as safety nets.
  for (const codec of ['avc1.42002a', 'avc1.4d002a', 'avc1.640034']) {
    const cfg = { ...base, codec };
    try {
      const res = await VideoEncoder.isConfigSupported(cfg);
      if (res.supported) return cfg;
    } catch {}
  }
  return null;
}

/**
 * Offline 48kHz stereo mix of the whole timeline: clip audio (trim · speed · volume · mute range ·
 * 45ms edge fades), preset/custom BGM (fade in/out), TTS voice and per-scene SFX.
 * Supports global exportSpeed (0.1x ~ 8.0x) and audioSpeedMode ('bgm-keep' | 'all-speed' | 'mute').
 */
async function renderOfflineAudioMixCore({ state, audioEngine, baseTotalSec, outputTotalSec, exportSpeed = 1.0 }) {
  const length = Math.max(1, Math.ceil(outputTotalSec * AUDIO_SAMPLE_RATE));
  const off = new OfflineAudioContext(2, length, AUDIO_SAMPLE_RATE);
  let fakeNow = 0;
  const ctxProxy = new Proxy(off, {
    get(target, prop) {
      if (prop === 'currentTime') return fakeNow;
      const v = Reflect.get(target, prop, target);
      return typeof v === 'function' ? v.bind(target) : v;
    },
  });

  const master = off.createGain();
  master.connect(off.destination);
  const mk = () => {
    const g = off.createGain();
    g.connect(master);
    return g;
  };
  const nodes = { bgmGain: mk(), sfxGain: mk(), ttsGain: mk(), clipAudioGain: mk() };

  const savedKeys = ['ctx', 'masterGain', 'bgmGain', 'sfxGain', 'ttsGain', 'clipAudioGain', 'activeSources', 'schedulerTimer', 'isPlaying'];
  const saved = {};
  savedKeys.forEach((k) => { saved[k] = audioEngine[k]; });
  const hadOwnEnsure = Object.prototype.hasOwnProperty.call(audioEngine, 'ensureContext');
  const ownEnsure = audioEngine.ensureContext;

  const audio = state.audio || {};
  const enableBgm = audio.enableBgm !== false;
  const enableSfx = audio.enableSfx !== false;
  const keepClip = audio.keepClipAudio !== false;

  try {
    audioEngine.ctx = ctxProxy;
    audioEngine.masterGain = master;
    Object.assign(audioEngine, nodes);
    audioEngine.activeSources = [];
    audioEngine.schedulerTimer = null;
    audioEngine.ensureContext = () => {}; // never resume() an offline context before rendering

    fakeNow = 0;
    audioEngine.start({
      preset: audio.bgmPreset,
      volume: (Number(audio.bgmVolume) || 0) / 100,
      offsetSec: 0,
      bgmStartOffset: Number(audio.bgmStartOffset) || 0,
      bgmFadeIn: Number(audio.bgmFadeIn) || 0,
      enableBgm,
      enableTts: audio.enableTtsVoice !== false,
      enableClipAudio: keepClip,
      sfxVolume: (audio.sfxVolume ?? 55) / 100,
      enableSfx,
      ttsPlaybackRate: exportSpeed,
      bgmPlaybackRate: 1.0,
    });

    // Procedural BGM uses a look-ahead interval scheduler: jump its clock to the end so
    // a single tick schedules every note of the whole timeline.
    if (audioEngine.schedulerTimer) {
      fakeNow = outputTotalSec + 0.5;
      await sleep(document.hidden ? 1600 : 180);
      clearInterval(audioEngine.schedulerTimer);
      audioEngine.schedulerTimer = null;
    }

    // BGM fade-in / fade-out envelope aligned to final output duration
    for (let t = 0; t <= outputTotalSec + 0.001; t += 0.05) {
      fakeNow = t;
      audioEngine.updateAutoDucking({
        globalTimeSec: t,
        totalDurationSec: outputTotalSec,
        clipGain: 0,
        baseBgmVol01: (Number(audio.bgmVolume) || 0) / 100,
        enableBgm,
        autoDuck: false,
        enableTts: audio.enableTtsVoice !== false,
        bgmFadeIn: Number(audio.bgmFadeIn) || 0,
        bgmFadeOut: Number(audio.bgmFadeOut) || 0,
      });
    }

    // Per-scene SFX exactly at each speed-scaled scene start
    let acc = 0;
    for (const sc of state.scenes) {
      const dur = Math.max(0.2, Number(sc.duration) || 2.2);
      if (enableSfx && sc.sfx && sc.sfx !== 'none') {
        fakeNow = acc / exportSpeed;
        try { audioEngine.triggerSfx(sc.sfx); } catch {}
      }
      acc += dur;
    }

    // Original clip audio, sample-accurate per scene (scaled cleanly by exportSpeed)
    if (keepClip) {
      const globalVol = (audio.globalClipVolume ?? 100) / 100;
      const decodedCache = new Map();
      const decodeAsset = async (asset) => {
        if (decodedCache.has(asset.id)) return decodedCache.get(asset.id);
        let buf = null;
        try {
          const ab = await (await fetch(asset.dataUrl)).arrayBuffer();
          buf = await off.decodeAudioData(ab);
        } catch {
          buf = null; // clip without an audio track
        }
        decodedCache.set(asset.id, buf);
        return buf;
      };

      acc = 0;
      for (const sc of state.scenes) {
        const dur = Math.max(0.2, Number(sc.duration) || 2.2);
        const outAcc = acc / exportSpeed;
        const outDur = dur / exportSpeed;
        const asset = state.assets.find((a) => a.id === sc.assetId);
        if (asset?.type === 'video' && asset.dataUrl) {
          const buf = await decodeAsset(asset);
          if (buf) {
            const vidDur = asset.videoEl?.duration || buf.duration;
            const clipStart = computeClipTargetTime(sc, 0, 0, vidDur);
            const clipEnd = computeClipTargetTime(sc, dur, 1, vidDur);
            const baseRate = clampNum((clipEnd - clipStart) / dur || 1, 0.25, 4);
            const rate = clampNum(baseRate * exportSpeed, 0.05, 16);
            const src = off.createBufferSource();
            src.buffer = buf;
            src.playbackRate.value = rate;
            const g = off.createGain();
            const steps = Math.max(2, Math.min(2000, Math.ceil(outDur * 100)));
            for (let i = 0; i <= steps; i++) {
              const frac = i / steps;
              const srcLt = frac * dur;
              const outLt = frac * outDur;
              const clipTime = computeClipTargetTime(sc, srcLt, frac, vidDur);
              const val = audioEngine.computeSceneClipGain(sc, clipTime, true, globalVol);
              if (i === 0) g.gain.setValueAtTime(val, outAcc);
              else g.gain.linearRampToValueAtTime(val, outAcc + outLt);
            }
            src.connect(g);
            g.connect(nodes.clipAudioGain);
            if (clipStart < buf.duration - 0.01) {
              src.start(outAcc, clipStart);
              src.stop(Math.min(outputTotalSec, outAcc + outDur));
            }
          }
        }
        acc += dur;
      }
    }

    // Chroma-key PIP clip audio (loops from 0 like live playback)
    const pip = state.avatarPip;
    const chromaVid = pip?.enabled && pip.mode === 'chromakey-pip' ? pip._chromaVideoEl : null;
    if (chromaVid && !pip.chromaMuted && chromaVid.src) {
      try {
        const ab = await (await fetch(chromaVid.src)).arrayBuffer();
        const buf = await off.decodeAudioData(ab);
        const src = off.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.playbackRate.value = clampNum(exportSpeed, 0.05, 16);
        src.connect(nodes.clipAudioGain);
        src.start(0);
        src.stop(outputTotalSec);
      } catch {}
    }

    return await off.startRendering();
  } finally {
    savedKeys.forEach((k) => { audioEngine[k] = saved[k]; });
    if (hadOwnEnsure) audioEngine.ensureContext = ownEnsure;
    else delete audioEngine.ensureContext;
  }
}

function measureIntegratedLufs(buffer) {
  if (!buffer || !buffer.numberOfChannels || !buffer.length) return -Infinity;
  const nCh = Math.min(2, buffer.numberOfChannels);
  const len = buffer.length;
  const sr = buffer.sampleRate || AUDIO_SAMPLE_RATE;

  // ITU-R BS.1770-4 K-weighting biquads (48 kHz standard coefficients)
  const kChannels = [];
  for (let c = 0; c < nCh; c++) {
    const src = buffer.getChannelData(c);
    const out = new Float32Array(len);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    let p1 = 0, p2 = 0, q1 = 0, q2 = 0;
    for (let i = 0; i < len; i++) {
      const x0 = src[i];
      // Stage 1: pre-filter high-shelf (+4 dB)
      const s1 =
        1.53512485958697 * x0 +
        -2.69169618940638 * x1 +
        1.19839281085285 * x2 -
        -1.69065929318241 * y1 -
        0.73248077421585 * y2;
      x2 = x1; x1 = x0; y2 = y1; y1 = s1;
      // Stage 2: RLB high-pass
      const s2 =
        s1 - 2.0 * p1 + p2 -
        -1.99004745483398 * q1 -
        0.99007225036621 * q2;
      p2 = p1; p1 = s1; q2 = q1; q1 = s2;
      out[i] = s2;
    }
    kChannels.push(out);
  }

  const blockSamples = Math.max(1, Math.round(sr * 0.4));
  const hopSamples = Math.max(1, Math.round(sr * 0.1));
  const blockEnergies = [];

  if (len <= blockSamples) {
    let z = 0;
    for (let c = 0; c < nCh; c++) {
      const ch = kChannels[c];
      let sum = 0;
      for (let i = 0; i < len; i++) sum += ch[i] * ch[i];
      z += sum / len;
    }
    if (z <= 1e-12) return -Infinity;
    return -0.691 + 10 * Math.log10(z);
  }

  for (let start = 0; start + blockSamples <= len; start += hopSamples) {
    let z = 0;
    for (let c = 0; c < nCh; c++) {
      const ch = kChannels[c];
      let sum = 0;
      const end = start + blockSamples;
      for (let i = start; i < end; i++) sum += ch[i] * ch[i];
      z += sum / blockSamples;
    }
    const lBlock = z > 1e-12 ? -0.691 + 10 * Math.log10(z) : -Infinity;
    if (lBlock > -70) {
      blockEnergies.push({ z, l: lBlock });
    }
  }
  if (!blockEnergies.length) return -Infinity;

  let absMeanZ = 0;
  for (const b of blockEnergies) absMeanZ += b.z;
  absMeanZ /= blockEnergies.length;
  const relThreshold = -0.691 + 10 * Math.log10(Math.max(1e-12, absMeanZ)) - 10;

  let gatedSum = 0;
  let gatedCount = 0;
  for (const b of blockEnergies) {
    if (b.l > relThreshold) {
      gatedSum += b.z;
      gatedCount++;
    }
  }
  const finalZ = gatedCount > 0 ? gatedSum / gatedCount : absMeanZ;
  if (finalZ <= 1e-12) return -Infinity;
  return -0.691 + 10 * Math.log10(finalZ);
}

function applyGainAndTruePeakLimiter(buffer, gain, ceilingDb = -1.0) {
  const nCh = buffer.numberOfChannels;
  const len = buffer.length;
  // Slightly conservative ceiling (-1.05 dB) leaves margin for inter-sample true peaks (<= -1.0 dBTP)
  const ceiling = Math.pow(10, (ceilingDb - 0.05) / 20);
  const kneeStart = Math.pow(10, (ceilingDb - 1.4) / 20);
  const head = Math.max(1e-4, ceiling - kneeStart);

  for (let c = 0; c < nCh; c++) {
    const ch = buffer.getChannelData(c);
    for (let i = 0; i < len; i++) {
      let s = ch[i] * gain;
      const a = Math.abs(s);
      if (a > kneeStart) {
        s = Math.sign(s) * (kneeStart + head * Math.tanh((a - kneeStart) / head));
      }
      ch[i] = clampNum(s, -ceiling, ceiling);
    }
  }
}

export function masterAudioBufferForReels(buffer, targetLufs = -14.0, ceilingDb = -1.0) {
  if (!buffer || !buffer.numberOfChannels || !buffer.length) return buffer;
  const measured = measureIntegratedLufs(buffer);
  if (!Number.isFinite(measured) || measured <= -68) return buffer;

  // Allow up to +24 dB boost (gain 16x) so quiet mixes (-30..-38 LUFS) actually reach -14 LUFS
  const gain1 = clampNum(Math.pow(10, (targetLufs - measured) / 20), 0.2, 16.0);
  applyGainAndTruePeakLimiter(buffer, gain1, ceilingDb);

  // Quick 2nd-pass trim in case peak limiting pulled integrated loudness slightly below target
  const after1 = measureIntegratedLufs(buffer);
  if (Number.isFinite(after1) && after1 < targetLufs - 0.6) {
    const gain2 = clampNum(Math.pow(10, (targetLufs - after1) / 20), 1.0, 2.0);
    applyGainAndTruePeakLimiter(buffer, gain2, ceilingDb);
  }
  return buffer;
}

async function renderOfflineAudioMix({
  state,
  audioEngine,
  baseTotalSec,
  exportSpeed = 1.0,
  audioSpeedMode = 'bgm-keep',
  autoLoudness = null,
}) {
  const safeSpeed = clampNum(Number(exportSpeed) || 1.0, 0.1, 8.0);
  const outputTotalSec = baseTotalSec / safeSpeed;
  const outLength = Math.max(1, Math.ceil(outputTotalSec * AUDIO_SAMPLE_RATE));

  if (audioSpeedMode === 'mute') {
    const silentCtx = new OfflineAudioContext(2, outLength, AUDIO_SAMPLE_RATE);
    return silentCtx.createBuffer(2, outLength, AUDIO_SAMPLE_RATE);
  }

  let mixBuffer;
  if (audioSpeedMode === 'all-speed' && Math.abs(safeSpeed - 1.0) >= 0.001) {
    const baseMix = await renderOfflineAudioMixCore({
      state,
      audioEngine,
      baseTotalSec,
      outputTotalSec: baseTotalSec,
      exportSpeed: 1.0,
    });
    const reOff = new OfflineAudioContext(2, outLength, AUDIO_SAMPLE_RATE);
    const src = reOff.createBufferSource();
    src.buffer = baseMix;
    src.playbackRate.value = safeSpeed;
    src.connect(reOff.destination);
    src.start(0);
    mixBuffer = await reOff.startRendering();
  } else {
    mixBuffer = await renderOfflineAudioMixCore({
      state,
      audioEngine,
      baseTotalSec,
      outputTotalSec,
      exportSpeed: safeSpeed,
    });
  }

  const shouldMaster = autoLoudness != null ? Boolean(autoLoudness) : state.audio?.autoMaster !== false;
  if (shouldMaster) {
    masterAudioBufferForReels(mixBuffer, -14.0, -1.0);
  }
  return mixBuffer;
}

function buildVoiceLevelTrack(buffer, fps, totalFrames) {
  const ch = buffer.getChannelData(0);
  const win = Math.max(1, Math.floor(buffer.sampleRate / fps));
  const levels = new Float32Array(totalFrames);
  let smooth = 0;
  for (let f = 0; f < totalFrames; f++) {
    const start = Math.floor((f / fps) * buffer.sampleRate);
    let sum = 0;
    let n = 0;
    for (let i = start; i < Math.min(ch.length, start + win); i += 4) {
      sum += ch[i] * ch[i];
      n++;
    }
    const rms = n ? Math.sqrt(sum / n) : 0;
    smooth = smooth * 0.55 + Math.min(1, rms * 5) * 0.45;
    levels[f] = smooth < 0.01 ? 0 : smooth;
  }
  return levels;
}

async function encodeAudioToMuxer(buffer, muxer) {
  let encErr = null;
  const enc = new AudioEncoder({
    output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
    error: (e) => { encErr = e; },
  });
  const numberOfChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  enc.configure({ codec: 'mp4a.40.2', sampleRate, numberOfChannels, bitrate: 192_000 });
  const chans = Array.from({ length: numberOfChannels }, (_, i) => buffer.getChannelData(i));
  const BLOCK = 4800;
  for (let pos = 0; pos < buffer.length; pos += BLOCK) {
    if (encErr) break;
    const n = Math.min(BLOCK, buffer.length - pos);
    const data = new Float32Array(n * numberOfChannels);
    for (let c = 0; c < numberOfChannels; c++) data.set(chans[c].subarray(pos, pos + n), c * n);
    const ad = new AudioData({
      format: 'f32-planar',
      sampleRate,
      numberOfFrames: n,
      numberOfChannels,
      timestamp: Math.round((pos * 1e6) / sampleRate),
      data,
    });
    enc.encode(ad);
    ad.close();
    if (enc.encodeQueueSize > 24) await sleep(1);
  }
  await enc.flush();
  enc.close();
  if (encErr) throw encErr;
}

async function exportReelsVideoWebCodecs({
  canvas,
  ctx,
  state,
  audioEngine,
  onProgress,
  fps,
  videoBitsPerSecond,
  resolutionScale,
  exportSpeed = 1.0,
  audioSpeedMode = 'bgm-keep',
  autoLoudness = null,
  abortSignal,
}) {
  const baseTotalSec = getTotalDuration(state.scenes);
  if (baseTotalSec <= 0) throw new Error('내보낼 씬이 없습니다.');
  const safeSpeed = clampNum(Math.round((Number(exportSpeed) || 1.0) * 10) / 10, 0.1, 8.0);
  const totalSec = baseTotalSec / safeSpeed;
  const safeFps = fps === 60 ? 60 : 30;
  const safeScale = Math.abs(Number(resolutionScale) - 0.67) < 0.02 ? 2 / 3 : 1.0;

  let targetCanvas = canvas;
  let targetCtx = ctx;
  if (safeScale < 0.99) {
    targetCanvas = document.createElement('canvas');
    targetCanvas.width = Math.max(360, Math.round((canvas.width * safeScale) / 2) * 2);
    targetCanvas.height = Math.max(360, Math.round((canvas.height * safeScale) / 2) * 2);
    targetCtx = targetCanvas.getContext('2d');
  }
  const width = targetCanvas.width;
  const height = targetCanvas.height;

  const videoConfig = await pickVideoEncoderConfig(width, height, safeFps, videoBitsPerSecond);
  if (!videoConfig) throw new Error('H.264 VideoEncoder 미지원');
  const audioSupport = await AudioEncoder.isConfigSupported({
    codec: 'mp4a.40.2',
    sampleRate: AUDIO_SAMPLE_RATE,
    numberOfChannels: 2,
    bitrate: 192_000,
  });
  if (!audioSupport.supported) throw new Error('AAC AudioEncoder 미지원');

  const { Muxer, ArrayBufferTarget } = await import('./vendor/mp4-muxer.js');

  const totalFrames = Math.max(1, Math.round(totalSec * safeFps));
  const wallStart = performance.now();
  if (onProgress) onProgress(0, 0, totalSec, NaN);

  // 1) Offline audio mix (fast, sample-accurate, speed-aware)
  const mixBuffer = await renderOfflineAudioMix({
    state,
    audioEngine,
    baseTotalSec,
    exportSpeed: safeSpeed,
    audioSpeedMode,
    autoLoudness,
  });
  if (abortSignal?.aborted) return { aborted: true };
  const voiceLevels = buildVoiceLevelTrack(mixBuffer, safeFps, totalFrames);

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: { codec: 'avc', width, height, frameRate: safeFps },
    audio: { codec: 'aac', numberOfChannels: 2, sampleRate: AUDIO_SAMPLE_RATE },
    fastStart: 'in-memory',
    firstTimestampBehavior: 'strict',
  });
  await encodeAudioToMuxer(mixBuffer, muxer);

  // 2) Frame-exact video render + H.264 encode
  const videoAssets = state.assets.filter((a) => a.type === 'video' && a.videoEl);
  const pip = state.avatarPip;
  const chromaVid = pip?.enabled && pip.mode === 'chromakey-pip' ? pip._chromaVideoEl : null;
  for (const a of videoAssets) {
    a.videoEl.muted = true;
    a.videoEl.pause();
  }
  if (chromaVid) {
    chromaVid.muted = true;
    chromaVid.pause();
  }

  let vErr = null;
  const vEnc = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => { vErr = e; },
  });
  vEnc.configure(videoConfig);

  const frameDurUs = 1e6 / safeFps;
  let aborted = false;
  state._isExporting = true;
  setFrameExactMode(true);
  resetTransitionCache();
  try {
    for (let f = 0; f < totalFrames; f++) {
      if (abortSignal?.aborted) {
        aborted = true;
        break;
      }
      if (vErr) throw vErr;
      const outT = f / safeFps;
      const srcT = Math.min(baseTotalSec, outT * safeSpeed);
      const info = getSceneAtTime(state.scenes, srcT);
      if (info) {
        const asset = state.assets.find((a) => a.id === info.scene.assetId);
        if (asset?.type === 'video' && asset.videoEl) {
          const vt = computeClipTargetTime(info.scene, info.localTime, info.localProgress, asset.videoEl.duration);
          // +1.5ms bias: frame times that land exactly on a source-frame boundary (e.g. 24fps → 30fps every 5th
          // frame) would otherwise round to the PREVIOUS source frame and cause uneven cadence (judder).
          const vidDur = Number.isFinite(asset.videoEl.duration) ? asset.videoEl.duration : vt + 1;
          await seekExact(asset.videoEl, Math.min(vt + 0.0015, Math.max(0, vidDur - 0.005)));
        }
      }
      if (chromaVid && Number.isFinite(chromaVid.duration) && chromaVid.duration > 0.05) {
        await seekExact(chromaVid, Math.min((srcT % chromaVid.duration) + 0.0015, chromaVid.duration - 0.005));
      }

      state._liveVoiceLevel = voiceLevels[f] || 0;
      renderFrame(targetCtx, state, srcT, true);

      const frame = new VideoFrame(targetCanvas, {
        timestamp: Math.round(f * frameDurUs),
        duration: Math.round(frameDurUs),
      });
      vEnc.encode(frame, { keyFrame: f % (safeFps * 2) === 0 });
      frame.close();
      while (vEnc.encodeQueueSize > 6) await sleep(1);

      if (onProgress && (f % 6 === 0 || f === totalFrames - 1)) {
        const done = (f + 1) / totalFrames;
        const elapsedWall = (performance.now() - wallStart) / 1000;
        const eta = done > 0.02 ? Math.max(0, Math.ceil((elapsedWall / done) * (1 - done))) : NaN;
        onProgress(Math.min(99, Math.round(done * 100)), outT, totalSec, eta);
      }
    }
    if (!aborted) {
      await vEnc.flush();
      if (vErr) throw vErr;
    }
  } finally {
    setFrameExactMode(false);
    state._isExporting = false;
    state._liveVoiceLevel = 0;
    try { if (vEnc.state !== 'closed') vEnc.close(); } catch {}
    resetTransitionCache();
  }

  if (aborted) return { aborted: true };

  muxer.finalize();
  const blob = new Blob([target.buffer], { type: 'video/mp4' });
  const safeName = (state.product.name || 'CHALKIP_찰킵').replace(/[^\w가-힣-]+/g, '_');
  const resTag = safeScale < 0.99 ? '720p' : `${width}x${height}`;
  const speedTag = Math.abs(safeSpeed - 1.0) >= 0.05 ? `_${safeSpeed.toFixed(1)}x` : '';
  const filename = `${safeName}_${resTag}_${safeFps}fps${speedTag}_${new Date().toISOString().slice(0, 10)}.mp4`;
  triggerDownload(blob, filename);
  if (onProgress) onProgress(100, totalSec, totalSec, 0);
  return {
    aborted: false,
    blob,
    filename,
    ext: 'mp4',
    fps: safeFps,
    width,
    height,
    speed: safeSpeed,
    durationSec: totalSec,
    baseDurationSec: baseTotalSec,
    audioSpeedMode,
    tabWasHidden: false,
    engine: 'webcodecs',
    codec: videoConfig.codec,
    sizeMB: (blob.size / (1024 * 1024)).toFixed(2),
  };
}

export async function exportReelsVideo(opts) {
  if (canUseWebCodecs()) {
    try {
      return await exportReelsVideoWebCodecs(opts);
    } catch (err) {
      if (opts.abortSignal?.aborted) return { aborted: true };
      console.warn('[CHALKIP] WebCodecs 내보내기 실패 → 실시간 녹화 방식으로 자동 전환:', err);
    }
  }
  return exportReelsVideoRealtime(opts);
}

// Legacy realtime MediaRecorder path (fallback for browsers without WebCodecs)
async function exportReelsVideoRealtime({
  canvas,
  ctx,
  state,
  audioEngine,
  onProgress,
  fps = 30,
  videoBitsPerSecond = 10_000_000,
  resolutionScale = 1.0,
  exportSpeed = 1.0,
  audioSpeedMode = 'bgm-keep',
  abortSignal = null,
  onVisibilityWarning = null,
}) {
  const baseTotalSec = getTotalDuration(state.scenes);
  if (baseTotalSec <= 0) throw new Error('내보낼 씬이 없습니다.');
  const safeSpeed = clampNum(Math.round((Number(exportSpeed) || 1.0) * 10) / 10, 0.1, 8.0);
  const totalSec = baseTotalSec / safeSpeed;

  const safeFps = fps === 60 ? 60 : 30;
  const safeScale = Math.abs(Number(resolutionScale) - 0.67) < 0.02 ? (2 / 3) : 1.0;
  state._isExporting = true;
  state._exportPlaybackRate = safeSpeed;

  let targetCanvas = canvas;
  let targetCtx = ctx;
  if (safeScale < 0.99) {
    targetCanvas = document.createElement('canvas');
    targetCanvas.width = Math.max(360, Math.round((canvas.width * safeScale) / 2) * 2);
    targetCanvas.height = Math.max(360, Math.round((canvas.height * safeScale) / 2) * 2);
    targetCtx = targetCanvas.getContext('2d');
  }

  const { mime, ext } = pickSupportedMimeType();
  const canvasStream = targetCanvas.captureStream(safeFps);
  const audioStream = audioEngine.getAudioStream();

  const tracks = [...canvasStream.getVideoTracks()];
  if (audioStream && audioStream.getAudioTracks().length > 0) {
    tracks.push(...audioStream.getAudioTracks());
  }

  const combinedStream = new MediaStream(tracks);
  const chunks = [];

  const options = {
    videoBitsPerSecond: Math.max(3_000_000, Number(videoBitsPerSecond) || 10_000_000),
    audioBitsPerSecond: 192_000,
  };
  if (mime) options.mimeType = mime;

  const recorder = new MediaRecorder(combinedStream, options);
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  let wasAborted = false;
  let tabWasHidden = false;
  const onVisChange = () => {
    if (document.hidden) {
      tabWasHidden = true;
      if (onVisibilityWarning) onVisibilityWarning(true);
    } else if (onVisibilityWarning) {
      onVisibilityWarning(false);
    }
  };
  document.addEventListener('visibilitychange', onVisChange);

  const finishedPromise = new Promise((resolve, reject) => {
    recorder.onstop = () => {
      state._isExporting = false;
      state._exportPlaybackRate = 1.0;
      document.removeEventListener('visibilitychange', onVisChange);
      if (wasAborted || abortSignal?.aborted) {
        resolve({ aborted: true });
        return;
      }
      const blob = new Blob(chunks, { type: mime || 'video/webm' });
      const safeName = (state.product.name || 'CHALKIP_찰킵').replace(/[^\w가-힣-]+/g, '_');
      const resTag = safeScale < 0.99 ? '720p' : `${targetCanvas.width}x${targetCanvas.height}`;
      const speedTag = Math.abs(safeSpeed - 1.0) >= 0.05 ? `_${safeSpeed.toFixed(1)}x` : '';
      const filename = `${safeName}_${resTag}_${safeFps}fps${speedTag}_${new Date().toISOString().slice(0, 10)}.${ext}`;
      triggerDownload(blob, filename);
      resolve({
        aborted: false,
        blob,
        filename,
        ext,
        fps: safeFps,
        width: targetCanvas.width,
        height: targetCanvas.height,
        speed: safeSpeed,
        durationSec: totalSec,
        baseDurationSec: baseTotalSec,
        audioSpeedMode,
        tabWasHidden,
        sizeMB: (blob.size / (1024 * 1024)).toFixed(2),
      });
    };
    recorder.onerror = (e) => {
      document.removeEventListener('visibilitychange', onVisChange);
      reject(e.error || new Error('녹화 중 오류가 발생했습니다.'));
    };
  });

  for (const a of state.assets) {
    if (a.type === 'video' && a.videoEl) {
      audioEngine.attachVideoElementAudio(a.videoEl);
      a.videoEl.muted = true;
      try { a.videoEl.currentTime = 0; } catch {}
    }
  }

  // Sync Chroma-Key PIP Video during export (if enabled)
  const chromaVid =
    state.avatarPip?.enabled && state.avatarPip.mode === 'chromakey-pip' && state.avatarPip._chromaVideoEl
      ? state.avatarPip._chromaVideoEl
      : null;
  if (chromaVid) {
    audioEngine.attachVideoElementAudio(chromaVid);
    chromaVid.muted = Boolean(state.avatarPip.chromaMuted);
    try { chromaVid.currentTime = 0; } catch {}
    chromaVid.play().catch(() => {});
  }

  resetTransitionCache();
  state._liveVoiceLevel = 0;
  renderFrame(targetCtx, state, 0, true);
  recorder.start(250);
  const isMuteAudio = audioSpeedMode === 'mute';
  const keepBgmNormal = audioSpeedMode === 'bgm-keep';
  audioEngine.start({
    preset: state.audio.bgmPreset,
    volume: state.audio.bgmVolume / 100,
    offsetSec: 0,
    bgmStartOffset: Number(state.audio.bgmStartOffset) || 0,
    bgmFadeIn: Number(state.audio.bgmFadeIn) || 0,
    enableBgm: !isMuteAudio && state.audio.enableBgm !== false,
    enableTts: !isMuteAudio && state.audio.enableTtsVoice !== false,
    enableClipAudio: !isMuteAudio && state.audio.keepClipAudio !== false,
    sfxVolume: (state.audio.sfxVolume ?? 55) / 100,
    enableSfx: !isMuteAudio && state.audio.enableSfx !== false,
    ttsPlaybackRate: safeSpeed,
    bgmPlaybackRate: keepBgmNormal ? 1.0 : safeSpeed,
  });

  const startMs = performance.now();
  let lastSceneIdx = -1;
  let prewarmedIdx = -1;

  await new Promise((resolve) => {
    const step = (now) => {
      if (abortSignal?.aborted) {
        wasAborted = true;
        resolve();
        return;
      }
      const elapsedSec = (now - startMs) / 1000;
      const srcElapsedSec = Math.min(baseTotalSec, elapsedSec * safeSpeed);
      const pct = Math.min(100, Math.round((elapsedSec / totalSec) * 100));
      const etaSec = Math.max(0, Math.ceil(totalSec - elapsedSec));
      if (onProgress) onProgress(pct, elapsedSec, totalSec, etaSec);

      const info = getSceneAtTime(state.scenes, srcElapsedSec);
      if (info && info.index !== lastSceneIdx) {
        lastSceneIdx = info.index;
        const activeAssetId = info.scene.assetId;
        for (const a of state.assets) {
          if (a.type === 'video' && a.videoEl) {
            const isActive = a.id === activeAssetId;
            a.videoEl.muted = !(!isMuteAudio && isActive && state.audio.keepClipAudio !== false);
            if (isActive) {
              const cStart = Number(info.scene.clipStart) || 0;
              if (Math.abs(a.videoEl.currentTime - cStart) > 0.12) {
                try { a.videoEl.currentTime = cStart; } catch {}
              }
              a.videoEl.play().catch(() => {});
            } else {
              a.videoEl.pause();
            }
          }
        }
        if (!isMuteAudio && state.audio.enableSfx !== false && info.scene.sfx && info.scene.sfx !== 'none') {
          audioEngine.triggerSfx(info.scene.sfx);
        }
      }

      if (info && info.duration - info.localTime <= 0.45 * safeSpeed && info.index + 1 < state.scenes.length && prewarmedIdx !== info.index + 1) {
        prewarmedIdx = info.index + 1;
        const nextScene = state.scenes[prewarmedIdx];
        if (nextScene && nextScene.assetId !== info.scene.assetId) {
          const nextAsset = state.assets.find((a) => a.id === nextScene.assetId);
          if (nextAsset?.type === 'video' && nextAsset.videoEl) {
            const nextStart = Number(nextScene.clipStart) || 0;
            if (Math.abs(nextAsset.videoEl.currentTime - nextStart) > 0.08) {
              try { nextAsset.videoEl.currentTime = nextStart; } catch {}
            }
          }
        }
      }

      if (info) {
        const activeAsset = state.assets.find((a) => a.id === info.scene.assetId);
        const clipTime =
          activeAsset?.type === 'video' && activeAsset.videoEl
            ? activeAsset.videoEl.currentTime
            : (Number(info.scene.clipStart) || 0) + info.localTime;
        const clipGain = isMuteAudio
          ? 0
          : audioEngine.computeSceneClipGain(
              info.scene,
              clipTime,
              state.audio.keepClipAudio !== false,
              (state.audio.globalClipVolume ?? 100) / 100
            );
        audioEngine.setClipAudioGain(clipGain);
        audioEngine.updateAutoDucking({
          globalTimeSec: elapsedSec,
          totalDurationSec: totalSec,
          clipGain,
          baseBgmVol01: state.audio.bgmVolume / 100,
          enableBgm: !isMuteAudio && state.audio.enableBgm !== false,
          autoDuck: false,
          enableTts: !isMuteAudio && state.audio.enableTtsVoice !== false,
          bgmFadeIn: Number(state.audio.bgmFadeIn) || 0,
          bgmFadeOut: Number(state.audio.bgmFadeOut) || 0,
        });
      }

      state._liveVoiceLevel = isMuteAudio ? 0 : audioEngine.getVoiceLevel(srcElapsedSec, true);

      if (elapsedSec >= totalSec) {
        renderFrame(targetCtx, state, baseTotalSec, true);
        resolve();
        return;
      }

      renderFrame(targetCtx, state, srcElapsedSec, true);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });

  state._liveVoiceLevel = 0;
  state._exportPlaybackRate = 1.0;
  if (chromaVid) {
    chromaVid.pause();
    chromaVid.muted = true;
  }

  for (const a of state.assets) {
    if (a.type === 'video' && a.videoEl) {
      a.videoEl.pause();
      a.videoEl.muted = true;
    }
  }

  audioEngine.stop();
  try {
    if (recorder.state !== 'inactive') recorder.stop();
  } catch {}
  combinedStream.getTracks().forEach((t) => t.stop());

  return finishedPromise;
}
