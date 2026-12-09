// High-Resolution 1080x1920 9:16 Video & Thumbnail Exporter

import { getTotalDuration, getSceneAtTime, renderFrame, resetTransitionCache } from './templates.js';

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

export async function exportReelsVideo({
  canvas,
  ctx,
  state,
  audioEngine,
  onProgress,
  fps = 30,
  videoBitsPerSecond = 10_000_000,
  resolutionScale = 1.0,
  abortSignal = null,
  onVisibilityWarning = null,
}) {
  const totalSec = getTotalDuration(state.scenes);
  if (totalSec <= 0) throw new Error('내보낼 씬이 없습니다.');

  const safeFps = fps === 60 ? 60 : 30;
  const safeScale = Math.abs(Number(resolutionScale) - 0.67) < 0.02 ? (2 / 3) : 1.0;
  state._isExporting = true;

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
      document.removeEventListener('visibilitychange', onVisChange);
      if (wasAborted || abortSignal?.aborted) {
        resolve({ aborted: true });
        return;
      }
      const blob = new Blob(chunks, { type: mime || 'video/webm' });
      const safeName = (state.product.name || 'CHALKIP_찰킵').replace(/[^\w가-힣-]+/g, '_');
      const resTag = safeScale < 0.99 ? '720p' : `${targetCanvas.width}x${targetCanvas.height}`;
      const filename = `${safeName}_${resTag}_${safeFps}fps_${new Date().toISOString().slice(0, 10)}.${ext}`;
      triggerDownload(blob, filename);
      resolve({
        aborted: false,
        blob,
        filename,
        ext,
        fps: safeFps,
        width: targetCanvas.width,
        height: targetCanvas.height,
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
  audioEngine.start({
    preset: state.audio.bgmPreset,
    volume: state.audio.bgmVolume / 100,
    offsetSec: 0,
    bgmStartOffset: Number(state.audio.bgmStartOffset) || 0,
    bgmFadeIn: Number(state.audio.bgmFadeIn) || 0,
    enableBgm: state.audio.enableBgm !== false,
    enableTts: state.audio.enableTtsVoice !== false,
    enableClipAudio: state.audio.keepClipAudio !== false,
    sfxVolume: (state.audio.sfxVolume ?? 55) / 100,
    enableSfx: state.audio.enableSfx !== false,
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
      const pct = Math.min(100, Math.round((elapsedSec / totalSec) * 100));
      const etaSec = Math.max(0, Math.ceil(totalSec - elapsedSec));
      if (onProgress) onProgress(pct, elapsedSec, totalSec, etaSec);

      const info = getSceneAtTime(state.scenes, elapsedSec);
      if (info && info.index !== lastSceneIdx) {
        lastSceneIdx = info.index;
        const activeAssetId = info.scene.assetId;
        for (const a of state.assets) {
          if (a.type === 'video' && a.videoEl) {
            const isActive = a.id === activeAssetId;
            a.videoEl.muted = !(isActive && state.audio.keepClipAudio !== false);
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
        if (state.audio.enableSfx !== false && info.scene.sfx && info.scene.sfx !== 'none') {
          audioEngine.triggerSfx(info.scene.sfx);
        }
      }

      if (info && info.duration - info.localTime <= 0.45 && info.index + 1 < state.scenes.length && prewarmedIdx !== info.index + 1) {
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
        const clipGain = audioEngine.computeSceneClipGain(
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
          enableBgm: state.audio.enableBgm !== false,
          autoDuck: false,
          enableTts: state.audio.enableTtsVoice !== false,
          bgmFadeIn: Number(state.audio.bgmFadeIn) || 0,
          bgmFadeOut: Number(state.audio.bgmFadeOut) || 0,
        });
      }

      state._liveVoiceLevel = audioEngine.getVoiceLevel(elapsedSec, true);

      if (elapsedSec >= totalSec) {
        renderFrame(targetCtx, state, totalSec, true);
        resolve();
        return;
      }

      renderFrame(targetCtx, state, elapsedSec, true);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });

  state._liveVoiceLevel = 0;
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
