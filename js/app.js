// Donghwa Sports Instagram Reels Studio — Main Controller

import { renderFrame, getTotalDuration, getSceneAtTime, ASPECT_PRESETS, resetTransitionCache, computeSpeedRamp, getLastSubtitleBox, getLastTemplateBadgeBox, FONT_PRESETS, splitFeatures } from './templates.js';
import { AudioEngine } from './audio-engine.js';
import {
  loadAssetFromFile,
  loadImageFromDataUrl,
  fileToDataUrl,
  sliceLongDetailImage,
  createDemoProductAssets,
} from './slicer.js';
import {
  generateBuiltinReelsPlan,
  generateGeminiReelsPlan,
  generateGeminiTts,
  generateSingleLineTts,
  generateAutoSubtitlesFromWav,
  generateAiThumbnailCopies,
  generateNanoBananaImage,
  generateSmartAiImage,
  buildSceneImagePrompt,
  buildAvatarImagePrompt,
} from './ai-engine.js';
import { exportReelsVideo, exportThumbnail, exportCardNewsSlides } from './exporter.js';
import {
  THUMB_RATIOS,
  THUMB_THEMES,
  autoDesignThumbnailFromProject,
  renderThumbnailCanvas,
  downloadThumbnailCanvas,
} from './thumbnail-studio.js';
import {
  FREE_TEMPLATES,
  FREE_THUMB_THEMES,
  validateLicenseKey,
  loadActiveLicense,
  activateLicenseKey,
  deactivateLicenseKey,
} from './license.js';
import { generateOmniCinematicVideo } from './omni-video.js';
import {
  CAMERA_ANGLES_10,
  BRAND_CAMERA_RECIPES,
  recommendAvatarForCategory,
  buildNanoBananaAndFlowKit,
  buildMultiAiBriefs,
} from './avatar-studio.js';
import {
  MOTION_STICKERS_12,
  loadStickerMediaFile,
  ensureStickerMediaReady,
} from './stickers-engine.js';
import {
  AVATAR_PIP_PRESETS,
  createDefaultAvatarPipState,
  createChromaDemoDataUrl,
} from './avatar-pip-engine.js';
import {
  CREATOR_TOPICS,
  getTopicById,
  createTopicDemoAssets,
} from './topics.js';
import {
  analyzeCaptureImageLocal,
  buildCaptureConceptRecommendations,
  getCapturePlaceholderForTopic,
  analyzeCaptureWithGeminiVision,
} from './capture-studio.js';
import {
  dataUrlToBlob,
  putMediaBlob,
  getMediaBlobRecord,
  saveWorkspaceProjectRecord,
  getWorkspaceProjectRecord,
  listWorkspaceProjects,
  deleteWorkspaceProjectRecord,
  loadLocalAccountSync,
  loadAccountProfileFromDb,
  saveAccountProfile,
} from './workspace-db.js';

function escapeHtmlText(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeImageUrl(rawUrl) {
  const u = String(rawUrl || '').trim();
  if (!u) return '';
  const lower = u.toLowerCase();
  if (lower.startsWith('data:image/') || lower.startsWith('blob:') || lower.startsWith('https://')) {
    return u;
  }
  return '';
}

function sanitizeVideoUrl(rawUrl) {
  const u = String(rawUrl || '').trim();
  if (!u) return '';
  const lower = u.toLowerCase();
  if (lower.startsWith('blob:') || lower.startsWith('https://') || lower.startsWith('data:video/')) {
    return u;
  }
  return '';
}

function sanitizeCssColor(rawColor, fallback = '#D4AF37') {
  const c = String(rawColor || '').trim();
  if (
    /^#[0-9a-fA-F]{3,8}$/.test(c) ||
    /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/.test(c)
  ) {
    return c;
  }
  return fallback;
}

const SETTINGS_STORAGE_KEY = 'donghwa_reels_studio_settings_v1';
const THEME_V2_DEFAULT_KEY = 'donghwa_reels_theme_v2_migrated';
const BRAND_CLEAN_V2_KEY = 'ai_shortform_brand_clean_v2';
const LAST_TOPIC_STORAGE_KEY = 'ai_shortform_last_topic_v1';

const defaultSettings = {
  brandName: '',
  igHandle: '@my_channel',
  defaultCta: '평생 간직할 우리의 기록 ✨',
  geminiKey: '',
  geminiModel: 'gemini-4-hydrogen',
  studioTheme: 'atelier-daylight',
};

function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) || '{}');
    const merged = { ...defaultSettings, ...saved };
    if (!localStorage.getItem(THEME_V2_DEFAULT_KEY)) {
      merged.studioTheme = 'atelier-daylight';
      try {
        localStorage.setItem(THEME_V2_DEFAULT_KEY, '1');
      } catch {}
    } else if (merged.studioTheme === 'obsidian-gold') {
      merged.studioTheme = 'obsidian-cinema';
    } else if (merged.studioTheme === 'atelier-ivory') {
      merged.studioTheme = 'atelier-daylight';
    }
    if (!localStorage.getItem(BRAND_CLEAN_V2_KEY)) {
      if (merged.brandName === '동화스포츠') merged.brandName = '';
      if (merged.igHandle === '@donghwa_sports') merged.igHandle = '@my_channel';
      try {
        localStorage.setItem(BRAND_CLEAN_V2_KEY, '1');
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(merged));
      } catch {}
    }
    return merged;
  } catch {
    return { ...defaultSettings };
  }
}

const state = {
  settings: loadSettings(),
  product: {
    name: '',
    category: 'general',
    tone: 'energetic',
    originalPrice: '',
    salePrice: '',
    features: '',
    cta: defaultSettings.defaultCta,
  },
  design: {
    aspectRatio: '9:16',
    template: 'youtube-vlog',
    accentColor: '#f5d08a',
    subtitlePos: 'bottom',
    subtitleStyle: 'editorial',
    subtitleAnim: 'fade-up',
    subtitleOffsetY: 0,
    subtitleWeight: 0,
    subtitleBgOpacity: 72,
    subtitleBoxEnabled: false,
    subtitleBoxShape: 'rounded',
    subtitleBoxRadius: 'round',
    subtitleBoxColor: '#0b0d14',
    endingApplyMode: 'last-only',
    endingCtaPosY: 81,
    syncEndingHeadline: true,
    showEndingPill: true,
    subtitleAnimSpeed: 1.0,
    subtitleLineHeight: 1.3,
    transitionStyle: 'fade',
    transitionDuration: 0.42,
    colorGrade: 'gold-warm',
    colorGradeStrength: 65,
    fontScale: '1',
    fontPreset: 'modern-trend',
    multiAngle: true,
    multiAnglePace: '2.5',
    endBrandOnly: false,
    showSubtitles: true,
    cropWatermark: false,
    cornerCoverMode: 'none',
    customLogoDataUrl: '',
    customLogoImg: null,
    enableVisualFx: true,
    showWatermark: false,
    showProgress: false,
    showTemplateBadge: true,
    templateBadgeText: '',
    templateBadgeOffsetX: 0,
    templateBadgeOffsetY: 0,
    templateBadgeScale: 1.0,
    blurBg: true,
    preserveProduct: false,
  },
  topicId: 'travel-vlog',
  aiMissingAngles: [],
  audio: {
    bgmPreset: 'vlog-lofi',
    bgmVolume: 34,
    globalClipVolume: 100,
    bgmStartOffset: 0,
    bgmFadeIn: 0.8,
    bgmFadeOut: 1.5,
    sfxVolume: 55,
    autoMaster: true,
    enableBgm: true,
    autoDuck: false,
    enableSfx: true,
    enableTtsVoice: true,
    keepClipAudio: true,
    ttsVoice: 'Kore',
    ttsSyncMode: 'fit-speed',
  },
  assets: [],
  detailAssets: [],
  scenes: [],
  beatMarkers: [],
  selectedSceneId: null,
  isDemoMode: false,
  caption: '',
  hashtags: '',
  playback: {
    isPlaying: false,
    currentTime: 0,
    lastFrameMs: 0,
    rafId: null,
    previewRate: 1.0,
  },
  omniVideo: {
    objectUrl: null,
    blob: null,
    showingVideo: false,
  },
  avatarPip: createDefaultAvatarPipState(),
  _liveVoiceLevel: 0,
  _isPro: false,
};

let activeLicense = loadActiveLicense();
state._isPro = activeLicense.isPro;

function openLicenseModal(reasonText = '') {
  const modal = $('licenseModal');
  if (!modal) return;
  if ($('licenseFeedback')) {
    $('licenseFeedback').textContent = reasonText || '';
    $('licenseFeedback').style.color = reasonText ? '#e8c56b' : '';
  }
  modal.classList.remove('hidden');
}

function requireProFeature(featureLabel) {
  if (activeLicense.isPro) return true;
  openLicenseModal(`👑 [${featureLabel}] 기능은 PRO 라이선스 활성화 후 무제한 사용 가능합니다.`);
  showToast(`👑 [${featureLabel}]은 PRO 전용 기능입니다. 라이선스 키를 입력해 주세요!`);
  return false;
}

function refreshLicenseUi() {
  state._isPro = activeLicense.isPro;
  if ($('brandTierTag')) {
    $('brandTierTag').textContent = activeLicense.isPro ? 'PRO' : 'FREE';
    $('brandTierTag').classList.toggle('is-free', !activeLicense.isPro);
  }
  if ($('btnLicenseStatus')) {
    $('btnLicenseStatus').textContent = activeLicense.isPro ? '👑 PRO ✓' : '👑 이용권 (무료)';
    $('btnLicenseStatus').classList.toggle('btn-accent', !activeLicense.isPro);
    $('btnLicenseStatus').classList.toggle('btn-ghost', activeLicense.isPro);
  }
  if ($('licenseCurrentLabel')) {
    $('licenseCurrentLabel').textContent = activeLicense.isPro
      ? `${activeLicense.label} 활성화됨 (${activeLicense.expiresLabel})`
      : '🆓 무료판 이용 중';
  }
  if ($('licenseCurrentSub')) {
    const rawKey = String(activeLicense.key || '');
    const maskedKey = rawKey.length > 8
      ? `${rawKey.slice(0, 4)}****-****${rawKey.slice(-4)}`
      : rawKey;
    $('licenseCurrentSub').textContent = activeLicense.isPro
      ? `활성 키: ${maskedKey} · 워터마크 제거 · 1080p 60fps · AI 썸네일 8종 전체 해금`
      : '간편 화면·전체 도구 무료 · Gemini/Flow AI 연동 · 720p(미니 워터마크 포함) 이용 가능';
  }
  if ($('btnDeactivateLicense')) {
    $('btnDeactivateLicense').classList.toggle('hidden', !activeLicense.isPro);
  }
  drawCurrent();
}

const audioEngine = new AudioEngine();

// DOM references
const $ = (id) => document.getElementById(id);
const canvas = $('previewCanvas');
const ctx = canvas.getContext('2d');

let toastTimer = null;
function showToast(msg, duration = 2800, actionOpt = null) {
  const el = $('toast');
  if (!el) return;
  el.textContent = '';
  const span = document.createElement('span');
  span.textContent = msg;
  el.appendChild(span);
  if (actionOpt && typeof actionOpt.onClick === 'function') {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast-undo-btn';
    btn.textContent = actionOpt.label || '되돌리기';
    btn.addEventListener('click', () => {
      el.classList.add('hidden');
      clearTimeout(toastTimer);
      actionOpt.onClick();
    });
    el.appendChild(btn);
  }
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), actionOpt ? Math.max(duration, 5500) : duration);
}

async function copyTextSafe(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch {}
    ta.remove();
    return ok;
  }
}

// --- Undo / Redo History Engine (40 steps) ---
const undoStack = [];
const redoStack = [];
const MAX_HISTORY = 40;
let isRestoringHistory = false;

function captureSnapshot(label = '') {
  const voiceClipRefs = new Map();
  const cleanScenes = state.scenes.map((sc) => {
    if (sc._voiceClip) voiceClipRefs.set(sc.id, sc._voiceClip);
    const { _voiceClip, overlays, subCues, ...rest } = sc;
    return {
      ...rest,
      ...(Array.isArray(overlays) ? { overlays: overlays.map((ov) => ({ ...ov })) } : {}),
      ...(Array.isArray(subCues) ? { subCues: subCues.map((c) => ({ ...c })) } : {}),
    };
  });
  const { customLogoImg, ...cleanDesign } = state.design;
  const { _idleImg, _talkImg, _chromaImg, _chromaVideoEl, ...cleanAvatarPip } = state.avatarPip || createDefaultAvatarPipState();
  return {
    label,
    isDemoMode: Boolean(state.isDemoMode),
    assets: [...state.assets],
    detailAssets: [...(state.detailAssets || [])],
    selectedSceneId: state.selectedSceneId,
    product: { ...state.product },
    design: { ...cleanDesign },
    audio: { ...state.audio },
    avatarPip: { ...cleanAvatarPip },
    caption: state.caption,
    hashtags: state.hashtags,
    scenes: cleanScenes,
    beatMarkers: [...(state.beatMarkers || [])],
    voiceClipRefs,
    captureSelectedIdx: captureConceptState.selectedIdx,
    captureAppliedIdx: captureConceptState.appliedIdx,
    captureAppliedOnce: Boolean(captureConceptState.appliedOnce),
  };
}

const captureConceptState = {
  dataUrl: '',
  img: null,
  analysis: null,
  visionData: null,
  concepts: [],
  selectedIdx: 0,
  appliedIdx: -1,
  suggestedTopicId: null,
  appliedOnce: false,
};

function updateUndoRedoButtons() {
  if ($('btnUndo')) $('btnUndo').disabled = undoStack.length === 0;
  if ($('btnRedo')) $('btnRedo').disabled = redoStack.length === 0;
}

function pushHistory(label = '편집') {
  if (isRestoringHistory) return;
  state._hasUserEdits = true;
  undoStack.push(captureSnapshot(label));
  if (undoStack.length > MAX_HISTORY) undoStack.shift();
  redoStack.length = 0;
  updateUndoRedoButtons();
  scheduleAutoSave();
}

// --- Auto-Save & Crash/Reload Recovery (localStorage) ---
const AUTOSAVE_STORAGE_KEY = 'donghwa_reels_autosave_v1';
let autoSaveTimer = null;

function buildSerializableProjectPayload({ stripHeavyInlineMedia = false } = {}) {
  const { customLogoImg, ...cleanDesign } = state.design;
  const { _idleImg, _talkImg, _chromaImg, _chromaVideoEl, ...cleanAvatarPip } = state.avatarPip || createDefaultAvatarPipState();
  const cleanScenes = state.scenes.map(({ _voiceClip, overlays, ...rest }) => ({
    ...rest,
    ...(Array.isArray(overlays) && overlays.length
      ? { overlays: overlays.map(({ _img, ...ovRest }) => ovRest) }
      : {}),
  }));
  return {
    version: 4,
    savedAt: Date.now(),
    topicId: state.topicId || 'travel-vlog',
    product: state.product,
    design: cleanDesign,
    audio: state.audio,
    avatarPip: cleanAvatarPip,
    caption: $('igCaption') ? $('igCaption').value : state.caption,
    hashtags: $('igHashtags') ? $('igHashtags').value : state.hashtags,
    assets: state.assets.map((a) => {
      const rawUrl = String(a.dataUrl || '');
      const isBlobUrl = rawUrl.startsWith('blob:');
      const isHugeDataUrl = stripHeavyInlineMedia && rawUrl.startsWith('data:') && rawUrl.length > 140000;
      return {
        id: a.id,
        type: a.type || 'image',
        name: a.name,
        angle: a.angle,
        duration: a.duration || null,
        width: a.width || a.img?.naturalWidth || null,
        height: a.height || a.img?.naturalHeight || null,
        hasIdbMedia: true,
        dataUrl: isBlobUrl || isHugeDataUrl ? '' : rawUrl,
      };
    }),
    scenes: cleanScenes,
    beatMarkers: [...(state.beatMarkers || [])],
  };
}

async function ensureAllAssetsPersistedInIdb() {
  for (const a of state.assets) {
    if (!a || !a.id || a._idbSaved) continue;
    try {
      if (a._rawFile) {
        const ok = await putMediaBlob(a.id, a._rawFile, a.name, a._rawFile.type);
        if (ok) a._idbSaved = true;
      } else if (String(a.dataUrl || '').startsWith('data:')) {
        const blob = dataUrlToBlob(a.dataUrl);
        if (blob) {
          const ok = await putMediaBlob(a.id, blob, a.name, blob.type);
          if (ok) a._idbSaved = true;
        }
      } else if (String(a.dataUrl || '').startsWith('blob:')) {
        const resp = await fetch(a.dataUrl);
        if (resp.ok) {
          const blob = await resp.blob();
          const ok = await putMediaBlob(a.id, blob, a.name, blob.type || (a.type === 'video' ? 'video/mp4' : 'image/jpeg'));
          if (ok) a._idbSaved = true;
        }
      }
    } catch {
      // ignore single asset persistence warning
    }
  }
}

function captureCompactStageThumb() {
  try {
    if (!canvas || !canvas.width || !canvas.height) return '';
    const tw = canvas.width >= canvas.height ? 280 : 160;
    const th = Math.max(90, Math.round((canvas.height / canvas.width) * tw));
    const off = document.createElement('canvas');
    off.width = tw;
    off.height = th;
    off.getContext('2d').drawImage(canvas, 0, 0, tw, th);
    return off.toDataURL('image/jpeg', 0.72);
  } catch {
    return '';
  }
}

let lastRollingAutoSaveMs = 0;

async function flushWorkspaceAutoSaveNow() {
  if ((state.isDemoMode && !state._hasUserEdits) || (!state.scenes.length && !state.assets.length)) return false;
  try {
    await ensureAllAssetsPersistedInIdb();
    const idbPayload = buildSerializableProjectPayload({ stripHeavyInlineMedia: true });
    const photoCount = state.assets.filter((a) => a.type !== 'video').length;
    const videoCount = state.assets.filter((a) => a.type === 'video').length;
    const topic = getTopicById(state.topicId);
    const title = (state.product.name || topic?.shortName || '임시저장 프로젝트').trim();
    const thumbDataUrl = captureCompactStageThumb();
    const nowMs = Date.now();

    const record = {
      id: 'autosave_current',
      title,
      isAutoSave: true,
      savedAt: nowMs,
      cutCount: state.scenes.length,
      photoCount,
      videoCount,
      durationSec: Number(getTotalDuration(state.scenes).toFixed(1)),
      topicId: state.topicId,
      topicName: topic?.shortName || '프로젝트',
      thumbDataUrl,
      payload: idbPayload,
    };
    await saveWorkspaceProjectRecord(record);

    if (nowMs - lastRollingAutoSaveMs > 45000) {
      lastRollingAutoSaveMs = nowMs;
      await saveWorkspaceProjectRecord({
        ...record,
        id: 'autosave_prev',
        title: `${title} (이전 시점 자동백업)`,
      });
    }

    try {
      localStorage.setItem(
        AUTOSAVE_STORAGE_KEY,
        JSON.stringify({
          ...idbPayload,
          _meta: { title, photoCount, videoCount, cutCount: state.scenes.length, savedAt: nowMs },
        })
      );
    } catch {}

    const now = new Date(nowMs);
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    if ($('autoSaveIndicator')) {
      $('autoSaveIndicator').textContent = `자동 저장 ${hhmm}`;
    }
    return true;
  } catch {
    return false;
  }
}

function scheduleAutoSave() {
  if ((state.isDemoMode && !state._hasUserEdits) || (!state.scenes.length && !state.assets.length)) return;
  clearTimeout(autoSaveTimer);
  autoSaveTimer = setTimeout(() => {
    autoSaveTimer = null;
    flushWorkspaceAutoSaveNow();
  }, 350);
}

async function restoreProjectFromData(data) {
  if (!data) return { restoredCount: 0, sceneCount: 0, skippedVideos: 0 };
  stopPlayback();
  resetTransitionCache();
  state.isDemoMode = false;
  if (data.topicId) {
    state.topicId = data.topicId;
    try { localStorage.setItem(LAST_TOPIC_STORAGE_KEY, data.topicId); } catch {}
    applyTopicLabelsAndMode(getTopicById(data.topicId));
  }
  state.product = { ...state.product, ...(data.product || {}) };
  const { customLogoImg: _ignoredLogo, ...loadedDesign } = data.design || {};
  state.design = { ...state.design, ...loadedDesign };
  if (state.design.customLogoDataUrl) {
    const safeLogoUrl = sanitizeImageUrl(state.design.customLogoDataUrl);
    state.design.customLogoDataUrl = safeLogoUrl;
    if (safeLogoUrl) {
      try {
        state.design.customLogoImg = await loadImageFromDataUrl(safeLogoUrl);
      } catch {}
    }
  }
  state.audio = { ...state.audio, ...(data.audio || {}) };
  state.caption = data.caption || '';
  state.hashtags = data.hashtags || '';

  const restoredAssets = [];
  const missingAssets = [];
  let skippedVideos = 0;
  for (const a of data.assets || []) {
    const isVid = a.type === 'video' || /\.mp4($|\?)/i.test(String(a.dataUrl || a.name || ''));
    const idbRec = a.id ? await getMediaBlobRecord(a.id) : null;
    if (isVid) {
      try {
        if (idbRec?.blob) {
          const freshBlobUrl = URL.createObjectURL(idbRec.blob);
          const loaded = await loadVideoFromUrl(freshBlobUrl, a.name || idbRec.name || 'clip.mp4');
          restoredAssets.push({
            ...loaded,
            id: a.id || loaded.id,
            angle: a.angle,
            duration: a.duration || loaded.duration,
            _rawFile: idbRec.blob,
            _idbSaved: true,
          });
        } else if (a.dataUrl && !String(a.dataUrl).startsWith('blob:')) {
          const safeVidUrl = sanitizeVideoUrl(a.dataUrl);
          if (safeVidUrl) {
            const loaded = await loadVideoFromUrl(safeVidUrl, a.name || 'clip.mp4');
            restoredAssets.push({ ...loaded, id: a.id || loaded.id, angle: a.angle });
          } else {
            skippedVideos++;
            missingAssets.push({ id: a.id, name: a.name || 'clip.mp4', type: 'video', angle: a.angle, duration: a.duration || null });
          }
        } else {
          skippedVideos++;
          missingAssets.push({ id: a.id, name: a.name || 'clip.mp4', type: 'video', angle: a.angle, duration: a.duration || null });
        }
      } catch {
        skippedVideos++;
        missingAssets.push({ id: a.id, name: a.name || 'clip.mp4', type: 'video', angle: a.angle, duration: a.duration || null });
      }
    } else {
      try {
        let imgDataUrl = sanitizeImageUrl(a.dataUrl || '');
        if (idbRec?.blob) {
          imgDataUrl = sanitizeImageUrl(await fileToDataUrl(idbRec.blob));
        }
        if (imgDataUrl) {
          const img = await loadImageFromDataUrl(imgDataUrl);
          restoredAssets.push({
            ...a,
            type: 'image',
            dataUrl: imgDataUrl,
            img,
            width: img.naturalWidth || a.width || 1080,
            height: img.naturalHeight || a.height || 1920,
            _rawFile: idbRec?.blob || null,
            _idbSaved: Boolean(idbRec?.blob),
          });
        } else {
          missingAssets.push({ id: a.id, name: a.name || 'photo.jpg', type: 'image', angle: a.angle, duration: null });
        }
      } catch {
        missingAssets.push({ id: a.id, name: a.name || 'photo.jpg', type: 'image', angle: a.angle, duration: null });
      }
    }
  }

  state.assets = restoredAssets;
  state.scenes = data.scenes || [];
  for (const sc of state.scenes) {
    for (const ov of sc.overlays || []) {
      if (ov.dataUrl) {
        ov.dataUrl = sanitizeImageUrl(ov.dataUrl);
      }
      if (ov.type === 'gif-sticker' && ov.dataUrl) {
        ensureStickerMediaReady(ov.dataUrl, ov.mimeType);
      }
    }
  }
  if (data.avatarPip) {
    const prevRuntime = {
      _idleImg: null,
      _talkImg: null,
      _chromaImg: null,
      _chromaVideoEl: null,
    };
    state.avatarPip = { ...createDefaultAvatarPipState(), ...data.avatarPip, ...prevRuntime };
    state.avatarPip.idleImageDataUrl = sanitizeImageUrl(state.avatarPip.idleImageDataUrl);
    state.avatarPip.talkImageDataUrl = sanitizeImageUrl(state.avatarPip.talkImageDataUrl);
    if (state.avatarPip.chromaMediaType === 'image') {
      state.avatarPip.chromaDataUrl = sanitizeImageUrl(state.avatarPip.chromaDataUrl);
    } else if (state.avatarPip.chromaDataUrl) {
      state.avatarPip.chromaDataUrl = sanitizeVideoUrl(state.avatarPip.chromaDataUrl);
    }
    if (state.avatarPip.idleImageDataUrl) {
      loadImageFromDataUrl(state.avatarPip.idleImageDataUrl).then((img) => { state.avatarPip._idleImg = img; drawCurrent(); }).catch(() => {});
    }
    if (state.avatarPip.talkImageDataUrl) {
      loadImageFromDataUrl(state.avatarPip.talkImageDataUrl).then((img) => { state.avatarPip._talkImg = img; drawCurrent(); }).catch(() => {});
    }
    if (state.avatarPip.chromaMediaType === 'image' && state.avatarPip.chromaDataUrl) {
      loadImageFromDataUrl(state.avatarPip.chromaDataUrl).then((img) => { state.avatarPip._chromaImg = img; drawCurrent(); }).catch(() => {});
    }
  } else {
    state.avatarPip = createDefaultAvatarPipState();
  }
  state.beatMarkers = Array.isArray(data.beatMarkers) ? data.beatMarkers.map(Number).filter(Number.isFinite) : [];
  state.selectedSceneId = state.scenes[0]?.id || null;
  state.playback.currentTime = 0.2;
  undoStack.length = 0;
  redoStack.length = 0;
  updateUndoRedoButtons();

  for (const a of state.assets) {
    if (a.type === 'video' && a.videoEl) {
      try {
        const targetT = Math.min(Math.max(0.04, Number(state.scenes.find((s) => s.assetId === a.id)?.clipStart) || 0.04), Math.max(0.04, (a.duration || 1) - 0.05));
        a.videoEl.addEventListener('seeked', () => drawCurrent(), { once: true });
        a.videoEl.currentTime = targetT;
      } catch {}
    }
  }

  syncAllControlsFromState();
  if (typeof syncAvatarPipUiFromState === 'function') syncAvatarPipUiFromState();
  applyAudioAndFxState();
  if (typeof renderCategoryBrandPresets === 'function') renderCategoryBrandPresets();
  if (typeof flowDirectorState !== 'undefined') {
    flowDirectorState.selectedRecIdx = 0;
    flowDirectorState.userEditedPrompt = false;
  }
  renderAssetList();
  renderSceneTimeline();
  renderSceneInspector();
  drawCurrent();
  scheduleFontLoadAndRedraw(true);
  return { restoredCount: restoredAssets.length, sceneCount: state.scenes.length, skippedVideos, missingAssets };
}

async function getBestAutoSavePayload() {
  const idbAuto = await getWorkspaceProjectRecord('autosave_current');
  if (idbAuto?.payload?.scenes?.length || idbAuto?.payload?.assets?.length) {
    return { record: idbAuto, payload: idbAuto.payload };
  }
  try {
    const raw = localStorage.getItem(AUTOSAVE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.scenes?.length || parsed?.assets?.length) return { record: parsed._meta || null, payload: parsed };
    }
  } catch {}
  return null;
}

async function checkAutoSaveRecoveryBanner() {
  try {
    const found = await getBestAutoSavePayload();
    if (!found) return false;
    const { record, payload } = found;
    const banner = $('autoSaveRestoreBanner');
    const txt = $('autoSaveRestoreText');
    const savedTime = record?.savedAt || payload?.savedAt || Date.now();
    const d = new Date(savedTime);
    const hhmm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    const pName = record?.title || payload?.product?.name || '최근 프로젝트';
    const pCnt = record?.photoCount ?? (payload.assets || []).filter((a) => a.type !== 'video').length;
    const vCnt = record?.videoCount ?? (payload.assets || []).filter((a) => a.type === 'video').length;
    const mediaTag = [pCnt ? `사진 ${pCnt}장` : '', vCnt ? `영상 ${vCnt}개` : ''].filter(Boolean).join('·') || `${payload.scenes.length}컷`;
    if (txt) {
      txt.textContent = `🕒 자동 저장된 작업 발견: [${pName}] (${mediaTag} · ${payload.scenes.length}컷 · ${hhmm}) — 사진·영상 원본 그대로 이어서 편집할까요?`;
    }
    if ($('btnWizardResumeAutoSave')) {
      $('btnWizardResumeAutoSave').classList.remove('hidden');
      $('btnWizardResumeAutoSave').textContent = `♻️ 이전 작업 이어하기 (${mediaTag})`;
    }
    if (banner) banner.classList.remove('hidden');
    return true;
  } catch {
    return false;
  }
}

function applySnapshot(snap) {
  isRestoringHistory = true;
  try {
    stopPlayback();
    state.product = { ...state.product, ...snap.product };
    state.design = { ...state.design, ...snap.design, customLogoImg: state.design.customLogoImg };
    state.audio = { ...state.audio, ...snap.audio };
    if (snap.avatarPip) {
      state.avatarPip = {
        ...state.avatarPip,
        ...snap.avatarPip,
        _idleImg: state.avatarPip?._idleImg || null,
        _talkImg: state.avatarPip?._talkImg || null,
        _chromaImg: state.avatarPip?._chromaImg || null,
        _chromaVideoEl: state.avatarPip?._chromaVideoEl || null,
      };
      if (typeof syncAvatarPipUiFromState === 'function') syncAvatarPipUiFromState();
    }
    state.caption = snap.caption || '';
    state.hashtags = snap.hashtags || '';
    state.scenes = snap.scenes.map((sc) => ({
      ...sc,
      ...(Array.isArray(sc.overlays) ? { overlays: sc.overlays.map((ov) => ({ ...ov })) } : {}),
      ...(Array.isArray(sc.subCues) ? { subCues: sc.subCues.map((c) => ({ ...c })) } : {}),
      _voiceClip: snap.voiceClipRefs?.get(sc.id) || null,
    }));
    state.beatMarkers = Array.isArray(snap.beatMarkers) ? [...snap.beatMarkers] : [];
    state.selectedSceneId = snap.selectedSceneId || state.scenes[0]?.id || null;
    if (state.scenes.some((s) => s._voiceClip)) {
      audioEngine.rebuildSyncedVoiceTrack(state.scenes, state.audio.ttsSyncMode || 'fit-speed');
    }
    if (Array.isArray(snap.assets)) {
      state.assets = [...snap.assets];
    }
    if (Array.isArray(snap.detailAssets)) {
      state.detailAssets = [...snap.detailAssets];
    }
    if (typeof snap.isDemoMode === 'boolean') {
      state.isDemoMode = snap.isDemoMode;
    }
    syncAllControlsFromState();
    applyAudioAndFxState();
    if (typeof snap.captureSelectedIdx === 'number') {
      captureConceptState.selectedIdx = snap.captureSelectedIdx;
    }
    if (typeof snap.captureAppliedIdx === 'number') {
      captureConceptState.appliedIdx = snap.captureAppliedIdx;
    }
    if (typeof snap.captureAppliedOnce === 'boolean') {
      captureConceptState.appliedOnce = snap.captureAppliedOnce;
    }
    if (typeof renderCaptureRecCards === 'function') {
      renderCaptureRecCards();
    }
    renderAssetList();
    renderSceneTimeline();
    renderSceneInspector();
    drawCurrent();
    scheduleFontLoadAndRedraw(true);
  } finally {
    isRestoringHistory = false;
    updateUndoRedoButtons();
  }
}

function undoHistory() {
  if (!undoStack.length) return;
  const current = captureSnapshot('현재');
  const prev = undoStack.pop();
  redoStack.push(current);
  applySnapshot(prev);
  showToast(`↩ 실행 취소됨 (${prev.label || '이전 상태'})`);
}

function redoHistory() {
  if (!redoStack.length) return;
  const current = captureSnapshot('현재');
  const next = redoStack.pop();
  undoStack.push(current);
  applySnapshot(next);
  showToast(`↪ 다시 실행됨`);
}

function syncAllControlsFromState() {
  syncProductInputsFromState();
  document.querySelectorAll('.template-card').forEach((c) => {
    c.classList.toggle('active', c.dataset.template === state.design.template);
  });
  if ($('accentColor')) $('accentColor').value = state.design.accentColor;
  if ($('aspectRatio')) $('aspectRatio').value = state.design.aspectRatio || '9:16';
  applyAspectRatio(state.design.aspectRatio || '9:16', false);
  if ($('subtitlePos')) $('subtitlePos').value = state.design.subtitlePos || 'bottom';
  if ($('subtitleStyle')) $('subtitleStyle').value = state.design.subtitleStyle || 'auto';
  const activeScForSync = state.scenes.find((s) => s.id === state.selectedSceneId);
  if ($('subtitleAnim')) {
    $('subtitleAnim').value =
      activeScForSync?.subtitleAnim && activeScForSync.subtitleAnim !== 'inherit'
        ? activeScForSync.subtitleAnim
        : state.design.subtitleAnim || 'fade-up';
  }
  if ($('chkShowTemplateBadge')) $('chkShowTemplateBadge').checked = state.design.showTemplateBadge !== false && state.design.template !== 'none';
  if ($('templateBadgeText')) $('templateBadgeText').value = state.design.templateBadgeText || '';
  if ($('subtitleOffsetY')) $('subtitleOffsetY').value = Number(state.design.subtitleOffsetY || 0);
  if ($('subtitleOffsetYVal')) {
    const off = Number(state.design.subtitleOffsetY || 0);
    $('subtitleOffsetYVal').textContent = `${off > 0 ? '+' : ''}${off}%`;
  }
  if ($('subtitleWeight')) $('subtitleWeight').value = Number(state.design.subtitleWeight || 600);
  if ($('subtitleWeightVal')) {
    const w = Number(state.design.subtitleWeight || 0);
    $('subtitleWeightVal').textContent = w > 0 ? `${w}` : '자동';
  }
  if ($('subtitleBgOpacity')) $('subtitleBgOpacity').value = Number(state.design.subtitleBgOpacity ?? 72);
  if ($('subtitleBgOpacityVal')) $('subtitleBgOpacityVal').textContent = `${Number(state.design.subtitleBgOpacity ?? 72)}%`;
  const activeScForBox = state.scenes.find((s) => s.id === state.selectedSceneId);
  const boxOn =
    activeScForBox && typeof activeScForBox.subtitleBoxEnabled === 'boolean'
      ? activeScForBox.subtitleBoxEnabled
      : Boolean(state.design.subtitleBoxEnabled);
  if ($('chkSubtitleBoxEnabled')) $('chkSubtitleBoxEnabled').checked = boxOn;
  if ($('subtitleBgBoxControls')) $('subtitleBgBoxControls').classList.toggle('hidden', !boxOn);
  if ($('subtitleBoxStatePill')) {
    $('subtitleBoxStatePill').textContent = boxOn
      ? `이 컷: 박스 ON (${Number(state.design.subtitleBgOpacity ?? 72)}%)`
      : '이 컷: 글자만 깔끔';
  }
  if ($('subtitleBoxShape')) $('subtitleBoxShape').value = state.design.subtitleBoxShape || 'rounded';
  if ($('subtitleBoxRadius')) $('subtitleBoxRadius').value = state.design.subtitleBoxRadius || 'round';
  if ($('subtitleBoxColor')) $('subtitleBoxColor').value = state.design.subtitleBoxColor || '#0b0d14';
  if ($('subtitleBgOpacityQuick')) $('subtitleBgOpacityQuick').value = Number(state.design.subtitleBgOpacity ?? 72);
  if ($('subtitleBgOpacityQuickVal')) $('subtitleBgOpacityQuickVal').textContent = `${Number(state.design.subtitleBgOpacity ?? 72)}%`;
  if ($('subtitleBoxSwatches')) {
    const curCol = (state.design.subtitleBoxColor || '#0b0d14').toLowerCase();
    $('subtitleBoxSwatches').querySelectorAll('.sub-box-swatch').forEach((sw) => {
      const target = sw.dataset.boxColor === 'accent' ? (state.design.accentColor || '').toLowerCase() : (sw.dataset.boxColor || '').toLowerCase();
      sw.classList.toggle('active', target === curCol);
    });
  }
  const endMode = state.design.endingApplyMode || 'last-only';
  if ($('endingApplyMode')) $('endingApplyMode').value = endMode;
  if ($('chkSyncEndingHeadline')) $('chkSyncEndingHeadline').checked = state.design.syncEndingHeadline !== false;
  if ($('chkShowEndingPill')) $('chkShowEndingPill').checked = state.design.showEndingPill !== false;
  const ctaPosY = Number(state.design.endingCtaPosY ?? 81);
  if ($('endingCtaPosY')) $('endingCtaPosY').value = ctaPosY;
  if ($('endingCtaPosYVal')) $('endingCtaPosYVal').textContent = `${ctaPosY}%`;
  if ($('btnMarkCurrentAsEnding')) $('btnMarkCurrentAsEnding').classList.toggle('hidden', endMode !== 'selected-cut');
  if ($('endingTargetCutBadge')) {
    if (endMode === 'off') {
      $('endingTargetCutBadge').textContent = '사용 안 함';
    } else if (endMode === 'selected-cut') {
      const tIdx = state.scenes.findIndex((s) => s.isEndingTarget);
      $('endingTargetCutBadge').textContent = tIdx >= 0 ? `${tIdx + 1}번 컷 고정` : '지정 컷 선택';
    } else {
      $('endingTargetCutBadge').textContent = `마지막(${Math.max(1, state.scenes.length)}번) 컷 고정`;
    }
  }
  if ($('subtitleAnimSpeed')) $('subtitleAnimSpeed').value = Number(state.design.subtitleAnimSpeed || 1.0);
  if ($('subtitleAnimSpeedVal')) $('subtitleAnimSpeedVal').textContent = `${Number(state.design.subtitleAnimSpeed || 1.0).toFixed(1)}x`;
  if ($('transitionDuration')) $('transitionDuration').value = Number(state.design.transitionDuration || 0.42);
  if ($('transitionDurationVal')) $('transitionDurationVal').textContent = `${Number(state.design.transitionDuration || 0.42).toFixed(2)}초`;
  if ($('colorGradeStrength')) $('colorGradeStrength').value = Number(state.design.colorGradeStrength ?? 100);
  if ($('colorGradeStrengthVal')) $('colorGradeStrengthVal').textContent = `${Number(state.design.colorGradeStrength ?? 100)}%`;
  if ($('subtitleLineHeight')) $('subtitleLineHeight').value = Number(state.design.subtitleLineHeight || 1.3);
  if ($('subtitleLineHeightVal')) $('subtitleLineHeightVal').textContent = `${Number(state.design.subtitleLineHeight || 1.3).toFixed(2)}x`;
  if ($('transitionStyle')) $('transitionStyle').value = state.design.transitionStyle || 'fade';
  if ($('colorGrade')) $('colorGrade').value = state.design.colorGrade || 'original';
  if ($('fontScale')) $('fontScale').value = String(Number(state.design.fontScale) || 1);
  if ($('fontPreset')) $('fontPreset').value = state.design.fontPreset || 'modern-trend';
  if ($('quickFontPreset')) $('quickFontPreset').value = state.design.fontPreset || 'modern-trend';
  if ($('cornerCoverMode')) {
    $('cornerCoverMode').value = state.design.cornerCoverMode || 'none';
    if ($('customLogoUploadWrap')) {
      $('customLogoUploadWrap').style.display = state.design.cornerCoverMode === 'custom-logo' ? 'flex' : 'none';
    }
  }
  if ($('multiAnglePace')) {
    const validPaces = ['1.5', '2.5', '3.8'];
    const numVal = Number(state.design.multiAnglePace) || 2.5;
    const nearest = validPaces.reduce((best, cur) =>
      Math.abs(Number(cur) - numVal) < Math.abs(Number(best) - numVal) ? cur : best, '2.5');
    $('multiAnglePace').value = nearest;
  }
  if ($('chkMultiAngle')) $('chkMultiAngle').checked = state.design.multiAngle !== false;
  if ($('chkEndBrandOnly')) $('chkEndBrandOnly').checked = Boolean(state.design.endBrandOnly);
  if ($('chkShowSubtitles')) $('chkShowSubtitles').checked = state.design.showSubtitles !== false;
  if ($('chkCropWatermark')) $('chkCropWatermark').checked = Boolean(state.design.cropWatermark);
  if ($('chkShowWatermark')) $('chkShowWatermark').checked = Boolean(state.design.showWatermark);
  if ($('chkShowProgress')) $('chkShowProgress').checked = Boolean(state.design.showProgress);
  if ($('chkBlurBg')) $('chkBlurBg').checked = state.design.blurBg !== false;
  if ($('chkPreserveProduct')) $('chkPreserveProduct').checked = state.design.preserveProduct !== false;
  if ($('bgmPreset')) {
    $('bgmPreset').value = state.audio.bgmPreset;
    if ($('customBgmWrap')) $('customBgmWrap').style.display = state.audio.bgmPreset === 'custom' ? 'flex' : 'none';
  }
  if ($('bgmVolume')) $('bgmVolume').value = state.audio.bgmVolume;
  if ($('bgmVolumeVal')) $('bgmVolumeVal').textContent = `${state.audio.bgmVolume}%`;
  const gClipVol = state.audio.globalClipVolume != null ? Number(state.audio.globalClipVolume) : 100;
  if ($('globalClipVolume')) $('globalClipVolume').value = gClipVol;
  if ($('globalClipVolumeVal')) $('globalClipVolumeVal').textContent = `${gClipVol}%`;
  if ($('bgmStartOffset')) $('bgmStartOffset').value = Number(state.audio.bgmStartOffset) || 0;
  if ($('bgmStartOffsetVal')) $('bgmStartOffsetVal').textContent = `${(Number(state.audio.bgmStartOffset) || 0).toFixed(1)}초`;
  if ($('bgmFadeIn')) $('bgmFadeIn').value = Number(state.audio.bgmFadeIn ?? 0.8);
  if ($('bgmFadeInVal')) $('bgmFadeInVal').textContent = `${Number(state.audio.bgmFadeIn ?? 0.8).toFixed(1)}초`;
  if ($('bgmFadeOut')) $('bgmFadeOut').value = Number(state.audio.bgmFadeOut ?? 1.5);
  if ($('bgmFadeOutVal')) $('bgmFadeOutVal').textContent = `${Number(state.audio.bgmFadeOut ?? 1.5).toFixed(1)}초`;
  if ($('sfxVolume')) $('sfxVolume').value = state.audio.sfxVolume ?? 55;
  if ($('sfxVolumeVal')) $('sfxVolumeVal').textContent = `${state.audio.sfxVolume ?? 55}%`;
  if ($('autoAudioMaster')) $('autoAudioMaster').checked = state.audio.autoMaster !== false;
  if ($('chkAutoDuck')) $('chkAutoDuck').checked = state.audio.autoDuck !== false;
  if ($('ttsVoice')) $('ttsVoice').value = state.audio.ttsVoice || 'Kore';
  if ($('ttsSyncMode')) $('ttsSyncMode').value = state.audio.ttsSyncMode || 'fit-speed';
}

// --- Rendering & UI Sync ---
function applyAspectRatio(ratioKey, redraw = true) {
  const key = ASPECT_PRESETS[ratioKey] ? ratioKey : '9:16';
  const preset = ASPECT_PRESETS[key];
  state.design.aspectRatio = key;

  if (canvas.width !== preset.width || canvas.height !== preset.height) {
    canvas.width = preset.width;
    canvas.height = preset.height;
    resetTransitionCache();
  }

  const frame = document.querySelector('.phone-frame');
  if (frame) {
    frame.style.aspectRatio = preset.cssRatio;
    frame.classList.toggle('ratio-wide', key === '16:9');
    frame.classList.toggle('ratio-square', key === '1:1' || key === '4:5');
  }
  if ($('aspectBadge')) $('aspectBadge').textContent = preset.badge;
  if ($('aspectRatio')) $('aspectRatio').value = key;
  if ($('previewResolution')) $('previewResolution').textContent = `${preset.width} × ${preset.height} · 30 FPS`;
  if ($('btnExportVideo')) $('btnExportVideo').textContent = `내보내기 (${key})`;
  if (typeof resizeStageFrame === 'function') resizeStageFrame();
  if (redraw) drawCurrent();
}

let timelinePxPerSec = 52;
let timelineSegments = [];
let lastTrimEndMs = 0;

function timeToTimelineX(timeSec) {
  if (!timelineSegments.length) return 0;
  const t = Math.max(0, Number(timeSec) || 0);
  for (const seg of timelineSegments) {
    if (t <= seg.endSec || seg === timelineSegments[timelineSegments.length - 1]) {
      const ratio = seg.dur > 0 ? Math.max(0, Math.min(1, (t - seg.startSec) / seg.dur)) : 0;
      return seg.leftPx + ratio * seg.widthPx;
    }
  }
  const last = timelineSegments[timelineSegments.length - 1];
  return last.leftPx + last.widthPx;
}

function timelineXToTime(xPx) {
  if (!timelineSegments.length) return 0;
  const x = Math.max(0, Number(xPx) || 0);
  for (const seg of timelineSegments) {
    if (x <= seg.leftPx + seg.widthPx || seg === timelineSegments[timelineSegments.length - 1]) {
      const ratio = seg.widthPx > 0 ? Math.max(0, Math.min(1, (x - seg.leftPx) / seg.widthPx)) : 0;
      return seg.startSec + ratio * seg.dur;
    }
  }
  return timelineSegments[timelineSegments.length - 1].endSec;
}

function updateTimelinePlayhead(autoScroll = false) {
  const head = $('timelinePlayhead');
  if (!head) return;
  const x = timeToTimelineX(state.playback.currentTime);
  head.style.transform = `translateX(${x.toFixed(1)}px)`;
  if (autoScroll) {
    const vp = $('timelineViewport');
    if (vp) {
      const viewLeft = vp.scrollLeft;
      const viewRight = viewLeft + vp.clientWidth;
      if (x + 24 > viewRight) {
        vp.scrollLeft = Math.max(0, x - vp.clientWidth * 0.35);
      } else if (x < viewLeft + 8) {
        vp.scrollLeft = Math.max(0, x - 30);
      }
    }
  }
}

function renderTimelineRuler(totalWidthPx, totalDur) {
  const ruler = $('timelineRuler');
  if (!ruler) return;
  ruler.innerHTML = '';
  ruler.style.width = `${Math.max(200, Math.ceil(totalWidthPx))}px`;
  if (totalDur <= 0) return;

  const stepSec =
    timelinePxPerSec >= 110
      ? 0.5
      : timelinePxPerSec >= 60
      ? 1
      : timelinePxPerSec >= 32
      ? 2
      : timelinePxPerSec >= 16
      ? 5
      : timelinePxPerSec >= 8
      ? 15
      : timelinePxPerSec >= 4
      ? 30
      : 60;
  const majorEvery = stepSec < 1 ? 2 : stepSec === 1 ? 2 : 1;
  let tickIdx = 0;
  for (let t = 0; t <= totalDur + 0.001; t = Number((t + stepSec).toFixed(2))) {
    const x = timeToTimelineX(Math.min(t, totalDur));
    const tick = document.createElement('div');
    const isMajor = tickIdx % majorEvery === 0;
    tick.className = `timeline-tick${isMajor ? ' major' : ''}`;
    tick.style.left = `${x.toFixed(1)}px`;
    if (isMajor) {
      const label = document.createElement('span');
      label.className = 'timeline-tick-label';
      label.textContent = t >= 60 ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : `${t % 1 === 0 ? t : t.toFixed(1)}s`;
      tick.appendChild(label);
    }
    ruler.appendChild(tick);
    tickIdx++;
  }

  // Render Package C Beat Markers on the ruler!
  const markers = Array.isArray(state.beatMarkers) ? state.beatMarkers : [];
  markers.forEach((mSec) => {
    if (mSec < 0 || mSec > totalDur + 0.05) return;
    const pin = document.createElement('div');
    pin.className = 'beat-marker-pin';
    pin.style.left = `${timeToTimelineX(Math.min(mSec, totalDur)).toFixed(1)}px`;
    pin.title = `🥁 비트 마커 ${mSec.toFixed(2)}s (클릭: 이동 / 더블클릭: 삭제)`;
    pin.addEventListener('pointerdown', (e) => e.stopPropagation());
    pin.addEventListener('click', (e) => {
      e.stopPropagation();
      stopPlayback();
      state.playback.currentTime = Math.min(totalDur, mSec);
      const info = getSceneAtTime(state.scenes, state.playback.currentTime);
      if (info && info.scene.id !== state.selectedSceneId) {
        state.selectedSceneId = info.scene.id;
        renderSceneTimeline();
        renderSceneInspector();
      }
      drawCurrent();
    });
    pin.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      pushHistory('비트 마커 삭제');
      state.beatMarkers = state.beatMarkers.filter((v) => Math.abs(v - mSec) > 0.02);
      renderSceneTimeline();
      showToast('🗑️ 비트 마커를 삭제했습니다.');
    });
    ruler.appendChild(pin);
  });
}

let directEditEnabled = true;
let selectedOverlayId = null;
let activeCanvasDrag = null;
let canvasBadgeTimer = null;

function showCanvasDragBadge(text, autoHideMs = 0) {
  const el = $('canvasDragBadge');
  if (!el) return;
  clearTimeout(canvasBadgeTimer);
  el.textContent = text;
  el.classList.remove('hidden');
  if (autoHideMs > 0) {
    canvasBadgeTimer = setTimeout(() => el.classList.add('hidden'), autoHideMs);
  }
}

function hideCanvasDragBadge() {
  const el = $('canvasDragBadge');
  if (!el) return;
  clearTimeout(canvasBadgeTimer);
  el.classList.add('hidden');
}

function updateTransformAndColorBadges(scene) {
  if (!scene) return;
  const scale = scene.mediaScale != null ? Number(scene.mediaScale) : 1;
  const ox = Number(scene.mediaOffsetX) || 0;
  const oy = Number(scene.mediaOffsetY) || 0;
  const flipH = Boolean(scene.flipH);
  const hasSubShift =
    (scene.subtitleOffsetX != null && Number(scene.subtitleOffsetX) !== 0) ||
    (scene.subtitleOffsetY != null && scene.subtitleOffsetY !== '');
  const transformModified = Math.abs(scale - 1) > 0.01 || ox !== 0 || oy !== 0 || flipH || hasSubShift;
  if ($('sceneTransformBadge')) {
    $('sceneTransformBadge').textContent = transformModified ? '커스텀' : '기본';
    $('sceneTransformBadge').classList.toggle('modified', transformModified);
  }

  const b = scene.brightness != null ? Number(scene.brightness) : 100;
  const c = scene.contrast != null ? Number(scene.contrast) : 100;
  const s = scene.saturation != null ? Number(scene.saturation) : 100;
  const colorModified = b !== 100 || c !== 100 || s !== 100;
  if ($('sceneColorBadge')) {
    $('sceneColorBadge').textContent = colorModified ? '보정됨' : '기본';
    $('sceneColorBadge').classList.toggle('modified', colorModified);
  }

  const ovCount = Array.isArray(scene.overlays) ? scene.overlays.length : 0;
  if ($('sceneOverlayCountBadge')) {
    $('sceneOverlayCountBadge').textContent = `${ovCount}개`;
    $('sceneOverlayCountBadge').classList.toggle('modified', ovCount > 0);
  }
}

function renderSceneOverlayList(scene) {
  const list = $('sceneOverlayList');
  if (typeof renderActiveStickerList === 'function') renderActiveStickerList(scene);
  if (!list || !scene) return;
  const overlays = Array.isArray(scene.overlays) ? scene.overlays : [];
  updateTransformAndColorBadges(scene);

  if (!overlays.length) {
    list.innerHTML =
      '<div class="wave-hint">모자이크·블러, PIP 사진, 모션 스티커/움짤을 추가하면 캔버스에서 직접 드래그·크기 조절할 수 있습니다.</div>';
    return;
  }

  list.innerHTML = '';
  overlays.forEach((ov, idx) => {
    const card = document.createElement('div');
    card.className = `overlay-item-card${ov.id === selectedOverlayId ? ' active' : ''}`;
    const isMosaic = ov.type === 'mosaic';
    const isMotionSticker = ov.type === 'motion-sticker';
    const isGifSticker = ov.type === 'gif-sticker';
    const title = isMosaic
      ? ov.style === 'blur'
        ? `블러 박스 #${idx + 1}`
        : `픽셀 모자이크 #${idx + 1}`
      : isMotionSticker
      ? `모션 스티커 · ${ov.text || ov.name || `#${idx + 1}`}`
      : isGifSticker
      ? `움짤 스티커 · ${ov.name || `#${idx + 1}`}`
      : `PIP 사진 · ${ov.name || `#${idx + 1}`}`;

    card.innerHTML = `
      <div class="overlay-item-head">
        <span class="ov-item-title"></span>
        <div style="display:flex;gap:4px;">
          ${
            isMosaic
              ? `<button type="button" class="btn btn-ghost btn-xs ov-toggle-mode">${ov.style === 'blur' ? '모자이크로' : '블러로'}</button>`
              : isMotionSticker || isGifSticker
              ? `<button type="button" class="btn btn-ghost btn-xs ov-edit-sticker">스티커 탭</button>`
              : `<button type="button" class="btn btn-ghost btn-xs ov-toggle-border">${ov.border !== false ? '테두리 ON' : '테두리 OFF'}</button>`
          }
          <button type="button" class="btn btn-danger btn-xs ov-del-btn">삭제</button>
        </div>
      </div>
      <div class="overlay-item-controls">
        <span>${isMosaic ? '강도' : '불투명도'}</span>
        <input type="range" class="ov-param-slider"
          min="${isMosaic ? 4 : 20}" max="${isMosaic ? 44 : 100}" step="${isMosaic ? 2 : 5}"
          value="${isMosaic ? Number(ov.strength || 18) : Math.round((ov.opacity ?? 1) * 100)}" />
        <span class="ov-param-val">${isMosaic ? `${Number(ov.strength || 18)}px` : `${Math.round((ov.opacity ?? 1) * 100)}%`}</span>
      </div>
    `;
    const ovTitleEl = card.querySelector('.ov-item-title');
    if (ovTitleEl) ovTitleEl.textContent = title;

    card.addEventListener('click', (e) => {
      if (e.target.closest('button') || e.target.closest('input')) return;
      selectedOverlayId = ov.id;
      renderSceneOverlayList(scene);
      renderCanvasInteractLayer();
    });

    const editStickerBtn = card.querySelector('.ov-edit-sticker');
    if (editStickerBtn) {
      editStickerBtn.addEventListener('click', () => {
        selectedOverlayId = ov.id;
        const stTab = document.querySelector('.tab[data-tab="sticker"]');
        if (stTab) stTab.click();
      });
    }

    const toggleModeBtn = card.querySelector('.ov-toggle-mode');
    if (toggleModeBtn) {
      toggleModeBtn.addEventListener('click', () => {
        pushHistory('모자이크 스타일 변경');
        ov.style = ov.style === 'blur' ? 'pixel' : 'blur';
        selectedOverlayId = ov.id;
        renderSceneOverlayList(scene);
        drawCurrent();
      });
    }

    const toggleBorderBtn = card.querySelector('.ov-toggle-border');
    if (toggleBorderBtn) {
      toggleBorderBtn.addEventListener('click', () => {
        pushHistory('PIP 테두리 변경');
        ov.border = ov.border === false;
        selectedOverlayId = ov.id;
        renderSceneOverlayList(scene);
        drawCurrent();
      });
    }

    const slider = card.querySelector('.ov-param-slider');
    const valLabel = card.querySelector('.ov-param-val');
    if (slider) {
      slider.addEventListener('input', (e) => {
        pushSceneEditHistory('오버레이 조절');
        const v = Number(e.target.value);
        if (isMosaic) {
          ov.strength = v;
          if (valLabel) valLabel.textContent = `${v}px`;
        } else {
          ov.opacity = Math.max(0.2, Math.min(1, v / 100));
          if (valLabel) valLabel.textContent = `${v}%`;
        }
        drawCurrent();
      });
    }

    const delBtn = card.querySelector('.ov-del-btn');
    if (delBtn) {
      delBtn.addEventListener('click', () => {
        pushHistory('오버레이 삭제');
        scene.overlays = (scene.overlays || []).filter((item) => item.id !== ov.id);
        if (selectedOverlayId === ov.id) selectedOverlayId = null;
        renderSceneOverlayList(scene);
        drawCurrent();
        showToast('🗑️ 오버레이 레이어를 삭제했습니다.');
      });
    }

    list.appendChild(card);
  });
}

function renderCanvasInteractLayer() {
  const layer = $('canvasInteractLayer');
  if (!layer) return;
  const active = directEditEnabled && !state.playback.isPlaying && !state.omniVideo?.showingVideo && state.scenes.length > 0;
  layer.classList.toggle('disabled', !active);
  if (!active) {
    layer.innerHTML = '';
    return;
  }

  // While actively dragging, update element geometry in-place without rebuilding DOM
  if (activeCanvasDrag) return;

  const info = getSceneAtTime(state.scenes, state.playback.currentTime);
  const scene = info?.scene || state.scenes.find((s) => s.id === state.selectedSceneId);
  layer.innerHTML = '';
  if (!scene) return;

  // 1. Subtitle draggable hit-box
  const subBox = getLastSubtitleBox();
  if (subBox && state.design.showSubtitles !== false) {
    const el = document.createElement('div');
    el.className = 'canvas-sub-box';
    el.dataset.role = 'subtitle';
    el.style.left = `${(subBox.x * 100).toFixed(2)}%`;
    el.style.top = `${(subBox.y * 100).toFixed(2)}%`;
    el.style.width = `${(subBox.w * 100).toFixed(2)}%`;
    el.style.height = `${(subBox.h * 100).toFixed(2)}%`;
    el.title = '드래그: 이 컷의 자막 위치 이동 / 더블클릭: 위치 초기화';
    el.innerHTML = '<span class="canvas-sub-tag">📝 자막 드래그</span>';
    el.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      pushHistory('자막 위치 초기화');
      scene.subtitleOffsetX = 0;
      scene.subtitleOffsetY = null;
      updateTransformAndColorBadges(scene);
      drawCurrent();
      showToast('↺ 이 컷의 자막 위치를 기본값으로 되돌렸습니다.');
    });
    layer.appendChild(el);
  }

  // 2. Mosaic / Blur / PIP / Motion Sticker / GIF interactive overlay boxes
  const overlays = Array.isArray(scene.overlays) ? scene.overlays : [];
  overlays.forEach((ov) => {
    const isSticker = ov.type === 'motion-sticker' || ov.type === 'gif-sticker';
    const box = document.createElement('div');
    box.className = `canvas-ov-box${isSticker ? ' sticker-box' : ''}${ov.id === selectedOverlayId ? ' selected' : ''}`;
    box.dataset.overlayId = ov.id;
    box.style.left = `${((Number(ov.x) || 0) * 100).toFixed(2)}%`;
    box.style.top = `${((Number(ov.y) || 0) * 100).toFixed(2)}%`;
    box.style.width = `${((Number(ov.w) || 0.25) * 100).toFixed(2)}%`;
    box.style.height = `${((Number(ov.h) || 0.16) * 100).toFixed(2)}%`;
    const tagText =
      ov.type === 'mosaic'
        ? ov.style === 'blur'
          ? '블러'
          : '모자이크'
        : ov.type === 'motion-sticker'
        ? `스티커`
        : ov.type === 'gif-sticker'
        ? `움짤`
        : 'PIP';
    box.innerHTML = `
      <span class="canvas-ov-label">${tagText}</span>
      <button type="button" class="canvas-ov-del" title="삭제">✕</button>
      <div class="canvas-ov-resize" title="드래그하여 크기 조절"></div>
    `;
    const delBtn = box.querySelector('.canvas-ov-del');
    if (delBtn) {
      delBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        pushHistory('오버레이 삭제');
        scene.overlays = (scene.overlays || []).filter((item) => item.id !== ov.id);
        if (selectedOverlayId === ov.id) selectedOverlayId = null;
        renderSceneOverlayList(scene);
        renderSceneTimeline();
        drawCurrent();
      });
    }
    layer.appendChild(box);
  });

  // 3. Talking Circular Avatar / Chroma-Key PIP interactive hit-box
  const av = state.avatarPip;
  if (av && av.enabled && (av.applyToAllScenes || !av.sceneId || av.sceneId === scene.id)) {
    const cw = canvas.width || 1080;
    const ch = canvas.height || 1920;
    const boxW = Number(av.w) || 0.22;
    let boxH = boxW * (cw / ch); // square in pixels for circular talking avatar
    if (av.mode === 'chromakey-pip') {
      const srcW = av._chromaVideoEl?.videoWidth || av._chromaImg?.naturalWidth || 480;
      const srcH = av._chromaVideoEl?.videoHeight || av._chromaImg?.naturalHeight || 600;
      boxH = boxW * (srcH / Math.max(1, srcW)) * (cw / ch);
    }
    const avBox = document.createElement('div');
    avBox.className = `canvas-ov-box avatar-pip-box${av.mode === 'talking-avatar' ? ' circle-shape' : ''}`;
    avBox.dataset.role = 'avatar-pip';
    avBox.style.left = `${((Number(av.x) || 0.72) * 100).toFixed(2)}%`;
    avBox.style.top = `${((Number(av.y) || 0.64) * 100).toFixed(2)}%`;
    avBox.style.width = `${(boxW * 100).toFixed(2)}%`;
    avBox.style.height = `${(Math.min(0.9, boxH) * 100).toFixed(2)}%`;
    avBox.innerHTML = `
      <span class="canvas-ov-label">${av.mode === 'chromakey-pip' ? '크로마키 PIP' : '말하는 아바타'}</span>
      <button type="button" class="canvas-ov-del" title="아바타 끄기">✕</button>
      <div class="canvas-ov-resize" title="드래그하여 아바타 크기 조절"></div>
    `;
    const avDelBtn = avBox.querySelector('.canvas-ov-del');
    if (avDelBtn) {
      avDelBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
      avDelBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        pushHistory('아바타 PIP 끄기');
        state.avatarPip.enabled = false;
        if (typeof syncAvatarPipUiFromState === 'function') syncAvatarPipUiFromState();
        renderSceneTimeline();
        drawCurrent();
      });
    }
    layer.appendChild(avBox);
  }

  // 4. Template Top-Left/Top-Right Badge Interactive Hit-Box (drag, resize, double-click edit, X hide)
  const tplBadgeBox = getLastTemplateBadgeBox();
  if (tplBadgeBox && state.design.showTemplateBadge !== false && state.design.template !== 'none') {
    const bBox = document.createElement('div');
    bBox.className = 'canvas-ov-box template-badge-box';
    bBox.dataset.role = 'template-badge';
    bBox.style.left = `${(tplBadgeBox.x * 100).toFixed(2)}%`;
    bBox.style.top = `${(tplBadgeBox.y * 100).toFixed(2)}%`;
    bBox.style.width = `${(tplBadgeBox.w * 100).toFixed(2)}%`;
    bBox.style.height = `${(tplBadgeBox.h * 100).toFixed(2)}%`;
    bBox.title = '드래그: 배지 이동 / 우하단 핸들: 크기 조절 / 더블클릭: 문구 수정 / ✕: 숨기기';
    bBox.innerHTML = `
      <span class="canvas-ov-label">배지</span>
      <button type="button" class="canvas-ov-del" title="상단 배지 숨기기">✕</button>
      <div class="canvas-ov-resize" title="드래그하여 배지 크기 조절"></div>
    `;
    const bDelBtn = bBox.querySelector('.canvas-ov-del');
    if (bDelBtn) {
      bDelBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
      bDelBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        pushHistory('템플릿 배지 숨기기');
        state.design.showTemplateBadge = false;
        if ($('chkShowTemplateBadge')) $('chkShowTemplateBadge').checked = false;
        drawCurrent();
        showToast('상단 템플릿 배지를 숨겼습니다. [템플릿] 탭에서 언제든 다시 켤 수 있어요.');
      });
    }
    bBox.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      const cur = state.design.templateBadgeText || tplBadgeBox.defaultText || '';
      const next = window.prompt('상단 템플릿 배지 문구를 입력하세요 (비우면 기본 문구로 돌아갑니다):', cur);
      if (next === null) return;
      pushHistory('템플릿 배지 문구 수정');
      state.design.templateBadgeText = next.trim();
      if ($('templateBadgeText')) $('templateBadgeText').value = state.design.templateBadgeText;
      drawCurrent();
    });
    layer.appendChild(bBox);
  }
}

function drawCurrent() {
  renderFrame(ctx, state, state.playback.currentTime);
  const total = getTotalDuration(state.scenes);
  $('totalDurationLabel').textContent = `총 ${total.toFixed(1)}초`;
  $('currentTimeLabel').textContent = `${state.playback.currentTime.toFixed(2)}s / ${total.toFixed(1)}s`;
  const scrubber = $('timelineScrubber');
  scrubber.value = total > 0 ? Math.round((state.playback.currentTime / total) * 1000) : 0;
  updateTimelinePlayhead(state.playback.isPlaying);
  renderCanvasInteractLayer();
}

const ANGLE_DEFS = [
  { key: 'front', label: '정면 메인 컷', required: true },
  { key: 'side', label: '측면/실루엣 컷', required: true },
  { key: 'detail', label: '디테일/소재 컷', required: true },
  { key: 'wearing', label: '착용/사용 컷', required: true },
  { key: 'package', label: '구성품/옵션 컷', required: false },
];

let pendingAngleKey = null;

function renderAngleChecklist() {
  const box = $('angleChecklistBox');
  const allVideos = state.assets.length > 0 && state.assets.every((a) => a.type === 'video');
  if (box) box.classList.toggle('hidden', allVideos);
  if (allVideos) return;

  const presentKeys = new Set(state.assets.map((a) => a.angle).filter(Boolean));
  const requiredAngles = ANGLE_DEFS.filter((d) => d.required);
  const doneCount = requiredAngles.filter((d) => presentKeys.has(d.key)).length;
  const missing = requiredAngles.filter((d) => !presentKeys.has(d.key));

  $('angleProgressText').textContent = `${doneCount}/${requiredAngles.length} 필수 각도`;

  const notice = $('angleMissingNotice');
  if (missing.length > 0 || state.aiMissingAngles.length > 0) {
    notice.classList.remove('ok');
    const missingNames = missing.map((m) => `[${m.label}]`).join(', ');
    notice.textContent = '';
    notice.appendChild(document.createTextNode('⚠️ '));
    const strongRule = document.createElement('strong');
    strongRule.textContent = '제품 원형 보존 원칙';
    notice.appendChild(strongRule);
    notice.appendChild(document.createTextNode(': 없는 각도를 AI가 추측·재창조하지 않습니다.'));
    notice.appendChild(document.createElement('br'));
    notice.appendChild(document.createTextNode('더 자연스러운 멀티앵글 광고를 위해 '));
    if (missingNames) {
      const strongMiss = document.createElement('strong');
      strongMiss.textContent = missingNames;
      notice.appendChild(strongMiss);
      notice.appendChild(document.createTextNode(' 실제 사진을 추가로 올려주세요!'));
    } else {
      notice.appendChild(document.createTextNode('아래 추천 각도 사진을 추가해 보세요.'));
    }
    if (state.aiMissingAngles.length) {
      notice.appendChild(document.createElement('br'));
      notice.appendChild(document.createTextNode('🤖 AI 추천 추가 각도: '));
      const strongAi = document.createElement('strong');
      strongAi.textContent = state.aiMissingAngles.join(', ');
      notice.appendChild(strongAi);
    }
  } else {
    notice.classList.add('ok');
    notice.innerHTML = '✅ <strong>필수 4개 제품 각도 확보 완료!</strong> 실제 각도 사진들 간에 왜곡 없는 멀티앵글 전환이 적용됩니다.';
  }

  const chipsWrap = $('angleQuickUpload');
  chipsWrap.innerHTML = '';
  ANGLE_DEFS.forEach((def) => {
    const has = presentKeys.has(def.key);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `angle-chip-btn ${has ? 'done' : ''}`;
    btn.textContent = has ? `✓ ${def.label}` : `+ ${def.label} 올리기`;
    btn.title = `${def.label} 실제 사진 업로드`;
    btn.addEventListener('click', () => {
      pendingAngleKey = def.key;
      $('inputAngleFile').click();
    });
    chipsWrap.appendChild(btn);
  });
}

let draggedAssetId = null;

function createSceneFromAsset(a, idx = 0, totalCount = 1) {
  const isVid = a.type === 'video';
  const fullDur = isVid
    ? Math.min(3600, Math.max(0.5, Math.round((Number(a.duration) || 5) * 10) / 10))
    : Number(state.design.multiAnglePace) || 2.5;
  return {
    id: `sc_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
    role: idx === 0 && !state.scenes.length ? 'hook' : idx === totalCount - 1 ? 'cta' : 'feature',
    duration: fullDur,
    clipStart: isVid ? 0 : undefined,
    clipEnd: isVid ? fullDur : undefined,
    speedMode: 'normal',
    clipVolume: 100,
    badge: '',
    headline: '',
    subtext: '',
    narration: '',
    motion: isVid ? 'static' : 'slow-dolly-in',
    sfx: 'none',
    transition: 'inherit',
    impactEffect: 'none',
    assetId: a.id,
  };
}

function clearAllAssetDragVisuals() {
  document.body.classList.remove('is-dragging-asset');
  $('timelineViewport')?.classList.remove('asset-drop-active');
  $('sceneTimeline')?.querySelectorAll('.scene-chip').forEach((el) => {
    el.classList.remove('dragging', 'drag-over-left', 'drag-over-right', 'drag-over-replace');
  });
  $('assetList')?.querySelectorAll('.asset-item').forEach((el) => {
    el.classList.remove('dragging', 'drag-over-asset');
  });
}

function getSceneStartTimeSec(sceneId) {
  let acc = 0;
  for (const sc of state.scenes) {
    if (sc.id === sceneId) return acc;
    acc += Math.max(0.3, Number(sc.duration) || 2.5);
  }
  return 0;
}

function syncAssetPlacedBadges() {
  const list = $('assetList');
  if (!list) return;
  list.querySelectorAll('.asset-item').forEach((item) => {
    const aid = item.dataset.assetId;
    if (!aid) return;
    const placedIdx = state.scenes.findIndex((s) => s.assetId === aid);
    const isPlaced = placedIdx >= 0;
    item.classList.toggle('is-in-timeline', isPlaced);
    item.title = isPlaced
      ? `타임라인 ${placedIdx + 1}번 컷에 배치됨 · 드래그하면 복사가 아니라 원하는 위치로 이동합니다`
      : '하단 타임라인(편집 클립 쪽)으로 드래그해 이동 배치하세요 (더블클릭으로도 이동)';
    const badge = item.querySelector('.asset-status-badge');
    if (badge) {
      badge.className = `asset-status-badge ${isPlaced ? 'is-placed' : 'is-waiting'}`;
      badge.textContent = isPlaced ? `✓ ${placedIdx + 1}번 컷` : '↘ 드래그 이동';
    }
  });
}

function moveAssetToTimeline(assetId, { mode = 'append', targetSceneId = null } = {}) {
  const asset = state.assets.find((a) => a.id === assetId);
  if (!asset) return;
  stopPlayback();
  resetTransitionCache();

  const existingIdx = state.scenes.findIndex((s) => s.assetId === assetId);
  let activeScene = null;
  let toastMsg = '';

  if (mode === 'replace' && targetSceneId) {
    const targetIdx = state.scenes.findIndex((s) => s.id === targetSceneId);
    if (targetIdx < 0) return;
    if (existingIdx === targetIdx) {
      state.selectedSceneId = state.scenes[targetIdx].id;
      state.playback.currentTime = getSceneStartTimeSec(state.scenes[targetIdx].id) + 0.05;
      renderSceneTimeline();
      renderSceneInspector();
      drawCurrent();
      showToast(`이미 ${targetIdx + 1}번 클립에 배치된 영상입니다.`, 2200);
      return;
    }

    pushHistory('클립 영상 이동');
    if (existingIdx >= 0) {
      // Zero-copy rule: already in timeline -> MOVE the existing clip to targetIdx instead of copying!
      const [moved] = state.scenes.splice(existingIdx, 1);
      const insertAt = Math.min(targetIdx, state.scenes.length);
      state.scenes.splice(insertAt, 0, moved);
      activeScene = moved;
      toastMsg = `🔀 복사 없이 #${existingIdx + 1} → #${insertAt + 1}번 클립 위치로 이동했습니다!`;
    } else {
      // Unplaced media-bin asset dropped onto center of editing clip -> replace clip media (preserve subtitles!)
      const target = state.scenes[targetIdx];
      const isVid = asset.type === 'video';
      const fullDur = isVid
        ? Math.min(3600, Math.max(0.5, Math.round((Number(asset.duration) || 5) * 10) / 10))
        : Number(target.duration) || Number(state.design.multiAnglePace) || 2.5;
      target.assetId = asset.id;
      if (isVid) {
        target.duration = fullDur;
        target.clipStart = 0;
        target.clipEnd = fullDur;
        target.motion = 'static';
      } else {
        target.clipStart = undefined;
        target.clipEnd = undefined;
        if (target.motion === 'static') target.motion = 'slow-dolly-in';
      }
      activeScene = target;
      toastMsg = `🎬 ${targetIdx + 1}번 클립에 영상을 이동 적용했습니다! (기존 자막 유지)`;
    }
  } else if ((mode === 'before' || mode === 'after') && targetSceneId) {
    const targetIdx = state.scenes.findIndex((s) => s.id === targetSceneId);
    if (targetIdx < 0) return;
    pushHistory('소재 타임라인 이동');
    if (existingIdx >= 0) {
      const [moved] = state.scenes.splice(existingIdx, 1);
      let insertAt = state.scenes.findIndex((s) => s.id === targetSceneId);
      if (insertAt < 0) insertAt = state.scenes.length;
      else if (mode === 'after') insertAt += 1;
      state.scenes.splice(insertAt, 0, moved);
      activeScene = moved;
      toastMsg = `🔀 복사 없이 #${existingIdx + 1} → #${insertAt + 1}번 위치로 이동했습니다!`;
    } else {
      const insertAt = mode === 'after' ? targetIdx + 1 : targetIdx;
      const newSc = createSceneFromAsset(asset, insertAt, state.scenes.length + 1);
      state.scenes.splice(insertAt, 0, newSc);
      activeScene = newSc;
      toastMsg = `🎬 소재를 타임라인 ${insertAt + 1}번 클립으로 이동 배치했습니다!`;
    }
  } else {
    // append to end (or first cut on empty timeline)
    if (existingIdx >= 0 && existingIdx === state.scenes.length - 1) {
      const existingSc = state.scenes[existingIdx];
      state.selectedSceneId = existingSc.id;
      state.playback.currentTime = getSceneStartTimeSec(existingSc.id) + 0.05;
      renderSceneTimeline();
      renderSceneInspector();
      drawCurrent();
      showToast(`이미 타임라인 마지막(${existingIdx + 1}번) 클립에 배치되어 있습니다.`, 2400);
      return;
    }
    pushHistory('소재 타임라인 이동');
    if (existingIdx >= 0) {
      const [moved] = state.scenes.splice(existingIdx, 1);
      state.scenes.push(moved);
      activeScene = moved;
      toastMsg = `🔀 복사 없이 #${existingIdx + 1} → 마지막(#${state.scenes.length}) 위치로 이동했습니다!`;
    } else {
      const newSc = createSceneFromAsset(asset, state.scenes.length, state.scenes.length + 1);
      state.scenes.push(newSc);
      activeScene = newSc;
      toastMsg = `🎬 소재를 타임라인 ${state.scenes.length}번 클립으로 이동 배치했습니다!`;
    }
  }

  if (activeScene) {
    state.selectedSceneId = activeScene.id;
    state.playback.currentTime = getSceneStartTimeSec(activeScene.id) + 0.05;
  }
  const totalSec = getTotalDuration(state.scenes);
  const vp = $('timelineViewport');
  if (vp && totalSec > 30) {
    const avail = Math.max(240, vp.clientWidth - 24);
    timelinePxPerSec = Math.max(2, Math.min(52, Math.floor(avail / totalSec)));
  }
  if (state.scenes.some((s) => s._voiceClip)) {
    audioEngine.rebuildSyncedVoiceTrack(state.scenes, state.audio.ttsSyncMode || 'fit-speed');
  }
  renderSceneTimeline();
  renderSceneInspector();
  drawCurrent();
  flushWorkspaceAutoSaveNow();
  if (toastMsg) showToast(toastMsg, 2800);
}

function renderAssetList() {
  const list = $('assetList');
  const hasVideos = state.assets.some((a) => a.type === 'video');
  const hasImages = state.assets.some((a) => a.type !== 'video');
  $('assetCountBadge').textContent = hasVideos && !hasImages ? `🎬 ${state.assets.length}개` : `${state.assets.length}${hasVideos ? '개' : '장'}`;
  list.innerHTML = '';

  state.assets.forEach((asset, idx) => {
    if (!asset.angle) {
      asset.angle = ANGLE_DEFS[idx % ANGLE_DEFS.length].key;
    }
    const placedIdx = state.scenes.findIndex((s) => s.assetId === asset.id);
    const isPlaced = placedIdx >= 0;
    const item = document.createElement('div');
    item.className = `asset-item ${isPlaced ? 'is-in-timeline' : ''}`;
    item.draggable = true;
    item.dataset.assetId = asset.id;
    item.title = isPlaced
      ? `타임라인 ${placedIdx + 1}번 컷에 배치됨 · 드래그하면 복사가 아니라 원하는 위치로 이동합니다`
      : '하단 타임라인(편집 클립 쪽)으로 드래그해 이동 배치하세요 (더블클릭으로도 이동)';
    const optionsHtml = ANGLE_DEFS.map(
      (d) => `<option value="${d.key}" ${asset.angle === d.key ? 'selected' : ''}>${d.label}</option>`
    ).join('');
    const flowBtnHtml =
      asset.type !== 'video'
        ? `<button type="button" class="asset-flow-btn" title="이 사진으로 Google Flow AI 영상 프롬프트 추천받기">🎬 Flow</button>`
        : '';
    item.innerHTML = `
      <span class="asset-idx">${asset.type === 'video' ? `🎬 ${idx + 1}` : idx + 1}</span>
      <span class="asset-status-badge ${isPlaced ? 'is-placed' : 'is-waiting'}">${isPlaced ? `✓ ${placedIdx + 1}번 컷` : '↘ 드래그 이동'}</span>
      <button class="asset-del" title="미디어 삭제">✕</button>
      ${flowBtnHtml}
      <select class="asset-angle-select" title="이 미디어의 실제 촬영 각도">${optionsHtml}</select>
    `;
    if (asset.type === 'video') {
      const safeVidUrl = sanitizeVideoUrl(asset.dataUrl);
      if (safeVidUrl) {
        const vidEl = document.createElement('video');
        vidEl.src = `${safeVidUrl}#t=0.2`;
        vidEl.muted = true;
        vidEl.playsInline = true;
        vidEl.draggable = false;
        vidEl.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;pointer-events:none;';
        item.prepend(vidEl);
      }
    } else {
      const safeImgUrl = sanitizeImageUrl(asset.dataUrl);
      if (safeImgUrl) {
        const imgEl = document.createElement('img');
        imgEl.src = safeImgUrl;
        imgEl.alt = String(asset.name || '');
        imgEl.draggable = false;
        imgEl.style.pointerEvents = 'none';
        item.prepend(imgEl);
      }
    }

    // Drag from Media Bin -> Timeline (Move / Insert / Replace) or reorder inside Media Bin
    item.addEventListener('dragstart', (e) => {
      if (e.target.closest('button, select, option')) {
        e.preventDefault();
        return;
      }
      draggedAssetId = asset.id;
      draggedSceneId = null;
      item.classList.add('dragging');
      document.body.classList.add('is-dragging-asset');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('application/x-chalkip-asset', asset.id);
        e.dataTransfer.setData('text/plain', '');
      }
    });
    item.addEventListener('dragover', (e) => {
      if (!draggedAssetId || draggedAssetId === asset.id) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      item.classList.add('drag-over-asset');
    });
    item.addEventListener('dragleave', () => {
      item.classList.remove('drag-over-asset');
    });
    item.addEventListener('drop', (e) => {
      item.classList.remove('drag-over-asset');
      if (!draggedAssetId || draggedAssetId === asset.id) return;
      e.preventDefault();
      e.stopPropagation();
      const fromIdx = state.assets.findIndex((a) => a.id === draggedAssetId);
      const toIdx = state.assets.findIndex((a) => a.id === asset.id);
      if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return;
      pushHistory('소재함 순서 변경');
      const [movedAsset] = state.assets.splice(fromIdx, 1);
      state.assets.splice(toIdx, 0, movedAsset);
      clearAllAssetDragVisuals();
      draggedAssetId = null;
      renderAssetList();
      showToast(`🔀 소재함 순서 이동: #${fromIdx + 1} → #${toIdx + 1} (3단계 자동 완성 시 이 순서대로 배치)`, 2600);
    });
    item.addEventListener('dragend', () => {
      draggedAssetId = null;
      clearAllAssetDragVisuals();
    });

    // Double-click convenience: move to timeline (never duplicate if already placed!)
    item.addEventListener('dblclick', (e) => {
      if (e.target.closest('button, select, option')) return;
      const curIdx = state.scenes.findIndex((s) => s.assetId === asset.id);
      if (curIdx >= 0) {
        const sc = state.scenes[curIdx];
        state.selectedSceneId = sc.id;
        state.playback.currentTime = getSceneStartTimeSec(sc.id) + 0.05;
        renderSceneTimeline();
        renderSceneInspector();
        drawCurrent();
        showToast(`이미 ${curIdx + 1}번 클립에 배치되어 있습니다. 드래그해서 원하는 위치로 옮겨보세요!`, 2600);
      } else {
        moveAssetToTimeline(asset.id, { mode: 'append' });
      }
    });

    item.querySelector('.asset-flow-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      openFlowDirectorForAsset(asset.id);
    });
    item.querySelector('.asset-angle-select').addEventListener('change', (e) => {
      asset.angle = e.target.value;
      renderAngleChecklist();
    });
    item.querySelector('.asset-del').addEventListener('click', () => {
      state.assets = state.assets.filter((a) => a.id !== asset.id);
      const fallbackId = state.assets[0]?.id || null;
      state.scenes.forEach((s) => {
        if (s.assetId === asset.id) s.assetId = fallbackId;
      });
      renderAssetList();
      renderSceneTimeline();
      renderSceneInspector();
      drawCurrent();
    });
    list.appendChild(item);
  });

  renderAngleChecklist();
  if (typeof renderFlowDirector === 'function') renderFlowDirector();
}

let draggedSceneId = null;

const TRANSITION_SHORT_LABELS = {
  none: '✂️컷',
  fade: '✨페이드',
  'whip-blur': '💨휩',
  'dip-black': '🖤블랙',
  flash: '⚡플래시',
  zoom: '🔍줌',
  slide: '➡️슬라이드',
};

function startSceneTrimDrag(e, scene, side, chip, sceneStartSec) {
  e.stopPropagation();
  e.preventDefault();
  stopPlayback();
  resetTransitionCache();

  const startX = e.clientX;
  const origDur = Math.max(0.2, Number(scene.duration) || 2.5);
  const origClipStart = Number(scene.clipStart) || 0;
  const clipAsset = state.assets.find((a) => a.id === scene.assetId);
  const isVideo = clipAsset?.type === 'video';
  const vidDur = isVideo ? Math.max(0.5, Number(clipAsset.duration || clipAsset.videoEl?.duration || 10)) : 600;
  const origClipEnd = scene.clipEnd != null ? Number(scene.clipEnd) : (isVideo ? vidDur : origDur);
  const isNormalSpeed = !scene.speedMode || scene.speedMode === 'normal';

  let historyPushed = false;
  let didMove = false;
  chip.classList.add('trimming');
  state.selectedSceneId = scene.id;

  const badge = document.createElement('div');
  badge.className = 'trim-live-badge';
  document.body.appendChild(badge);

  const updateBadge = (clientX, clientY, text) => {
    badge.textContent = text;
    badge.style.left = `${clientX}px`;
    badge.style.top = `${clientY}px`;
  };
  updateBadge(e.clientX, e.clientY, `길이 ${origDur.toFixed(2)}s`);

  const onMove = (ev) => {
    const dx = ev.clientX - startX;
    if (!didMove && Math.abs(dx) < 2) return;
    didMove = true;
    if (!historyPushed) {
      pushHistory(side === 'left' ? '타임라인 시작 트림' : '타임라인 끝 트림');
      historyPushed = true;
    }

    const deltaSec = dx / Math.max(18, timelinePxPerSec);
    if (side === 'right') {
      let nextDur = Math.max(0.2, Math.min(600, origDur + deltaSec));
      if (isVideo && isNormalSpeed) {
        const nextEnd = Math.min(vidDur, origClipStart + nextDur);
        nextDur = Math.max(0.2, nextEnd - origClipStart);
        scene.clipEnd = Number(nextEnd.toFixed(2));
      }
      scene.duration = Number(nextDur.toFixed(2));
      chip.style.width = `${Math.max(58, Math.round(scene.duration * timelinePxPerSec))}px`;
      const metaEl = chip.querySelector('.scene-chip-meta');
      if (metaEl) metaEl.textContent = `트림 중 · ${scene.duration.toFixed(2)}s`;
      if ($('sceneDuration')) $('sceneDuration').value = scene.duration;
      if (isVideo && isNormalSpeed && $('sceneClipEnd')) $('sceneClipEnd').value = scene.clipEnd;
      state.playback.currentTime = Math.max(sceneStartSec, sceneStartSec + scene.duration - 0.04);
      updateBadge(ev.clientX, ev.clientY, isVideo && isNormalSpeed ? `Out ${scene.clipEnd.toFixed(2)}s · 길이 ${scene.duration.toFixed(2)}s` : `길이 ${scene.duration.toFixed(2)}s`);
    } else {
      if (isVideo) {
        const maxShift = Math.max(0, origClipEnd - origClipStart - 0.2);
        const clampedStart = Math.max(0, Math.min(origClipStart + maxShift, origClipStart + deltaSec));
        const shift = clampedStart - origClipStart;
        const nextDur = Math.max(0.2, origDur - shift);
        scene.clipStart = Number(clampedStart.toFixed(2));
        scene.duration = Number(nextDur.toFixed(2));
        if ($('sceneClipStart')) $('sceneClipStart').value = scene.clipStart;
      } else {
        const nextDur = Math.max(0.2, Math.min(600, origDur - deltaSec));
        scene.duration = Number(nextDur.toFixed(2));
      }
      chip.style.width = `${Math.max(58, Math.round(scene.duration * timelinePxPerSec))}px`;
      const metaEl = chip.querySelector('.scene-chip-meta');
      if (metaEl) metaEl.textContent = `트림 중 · ${scene.duration.toFixed(2)}s`;
      if ($('sceneDuration')) $('sceneDuration').value = scene.duration;
      state.playback.currentTime = sceneStartSec + 0.03;
      updateBadge(ev.clientX, ev.clientY, isVideo ? `In ${scene.clipStart.toFixed(2)}s · 길이 ${scene.duration.toFixed(2)}s` : `길이 ${scene.duration.toFixed(2)}s`);
    }
    drawCurrent();
  };

  const onUp = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    chip.classList.remove('trimming');
    badge.remove();
    if (didMove) {
      lastTrimEndMs = Date.now();
      if (state.scenes.some((s) => s._voiceClip)) {
        audioEngine.rebuildSyncedVoiceTrack(state.scenes, state.audio.ttsSyncMode || 'fit-speed');
      }
      renderSceneTimeline();
      renderSceneInspector();
      drawCurrent();
      showToast(`✂️ 컷 길이 조정 완료 (${scene.duration.toFixed(2)}s)`);
    }
  };

  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
}

function enforceFinalCutEndingRule() {
  if (!state.scenes.length) return;
  const mode = state.design.endingApplyMode || 'last-only';
  const ctaText = String(state.product.cta || '').trim();
  const syncHead = state.design.syncEndingHeadline !== false;

  if (mode === 'last-only') {
    const lastIdx = state.scenes.length - 1;
    let movedEndingFromMiddle = false;
    state.scenes.forEach((sc, idx) => {
      sc.isEndingTarget = idx === lastIdx;
      if (idx < lastIdx) {
        if (sc.role === 'cta') {
          sc.role = idx === 0 ? 'hook' : 'detail';
        }
        if (sc._isAutoEndingHeadline || (ctaText && sc.headline === ctaText && state.scenes.length > 1)) {
          sc.headline = sc._beforeEndingHeadline || '';
          sc._isAutoEndingHeadline = false;
          movedEndingFromMiddle = true;
        }
      }
    });
    const lastSc = state.scenes[lastIdx];
    if (lastSc && !lastSc.isEndcard) {
      if (state.scenes.length > 1 || lastSc.role !== 'hook') {
        lastSc.role = 'cta';
      }
      if (syncHead && ctaText && (movedEndingFromMiddle || !String(lastSc.headline || '').trim() || lastSc._isAutoEndingHeadline)) {
        if (!lastSc._isAutoEndingHeadline && lastSc.headline && lastSc.headline !== ctaText) {
          lastSc._beforeEndingHeadline = lastSc.headline;
        }
        lastSc.headline = ctaText;
        lastSc._isAutoEndingHeadline = true;
      }
    }
  }
  if ($('endingTargetCutBadge')) {
    if (mode === 'off') {
      $('endingTargetCutBadge').textContent = '사용 안 함';
    } else if (mode === 'selected-cut') {
      const tIdx = state.scenes.findIndex((s) => s.isEndingTarget);
      $('endingTargetCutBadge').textContent = tIdx >= 0 ? `${tIdx + 1}번 컷 고정` : '지정 컷 선택';
    } else {
      $('endingTargetCutBadge').textContent = `마지막(${state.scenes.length}번) 컷 고정`;
    }
  }
}

function renderSceneTimeline() {
  enforceFinalCutEndingRule();
  const wrap = $('sceneTimeline');
  wrap.innerHTML = '';
  timelineSegments = [];

  const curTopic = getTopicById(state.topicId);
  const roleLabels = curTopic?.isCommerce
    ? {
        hook: '🔥 훅',
        feature: '✨ 특징',
        detail: '🔍 디테일',
        offer: '🏷️ 특가',
        cta: '👉 CTA',
      }
    : {
        hook: '✨ 도입',
        feature: '🎬 핵심',
        detail: '🔍 포인트',
        offer: '💡 정보',
        cta: '🏁 마무리',
      };

  const hasVideoScene = state.scenes.some((sc) => {
    const a = state.assets.find((x) => x.id === sc.assetId);
    return a?.type === 'video';
  });
  if ($('btnAutoJumpCut')) $('btnAutoJumpCut').classList.toggle('hidden', !hasVideoScene);
  if ($('btnSeamInspector')) $('btnSeamInspector').classList.toggle('hidden', !hasVideoScene);

  let acc = 0;
  let leftPx = 0;
  state.scenes.forEach((scene, idx) => {
    const startSec = acc;
    const dur = Math.max(0.2, Number(scene.duration) || 2.5);
    acc += dur;

    const widthPx = Math.max(58, Math.round(dur * timelinePxPerSec));
    timelineSegments.push({
      id: scene.id,
      startSec,
      endSec: acc,
      dur,
      leftPx,
      widthPx,
    });
    leftPx += widthPx;

    const asset = state.assets.find((a) => a.id === scene.assetId) || state.assets[0];
    const chip = document.createElement('div');
    const isSubLinked = idx > 0 && Boolean(scene.linkSubtitlePrev);
    chip.className = `scene-chip ${scene.id === state.selectedSceneId ? 'active' : ''}${isSubLinked ? ' is-sub-linked' : ''}`;
    chip.style.width = `${widthPx}px`;
    chip.draggable = true;
    chip.dataset.sceneId = scene.id;
    const showThumb = widthPx >= 86;
    const speedTag = scene.speedMode && scene.speedMode !== 'normal' ? ` · ⚡` : '';
    const hasMuteRange =
      scene.audioMuteStart != null &&
      scene.audioMuteEnd != null &&
      Number(scene.audioMuteEnd) > Number(scene.audioMuteStart) + 0.02;
    const muteTag = (scene.clipVolume != null && Number(scene.clipVolume) === 0) || hasMuteRange ? ' · 🔇' : '';
    const micTag = scene._voiceClip ? ' · 🎤' : '';
    const cleanTitle =
      (scene.headline || '').replace(/[\[\]]/g, '').replace(/\n/g, ' ').trim() ||
      (scene.isEndcard ? `🖤 ${scene.endcardBrand || '엔드카드'}` : (asset?.type === 'video' && asset?.name ? asset.name : ''));
    const hasTransOverride = idx > 0 && scene.transition && scene.transition !== 'inherit';
    const linkBadge = isSubLinked ? '<span class="scene-link-pill" title="앞 컷 자막 유지 중">🔗 자막연결</span>' : '';

    chip.innerHTML = `
      ${linkBadge}
      <div class="trim-handle trim-handle-left" title="왼쪽 끝 드래그: 컷 시작점(In) 트림"></div>
      <div class="scene-chip-info">
        <span class="scene-chip-title"></span>
        <span class="scene-chip-meta"></span>
      </div>
      <div class="trim-handle trim-handle-right" title="오른쪽 끝 드래그: 컷 길이(Out) 트림"></div>
    `;
    if (hasTransOverride) {
      const transPill = document.createElement('span');
      transPill.className = 'scene-trans-pill';
      transPill.title = '개별 전환 효과';
      transPill.textContent = TRANSITION_SHORT_LABELS[scene.transition] || String(scene.transition);
      chip.prepend(transPill);
    }
    const chipInfoEl = chip.querySelector('.scene-chip-info');
    if (showThumb && asset && chipInfoEl) {
      if (asset.type === 'video') {
        const safeVidUrl = sanitizeVideoUrl(asset.dataUrl);
        if (safeVidUrl) {
          const vidEl = document.createElement('video');
          vidEl.src = `${safeVidUrl}#t=0.2`;
          vidEl.muted = true;
          vidEl.playsInline = true;
          chip.insertBefore(vidEl, chipInfoEl);
        }
      } else {
        const safeImgUrl = sanitizeImageUrl(asset.dataUrl);
        if (safeImgUrl) {
          const imgEl = document.createElement('img');
          imgEl.src = safeImgUrl;
          imgEl.alt = '';
          chip.insertBefore(imgEl, chipInfoEl);
        }
      }
    }
    const chipTitleEl = chip.querySelector('.scene-chip-title');
    if (chipTitleEl) {
      chipTitleEl.textContent = `${idx + 1}. ${cleanTitle || (asset?.type === 'video' ? '영상 클립' : '자막 없음')}`;
    }
    const chipMetaEl = chip.querySelector('.scene-chip-meta');
    if (chipMetaEl) {
      chipMetaEl.textContent = `${roleLabels[scene.role] || scene.role || ''} · ${dur.toFixed(1)}s${speedTag}${muteTag}${micTag}`;
    }

    const leftHandle = chip.querySelector('.trim-handle-left');
    const rightHandle = chip.querySelector('.trim-handle-right');
    if (leftHandle) {
      leftHandle.addEventListener('pointerdown', (e) => startSceneTrimDrag(e, scene, 'left', chip, startSec));
    }
    if (rightHandle) {
      rightHandle.addEventListener('pointerdown', (e) => startSceneTrimDrag(e, scene, 'right', chip, startSec));
    }

    chip.addEventListener('click', (e) => {
      if (Date.now() - lastTrimEndMs < 200) return;
      if (e.target.closest('.trim-handle')) return;
      stopPlayback();
      resetTransitionCache();
      state.selectedSceneId = scene.id;
      const rect = chip.getBoundingClientRect();
      const clickRatio = Math.max(0.02, Math.min(0.98, (e.clientX - rect.left) / Math.max(1, rect.width)));
      state.playback.currentTime = startSec + clickRatio * dur;
      renderSceneTimeline();
      renderSceneInspector();
      drawCurrent();
    });

    // Drag & Drop: (1) Reorder Timeline Clips OR (2) Move Media-Bin Asset onto Editing Clip
    chip.addEventListener('dragstart', (e) => {
      if (e.target?.closest?.('.trim-handle') || chip.classList.contains('trimming')) {
        e.preventDefault();
        return;
      }
      draggedSceneId = scene.id;
      draggedAssetId = null;
      chip.classList.add('dragging');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', scene.id);
      }
    });
    chip.addEventListener('dragover', (e) => {
      const rect = chip.getBoundingClientRect();
      if (draggedAssetId) {
        e.preventDefault();
        e.stopPropagation();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
        const ratio = (e.clientX - rect.left) / Math.max(1, rect.width);
        const isLeft = ratio < 0.28;
        const isRight = ratio > 0.72;
        chip.classList.toggle('drag-over-left', isLeft);
        chip.classList.toggle('drag-over-right', isRight);
        chip.classList.toggle('drag-over-replace', !isLeft && !isRight);
        return;
      }
      if (!draggedSceneId || draggedSceneId === scene.id) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      const isRight = e.clientX > rect.left + rect.width / 2;
      chip.classList.toggle('drag-over-right', isRight);
      chip.classList.toggle('drag-over-left', !isRight);
    });
    chip.addEventListener('dragleave', () => {
      chip.classList.remove('drag-over-left', 'drag-over-right', 'drag-over-replace');
    });
    chip.addEventListener('drop', (e) => {
      e.preventDefault();
      const dropLeft = chip.classList.contains('drag-over-left');
      const dropRight = chip.classList.contains('drag-over-right');
      const dropReplace = chip.classList.contains('drag-over-replace');
      chip.classList.remove('drag-over-left', 'drag-over-right', 'drag-over-replace');

      const incomingAssetId = draggedAssetId || e.dataTransfer?.getData('application/x-chalkip-asset');
      if (incomingAssetId) {
        e.stopPropagation();
        draggedAssetId = null;
        clearAllAssetDragVisuals();
        const mode = dropReplace ? 'replace' : dropRight ? 'after' : dropLeft ? 'before' : 'replace';
        moveAssetToTimeline(incomingAssetId, { mode, targetSceneId: scene.id });
        return;
      }

      const sourceId = draggedSceneId || e.dataTransfer?.getData('text/plain');
      if (!sourceId || sourceId === scene.id) return;

      const fromIdx = state.scenes.findIndex((s) => s.id === sourceId);
      const toIdx = state.scenes.findIndex((s) => s.id === scene.id);
      if (fromIdx < 0 || toIdx < 0) return;

      pushHistory('드래그 순서 변경');
      const [moved] = state.scenes.splice(fromIdx, 1);
      let insertAt = state.scenes.findIndex((s) => s.id === scene.id);
      if (dropRight) insertAt += 1;
      state.scenes.splice(insertAt, 0, moved);
      state.selectedSceneId = moved.id;
      resetTransitionCache();
      if (state.scenes.some((s) => s._voiceClip)) {
        audioEngine.rebuildSyncedVoiceTrack(state.scenes, state.audio.ttsSyncMode || 'fit-speed');
      }
      renderSceneTimeline();
      renderSceneInspector();
      drawCurrent();
      showToast(`🔀 컷 순서 이동: #${fromIdx + 1} → #${insertAt + 1}`);
    });
    chip.addEventListener('dragend', () => {
      draggedSceneId = null;
      clearAllAssetDragVisuals();
    });

    wrap.appendChild(chip);
  });

  if (!state.scenes.length) {
    const emptyGuide = document.createElement('div');
    emptyGuide.className = 'timeline-empty-drop';
    emptyGuide.innerHTML = state.assets.length
      ? `<strong>🎬 왼쪽 [1단계 소재함]의 사진·영상(${state.assets.length}개)을 이곳으로 끌어다 놓으세요</strong><span>원하는 순서대로 드래그하거나, 왼쪽 아래 <b>[3단계 원클릭 자동 완성]</b>을 누르면 소재함 순서대로 한 번에 배치됩니다.</span>`
      : `<strong>📸 왼쪽 [1단계]에 사진·영상을 올린 뒤 이곳 타임라인으로 끌어다 놓으세요</strong><span>소재함에 먼저 정리하고 원하는 영상만 골라 편집 클립으로 옮길 수 있습니다.</span>`;
    wrap.appendChild(emptyGuide);
  }

  if ($('timelineZoomLabel')) {
    $('timelineZoomLabel').textContent = `${Math.round((timelinePxPerSec / 52) * 100)}%`;
  }
  renderTimelineRuler(leftPx, acc);
  if (typeof renderMultiTrackLanes === 'function') renderMultiTrackLanes();
  updateTimelinePlayhead(false);
  syncAssetPlacedBadges();
}

function renderSceneInspector() {
  const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
  if (!scene) {
    $('sceneEditorEmpty').classList.remove('hidden');
    $('sceneEditorForm').classList.add('hidden');
    return;
  }

  $('sceneEditorEmpty').classList.add('hidden');
  $('sceneEditorForm').classList.remove('hidden');

  $('sceneRole').value = scene.role;
  $('sceneDuration').value = scene.duration;
  if ($('sceneClipStart')) $('sceneClipStart').value = Number(scene.clipStart || 0).toFixed(1);
  const clipAsset = state.assets.find((a) => a.id === scene.assetId);
  const isVideoScene = clipAsset?.type === 'video';
  if ($('sceneVideoTrimBox')) $('sceneVideoTrimBox').classList.toggle('hidden', !isVideoScene);
  if ($('sceneAudioEditorBox')) $('sceneAudioEditorBox').classList.toggle('hidden', !isVideoScene);
  if ($('btnAutoSttScene')) $('btnAutoSttScene').classList.toggle('hidden', !isVideoScene);
  if ($('imageMicQuickRow')) $('imageMicQuickRow').classList.toggle('hidden', isVideoScene);
  const defaultEnd = isVideoScene ? Number((clipAsset.duration || 3).toFixed(1)) : Number(scene.duration || 3);
  if ($('sceneClipEnd')) $('sceneClipEnd').value = Number(scene.clipEnd != null ? scene.clipEnd : defaultEnd).toFixed(1);
  if ($('sceneSpeedMode')) $('sceneSpeedMode').value = scene.speedMode || 'normal';
  if ($('easySpeedPills')) {
    const curSpd = scene.speedMode || 'normal';
    $('easySpeedPills').querySelectorAll('.speed-pill-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.speed === curSpd);
    });
  }
  $('sceneBadge').value = scene.badge || '';
  $('sceneHeadline').value = scene.headline || '';
  $('sceneSubtext').value = scene.subtext || '';
  const isSubHidden = scene.showSubtitle === false || state.design.showSubtitles === false;
  if ($('sceneSubtitleHiddenHint')) {
    $('sceneSubtitleHiddenHint').classList.toggle('hidden', !isSubHidden);
    if (state.design.showSubtitles === false) {
      $('sceneSubtitleHiddenHint').innerHTML = '전체 자막이 꺼져 있습니다. <strong>[＋ 자막 넣기]</strong> 또는 <strong>[☑ 자막 켜기]</strong>를 켜세요.';
    } else {
      $('sceneSubtitleHiddenHint').innerHTML = '이 컷의 자막이 빠져 있습니다. <strong>[＋ 자막 넣기]</strong>를 누르면 바로 다시 표시됩니다.';
    }
  }
  if ($('btnRemoveSubtitle')) {
    $('btnRemoveSubtitle').classList.toggle('is-active-removed', scene.showSubtitle === false);
  }
  $('sceneNarration').value = scene.narration || '';
  if (typeof updateNarrationMismatchNotice === 'function') updateNarrationMismatchNotice(scene);
  const cutBoxOn =
    typeof scene.subtitleBoxEnabled === 'boolean'
      ? scene.subtitleBoxEnabled
      : Boolean(state.design.subtitleBoxEnabled);
  if ($('chkSubtitleBoxEnabled')) $('chkSubtitleBoxEnabled').checked = cutBoxOn;
  if ($('subtitleBgBoxControls')) $('subtitleBgBoxControls').classList.toggle('hidden', !cutBoxOn);
  if ($('subtitleBoxStatePill')) {
    $('subtitleBoxStatePill').textContent = cutBoxOn
      ? `이 컷: 박스 ON (${Number(state.design.subtitleBgOpacity ?? 72)}%)`
      : '이 컷: 글자만 깔끔';
  }
  $('sceneMotion').value = scene.motion || 'slow-dolly-in';
  if ($('sceneSfx')) $('sceneSfx').value = scene.sfx || 'none';
  if ($('sceneTransition')) $('sceneTransition').value = scene.transition || 'inherit';
  if ($('sceneImpact')) $('sceneImpact').value = scene.impactEffect || 'none';
  if ($('subtitleAnim')) {
    $('subtitleAnim').value =
      scene.subtitleAnim && scene.subtitleAnim !== 'inherit'
        ? scene.subtitleAnim
        : state.design.subtitleAnim || 'fade-up';
  }
  if ($('btnToggleLinkSubtitlePrev')) {
    const scPos = state.scenes.findIndex((s) => s.id === scene.id);
    const linked = scPos > 0 && Boolean(scene.linkSubtitlePrev);
    $('btnToggleLinkSubtitlePrev').classList.toggle('is-linked', linked);
    $('btnToggleLinkSubtitlePrev').disabled = scPos <= 0;
    $('btnToggleLinkSubtitlePrev').textContent = linked ? '🔗 앞 컷 자막 유지 중' : '🔗 앞 컷 자막 유지';
  }

  const imgSelect = $('sceneImageSelect');
  imgSelect.innerHTML = '';
  state.assets.forEach((a, idx) => {
    const opt = document.createElement('option');
    opt.value = a.id;
    opt.textContent = `#${idx + 1} ${a.name}`;
    if (a.id === scene.assetId) opt.selected = true;
    imgSelect.appendChild(opt);
  });

  // Sync Per-Scene Audio Volume, Mute Range & Waveform UI (including Easy Mode Video Volume slider!)
  const vol = scene.clipVolume != null ? Number(scene.clipVolume) : 100;
  if ($('quickFontPreset')) $('quickFontPreset').value = state.design.fontPreset || 'modern-trend';
  if ($('easySceneVideoVolBox')) $('easySceneVideoVolBox').classList.toggle('hidden', !isVideoScene);
  if ($('easySceneClipVolume')) $('easySceneClipVolume').value = vol;
  if ($('easySceneClipVolumeVal')) $('easySceneClipVolumeVal').textContent = `${vol}%`;
  if ($('btnEasyMuteScene')) {
    $('btnEasyMuteScene').textContent = vol === 0 ? '소리 켜기' : '음소거';
    $('btnEasyMuteScene').classList.toggle('open', vol === 0);
  }
  if ($('sceneClipVolume')) $('sceneClipVolume').value = vol;
  if ($('sceneClipVolumeVal')) $('sceneClipVolumeVal').textContent = `${vol}%`;
  if ($('btnMuteThisScene')) {
    const isMuted = vol === 0;
    $('btnMuteThisScene').textContent = isMuted ? '🔊 소리 켜기' : '🔇 음소거';
    $('btnMuteThisScene').classList.toggle('btn-danger', isMuted);
    $('btnMuteThisScene').classList.toggle('btn-ghost', !isMuted);
  }
  if ($('sceneAudioMuteStart')) {
    $('sceneAudioMuteStart').value =
      scene.audioMuteStart != null && scene.audioMuteStart !== '' ? Number(scene.audioMuteStart).toFixed(2) : '';
  }
  if ($('sceneAudioMuteEnd')) {
    $('sceneAudioMuteEnd').value =
      scene.audioMuteEnd != null && scene.audioMuteEnd !== '' ? Number(scene.audioMuteEnd).toFixed(2) : '';
  }
  if ($('sceneMicStatus')) {
    if (scene._voiceClip) {
      $('sceneMicStatus').classList.remove('hidden');
      $('sceneMicStatus').style.color = '#86efac';
      $('sceneMicStatus').textContent = `✅ 개별 녹음/성우 트랙 적용됨 (${scene._voiceClip.duration.toFixed(1)}초)`;
    } else {
      $('sceneMicStatus').classList.add('hidden');
      $('sceneMicStatus').textContent = '';
    }
  }

  // Package B: Sync Per-Scene Visual Transform, Color Grading & Overlays
  const mScale = scene.mediaScale != null ? Number(scene.mediaScale) : 1;
  const mOx = Number(scene.mediaOffsetX) || 0;
  const mOy = Number(scene.mediaOffsetY) || 0;
  if ($('sceneMediaScale')) $('sceneMediaScale').value = mScale;
  if ($('sceneMediaScaleVal')) $('sceneMediaScaleVal').textContent = `${mScale.toFixed(2)}x`;
  if ($('sceneMediaOffsetX')) $('sceneMediaOffsetX').value = mOx;
  if ($('sceneMediaOffsetXVal')) $('sceneMediaOffsetXVal').textContent = `${mOx > 0 ? '+' : ''}${Math.round(mOx)}%`;
  if ($('sceneMediaOffsetY')) $('sceneMediaOffsetY').value = mOy;
  if ($('sceneMediaOffsetYVal')) $('sceneMediaOffsetYVal').textContent = `${mOy > 0 ? '+' : ''}${Math.round(mOy)}%`;
  if ($('btnFlipSceneH')) {
    $('btnFlipSceneH').classList.toggle('btn-accent', Boolean(scene.flipH));
    $('btnFlipSceneH').classList.toggle('btn-ghost', !scene.flipH);
    $('btnFlipSceneH').textContent = scene.flipH ? '↔ 좌우 반전 ON' : '↔ 좌우 반전';
  }

  const sBright = scene.brightness != null ? Number(scene.brightness) : 100;
  const sCont = scene.contrast != null ? Number(scene.contrast) : 100;
  const sSat = scene.saturation != null ? Number(scene.saturation) : 100;
  if ($('sceneBrightness')) $('sceneBrightness').value = sBright;
  if ($('sceneBrightnessVal')) $('sceneBrightnessVal').textContent = `${Math.round(sBright)}%`;
  if ($('sceneContrast')) $('sceneContrast').value = sCont;
  if ($('sceneContrastVal')) $('sceneContrastVal').textContent = `${Math.round(sCont)}%`;
  if ($('sceneSaturation')) $('sceneSaturation').value = sSat;
  if ($('sceneSaturationVal')) $('sceneSaturationVal').textContent = `${Math.round(sSat)}%`;

  const scIdx = state.scenes.findIndex((s) => s.id === scene.id);
  const cutLabel = `${scIdx + 1}번 컷`;
  if ($('inspectorSceneBadge')) $('inspectorSceneBadge').textContent = cutLabel;
  if ($('audioSceneBadge')) $('audioSceneBadge').textContent = cutLabel;
  if ($('designSceneBadge')) $('designSceneBadge').textContent = cutLabel;
  if ($('chkFlowAutoCropWm')) $('chkFlowAutoCropWm').checked = Boolean(state.design.cropWatermark);
  renderSceneOverlayList(scene);
  renderSceneSubCueList(scene);
  if (typeof renderSceneAutoSubRecs === 'function') renderSceneAutoSubRecs(scene);
  drawSceneWaveform(scene, null);
}

function getActiveSubCueForScene(scene) {
  const cues = Array.isArray(scene?.subCues) ? scene.subCues : [];
  if (!cues.length) return null;
  let scStart = 0;
  for (const s of state.scenes) {
    if (s.id === scene.id) break;
    scStart += Math.max(0.2, Number(s.duration) || 2.5);
  }
  const localT = Math.max(0, (state.playback.currentTime || 0) - scStart);
  return (
    cues.find((c) => localT >= (Number(c.start) || 0) && localT <= (Number(c.end) || 9999)) ||
    cues[0]
  );
}

function syncActiveCueFromHeadline(scene, newText) {
  if (!scene) return;
  scene.headline = newText;
  if (Array.isArray(scene.subCues) && scene.subCues.length > 0) {
    const activeCue = getActiveSubCueForScene(scene);
    if (activeCue) activeCue.text = newText;
    renderSceneSubCueList(scene);
  }
}

function syncActiveCueFromSubtext(scene, newSub) {
  if (!scene) return;
  scene.subtext = newSub;
  if (Array.isArray(scene.subCues) && scene.subCues.length > 0) {
    const activeCue = getActiveSubCueForScene(scene);
    if (activeCue) activeCue.subtext = newSub;
    renderSceneSubCueList(scene);
  }
}

function computeSceneGlobalStartSec(sceneId) {
  let acc = 0;
  for (const sc of state.scenes) {
    if (sc.id === sceneId) break;
    acc += Math.max(0.2, Number(sc.duration) || 2.5);
  }
  return acc;
}

// Unified Inline Multi-Cue Timed Subtitle List Renderer (Supports BOTH Main + Subtext & Clip-Local vs Global Time Guide!)
function renderSceneSubCueList(scene) {
  const list = $('sceneSubCueList');
  const badge = $('sceneSubCueCountBadge');
  const box = $('sceneSubCueInlineBox');
  const guide = $('subCueTimeGuide');
  if (!list || !scene) return;
  const cues = Array.isArray(scene.subCues) ? scene.subCues : [];
  if (box) box.classList.toggle('hidden', cues.length === 0);
  const scIdx = Math.max(0, state.scenes.findIndex((s) => s.id === scene.id));
  const maxDur = Math.max(0.2, Number(scene.duration) || 3);
  const sceneStartSec = computeSceneGlobalStartSec(scene.id);
  const totalDur = getTotalDuration(state.scenes);

  if (badge) {
    badge.textContent = cues.length
      ? `⏱️ 이 컷(${maxDur.toFixed(1)}초) 초단위 분할 자막 ${cues.length}구간`
      : '단일 자막';
  }
  if (guide && cues.length > 0) {
    guide.innerHTML =
      `💡 <strong>시간 기준 안내:</strong> 아래 숫자는 전체 영상(${totalDur.toFixed(1)}초) 기준이 아니라 ` +
      `<strong>현재 선택한 ${scIdx + 1}번 컷(0.0 ~ ${maxDur.toFixed(1)}초) 안에서의 시간</strong>입니다. ` +
      `구간마다 <strong>메인 + 보조 자막</strong>을 함께 바꿀 수 있으며, 옆 배지에 실제 전체 영상 시점도 자동 표시됩니다.`;
  }
  if (!cues.length) {
    list.innerHTML = '';
    return;
  }
  list.innerHTML = '';
  cues.forEach((cue, idx) => {
    const cStart = Number(cue.start || 0);
    const cEnd = Number(cue.end || maxDur);
    const gStart = (sceneStartSec + cStart).toFixed(1);
    const gEnd = (sceneStartSec + cEnd).toFixed(1);
    const row = document.createElement('div');
    row.className = 'subcue-row';
    row.innerHTML = `
      <div class="subcue-times" style="flex-wrap:wrap;gap:4px;">
        <span>#${idx + 1}</span>
        <input type="number" class="cue-start" min="0" max="${maxDur}" step="0.1" value="${cStart.toFixed(1)}" aria-label="${idx + 1}구간 시작 초 (이 컷 기준)" />
        <span>~</span>
        <input type="number" class="cue-end" min="0.1" max="${maxDur}" step="0.1" value="${cEnd.toFixed(1)}" aria-label="${idx + 1}구간 끝 초 (이 컷 기준)" />
        <span>초</span>
        <span class="subcue-global-pill" title="전체 영상 처음(0.0초)부터 따졌을 때 실제로 화면에 보이는 시점입니다">전체 영상 ${gStart}~${gEnd}초</span>
        <button type="button" class="btn btn-danger btn-xs cue-del" style="margin-left:auto;">삭제</button>
      </div>
      <div class="subcue-dual-inputs">
        <div class="subcue-field-line">
          <span class="subcue-field-tag">메인</span>
          <input type="text" class="subcue-text-input cue-text" placeholder="이 구간 메인 자막 ([대괄호] 강조)" />
        </div>
        <div class="subcue-field-line">
          <span class="subcue-field-tag">보조</span>
          <input type="text" class="subcue-text-input cue-subtext" placeholder="이 구간 보조 자막 (컷 안 자르고 같이 변경!)" />
        </div>
      </div>
    `;
    const startInp = row.querySelector('.cue-start');
    const endInp = row.querySelector('.cue-end');
    const textInp = row.querySelector('.cue-text');
    const subInp = row.querySelector('.cue-subtext');
    if (textInp) textInp.value = String(cue.text || '');
    if (subInp) subInp.value = String(cue.subtext ?? '');
    const globalPill = row.querySelector('.subcue-global-pill');
    const delBtn = row.querySelector('.cue-del');
    const refreshGlobalPill = () => {
      if (globalPill) {
        globalPill.textContent = `전체 영상 ${(sceneStartSec + Number(cue.start || 0)).toFixed(1)}~${(sceneStartSec + Number(cue.end || maxDur)).toFixed(1)}초`;
      }
    };
    const seekToThisCue = () => {
      state.playback.currentTime = Math.max(0, sceneStartSec + Number(cue.start || 0) + 0.04);
      updateTimelinePlayhead(false);
    };
    startInp.addEventListener('input', (e) => {
      pushSceneEditHistory('다중 자막 시간');
      cue.start = Math.max(0, Number(e.target.value) || 0);
      refreshGlobalPill();
      seekToThisCue();
      drawCurrent();
    });
    endInp.addEventListener('input', (e) => {
      pushSceneEditHistory('다중 자막 시간');
      cue.end = Math.max(cue.start + 0.1, Number(e.target.value) || maxDur);
      refreshGlobalPill();
      drawCurrent();
    });
    textInp.addEventListener('focus', () => {
      seekToThisCue();
      drawCurrent();
    });
    textInp.addEventListener('input', (e) => {
      pushSceneEditHistory('다중 자막 메인 텍스트');
      cue.text = e.target.value;
      if (idx === 0) {
        scene.headline = e.target.value;
        if ($('sceneHeadline')) $('sceneHeadline').value = e.target.value;
      }
      seekToThisCue();
      drawCurrent();
      scheduleFontLoadAndRedraw(false);
    });
    subInp.addEventListener('focus', () => {
      seekToThisCue();
      drawCurrent();
    });
    subInp.addEventListener('input', (e) => {
      pushSceneEditHistory('다중 자막 보조 텍스트');
      cue.subtext = e.target.value;
      if (idx === 0) {
        scene.subtext = e.target.value;
        if ($('sceneSubtext')) $('sceneSubtext').value = e.target.value;
      }
      seekToThisCue();
      drawCurrent();
      scheduleFontLoadAndRedraw(false);
    });
    delBtn.addEventListener('click', () => {
      pushHistory('다중 자막 삭제');
      scene.subCues = scene.subCues.filter((_, i) => i !== idx);
      renderSceneSubCueList(scene);
      drawCurrent();
    });
    list.appendChild(row);
  });
}

// --- Per-Scene Audio Waveform Renderer & Drag-to-Mute Controller ---
let activeWaveData = null; // { url, duration, peaks }
let waveDragState = null;  // { mode: 'create'|'fade-in'|'fade-out'|'edge-start'|'edge-end', ... }
let waveHoverTarget = null; // 'fade-in'|'fade-out'|'edge-start'|'edge-end'|null

function getSceneMuteGeometry(scene, dur, W) {
  let mStart = scene.audioMuteStart != null && scene.audioMuteStart !== '' ? Number(scene.audioMuteStart) : null;
  let mEnd = scene.audioMuteEnd != null && scene.audioMuteEnd !== '' ? Number(scene.audioMuteEnd) : null;
  let fadeIn = scene.audioMuteFadeIn != null && scene.audioMuteFadeIn !== '' ? Math.max(0, Number(scene.audioMuteFadeIn)) : 0.08;
  let fadeOut = scene.audioMuteFadeOut != null && scene.audioMuteFadeOut !== '' ? Math.max(0, Number(scene.audioMuteFadeOut)) : 0.08;

  if (waveDragState) {
    if (waveDragState.mode === 'create') {
      mStart = Math.min(waveDragState.startSec, waveDragState.curSec);
      mEnd = Math.max(waveDragState.startSec, waveDragState.curSec);
    } else if (waveDragState.mode === 'edge-start') {
      mStart = Math.max(0, Math.min(waveDragState.origEnd - 0.05, waveDragState.curSec));
      mEnd = waveDragState.origEnd;
    } else if (waveDragState.mode === 'edge-end') {
      mStart = waveDragState.origStart;
      mEnd = Math.min(dur, Math.max(waveDragState.origStart + 0.05, waveDragState.curSec));
    } else if (waveDragState.mode === 'fade-in') {
      mStart = waveDragState.origStart;
      mEnd = waveDragState.origEnd;
      fadeIn = Math.max(0, Math.min(Math.min(1.5, mStart), mStart - waveDragState.curSec));
    } else if (waveDragState.mode === 'fade-out') {
      mStart = waveDragState.origStart;
      mEnd = waveDragState.origEnd;
      fadeOut = Math.max(0, Math.min(Math.min(1.5, dur - mEnd), waveDragState.curSec - mEnd));
    }
  }

  const hasMute = mStart != null && mEnd != null && mEnd > mStart + 0.02;
  if (!hasMute) return { hasMute: false, mStart: null, mEnd: null, fadeIn: 0, fadeOut: 0, x1: 0, x2: 0, xFadeIn: 0, xFadeOut: 0 };
  fadeIn = Math.max(0, Math.min(mStart, Math.min(1.5, fadeIn)));
  fadeOut = Math.max(0, Math.min(dur - mEnd, Math.min(1.5, fadeOut)));
  const x1 = (mStart / dur) * W;
  const x2 = (mEnd / dur) * W;
  const xFadeIn = ((mStart - fadeIn) / dur) * W;
  const xFadeOut = ((mEnd + fadeOut) / dur) * W;
  return { hasMute: true, mStart, mEnd, fadeIn, fadeOut, x1, x2, xFadeIn, xFadeOut };
}

async function drawSceneWaveform(scene, playheadClipSec = null) {
  const waveCanvas = $('sceneWaveCanvas');
  if (!waveCanvas || !scene) return;
  const wCtx = waveCanvas.getContext('2d');
  const W = waveCanvas.width;
  const H = waveCanvas.height;

  const drawFrame = (waveData) => {
    wCtx.clearRect(0, 0, W, H);
    wCtx.fillStyle = '#090d16';
    wCtx.fillRect(0, 0, W, H);

    // Subtle center baseline
    wCtx.strokeStyle = 'rgba(148,163,184,0.16)';
    wCtx.lineWidth = 1;
    wCtx.beginPath();
    wCtx.moveTo(0, H / 2);
    wCtx.lineTo(W, H / 2);
    wCtx.stroke();

    if (!waveData || !waveData.peaks) {
      wCtx.fillStyle = '#64748b';
      wCtx.font = '11px Pretendard, sans-serif';
      wCtx.textAlign = 'center';
      wCtx.textBaseline = 'middle';
      wCtx.fillText('이미지 컷 — 마이크 녹음 또는 AI 성우를 사용해 보세요', W / 2, H / 2);
      if ($('sceneWaveStatus')) $('sceneWaveStatus').textContent = 'MP4 영상 클립 선택 시 오디오 파형이 표시됩니다.';
      return;
    }

    const dur = Math.max(0.1, waveData.duration || Number(scene.duration) || 3);
    const peaks = waveData.peaks;
    const cStart = Number(scene.clipStart) || 0;
    const cEnd = scene.clipEnd != null ? Number(scene.clipEnd) : dur;
    const vol = scene.clipVolume != null ? Number(scene.clipVolume) : 100;

    const geo = getSceneMuteGeometry(scene, dur, W);
    const { hasMute, mStart, mEnd, fadeIn, fadeOut, x1, x2, xFadeIn, xFadeOut } = geo;

    // Dim trimmed-out areas
    const xClipStart = (cStart / dur) * W;
    const xClipEnd = (cEnd / dur) * W;
    wCtx.fillStyle = 'rgba(0,0,0,0.45)';
    if (xClipStart > 0) wCtx.fillRect(0, 0, xClipStart, H);
    if (xClipEnd < W) wCtx.fillRect(xClipEnd, 0, W - xClipEnd, H);

    // Waveform bars (with live tapered amplitude inside fade zones!)
    const barW = W / peaks.length;
    for (let i = 0; i < peaks.length; i++) {
      const tSec = ((i + 0.5) / peaks.length) * dur;
      const inClip = tSec >= cStart && tSec <= cEnd;
      const inMute = hasMute && tSec >= mStart && tSec <= mEnd;
      const inFadeIn = hasMute && fadeIn > 0.004 && tSec >= mStart - fadeIn && tSec < mStart;
      const inFadeOut = hasMute && fadeOut > 0.004 && tSec > mEnd && tSec <= mEnd + fadeOut;

      let scale = 1;
      if (inFadeIn) {
        const t = (mStart - tSec) / fadeIn;
        scale = Math.max(0.12, t * t * (3 - 2 * t));
      } else if (inFadeOut) {
        const t = (tSec - mEnd) / fadeOut;
        scale = Math.max(0.12, t * t * (3 - 2 * t));
      }

      const amp = Math.max(0.06, peaks[i]) * (H * 0.40) * scale;
      if (!inClip || vol === 0) {
        wCtx.fillStyle = 'rgba(100,116,139,0.35)';
      } else if (inMute) {
        wCtx.fillStyle = 'rgba(239,68,68,0.35)';
      } else if (inFadeIn || inFadeOut) {
        wCtx.fillStyle = 'rgba(251,191,36,0.85)';
      } else {
        wCtx.fillStyle = '#38bdf8';
      }
      wCtx.fillRect(i * barW + 0.4, H / 2 - amp, Math.max(1, barW - 0.8), amp * 2);
    }

    // Mute Range Overlay Band + CapCut/Premiere Corner Fade Ramps & Handles
    if (hasMute) {
      const topY = 12;
      const botY = H - 12;

      // Left Fade-In-to-Silence Ramp (smooth S-curve)
      if (x1 - xFadeIn > 1) {
        wCtx.beginPath();
        wCtx.moveTo(xFadeIn, topY);
        wCtx.bezierCurveTo(
          xFadeIn + (x1 - xFadeIn) * 0.45, topY,
          xFadeIn + (x1 - xFadeIn) * 0.55, botY,
          x1, botY
        );
        wCtx.lineTo(x1, topY);
        wCtx.closePath();
        wCtx.fillStyle = 'rgba(251, 191, 36, 0.16)';
        wCtx.fill();

        wCtx.beginPath();
        wCtx.moveTo(xFadeIn, topY);
        wCtx.bezierCurveTo(
          xFadeIn + (x1 - xFadeIn) * 0.45, topY,
          xFadeIn + (x1 - xFadeIn) * 0.55, botY,
          x1, botY
        );
        wCtx.strokeStyle = '#fbbf24';
        wCtx.lineWidth = 2;
        wCtx.stroke();
      }

      // Right Fade-Out-of-Silence Ramp (smooth S-curve)
      if (xFadeOut - x2 > 1) {
        wCtx.beginPath();
        wCtx.moveTo(x2, botY);
        wCtx.bezierCurveTo(
          x2 + (xFadeOut - x2) * 0.45, botY,
          x2 + (xFadeOut - x2) * 0.55, topY,
          xFadeOut, topY
        );
        wCtx.lineTo(x2, topY);
        wCtx.closePath();
        wCtx.fillStyle = 'rgba(251, 191, 36, 0.16)';
        wCtx.fill();

        wCtx.beginPath();
        wCtx.moveTo(x2, botY);
        wCtx.bezierCurveTo(
          x2 + (xFadeOut - x2) * 0.45, botY,
          x2 + (xFadeOut - x2) * 0.55, topY,
          xFadeOut, topY
        );
        wCtx.strokeStyle = '#fbbf24';
        wCtx.lineWidth = 2;
        wCtx.stroke();
      }

      // Core Mute Box
      wCtx.fillStyle = 'rgba(239, 68, 68, 0.28)';
      wCtx.fillRect(x1, 0, Math.max(2, x2 - x1), H);

      // Draggable Left & Right Edge Bars
      const activeMode = waveDragState?.mode || waveHoverTarget;
      wCtx.strokeStyle = activeMode === 'edge-start' ? '#ffffff' : '#ef4444';
      wCtx.lineWidth = activeMode === 'edge-start' ? 2.5 : 1.7;
      wCtx.beginPath();
      wCtx.moveTo(x1, 0);
      wCtx.lineTo(x1, H);
      wCtx.stroke();

      wCtx.strokeStyle = activeMode === 'edge-end' ? '#ffffff' : '#ef4444';
      wCtx.lineWidth = activeMode === 'edge-end' ? 2.5 : 1.7;
      wCtx.beginPath();
      wCtx.moveTo(x2, 0);
      wCtx.lineTo(x2, H);
      wCtx.stroke();

      // CapCut/Premiere Top-Left & Top-Right Corner Fade Knobs
      const drawFadeKnob = (kx, ky, isActive) => {
        wCtx.save();
        wCtx.beginPath();
        wCtx.arc(Math.max(6, Math.min(W - 6, kx)), ky, isActive ? 5.5 : 4.5, 0, Math.PI * 2);
        wCtx.fillStyle = isActive ? '#ffffff' : '#fbbf24';
        wCtx.fill();
        wCtx.lineWidth = 1.6;
        wCtx.strokeStyle = '#090d16';
        wCtx.stroke();
        wCtx.restore();
      };
      drawFadeKnob(xFadeIn, topY, activeMode === 'fade-in');
      drawFadeKnob(xFadeOut, topY, activeMode === 'fade-out');

      // Label centered on mute box
      wCtx.fillStyle = '#fecaca';
      wCtx.font = 'bold 10px Pretendard, sans-serif';
      wCtx.textAlign = 'center';
      wCtx.textBaseline = 'top';
      const labelX = Math.max(46, Math.min(W - 46, (x1 + x2) / 2));
      wCtx.fillText(`🔇 ${mStart.toFixed(2)}~${mEnd.toFixed(2)}s`, labelX, 3);
    }

    // Live Playhead Line
    if (playheadClipSec != null && playheadClipSec >= 0 && playheadClipSec <= dur) {
      const px = (playheadClipSec / dur) * W;
      wCtx.strokeStyle = '#facc15';
      wCtx.lineWidth = 2;
      wCtx.beginPath();
      wCtx.moveTo(px, 0);
      wCtx.lineTo(px, H);
      wCtx.stroke();
    }

    // Time ticks
    wCtx.fillStyle = 'rgba(203,213,225,0.75)';
    wCtx.font = '9.5px ui-monospace, monospace';
    wCtx.textAlign = 'left';
    wCtx.textBaseline = 'bottom';
    wCtx.fillText('0.0s', 4, H - 2);
    wCtx.textAlign = 'center';
    wCtx.fillText(`${(dur / 2).toFixed(1)}s`, W / 2, H - 2);
    wCtx.textAlign = 'right';
    wCtx.fillText(`${dur.toFixed(1)}s`, W - 4, H - 2);

    if ($('sceneWaveStatus')) {
      if (waveDragState) {
        if (waveDragState.mode === 'fade-in') {
          $('sceneWaveStatus').textContent = `🎚️ 무음 진입 페이드(서서히 줄임): ${fadeIn.toFixed(2)}초`;
        } else if (waveDragState.mode === 'fade-out') {
          $('sceneWaveStatus').textContent = `🎚️ 무음 해제 페이드(서서히 커짐): ${fadeOut.toFixed(2)}초`;
        } else {
          $('sceneWaveStatus').textContent = `🔇 무음 구간 조절 중: ${mStart.toFixed(2)}s ~ ${mEnd.toFixed(2)}s`;
        }
      } else if (hasMute) {
        $('sceneWaveStatus').textContent = `🔇 무음 ${mStart.toFixed(2)}~${mEnd.toFixed(2)}s · 페이드 ◀${fadeIn.toFixed(2)}s / ▶${fadeOut.toFixed(2)}s (노란 모서리 점 드래그)`;
      } else {
        $('sceneWaveStatus').textContent = '파형 드래그 = 무음 구간 지정 · 노란 모서리 점 드래그 = 페이드 인/아웃 · 클릭 = 위치 이동';
      }
    }
  };

  const asset = state.assets.find((a) => a.id === scene.assetId);
  if (!asset || asset.type !== 'video') {
    activeWaveData = null;
    drawFrame(null);
    return;
  }

  if (activeWaveData && activeWaveData.url === asset.dataUrl) {
    drawFrame(activeWaveData);
    return;
  }

  // Show loading placeholder briefly while decoding
  wCtx.fillStyle = '#090d16';
  wCtx.fillRect(0, 0, W, H);
  wCtx.fillStyle = '#94a3b8';
  wCtx.font = '11px Pretendard, sans-serif';
  wCtx.textAlign = 'center';
  wCtx.textBaseline = 'middle';
  wCtx.fillText('오디오 파형 분석 중...', W / 2, H / 2);

  const peaksRes = await audioEngine.extractWaveformPeaks(asset.dataUrl, 120);
  if (state.selectedSceneId !== scene.id) return;
  activeWaveData = peaksRes ? { url: asset.dataUrl, ...peaksRes } : null;
  drawFrame(activeWaveData);
}

function syncProductInputsFromState() {
  $('prodName').value = state.product.name;
  $('prodCategory').value = state.product.category;
  $('prodTone').value = state.product.tone;
  $('prodOriginalPrice').value = state.product.originalPrice;
  $('prodSalePrice').value = state.product.salePrice;
  $('prodFeatures').value = state.product.features;
  $('prodCta').value = state.product.cta;
  $('igCaption').value = state.caption;
  $('igHashtags').value = state.hashtags;
  updateAiHint();
}

function updateAiHint() {
  const hasKey = Boolean(state.settings.geminiKey?.trim());
  const el = $('aiModeHint');
  if (!el) return;
  el.textContent = hasKey
    ? `✅ 개인 Gemini API (${state.settings.geminiModel}) 연동됨 — 앱 내 이미지 분석 및 생성을 지원합니다.`
    : '무료 자동 대본·자막 엔진 활성 · 사진이 없으면 1단계 [AI 이미지] · [AI 영상 (Flow)]에서 무료 구글 계정으로 바로 제작하세요.';
}

// --- Playback Loop ---
function startPlayback() {
  if (!state.scenes.length) {
    showToast('먼저 상품 사진을 추가하거나 샘플 상품을 불러오세요!');
    return;
  }
  const total = getTotalDuration(state.scenes);
  if (state.playback.currentTime >= total - 0.05) {
    state.playback.currentTime = 0;
  }

  state.playback.isPlaying = true;
  state.playback.lastFrameMs = performance.now();
  resetTransitionCache();
  $('btnPlayPause').textContent = '⏸ 일시정지';

  for (const a of state.assets) {
    if (a.type === 'video' && a.videoEl) {
      audioEngine.attachVideoElementAudio(a.videoEl);
      a.videoEl.muted = true;
    }
  }

  // Sync Chroma-Key PIP video playback with timeline
  if (state.avatarPip?.enabled && state.avatarPip.mode === 'chromakey-pip' && state.avatarPip._chromaVideoEl) {
    const cv = state.avatarPip._chromaVideoEl;
    audioEngine.attachVideoElementAudio(cv);
    cv.muted = Boolean(state.avatarPip.chromaMuted);
    if (cv.duration && Number.isFinite(cv.duration) && cv.duration > 0.05) {
      try {
        cv.currentTime = state.playback.currentTime % cv.duration;
      } catch {}
    }
    cv.play().catch(() => {});
  }

  const previewRate = Number(state.playback.previewRate) || 1.0;
  const isNormalRate = Math.abs(previewRate - 1.0) < 0.05;
  audioEngine.start({
    preset: state.audio.bgmPreset,
    volume: state.audio.bgmVolume / 100,
    offsetSec: state.playback.currentTime,
    bgmStartOffset: Number(state.audio.bgmStartOffset) || 0,
    bgmFadeIn: Number(state.audio.bgmFadeIn) || 0,
    enableBgm: isNormalRate && state.audio.enableBgm !== false,
    enableTts: isNormalRate && state.audio.enableTtsVoice !== false,
    enableClipAudio: state.audio.keepClipAudio !== false,
    sfxVolume: (state.audio.sfxVolume ?? 55) / 100,
    enableSfx: isNormalRate && state.audio.enableSfx !== false,
  });

  let lastPlayedSceneId = null;
  let prewarmedIdx = -1;

  const tick = (now) => {
    if (!state.playback.isPlaying) return;
    const activeRate = Number(state.playback.previewRate) || 1.0;
    const dt = Math.min(0.1, (now - state.playback.lastFrameMs) / 1000);
    state.playback.lastFrameMs = now;
    state.playback.currentTime += dt * activeRate;

    const totalDur = getTotalDuration(state.scenes);
    if (state.playback.currentTime >= totalDur) {
      state.playback.currentTime = totalDur;
      drawCurrent();
      stopPlayback();
      return;
    }

    const info = getSceneAtTime(state.scenes, state.playback.currentTime);
    if (info && info.scene.id !== lastPlayedSceneId) {
      lastPlayedSceneId = info.scene.id;
      const activeAssetId = info.scene.assetId;
      for (const a of state.assets) {
        if (a.type === 'video' && a.videoEl) {
          const isActive = a.id === activeAssetId;
          a.videoEl.muted = !(isActive && state.audio.keepClipAudio !== false);
          if (isActive) {
            const cStart = Number(info.scene.clipStart) || 0;
            const cEnd = info.scene.clipEnd != null ? Number(info.scene.clipEnd) : (a.videoEl.duration || 3);
            const targetStart = Math.min(cEnd - 0.05, cStart + info.localTime);
            // Skip redundant seek if pre-warming already parked the video right at clipStart!
            if (Math.abs(a.videoEl.currentTime - targetStart) > 0.12) {
              try { a.videoEl.currentTime = targetStart; } catch {}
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
      if (info.scene.id !== state.selectedSceneId) {
        state.selectedSceneId = info.scene.id;
        renderSceneTimeline();
        renderSceneInspector();
      }
    }

    // Pre-warm NEXT scene's video 0.45s ahead of the cut so its first frame is already decoded in VRAM!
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
        globalTimeSec: state.playback.currentTime,
        totalDurationSec: totalDur,
        clipGain,
        baseBgmVol01: state.audio.bgmVolume / 100,
        enableBgm: isNormalRate && state.audio.enableBgm !== false,
        autoDuck: false,
        enableTts: isNormalRate && state.audio.enableTtsVoice !== false,
        bgmFadeIn: Number(state.audio.bgmFadeIn) || 0,
        bgmFadeOut: Number(state.audio.bgmFadeOut) || 0,
      });
      if (info.scene.id === state.selectedSceneId && activeWaveData && activeAsset?.type === 'video') {
        drawSceneWaveform(info.scene, clipTime);
      }
    }

    state._liveVoiceLevel = audioEngine.getVoiceLevel(state.playback.currentTime, true);
    drawCurrent();
    state.playback.rafId = requestAnimationFrame(tick);
  };
  state.playback.rafId = requestAnimationFrame(tick);
}

function stopPlayback() {
  state.playback.isPlaying = false;
  state._liveVoiceLevel = 0;
  if (state.playback.rafId) {
    cancelAnimationFrame(state.playback.rafId);
    state.playback.rafId = null;
  }
  for (const a of state.assets) {
    if (a.type === 'video' && a.videoEl) {
      a.videoEl.pause();
      a.videoEl.muted = true;
    }
  }
  if (state.avatarPip?._chromaVideoEl) {
    state.avatarPip._chromaVideoEl.pause();
    state.avatarPip._chromaVideoEl.muted = true;
  }
  audioEngine.stop();
  $('btnPlayPause').textContent = '▶ 재생';
  renderCanvasInteractLayer();
}

// --- Event Bindings & ⭐ Card-Level Custom Favorites Workspace ---
const FAV_CARDS_STORAGE_KEY = 'chalkip_right_pinned_cards_v2';
const favCardRegistry = new Map(); // id -> { el, slot, label, icon, tabId }
const collapsedFavCards = new Set();

function initFavCardRegistry() {
  document.querySelectorAll('[data-fav-id]').forEach((cardEl) => {
    const id = cardEl.dataset.favId;
    if (!id || favCardRegistry.has(id)) return;
    const label = cardEl.dataset.favLabel || id;
    const icon = cardEl.dataset.favIcon || '⭐';
    const tabId = cardEl.dataset.favTab || cardEl.closest('.tab-content')?.id?.replace(/^tab-/, '') || '';

    // Create origin placeholder anchor right before the card in its home tab
    const slot = document.createElement('div');
    slot.className = 'fav-origin-slot hidden';
    slot.dataset.favOrigin = id;
    slot.innerHTML = `
      <span class="fav-origin-text">★ <strong>${icon} ${label}</strong> · 오른쪽 즐겨찾기 창에서 사용 중</span>
      <div class="fav-origin-btns">
        <button type="button" class="btn btn-outline btn-xs fav-goto-btn" title="오른쪽 즐겨찾기 창에서 바로 보기">보기 ↗</button>
        <button type="button" class="btn btn-ghost btn-xs fav-return-btn" title="원래 위치(왼쪽)로 돌려놓기">돌려놓기</button>
      </div>
    `;
    cardEl.parentElement?.insertBefore(slot, cardEl);
    slot.querySelector('.fav-return-btn')?.addEventListener('click', () => toggleFavCardPin(id));
    slot.querySelector('.fav-goto-btn')?.addEventListener('click', () => focusPinnedFavCard(id));

    // Inject compact ⭐ + Right-only reorder/collapse controls into card header
    const header = cardEl.querySelector(':scope > .card-header, :scope > .omni-box-header');
    if (header && !header.querySelector('.card-fav-actions')) {
      const actions = document.createElement('div');
      actions.className = 'card-fav-actions';
      actions.innerHTML = `
        <button type="button" class="card-fav-mini card-fav-up" title="즐겨찾기 순서 위로">↑</button>
        <button type="button" class="card-fav-mini card-fav-down" title="즐겨찾기 순서 아래로">↓</button>
        <button type="button" class="card-fav-mini card-fav-fold" title="이 카드 접기/펼치기">▾</button>
        <button type="button" class="card-fav-star-btn" data-fav-toggle="${id}" title="이 기능만 오른쪽 즐겨찾기 창에 고정/해제" aria-label="${label} 즐겨찾기 토글">☆</button>
      `;
      header.appendChild(actions);
      actions.querySelector('.card-fav-star-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFavCardPin(id);
      });
      actions.querySelector('.card-fav-up')?.addEventListener('click', (e) => {
        e.stopPropagation();
        movePinnedFavCard(id, -1);
      });
      actions.querySelector('.card-fav-down')?.addEventListener('click', (e) => {
        e.stopPropagation();
        movePinnedFavCard(id, 1);
      });
      actions.querySelector('.card-fav-fold')?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (collapsedFavCards.has(id)) collapsedFavCards.delete(id);
        else collapsedFavCards.add(id);
        syncCardFavoritesDock();
      });
    }

    favCardRegistry.set(id, { el: cardEl, slot, label, icon, tabId });
  });
}

initFavCardRegistry();

function loadPinnedRightCards() {
  try {
    const raw = localStorage.getItem(FAV_CARDS_STORAGE_KEY);
    if (raw === null) return ['card-subtitle-edit']; // Default ⭐ pinned on first visit (freely unpinnable!)
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return ['card-subtitle-edit'];
    return parsed.filter((id) => favCardRegistry.has(id));
  } catch {
    return ['card-subtitle-edit'];
  }
}

let pinnedRightCards = loadPinnedRightCards();

function savePinnedRightCards() {
  try {
    localStorage.setItem(FAV_CARDS_STORAGE_KEY, JSON.stringify(pinnedRightCards));
  } catch {}
}

function syncFocusRightOnlyBtn() {
  const ws = document.querySelector('.workspace');
  const btn = $('btnFocusRightOnly');
  if (!ws || !btn) return;
  const isLeftHidden = ws.classList.contains('hide-left');
  btn.textContent = isLeftHidden ? '◨ 왼쪽 열기' : '◧ 왼쪽 접기';
  btn.classList.toggle('btn-accent', isLeftHidden);
  btn.classList.toggle('btn-ghost', !isLeftHidden);
}

function focusPinnedFavCard(id) {
  const entry = favCardRegistry.get(id);
  if (!entry || !pinnedRightCards.includes(id)) return;
  const ws = document.querySelector('.workspace');
  if (ws && ws.classList.contains('hide-right')) {
    ws.classList.remove('hide-right');
    if ($('btnToggleRightPanel')) {
      $('btnToggleRightPanel').classList.remove('btn-accent');
      $('btnToggleRightPanel').classList.add('btn-ghost');
    }
  }
  if (collapsedFavCards.has(id)) {
    collapsedFavCards.delete(id);
    syncCardFavoritesDock();
  }
  entry.el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  entry.el.classList.remove('fav-card-flash');
  void entry.el.offsetWidth;
  entry.el.classList.add('fav-card-flash');
}

function movePinnedFavCard(id, delta) {
  const idx = pinnedRightCards.indexOf(id);
  if (idx < 0) return;
  const nextIdx = idx + delta;
  if (nextIdx < 0 || nextIdx >= pinnedRightCards.length) return;
  const [item] = pinnedRightCards.splice(idx, 1);
  pinnedRightCards.splice(nextIdx, 0, item);
  savePinnedRightCards();
  syncCardFavoritesDock();
}

function syncCardFavoritesDock() {
  const rightBody = $('rightDockBody');
  const rightTabsEl = $('rightDockTabs');
  const rightEmpty = $('rightDockEmpty');
  const rightCountPill = $('rightDockCountPill');
  if (!rightBody) return;

  const pinnedSet = new Set(pinnedRightCards);
  const tabsWithPins = new Set();

  // 1. Return any unpinned cards cleanly to their exact original home position
  favCardRegistry.forEach((entry, id) => {
    const isPinned = pinnedSet.has(id);
    if (!isPinned) {
      if (entry.el.parentElement === rightBody && entry.slot.parentElement) {
        entry.slot.parentElement.insertBefore(entry.el, entry.slot.nextSibling);
      }
      entry.slot.classList.add('hidden');
      entry.el.classList.remove('is-fav-pinned', 'is-fav-collapsed');
    } else {
      tabsWithPins.add(entry.tabId);
      entry.slot.classList.remove('hidden');
      entry.el.classList.add('is-fav-pinned');
      entry.el.classList.toggle('is-fav-collapsed', collapsedFavCards.has(id));
    }

    const starBtn = entry.el.querySelector(`.card-fav-star-btn[data-fav-toggle="${id}"]`);
    if (starBtn) {
      starBtn.textContent = isPinned ? '★' : '☆';
      starBtn.classList.toggle('is-pinned', isPinned);
      starBtn.title = isPinned ? '즐겨찾기 해제 (원래 왼쪽 위치로)' : '이 기능만 오른쪽 즐겨찾기 창에 고정';
    }
    const foldBtn = entry.el.querySelector('.card-fav-fold');
    if (foldBtn) {
      foldBtn.textContent = collapsedFavCards.has(id) ? '▸' : '▾';
    }
  });

  // 2. Append pinned cards into #rightDockBody in exact user order (reparenting = 0 broken listeners!)
  pinnedRightCards.forEach((id, index) => {
    const entry = favCardRegistry.get(id);
    if (!entry) return;
    rightBody.appendChild(entry.el);
    const upBtn = entry.el.querySelector('.card-fav-up');
    const downBtn = entry.el.querySelector('.card-fav-down');
    if (upBtn) upBtn.disabled = index === 0;
    if (downBtn) downBtn.disabled = index === pinnedRightCards.length - 1;
  });

  // 3. Update Left Icon Rail gold ★ indicator for tabs containing pinned cards
  document.querySelectorAll('.icon-rail .tab').forEach((btn) => {
    btn.classList.toggle('is-pinned-right', tabsWithPins.has(btn.dataset.tab));
  });

  // 4. Update Right Dock header count, empty state & quick-jump chips
  if (rightCountPill) {
    rightCountPill.textContent = pinnedRightCards.length > 0 ? `${pinnedRightCards.length}개 고정` : '비어 있음';
  }
  if (rightEmpty) {
    rightEmpty.classList.toggle('hidden', pinnedRightCards.length > 0);
  }
  if (rightTabsEl) {
    rightTabsEl.classList.toggle('hidden', pinnedRightCards.length === 0);
    rightTabsEl.innerHTML = '';
    pinnedRightCards.forEach((id) => {
      const entry = favCardRegistry.get(id);
      if (!entry) return;
      const chip = document.createElement('div');
      chip.className = 'right-dock-chip active';
      chip.innerHTML = `
        <button type="button" class="right-dock-chip-label" title="${entry.label} 카드로 바로 이동">${entry.icon} ${entry.label}</button>
        <button type="button" class="right-dock-chip-unpin" title="${entry.label} 즐겨찾기 해제 (왼쪽으로 돌려놓기)" aria-label="${entry.label} 즐겨찾기 해제">✕</button>
      `;
      chip.querySelector('.right-dock-chip-label')?.addEventListener('click', () => focusPinnedFavCard(id));
      chip.querySelector('.right-dock-chip-unpin')?.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFavCardPin(id);
      });
      rightTabsEl.appendChild(chip);
    });
  }

  syncFocusRightOnlyBtn();

  // 5. Refresh waveform canvas if the audio waveform card is currently visible
  if (pinnedSet.has('card-audio-clip') || $('tab-audio')?.classList.contains('active')) {
    const curScene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (curScene) drawSceneWaveform(curScene, null);
  }
}

function toggleFavCardPin(cardId) {
  const entry = favCardRegistry.get(cardId);
  if (!entry) return;
  const ws = document.querySelector('.workspace');
  const idx = pinnedRightCards.indexOf(cardId);
  if (idx >= 0) {
    pinnedRightCards.splice(idx, 1);
    collapsedFavCards.delete(cardId);
    savePinnedRightCards();
    syncCardFavoritesDock();
    showToast(`↩️ [${entry.label}] 카드를 원래 왼쪽 위치로 돌려놓았습니다.`);
  } else {
    pinnedRightCards.push(cardId);
    if (ws && ws.classList.contains('hide-right')) {
      ws.classList.remove('hide-right');
      if ($('btnToggleRightPanel')) {
        $('btnToggleRightPanel').classList.remove('btn-accent');
        $('btnToggleRightPanel').classList.add('btn-ghost');
      }
    }
    savePinnedRightCards();
    syncCardFavoritesDock();
    focusPinnedFavCard(cardId);
    showToast(`⭐ [${entry.label}] 카드를 오른쪽 즐겨찾기 창에 담았습니다!`);
  }
}

// Quick-pin buttons shown when Right Favorites Dock is empty
document.querySelectorAll('[data-quick-pin]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const id = btn.dataset.quickPin;
    if (id && !pinnedRightCards.includes(id)) toggleFavCardPin(id);
  });
});

// 1-Click "Close Left Panel & Edit with Right Favorites Only" button
if ($('btnFocusRightOnly')) {
  $('btnFocusRightOnly').addEventListener('click', () => {
    const ws = document.querySelector('.workspace');
    if (!ws) return;
    const hidden = ws.classList.toggle('hide-left');
    if ($('btnToggleLeftPanel')) {
      $('btnToggleLeftPanel').classList.toggle('btn-accent', hidden);
      $('btnToggleLeftPanel').classList.toggle('btn-ghost', !hidden);
    }
    syncFocusRightOnlyBtn();
    showToast(hidden ? '◧ 왼쪽 패널을 접었습니다. 오른쪽 즐겨찾기 창으로 넓게 편집하세요!' : '◨ 왼쪽 패널을 다시 열었습니다.');
  });
}

// Left Icon Rail Tabs (always opens the chosen category cleanly on the Left Drawer!)
document.querySelectorAll('.tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.panel-left > .tab-content').forEach((c) => c.classList.remove('active'));
    btn.classList.add('active');
    const targetPane = $(`tab-${btn.dataset.tab}`);
    if (targetPane) targetPane.classList.add('active');
    const ws = document.querySelector('.workspace');
    if (ws && ws.classList.contains('hide-left')) {
      ws.classList.remove('hide-left');
      if ($('btnToggleLeftPanel')) {
        $('btnToggleLeftPanel').classList.remove('btn-accent');
        $('btnToggleLeftPanel').classList.add('btn-ghost');
      }
      syncFocusRightOnlyBtn();
    }
    if (btn.dataset.tab === 'audio') {
      const curScene = state.scenes.find((s) => s.id === state.selectedSceneId);
      if (curScene) drawSceneWaveform(curScene, null);
    }
  });
});

// Initialize Card-Level ⭐ Favorites Dock immediately on startup
syncCardFavoritesDock();

// Product Form Inputs
const bindInput = (id, section, key, redraw = true) => {
  const el = $(id);
  if (!el) return;
  el.addEventListener('input', (e) => {
    if (!state[section]) return;
    state[section][key] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    if (redraw) drawCurrent();
    if (typeof scheduleAutoSave === 'function') scheduleAutoSave();
  });
};

bindInput('prodName', 'product', 'name', false);
bindInput('prodCategory', 'product', 'category', false);
bindInput('prodTone', 'product', 'tone', false);
bindInput('prodOriginalPrice', 'product', 'originalPrice', true);
bindInput('prodSalePrice', 'product', 'salePrice', true);
bindInput('prodFeatures', 'product', 'features', false);
bindInput('prodCta', 'product', 'cta', true);
if ($('igCaption')) $('igCaption').addEventListener('input', (e) => { state.caption = e.target.value; });
if ($('igHashtags')) $('igHashtags').addEventListener('input', (e) => { state.hashtags = e.target.value; });
if ($('chkAutoDuck')) {
  $('chkAutoDuck').addEventListener('change', (e) => {
    state.audio.autoDuck = e.target.checked;
    showToast(state.audio.autoDuck ? '🎚️ 목소리 나올 때 BGM 자동 줄임(Auto-Ducking) 켜짐' : '🎚️ BGM 자동 줄임 꺼짐');
  });
}
if ($('autoAudioMaster')) {
  $('autoAudioMaster').addEventListener('change', (e) => {
    state.audio.autoMaster = e.target.checked;
    showToast(state.audio.autoMaster ? '🔊 릴스 자동 음량 마스터링(-14 dB) 켜짐' : '🔇 릴스 자동 음량 마스터링 꺼짐');
  });
}

if ($('btnUndo')) $('btnUndo').addEventListener('click', undoHistory);
if ($('btnRedo')) $('btnRedo').addEventListener('click', redoHistory);

bindInput('accentColor', 'design', 'accentColor', true);
bindInput('subtitlePos', 'design', 'subtitlePos', true);
if ($('subtitleStyle')) bindInput('subtitleStyle', 'design', 'subtitleStyle', true);

// Per-cut Subtitle Entrance Animation (Req 1)
if ($('subtitleAnim')) {
  $('subtitleAnim').addEventListener('change', (e) => {
    const val = e.target.value || 'fade-up';
    const sc = state.scenes.find((s) => s.id === state.selectedSceneId);
    pushHistory('자막 등장 모션 변경');
    if (sc) {
      sc.subtitleAnim = val;
      showToast('이 컷의 자막 등장 모션을 변경했습니다. (전체 통일은 옆 [전체 적용] 클릭)');
    } else {
      state.design.subtitleAnim = val;
    }
    drawCurrent();
    scheduleAutoSave();
  });
}
if ($('btnApplySubtitleAnimAll')) {
  $('btnApplySubtitleAnimAll').addEventListener('click', () => {
    const val = $('subtitleAnim')?.value || state.design.subtitleAnim || 'fade-up';
    pushHistory('자막 등장 모션 전체 적용');
    state.design.subtitleAnim = val;
    state.scenes.forEach((s) => {
      s.subtitleAnim = val;
    });
    drawCurrent();
    scheduleAutoSave();
    showToast('✅ 현재 자막 등장 모션을 모든 컷에 적용했습니다.');
  });
}

// Template Top-Left Badge Panel Controls (Req 3)
if ($('chkShowTemplateBadge')) {
  $('chkShowTemplateBadge').addEventListener('change', (e) => {
    pushHistory('템플릿 배지 표시 전환');
    state.design.showTemplateBadge = e.target.checked;
    drawCurrent();
    scheduleAutoSave();
  });
}
if ($('templateBadgeText')) {
  $('templateBadgeText').addEventListener('input', (e) => {
    state.design.templateBadgeText = e.target.value;
    drawCurrent();
    scheduleAutoSave();
  });
}
if ($('btnResetTemplateBadge')) {
  $('btnResetTemplateBadge').addEventListener('click', () => {
    pushHistory('템플릿 배지 초기화');
    state.design.showTemplateBadge = state.design.template !== 'none';
    state.design.templateBadgeText = '';
    state.design.templateBadgeOffsetX = 0;
    state.design.templateBadgeOffsetY = 0;
    state.design.templateBadgeScale = 1.0;
    if ($('chkShowTemplateBadge')) $('chkShowTemplateBadge').checked = state.design.showTemplateBadge;
    if ($('templateBadgeText')) $('templateBadgeText').value = '';
    drawCurrent();
    scheduleAutoSave();
    showToast('↺ 상단 템플릿 배지를 기본 위치·크기·문구로 되돌렸습니다.');
  });
}

// --- Progressive Contextual Micro-Sliders (Open on click/focus/change!) ---
function closeAllContextDetails(exceptKey = null) {
  document.querySelectorAll('.context-detail').forEach((el) => {
    const key = el.id.replace('detail-', '');
    if (key !== exceptKey) el.classList.add('hidden');
  });
  document.querySelectorAll('.micro-toggle').forEach((btn) => {
    if (btn.dataset.detail !== exceptKey) btn.classList.remove('open');
  });
}

function setContextDetailOpen(key, open) {
  const drawer = $(`detail-${key}`);
  const toggleBtn = document.querySelector(`.micro-toggle[data-detail="${key}"]`);
  if (!drawer) return;
  if (open) {
    closeAllContextDetails(key);
    drawer.classList.remove('hidden');
    if (toggleBtn) toggleBtn.classList.add('open');
  } else {
    drawer.classList.add('hidden');
    if (toggleBtn) toggleBtn.classList.remove('open');
  }
}

document.querySelectorAll('[data-detail-trigger]').forEach((el) => {
  const key = el.dataset.detailTrigger;
  const shouldAllowOpen = () => {
    if (key === 'subtitleAnim' && el.value === 'none') return false;
    if (key === 'transitionStyle' && el.value === 'none') return false;
    if (key === 'colorGrade' && el.value === 'original') return false;
    return true;
  };
  const openIfApplicable = () => setContextDetailOpen(key, shouldAllowOpen());
  el.addEventListener('pointerdown', openIfApplicable);
  el.addEventListener('focus', openIfApplicable);
  el.addEventListener('change', () => {
    openIfApplicable();
    scheduleAutoSave();
  });
});

document.querySelectorAll('.micro-toggle').forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.detail;
    const drawer = $(`detail-${key}`);
    if (!drawer) return;
    const isHidden = drawer.classList.contains('hidden');
    setContextDetailOpen(key, isHidden);
  });
});

if ($('subtitleOffsetY')) {
  $('subtitleOffsetY').addEventListener('input', (e) => {
    const val = Number(e.target.value) || 0;
    state.design.subtitleOffsetY = val;
    if ($('subtitleOffsetYVal')) $('subtitleOffsetYVal').textContent = `${val > 0 ? '+' : ''}${val}%`;
    drawCurrent();
    scheduleAutoSave();
  });
}
if ($('subtitleWeight')) {
  $('subtitleWeight').addEventListener('input', (e) => {
    const val = Number(e.target.value) || 600;
    state.design.subtitleWeight = val;
    const weightLabels = { 300: '300 (얇게)', 400: '400 (보통)', 500: '500 (미디엄)', 600: '600 (세미볼드)', 700: '700 (굵게)', 800: '800 (강조)', 900: '900 (극굵게)' };
    if ($('subtitleWeightVal')) $('subtitleWeightVal').textContent = weightLabels[val] || `${val}`;
    drawCurrent();
    scheduleAutoSave();
  });
}
if ($('subtitleBgOpacity')) {
  $('subtitleBgOpacity').addEventListener('input', (e) => {
    const val = Number(e.target.value);
    state.design.subtitleBgOpacity = val;
    if ($('subtitleBgOpacityVal')) $('subtitleBgOpacityVal').textContent = `${val}%`;
    drawCurrent();
    scheduleAutoSave();
  });
}
if ($('subtitleAnimSpeed')) {
  $('subtitleAnimSpeed').addEventListener('input', (e) => {
    const val = Number(e.target.value) || 1.0;
    state.design.subtitleAnimSpeed = val;
    const tag = val < 0.8 ? '느리게' : val > 1.3 ? '빠르게' : '표준';
    if ($('subtitleAnimSpeedVal')) $('subtitleAnimSpeedVal').textContent = `${val.toFixed(1)}x (${tag})`;
    drawCurrent();
    scheduleAutoSave();
  });
}
if ($('transitionDuration')) {
  $('transitionDuration').addEventListener('input', (e) => {
    const val = Number(e.target.value) || 0.42;
    state.design.transitionDuration = val;
    if ($('transitionDurationVal')) $('transitionDurationVal').textContent = `${val.toFixed(2)}초`;
    drawCurrent();
    scheduleAutoSave();
  });
}
if ($('colorGradeStrength')) {
  $('colorGradeStrength').addEventListener('input', (e) => {
    const val = Number(e.target.value);
    state.design.colorGradeStrength = val;
    if ($('colorGradeStrengthVal')) $('colorGradeStrengthVal').textContent = `${val}%`;
    drawCurrent();
    scheduleAutoSave();
  });
}
if ($('subtitleLineHeight')) {
  $('subtitleLineHeight').addEventListener('input', (e) => {
    const val = Number(e.target.value) || 1.3;
    state.design.subtitleLineHeight = val;
    if ($('subtitleLineHeightVal')) $('subtitleLineHeightVal').textContent = `${val.toFixed(2)}x`;
    drawCurrent();
    scheduleAutoSave();
  });
}

if ($('aspectRatio')) {
  $('aspectRatio').addEventListener('change', (e) => {
    pushHistory('화면 비율 변경');
    applyAspectRatio(e.target.value, true);
    const label = ASPECT_PRESETS[state.design.aspectRatio]?.label || state.design.aspectRatio;
    showToast(`📐 화면 비율이 [${label}]로 전환되었습니다!`);
  });
}
bindInput('transitionStyle', 'design', 'transitionStyle', true);
if ($('colorGrade')) bindInput('colorGrade', 'design', 'colorGrade', true);
bindInput('fontScale', 'design', 'fontScale', true);
bindInput('fontPreset', 'design', 'fontPreset', true);
bindInput('multiAnglePace', 'design', 'multiAnglePace', true);
bindInput('chkMultiAngle', 'design', 'multiAngle', true);
bindInput('chkEndBrandOnly', 'design', 'endBrandOnly', true);
bindInput('chkShowSubtitles', 'design', 'showSubtitles', true);
if ($('chkShowSubtitles')) {
  $('chkShowSubtitles').addEventListener('change', (e) => {
    const on = Boolean(e.target.checked);
    state.design.showSubtitles = on;
    if (on) {
      const cur = state.scenes.find((s) => s.id === state.selectedSceneId);
      if (cur && !cur.isEndcard) cur.showSubtitle = true;
      const allNonEndHidden = state.scenes.filter((s) => !s.isEndcard).every((s) => s.showSubtitle === false);
      if (allNonEndHidden) {
        state.scenes.forEach((s) => {
          if (!s.isEndcard) s.showSubtitle = true;
        });
      }
      // If paused right at 0.00s of a cut (where fade-up entrance alpha is 0), nudge 0.45s in so subtitle is visible immediately
      if (!state.playback.isPlaying && Array.isArray(timelineSegments)) {
        const seg = timelineSegments.find((sg) => sg.id === state.selectedSceneId) || timelineSegments[0];
        if (seg && state.playback.currentTime - seg.startSec < 0.38) {
          state.playback.currentTime = seg.startSec + Math.min(0.45, seg.dur * 0.5);
          updateTimelinePlayhead(true);
        }
      }
    }
    renderSceneTimeline();
    renderSceneInspector();
    drawCurrent();
  });
}
bindInput('chkCropWatermark', 'design', 'cropWatermark', true);
bindInput('chkShowWatermark', 'design', 'showWatermark', true);

// Bottom-right watermark cover mode & persistent Donghwa Sports PNG Logo uploader
const BRAND_LOGO_STORAGE_KEY = 'donghwa_reels_custom_logo_v1';
function loadSavedCustomLogo() {
  try {
    const savedUrl = localStorage.getItem(BRAND_LOGO_STORAGE_KEY);
    if (!savedUrl) return;
    loadImageFromDataUrl(savedUrl).then((img) => {
      state.design.customLogoDataUrl = savedUrl;
      state.design.customLogoImg = img;
      if ($('customLogoStatus')) $('customLogoStatus').textContent = '✅ 저장된 내 공식 로고가 연결되어 있습니다.';
      drawCurrent();
    }).catch(() => {});
  } catch {}
}
loadSavedCustomLogo();

if ($('cornerCoverMode')) {
  $('cornerCoverMode').addEventListener('change', (e) => {
    state.design.cornerCoverMode = e.target.value;
    if ($('customLogoUploadWrap')) {
      $('customLogoUploadWrap').style.display = e.target.value === 'custom-logo' ? 'flex' : 'none';
    }
    drawCurrent();
  });
}

if ($('inputBrandLogo')) {
  $('inputBrandLogo').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      try {
        const img = await loadImageFromDataUrl(dataUrl);
        state.design.customLogoDataUrl = dataUrl;
        state.design.customLogoImg = img;
        state.design.cornerCoverMode = 'custom-logo';
        if ($('cornerCoverMode')) $('cornerCoverMode').value = 'custom-logo';
        try { localStorage.setItem(BRAND_LOGO_STORAGE_KEY, dataUrl); } catch {}
        if ($('customLogoStatus')) $('customLogoStatus').textContent = `✅ 로고 적용 완료 (${file.name})`;
        drawCurrent();
        showToast('내 공식 로고가 우측 하단 배지 위치에 적용되었습니다!');
      } catch {
        showToast('로고 이미지를 불러오지 못했습니다.');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  });
}

// Unified Live Audio & Visual Effects Toggle Sync (works instantly even mid-playback!)
function applyAudioAndFxState() {
  const bgmOn = state.audio.enableBgm !== false;
  const sfxOn = state.audio.enableSfx !== false;
  const ttsOn = state.audio.enableTtsVoice !== false;
  const clipOn = state.audio.keepClipAudio !== false;
  const vfxOn = state.design.enableVisualFx !== false;

  if ($('chkEnableBgm')) $('chkEnableBgm').checked = bgmOn;
  if ($('chkAutoDuck')) $('chkAutoDuck').checked = state.audio.autoDuck !== false;
  if ($('chkEnableSfx')) $('chkEnableSfx').checked = sfxOn;
  if ($('chkEnableTtsVoice')) $('chkEnableTtsVoice').checked = ttsOn;
  if ($('chkKeepClipAudio')) $('chkKeepClipAudio').checked = clipOn;
  if ($('chkEnableVisualFx')) $('chkEnableVisualFx').checked = vfxOn;

  const setBtn = (id, on, onLabel, offLabel) => {
    const el = $(id);
    if (!el) return;
    el.classList.toggle('active', on);
    el.classList.toggle('muted', !on);
    el.textContent = on ? onLabel : offLabel;
  };
  setBtn('btnToggleClipAudio', clipOn, '원본음', '원본음 꺼짐');
  setBtn('btnToggleTtsVoice', ttsOn, '성우', '성우 꺼짐');
  setBtn('btnToggleSfx', sfxOn, 'SFX', 'SFX 꺼짐');
  setBtn('btnToggleBgm', bgmOn, 'BGM', 'BGM 꺼짐');
  setBtn('btnToggleVisualFx', vfxOn, '이펙트', '이펙트 꺼짐');
  if (typeof renderMultiTrackLanes === 'function') renderMultiTrackLanes();

  // Apply live to AudioEngine & currently playing video elements immediately!
  if (audioEngine.ctx) {
    audioEngine.setBgmVolume(bgmOn ? state.audio.bgmVolume / 100 : 0);
    audioEngine.setSfxVolume(sfxOn ? (state.audio.sfxVolume ?? 55) / 100 : 0);
    audioEngine.setTtsEnabled(ttsOn);
    audioEngine.setClipAudioEnabled(clipOn);
  }
  const activeInfo = getSceneAtTime(state.scenes, state.playback.currentTime);
  for (const a of state.assets) {
    if (a.type === 'video' && a.videoEl) {
      const isCur = activeInfo && activeInfo.scene.assetId === a.id && state.playback.isPlaying;
      a.videoEl.muted = !(isCur && clipOn);
    }
  }
  drawCurrent();
}

function wireTogglePair(chkId, btnId, section, key, labelName) {
  const onChange = (nextVal) => {
    state[section][key] = nextVal;
    applyAudioAndFxState();
    showToast(nextVal ? `✅ ${labelName} 켜짐` : `🔇 ${labelName} 제거됨`);
  };
  if ($(chkId)) $(chkId).addEventListener('change', (e) => onChange(e.target.checked));
  if ($(btnId)) $(btnId).addEventListener('click', () => onChange(!(state[section][key] !== false)));
}

wireTogglePair('chkKeepClipAudio', 'btnToggleClipAudio', 'audio', 'keepClipAudio', '영상 원본 소리(전체)');
wireTogglePair('chkEnableTtsVoice', 'btnToggleTtsVoice', 'audio', 'enableTtsVoice', 'AI 성우(TTS)');
wireTogglePair('chkEnableSfx', 'btnToggleSfx', 'audio', 'enableSfx', '사운드 이펙트(SFX)');
wireTogglePair('chkEnableBgm', 'btnToggleBgm', 'audio', 'enableBgm', 'BGM');
wireTogglePair('chkEnableVisualFx', 'btnToggleVisualFx', 'design', 'enableVisualFx', '화면 시각 이펙트');

if ($('btnClearTtsVoice')) {
  $('btnClearTtsVoice').addEventListener('click', () => {
    audioEngine.clearVoice();
    state.scenes.forEach((s) => { s._voiceClip = null; });
    state.audio.enableTtsVoice = false;
    if ($('voiceStatus')) $('voiceStatus').textContent = 'AI 성우 삭제됨';
    applyAudioAndFxState();
    showToast('🗑️ AI 성우 음성이 완전히 삭제되었습니다.');
  });
}

// Dynamic Category-Adaptive Iconic Brand & Directing Presets (36 presets across all 9 categories!)
const CATEGORY_BRAND_PRESETS = {
  'travel-vlog': [
    { id: 'kodak-film', label: '🎞️ 코닥 필름 브이로그', desc: '따뜻한 필름 색감 · 로파이 · 페이드', template: 'youtube-vlog', accent: '#f5d08a', font: 'gowun-batang', subStyle: 'editorial', anim: 'fade-up', tr: 'fade', grade: 'gold-warm', bgm: 'vlog-lofi', vol: 34 },
    { id: 'natgeo-docu', label: '🌍 네셔널지오그래픽', desc: '시네마틱 다큐 · 딥 톤 · 웅장한 연출', template: 'cinema-film', accent: '#facc15', font: 'noto-sans', subStyle: 'cinema-box', anim: 'fade-up', tr: 'dip-black', grade: 'cinema-teal', bgm: 'luxury', vol: 30 },
    { id: 'kinfolk-mag', label: '📖 킨포크 감성 매거진', desc: '미니멀 여백 · 명조 타이틀 · 잔잔함', template: 'clean-lookbook', accent: '#e7d5b8', font: 'noto-serif', subStyle: 'editorial', anim: 'fade-up', tr: 'fade', grade: 'clean', bgm: 'chanel-minimal', vol: 26 },
    { id: 'a24-cinema', label: '🎬 A24 시네마틱 무드', desc: '영화 같은 색감 · 슬로우 돌리 · 감성', template: 'cinema-film', accent: '#f8fafc', font: 'song-myung', subStyle: 'editorial', anim: 'fade-up', tr: 'fade', grade: 'moody-dark', bgm: 'vlog-lofi', vol: 32 },
  ],
  'food-cafe': [
    { id: 'bluebottle', label: '☕ 블루보틀 미니멀', desc: '깨끗한 카페 톤 · 어쿠스틱 · 감성 자막', template: 'clean-lookbook', accent: '#7dd3fc', font: 'sunflower', subStyle: 'editorial', anim: 'fade-up', tr: 'fade', grade: 'clean', bgm: 'cafe-bossa', vol: 32 },
    { id: 'michelin', label: '🍽️ 미슐랭 다큐 톤', desc: '고급 레스토랑 · 딥 골드 · 시네마 컷', template: 'luxury-dark', accent: '#d4af37', font: 'noto-serif', subStyle: 'editorial', anim: 'fade-up', tr: 'dip-black', grade: 'gold-warm', bgm: 'chanel-minimal', vol: 28 },
    { id: 'seongsu-reels', label: '🥐 성수동 핫플 릴스', desc: '따뜻한 식욕 컬러 · 글래스 카드 · 팝업', template: 'food-menu', accent: '#fb923c', font: 'modern-trend', subStyle: 'glass-pill', anim: 'pop', tr: 'zoom', grade: 'gold-warm', bgm: 'cafe-bossa', vol: 36 },
    { id: 'mukbang-pop', label: '🔥 먹방 임팩트 쇼츠', desc: '선명한 색감 · 굵은 외곽선 · 빠른 전환', template: 'food-menu', accent: '#facc15', font: 'sport-impact', subStyle: 'bold-stroke', anim: 'pop', tr: 'whip-blur', grade: 'vivid', bgm: 'pet-bouncy', vol: 38 },
  ],
  'baby-family': [
    { id: 'ghibli-warm', label: '🧸 지브리 따뜻한 동화', desc: '포근한 파스텔 · 마림바 · 손글씨 감성', template: 'cute-diary', accent: '#fbbf24', font: 'gamja-flower', subStyle: 'glass-pill', anim: 'fade-up', tr: 'fade', grade: 'gold-warm', bgm: 'cute-marimba', vol: 32 },
    { id: 'polaroid-diary', label: '📷 폴라로이드 성장일기', desc: '추억 필름 톤 · 따뜻한 명조 · 잔잔함', template: 'youtube-vlog', accent: '#fde68a', font: 'nanum-myeongjo', subStyle: 'editorial', anim: 'fade-up', tr: 'fade', grade: 'gold-warm', bgm: 'vlog-lofi', vol: 30 },
    { id: 'kinfolk-family', label: '☀️ 킨포크 패밀리 룩북', desc: '화사한 데이라이트 · 깔끔 미니멀 자막', template: 'clean-lookbook', accent: '#fb7185', font: 'soft-friendly', subStyle: 'editorial', anim: 'fade-up', tr: 'fade', grade: 'clean', bgm: 'cute-marimba', vol: 28 },
    { id: 'kids-pop', label: '🎈 키즈 팝 발랄 숏폼', desc: '통통 튀는 폰트 · 탄력 팝업 · 밝은 색감', template: 'cute-diary', accent: '#f472b6', font: 'bagel-fat', subStyle: 'bold-stroke', anim: 'pop', tr: 'zoom', grade: 'vivid', bgm: 'pet-bouncy', vol: 36 },
  ],
  'pet-animal': [
    { id: 'cat-butler', label: '🐾 냥집사 감성 브이로그', desc: '포근한 햇살 · 톡톡 피치카토 · 주아체', template: 'pet-bubble', accent: '#fbbf24', font: 'soft-friendly', subStyle: 'glass-pill', anim: 'pop', tr: 'fade', grade: 'gold-warm', bgm: 'pet-bouncy', vol: 32 },
    { id: 'pixar-cute', label: '🎬 픽사 3D 귀염 톤', desc: '생동감 컬러 · 손글씨 개구체 · 팝업', template: 'pet-bubble', accent: '#f472b6', font: 'gaegu', subStyle: 'bold-stroke', anim: 'pop', tr: 'zoom', grade: 'vivid', bgm: 'cute-marimba', vol: 34 },
    { id: 'pet-meme', label: '⚡ 숏폼 밈 톡톡 예능', desc: '굵은 예능 자막 · 빠른 컷 · 시선강탈', template: 'pet-bubble', accent: '#fde047', font: 'sport-impact', subStyle: 'bold-stroke', anim: 'pop', tr: 'whip-blur', grade: 'vivid', bgm: 'pet-bouncy', vol: 38 },
    { id: 'pet-healing', label: '🌿 힐링 숲속 펫 필름', desc: '잔잔한 로파이 · 담백한 돋움 · 감성', template: 'youtube-vlog', accent: '#86efac', font: 'gowun-dodum', subStyle: 'editorial', anim: 'fade-up', tr: 'fade', grade: 'clean', bgm: 'vlog-lofi', vol: 28 },
  ],
  'beauty-ootd': [
    { id: 'chanel', label: '🖤 샤넬 · 디올 럭셔리 CF', desc: '다크 옵시디언 · 샴페인 골드 · 피아노', template: 'luxury-dark', accent: '#d4af37', font: 'noto-serif', subStyle: 'editorial', anim: 'fade-up', tr: 'fade', grade: 'moody-dark', bgm: 'chanel-minimal', vol: 28 },
    { id: 'vogue-edit', label: '💄 보그(VOGUE) 화보', desc: '하이패션 매거진 · 에디토리얼 · 신스', template: 'clean-lookbook', accent: '#f43f5e', font: 'ibm-plex', subStyle: 'editorial', anim: 'slide-left', tr: 'whip-blur', grade: 'clean', bgm: 'lookbook', vol: 34 },
    { id: 'tamburins', label: '✨ 탬버린즈 미니멀', desc: '절제된 화이트 여백 · 고급 감성 무드', template: 'cinema-film', accent: '#f8fafc', font: 'gowun-batang', subStyle: 'editorial', anim: 'fade-up', tr: 'fade', grade: 'clean', bgm: 'chanel-minimal', vol: 26 },
    { id: 'pinterest-ootd', label: '🌷 핀터레스트 데일리룩', desc: '화사한 파스텔 · 글래스 카드 · 트렌디', template: 'clean-lookbook', accent: '#f472b6', font: 'modern-trend', subStyle: 'glass-pill', anim: 'pop', tr: 'zoom', grade: 'gold-warm', bgm: 'lookbook', vol: 34 },
  ],
  'info-review': [
    { id: 'apple', label: '✨ 애플 키노트 미니멀', desc: '군더더기 없는 깔끔 타이포 · 신뢰감', template: 'clean-lookbook', accent: '#38bdf8', font: 'modern-trend', subStyle: 'editorial', anim: 'fade-up', tr: 'fade', grade: 'clean', bgm: 'info-clean', vol: 26 },
    { id: 'tech-review', label: '🔍 잇섭 스타일 테크 리뷰', desc: '선명한 좌측 바 자막 · 빠른 정보 전달', template: 'longform-docu', accent: '#22d3ee', font: 'noto-sans', subStyle: 'neon-bar', anim: 'slide-left', tr: 'zoom', grade: 'clean', bgm: 'info-clean', vol: 30 },
    { id: 'fact-check', label: '⚡ 1분 꿀팁 임팩트', desc: '고대비 옐로우 강조 · 핵심 집중 컷', template: 'flash-promo', accent: '#facc15', font: 'bold-poster', subStyle: 'bold-stroke', anim: 'pop', tr: 'whip-blur', grade: 'vivid', bgm: 'energy', vol: 32 },
    { id: 'clean-guide', label: '📘 카드뉴스형 정리 톤', desc: '반투명 자막 카드 · 차분한 설명 무드', template: 'youtube-vlog', accent: '#60a5fa', font: 'nanum-gothic', subStyle: 'glass-pill', anim: 'fade-up', tr: 'fade', grade: 'clean', bgm: 'info-clean', vol: 28 },
  ],
  'fitness-diet': [
    { id: 'nike', label: '⚡ 나이키 다크 퍼포먼스', desc: '강렬한 딥 펄스 · 고속 휩 팬 · 굵은 타이틀', template: 'luxury-dark', accent: '#e2e8f0', font: 'sport-impact', subStyle: 'bold-stroke', anim: 'pop', tr: 'whip-blur', grade: 'moody-dark', bgm: 'nike-dark', vol: 38 },
    { id: 'lululemon', label: '🧘 룰루레몬 웰니스 톤', desc: '깨끗한 데이라이트 · 미니멀 필라테스', template: 'clean-lookbook', accent: '#34d399', font: 'modern-trend', subStyle: 'editorial', anim: 'fade-up', tr: 'fade', grade: 'clean', bgm: 'lookbook', vol: 30 },
    { id: 'crossfit-energy', label: '🔥 오운완 에너지 부스트', desc: '네온 라임 포인트 · 126BPM 에너지 비트', template: 'dynamic-sport', accent: '#c8ff00', font: 'bold-poster', subStyle: 'neon-bar', anim: 'pop', tr: 'zoom', grade: 'vivid', bgm: 'energy', vol: 40 },
    { id: 'diet-routine', label: '🥗 건강한 식단 브이로그', desc: '화사한 아침 햇살 · 깔끔한 루틴 자막', template: 'food-menu', accent: '#4ade80', font: 'sunflower', subStyle: 'glass-pill', anim: 'fade-up', tr: 'fade', grade: 'clean', bgm: 'cafe-bossa', vol: 32 },
  ],
  'commerce-ad': [
    { id: 'apple', label: '✨ 애플 미니멀 오브제', desc: '제품 본질 강조 · 화이트 타이포 · 고급', template: 'luxury-dark', accent: '#ffffff', font: 'modern-trend', subStyle: 'editorial', anim: 'fade-up', tr: 'fade', grade: 'clean', bgm: 'luxury', vol: 26 },
    { id: 'chanel', label: '🖤 샤넬 · 디올 럭셔리 CF', desc: '샴페인 골드 · 미니멀 피아노 · 명품 무드', template: 'luxury-dark', accent: '#d4af37', font: 'noto-serif', subStyle: 'editorial', anim: 'fade-up', tr: 'fade', grade: 'moody-dark', bgm: 'chanel-minimal', vol: 28 },
    { id: 'coupang-hot', label: '🔥 쿠팡 · 스마트스토어 특가', desc: '구매 전환 극대화 · 굵은 가격 강조 자막', template: 'flash-promo', accent: '#facc15', font: 'sport-impact', subStyle: 'bold-stroke', anim: 'pop', tr: 'zoom', grade: 'vivid', bgm: 'energy', vol: 36 },
    { id: 'today-house', label: '🏡 오늘의집 감성 리빙', desc: '따뜻한 홈리빙 톤 · 부드러운 어쿠스틱', template: 'clean-lookbook', accent: '#f59e0b', font: 'gowun-dodum', subStyle: 'glass-pill', anim: 'fade-up', tr: 'fade', grade: 'gold-warm', bgm: 'cafe-bossa', vol: 32 },
  ],
  'longform-youtube': [
    { id: 'ebs-docu', label: '🎬 시네마 다큐멘터리', desc: '16:9 하단 영화 자막 바 · 차분한 몰입', template: 'longform-docu', accent: '#f5d08a', font: 'noto-sans', subStyle: 'cinema-box', anim: 'fade-up', tr: 'dip-black', grade: 'cinema-teal', bgm: 'luxury', vol: 24 },
    { id: 'youtube-vlog-pro', label: '📹 감성 유튜브 브이로그', desc: '따뜻한 로파이 · 담백한 에세이 톤', template: 'youtube-vlog', accent: '#fde68a', font: 'gowun-dodum', subStyle: 'editorial', anim: 'fade-up', tr: 'fade', grade: 'gold-warm', bgm: 'vlog-lofi', vol: 28 },
    { id: 'lecture-clean', label: '🎓 강의 · 정보 전달 프로', desc: '선명한 포인트 바 · 고가독성 산세리프', template: 'longform-docu', accent: '#38bdf8', font: 'ibm-plex', subStyle: 'neon-bar', anim: 'slide-left', tr: 'fade', grade: 'clean', bgm: 'info-clean', vol: 22 },
    { id: 'variety-show', label: '⚡ 유튜브 예능 임팩트', desc: '굵은 외곽선 자막 · 빠른 리듬 · 팝업', template: 'dynamic-sport', accent: '#facc15', font: 'sport-impact', subStyle: 'bold-stroke', anim: 'pop', tr: 'whip-blur', grade: 'vivid', bgm: 'pet-bouncy', vol: 30 },
  ],
};

let showAllBrandPresets = false;

function applyBrandPresetConfig(p) {
  if (!p) return;
  pushHistory(`연출 프리셋: ${p.label}`);
  state.design.template = p.template || 'youtube-vlog';
  state.design.accentColor = p.accent || '#f5d08a';
  if (p.font) state.design.fontPreset = p.font;
  state.design.subtitleStyle = p.subStyle || 'editorial';
  state.design.subtitleAnim = p.anim || 'fade-up';
  state.design.transitionStyle = p.tr || 'fade';
  if (p.grade) state.design.colorGrade = p.grade;
  state.design.showSubtitles = true;
  if (p.bgm) state.audio.bgmPreset = p.bgm;
  if (p.vol != null) state.audio.bgmVolume = p.vol;
  syncAllControlsFromState();
  applyAudioAndFxState();
  drawCurrent();
  showToast(`${p.label} 연출 프리셋 적용 완료! (${p.desc})`);
}

function renderCategoryBrandPresets() {
  const grid = $('brandPresetGrid');
  if (!grid) return;
  const topic = getTopicById(state.topicId) || CREATOR_TOPICS[0];
  if ($('brandPresetHeading')) {
    $('brandPresetHeading').textContent = showAllBrandPresets
      ? '🏆 전체 카테고리 유명 연출 프리셋 (1클릭)'
      : `🏆 [${topic.name}] 맞춤 연출 프리셋 (1클릭)`;
  }
  const list = showAllBrandPresets
    ? Object.values(CATEGORY_BRAND_PRESETS).flat().filter((v, i, arr) => arr.findIndex((x) => x.id === v.id) === i).slice(0, 12)
    : (CATEGORY_BRAND_PRESETS[state.topicId] || CATEGORY_BRAND_PRESETS['commerce-ad']);

  grid.innerHTML = '';
  list.forEach((p) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'brand-preset-card-btn';
    btn.innerHTML = `<strong>${p.label}</strong><span>${p.desc}</span>`;
    btn.addEventListener('click', () => applyBrandPresetConfig(p));
    grid.appendChild(btn);
  });
}

$('btnToggleAllBrandPresets')?.addEventListener('click', () => {
  showAllBrandPresets = !showAllBrandPresets;
  if ($('btnToggleAllBrandPresets')) {
    $('btnToggleAllBrandPresets').textContent = showAllBrandPresets ? '내 카테고리만' : '전체 보기';
  }
  renderCategoryBrandPresets();
});

// 1-Click Dynamic Living Video Motion Across ALL Photo Cuts (Fixes "Static Screenshot" feel!)
$('btnDynamicPhotoMotionAll')?.addEventListener('click', () => {
  if (!state.scenes.length) {
    showToast('먼저 사진이나 영상을 올려주세요!');
    return;
  }
  pushHistory('사진 전체 시네마 움직임 모션 입히기');
  const motionCycle = ['slow-dolly-in', 'pan-right', 'luxury-reveal', 'pan-left', 'zoom-in', 'zoom-out'];
  const transCycle = ['fade', 'zoom', 'fade', 'slide'];
  let updated = 0;
  state.scenes.forEach((sc, idx) => {
    const asset = state.assets.find((a) => a.id === sc.assetId);
    if (!asset || asset.type !== 'video') {
      sc.motion = motionCycle[idx % motionCycle.length];
      sc.transition = idx === 0 ? 'none' : transCycle[idx % transCycle.length];
      updated++;
    }
  });
  state.design.transitionStyle = 'fade';
  renderSceneTimeline();
  renderSceneInspector();
  drawCurrent();
  showToast(`🎞️ 사진 ${updated}장에 줌인·패닝·리빌 시네마 카메라 움직임과 전환을 입혔습니다! ▶ 재생으로 확인해 보세요.`, 4800, { label: '되돌리기', onClick: undoHistory });
});

// --- Multi-Brand Kit Manager (Save / Apply / Delete in localStorage) ---
const BRAND_KITS_STORAGE_KEY = 'donghwa_reels_brand_kits_v1';
const BUILTIN_BRAND_KITS = [
  {
    id: 'builtin_vlog_warm',
    builtin: true,
    name: '감성 여행 · 브이로그 필름',
    desc: '따뜻한 Lo-Fi · 로고 없음 · 에디토리얼 자막',
    design: {
      template: 'youtube-vlog',
      accentColor: '#f5d08a',
      fontPreset: 'modern-trend',
      subtitleStyle: 'editorial',
      subtitlePos: 'bottom',
      subtitleAnim: 'fade-up',
      subtitleOffsetY: 0,
      transitionStyle: 'fade',
      colorGrade: 'gold-warm',
      cornerCoverMode: 'none',
      endBrandOnly: false,
      showSubtitles: true,
    },
    audio: { bgmPreset: 'vlog-lofi', bgmVolume: 34 },
  },
  {
    id: 'builtin_cute_daily',
    builtin: true,
    name: '아기 · 반려동물 포근한 일상',
    desc: '마림바 음악 · 둥근 폰트 · 팝업 자막',
    design: {
      template: 'clean-lookbook',
      accentColor: '#fbbf24',
      fontPreset: 'soft-friendly',
      subtitleStyle: 'glass-pill',
      subtitlePos: 'bottom',
      subtitleAnim: 'pop',
      subtitleOffsetY: 0,
      transitionStyle: 'fade',
      colorGrade: 'gold-warm',
      cornerCoverMode: 'none',
      endBrandOnly: false,
      showSubtitles: true,
    },
    audio: { bgmPreset: 'cute-marimba', bgmVolume: 32 },
  },
  {
    id: 'builtin_commerce_promo',
    builtin: true,
    name: '쇼핑몰 · 특가 세일 광고',
    desc: '구매전환 특가 · 임팩트 자막 · 고속 전환',
    design: {
      template: 'flash-promo',
      accentColor: '#FACC15',
      fontPreset: 'bold-poster',
      subtitleStyle: 'bold-stroke',
      subtitlePos: 'center',
      subtitleAnim: 'pop',
      subtitleOffsetY: 0,
      transitionStyle: 'whip-blur',
      colorGrade: 'original',
      cornerCoverMode: 'none',
      endBrandOnly: false,
      showSubtitles: true,
    },
    audio: { bgmPreset: 'energy', bgmVolume: 36 },
  },
];

function loadCustomBrandKits() {
  try {
    const raw = JSON.parse(localStorage.getItem(BRAND_KITS_STORAGE_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function saveCustomBrandKits(kits) {
  try {
    localStorage.setItem(BRAND_KITS_STORAGE_KEY, JSON.stringify(kits));
  } catch {}
}

const HIDDEN_BUILTIN_KITS_KEY = 'chalkip_hidden_builtin_kits_v1';

function loadHiddenBuiltinKitIds() {
  try {
    const arr = JSON.parse(localStorage.getItem(HIDDEN_BUILTIN_KITS_KEY) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function saveHiddenBuiltinKitIds(ids) {
  try {
    localStorage.setItem(HIDDEN_BUILTIN_KITS_KEY, JSON.stringify(ids));
  } catch {}
}

function renderBrandKitList() {
  const wrap = $('brandKitList');
  if (!wrap) return;
  wrap.innerHTML = '';
  const hiddenBuiltins = loadHiddenBuiltinKitIds();
  const visibleBuiltins = BUILTIN_BRAND_KITS.filter((k) => !hiddenBuiltins.includes(k.id));
  const allKits = [...visibleBuiltins, ...loadCustomBrandKits()];

  if (!allKits.length) {
    const emptyDiv = document.createElement('div');
    emptyDiv.className = 'hint';
    emptyDiv.style.margin = '4px 0';
    emptyDiv.textContent = '저장된 브랜드 키트가 없습니다. 아래에서 나만의 키트를 저장해 보세요.';
    wrap.appendChild(emptyDiv);
  }

  allKits.forEach((kit) => {
    const row = document.createElement('div');
    row.className = 'brand-kit-item';
    row.innerHTML = `
      <button type="button" class="brand-kit-apply" title="클릭해서 이 브랜드 키트 스타일 즉시 적용">
        <span class="brand-kit-dot"></span>
        <span class="brand-kit-label"><span class="brand-kit-name"></span><span class="brand-kit-sub"></span></span>
      </button>
      <button type="button" class="btn btn-ghost btn-xs brand-kit-del" title="이 브랜드 키트 삭제">✕</button>
    `;
    const dotEl = row.querySelector('.brand-kit-dot');
    if (dotEl) dotEl.style.background = sanitizeCssColor(kit.design?.accentColor, '#D4AF37');
    const nameEl = row.querySelector('.brand-kit-name');
    if (nameEl) nameEl.textContent = String(kit.name || '');
    const subEl = row.querySelector('.brand-kit-sub');
    if (subEl) subEl.textContent = String(kit.desc || '사용자 저장 키트');
    row.querySelector('.brand-kit-apply').addEventListener('click', () => {
      pushHistory(`브랜드 키트(${kit.name})`);
      Object.assign(state.design, kit.design || {});
      if (kit.design?.subtitleStyle && ['glass-pill', 'neon-bar', 'cinema-box'].includes(kit.design.subtitleStyle)) {
        state.design.subtitleBoxEnabled = true;
        state.design.subtitleBoxShape =
          kit.design.subtitleStyle === 'glass-pill'
            ? 'full-pill'
            : kit.design.subtitleStyle === 'neon-bar'
            ? 'point-bar'
            : 'rounded';
      }
      if (kit.audio) Object.assign(state.audio, kit.audio);
      if (kit.brandName) state.settings.brandName = kit.brandName;
      if (kit.igHandle) state.settings.igHandle = kit.igHandle;
      syncAllControlsFromState();
      applyAudioAndFxState();
      drawCurrent();
      showToast(`🏷️ [${kit.name}] 브랜드 키트가 적용되었습니다!`);
    });
    const delBtn = row.querySelector('.brand-kit-del');
    if (delBtn) {
      delBtn.addEventListener('click', () => {
        if (kit.builtin) {
          const nextHidden = [...new Set([...loadHiddenBuiltinKitIds(), kit.id])];
          saveHiddenBuiltinKitIds(nextHidden);
        } else {
          const next = loadCustomBrandKits().filter((k) => k.id !== kit.id);
          saveCustomBrandKits(next);
        }
        renderBrandKitList();
        showToast(`🗑️ [${kit.name}] 키트를 목록에서 삭제했습니다.`);
      });
    }
    wrap.appendChild(row);
  });

  if (hiddenBuiltins.length > 0) {
    const restoreBtn = document.createElement('button');
    restoreBtn.type = 'button';
    restoreBtn.className = 'flow-mini-link';
    restoreBtn.style.alignSelf = 'flex-end';
    restoreBtn.style.marginTop = '4px';
    restoreBtn.textContent = `↻ 숨긴 기본 예시 복원 (${hiddenBuiltins.length})`;
    restoreBtn.addEventListener('click', () => {
      saveHiddenBuiltinKitIds([]);
      renderBrandKitList();
      showToast('기본 브랜드 키트 예시를 다시 복원했습니다.');
    });
    wrap.appendChild(restoreBtn);
  }
}

if ($('btnSaveBrandKit')) {
  $('btnSaveBrandKit').addEventListener('click', () => {
    const nameInput = $('brandKitName');
    const name = (nameInput?.value || '').trim() || `${state.settings.brandName || '내 브랜드'} 키트 #${loadCustomBrandKits().length + 1}`;
    const subStyleKor = {
      auto: '기본 자막',
      editorial: '미니멀',
      'glass-pill': '반투명 카드',
      'bold-stroke': '굵은 외곽선',
      'neon-bar': '포인트 바',
      'cinema-box': '시네마 바',
    }[state.design.subtitleStyle || 'auto'] || '기본 자막';
    const transKor = {
      fade: '겹침 전환',
      'whip-blur': '빠른 넘김',
      'dip-black': '어두워짐',
      flash: '플래시',
      zoom: '줌 전환',
      slide: '밀어내기',
      none: '하드 컷',
    }[state.design.transitionStyle || 'fade'] || '겹침 전환';
    const newKit = {
      id: `kit_${Date.now()}`,
      builtin: false,
      name,
      desc: `${state.design.aspectRatio || '9:16'} · ${subStyleKor} · ${transKor}`,
      brandName: state.settings.brandName,
      igHandle: state.settings.igHandle,
      design: {
        aspectRatio: state.design.aspectRatio,
        template: state.design.template,
        accentColor: state.design.accentColor,
        fontPreset: state.design.fontPreset,
        fontScale: state.design.fontScale,
        subtitleStyle: state.design.subtitleStyle,
        subtitlePos: state.design.subtitlePos,
        subtitleAnim: state.design.subtitleAnim,
        subtitleOffsetY: state.design.subtitleOffsetY,
        transitionStyle: state.design.transitionStyle,
        colorGrade: state.design.colorGrade,
        cornerCoverMode: state.design.cornerCoverMode,
        showSubtitles: state.design.showSubtitles,
      },
      audio: {
        bgmPreset: state.audio.bgmPreset,
        bgmVolume: state.audio.bgmVolume,
        autoDuck: state.audio.autoDuck,
      },
    };
    const next = [...loadCustomBrandKits(), newKit];
    saveCustomBrandKits(next);
    if (nameInput) nameInput.value = '';
    renderBrandKitList();
    showToast(`💾 [${name}] 브랜드 키트가 영구 저장되었습니다!`);
  });
}
renderBrandKitList();
bindInput('chkShowProgress', 'design', 'showProgress', true);
bindInput('chkBlurBg', 'design', 'blurBg', true);
bindInput('chkPreserveProduct', 'design', 'preserveProduct', true);

// Category-Separated Template Filter Tabs & Template Cards
const TOPIC_TO_TPL_CAT = {
  'travel-vlog': 'vlog',
  'food-cafe': 'food',
  'baby-family': 'cute',
  'pet-animal': 'cute',
  'beauty-ootd': 'beauty',
  'info-review': 'info',
  'longform-youtube': 'info',
  'fitness-diet': 'commerce',
  'commerce-ad': 'commerce',
};

function filterTemplatesByCategory(catKey = 'all') {
  const activeCat = catKey || 'all';
  document.querySelectorAll('.template-cat-btn').forEach((btn) => {
    const isMatch = btn.dataset.tplCat === activeCat;
    btn.classList.toggle('active', isMatch);
    btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
  });
  let visibleCount = 0;
  document.querySelectorAll('.template-card').forEach((card) => {
    const cats = (card.dataset.categories || '').split(',').map((s) => s.trim());
    const show = activeCat === 'all' || cats.includes(activeCat);
    card.classList.toggle('cat-hidden', !show);
    if (show) visibleCount++;
  });
  if ($('templateCatCountPill')) {
    $('templateCatCountPill').textContent = `${visibleCount}종`;
  }
}

document.querySelectorAll('.template-cat-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    filterTemplatesByCategory(btn.dataset.tplCat || 'all');
  });
});

// Template Cards
document.querySelectorAll('.template-card').forEach((card) => {
  card.addEventListener('click', () => {
    const tpl = card.dataset.template;
    if (!FREE_TEMPLATES.has(tpl) && !requireProFeature('프리미엄 타겟 템플릿')) return;
    pushHistory('템플릿 변경');
    document.querySelectorAll('.template-card').forEach((c) => c.classList.remove('active'));
    card.classList.add('active');
    state.design.template = tpl;
    if (tpl === 'none') {
      state.design.showTemplateBadge = false;
    } else {
      state.design.showTemplateBadge = true;
    }
    if ($('chkShowTemplateBadge')) $('chkShowTemplateBadge').checked = state.design.showTemplateBadge;
    // Smart accent defaults per template (preserve user's subtitle toggle!)
    if (tpl === 'luxury-dark') {
      state.design.accentColor = '#D4AF37';
      $('accentColor').value = '#D4AF37';
      state.design.transitionStyle = 'fade';
      $('transitionStyle').value = 'fade';
    } else if (tpl === 'flash-promo') {
      state.design.accentColor = '#FACC15';
      $('accentColor').value = '#FACC15';
    } else if (tpl === 'dynamic-sport') {
      state.design.accentColor = '#C8FF00';
      $('accentColor').value = '#C8FF00';
    } else if (tpl === 'clean-lookbook') {
      state.design.accentColor = '#E2E8F0';
      $('accentColor').value = '#E2E8F0';
    } else if (tpl === 'youtube-vlog') {
      state.design.accentColor = '#FDE68A';
      $('accentColor').value = '#FDE68A';
    } else if (tpl === 'cinema-film') {
      state.design.accentColor = '#F5E0AC';
      $('accentColor').value = '#F5E0AC';
    } else if (tpl === 'food-menu') {
      state.design.accentColor = '#FBBF24';
      $('accentColor').value = '#FBBF24';
    } else if (tpl === 'cute-diary') {
      state.design.accentColor = '#F9A8D4';
      $('accentColor').value = '#F9A8D4';
    } else if (tpl === 'pet-bubble') {
      state.design.accentColor = '#FB923C';
      $('accentColor').value = '#FB923C';
    } else if (tpl === 'longform-docu') {
      state.design.accentColor = '#60A5FA';
      $('accentColor').value = '#60A5FA';
    } else if (tpl === 'beauty-editorial') {
      state.design.accentColor = '#F4C2C2';
      $('accentColor').value = '#F4C2C2';
    } else if (tpl === 'review-fact') {
      state.design.accentColor = '#38BDF8';
      $('accentColor').value = '#38BDF8';
    } else if (tpl === 'edu-pro') {
      state.design.accentColor = '#22D3EE';
      $('accentColor').value = '#22D3EE';
    }
    drawCurrent();
  });
});

// Dedicated Per-Scene Subtitle Add / Remove / Clear Buttons
if ($('chkShowSubtitles')) {
  $('chkShowSubtitles').addEventListener('change', () => {
    renderSceneInspector();
  });
}
if ($('btnToggleLinkSubtitlePrev')) {
  $('btnToggleLinkSubtitlePrev').addEventListener('click', () => {
    const idx = state.scenes.findIndex((s) => s.id === state.selectedSceneId);
    if (idx <= 0) {
      showToast('첫 번째 컷에는 앞 컷이 없습니다. 2번째 이후 컷에서 사용해 주세요.');
      return;
    }
    const sc = state.scenes[idx];
    pushHistory('앞 컷 자막 유지 전환');
    sc.linkSubtitlePrev = !sc.linkSubtitlePrev;
    renderSceneTimeline();
    renderSceneInspector();
    drawCurrent();
    scheduleAutoSave();
    showToast(
      sc.linkSubtitlePrev
        ? '🔗 이 컷이 앞 컷의 자막을 끊김·재등장 모션 없이 그대로 이어받습니다.'
        : '앞 컷 자막 연결을 해제했습니다.'
    );
  });
}

if ($('btnAddSubtitle')) {
  $('btnAddSubtitle').addEventListener('click', () => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene) return;
    pushHistory('자막 넣기');
    state.design.showSubtitles = true;
    if ($('chkShowSubtitles')) $('chkShowSubtitles').checked = true;
    scene.showSubtitle = true;
    if (!String(scene.headline || '').trim()) {
      scene.headline = scene._savedHeadline || '여기에 [자막]을 입력하세요';
      if (!scene.subtext && scene._savedSubtext) scene.subtext = scene._savedSubtext;
    }
    renderSceneInspector();
    renderSceneTimeline();
    drawCurrent();
    scheduleAutoSave();
    if ($('sceneHeadline')) {
      $('sceneHeadline').focus();
      $('sceneHeadline').select();
    }
    showToast('＋ 이 컷에 자막을 넣었습니다!', 2000);
  });
}

if ($('btnRemoveSubtitle')) {
  $('btnRemoveSubtitle').addEventListener('click', () => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene) return;
    pushHistory('이 컷 자막 빼기');
    if (scene.headline) scene._savedHeadline = scene.headline;
    if (scene.subtext) scene._savedSubtext = scene.subtext;
    scene.showSubtitle = false;
    renderSceneInspector();
    renderSceneTimeline();
    drawCurrent();
    scheduleAutoSave();
    showToast('− 현재 컷에서 자막을 뺐습니다. ([＋ 자막 넣기]로 언제든 복원)', 2600);
  });
}

if ($('btnClearSubtitleText')) {
  $('btnClearSubtitleText').addEventListener('click', () => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene) return;
    pushHistory('자막 글자 비우기');
    scene.headline = '';
    scene.subtext = '';
    if (Array.isArray(scene.subCues)) scene.subCues = [];
    renderSceneInspector();
    renderSceneTimeline();
    drawCurrent();
    scheduleAutoSave();
    showToast('이 컷의 자막 글자를 모두 지웠습니다.', 2000);
  });
}

// Safe Zone Toggle
// Safe Zone Guide Selector (Off / Instagram Reels / YouTube Shorts)
if ($('safeZoneMode')) {
  $('safeZoneMode').addEventListener('change', (e) => {
    const mode = e.target.value;
    const ov = $('safeZoneOverlay');
    if (!ov) return;
    ov.classList.toggle('hidden', mode === 'off');
    ov.classList.toggle('shorts-mode', mode === 'shorts');
    const topEl = ov.querySelector('.sz-top');
    const botEl = ov.querySelector('.sz-bottom');
    if (mode === 'shorts') {
      if (topEl) topEl.textContent = '유튜브 쇼츠 상단 UI 영역';
      if (botEl) botEl.textContent = '쇼츠 채널명 · 제목 · 사운드 영역 (자막 회피 권장)';
    } else {
      if (topEl) topEl.textContent = '릴스 상단 UI 영역';
      if (botEl) botEl.textContent = '계정명 · 캡션 · 오디오 영역 (자막 회피 권장)';
    }
  });
}

// Collapsible Left / Right Side Panels for Narrow & Side-by-Side Viewports
if ($('btnToggleLeftPanel')) {
  $('btnToggleLeftPanel').addEventListener('click', () => {
    const ws = document.querySelector('.workspace');
    if (!ws) return;
    const hidden = ws.classList.toggle('hide-left');
    $('btnToggleLeftPanel').classList.toggle('btn-accent', hidden);
    $('btnToggleLeftPanel').classList.toggle('btn-ghost', !hidden);
    if (typeof syncFocusRightOnlyBtn === 'function') syncFocusRightOnlyBtn();
  });
}
if ($('btnToggleRightPanel')) {
  $('btnToggleRightPanel').addEventListener('click', () => {
    const ws = document.querySelector('.workspace');
    if (!ws) return;
    const hidden = ws.classList.toggle('hide-right');
    $('btnToggleRightPanel').classList.toggle('btn-accent', hidden);
    $('btnToggleRightPanel').classList.toggle('btn-ghost', !hidden);
  });
}

// Global Window Drag & Drop File Upload (ignores internal media-bin & timeline drags!)
{
  let globalDragDepth = 0;
  const isFileDrag = (e) => {
    if (draggedAssetId || draggedSceneId) return false;
    const types = e.dataTransfer?.types;
    return Boolean(types && [...types].includes('Files'));
  };
  const dropCurtain = $('globalDropOverlay');
  window.addEventListener('dragenter', (e) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    globalDragDepth++;
    if (dropCurtain) dropCurtain.classList.remove('hidden');
  });
  window.addEventListener('dragover', (e) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
  });
  window.addEventListener('dragleave', (e) => {
    if (!isFileDrag(e)) return;
    globalDragDepth = Math.max(0, globalDragDepth - 1);
    if (globalDragDepth === 0 && dropCurtain) dropCurtain.classList.add('hidden');
  });
  window.addEventListener('drop', (e) => {
    if (!isFileDrag(e)) return;
    globalDragDepth = 0;
    if (dropCurtain) dropCurtain.classList.add('hidden');
    // If dropped inside the existing #dropZone, let #dropZone's own handler run once (avoid duplicate import!)
    if (e.target?.closest?.('#dropZone')) return;
    e.preventDefault();
    if (e.dataTransfer?.files?.length) {
      handleFiles(e.dataTransfer.files, false);
    }
  });
}

// Clear fake demo assets & demo product text the moment real user photos are uploaded
function clearDemoIfActive() {
  if (!state.isDemoMode) return;
  state.isDemoMode = false;
  state.assets = [];
  state.scenes = [];
  state.selectedSceneId = null;
  state.aiMissingAngles = [];
  state.product = {
    name: '',
    category: 'general',
    tone: state.product.tone || 'energetic',
    originalPrice: '',
    salePrice: '',
    features: '',
    cta: state.settings.defaultCta || '프로필 링크에서 특가 확인 👉',
  };
  state.caption = '';
  state.hashtags = '';
  syncProductInputsFromState();
}

function loadVideoAssetFromFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.loop = true;
    video.preload = 'auto';
    let done = false;
    const settle = () => {
      if (done) return;
      done = true;
      const asset = {
        id: `vid_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: 'video',
        name: file.name,
        dataUrl: url,
        duration: video.duration || 5,
        videoEl: video,
        _rawFile: file,
        _fileSize: file.size || 0,
      };
      putMediaBlob(asset.id, file, file.name, file.type).then((ok) => {
        if (ok) asset._idbSaved = true;
      });
      try {
        video.addEventListener('seeked', () => drawCurrent(), { once: true });
        video.currentTime = Math.min(0.05, Math.max(0.01, (video.duration || 1) * 0.02));
      } catch {}
      resolve(asset);
    };
    video.onloadeddata = settle;
    video.onerror = () => reject(new Error(`비디오 로드 실패: ${file.name}`));
    video.src = url;
  });
}

// Image & MP4 Video Uploads + Drag-and-Drop (Media-Bin First, Zero Duplicate Copy, Drag-to-Timeline Move!)
async function handleFiles(files, forceSlice = false, options = {}) {
  const autoAddToTimeline = Boolean(options?.autoAddToTimeline);
  const rawList = Array.from(files || []);
  if (!rawList.length) return;

  const isHeicExt = (name) => /\.(heic|heif)$/i.test(name || '');
  const isVideoFile = (f) =>
    (f.type && f.type.startsWith('video/')) || /\.(mp4|mov|m4v|webm|mkv|avi)$/i.test(f.name || '');
  const isImageFile = (f) =>
    (f.type && f.type.startsWith('image/')) || /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(f.name || '');

  const mediaFiles = rawList
    .filter((f) => isImageFile(f) || isVideoFile(f))
    .sort((a, b) => (a.name || '').localeCompare(b.name || '', undefined, { numeric: true, sensitivity: 'base' }));

  if (!mediaFiles.length) {
    showToast('지원하지 않는 파일 형식입니다. 사진(JPG·PNG) 또는 영상(MP4·MOV) 파일을 올려주세요!', 4200);
    return;
  }

  const totalSizeMB = mediaFiles.reduce((acc, f) => acc + (f.size || 0), 0) / (1024 * 1024);
  if (totalSizeMB > 140) {
    showToast(`대용량 파일(${Math.round(totalSizeMB)}MB)입니다. 불러오는 동안 잠시만 기다려 주세요…`, 4200);
  }

  if (state.scenes.length) {
    pushHistory('내 사진·영상 추가');
  }
  const wasDemo = state.isDemoMode;
  const prevAssets = [...state.assets];
  const prevScenes = [...state.scenes];
  clearDemoIfActive();

  let addedCount = 0;
  let slicedCount = 0;
  let videoCount = 0;
  let skippedDupCount = 0;
  let heicFailedNames = [];
  const newlyAddedAssets = [];
  const statusEl = $('detailPageStatus');

  for (let fi = 0; fi < mediaFiles.length; fi++) {
    const f = mediaFiles[fi];
    // Duplicate-copy guard: prevent re-copying the exact same file already inside Media Bin
    const isDuplicateInBin = state.assets.some(
      (a) => a && a.name === f.name && Number(a._fileSize || a._rawFile?.size || 0) === Number(f.size || 0) && Number(f.size || 0) > 0
    );
    if (isDuplicateInBin) {
      skippedDupCount += 1;
      continue;
    }
    if (statusEl) {
      statusEl.textContent = `파일 불러오는 중 (${fi + 1} / ${mediaFiles.length}) — ${f.name}`;
    }
    try {
      if (isVideoFile(f)) {
        const vidAsset = await loadVideoAssetFromFile(f);
        state.assets.push(vidAsset);
        newlyAddedAssets.push(vidAsset);
        addedCount += 1;
        videoCount += 1;
      } else {
        const asset = await loadAssetFromFile(f);
        asset._rawFile = f;
        asset._fileSize = f.size || 0;
        const isTallDetail = asset.img.naturalHeight > asset.img.naturalWidth * 1.85;
        if (forceSlice || isTallDetail) {
          const slices = await sliceLongDetailImage(f, 6);
          for (const sl of slices) {
            const b = dataUrlToBlob(sl.dataUrl);
            if (b) putMediaBlob(sl.id, b, sl.name, 'image/jpeg').then((ok) => { if (ok) sl._idbSaved = true; });
          }
          state.assets.push(...slices);
          newlyAddedAssets.push(...slices);
          addedCount += slices.length;
          slicedCount += slices.length;
        } else {
          putMediaBlob(asset.id, f, f.name, f.type).then((ok) => { if (ok) asset._idbSaved = true; });
          state.assets.push(asset);
          newlyAddedAssets.push(asset);
          addedCount += 1;
        }
      }
    } catch (err) {
      if (isHeicExt(f.name) || (f.type && /heic|heif/i.test(f.type))) {
        heicFailedNames.push(f.name);
      } else {
        showToast(`파일 열기 실패 (${f.name}): 지원 코덱(MP4 H.264 / JPG / PNG)인지 확인해 주세요.`, 4500);
      }
    }
  }

  if (statusEl) {
    statusEl.textContent = addedCount > 0 ? `소재함에 ${addedCount}개 보관됨 · 타임라인으로 드래그하세요` : '';
  }

  if (heicFailedNames.length > 0) {
    showToast(
      `아이폰 HEIC 사진(${heicFailedNames[0]})은 윈도우 브라우저에서 바로 열리지 않습니다. 아이폰 [설정→카메라→포맷→높은 호환성] 또는 카톡 JPG로 올려주세요!`,
      6500
    );
  }

  if (!newlyAddedAssets.length) {
    if (skippedDupCount > 0) {
      showToast(`이미 소재함에 있는 파일(${skippedDupCount}개)이라 복사하지 않았습니다. 왼쪽 소재함에서 타임라인으로 바로 드래그해 이동하세요!`, 4200);
      return;
    }
    if (wasDemo) {
      state.isDemoMode = true;
      state.assets = prevAssets;
      state.scenes = prevScenes;
    }
    renderAssetList();
    renderSceneTimeline();
    renderSceneInspector();
    drawCurrent();
    return;
  }

  state._hasUserEdits = true;

  if (autoAddToTimeline) {
    if (state.scenes.length > 0) {
      const appended = newlyAddedAssets.map((a, idx) =>
        createSceneFromAsset(a, state.scenes.length + idx, state.scenes.length + newlyAddedAssets.length)
      );
      state.scenes.push(...appended);
      if (!state.selectedSceneId && state.scenes.length) {
        state.selectedSceneId = state.scenes[0].id;
      }
    } else {
      state.scenes = newlyAddedAssets.map((a, idx) => createSceneFromAsset(a, idx, newlyAddedAssets.length));
      state.selectedSceneId = state.scenes[0]?.id || null;
      state.playback.currentTime = 0.2;
    }
    const totalSec = getTotalDuration(state.scenes);
    const vp = $('timelineViewport');
    if (vp && totalSec > 30) {
      const avail = Math.max(240, vp.clientWidth - 24);
      timelinePxPerSec = Math.max(2, Math.min(52, Math.floor(avail / totalSec)));
    }
  }

  renderAssetList();
  renderSceneTimeline();
  renderSceneInspector();
  drawCurrent();
  flushWorkspaceAutoSaveNow();

  const dupNote = skippedDupCount > 0 ? ` (중복 ${skippedDupCount}개 복사 제외)` : '';
  const msg = autoAddToTimeline
    ? `샘플 ${addedCount}개를 타임라인에 불러왔습니다!`
    : videoCount
    ? `📥 소재함에 영상 ${videoCount}개${addedCount > videoCount ? `·사진 ${addedCount - videoCount}장` : ''} 보관 완료! 하단 타임라인으로 드래그하거나 [3단계 원클릭 자동 완성]을 눌러 배치하세요.${dupNote}`
    : slicedCount
    ? `📥 소재함에 분할 이미지 ${slicedCount}장 보관 완료! 타임라인으로 드래그하거나 [3단계 자동 완성]을 눌러주세요.${dupNote}`
    : `📥 소재함에 사진 ${addedCount}장 보관 완료! 하단 타임라인으로 드래그하거나 [3단계 원클릭 자동 완성]을 눌러 배치하세요.${dupNote}`;
  showToast(msg, 4500);
}

// --- 1-Click Shopping Mall Product URL Auto-Importer ---
if ($('btnFetchProductUrl')) {
  const runUrlImport = async () => {
    const urlVal = ($('prodUrlInput')?.value || '').trim();
    if (!urlVal || !/^https?:\/\//i.test(urlVal)) {
      showToast('🔗 https:// 로 시작하는 쇼핑몰 상품 주소를 입력해 주세요.', 3500);
      return;
    }
    const btn = $('btnFetchProductUrl');
    const origLabel = btn.textContent;
    btn.disabled = true;
    btn.textContent = '⏳ 분석 중...';
    try {
      let data = null;
      let usedStaticFallback = false;

      const isErrorOrBlockedText = (t = '', d = '') => {
        const combined = `${t} ${d}`.trim();
        if (!combined) return true;
        return /too many requests|access denied|보안\s*확인|에러\s*페이지|시스템\s*오류|접속이\s*불가|서비스\s*오류|잘못된\s*접근|페이지를\s*찾을\s*수|일시적인\s*오류|로그인|login|sign\s?in|본인\s*인증|성인\s*인증|접근\s*제한|차단|429|403|404|captcha|robot|error\s*page/i.test(combined);
      };
      const isValidProductPayload = (p) => {
        if (!p || p.ok === false || p.error) return false;
        const t = String(p.title || '').trim();
        const d = String(p.description || '').trim();
        if (isErrorOrBlockedText(t, d)) return false;
        const hasImgs = Array.isArray(p.images) && p.images.length > 0;
        const hasPriceOrDesc = Boolean(d || p.salePrice || p.originalPrice);
        return hasImgs || hasPriceOrDesc;
      };

      // 1. Try local server proxy first (when running locally on server.ps1)
      try {
        const resp = await fetch('/api/fetch-product', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: urlVal }),
        });
        if (resp.ok) {
          const parsed = await resp.json();
          if (isValidProductPayload(parsed)) {
            data = parsed;
          }
        }
      } catch {
        // Static hosting or local server blocked -> fall through to Microlink OG fallback
      }

      // 2. Smart Browser Fallback via Microlink OpenGraph API (works on GitHub Pages AND bypasses 429 on many malls!)
      if (!data) {
        usedStaticFallback = true;
        try {
          const mlResp = await fetch(`https://api.microlink.io/?url=${encodeURIComponent(urlVal)}`);
          if (mlResp.ok) {
            const ml = await mlResp.json();
            const upstreamStatus = Number(ml?.statusCode || 200);
            if (ml?.status === 'success' && upstreamStatus < 400 && ml?.data) {
              const candidate = {
                url: urlVal,
                title: String(ml.data.title || '').trim(),
                description: String(ml.data.description || '').trim(),
                salePrice: '',
                originalPrice: '',
                images: ml.data.image?.url ? [ml.data.image.url] : [],
              };
              if (isValidProductPayload(candidate)) {
                data = candidate;
              }
            }
          }
        } catch {}
      }

      if (!data) {
        throw new Error(
          '이 쇼핑몰(스마트스토어·쿠팡 등)은 자동 URL 수집을 차단(429/로그인 벽)하고 있습니다. 상품 사진을 저장해 왼쪽에 끌어다 놓거나 상품명만 입력해 주세요!'
        );
      }

      clearDemoIfActive();
      if (data.title) state.product.name = data.title;
      if (data.originalPrice) state.product.originalPrice = data.originalPrice;
      if (data.salePrice) state.product.salePrice = data.salePrice;
      if (data.description) state.product.features = data.description;

      // Load product images (via local CORS proxy when available, or direct image load on static web)
      const loadedImgs = [];
      const imgUrls = Array.isArray(data.images) ? data.images.slice(0, 5) : [];
      for (let i = 0; i < imgUrls.length; i++) {
        const candidates = usedStaticFallback
          ? [imgUrls[i]]
          : [`/api/proxy-image?url=${encodeURIComponent(imgUrls[i])}`, imgUrls[i]];
        for (const srcUrl of candidates) {
          try {
            const img = await loadImageFromDataUrl(srcUrl);
            if (img.naturalWidth >= 100 && img.naturalHeight >= 100) {
              loadedImgs.push({
                id: `url_img_${Date.now()}_${i}`,
                type: 'image',
                name: `상품이미지_${i + 1}.jpg`,
                angle: ANGLE_DEFS[i % ANGLE_DEFS.length].key,
                dataUrl: srcUrl,
                img,
              });
              break;
            }
          } catch {}
        }
      }

      if (loadedImgs.length > 0) {
        state.assets = loadedImgs;
      }

      const plan = generateBuiltinReelsPlan(state.product, state.assets, state.settings);
      state.scenes = plan.scenes;
      state.caption = plan.caption;
      state.hashtags = plan.hashtags;
      state.selectedSceneId = state.scenes[0]?.id || null;
      state.playback.currentTime = 0.45;
      resetTransitionCache();

      syncAllControlsFromState();
      renderAssetList();
      renderSceneTimeline();
      renderSceneInspector();
      drawCurrent();
      scheduleAutoSave();
      showToast(
        `🔗 [${state.product.name || '상품'}] 자동 불러오기 완료! (이미지 ${loadedImgs.length}장 · ${state.scenes.length}컷 자동 구성)`,
        4500
      );
    } catch (err) {
      showToast(`URL 불러오기 실패: ${err.message}`, 4500);
    } finally {
      btn.disabled = false;
      btn.textContent = origLabel;
    }
  };
  $('btnFetchProductUrl').addEventListener('click', runUrlImport);
  if ($('prodUrlInput')) {
    $('prodUrlInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        runUrlImport();
      }
    });
  }
}

$('inputImages').addEventListener('change', (e) => {
  handleFiles(e.target.files, false);
  e.target.value = '';
});

$('btnClearAssets').addEventListener('click', () => {
  stopPlayback();
  if (state.scenes.length || state.assets.length) {
    pushHistory('모든 소재 비우기');
  }
  state.isDemoMode = false;
  state.assets = [];
  state.detailAssets = [];
  state.scenes = [];
  state.selectedSceneId = null;
  state.aiMissingAngles = [];
  $('detailPageStatus').textContent = '';
  renderAssetList();
  renderSceneTimeline();
  renderSceneInspector();
  drawCurrent();
  showToast('올린 사진·영상을 모두 비웠습니다.', 5500, { label: '방금 작업 되돌리기', onClick: undoHistory });
});

$('inputAngleFile').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  clearDemoIfActive();
  const asset = await loadAssetFromFile(file);
  asset.angle = pendingAngleKey || 'front';
  state.assets.push(asset);
  const label = ANGLE_DEFS.find((d) => d.key === asset.angle)?.label || '제품';
  if (!state.scenes.length) {
    const plan = generateBuiltinReelsPlan(state.product, state.assets, state.settings);
    state.scenes = plan.scenes;
    state.selectedSceneId = state.scenes[0]?.id || null;
  }
  renderAssetList();
  renderSceneTimeline();
  renderSceneInspector();
  drawCurrent();
  showToast(`📸 [${label}] 실제 사진이 추가되었습니다!`);
  pendingAngleKey = null;
  e.target.value = '';
});

$('inputLongImage').addEventListener('change', async (e) => {
  const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
  if (!files.length) return;
  showToast('📄 상세페이지 분석 준비 중...');
  for (const f of files) {
    const slices = await sliceLongDetailImage(f, 3);
    state.detailAssets.push(...slices);
  }
  $('detailPageStatus').textContent = `📄 상세페이지 ${files.length}개 등록됨 (AI가 글·가격·특징을 읽어 자동 기획합니다 · 영상 배경은 깔끔한 제품 사진만 사용)`;
  showToast(`📄 상세페이지 ${files.length}개 등록 완료! 이제 [✨ 릴스 자동 완성]을 눌러보세요.`, 3800);
  e.target.value = '';
});

const dropZone = $('dropZone');
dropZone.addEventListener('dragover', (e) => {
  if (draggedAssetId || draggedSceneId) return;
  const types = e.dataTransfer?.types;
  if (!types || ![...types].includes('Files')) return;
  e.preventDefault();
  dropZone.classList.add('dragover');
});
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
dropZone.addEventListener('drop', (e) => {
  dropZone.classList.remove('dragover');
  if (draggedAssetId || draggedSceneId) return;
  if (!e.dataTransfer?.files?.length) return;
  e.preventDefault();
  handleFiles(e.dataTransfer.files);
});

// Timeline Viewport Drop Target: drop Media-Bin assets into empty timeline or after last clip (Zero Copy)
if ($('timelineViewport')) {
  const tvp = $('timelineViewport');
  tvp.addEventListener('dragover', (e) => {
    if (!draggedAssetId && !draggedSceneId) return;
    if (e.target.closest('.scene-chip')) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
    tvp.classList.add('asset-drop-active');
  });
  tvp.addEventListener('dragleave', (e) => {
    if (!tvp.contains(e.relatedTarget)) {
      tvp.classList.remove('asset-drop-active');
    }
  });
  tvp.addEventListener('drop', (e) => {
    tvp.classList.remove('asset-drop-active');
    if (e.target.closest('.scene-chip')) return;
    const incomingAssetId = draggedAssetId || e.dataTransfer?.getData('application/x-chalkip-asset');
    if (incomingAssetId) {
      e.preventDefault();
      draggedAssetId = null;
      clearAllAssetDragVisuals();
      moveAssetToTimeline(incomingAssetId, { mode: 'append' });
      return;
    }
    if (draggedSceneId) {
      e.preventDefault();
      const fromIdx = state.scenes.findIndex((s) => s.id === draggedSceneId);
      if (fromIdx >= 0 && fromIdx !== state.scenes.length - 1) {
        pushHistory('드래그 맨 뒤로 이동');
        const [moved] = state.scenes.splice(fromIdx, 1);
        state.scenes.push(moved);
        state.selectedSceneId = moved.id;
        resetTransitionCache();
        renderSceneTimeline();
        renderSceneInspector();
        drawCurrent();
        showToast(`🔀 컷 순서 이동: #${fromIdx + 1} → #${state.scenes.length}`);
      }
      draggedSceneId = null;
      clearAllAssetDragVisuals();
    }
  });
}

// Auto Generate Reels Plan (Builtin or Gemini)
$('btnAutoGenerate').addEventListener('click', async () => {
  stopPlayback();
  const btn = $('btnAutoGenerate');
  btn.disabled = true;
  const origLabel = btn.textContent;
  btn.textContent = state.settings.geminiKey ? '🤖 Gemini AI가 이미지 분석 및 기획 중...' : '⚡ 릴스 기획안 생성 중...';

  try {
    const plan = state.settings.geminiKey?.trim()
      ? await generateGeminiReelsPlan(state.product, state.assets, { ...state.settings, _detailAssets: state.detailAssets })
      : generateBuiltinReelsPlan(state.product, state.assets, state.settings);

    // Auto-fill product info if Gemini extracted it from the detail page / product photos
    if (plan.extractedProduct) {
      const ep = plan.extractedProduct;
      if (!state.product.name && ep.name) state.product.name = ep.name;
      if (ep.category && ['running', 'soccer', 'fitness', 'apparel', 'racket', 'outdoor'].includes(ep.category)) {
        state.product.category = ep.category;
      }
      if (!state.product.originalPrice && ep.originalPrice) state.product.originalPrice = ep.originalPrice;
      if (!state.product.salePrice && ep.salePrice) state.product.salePrice = ep.salePrice;
      if (!state.product.features && Array.isArray(ep.features) && ep.features.length) {
        state.product.features = ep.features.join('\n');
      }
    }

    if (state.assets.length > 0) {
      // Exact 1:1 Media-Bin order mapping (no unwanted looping/duplicating or dropping)
      const bodyPlanScenes = plan.scenes.length > 1 ? plan.scenes.slice(0, -1) : plan.scenes;
      const endingPlanScene = plan.scenes[plan.scenes.length - 1];
      const orderedScenes = state.assets.map((asset, i) => {
        const isLast = i === state.assets.length - 1 && state.assets.length > 1;
        const isExtraMiddle = !isLast && i >= bodyPlanScenes.length;
        const srcSc = isLast
          ? endingPlanScene
          : isExtraMiddle
            ? bodyPlanScenes[bodyPlanScenes.length - 1]
            : bodyPlanScenes[i];
        const isVid = asset.type === 'video';
        const clipDur = isVid
          ? Math.min(3600, Math.max(0.5, Number(asset.duration) || 5))
          : Number(srcSc?.duration) || Number(state.design.multiAnglePace) || 2.5;
        return {
          ...srcSc,
          ...(isExtraMiddle ? { badge: '', headline: '', subtext: '', narration: '', sfx: 'none' } : {}),
          id: `sc_${Date.now()}_${i}`,
          assetId: asset.id,
          role: i === 0 ? 'hook' : isLast ? 'cta' : isExtraMiddle ? 'feature' : srcSc?.role || 'feature',
          duration: Number(clipDur.toFixed(1)),
          clipStart: isVid ? 0 : undefined,
          clipEnd: isVid ? Number(clipDur.toFixed(1)) : undefined,
          motion: isVid ? 'static' : srcSc?.motion || 'slow-dolly-in',
        };
      });
      state.scenes = orderedScenes;
    } else {
      state.scenes = plan.scenes;
    }
    state.aiMissingAngles = plan.missingAngles || [];
    state.caption = plan.caption;
    state.hashtags = plan.hashtags;
    state.selectedSceneId = state.scenes[0]?.id || null;
    state.playback.currentTime = 0.5;

    syncProductInputsFromState();
    renderAngleChecklist();
    renderAssetList();
    renderSceneTimeline();
    renderSceneInspector();
    drawCurrent();
    flushWorkspaceAutoSaveNow();
    showToast(
      state.aiMissingAngles.length
        ? `기획 완료! 추가 요청 각도(${state.aiMissingAngles.join(', ')})를 확인해 주세요.`
        : '릴스 대본·자막·인스타 해시태그가 자동 생성되었습니다!'
    );
  } catch (err) {
    console.error(err);
    showToast(`생성 실패: ${err.message}`, 4200);
  } finally {
    btn.disabled = false;
    btn.textContent = origLabel;
  }
});

// Scene Inspector Edits (with debounced Undo snapshot)
let lastSceneEditSnapMs = 0;
function pushSceneEditHistory(label = '씬 편집') {
  const now = Date.now();
  if (now - lastSceneEditSnapMs > 800) {
    pushHistory(label);
    lastSceneEditSnapMs = now;
  }
}

function updateSelectedScene(key, val) {
  const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
  if (!scene) return;
  pushSceneEditHistory(`씬 ${key}`);
  scene[key] = val;
  renderSceneTimeline();
  drawCurrent();
  if (key === 'headline' || key === 'subtext' || key === 'badge' || key === 'subCues') {
    scheduleFontLoadAndRedraw(false);
  }
  if (key === 'assetId') renderSceneInspector();
  else if (key === 'duration') drawSceneWaveform(scene, null);
}

$('sceneRole').addEventListener('change', (e) => updateSelectedScene('role', e.target.value));
$('sceneDuration').addEventListener('input', (e) => {
  const newDur = Math.max(0.2, Math.min(3600, Number(e.target.value) || 2.5));
  const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
  if (scene) {
    const asset = state.assets.find((a) => a.id === scene.assetId);
    if (asset?.type === 'video' && (!scene.speedMode || scene.speedMode === 'normal')) {
      const cStart = Number(scene.clipStart) || 0;
      const maxDur = Number(asset.duration) || 3600;
      scene.clipEnd = Number(Math.min(maxDur, cStart + newDur).toFixed(2));
      if ($('sceneClipEnd')) $('sceneClipEnd').value = scene.clipEnd.toFixed(1);
    }
  }
  updateSelectedScene('duration', newDur);
});
if ($('sceneClipStart')) {
  $('sceneClipStart').addEventListener('input', (e) => {
    const val = Math.max(0, Number(e.target.value) || 0);
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene) return;
    pushSceneEditHistory('클립 시작점');
    scene.clipStart = val;
    if (scene.clipEnd != null && scene.clipEnd <= val + 0.2) {
      scene.clipEnd = Number((val + 0.5).toFixed(2));
      $('sceneClipEnd').value = scene.clipEnd;
    }
    if (scene.clipEnd != null && (!scene.speedMode || scene.speedMode === 'normal')) {
      scene.duration = Number(Math.max(0.2, scene.clipEnd - scene.clipStart).toFixed(2));
      $('sceneDuration').value = scene.duration;
    }
    renderSceneTimeline();
    drawCurrent();
    drawSceneWaveform(scene, null);
  });
}
if ($('sceneClipEnd')) {
  $('sceneClipEnd').addEventListener('input', (e) => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene) return;
    pushSceneEditHistory('클립 끝점');
    const start = Number(scene.clipStart || 0);
    const val = Math.max(start + 0.2, Number(e.target.value) || 3);
    scene.clipEnd = val;
    if (!scene.speedMode || scene.speedMode === 'normal') {
      scene.duration = Number(Math.max(0.2, val - start).toFixed(2));
      $('sceneDuration').value = scene.duration;
    }
    renderSceneTimeline();
    drawCurrent();
    drawSceneWaveform(scene, null);
  });
}
const CONST_SPEED_FACTORS = { '0.5x': 0.5, '0.75x': 0.75, normal: 1.0, '1.5x': 1.5, '2.0x': 2.0 };

function applySpeedModeToSelectedScene(newSpeedMode) {
  const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
  if (!scene) return;
  pushSceneEditHistory('영상 배속 변경');
  scene.speedMode = newSpeedMode || 'normal';
  const asset = state.assets.find((a) => a.id === scene.assetId);
  const factor = CONST_SPEED_FACTORS[scene.speedMode];
  if (asset?.type === 'video' && factor) {
    const cStart = Number(scene.clipStart) || 0;
    const cEnd = scene.clipEnd != null && Number(scene.clipEnd) > cStart ? Number(scene.clipEnd) : Number(asset.duration || scene.duration || 3);
    const span = Math.max(0.2, cEnd - cStart);
    scene.duration = Number(Math.max(0.2, Math.min(3600, span / factor)).toFixed(2));
    if ($('sceneDuration')) $('sceneDuration').value = scene.duration;
  }
  if ($('sceneSpeedMode')) $('sceneSpeedMode').value = scene.speedMode;
  if ($('easySpeedPills')) {
    $('easySpeedPills').querySelectorAll('.speed-pill-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.speed === scene.speedMode);
    });
  }
  renderSceneTimeline();
  drawCurrent();
  drawSceneWaveform(scene, null);
  const labelMap = { '0.5x': '0.5배 슬로우', '0.75x': '0.75배 슬로우', normal: '1.0배 정속', '1.5x': '1.5배 빠르게', '2.0x': '2.0배 빠르게' };
  showToast(`⚡ 재생 배속: ${labelMap[scene.speedMode] || scene.speedMode} 적용 완료 (컷 길이 ${scene.duration}초)`);
}

if ($('sceneSpeedMode')) {
  $('sceneSpeedMode').addEventListener('change', (e) => applySpeedModeToSelectedScene(e.target.value));
}
if ($('easySpeedPills')) {
  $('easySpeedPills').addEventListener('click', (e) => {
    const btn = e.target.closest('.speed-pill-btn[data-speed]');
    if (!btn) return;
    applySpeedModeToSelectedScene(btn.dataset.speed);
  });
}

// CapCut-Grade Freeze Frame (Capture exact current video/photo moment as a 2.0s still cut!)
async function insertFreezeFrameForSelectedScene() {
  stopPlayback();
  const idx = state.scenes.findIndex((s) => s.id === state.selectedSceneId);
  const scene = idx >= 0 ? state.scenes[idx] : state.scenes[0];
  if (!scene) {
    showToast('정지화면을 만들 컷을 먼저 선택해 주세요.');
    return;
  }
  const asset = state.assets.find((a) => a.id === scene.assetId);
  if (!asset) {
    showToast('선택된 컷에 연결된 사진·영상이 없습니다.');
    return;
  }
  try {
    let dataUrl = asset.dataUrl;
    let width = asset.width || 1080;
    let height = asset.height || 1920;
    if (asset.type === 'video' && asset.videoEl && asset.videoEl.videoWidth > 0) {
      const c = document.createElement('canvas');
      width = asset.videoEl.videoWidth;
      height = asset.videoEl.videoHeight;
      c.width = width;
      c.height = height;
      c.getContext('2d').drawImage(asset.videoEl, 0, 0, width, height);
      dataUrl = c.toDataURL('image/jpeg', 0.92);
    } else if (asset.img && asset.img.naturalWidth > 0) {
      width = asset.img.naturalWidth;
      height = asset.img.naturalHeight;
    }
    const img = await loadImageFromDataUrl(dataUrl);
    pushHistory('정지화면(Freeze Frame) 컷 삽입');
    const freezeAsset = {
      id: `freeze_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: 'image',
      name: `❄️ 정지화면_${state.assets.length + 1}.jpg`,
      dataUrl,
      img,
      width,
      height,
    };
    state.assets.push(freezeAsset);
    const insertIdx = idx >= 0 ? idx + 1 : state.scenes.length;
    const freezeScene = {
      ...JSON.parse(JSON.stringify({ ...scene, _voiceClip: undefined })),
      id: `scene_freeze_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      assetId: freezeAsset.id,
      duration: 2.0,
      clipStart: 0,
      clipEnd: null,
      speedMode: 'normal',
      motion: 'static',
      sfx: 'camera-shutter',
      subCues: [],
    };
    state.scenes.splice(insertIdx, 0, freezeScene);
    state.selectedSceneId = freezeScene.id;
    renderAssetList();
    renderSceneTimeline();
    renderSceneInspector();
    drawCurrent();
    showToast('❄️ 현재 장면을 2.0초 정지화면 컷으로 바로 뒤에 삽입했습니다!', 4500, { label: '되돌리기', onClick: undoHistory });
  } catch (err) {
    console.error('Freeze frame error:', err);
    showToast('정지화면을 추출하지 못했습니다. 재생 막대를 영상 위로 옮긴 뒤 다시 눌러주세요.');
  }
}

$('btnFreezeFrameBottom')?.addEventListener('click', insertFreezeFrameForSelectedScene);
$('btnFreezeFrameEasy')?.addEventListener('click', insertFreezeFrameForSelectedScene);
$('btnDupSceneBottom')?.addEventListener('click', () => $('btnDupScene')?.click());
$('btnDelSceneBottom')?.addEventListener('click', () => $('btnDeleteScene')?.click());
$('btnEasyMicVideo')?.addEventListener('click', () => $('btnMicRecordScene')?.click());

// 1-Click Apply Current Transition to ALL Scenes
$('btnApplyTransitionAll')?.addEventListener('click', () => {
  if (!state.scenes.length) return;
  const tr = $('sceneTransition')?.value || 'fade';
  pushHistory('전체 컷 전환 효과 통일');
  state.scenes.forEach((s) => {
    s.transition = tr;
  });
  renderSceneTimeline();
  drawCurrent();
  const label = $('sceneTransition')?.selectedOptions?.[0]?.textContent || tr;
  showToast(`✨ 모든 컷(${state.scenes.length}개)에 [${label}] 전환을 일괄 적용했습니다!`, 4000, { label: '되돌리기', onClick: undoHistory });
});

// 1-Click 6 Cinema Color Filter Presets
if ($('sceneColorFilterChips')) {
  $('sceneColorFilterChips').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-b]');
    if (!btn) return;
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene) return;
    pushSceneEditHistory('원클릭 색감 필터');
    scene.brightness = Number(btn.dataset.b || 100);
    scene.contrast = Number(btn.dataset.c || 100);
    scene.saturation = Number(btn.dataset.s || 100);
    renderSceneInspector();
    drawCurrent();
    showToast(`🎨 [${btn.textContent.trim()}] 색감 필터를 이 컷에 적용했습니다!`);
  });
}
function normalizeSubtitleForNarrationCompare(str) {
  return String(str || '')
    .replace(/[\[\]]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function updateNarrationMismatchNotice(scene = null) {
  const bar = $('narrationMismatchBar');
  if (!bar) return;
  const sc = scene || state.scenes.find((s) => s.id === state.selectedSceneId);
  if (!sc) {
    bar.classList.add('hidden');
    return;
  }
  const cleanSub = normalizeSubtitleForNarrationCompare(sc.headline);
  const cleanNar = normalizeSubtitleForNarrationCompare(sc.narration);
  const isMismatch = Boolean(cleanSub) && cleanSub !== cleanNar;
  bar.classList.toggle('hidden', !isMismatch);
}

if ($('btnSyncNarrationFromSub')) {
  $('btnSyncNarrationFromSub').addEventListener('click', () => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene) return;
    const synced = normalizeSubtitleForNarrationCompare(scene.headline);
    if (!synced) return;
    pushHistory('대본을 자막 내용으로 맞춤');
    scene.narration = synced;
    if ($('sceneNarration')) $('sceneNarration').value = synced;
    updateNarrationMismatchNotice(scene);
    scheduleAutoSave();
    showToast('🎙️ 성우 대본을 현재 자막 내용으로 바꿨습니다.');
  });
}

$('sceneBadge').addEventListener('input', (e) => updateSelectedScene('badge', e.target.value));
$('sceneHeadline').addEventListener('input', (e) => {
  const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
  if (scene) syncActiveCueFromHeadline(scene, e.target.value);
  updateSelectedScene('headline', e.target.value);
  updateNarrationMismatchNotice(scene);
});
$('sceneSubtext').addEventListener('input', (e) => {
  const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
  if (scene) syncActiveCueFromSubtext(scene, e.target.value);
  updateSelectedScene('subtext', e.target.value);
});
$('sceneNarration').addEventListener('input', (e) => {
  updateSelectedScene('narration', e.target.value);
  updateNarrationMismatchNotice();
});
$('sceneMotion').addEventListener('change', (e) => updateSelectedScene('motion', e.target.value));
if ($('sceneSfx')) $('sceneSfx').addEventListener('change', (e) => updateSelectedScene('sfx', e.target.value));
if ($('sceneTransition')) $('sceneTransition').addEventListener('change', (e) => updateSelectedScene('transition', e.target.value));
if ($('sceneImpact')) $('sceneImpact').addEventListener('change', (e) => updateSelectedScene('impactEffect', e.target.value));
if ($('btnPreviewSfx')) {
  $('btnPreviewSfx').addEventListener('click', () => {
    const sfx = $('sceneSfx')?.value;
    if (!sfx || sfx === 'none') {
      showToast('먼저 미리들을 효과음을 선택해 주세요.');
      return;
    }
    audioEngine.ensureContext();
    audioEngine.setSfxVolume(Math.max(0.45, (state.audio.sfxVolume ?? 55) / 100));
    audioEngine.triggerSfx(sfx);
  });
}

// Helper: Split Korean narration/script into syllable-paced timed subtitle cues
function buildSyllableTimedCues(rawText, totalDur) {
  const clean = String(rawText || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const dur = Math.max(0.6, Number(totalDur) || 3);
  const rough = clean
    .split(/(?<=[.!?])\s+|(?:(?<!\d),|,(?!\d)|·)\s*|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const chunks = [];
  for (const part of rough) {
    if (part.length <= 16) {
      chunks.push(part);
    } else {
      const words = part.split(/\s+/);
      let buf = '';
      for (const w of words) {
        if ((buf + ' ' + w).trim().length > 14 && buf) {
          chunks.push(buf.trim());
          buf = w;
        } else {
          buf = (buf + ' ' + w).trim();
        }
      }
      if (buf) chunks.push(buf.trim());
    }
  }
  if (!chunks.length) return [];
  const weights = chunks.map((c) => Math.max(3, c.replace(/\s+/g, '').length));
  const totalW = weights.reduce((a, b) => a + b, 0);
  let acc = 0;
  return chunks.map((text, idx) => {
    const share = (weights[idx] / totalW) * dur;
    const s = Number(acc.toFixed(2));
    acc += share;
    const e = Number((idx === chunks.length - 1 ? dur : acc).toFixed(2));
    return { start: s, end: Math.max(s + 0.2, e), text };
  });
}

if ($('btnScriptToSubCues')) {
  $('btnScriptToSubCues').addEventListener('click', () => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene) return;
    const src = (scene.narration || scene.headline || '').trim();
    if (!src) {
      showToast('먼저 나레이션 대본이나 메인 자막에 문장을 입력해 주세요!');
      return;
    }
    const cues = buildSyllableTimedCues(src, scene.duration);
    if (!cues.length) return;
    pushHistory('대본 타이밍 자막 자동 생성');
    scene.subCues = cues;
    if ($('foldSceneSubCues')) $('foldSceneSubCues').open = true;
    renderSceneSubCueList(scene);
    drawCurrent();
    showToast(`⚡ 말하기 속도에 맞춰 ${cues.length}개 타이밍 자막을 자동 배치했습니다!`);
  });
}

// Auto-JumpCut: Remove silent / dead-air / boring trailing sections automatically!
async function runAutoJumpCutOnSelectedScene(silentMode = false) {
  if (!silentMode && !requireProFeature('무음·지루한 구간 자동 컷편집')) return 0;
  const idx = state.scenes.findIndex((s) => s.id === state.selectedSceneId);
  const targetIdx = idx >= 0 ? idx : state.scenes.findIndex((s) => state.assets.find((a) => a.id === s.assetId)?.type === 'video');
  if (targetIdx < 0) {
    if (!silentMode) showToast('✂️ 무음 자동컷은 음성이 들어 있는 MP4 영상 컷에서 작동합니다.');
    return 0;
  }
  const sc = state.scenes[targetIdx];
  const asset = state.assets.find((a) => a.id === sc.assetId);
  if (!asset || asset.type !== 'video') {
    if (!silentMode) showToast('✂️ 무음 자동컷은 MP4 영상 컷을 선택한 상태에서 눌러주세요.');
    return 0;
  }
  const btn = $('btnAutoJumpCut');
  if (btn && !silentMode) {
    btn.disabled = true;
    btn.textContent = '⏳ 분석중...';
  }
  try {
    const cStart = Number(sc.clipStart) || 0;
    const cEnd = sc.clipEnd != null ? Number(sc.clipEnd) : Number(asset.duration || sc.duration || 5);
    const res = await audioEngine.analyzeActiveSpeechSegments(asset.dataUrl, {
      clipStart: cStart,
      clipEnd: cEnd,
      minSilenceSec: 0.55,
      minClipSec: 0.45,
      padSec: 0.08,
    });
    if (res.removedSec < 0.25) {
      if (!silentMode) showToast('✅ 이미 꽉 찬 영상입니다! 잘라낼 무음·공백 구간이 없습니다.');
      return 0;
    }
    pushHistory('무음 구간 자동 컷편집');
    const newScenes = res.segments.map((seg, i) => ({
      ...sc,
      id: i === 0 ? sc.id : `sc_${Date.now()}_jc_${i}`,
      clipStart: seg.start,
      clipEnd: seg.end,
      duration: Number(Math.max(0.3, seg.end - seg.start).toFixed(2)),
      headline: i === 0 ? sc.headline : '',
      transition: i === 0 ? sc.transition || 'inherit' : 'none',
      _voiceClip: null,
    }));
    state.scenes.splice(targetIdx, 1, ...newScenes);
    state.selectedSceneId = newScenes[0].id;
    resetTransitionCache();
    renderSceneTimeline();
    renderSceneInspector();
    drawCurrent();
    if (!silentMode) {
      showToast(`✂️ 무음·지루한 공백 ${res.removedSec.toFixed(1)}초 자동 삭제 → ${newScenes.length}개 쫀쫀한 컷으로 완성!`, 4200);
    }
    return res.removedSec;
  } catch (err) {
    if (!silentMode) showToast(`무음 자동컷 오류: ${err.message}`, 4000);
    return 0;
  } finally {
    if (btn && !silentMode) {
      btn.disabled = false;
      btn.textContent = '✂️ 무음자동컷';
    }
  }
}

if ($('btnAutoJumpCut')) {
  $('btnAutoJumpCut').addEventListener('click', () => runAutoJumpCutOnSelectedScene(false));
}

// One-Click Magic Full Auto-Edit (Topic-Aware Storyboard + Genre BGM + Timed Subtitles + Silence Trim!)
if ($('btnOneClickMagic')) {
  $('btnOneClickMagic').addEventListener('click', async () => {
    if (!state.assets.length && !state.scenes.length) {
      showToast('먼저 사진이나 MP4 영상을 올려주세요!');
      return;
    }
    const btn = $('btnOneClickMagic');
    const orig = btn.textContent;
    btn.disabled = true;
    btn.textContent = '원클릭 자동 완성 중…';
    try {
      const topic = getTopicById(state.topicId || 'travel-vlog');
      if (topic.isCommerce && $('btnAutoGenerate')) {
        // Commerce topic: use full product/shopping planner
        $('btnAutoGenerate').click();
        await new Promise((r) => setTimeout(r, state.settings.geminiKey?.trim() ? 2200 : 400));
      } else {
        // Personal / Lifestyle topics (Vlog, Food, Baby, Pet, Beauty, Info, Fitness):
        // Build authentic genre storyboard mapped onto the user's real uploaded photos/videos!
        pushHistory('주제별 원클릭 자동 완성');
        const title = ($('prodName')?.value || state.product.name || topic.form.defaultTitle).trim();
        const rawFeats = splitFeatures($('prodFeatures')?.value || state.product.features || topic.form.defaultFeatures);
        const cta = ($('prodCta')?.value ?? state.product.cta ?? topic.form.ctaDefault).trim();
        const plan = topic.buildStoryboard(title, rawFeats, cta);
        const assets = state.assets.length ? state.assets : [];
        // Exact 1:1 Media-Bin order when assets exist (no duplicate looping or dropping!)
        const targetCount = assets.length > 0 ? assets.length : plan.scenes.length;
        const bodyScenes = plan.scenes.length > 1 ? plan.scenes.slice(0, -1) : plan.scenes;
        const endingScene = plan.scenes[plan.scenes.length - 1];
        const bodyTextPool = bodyScenes.map((s) => `${s.headline || ''} ${s.subtext || ''}`).join(' ');
        const unusedFeats = rawFeats.filter((f) => f && !bodyTextPool.includes(f));
        const newScenes = [];
        for (let i = 0; i < targetCount; i++) {
          const isLast = i === targetCount - 1 && targetCount > 1;
          const isBodyTpl = !isLast && i < bodyScenes.length;
          const tplSc = isLast
            ? endingScene
            : isBodyTpl
              ? bodyScenes[i]
              : bodyScenes[bodyScenes.length - 1] || plan.scenes[0];
          const extraFeat = !isLast && !isBodyTpl ? (unusedFeats[i - bodyScenes.length] || '') : '';
          const asset = assets.length ? assets[i] : null;
          const isVid = asset?.type === 'video';
          const clipDur = isVid ? Math.min(3600, Math.max(0.5, Number(asset.duration) || 5)) : tplSc.duration || 2.5;
          newScenes.push({
            id: `sc_${Date.now()}_${i}`,
            assetId: asset?.id || '',
            role: i === 0 ? 'hook' : isLast ? 'cta' : isBodyTpl ? tplSc.role : 'feature',
            badge: isLast || isBodyTpl ? tplSc.badge : '',
            headline: isLast || isBodyTpl ? tplSc.headline : extraFeat,
            subtext: isLast || isBodyTpl ? tplSc.subtext : '',
            narration: isLast || isBodyTpl ? tplSc.narration : extraFeat,
            motion: isVid ? 'static' : tplSc.motion || 'slow-dolly-in',
            sfx: isLast || isBodyTpl ? (tplSc.sfx || 'none') : 'none',
            transition: 'inherit',
            impactEffect: 'none',
            duration: Number(clipDur.toFixed(1)),
            clipStart: isVid ? 0 : undefined,
            clipEnd: isVid ? Number(clipDur.toFixed(1)) : undefined,
            speedMode: 'normal',
            clipVolume: 100,
          });
        }
        state.scenes = newScenes;
        state.caption = plan.caption;
        state.hashtags = plan.hashtags;
        if ($('igCaption')) $('igCaption').value = state.caption;
        if ($('igHashtags')) $('igHashtags').value = state.hashtags;
        state.selectedSceneId = state.scenes[0]?.id || null;
        state.playback.currentTime = 0.4;
        renderAssetList();
      }

      // Auto-assign gentle timing cues only when narration exists (no forced sales SFX on peaceful vlogs!)
      let cueScenes = 0;
      const isCalmTopic = ['travel-vlog', 'baby-family', 'beauty-ootd'].includes(state.topicId);
      const roleSfxMap = {
        hook: 'whoosh-fast',
        feature: 'pop-bubble',
        detail: 'camera-shutter',
        offer: 'cash-register',
        cta: 'sparkle-magic',
      };
      state.scenes.forEach((sc, i) => {
        if (!isCalmTopic && (!sc.sfx || sc.sfx === 'none')) {
          sc.sfx = roleSfxMap[sc.role] || (i === 0 ? 'whoosh-fast' : 'pop-bubble');
        }
        const script = (sc.narration || '').trim();
        if (script.length >= 18 && (!sc.subCues || !sc.subCues.length)) {
          sc.subCues = buildSyllableTimedCues(script, sc.duration);
          cueScenes++;
        }
      });

      let trimmedSec = 0;
      if (state.assets.some((a) => a.type === 'video')) {
        trimmedSec = await runAutoJumpCutOnSelectedScene(true);
      }
      thumbState.initializedOnce = false;
      renderSceneTimeline();
      renderSceneInspector();
      drawCurrent();
      showToast(
        `[${topic.shortName}] 원클릭 자동 완성 완료! (${state.scenes.length}컷 구성${trimmedSec > 0 ? ` · 무음 ${trimmedSec.toFixed(1)}초 정리` : ''})`,
        4200
      );
    } finally {
      btn.disabled = false;
      btn.textContent = orig;
    }
  });
}

$('sceneImageSelect').addEventListener('change', (e) => updateSelectedScene('assetId', e.target.value));

// --- Package B: Direct Canvas Manipulation (Subtitle Drag, Media Pan/Wheel-Zoom, Mosaic/PIP Drag & Resize) ---
if ($('chkDirectEdit')) {
  $('chkDirectEdit').addEventListener('change', (e) => {
    directEditEnabled = e.target.checked;
    renderCanvasInteractLayer();
    showToast(directEditEnabled ? '🖱️ 캔버스 직접편집 ON (자막·화면·레이어 드래그 가능)' : '🖱️ 캔버스 직접편집 OFF');
  });
}

if ($('canvasInteractLayer')) {
  const layer = $('canvasInteractLayer');

  layer.addEventListener(
    'wheel',
    (e) => {
      if (!directEditEnabled || state.playback.isPlaying) return;
      const info = getSceneAtTime(state.scenes, state.playback.currentTime);
      const scene = info?.scene || state.scenes.find((s) => s.id === state.selectedSceneId);
      if (!scene) return;
      e.preventDefault();
      pushSceneEditHistory('캔버스 휠 확대');
      const cur = scene.mediaScale != null ? Number(scene.mediaScale) : 1;
      const delta = e.deltaY < 0 ? 0.05 : -0.05;
      scene.mediaScale = Number(Math.max(0.5, Math.min(2.5, cur + delta)).toFixed(2));
      if ($('sceneMediaScale')) $('sceneMediaScale').value = scene.mediaScale;
      if ($('sceneMediaScaleVal')) $('sceneMediaScaleVal').textContent = `${scene.mediaScale.toFixed(2)}x`;
      updateTransformAndColorBadges(scene);
      drawCurrent();
      showCanvasDragBadge(`🔍 화면 확대 ${scene.mediaScale.toFixed(2)}x`, 950);
    },
    { passive: false }
  );

  layer.addEventListener('pointerdown', (e) => {
    if (!directEditEnabled || state.playback.isPlaying || e.button !== 0) return;
    if (e.target.closest('.canvas-ov-del')) return;

    const info = getSceneAtTime(state.scenes, state.playback.currentTime);
    const scene = info?.scene || state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene) return;
    if (scene.id !== state.selectedSceneId) {
      state.selectedSceneId = scene.id;
      renderSceneTimeline();
      renderSceneInspector();
    }

    const rect = layer.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    const ovResizeEl = e.target.closest('.canvas-ov-resize');
    const ovBoxEl = e.target.closest('.canvas-ov-box');
    const subBoxEl = e.target.closest('.canvas-sub-box');

    let mode = 'pan';
    let targetOv = null;
    let domTarget = null;
    if (ovBoxEl && ovBoxEl.dataset.role === 'avatar-pip') {
      mode = ovResizeEl ? 'avatar-resize' : 'avatar-move';
      domTarget = ovBoxEl;
    } else if (ovBoxEl && ovBoxEl.dataset.role === 'template-badge') {
      mode = ovResizeEl ? 'tpl-badge-resize' : 'tpl-badge-move';
      domTarget = ovBoxEl;
    } else if (ovBoxEl) {
      const ovId = ovBoxEl.dataset.overlayId;
      targetOv = (scene.overlays || []).find((o) => o.id === ovId) || null;
      if (!targetOv) return;
      selectedOverlayId = targetOv.id;
      mode = ovResizeEl ? 'ov-resize' : 'ov-move';
      domTarget = ovBoxEl;
      renderSceneOverlayList(scene);
    } else if (subBoxEl) {
      mode = 'subtitle';
      domTarget = subBoxEl;
      subBoxEl.classList.add('active');
    }

    e.preventDefault();
    layer.setPointerCapture(e.pointerId);
    layer.classList.add('dragging');

    const startX = e.clientX;
    const startY = e.clientY;
    const origMediaX = Number(scene.mediaOffsetX) || 0;
    const origMediaY = Number(scene.mediaOffsetY) || 0;
    const origSubX = Number(scene.subtitleOffsetX) || 0;
    const origSubY =
      scene.subtitleOffsetY != null && scene.subtitleOffsetY !== ''
        ? Number(scene.subtitleOffsetY)
        : Number(state.design.subtitleOffsetY || 0);
    const origOv = targetOv ? { x: Number(targetOv.x) || 0, y: Number(targetOv.y) || 0, w: Number(targetOv.w) || 0.25, h: Number(targetOv.h) || 0.16 } : null;
    const origAv = state.avatarPip ? { x: Number(state.avatarPip.x) || 0.72, y: Number(state.avatarPip.y) || 0.64, w: Number(state.avatarPip.w) || 0.22 } : null;
    const origTplBadge = {
      ox: Number(state.design.templateBadgeOffsetX) || 0,
      oy: Number(state.design.templateBadgeOffsetY) || 0,
      scale: Number(state.design.templateBadgeScale) || 1.0,
    };

    let pushed = false;
    activeCanvasDrag = { mode };

    const onMove = (ev) => {
      const dxPx = ev.clientX - startX;
      const dyPx = ev.clientY - startY;
      if (!pushed && Math.hypot(dxPx, dyPx) < 2) return;
      if (!pushed) {
        pushed = true;
        pushHistory(
          mode === 'subtitle'
            ? '자막 드래그 이동'
            : mode === 'pan'
            ? '화면 위치 드래그'
            : mode === 'avatar-move'
            ? '아바타 PIP 위치 이동'
            : mode === 'avatar-resize'
            ? '아바타 PIP 크기 조절'
            : mode === 'ov-resize'
            ? '오버레이 크기 조절'
            : '오버레이 위치 이동'
        );
      }

      const dxNorm = dxPx / rect.width;
      const dyNorm = dyPx / rect.height;

      const setSnapLines = (snapV, snapH) => {
        if ($('snapGuideV')) $('snapGuideV').classList.toggle('hidden', !snapV);
        if ($('snapGuideH')) $('snapGuideH').classList.toggle('hidden', !snapH);
      };

      if (mode === 'avatar-move' && state.avatarPip && origAv) {
        let nx = Math.max(0, Math.min(1 - state.avatarPip.w, origAv.x + dxNorm));
        let ny = Math.max(0, Math.min(0.92, origAv.y + dyNorm));
        const cw = canvas.width || 1080;
        const ch = canvas.height || 1920;
        const approxH = state.avatarPip.w * (cw / ch);
        const snapV = Math.abs(nx + state.avatarPip.w / 2 - 0.5) < 0.022;
        const snapH = Math.abs(ny + approxH / 2 - 0.5) < 0.022;
        if (snapV) nx = 0.5 - state.avatarPip.w / 2;
        if (snapH) ny = 0.5 - approxH / 2;
        setSnapLines(snapV, snapH);
        state.avatarPip.x = Number(nx.toFixed(4));
        state.avatarPip.y = Number(ny.toFixed(4));
        if (domTarget) {
          domTarget.style.left = `${(state.avatarPip.x * 100).toFixed(2)}%`;
          domTarget.style.top = `${(state.avatarPip.y * 100).toFixed(2)}%`;
        }
        drawCurrent();
        showCanvasDragBadge(`아바타 위치 ${Math.round(state.avatarPip.x * 100)}%, ${Math.round(state.avatarPip.y * 100)}%${snapV || snapH ? ' · 중앙 정렬' : ''}`);
      } else if (mode === 'avatar-resize' && state.avatarPip && origAv) {
        setSnapLines(false, false);
        const nw = Math.max(0.12, Math.min(0.65, origAv.w + dxNorm));
        state.avatarPip.w = Number(nw.toFixed(4));
        state.avatarPip.h = state.avatarPip.w;
        if ($('avatarSizeSlider')) $('avatarSizeSlider').value = Math.round(state.avatarPip.w * 100);
        if ($('avatarSizeVal')) $('avatarSizeVal').textContent = `${Math.round(state.avatarPip.w * 100)}%`;
        if (domTarget) {
          domTarget.style.width = `${(state.avatarPip.w * 100).toFixed(2)}%`;
        }
        drawCurrent();
        showCanvasDragBadge(`아바타 크기 ${Math.round(state.avatarPip.w * 100)}%`);
      } else if (mode === 'tpl-badge-move') {
        setSnapLines(false, false);
        const nx = Math.max(-75, Math.min(75, origTplBadge.ox + dxNorm * 100));
        const ny = Math.max(-75, Math.min(75, origTplBadge.oy + dyNorm * 100));
        state.design.templateBadgeOffsetX = Number(nx.toFixed(1));
        state.design.templateBadgeOffsetY = Number(ny.toFixed(1));
        drawCurrent();
        const tb = getLastTemplateBadgeBox();
        if (tb && domTarget) {
          domTarget.style.left = `${(tb.x * 100).toFixed(2)}%`;
          domTarget.style.top = `${(tb.y * 100).toFixed(2)}%`;
        }
        showCanvasDragBadge(`배지 위치 X:${state.design.templateBadgeOffsetX >= 0 ? '+' : ''}${state.design.templateBadgeOffsetX}% · Y:${state.design.templateBadgeOffsetY >= 0 ? '+' : ''}${state.design.templateBadgeOffsetY}%`);
      } else if (mode === 'tpl-badge-resize') {
        setSnapLines(false, false);
        const ns = Math.max(0.5, Math.min(2.0, origTplBadge.scale + dxNorm * 2.2));
        state.design.templateBadgeScale = Number(ns.toFixed(2));
        drawCurrent();
        const tb = getLastTemplateBadgeBox();
        if (tb && domTarget) {
          domTarget.style.width = `${(tb.w * 100).toFixed(2)}%`;
          domTarget.style.height = `${(tb.h * 100).toFixed(2)}%`;
        }
        showCanvasDragBadge(`배지 크기 ${Math.round(state.design.templateBadgeScale * 100)}%`);
      } else if (mode === 'subtitle') {
        let nx = Math.max(-42, Math.min(42, origSubX + dxNorm * 100));
        const snapV = Math.abs(nx) < 2.2;
        if (snapV) nx = 0; // magnetic horizontal center snap!
        const ny = Math.max(-60, Math.min(40, origSubY + dyNorm * 100));
        scene.subtitleOffsetX = Number(nx.toFixed(1));
        scene.subtitleOffsetY = Number(ny.toFixed(1));
        drawCurrent();
        const sb = getLastSubtitleBox();
        const snapH = sb ? Math.abs(sb.y + sb.h / 2 - 0.5) < 0.025 : false;
        setSnapLines(snapV, snapH);
        if (sb && domTarget) {
          domTarget.style.left = `${(sb.x * 100).toFixed(2)}%`;
          domTarget.style.top = `${(sb.y * 100).toFixed(2)}%`;
        }
        showCanvasDragBadge(`자막 위치 X:${scene.subtitleOffsetX >= 0 ? '+' : ''}${scene.subtitleOffsetX}% · Y:${scene.subtitleOffsetY >= 0 ? '+' : ''}${scene.subtitleOffsetY}%${snapV ? ' · 중앙' : ''}`);
      } else if (mode === 'ov-move' && targetOv && origOv) {
        let nx = Math.max(0, Math.min(1 - targetOv.w, origOv.x + dxNorm));
        let ny = Math.max(0, Math.min(1 - targetOv.h, origOv.y + dyNorm));
        const snapV = Math.abs(nx + targetOv.w / 2 - 0.5) < 0.022;
        const snapH = Math.abs(ny + targetOv.h / 2 - 0.5) < 0.022;
        if (snapV) nx = 0.5 - targetOv.w / 2;
        if (snapH) ny = 0.5 - targetOv.h / 2;
        setSnapLines(snapV, snapH);
        targetOv.x = Number(nx.toFixed(4));
        targetOv.y = Number(ny.toFixed(4));
        if (domTarget) {
          domTarget.style.left = `${(targetOv.x * 100).toFixed(2)}%`;
          domTarget.style.top = `${(targetOv.y * 100).toFixed(2)}%`;
        }
        drawCurrent();
        showCanvasDragBadge(`위치 ${Math.round(targetOv.x * 100)}%, ${Math.round(targetOv.y * 100)}%${snapV || snapH ? ' · 중앙 정렬' : ''}`);
      } else if (mode === 'ov-resize' && targetOv && origOv) {
        setSnapLines(false, false);
        let nw = Math.max(0.06, Math.min(1 - targetOv.x, origOv.w + dxNorm));
        let nh = Math.max(0.04, Math.min(1 - targetOv.y, origOv.h + dyNorm));
        if (ev.shiftKey && origOv.h > 0.01) {
          const aspect = origOv.w / origOv.h;
          nh = Math.max(0.04, Math.min(1 - targetOv.y, nw / aspect));
        }
        targetOv.w = Number(nw.toFixed(4));
        targetOv.h = Number(nh.toFixed(4));
        if (domTarget) {
          domTarget.style.width = `${(targetOv.w * 100).toFixed(2)}%`;
          domTarget.style.height = `${(targetOv.h * 100).toFixed(2)}%`;
        }
        drawCurrent();
        showCanvasDragBadge(`크기 ${Math.round(targetOv.w * 100)}% × ${Math.round(targetOv.h * 100)}%`);
      } else if (mode === 'pan') {
        let nx = Math.max(-50, Math.min(50, origMediaX + dxNorm * 100));
        let ny = Math.max(-50, Math.min(50, origMediaY + dyNorm * 100));
        if (Math.abs(nx) < 1.5) nx = 0;
        if (Math.abs(ny) < 1.5) ny = 0;
        scene.mediaOffsetX = Math.round(nx);
        scene.mediaOffsetY = Math.round(ny);
        if ($('sceneMediaOffsetX')) $('sceneMediaOffsetX').value = scene.mediaOffsetX;
        if ($('sceneMediaOffsetXVal')) $('sceneMediaOffsetXVal').textContent = `${scene.mediaOffsetX > 0 ? '+' : ''}${scene.mediaOffsetX}%`;
        if ($('sceneMediaOffsetY')) $('sceneMediaOffsetY').value = scene.mediaOffsetY;
        if ($('sceneMediaOffsetYVal')) $('sceneMediaOffsetYVal').textContent = `${scene.mediaOffsetY > 0 ? '+' : ''}${scene.mediaOffsetY}%`;
        drawCurrent();
        showCanvasDragBadge(`📐 화면 이동 X:${scene.mediaOffsetX > 0 ? '+' : ''}${scene.mediaOffsetX}% · Y:${scene.mediaOffsetY > 0 ? '+' : ''}${scene.mediaOffsetY}%`);
      }
      updateTransformAndColorBadges(scene);
    };

    const onUp = (ev) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      try { layer.releasePointerCapture(ev.pointerId); } catch {}
      layer.classList.remove('dragging');
      if (domTarget && mode === 'subtitle') domTarget.classList.remove('active');
      activeCanvasDrag = null;
      if ($('snapGuideV')) $('snapGuideV').classList.add('hidden');
      if ($('snapGuideH')) $('snapGuideH').classList.add('hidden');
      hideCanvasDragBadge();
      renderCanvasInteractLayer();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  });
}

// --- Package B: Inspector Controls (Transform, Color Grading, Mosaic/Blur, PIP Image) ---
if ($('sceneMediaScale')) {
  $('sceneMediaScale').addEventListener('input', (e) => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene) return;
    pushSceneEditHistory('화면 확대');
    scene.mediaScale = Number(e.target.value) || 1;
    if ($('sceneMediaScaleVal')) $('sceneMediaScaleVal').textContent = `${scene.mediaScale.toFixed(2)}x`;
    updateTransformAndColorBadges(scene);
    drawCurrent();
  });
}
if ($('sceneMediaOffsetX')) {
  $('sceneMediaOffsetX').addEventListener('input', (e) => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene) return;
    pushSceneEditHistory('화면 좌우 이동');
    scene.mediaOffsetX = Number(e.target.value) || 0;
    if ($('sceneMediaOffsetXVal')) $('sceneMediaOffsetXVal').textContent = `${scene.mediaOffsetX > 0 ? '+' : ''}${scene.mediaOffsetX}%`;
    updateTransformAndColorBadges(scene);
    drawCurrent();
  });
}
if ($('sceneMediaOffsetY')) {
  $('sceneMediaOffsetY').addEventListener('input', (e) => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene) return;
    pushSceneEditHistory('화면 상하 이동');
    scene.mediaOffsetY = Number(e.target.value) || 0;
    if ($('sceneMediaOffsetYVal')) $('sceneMediaOffsetYVal').textContent = `${scene.mediaOffsetY > 0 ? '+' : ''}${scene.mediaOffsetY}%`;
    updateTransformAndColorBadges(scene);
    drawCurrent();
  });
}
if ($('btnFlipSceneH')) {
  $('btnFlipSceneH').addEventListener('click', () => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene) return;
    pushHistory('좌우 반전');
    scene.flipH = !scene.flipH;
    renderSceneInspector();
    drawCurrent();
    showToast(scene.flipH ? '↔ 선택한 컷을 좌우 반전했습니다.' : '↔ 좌우 반전을 해제했습니다.');
  });
}
if ($('btnResetSceneTransform')) {
  $('btnResetSceneTransform').addEventListener('click', () => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene) return;
    pushHistory('화면 변형 초기화');
    scene.mediaScale = 1;
    scene.mediaOffsetX = 0;
    scene.mediaOffsetY = 0;
    scene.flipH = false;
    renderSceneInspector();
    drawCurrent();
    showToast('↺ 이 컷의 확대·이동·반전을 초기화했습니다.');
  });
}
if ($('btnResetSceneSubtitlePos')) {
  $('btnResetSceneSubtitlePos').addEventListener('click', () => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene) return;
    pushHistory('자막 위치 초기화');
    scene.subtitleOffsetX = 0;
    scene.subtitleOffsetY = null;
    updateTransformAndColorBadges(scene);
    drawCurrent();
    showToast('↺ 이 컷의 자막 위치를 전체 기본값으로 되돌렸습니다.');
  });
}

const bindSceneColorSlider = (inputId, valId, key, label) => {
  if (!$(inputId)) return;
  $(inputId).addEventListener('input', (e) => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene) return;
    pushSceneEditHistory(`컷 ${label}`);
    scene[key] = Number(e.target.value);
    if ($(valId)) $(valId).textContent = `${scene[key]}%`;
    updateTransformAndColorBadges(scene);
    drawCurrent();
  });
};
bindSceneColorSlider('sceneBrightness', 'sceneBrightnessVal', 'brightness', '밝기');
bindSceneColorSlider('sceneContrast', 'sceneContrastVal', 'contrast', '대비');
bindSceneColorSlider('sceneSaturation', 'sceneSaturationVal', 'saturation', '채도');

if ($('btnResetSceneColor')) {
  $('btnResetSceneColor').addEventListener('click', () => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene) return;
    pushHistory('컷 색보정 초기화');
    scene.brightness = 100;
    scene.contrast = 100;
    scene.saturation = 100;
    renderSceneInspector();
    drawCurrent();
    showToast('↺ 이 컷의 개별 색보정을 초기화했습니다.');
  });
}

if ($('btnApplyColorAllScenes')) {
  $('btnApplyColorAllScenes').addEventListener('click', () => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene || !state.scenes.length) return;
    pushHistory('색보정 전체 컷 일괄 적용');
    const b = scene.brightness != null ? Number(scene.brightness) : 100;
    const c = scene.contrast != null ? Number(scene.contrast) : 100;
    const s = scene.saturation != null ? Number(scene.saturation) : 100;
    state.scenes.forEach((sc) => {
      sc.brightness = b;
      sc.contrast = c;
      sc.saturation = s;
    });
    drawCurrent();
    showToast(`📋 현재 색보정(밝기 ${b}% · 대비 ${c}% · 채도 ${s}%)을 전체 ${state.scenes.length}컷에 적용했습니다!`);
  });
}

if ($('btnMicRecordImageQuick')) {
  $('btnMicRecordImageQuick').addEventListener('click', () => {
    if ($('btnMicRecordScene')) $('btnMicRecordScene').click();
  });
}

function addMosaicOverlay(style = 'pixel') {
  const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
  if (!scene) return;
  stopPlayback();
  pushHistory(style === 'blur' ? '블러 박스 추가' : '모자이크 박스 추가');
  if (!Array.isArray(scene.overlays)) scene.overlays = [];
  const offset = (scene.overlays.length % 4) * 0.04;
  const ov = {
    id: `ov_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type: 'mosaic',
    style,
    x: Number((0.32 + offset).toFixed(3)),
    y: Number((0.34 + offset).toFixed(3)),
    w: 0.34,
    h: 0.14,
    strength: style === 'blur' ? 16 : 20,
    radius: 14,
  };
  scene.overlays.push(ov);
  selectedOverlayId = ov.id;
  if ($('foldSceneOverlays')) $('foldSceneOverlays').open = true;
  renderSceneOverlayList(scene);
  drawCurrent();
  showToast(style === 'blur' ? '🌫️ 블러 박스 추가! 캔버스에서 드래그해 가릴 위치로 옮기세요.' : '🟦 모자이크 박스 추가! 캔버스에서 드래그·크기 조절하세요.');
}

if ($('btnAddMosaicPixel')) $('btnAddMosaicPixel').addEventListener('click', () => addMosaicOverlay('pixel'));
if ($('btnAddMosaicBlur')) $('btnAddMosaicBlur').addEventListener('click', () => addMosaicOverlay('blur'));

if ($('btnAddPipImage') && $('inputPipImage')) {
  $('btnAddPipImage').addEventListener('click', () => {
    if (!state.scenes.find((s) => s.id === state.selectedSceneId)) return;
    $('inputPipImage').value = '';
    $('inputPipImage').click();
  });
  $('inputPipImage').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!file || !scene) return;
    stopPlayback();
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const img = await loadImageFromDataUrl(dataUrl);
      const canvasRatio = (canvas.width || 1080) / (canvas.height || 1920);
      const imgRatio = (img.naturalWidth || 1) / Math.max(1, img.naturalHeight || 1);
      const normW = 0.34;
      const normH = Math.max(0.08, Math.min(0.45, (normW * canvasRatio) / imgRatio));
      pushHistory('PIP 이미지 추가');
      if (!Array.isArray(scene.overlays)) scene.overlays = [];
      const ov = {
        id: `ov_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: 'pip',
        name: file.name.slice(0, 22),
        dataUrl,
        _img: img,
        x: 0.58,
        y: 0.14,
        w: Number(normW.toFixed(4)),
        h: Number(normH.toFixed(4)),
        radius: 16,
        border: true,
        shadow: true,
        opacity: 1,
      };
      scene.overlays.push(ov);
      selectedOverlayId = ov.id;
      if ($('foldSceneOverlays')) $('foldSceneOverlays').open = true;
      renderSceneOverlayList(scene);
      drawCurrent();
      showToast(`🖼️ PIP 이미지(${file.name}) 추가! 캔버스에서 드래그·우측 하단 핸들로 크기 조절하세요.`);
    } catch (err) {
      showToast(`PIP 이미지 불러오기 실패: ${err.message}`, 4000);
    }
  });
}

// --- Per-Scene Audio Controls (Volume, Mute Range, Waveform Drag, Local Mic Recording) ---
if ($('sceneClipVolume')) {
  $('sceneClipVolume').addEventListener('input', (e) => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene) return;
    pushSceneEditHistory('씬 볼륨');
    const val = Math.max(0, Math.min(100, Number(e.target.value) || 0));
    scene.clipVolume = val;
    if ($('sceneClipVolumeVal')) $('sceneClipVolumeVal').textContent = `${val}%`;
    if ($('btnMuteThisScene')) {
      const isMuted = val === 0;
      $('btnMuteThisScene').textContent = isMuted ? '🔊 소리 켜기' : '🔇 음소거';
      $('btnMuteThisScene').classList.toggle('btn-danger', isMuted);
      $('btnMuteThisScene').classList.toggle('btn-ghost', !isMuted);
    }
    renderSceneTimeline();
    drawSceneWaveform(scene, null);
  });
}

if ($('btnMuteThisScene')) {
  $('btnMuteThisScene').addEventListener('click', () => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene) return;
    pushHistory('씬 음소거 토글');
    const cur = scene.clipVolume != null ? Number(scene.clipVolume) : 100;
    scene.clipVolume = cur === 0 ? 100 : 0;
    renderSceneTimeline();
    renderSceneInspector();
    showToast(scene.clipVolume === 0 ? '🔇 선택한 씬의 원본 소리만 음소거했습니다.' : '🔊 선택한 씬의 원본 소리를 다시 켰습니다.');
  });
}

const handleMuteRangeInput = () => {
  const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
  if (!scene) return;
  pushSceneEditHistory('무음 구간 편집');
  const sRaw = $('sceneAudioMuteStart')?.value;
  const eRaw = $('sceneAudioMuteEnd')?.value;
  scene.audioMuteStart = sRaw !== '' && sRaw != null ? Math.max(0, Number(sRaw)) : null;
  scene.audioMuteEnd = eRaw !== '' && eRaw != null ? Math.max(0, Number(eRaw)) : null;
  renderSceneTimeline();
  drawSceneWaveform(scene, null);
};
if ($('sceneAudioMuteStart')) $('sceneAudioMuteStart').addEventListener('input', handleMuteRangeInput);
if ($('sceneAudioMuteEnd')) $('sceneAudioMuteEnd').addEventListener('input', handleMuteRangeInput);

if ($('btnClearMuteRange')) {
  $('btnClearMuteRange').addEventListener('click', () => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene) return;
    pushHistory('무음 구간 해제');
    scene.audioMuteStart = null;
    scene.audioMuteEnd = null;
    scene.audioMuteFadeIn = null;
    scene.audioMuteFadeOut = null;
    renderSceneTimeline();
    renderSceneInspector();
    showToast('🧹 선택한 컷의 구간 무음이 해제되었습니다.');
  });
}

// CapCut/Premiere-Grade Interactive Waveform: Drag-to-Mute + Corner Fade Handles + Edge Resize + Click-to-Seek
if ($('sceneWaveCanvas')) {
  const waveCanvas = $('sceneWaveCanvas');
  const getPointerCoords = (e) => {
    const rect = waveCanvas.getBoundingClientRect();
    const scaleX = waveCanvas.width / Math.max(1, rect.width);
    const scaleY = waveCanvas.height / Math.max(1, rect.height);
    const x = Math.max(0, Math.min(waveCanvas.width, (e.clientX - rect.left) * scaleX));
    const y = Math.max(0, Math.min(waveCanvas.height, (e.clientY - rect.top) * scaleY));
    const dur = activeWaveData?.duration || Number(state.scenes.find((s) => s.id === state.selectedSceneId)?.duration) || 3;
    const sec = (x / Math.max(1, waveCanvas.width)) * dur;
    return { x, y, sec, dur };
  };

  const hitTestWaveHandle = (scene, x, y, dur) => {
    const geo = getSceneMuteGeometry(scene, dur, waveCanvas.width);
    if (!geo.hasMute) return null;
    const topY = 12;
    const knobHitR = 11;
    const kxIn = Math.max(6, Math.min(waveCanvas.width - 6, geo.xFadeIn));
    const kxOut = Math.max(6, Math.min(waveCanvas.width - 6, geo.xFadeOut));
    // Priority 1: Top-left & top-right corner fade knobs
    const dIn = Math.hypot(x - kxIn, y - topY);
    const dOut = Math.hypot(x - kxOut, y - topY);
    if (dIn <= knobHitR && dIn <= dOut) return 'fade-in';
    if (dOut <= knobHitR) return 'fade-out';
    // Priority 2: Left & right mute range edges
    if (Math.abs(x - geo.x1) <= 7) return 'edge-start';
    if (Math.abs(x - geo.x2) <= 7) return 'edge-end';
    return null;
  };

  waveCanvas.addEventListener('pointerdown', (e) => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene || !activeWaveData) return;
    waveCanvas.setPointerCapture(e.pointerId);
    const { x, y, sec, dur } = getPointerCoords(e);
    const hit = hitTestWaveHandle(scene, x, y, dur);
    if (hit) {
      const geo = getSceneMuteGeometry(scene, dur, waveCanvas.width);
      waveDragState = {
        mode: hit,
        startSec: sec,
        curSec: sec,
        origStart: geo.mStart,
        origEnd: geo.mEnd,
        origFadeIn: geo.fadeIn,
        origFadeOut: geo.fadeOut,
      };
    } else {
      waveDragState = { mode: 'create', startSec: sec, curSec: sec };
    }
    drawSceneWaveform(scene, sec);
  });

  waveCanvas.addEventListener('pointermove', (e) => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene || !activeWaveData) return;
    const { x, y, sec, dur } = getPointerCoords(e);
    if (!waveDragState) {
      const hit = hitTestWaveHandle(scene, x, y, dur);
      waveCanvas.style.cursor = hit ? 'ew-resize' : 'crosshair';
      if (hit !== waveHoverTarget) {
        waveHoverTarget = hit;
        drawSceneWaveform(scene, null);
      }
      return;
    }
    waveDragState.curSec = sec;
    drawSceneWaveform(scene, waveDragState.mode === 'create' ? sec : null);
  });

  waveCanvas.addEventListener('pointerleave', () => {
    if (!waveDragState && waveHoverTarget) {
      waveHoverTarget = null;
      waveCanvas.style.cursor = 'crosshair';
      const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
      if (scene) drawSceneWaveform(scene, null);
    }
  });

  const finishWaveDrag = (e) => {
    if (!waveDragState) return;
    const drag = waveDragState;
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    const dur = activeWaveData?.duration || Number(scene?.duration) || 3;
    const geo = scene ? getSceneMuteGeometry(scene, dur, waveCanvas.width) : null;
    waveDragState = null;
    try { waveCanvas.releasePointerCapture(e.pointerId); } catch {}
    if (!scene || !geo) return;

    if (drag.mode === 'fade-in') {
      pushHistory('무음 진입 페이드 조절');
      scene.audioMuteFadeIn = Number(geo.fadeIn.toFixed(2));
      renderSceneInspector();
      showToast(`🎚️ 무음 진입 페이드(서서히 줄임): ${scene.audioMuteFadeIn.toFixed(2)}초`);
    } else if (drag.mode === 'fade-out') {
      pushHistory('무음 해제 페이드 조절');
      scene.audioMuteFadeOut = Number(geo.fadeOut.toFixed(2));
      renderSceneInspector();
      showToast(`🎚️ 무음 해제 페이드(서서히 커짐): ${scene.audioMuteFadeOut.toFixed(2)}초`);
    } else if (drag.mode === 'edge-start' || drag.mode === 'edge-end') {
      pushHistory('무음 구간 경계 조절');
      scene.audioMuteStart = Number(geo.mStart.toFixed(2));
      scene.audioMuteEnd = Number(geo.mEnd.toFixed(2));
      renderSceneTimeline();
      renderSceneInspector();
      showToast(`🔇 무음 구간 조절됨 (${scene.audioMuteStart.toFixed(2)}s ~ ${scene.audioMuteEnd.toFixed(2)}s)`);
    } else {
      const startSec = Math.min(drag.startSec, drag.curSec);
      const endSec = Math.max(drag.startSec, drag.curSec);
      if (endSec - startSec >= 0.08) {
        pushHistory('파형 구간 무음 지정');
        scene.audioMuteStart = Number(startSec.toFixed(2));
        scene.audioMuteEnd = Number(endSec.toFixed(2));
        if (scene.audioMuteFadeIn == null) scene.audioMuteFadeIn = 0.12;
        if (scene.audioMuteFadeOut == null) scene.audioMuteFadeOut = 0.12;
        renderSceneTimeline();
        renderSceneInspector();
        showToast(`🔇 구간 무음 적용됨 (${scene.audioMuteStart.toFixed(2)}s ~ ${scene.audioMuteEnd.toFixed(2)}s · 노란 모서리 점으로 페이드 조절)`);
      } else {
        // Single click -> seek preview directly to this moment inside the scene!
        stopPlayback();
        let sceneGlobalStart = 0;
        for (const sc of state.scenes) {
          if (sc.id === scene.id) break;
          sceneGlobalStart += Number(sc.duration) || 2.5;
        }
        const cStart = Number(scene.clipStart) || 0;
        const offsetInScene = Math.max(0, Math.min(Number(scene.duration) - 0.05, startSec - cStart));
        state.playback.currentTime = sceneGlobalStart + offsetInScene;
        drawCurrent();
        drawSceneWaveform(scene, startSec);
      }
    }
  };
  waveCanvas.addEventListener('pointerup', finishWaveDrag);
  waveCanvas.addEventListener('pointercancel', finishWaveDrag);
}

// Per-Scene Local PC Microphone Recorder (100% Free, Zero Quota!)
let micRecorder = null;
let micStream = null;
let micChunks = [];
let micTimer = null;
let micStartMs = 0;
let micTargetSceneId = null;

function stopMicRecordingCleanup() {
  if (micTimer) {
    clearInterval(micTimer);
    micTimer = null;
  }
  if (micStream) {
    micStream.getTracks().forEach((t) => t.stop());
    micStream = null;
  }
  const btn = $('btnMicRecordScene');
  if (btn) {
    btn.classList.remove('btn-recording');
    btn.textContent = '🎤 이 씬 마이크 녹음';
  }
}

if ($('btnMicRecordScene')) {
  $('btnMicRecordScene').addEventListener('click', async () => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene) return;

    // If currently recording -> stop and apply!
    if (micRecorder && micRecorder.state === 'recording') {
      micRecorder.stop();
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('이 브라우저에서는 마이크 녹음을 지원하지 않습니다.', 4000);
      return;
    }

    try {
      stopPlayback();
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micChunks = [];
      micTargetSceneId = scene.id;
      micRecorder = new MediaRecorder(micStream);
      micRecorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) micChunks.push(ev.data);
      };
      micRecorder.onstop = async () => {
        stopMicRecordingCleanup();
        const blob = new Blob(micChunks, { type: micRecorder.mimeType || 'audio/webm' });
        micRecorder = null;
        if (blob.size < 200) {
          showToast('녹음 시간이 너무 짧습니다. 다시 시도해 주세요.');
          return;
        }
        try {
          const targetScene = state.scenes.find((s) => s.id === micTargetSceneId);
          if (!targetScene) return;
          pushHistory('마이크 씬 녹음');
          const arr = await blob.arrayBuffer();
          targetScene._voiceClip = await audioEngine.decodeTrimmedVoiceClip(arr);
          targetScene.clipVolume = 0; // Mute original voice ONLY on this re-recorded scene!
          state.audio.enableTtsVoice = true;
          const res = audioEngine.rebuildSyncedVoiceTrack(state.scenes, state.audio.ttsSyncMode || 'fit-speed');
          applyAudioAndFxState();
          renderSceneTimeline();
          renderSceneInspector();
          drawCurrent();
          if ($('voiceStatus')) $('voiceStatus').textContent = `✅ 마이크 녹음 반영 (${res.duration.toFixed(1)}초)`;
          showToast(`🎤 마이크 녹음 적용 완료! (${targetScene._voiceClip.duration.toFixed(1)}초 · 이 씬 원본 음소거됨)`, 4200);
        } catch (err) {
          showToast(`마이크 녹음 처리 실패: ${err.message}`, 4500);
        }
      };

      micRecorder.start();
      micStartMs = Date.now();
      const btn = $('btnMicRecordScene');
      btn.classList.add('btn-recording');
      btn.textContent = '⏹ 녹음 중지 (0.0s)';
      micTimer = setInterval(() => {
        const sec = ((Date.now() - micStartMs) / 1000).toFixed(1);
        if (btn) btn.textContent = `⏹ 녹음 중지 (${sec}s)`;
      }, 150);
      showToast('🎤 녹음 시작! 대사를 읽고 [⏹ 녹음 중지]를 눌러주세요.');
    } catch (err) {
      stopMicRecordingCleanup();
      showToast(`마이크 권한을 허용해 주세요 (${err.message})`, 4500);
    }
  });
}

function moveSelectedScene(dir) {
  const idx = state.scenes.findIndex((s) => s.id === state.selectedSceneId);
  const target = idx + dir;
  if (idx < 0 || target < 0 || target >= state.scenes.length) return;
  pushHistory('컷 순서 이동');
  const [moved] = state.scenes.splice(idx, 1);
  state.scenes.splice(target, 0, moved);
  renderSceneTimeline();
  drawCurrent();
  showToast(`🔀 컷 순서가 #${target + 1} 위치로 이동했습니다.`);
}
if ($('btnMoveScenePrev')) $('btnMoveScenePrev').addEventListener('click', () => moveSelectedScene(-1));
if ($('btnMoveSceneNext')) $('btnMoveSceneNext').addEventListener('click', () => moveSelectedScene(1));

if ($('btnSplitScene')) {
  $('btnSplitScene').addEventListener('click', () => {
    const idx = state.scenes.findIndex((s) => s.id === state.selectedSceneId);
    if (idx < 0) return;
    const sc = state.scenes[idx];
    const totalDur = Math.max(0.2, Number(sc.duration) || 2.4);
    if (totalDur < 0.4) {
      showToast('컷 길이가 너무 짧아(0.4초 미만) 더 이상 분할할 수 없습니다.');
      return;
    }

    // Compute selected scene's global start time so we can split EXACTLY at the playhead!
    let sceneStart = 0;
    for (let i = 0; i < idx; i++) {
      sceneStart += Math.max(0.2, Number(state.scenes[i].duration) || 2.2);
    }
    const localAtPlayhead = state.playback.currentTime - sceneStart;
    const usePlayhead = localAtPlayhead >= 0.2 && totalDur - localAtPlayhead >= 0.2;
    const splitLocal = usePlayhead ? Number(localAtPlayhead.toFixed(2)) : Number((totalDur / 2).toFixed(2));
    const firstDur = Math.max(0.2, splitLocal);
    const secondDur = Math.max(0.2, Number((totalDur - firstDur).toFixed(2)));

    pushHistory(usePlayhead ? '플레이헤드 정밀 분할' : '컷 중앙 분할');
    const start = Number(sc.clipStart || 0);
    const clipAsset = state.assets.find((a) => a.id === sc.assetId);
    const isVideo = clipAsset?.type === 'video';
    const vidMaxDur = isVideo ? Math.max(0.2, Number(clipAsset.duration) || totalDur || 3) : totalDur;
    const isNormalSpeed = !sc.speedMode || sc.speedMode === 'normal';
    const end =
      sc.clipEnd != null
        ? Math.min(vidMaxDur, Number(sc.clipEnd))
        : isNormalSpeed
        ? Math.min(vidMaxDur, start + totalDur)
        : vidMaxDur;
    const ratio = Math.max(0.05, Math.min(0.95, firstDur / totalDur));
    const { mappedP } = computeSpeedRamp(sc.speedMode || 'normal', ratio);
    const splitClipTime = isNormalSpeed
      ? Number(Math.min(end, start + firstDur).toFixed(2))
      : Number((start + mappedP * Math.max(0.1, end - start)).toFixed(2));
    const secondEnd = isNormalSpeed
      ? Number(Math.min(vidMaxDur, splitClipTime + secondDur).toFixed(2))
      : end;

    // Preserve per-scene mute range & corner fades accurately across the split boundary
    const hasMute = sc.audioMuteStart != null && sc.audioMuteEnd != null && Number(sc.audioMuteEnd) > Number(sc.audioMuteStart);
    const firstMute =
      hasMute && Number(sc.audioMuteStart) < splitClipTime
        ? { audioMuteStart: Number(sc.audioMuteStart), audioMuteEnd: Math.min(Number(sc.audioMuteEnd), splitClipTime), audioMuteFadeIn: sc.audioMuteFadeIn ?? null, audioMuteFadeOut: sc.audioMuteFadeOut ?? null }
        : { audioMuteStart: null, audioMuteEnd: null, audioMuteFadeIn: null, audioMuteFadeOut: null };
    const secondMute =
      hasMute && Number(sc.audioMuteEnd) > splitClipTime
        ? { audioMuteStart: Math.max(Number(sc.audioMuteStart), splitClipTime), audioMuteEnd: Number(sc.audioMuteEnd), audioMuteFadeIn: sc.audioMuteFadeIn ?? null, audioMuteFadeOut: sc.audioMuteFadeOut ?? null }
        : { audioMuteStart: null, audioMuteEnd: null, audioMuteFadeIn: null, audioMuteFadeOut: null };

    const cloneOverlays = (list) =>
      Array.isArray(list) ? list.map(({ _img, ...ov }) => ({ ...ov, id: `ov_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` })) : undefined;

    const firstHalf = {
      ...sc,
      duration: firstDur,
      clipStart: start,
      clipEnd: splitClipTime,
      ...firstMute,
      ...(Array.isArray(sc.overlays) ? { overlays: cloneOverlays(sc.overlays) } : {}),
    };
    const secondHalf = {
      ...sc,
      id: `sc_${Date.now()}_split`,
      duration: secondDur,
      clipStart: splitClipTime,
      clipEnd: secondEnd,
      headline: sc.headline ? '' : sc.headline,
      transition: isVideo ? 'none' : sc.transition || 'inherit',
      ...secondMute,
      ...(Array.isArray(sc.overlays) ? { overlays: cloneOverlays(sc.overlays) } : {}),
      _voiceClip: null,
    };
    state.scenes.splice(idx, 1, firstHalf, secondHalf);
    state.selectedSceneId = secondHalf.id;
    state.playback.currentTime = sceneStart + firstDur + 0.02;
    resetTransitionCache();
    if (state.scenes.some((s) => s._voiceClip)) {
      audioEngine.rebuildSyncedVoiceTrack(state.scenes, state.audio.ttsSyncMode || 'fit-speed');
    }
    renderSceneTimeline();
    renderSceneInspector();
    drawCurrent();
    showToast(
      usePlayhead
        ? `✂️ 플레이헤드 위치(${firstDur.toFixed(2)}s) 정밀 분할! (앞 ${firstDur.toFixed(2)}s / 뒤 ${secondDur.toFixed(2)}s${isVideo ? ' · 뒷컷 하드컷 연결' : ''})`
        : `✂️ 컷 중앙(50%)에서 분할했습니다 (앞 ${firstDur.toFixed(2)}s / 뒤 ${secondDur.toFixed(2)}s)`,
      3600
    );
  });
}

if ($('btnDupScene')) {
  $('btnDupScene').addEventListener('click', () => {
    const idx = state.scenes.findIndex((s) => s.id === state.selectedSceneId);
    if (idx < 0) return;
    pushHistory('컷 복제');
    const src = state.scenes[idx];
    const copy = {
      ...src,
      id: `sc_${Date.now()}_dup`,
      ...(Array.isArray(src.overlays)
        ? { overlays: src.overlays.map(({ _img, ...ov }) => ({ ...ov, id: `ov_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` })) }
        : {}),
      _voiceClip: null,
    };
    state.scenes.splice(idx + 1, 0, copy);
    state.selectedSceneId = copy.id;
    renderSceneTimeline();
    renderSceneInspector();
    drawCurrent();
    showToast('📋 현재 컷을 바로 뒤에 복제했습니다.');
  });
}

$('btnAddScene').addEventListener('click', () => {
  pushHistory('씬 추가');
  const newScene = {
    id: `sc_${Date.now()}`,
    role: 'feature',
    duration: 2.5,
    badge: `POINT 0${state.scenes.length + 1}`,
    headline: '새 릴스 컷\n핵심 카피 입력',
    subtext: '보조 설명 문구를 입력하세요',
    narration: '새로운 컷의 나레이션입니다.',
    motion: 'zoom-in',
    assetId: state.assets[0]?.id || null,
  };
  state.scenes.push(newScene);
  state.selectedSceneId = newScene.id;
  renderSceneTimeline();
  renderSceneInspector();
  drawCurrent();
});

$('btnDeleteScene').addEventListener('click', () => {
  if (state.scenes.length <= 1) {
    showToast('최소 1개 이상의 씬이 필요합니다.');
    return;
  }
  pushHistory('씬 삭제');
  state.scenes = state.scenes.filter((s) => s.id !== state.selectedSceneId);
  state.selectedSceneId = state.scenes[0]?.id || null;
  state.playback.currentTime = 0;
  renderSceneTimeline();
  renderSceneInspector();
  drawCurrent();
  showToast('선택한 컷을 삭제했습니다.', 5500, { label: '되돌리기', onClick: undoHistory });
});

// Playback, Frame Step, Preview Speed, Ruler Scrub & Timeline Zoom
const PREVIEW_RATES = [0.5, 1.0, 1.5, 2.0];

function setPreviewRate(rate, announce = false) {
  const valid = PREVIEW_RATES.reduce((prev, cur) => (Math.abs(cur - rate) < Math.abs(prev - rate) ? cur : prev), 1.0);
  const wasPlaying = state.playback.isPlaying;
  state.playback.previewRate = valid;
  if ($('previewSpeedSelect')) $('previewSpeedSelect').value = String(valid);
  if (wasPlaying) {
    stopPlayback();
    startPlayback();
  }
  if (announce) {
    showToast(`⏩ 미리보기 배속: ${valid.toFixed(1)}x${valid !== 1 ? ' (내보내기는 1.0x 유지)' : ''}`);
  }
}

function stepFrame(deltaSec) {
  if (!state.scenes.length) return;
  stopPlayback();
  resetTransitionCache();
  const total = getTotalDuration(state.scenes);
  state.playback.currentTime = Math.max(0, Math.min(total, state.playback.currentTime + deltaSec));
  const info = getSceneAtTime(state.scenes, state.playback.currentTime);
  if (info && info.scene.id !== state.selectedSceneId) {
    state.selectedSceneId = info.scene.id;
    renderSceneTimeline();
    renderSceneInspector();
  }
  drawCurrent();
  if (info && activeWaveData) {
    const cStart = Number(info.scene.clipStart) || 0;
    drawSceneWaveform(info.scene, cStart + info.localTime);
  }
}

$('btnPlayPause').addEventListener('click', () => {
  if (state.playback.isPlaying) stopPlayback();
  else startPlayback();
});

$('btnRestart').addEventListener('click', () => {
  stopPlayback();
  state.playback.currentTime = 0;
  drawCurrent();
  startPlayback();
});

if ($('btnStepBack')) {
  $('btnStepBack').addEventListener('click', (e) => stepFrame(e.shiftKey ? -0.5 : -(1 / 30)));
}
if ($('btnStepFwd')) {
  $('btnStepFwd').addEventListener('click', (e) => stepFrame(e.shiftKey ? 0.5 : 1 / 30));
}
if ($('previewSpeedSelect')) {
  $('previewSpeedSelect').addEventListener('change', (e) => setPreviewRate(Number(e.target.value) || 1.0, true));
}

if ($('btnTimelineZoomIn')) {
  $('btnTimelineZoomIn').addEventListener('click', () => {
    timelinePxPerSec = Math.min(180, Math.round(timelinePxPerSec * 1.35));
    renderSceneTimeline();
  });
}
if ($('btnTimelineZoomOut')) {
  $('btnTimelineZoomOut').addEventListener('click', () => {
    timelinePxPerSec = Math.max(2, Math.round(timelinePxPerSec / 1.4));
    renderSceneTimeline();
  });
}
if ($('btnTimelineZoomFit')) {
  $('btnTimelineZoomFit').addEventListener('click', () => {
    const vp = $('timelineViewport');
    const total = getTotalDuration(state.scenes);
    if (vp && total > 0) {
      const avail = Math.max(240, vp.clientWidth - 20);
      timelinePxPerSec = Math.max(2, Math.min(180, Math.floor(avail / total)));
      renderSceneTimeline();
      vp.scrollLeft = 0;
    }
  });
}

// Interactive Ruler Click & Drag Scrubbing
if ($('timelineRuler')) {
  const ruler = $('timelineRuler');
  let rulerScrubbing = false;
  const scrubAtClientX = (clientX) => {
    const rect = ruler.getBoundingClientRect();
    const x = Math.max(0, clientX - rect.left);
    const t = timelineXToTime(x);
    state.playback.currentTime = t;
    const info = getSceneAtTime(state.scenes, t);
    if (info && info.scene.id !== state.selectedSceneId) {
      state.selectedSceneId = info.scene.id;
      renderSceneTimeline();
      renderSceneInspector();
    }
    drawCurrent();
  };
  ruler.addEventListener('pointerdown', (e) => {
    if (!state.scenes.length) return;
    stopPlayback();
    resetTransitionCache();
    rulerScrubbing = true;
    ruler.setPointerCapture(e.pointerId);
    scrubAtClientX(e.clientX);
  });
  ruler.addEventListener('pointermove', (e) => {
    if (!rulerScrubbing) return;
    scrubAtClientX(e.clientX);
  });
  const endRulerScrub = (e) => {
    if (!rulerScrubbing) return;
    rulerScrubbing = false;
    try { ruler.releasePointerCapture(e.pointerId); } catch {}
  };
  ruler.addEventListener('pointerup', endRulerScrub);
  ruler.addEventListener('pointercancel', endRulerScrub);
}

$('timelineScrubber').addEventListener('input', (e) => {
  stopPlayback();
  resetTransitionCache();
  const total = getTotalDuration(state.scenes);
  state.playback.currentTime = (Number(e.target.value) / 1000) * total;
  const info = getSceneAtTime(state.scenes, state.playback.currentTime);
  if (info && info.scene.id !== state.selectedSceneId) {
    state.selectedSceneId = info.scene.id;
    renderSceneTimeline();
    renderSceneInspector();
  }
  drawCurrent();
});

// Audio Controls
$('bgmPreset').addEventListener('change', (e) => {
  state.audio.bgmPreset = e.target.value;
  $('customBgmWrap').style.display = e.target.value === 'custom' ? 'flex' : 'none';
  if (typeof renderMultiTrackLanes === 'function') renderMultiTrackLanes();
});

$('bgmVolume').addEventListener('input', (e) => {
  state.audio.bgmVolume = Number(e.target.value);
  $('bgmVolumeVal').textContent = `${state.audio.bgmVolume}%`;
  audioEngine.setBgmVolume(state.audio.bgmVolume / 100);
});

// 50-Tester Top #1 Request: Instant 5-Second BGM Preview Button
let bgmPreviewTimer = null;
function stopBgmPreview() {
  if (bgmPreviewTimer) {
    clearTimeout(bgmPreviewTimer);
    bgmPreviewTimer = null;
    if (!state.playback.isPlaying) audioEngine.stop();
    if ($('btnPreviewBgm')) $('btnPreviewBgm').textContent = '▶ 5초 미리듣기';
  }
}
if ($('btnPreviewBgm')) {
  $('btnPreviewBgm').addEventListener('click', () => {
    if (bgmPreviewTimer) {
      stopBgmPreview();
      return;
    }
    if (state.audio.bgmPreset === 'none') {
      showToast('🔇 BGM 없음이 선택되어 있습니다. 다른 BGM을 골라주세요.');
      return;
    }
    if (state.audio.bgmPreset === 'custom' && !audioEngine.customBgmBuffer) {
      showToast('먼저 커스텀 BGM(MP3/WAV) 파일을 올려주세요.');
      return;
    }
    stopPlayback();
    audioEngine.start({
      preset: state.audio.bgmPreset,
      volume: Math.max(0.25, state.audio.bgmVolume / 100),
      offsetSec: 0,
      bgmStartOffset: Number(state.audio.bgmStartOffset) || 0,
      bgmFadeIn: 0.25,
      enableBgm: true,
      enableTts: false,
      enableClipAudio: false,
      enableSfx: false,
    });
    $('btnPreviewBgm').textContent = '⏹ 미리듣기 중지';
    bgmPreviewTimer = setTimeout(() => stopBgmPreview(), 5000);
  });
}

if ($('bgmStartOffset')) {
  $('bgmStartOffset').addEventListener('input', (e) => {
    state.audio.bgmStartOffset = Math.max(0, Number(e.target.value) || 0);
    if ($('bgmStartOffsetVal')) $('bgmStartOffsetVal').textContent = `${state.audio.bgmStartOffset.toFixed(1)}초`;
  });
}
if ($('bgmFadeIn')) {
  $('bgmFadeIn').addEventListener('input', (e) => {
    state.audio.bgmFadeIn = Math.max(0, Math.min(5, Number(e.target.value) || 0));
    if ($('bgmFadeInVal')) $('bgmFadeInVal').textContent = `${state.audio.bgmFadeIn.toFixed(1)}초`;
  });
}
if ($('bgmFadeOut')) {
  $('bgmFadeOut').addEventListener('input', (e) => {
    state.audio.bgmFadeOut = Math.max(0, Math.min(5, Number(e.target.value) || 0));
    if ($('bgmFadeOutVal')) $('bgmFadeOutVal').textContent = `${state.audio.bgmFadeOut.toFixed(1)}초`;
  });
}

// Package C: Beat Markers & Batch Split at Beats
function addBeatMarkerAtPlayhead() {
  if (!state.scenes.length) return;
  const t = Number(state.playback.currentTime.toFixed(2));
  if (!Array.isArray(state.beatMarkers)) state.beatMarkers = [];
  if (state.beatMarkers.some((v) => Math.abs(v - t) < 0.08)) {
    showToast(`🥁 이미 ${t.toFixed(2)}s 근처에 비트 마커가 있습니다.`);
    return;
  }
  pushHistory('비트 마커 찍기');
  state.beatMarkers.push(t);
  state.beatMarkers.sort((a, b) => a - b);
  renderSceneTimeline();
  showToast(`🥁 비트 마커 찍힘 (${t.toFixed(2)}s · 총 ${state.beatMarkers.length}개)`);
}

if ($('btnAddBeatMarker')) $('btnAddBeatMarker').addEventListener('click', addBeatMarkerAtPlayhead);
if ($('btnClearBeatMarkers')) {
  $('btnClearBeatMarkers').addEventListener('click', () => {
    if (!state.beatMarkers?.length) return;
    pushHistory('비트 마커 비우기');
    state.beatMarkers = [];
    renderSceneTimeline();
    showToast('🧹 모든 비트 마커를 비웠습니다.');
  });
}
if ($('btnSplitAtBeats')) {
  $('btnSplitAtBeats').addEventListener('click', () => {
    const markers = [...(state.beatMarkers || [])].sort((a, b) => b - a);
    if (!markers.length) {
      showToast('먼저 재생하면서 [B] 키로 비트 마커를 찍어주세요!');
      return;
    }
    stopPlayback();
    pushHistory('비트 마커 일괄 분할');
    let splitCount = 0;
    for (const mSec of markers) {
      let acc = 0;
      for (let i = 0; i < state.scenes.length; i++) {
        const sc = state.scenes[i];
        const dur = Math.max(0.2, Number(sc.duration) || 2.5);
        const local = mSec - acc;
        if (local >= 0.25 && dur - local >= 0.25) {
          const firstDur = Number(local.toFixed(2));
          const secondDur = Number((dur - firstDur).toFixed(2));
          const start = Number(sc.clipStart || 0);
          const asset = state.assets.find((a) => a.id === sc.assetId);
          const isVideo = asset?.type === 'video';
          const end = sc.clipEnd != null ? Number(sc.clipEnd) : Number(asset?.duration || dur);
          const { mappedP } = computeSpeedRamp(sc.speedMode || 'normal', firstDur / dur);
          const splitClip = Number((start + mappedP * Math.max(0.1, end - start)).toFixed(2));
          const firstHalf = { ...sc, duration: firstDur, clipStart: start, clipEnd: splitClip };
          const secondHalf = {
            ...sc,
            id: `sc_${Date.now()}_beat_${splitCount}`,
            duration: secondDur,
            clipStart: splitClip,
            clipEnd: end,
            headline: '',
            transition: isVideo ? 'none' : sc.transition || 'inherit',
            _voiceClip: null,
          };
          state.scenes.splice(i, 1, firstHalf, secondHalf);
          splitCount++;
          break;
        }
        acc += dur;
      }
    }
    resetTransitionCache();
    renderSceneTimeline();
    renderSceneInspector();
    drawCurrent();
    showToast(splitCount > 0 ? `✂️ 비트 마커 기준으로 ${splitCount}회 칼박 분할 완료!` : '분할 가능한 위치에 비트 마커가 없습니다.');
  });
}

// Package C: Per-Scene Multi-Cue Subtitles & Gemini AI Auto-STT
if ($('btnAddSubCue')) {
  $('btnAddSubCue').addEventListener('click', () => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene) return;
    pushHistory('다중 자막 추가');
    if (!Array.isArray(scene.subCues)) scene.subCues = [];
    const dur = Math.max(0.4, Number(scene.duration) || 3);
    const lastCue = scene.subCues[scene.subCues.length - 1];
    const startT = lastCue ? Number(Math.min(dur - 0.2, Number(lastCue.end) || 0).toFixed(1)) : 0;
    const endT = Number(Math.min(dur, Math.max(startT + 0.5, startT + dur / 2)).toFixed(1));
    scene.subCues.push({
      start: startT,
      end: endT,
      text: scene.subCues.length === 0 ? scene.headline || '첫 번째 메인 자막' : '다음 구간 메인 자막',
      subtext: scene.subCues.length === 0 ? scene.subtext || '' : '',
    });
    scene.subCues.sort((a, b) => a.start - b.start);
    if ($('foldSceneSubCues')) $('foldSceneSubCues').open = true;
    renderSceneSubCueList(scene);
    drawCurrent();
  });
}

if ($('btnAutoSplitSubCues')) {
  $('btnAutoSplitSubCues').addEventListener('click', () => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene) return;
    const sourceText = (scene.narration || scene.headline || '').replace(/\n/g, ' ').trim();
    let chunks = [];
    if (sourceText) {
      const rawParts = sourceText
        .split(/[.!?·]|(?<!\d),|,(?!\d)|\s{2,}/)
        .map((s) => s.trim())
        .filter(Boolean);
      chunks = rawParts;
      if (chunks.length < 2) {
        const words = sourceText.split(/\s+/).filter(Boolean);
        if (words.length >= 2) {
          const mid = Math.ceil(words.length / 2);
          chunks = [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
        } else {
          chunks = [sourceText, '두 번째 구간 메인 자막'];
        }
      }
    } else {
      chunks = ['첫 번째 구간 메인 자막', '두 번째 구간 메인 자막'];
    }
    const dur = Math.max(0.6, Number(scene.duration) || 3);
    const step = dur / Math.max(1, chunks.length);
    pushHistory('초단위 분할 자막 생성');
    scene.showSubtitle = true;
    scene.subCues = chunks.map((text, idx) => ({
      start: Number((idx * step).toFixed(2)),
      end: Number(((idx + 1) * step).toFixed(2)),
      text,
      subtext: idx === 0 ? scene.subtext || '' : '',
    }));
    if ($('foldSceneSubCues')) $('foldSceneSubCues').open = true;
    renderSceneSubCueList(scene);
    drawCurrent();
    showToast(`⏱️ 컷을 자르지 않고 ${chunks.length}개 초단위 구간(메인+보조 자막)으로 나누었습니다!`);
  });
}

if ($('btnClearSubCues')) {
  $('btnClearSubCues').addEventListener('click', () => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene || !scene.subCues?.length) return;
    pushHistory('다중 자막 비우기');
    scene.subCues = [];
    renderSceneSubCueList(scene);
    drawCurrent();
    showToast('🧹 다중 자막 큐를 비우고 기본 자막으로 전환했습니다.');
  });
}

if ($('btnAutoSttScene')) {
  $('btnAutoSttScene').addEventListener('click', async () => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene) return;
    const asset = state.assets.find((a) => a.id === scene.assetId);
    if (!asset || asset.type !== 'video') {
      showToast('🤖 AI 자동자막은 음성이 포함된 MP4 영상 컷에서 사용할 수 있습니다.');
      return;
    }
    if (!state.settings.geminiKey?.trim()) {
      showToast('⚙️ Gemini API 키를 입력하면 영상 목소리를 자동으로 자막화해 드립니다!', 4000);
      if ($('settingsModal')) $('settingsModal').classList.remove('hidden');
      return;
    }
    const btn = $('btnAutoSttScene');
    const origLabel = btn.textContent;
    btn.disabled = true;
    btn.textContent = '⏳ 음성 분석중...';
    try {
      const cStart = Number(scene.clipStart) || 0;
      const cEnd = scene.clipEnd != null ? Number(scene.clipEnd) : Number(asset.duration || scene.duration || 5);
      const wav = await audioEngine.extractClipWavBase64(asset.dataUrl, cStart, cEnd);
      const res = await generateAutoSubtitlesFromWav(wav.base64, Number(scene.duration) || wav.duration, state.settings);
      if (!res.cues.length) {
        showToast('🔇 이 구간에서 인식된 한국어 발화가 없습니다.', 3500);
      } else {
        pushHistory('AI 자동 자막(STT)');
        scene.subCues = res.cues;
        scene.headline = res.cues[0].text;
        scene.narration = res.cues.map((c) => c.text.replace(/[\[\]]/g, '')).join(' ');
        if ($('foldSceneSubCues')) $('foldSceneSubCues').open = true;
        renderSceneTimeline();
        renderSceneInspector();
        drawCurrent();
        showToast(`🤖 AI 자동자막 완료! (${res.cues.length}개 타임코드 자막 생성 · ${res.modelUsed})`, 4200);
      }
    } catch (err) {
      showToast(`AI 자동자막 오류: ${err.message}`, 4500);
    } finally {
      btn.disabled = false;
      btn.textContent = origLabel;
    }
  });
}

if ($('sfxVolume')) {
  $('sfxVolume').addEventListener('input', (e) => {
    state.audio.sfxVolume = Number(e.target.value);
    $('sfxVolumeVal').textContent = `${state.audio.sfxVolume}%`;
    audioEngine.setSfxVolume(state.audio.sfxVolume / 100);
  });
}

$('inputCustomBgm').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    showToast('🎵 음악 파일을 불러오는 중...');
    await audioEngine.loadCustomBgm(file);
    const dur = Math.max(0.1, Number(audioEngine.customBgmBuffer?.duration) || 0);
    const mm = String(Math.floor(dur / 60)).padStart(2, '0');
    const ss = String(Math.floor(dur % 60)).padStart(2, '0');
    state.audio.bgmPreset = 'custom';
    state.audio.enableBgm = true;
    state.audio.bgmStartOffset = 0;
    if ($('bgmPreset')) $('bgmPreset').value = 'custom';
    if ($('customBgmWrap')) $('customBgmWrap').style.display = 'flex';
    if ($('btnClearCustomBgm')) $('btnClearCustomBgm').classList.remove('hidden');
    if ($('customBgmName')) $('customBgmName').textContent = `✅ ${file.name} (${mm}:${ss})`;
    if ($('bgmStartOffset')) {
      $('bgmStartOffset').max = String(Math.max(1, Math.floor(dur)));
      $('bgmStartOffset').value = '0';
    }
    if ($('bgmStartOffsetVal')) $('bgmStartOffsetVal').textContent = '0.0초';
    if (typeof renderMultiTrackLanes === 'function') renderMultiTrackLanes();
    showToast(`🎵 [${file.name}] 배경음악이 적용되었습니다! (${mm}:${ss})`);
  } catch (err) {
    console.error('[Custom BGM load error]', err);
    showToast('⚠️ 이 오디오 파일은 브라우저에서 읽을 수 없습니다. MP3 또는 WAV 파일로 올려주세요.');
  } finally {
    e.target.value = '';
  }
});

if ($('btnClearCustomBgm')) {
  $('btnClearCustomBgm').addEventListener('click', () => {
    stopBgmPreview();
    audioEngine.customBgmBuffer = null;
    const fallbackPreset = getTopicById(state.topicId)?.preset?.bgmPreset || 'vlog-lofi';
    state.audio.bgmPreset = fallbackPreset;
    state.audio.bgmStartOffset = 0;
    if ($('bgmPreset')) $('bgmPreset').value = fallbackPreset;
    if ($('customBgmWrap')) $('customBgmWrap').style.display = 'none';
    if ($('btnClearCustomBgm')) $('btnClearCustomBgm').classList.add('hidden');
    if ($('customBgmName')) $('customBgmName').textContent = '선택된 음악 파일 없음';
    if ($('bgmStartOffset')) $('bgmStartOffset').value = '0';
    if ($('bgmStartOffsetVal')) $('bgmStartOffsetVal').textContent = '0.0초';
    if (typeof renderMultiTrackLanes === 'function') renderMultiTrackLanes();
    showToast('기본 배경음악으로 되돌렸습니다.');
  });
}

$('ttsVoice').addEventListener('change', (e) => {
  state.audio.ttsVoice = e.target.value;
});

if ($('ttsSyncMode')) {
  $('ttsSyncMode').addEventListener('change', (e) => {
    state.audio.ttsSyncMode = e.target.value;
    if (state.scenes.some((s) => s._voiceClip)) {
      const res = audioEngine.rebuildSyncedVoiceTrack(state.scenes, state.audio.ttsSyncMode);
      renderSceneTimeline();
      renderSceneInspector();
      drawCurrent();
      showToast(`⏱️ 싱크 재정렬 완료 (${res.duration.toFixed(1)}초 · 보정 ${res.adjustedCount}컷)`);
    }
  });
}

$('inputVoiceFile').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const dur = await audioEngine.loadVoiceFromFile(file);
  $('voiceStatus').textContent = `✅ 음성 적용됨 (${dur.toFixed(1)}초 · ${file.name})`;
  showToast('음성 파일이 영상 나레이션으로 연결되었습니다.');
});

function buildNarrationScriptFromScenes() {
  return state.scenes
    .map((s) => {
      const nar = (s.narration || '').trim();
      if (nar) return nar;
      return (s.headline || '').replace(/[\[\]]/g, '').replace(/\n/g, ' ').trim();
    })
    .filter(Boolean)
    .join(' ');
}

$('btnBrowserTtsPreview').addEventListener('click', () => {
  const script = buildNarrationScriptFromScenes();
  if (!script) {
    showToast('먼저 릴스 대본이나 자막을 입력해 주세요.');
    return;
  }
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(script);
  utter.lang = 'ko-KR';
  utter.rate = 1.03;
  const voices = window.speechSynthesis.getVoices() || [];
  const bestKr =
    voices.find((v) => /ko/i.test(v.lang) && /SunHi|InJoon|Hyunsu|Natural|Neural/i.test(v.name)) ||
    voices.find((v) => /ko/i.test(v.lang) && /Google|Heami/i.test(v.name)) ||
    voices.find((v) => /ko/i.test(v.lang));
  if (bestKr) utter.voice = bestKr;
  window.speechSynthesis.speak(utter);
  showToast(`🔊 무료 자연 음성(${bestKr?.name || '한국어'})으로 대본을 미리듣는 중...`);
});

// Unlimited 0-Cost High-Quality Korean AI Voiceover (TTSMaker — No Login, No Billing, Unlimited!)
$('btnCopyScriptToFreeTts')?.addEventListener('click', async () => {
  const script = buildNarrationScriptFromScenes();
  if (!script) {
    showToast('먼저 각 컷의 자막이나 대본을 입력해 주세요!');
    return;
  }
  await copyTextSafe(script);
  window.open('https://ttsmaker.com/ko', '_blank', 'noopener,noreferrer');
  if ($('voiceStatus')) {
    $('voiceStatus').innerHTML =
      '✅ <strong>대본 복사 + 무료 고퀄 성우(TTSMaker) 열기 완료!</strong><br/>① 열린 창에서 <code>Ctrl+V</code> 붙여넣고 한국어 성우 선택 → ② MP3 다운로드 → ③ 위 <strong>[📥 다운받은 성우 파일 바로 입히기]</strong>로 불러오세요!';
  }
  showToast('📋 전체 대본이 복사되고 무료 무제한 성우(TTSMaker) 창이 열렸습니다! MP3 받아서 바로 입혀보세요.', 6000);
});

// 1-Click Zero-Key Built-in Instant Free Korean TTS (Uses /api/free-tts locally; auto-launches TTSMaker on static web!)
$('btnFreeInstantTts')?.addEventListener('click', async () => {
  const script = buildNarrationScriptFromScenes();
  if (!script) {
    showToast('먼저 자막이나 나레이션 대본을 입력해 주세요.');
    return;
  }
  const btn = $('btnFreeInstantTts');
  const origLabel = btn?.textContent || '⚡ 앱 내 1클릭 무료 성우 즉시 입히기';
  if (btn) { btn.disabled = true; btn.textContent = '⚡ 무료 성우 즉시 합성 중...'; }
  try {
    const res = await fetch('/api/free-tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: script, rate: 1 }),
    });
    if (!res.ok) throw new Error('STATIC_HOST');
    const wavBuf = await res.arrayBuffer();
    if (!wavBuf || wavBuf.byteLength < 1000) throw new Error('EMPTY_WAV');
    const sceneIndices = state.scenes.map((_, i) => i);
    const syncMode = state.audio.ttsSyncMode || 'fit-speed';
    const splitRes = await audioEngine.splitSingleWavIntoSyncedScenes(wavBuf, state.scenes, sceneIndices, syncMode);
    state.audio.enableTtsVoice = true;
    state.audio.keepClipAudio = false;
    applyAudioAndFxState();
    renderSceneTimeline();
    renderSceneInspector();
    drawCurrent();
    if ($('voiceStatus')) {
      $('voiceStatus').textContent = `✅ 무료 무제한 성우 즉시 적용 완료! (${splitRes.duration.toFixed(1)}초 · 과금 0원 · 재생 버튼으로 들어보세요)`;
    }
    showToast(`🎙️ API 키·과금 없이 1클릭 무료 성우 적용 완료! (${splitRes.duration.toFixed(1)}초)`, 5000);
  } catch {
    // On static GitHub Pages (no local server), smoothly guide into 1-click free TTSMaker!
    $('btnCopyScriptToFreeTts')?.click();
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = origLabel; }
  }
});

$('btnGenerateTts').addEventListener('click', async () => {
  const script = buildNarrationScriptFromScenes();
  if (!script) {
    showToast('나레이션 대본이나 자막을 먼저 입력해 주세요.');
    return;
  }
  const btn = $('btnGenerateTts');
  btn.disabled = true;
  btn.textContent = '🎙️ AI 성우 1회 녹음 + 씬 싱크 분할 중...';
  try {
    const { arrayBuffer, modelUsed, sceneIndices } = await generateGeminiTts(
      state.scenes,
      state.audio.ttsVoice,
      state.settings
    );
    if (!arrayBuffer) throw new Error('음성 데이터를 받지 못했습니다.');

    const syncMode = state.audio.ttsSyncMode || 'fit-speed';
    const res = await audioEngine.splitSingleWavIntoSyncedScenes(
      arrayBuffer,
      state.scenes,
      sceneIndices,
      syncMode
    );
    state.audio.enableTtsVoice = true;
    state.audio.keepClipAudio = false; // Auto-mute original Flow voices so synced AI narrator plays cleanly!
    applyAudioAndFxState();
    renderSceneTimeline();
    renderSceneInspector();
    drawCurrent();

    const modeDesc = res.splitOk
      ? syncMode === 'fit-speed'
        ? `씬별 싱크 + 속도 보정 ${res.adjustedCount}컷`
        : `씬별 싱크 + 컷 확장 ${res.adjustedCount}컷`
      : '연속 녹음';
    $('voiceStatus').textContent = `✅ AI 성우 완료 (${res.duration.toFixed(1)}초 · ${state.audio.ttsVoice} · ${modelUsed} · ${modeDesc})`;
    showToast(`🎙️ 단 1회 호출로 전 컷 싱크 녹음 완료! (${modeDesc})`, 5000);
  } catch (err) {
    showToast(err.message, 6500);
  } finally {
    btn.disabled = false;
    btn.textContent = '🎙️ AI 성우 생성';
  }
});

if ($('btnRecordSingleSceneTts')) {
  $('btnRecordSingleSceneTts').addEventListener('click', async () => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene) return;
    const line = (scene.narration || '').trim() || (scene.headline || '').replace(/[\[\]]/g, '').replace(/\n/g, ' ').trim();
    if (!line) {
      showToast('이 씬의 나레이션 대본이나 자막을 먼저 입력해 주세요.');
      return;
    }
    const btn = $('btnRecordSingleSceneTts');
    btn.disabled = true;
    btn.textContent = '🎙️ 녹음 중...';
    try {
      const singleRes = await generateSingleLineTts(line, state.audio.ttsVoice, state.settings);
      scene._voiceClip = await audioEngine.decodeTrimmedVoiceClip(singleRes?.arrayBuffer);
      const res = audioEngine.rebuildSyncedVoiceTrack(state.scenes, state.audio.ttsSyncMode || 'fit-speed');
      state.audio.enableTtsVoice = true;
      state.audio.keepClipAudio = false;
      applyAudioAndFxState();
      renderSceneTimeline();
      renderSceneInspector();
      drawCurrent();
      $('voiceStatus').textContent = `✅ 선택 씬 재녹음 · 싱크 반영 (${res.duration.toFixed(1)}초)`;
      showToast(`🎙️ 선택한 씬 대사 재녹음 + 싱크 정렬 완료! (${scene._voiceClip.duration.toFixed(1)}초)`);
    } catch (err) {
      showToast(err.message, 6000);
    } finally {
      btn.disabled = false;
      btn.textContent = '🎙️ 이 씬 AI 성우';
    }
  });
}

// --- 4:5 Instagram Card News Slide Exporter (Single & Batch PNG) ---
async function runCardNewsExport(onlyCurrent = false) {
  if (!state.scenes.length) {
    showToast('먼저 상품 사진이나 프로젝트를 불러오세요!');
    return;
  }
  stopPlayback();
  const includeChrome = $('chkCardNewsChrome') ? $('chkCardNewsChrome').checked : true;
  const curIdx = onlyCurrent
    ? Math.max(0, state.scenes.findIndex((s) => s.id === state.selectedSceneId))
    : null;

  const overlay = $('exportOverlay');
  const bar = $('exportProgressBar');
  const titleEl = $('exportStatusTitle');
  const subEl = $('exportStatusSub');
  if (!onlyCurrent && overlay) {
    overlay.classList.remove('hidden');
    if (titleEl) titleEl.textContent = '4:5 인스타 카드뉴스 슬라이드 생성 중...';
    if (bar) bar.style.width = '10%';
    if (subEl) subEl.textContent = `0 / ${state.scenes.length}장`;
  }

  try {
    const res = await exportCardNewsSlides({
      state,
      includeChrome,
      onlyIndex: curIdx,
      onProgress: (done, total) => {
        if (bar) bar.style.width = `${Math.round((done / total) * 100)}%`;
        if (subEl) subEl.textContent = `${done} / ${total}장 저장 완료`;
      },
    });
    showToast(`📑 4:5 카드뉴스 PNG ${res.exportedCount}장 (${res.width}×${res.height}) 다운로드 완료!`, 4200);
  } catch (err) {
    showToast(`카드뉴스 저장 실패: ${err.message}`, 4500);
  } finally {
    if (overlay) overlay.classList.add('hidden');
    if (titleEl) titleEl.textContent = '고화질 릴스 렌더링 중...';
    drawCurrent();
  }
}

if ($('btnExportCardSingle')) $('btnExportCardSingle').addEventListener('click', () => runCardNewsExport(true));
if ($('btnExportCardAll')) {
  $('btnExportCardAll').addEventListener('click', () => {
    if (!requireProFeature('4:5 카드뉴스 전체 일괄 저장')) return;
    runCardNewsExport(false);
  });
}

// Copy Instagram Caption + Hashtags
$('btnCopyCaption').addEventListener('click', async () => {
  const text = `${$('igCaption').value}\n\n${$('igHashtags').value}`.trim();
  if (!text) return;
  await copyTextSafe(text);
  showToast('📋 인스타그램 본문 + 해시태그가 복사되었습니다!');
});

// Export Standard .SRT Subtitle File
function formatSrtTime(sec) {
  const msTotal = Math.max(0, Math.round(sec * 1000));
  const h = Math.floor(msTotal / 3600000);
  const m = Math.floor((msTotal % 3600000) / 60000);
  const s = Math.floor((msTotal % 60000) / 1000);
  const ms = msTotal % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

if ($('btnExportSrt')) {
  $('btnExportSrt').addEventListener('click', () => {
    if (!state.scenes.length) {
      showToast('내보낼 자막이 없습니다.');
      return;
    }
    let acc = 0;
    let idx = 1;
    const blocks = [];
    for (const sc of state.scenes) {
      const dur = Math.max(0.2, Number(sc.duration) || 2.5);
      const sceneStart = acc;
      acc += dur;
      if (Array.isArray(sc.subCues) && sc.subCues.length > 0) {
        for (const cue of sc.subCues) {
          const cText = String(cue.text || '').replace(/[\[\]]/g, '').trim();
          if (!cText) continue;
          const s = sceneStart + Math.max(0, Number(cue.start) || 0);
          const e = sceneStart + Math.min(dur, Number(cue.end) || dur) - 0.02;
          if (e <= s) continue;
          blocks.push(`${idx}\n${formatSrtTime(s)} --> ${formatSrtTime(e)}\n${cText}`);
          idx++;
        }
      } else {
        const start = sceneStart;
        const end = sceneStart + dur - 0.04;
        const head = (sc.headline || '').replace(/[\[\]]/g, '').trim();
        const sub = (sc.subtext || '').trim();
        const body = [head, sub].filter(Boolean).join('\n');
        if (!body) continue;
        blocks.push(`${idx}\n${formatSrtTime(start)} --> ${formatSrtTime(end)}\n${body}`);
        idx++;
      }
    }
    if (!blocks.length) {
      showToast('자막이 입력된 씬이 없습니다.');
      return;
    }
    const blob = new Blob(['\uFEFF' + blocks.join('\n\n') + '\n'], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = (state.product.name || '숏폼_릴스').replace(/[^\w가-힣-]+/g, '_');
    a.download = `${safeName}_자막.srt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    showToast(`📄 SRT 자막 파일 (${blocks.length}개 블록)이 저장되었습니다!`);
  });
}

// Global Pro Keyboard Shortcuts (ignored while typing in form fields)
document.addEventListener('keydown', (e) => {
  const openModalEl = ['settingsModal', 'exportModal', 'thumbnailModal', 'licenseModal']
    .map((id) => $(id))
    .find((el) => el && !el.classList.contains('hidden'));
  if (openModalEl) {
    if (e.key === 'Escape') {
      if (openModalEl.id === 'exportModal') closeExportModal();
      else openModalEl.classList.add('hidden');
    }
    return;
  }

  const tag = document.activeElement?.tagName;
  const isEditingField =
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    document.activeElement?.isContentEditable;

  // Undo / Redo (let native undo handle textboxes when focused inside one)
  if ((e.ctrlKey || e.metaKey) && !isEditingField) {
    const key = e.key.toLowerCase();
    if (key === 'z' && !e.shiftKey) {
      e.preventDefault();
      undoHistory();
      return;
    }
    if (key === 'y' || (key === 'z' && e.shiftKey)) {
      e.preventDefault();
      redoHistory();
      return;
    }
  }

  if (isEditingField || e.ctrlKey || e.metaKey || e.altKey) return;

  if (e.code === 'Space') {
    e.preventDefault();
    if (state.playback.isPlaying) stopPlayback();
    else startPlayback();
  } else if (e.key === ',' || e.key === '<') {
    e.preventDefault();
    stepFrame(e.shiftKey ? -0.5 : -(1 / 30));
  } else if (e.key === '.' || e.key === '>') {
    e.preventDefault();
    stepFrame(e.shiftKey ? 0.5 : 1 / 30);
  } else if (e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (state.playback.isPlaying) stopPlayback();
    if (state.playback.previewRate !== 1.0) setPreviewRate(1.0, false);
  } else if (e.key.toLowerCase() === 'l') {
    e.preventDefault();
    if (!state.playback.isPlaying) {
      setPreviewRate(1.0, false);
      startPlayback();
    } else {
      const idx = PREVIEW_RATES.indexOf(state.playback.previewRate);
      const next = PREVIEW_RATES[Math.min(PREVIEW_RATES.length - 1, (idx < 0 ? 1 : idx) + 1)];
      setPreviewRate(next, true);
    }
  } else if (e.key.toLowerCase() === 'j') {
    e.preventDefault();
    if (state.playback.isPlaying) {
      const idx = PREVIEW_RATES.indexOf(state.playback.previewRate);
      const next = PREVIEW_RATES[Math.max(0, (idx < 0 ? 1 : idx) - 1)];
      setPreviewRate(next, true);
    } else {
      stepFrame(-0.5);
    }
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    if (!state.scenes.length) return;
    e.preventDefault();
    stopPlayback();
    const curIdx = Math.max(0, state.scenes.findIndex((s) => s.id === state.selectedSceneId));
    const nextIdx = Math.max(0, Math.min(state.scenes.length - 1, curIdx + (e.key === 'ArrowRight' ? 1 : -1)));
    let tAcc = 0;
    for (let i = 0; i < nextIdx; i++) tAcc += Math.max(0.2, Number(state.scenes[i].duration) || 2.5);
    const targetDur = Math.max(0.2, Number(state.scenes[nextIdx].duration) || 2.5);
    state.selectedSceneId = state.scenes[nextIdx].id;
    state.playback.currentTime = tAcc + Math.min(0.35, targetDur * 0.35);
    renderSceneTimeline();
    renderSceneInspector();
    drawCurrent();
  } else if (e.key.toLowerCase() === 's') {
    e.preventDefault();
    if ($('btnSplitScene')) $('btnSplitScene').click();
  } else if (e.key.toLowerCase() === 'b') {
    e.preventDefault();
    addBeatMarkerAtPlayhead();
  } else if (e.key.toLowerCase() === 'm') {
    e.preventDefault();
    if ($('btnMuteThisScene')) $('btnMuteThisScene').click();
  } else if (e.key === 'Delete' || e.key === 'Backspace') {
    e.preventDefault();
    const activeScene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (selectedOverlayId && activeScene?.overlays?.some((ov) => ov.id === selectedOverlayId)) {
      pushHistory('오버레이 삭제');
      activeScene.overlays = activeScene.overlays.filter((ov) => ov.id !== selectedOverlayId);
      selectedOverlayId = null;
      renderSceneOverlayList(activeScene);
      drawCurrent();
      showToast('🗑️ 선택한 모자이크/PIP 레이어를 삭제했습니다.');
      return;
    }
    if (e.key === 'Delete' && $('btnDeleteScene')) $('btnDeleteScene').click();
  }
});

function setOmniVideoMode(showVideo) {
  state.omniVideo.showingVideo = Boolean(showVideo && state.omniVideo.objectUrl);
  const videoEl = $('omniVideoPlayer');
  if (state.omniVideo.showingVideo) {
    stopPlayback();
    videoEl.src = state.omniVideo.objectUrl;
    videoEl.classList.remove('hidden');
    videoEl.play().catch(() => {});
  } else {
    videoEl.pause();
    videoEl.classList.add('hidden');
  }
}

$('prodCategory').addEventListener('change', (e) => {
  const rec = recommendAvatarForCategory(e.target.value);
  $('avatarPreset').value = rec;
});

// 10-Angle Interactive 3D Camera Picker inside Flow Directing Kit
const selectedAngleSet = new Set(BRAND_CAMERA_RECIPES['chanel-dior'].defaultAngles);

function renderCameraAngleGrid() {
  const grid = $('cameraAngleGrid');
  if (!grid) return;
  grid.innerHTML = '';
  CAMERA_ANGLES_10.forEach((ang) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `camera-angle-chip ${selectedAngleSet.has(ang.id) ? 'selected' : ''}`;
    btn.innerHTML = `<strong>${ang.icon} ${ang.name}</strong><span>${ang.tag}</span>`;
    btn.addEventListener('click', () => {
      if (selectedAngleSet.has(ang.id)) {
        if (selectedAngleSet.size > 1) selectedAngleSet.delete(ang.id);
      } else {
        selectedAngleSet.add(ang.id);
      }
      renderCameraAngleGrid();
    });
    grid.appendChild(btn);
  });
}

if ($('brandCameraRecipe')) {
  $('brandCameraRecipe').addEventListener('change', (e) => {
    const rec = BRAND_CAMERA_RECIPES[e.target.value];
    if (rec) {
      selectedAngleSet.clear();
      rec.defaultAngles.forEach((id) => selectedAngleSet.add(id));
      renderCameraAngleGrid();
    }
  });
}
if ($('btnSelectAllAngles')) {
  $('btnSelectAllAngles').addEventListener('click', () => {
    CAMERA_ANGLES_10.forEach((a) => selectedAngleSet.add(a.id));
    if ($('brandCameraRecipe')) $('brandCameraRecipe').value = 'viral-all10';
    renderCameraAngleGrid();
    showToast('🔥 인스타 화제 10대 3D 앵글·무빙 10개 전체 선택 완료!');
  });
}
renderCameraAngleGrid();

$('btnBuildFlowKit').addEventListener('click', () => {
  if ($('prodName')) state.product.name = $('prodName').value;
  if ($('prodFeatures')) state.product.features = $('prodFeatures').value;
  if ($('prodCta')) state.product.cta = $('prodCta').value;
  const kit = buildNanoBananaAndFlowKit({
    product: state.product,
    avatarKey: $('avatarPreset').value,
    styleKey: $('omniStyle').value,
    recipeKey: $('brandCameraRecipe') ? $('brandCameraRecipe').value : 'chanel-dior',
    selectedAngleIds: Array.from(selectedAngleSet),
  });

  const out = $('flowKitOutput');
  out.classList.remove('hidden');
  out.innerHTML = '';

  const summaryBox = document.createElement('div');
  summaryBox.style.cssText =
    'font-size:11px;color:#fcd34d;background:rgba(212,175,55,0.12);border:1px solid rgba(212,175,55,0.35);border-radius:8px;padding:8px 10px;margin-bottom:6px;line-height:1.45;';
  const summaryTitle = document.createElement('strong');
  summaryTitle.textContent = '🎬 3D 카메라 연출 & 편집 가이드';
  summaryBox.appendChild(summaryTitle);
  summaryBox.appendChild(document.createElement('br'));
  summaryBox.appendChild(document.createTextNode(String(kit.directingSummary || '')));
  out.appendChild(summaryBox);

  const sections = [
    { group: `1단계 · Gemini 시작 사진 프롬프트 (${kit.nanoPrompts.length}장)`, items: kit.nanoPrompts },
    { group: `2단계 · Google Flow 카메라 무빙 프롬프트 (${kit.flowPrompts.length}컷)`, items: kit.flowPrompts },
  ];

  sections.forEach((sec) => {
    const h = document.createElement('div');
    h.style.cssText = 'font-size:11px;font-weight:800;color:#e2e8f0;margin-top:4px;';
    h.textContent = sec.group;
    out.appendChild(h);

    sec.items.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'flow-prompt-card';
      card.innerHTML = `
        <div class="flow-prompt-head">
          <span class="flow-prompt-title"></span>
          <button type="button" class="btn btn-ghost btn-xs">📋 복사</button>
        </div>
        <div class="flow-prompt-text"></div>
      `;
      card.querySelector('.flow-prompt-title').textContent = String(item.title || '');
      card.querySelector('.flow-prompt-text').textContent = String(item.prompt || '');
      card.querySelector('button').addEventListener('click', async () => {
        await copyTextSafe(item.prompt);
        showToast('📋 프롬프트가 복사되었습니다! Gemini 또는 Google Flow에 붙여넣으세요.');
      });
      out.appendChild(card);
    });
  });
  showToast('✨ 선택한 3D 카메라 연출 프롬프트 세트가 생성되었습니다!');
});

if ($('btnBuildMultiAi')) {
  $('btnBuildMultiAi').addEventListener('click', () => {
    if ($('prodName')) state.product.name = $('prodName').value;
    if ($('prodFeatures')) state.product.features = $('prodFeatures').value;
    if ($('prodCta')) state.product.cta = $('prodCta').value;
    const res = buildMultiAiBriefs({
      product: state.product,
      goalKey: $('multiAiGoal') ? $('multiAiGoal').value : 'viral-reels',
    });
    const out = $('multiAiOutput');
    out.classList.remove('hidden');
    out.innerHTML = '';

    res.briefs.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'flow-prompt-card';
      card.innerHTML = `
        <div class="flow-prompt-head">
          <span class="flow-prompt-title"></span>
          <button type="button" class="btn btn-ghost btn-xs">📋 복사</button>
        </div>
        <div class="flow-prompt-text" style="white-space:pre-wrap;"></div>
      `;
      card.querySelector('.flow-prompt-title').textContent = String(item.ai || '');
      card.querySelector('.flow-prompt-text').textContent = String(item.prompt || '');
      card.querySelector('button').addEventListener('click', async () => {
        await copyTextSafe(item.prompt);
        showToast(`📋 ${item.ai.split('—')[0].trim()} 브리프 복사 완료!`);
      });
      out.appendChild(card);
    });
    showToast(`🤖 ${res.goalLabel} 멀티 AI 협업 브리프 4종 생성 완료!`);
  });
}

$('btnTogglePreviewMode').addEventListener('click', () => {
  setOmniVideoMode(!state.omniVideo.showingVideo);
});

$('btnDownloadOmniMp4').addEventListener('click', () => {
  if (!state.omniVideo.objectUrl) return;
  const a = document.createElement('a');
  a.href = state.omniVideo.objectUrl;
  const safeName = (state.product.name || '숏폼_시네마틱').replace(/[^\w가-힣-]+/g, '_');
  a.download = `${safeName}_AI릴스_${new Date().toISOString().slice(0, 10)}.mp4`;
  a.click();
  showToast('💾 AI 시네마틱 MP4 영상이 다운로드되었습니다!');
});

$('btnGenerateOmniVideo').addEventListener('click', async () => {
  if (!state.assets.length || state.isDemoMode) {
    showToast('먼저 샘플이 아닌 실제 제품 사진을 1장 이상 올려주세요!', 3600);
    return;
  }
  stopPlayback();
  const btn = $('btnGenerateOmniVideo');
  const origText = btn.textContent;
  btn.disabled = true;
  btn.textContent = '🎬 Gemini Omni 1.2 Flash 영상 생성 중...';

  const overlay = $('exportOverlay');
  const bar = $('exportProgressBar');
  const titleEl = $('exportStatusTitle');
  const subEl = $('exportStatusSub');
  overlay.classList.remove('hidden');
  titleEl.textContent = 'Gemini Omni 1.2 Flash 시네마틱 영상 생성 중...';
  bar.style.width = '35%';
  subEl.textContent = '어두운 스튜디오 조명과 카메라 무빙을 렌더링하고 있습니다 (약 1~3분 소요)';

  try {
    const result = await generateOmniCinematicVideo({
      apiKey: state.settings.geminiKey,
      assets: state.assets,
      product: state.product,
      styleKey: $('omniStyle').value,
      durationSec: $('omniDuration').value,
      resolution: $('omniResolution').value,
      customPrompt: $('omniCustomPrompt').value,
      endBrandOnly: state.design.endBrandOnly,
      brandName: state.settings.brandName,
      onStatus: (msg) => {
        subEl.textContent = msg;
      },
    });

    if (state.omniVideo.objectUrl) {
      URL.revokeObjectURL(state.omniVideo.objectUrl);
    }
    state.omniVideo.objectUrl = result.objectUrl;
    state.omniVideo.blob = result.blob;

    $('btnTogglePreviewMode').classList.remove('hidden');
    $('btnDownloadOmniMp4').classList.remove('hidden');
    setOmniVideoMode(true);

    bar.style.width = '100%';
    showToast(`🎬 시네마틱 AI 영상 생성 완료! (${result.sizeMB}MB MP4)`, 4500);
  } catch (err) {
    console.error(err);
    $('detailPageStatus').style.color = '#fca5a5';
    $('detailPageStatus').textContent = `❌ ${err.message}`;
    showToast(err.message, 8000);
  } finally {
    overlay.classList.add('hidden');
    titleEl.textContent = '고화질 릴스 렌더링 중...';
    btn.disabled = false;
    btn.textContent = origText;
  }
});

// Export Thumbnail & Package D Pro Video Export Modal + Abort + Tab Warning + Easy/Pro UI Mode
$('btnExportThumb').addEventListener('click', async () => {
  await ensureFontsLoaded('', 5000);
  drawCurrent();
  exportThumbnail(canvas, state.product.name);
  showToast('📸 현재 프레임 스크린샷(PNG)을 저장했습니다!');
});

// Close modal backdrops cleanly
document.querySelectorAll('[data-close-modal]').forEach((el) => {
  el.addEventListener('click', () => {
    const id = el.dataset.closeModal;
    if (id === 'exportModal') {
      closeExportModal();
    } else if ($(id)) {
      $(id).classList.add('hidden');
    }
  });
});

// Package D: Easy Mode / Pro Mode Toggle (persisted in localStorage)
const UI_MODE_KEY = 'donghwa_reels_ui_mode_v1';
function applyUiMode(mode, announce = false) {
  const isEasy = mode === 'easy';
  document.body.classList.toggle('easy-mode', isEasy);
  try { localStorage.setItem(UI_MODE_KEY, isEasy ? 'easy' : 'pro'); } catch {}
  if ($('btnUiModeToggle')) {
    $('btnUiModeToggle').textContent = isEasy ? '간편' : '프로';
    $('btnUiModeToggle').classList.toggle('btn-accent', isEasy);
    $('btnUiModeToggle').classList.toggle('btn-ghost', !isEasy);
  }
  if ($('btnModeEasy')) $('btnModeEasy').classList.toggle('active', isEasy);
  if ($('btnModePro')) $('btnModePro').classList.toggle('active', !isEasy);
  if ($('foldSubtitleDesign')) $('foldSubtitleDesign').open = !isEasy;
  if ($('foldSceneAdvanced')) $('foldSceneAdvanced').open = !isEasy;
  if (typeof renderMultiTrackLanes === 'function') renderMultiTrackLanes();
  if (isEasy) {
    const activeTab = document.querySelector('.tab.active');
    if (activeTab?.classList.contains('pro-only')) {
      const prodTab = document.querySelector('.tab[data-tab="product"]');
      if (prodTab) prodTab.click();
    }
  }
  if (announce) {
    showToast(isEasy ? '간편 화면으로 전환했습니다 (핵심 편집 버튼만 깔끔하게 표시)' : '전체 도구 화면으로 전환했습니다 (아바타·파형·세부 도구 모두 표시)');
  }
}

try {
  const savedUiMode = localStorage.getItem(UI_MODE_KEY);
  // First-time visitors start in clean Easy Mode; returning Pro users keep Pro Mode!
  if (savedUiMode !== 'pro') applyUiMode('easy', false);
  else applyUiMode('pro', false);
} catch {}

if ($('btnModeEasy')) {
  $('btnModeEasy').addEventListener('click', () => {
    if (!document.body.classList.contains('easy-mode')) applyUiMode('easy', true);
  });
}
if ($('btnModePro')) {
  $('btnModePro').addEventListener('click', () => {
    if (!document.body.classList.contains('easy-mode')) return;
    if (!requireProFeature('프로 편집 모드 (전체 고급 기능)')) return;
    applyUiMode('pro', true);
  });
}

if ($('btnUiModeToggle')) {
  $('btnUiModeToggle').addEventListener('click', () => {
    const goingPro = document.body.classList.contains('easy-mode');
    if (goingPro && !requireProFeature('프로 편집 모드 (전체 고급 기능)')) return;
    applyUiMode(goingPro ? 'pro' : 'easy', true);
  });
}
if ($('btnSwitchToProBanner')) {
  $('btnSwitchToProBanner').addEventListener('click', () => {
    if (!requireProFeature('프로 편집 모드 (전체 고급 기능)')) return;
    applyUiMode('pro', true);
  });
}

// Commercial License Modal & Activation Handlers
if ($('btnLicenseStatus')) {
  $('btnLicenseStatus').addEventListener('click', () => {
    refreshLicenseUi();
    openLicenseModal();
  });
}
if ($('btnCloseLicenseModal')) $('btnCloseLicenseModal').addEventListener('click', () => $('licenseModal')?.classList.add('hidden'));
if ($('btnCloseLicenseFooter')) $('btnCloseLicenseFooter').addEventListener('click', () => $('licenseModal')?.classList.add('hidden'));
if ($('btnActivateLicense')) {
  $('btnActivateLicense').addEventListener('click', () => {
    const raw = $('inputLicenseKey')?.value || '';
    const res = activateLicenseKey(raw);
    if (!res.valid) {
      if ($('licenseFeedback')) {
        $('licenseFeedback').textContent = `❌ ${res.reason}`;
        $('licenseFeedback').style.color = '#f87171';
      }
      return;
    }
    activeLicense = res;
    saveAccountProfile({ licenseKey: res.key });
    if ($('inputLicenseKey')) $('inputLicenseKey').value = '';
    if ($('licenseFeedback')) {
      $('licenseFeedback').textContent = `✅ ${res.label} 활성화 완료! (${res.expiresLabel})`;
      $('licenseFeedback').style.color = '#86efac';
    }
    if (res.isPro) {
      if ($('exportResSelect') && $('exportResSelect').value === '0.67') $('exportResSelect').value = '1';
      if ($('exportBitrateSelect') && $('exportBitrateSelect').value === '8000000') $('exportBitrateSelect').value = '14000000';
      updateExportSummaryBox();
    }
    refreshLicenseUi();
    showToast(`👑 ${res.label} 인증 완료! 워터마크가 제거되고 모든 PRO 기능이 열렸습니다.`, 4800);
  });
}
if ($('btnDeactivateLicense')) {
  $('btnDeactivateLicense').addEventListener('click', () => {
    activeLicense = deactivateLicenseKey();
    saveAccountProfile({ licenseKey: '' });
    applyUiMode('easy', false);
    refreshLicenseUi();
    showToast('🆓 무료 체험판 모드로 전환되었습니다 (워터마크 및 제한 테스트 가능).');
  });
}

// Package D: Pro Video Export Modal + Final Speed (0.0x ~ 8.0x, 0.1 step) & Live Preview Player
let activeExportAbort = null;
const EXPORT_SPEED_PRESETS = [0.5, 0.8, 1.0, 1.2, 1.5, 2.0, 3.0, 4.0, 6.0, 8.0];
const exportSpeedState = {
  speed: 1.0,
  audioMode: 'bgm-keep',
  isPlaying: false,
  muted: false,
  srcTime: 0,
  rafId: null,
  lastFrameMs: 0,
};

function snapExportSpeed(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return 1.0;
  return Math.max(0, Math.min(8.0, Math.round(n * 10) / 10));
}

function formatDurationKorean(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '—';
  if (sec >= 60) {
    const m = Math.floor(sec / 60);
    const s = sec - m * 60;
    return `${m}분 ${s.toFixed(1)}초`;
  }
  return `${sec.toFixed(1)}초`;
}

function formatDurationShort(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '—';
  if (sec >= 60) {
    const m = Math.floor(sec / 60);
    const s = Math.round(sec - m * 60);
    return s >= 60 ? `${m + 1}분 0초` : `${m}분 ${s}초`;
  }
  return `${sec.toFixed(1)}초`;
}

function syncExportPreviewCanvasSize() {
  const pCanvas = $('exportPreviewCanvas');
  if (!pCanvas) return;
  const ratio = canvas.width && canvas.height ? canvas.width / canvas.height : 9 / 16;
  const targetShort = 540;
  let w;
  let h;
  if (ratio <= 1) {
    w = targetShort;
    h = Math.round((targetShort / ratio) / 2) * 2;
  } else {
    h = targetShort;
    w = Math.round((targetShort * ratio) / 2) * 2;
  }
  if (pCanvas.width !== w || pCanvas.height !== h) {
    pCanvas.width = w;
    pCanvas.height = h;
  }
}

function updateExportPreviewHud() {
  const baseTotal = Math.max(0.1, getTotalDuration(state.scenes));
  const spd = exportSpeedState.speed;
  const speedBadge = $('exportPreviewSpeedBadge');
  const timeBadge = $('exportPreviewTimeBadge');
  const zeroBadge = $('exportPreviewZeroBadge');
  const scrub = $('exportPreviewScrub');

  if (speedBadge) {
    speedBadge.textContent = spd <= 0 ? '⏸ 0.0x 정지' : `⚡ ${spd.toFixed(1)}x`;
    speedBadge.classList.toggle('is-zero', spd <= 0);
  }
  if (zeroBadge) {
    zeroBadge.classList.toggle('hidden', spd > 0);
  }
  if (timeBadge) {
    if (spd <= 0) {
      timeBadge.textContent = `정지 · 원본 ${formatDurationKorean(baseTotal)}`;
    } else {
      const outTotal = baseTotal / spd;
      const outCur = Math.min(outTotal, exportSpeedState.srcTime / spd);
      timeBadge.textContent = `${formatDurationKorean(outCur)} / ${formatDurationKorean(outTotal)}`;
    }
  }
  if (scrub) {
    scrub.value = String(Math.max(0, Math.min(1000, Math.round((exportSpeedState.srcTime / baseTotal) * 1000))));
  }
}

function drawExportPreviewFrame(forcePlaying = false) {
  const pCanvas = $('exportPreviewCanvas');
  if (!pCanvas || !state.scenes.length) return;
  syncExportPreviewCanvasSize();
  const pCtx = pCanvas.getContext('2d');
  if (!pCtx) return;
  renderFrame(pCtx, state, exportSpeedState.srcTime, forcePlaying);
  updateExportPreviewHud();
}

function stopExportPreview() {
  exportSpeedState.isPlaying = false;
  state._liveVoiceLevel = 0;
  state._exportPlaybackRate = 1.0;
  if (exportSpeedState.rafId) {
    cancelAnimationFrame(exportSpeedState.rafId);
    exportSpeedState.rafId = null;
  }
  for (const a of state.assets) {
    if (a.type === 'video' && a.videoEl) {
      a.videoEl.pause();
      a.videoEl.muted = true;
      try { a.videoEl.playbackRate = 1.0; } catch {}
    }
  }
  if (state.avatarPip?._chromaVideoEl) {
    state.avatarPip._chromaVideoEl.pause();
    state.avatarPip._chromaVideoEl.muted = true;
    try { state.avatarPip._chromaVideoEl.playbackRate = 1.0; } catch {}
  }
  audioEngine.stop();
  const playBtn = $('btnExportPreviewPlay');
  if (playBtn) playBtn.textContent = '▶ 배속 미리보기';
}

function startExportPreviewAudio() {
  const spd = exportSpeedState.speed;
  const audioMode = exportSpeedState.audioMode;
  const isSilent = exportSpeedState.muted || audioMode === 'mute' || spd <= 0;
  if (isSilent) {
    audioEngine.stop();
    return;
  }
  const keepBgmNormal = audioMode === 'bgm-keep';
  const offsetForBgm = keepBgmNormal ? exportSpeedState.srcTime / spd : exportSpeedState.srcTime;
  audioEngine.start({
    preset: state.audio.bgmPreset,
    volume: (Number(state.audio.bgmVolume) || 0) / 100,
    offsetSec: offsetForBgm,
    bgmStartOffset: Number(state.audio.bgmStartOffset) || 0,
    bgmFadeIn: Number(state.audio.bgmFadeIn) || 0,
    enableBgm: state.audio.enableBgm !== false,
    enableTts: state.audio.enableTtsVoice !== false,
    enableClipAudio: state.audio.keepClipAudio !== false,
    sfxVolume: (state.audio.sfxVolume ?? 55) / 100,
    enableSfx: state.audio.enableSfx !== false,
    ttsPlaybackRate: spd,
    bgmPlaybackRate: keepBgmNormal ? 1.0 : spd,
  });
}

function startExportPreview() {
  if (!state.scenes.length) return;
  if (exportSpeedState.speed <= 0) {
    showToast('⏸ 0.0x는 정지 상태입니다. 0.1x 이상으로 속도를 올려 미리보기를 재생하세요.');
    return;
  }
  stopPlayback();
  stopExportPreview();

  const baseTotal = getTotalDuration(state.scenes);
  if (exportSpeedState.srcTime >= baseTotal - 0.05) {
    exportSpeedState.srcTime = 0;
  }

  exportSpeedState.isPlaying = true;
  exportSpeedState.lastFrameMs = performance.now();
  state._exportPlaybackRate = exportSpeedState.speed;
  resetTransitionCache();

  const playBtn = $('btnExportPreviewPlay');
  if (playBtn) playBtn.textContent = '⏸ 일시정지';

  for (const a of state.assets) {
    if (a.type === 'video' && a.videoEl) {
      audioEngine.attachVideoElementAudio(a.videoEl);
      a.videoEl.muted = true;
    }
  }

  const chromaVid =
    state.avatarPip?.enabled && state.avatarPip.mode === 'chromakey-pip' && state.avatarPip._chromaVideoEl
      ? state.avatarPip._chromaVideoEl
      : null;
  if (chromaVid) {
    audioEngine.attachVideoElementAudio(chromaVid);
    const isSilent = exportSpeedState.muted || exportSpeedState.audioMode === 'mute';
    chromaVid.muted = isSilent || Boolean(state.avatarPip.chromaMuted);
    if (chromaVid.duration && Number.isFinite(chromaVid.duration) && chromaVid.duration > 0.05) {
      try {
        chromaVid.currentTime = exportSpeedState.srcTime % chromaVid.duration;
        chromaVid.playbackRate = Math.max(0.1, Math.min(16, exportSpeedState.speed));
      } catch {}
    }
    chromaVid.play().catch(() => {});
  }

  startExportPreviewAudio();

  let lastSceneId = null;
  let prewarmedIdx = -1;

  const tick = (now) => {
    if (!exportSpeedState.isPlaying) return;
    const spd = exportSpeedState.speed;
    if (spd <= 0) {
      stopExportPreview();
      drawExportPreviewFrame(false);
      return;
    }
    state._exportPlaybackRate = spd;
    const dt = Math.min(0.1, (now - exportSpeedState.lastFrameMs) / 1000);
    exportSpeedState.lastFrameMs = now;
    exportSpeedState.srcTime += dt * spd;

    const totalBase = getTotalDuration(state.scenes);
    if (exportSpeedState.srcTime >= totalBase) {
      exportSpeedState.srcTime = totalBase;
      drawExportPreviewFrame(false);
      stopExportPreview();
      return;
    }

    const isSilent = exportSpeedState.muted || exportSpeedState.audioMode === 'mute';
    const info = getSceneAtTime(state.scenes, exportSpeedState.srcTime);
    if (info && info.scene.id !== lastSceneId) {
      lastSceneId = info.scene.id;
      const activeAssetId = info.scene.assetId;
      for (const a of state.assets) {
        if (a.type === 'video' && a.videoEl) {
          const isActive = a.id === activeAssetId;
          a.videoEl.muted = !(!isSilent && isActive && state.audio.keepClipAudio !== false);
          if (isActive) {
            const cStart = Number(info.scene.clipStart) || 0;
            const cEnd = info.scene.clipEnd != null ? Number(info.scene.clipEnd) : (a.videoEl.duration || 3);
            const targetStart = Math.min(cEnd - 0.05, cStart + info.localTime);
            if (Math.abs(a.videoEl.currentTime - targetStart) > 0.12) {
              try { a.videoEl.currentTime = targetStart; } catch {}
            }
            a.videoEl.play().catch(() => {});
          } else {
            a.videoEl.pause();
          }
        }
      }
      if (!isSilent && state.audio.enableSfx !== false && info.scene.sfx && info.scene.sfx !== 'none') {
        audioEngine.triggerSfx(info.scene.sfx);
      }
    }

    if (info && info.duration - info.localTime <= 0.45 * spd && info.index + 1 < state.scenes.length && prewarmedIdx !== info.index + 1) {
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
      const clipGain = isSilent
        ? 0
        : audioEngine.computeSceneClipGain(
            info.scene,
            clipTime,
            state.audio.keepClipAudio !== false,
            (state.audio.globalClipVolume ?? 100) / 100
          );
      audioEngine.setClipAudioGain(clipGain);
      const outTotal = totalBase / spd;
      const outNow = exportSpeedState.srcTime / spd;
      audioEngine.updateAutoDucking({
        globalTimeSec: outNow,
        totalDurationSec: outTotal,
        clipGain,
        baseBgmVol01: (Number(state.audio.bgmVolume) || 0) / 100,
        enableBgm: !isSilent && state.audio.enableBgm !== false,
        autoDuck: false,
        enableTts: !isSilent && state.audio.enableTtsVoice !== false,
        bgmFadeIn: Number(state.audio.bgmFadeIn) || 0,
        bgmFadeOut: Number(state.audio.bgmFadeOut) || 0,
      });
    }

    if (chromaVid) {
      try {
        const targetChromaRate = Math.max(0.1, Math.min(16, spd));
        if (Math.abs((chromaVid.playbackRate || 1) - targetChromaRate) > 0.05) {
          chromaVid.playbackRate = targetChromaRate;
        }
      } catch {}
    }

    state._liveVoiceLevel = isSilent ? 0 : audioEngine.getVoiceLevel(exportSpeedState.srcTime, true);
    drawExportPreviewFrame(true);
    exportSpeedState.rafId = requestAnimationFrame(tick);
  };

  exportSpeedState.rafId = requestAnimationFrame(tick);
}

function closeExportModal() {
  stopExportPreview();
  $('exportModal')?.classList.add('hidden');
  resetTransitionCache();
  drawCurrent();
}

function renderExportSpeedTable() {
  const tableEl = $('exportSpeedTable');
  if (!tableEl) return;
  const baseTotal = getTotalDuration(state.scenes);
  if (tableEl.children.length !== EXPORT_SPEED_PRESETS.length) {
    tableEl.innerHTML = EXPORT_SPEED_PRESETS.map(
      (spd) => `
      <button type="button" class="export-speed-chip" data-export-speed="${spd.toFixed(1)}">
        <strong>${spd.toFixed(1)}x</strong>
        <span></span>
      </button>
    `
    ).join('');
  }
  EXPORT_SPEED_PRESETS.forEach((spd, idx) => {
    const btn = tableEl.children[idx];
    if (!btn) return;
    const outDur = baseTotal > 0 ? baseTotal / spd : 0;
    const isActive = Math.abs(exportSpeedState.speed - spd) < 0.04;
    btn.classList.toggle('active', isActive);
    btn.title = `${spd.toFixed(1)}배속 적용 (예상 길이 ${formatDurationKorean(outDur)})`;
    const span = btn.querySelector('span');
    if (span) span.textContent = formatDurationShort(outDur);
  });
}

function updateExportSpeedUI(opts = {}) {
  const { skipInputSync = false } = opts;
  const spd = exportSpeedState.speed;
  const baseTotal = getTotalDuration(state.scenes);
  const isZero = spd <= 0;
  const outTotal = isZero ? Infinity : baseTotal / spd;

  if ($('exportSpeedRange')) $('exportSpeedRange').value = spd.toFixed(1);
  if (!skipInputSync && $('exportSpeedInput')) $('exportSpeedInput').value = spd.toFixed(1);

  const banner = $('exportSpeedDurationBanner');
  if (banner) {
    let deltaHtml = '';
    if (isZero) {
      deltaHtml = `<span class="export-speed-dur-delta is-zero">정지 (0.1x 이상 저장)</span>`;
    } else if (Math.abs(spd - 1.0) < 0.04) {
      deltaHtml = `<span class="export-speed-dur-delta">원본 속도 유지</span>`;
    } else if (spd > 1.0) {
      deltaHtml = `<span class="export-speed-dur-delta">-${formatDurationKorean(baseTotal - outTotal)} 단축</span>`;
    } else {
      deltaHtml = `<span class="export-speed-dur-delta is-slower">+${formatDurationKorean(outTotal - baseTotal)} 연장</span>`;
    }
    banner.innerHTML = `
      <div class="export-speed-dur-main">
        <span>원본 <strong>${formatDurationKorean(baseTotal)}</strong></span>
        <span class="dur-arrow">→</span>
        <span class="export-speed-dur-final">${isZero ? '⏸ 정지 (0.0x)' : `${spd.toFixed(1)}x · ${formatDurationKorean(outTotal)}`}</span>
      </div>
      ${deltaHtml}
    `;
  }

  const notice = $('exportSpeedNotice');
  if (notice) {
    if (isZero) {
      notice.textContent = '⛔ 0.0x는 정지 상태입니다. MP4 저장 및 미리보기 재생을 하려면 0.1x 이상으로 속도를 올려 주세요.';
      notice.classList.remove('hidden');
      notice.classList.add('is-error');
    } else if (outTotal > 180) {
      notice.textContent = `⚠️ 최종 길이가 ${formatDurationKorean(outTotal)}로 길어져 렌더링 시간이 늘어날 수 있습니다.`;
      notice.classList.remove('hidden', 'is-error');
    } else {
      notice.classList.add('hidden');
      notice.classList.remove('is-error');
    }
  }

  const confirmBtn = $('btnConfirmExport');
  if (confirmBtn) {
    confirmBtn.disabled = isZero;
    if (isZero) {
      confirmBtn.textContent = '⛔ 0.1x 이상으로 설정해 저장';
    } else if (Math.abs(spd - 1.0) < 0.04) {
      confirmBtn.textContent = `💾 영상 저장하기 (MP4 · ${formatDurationShort(outTotal)})`;
    } else {
      confirmBtn.textContent = `💾 ${spd.toFixed(1)}x 배속 저장 (${formatDurationShort(outTotal)})`;
    }
  }

  renderExportSpeedTable();
  updateExportPreviewHud();
  updateExportSummaryBox();
}

function setExportSpeed(rawVal, opts = {}) {
  const next = snapExportSpeed(rawVal);
  const prev = exportSpeedState.speed;
  exportSpeedState.speed = next;
  updateExportSpeedUI(opts);

  if (exportSpeedState.isPlaying) {
    if (next <= 0) {
      stopExportPreview();
      drawExportPreviewFrame(false);
    } else if (Math.abs(next - prev) >= 0.05) {
      state._exportPlaybackRate = next;
      startExportPreviewAudio();
    }
  }
}

function updateExportSummaryBox() {
  const box = $('exportSummaryBox');
  if (!box) return;
  const baseTotal = getTotalDuration(state.scenes);
  const spd = exportSpeedState.speed;
  const isZero = spd <= 0;
  const finalTotal = isZero ? 0 : baseTotal / spd;
  const fps = Number($('exportFpsSelect')?.value || 30);
  const rawScale = Number($('exportResSelect')?.value || 1);
  const scale = Math.abs(rawScale - 0.67) < 0.02 ? (2 / 3) : rawScale;
  const bps = Number($('exportBitrateSelect')?.value || 14000000);
  const w = Math.round((canvas.width * scale) / 2) * 2;
  const h = Math.round((canvas.height * scale) / 2) * 2;
  const audioBps = exportSpeedState.audioMode === 'mute' ? 0 : 192000;
  const estMB = isZero ? '0.0' : (((bps + audioBps) / 8) * finalTotal / (1024 * 1024)).toFixed(1);
  const cleanProLabel = String(activeLicense.label || 'PRO').replace(/^👑\s*/, '');
  const tierNote = activeLicense.isPro
    ? `<div class="export-tier-pro">👑 ${cleanProLabel} — 워터마크 없음 · 1080p 60fps 고화질 지원</div>`
    : `<div class="export-tier-free">🆓 무료판 — 720p 30fps(미니 워터마크 포함) 무료 저장 · 1080p/무워터마크는 PRO</div>`;
  const speedSummary = isZero
    ? `<strong style="color:#ef4444;">0.0x 정지 (저장 불가)</strong>`
    : Math.abs(spd - 1.0) < 0.04
    ? `<strong>${formatDurationKorean(finalTotal)}</strong> (${state.scenes.length}컷 · 1.0x)`
    : `<strong>${formatDurationKorean(finalTotal)}</strong> <span style="opacity:.75;">(원본 ${formatDurationKorean(baseTotal)} · ⚡ ${spd.toFixed(1)}x)</span>`;
  box.innerHTML = `
    <div>📐 저장 형식: <strong>MP4</strong> · <strong>${w} × ${h}</strong> (${state.design.aspectRatio}) · <strong>${fps} FPS</strong></div>
    <div>⏱️ 최종 길이: ${speedSummary} · 예상 용량: 약 <strong>${estMB} MB</strong></div>
    ${tierNote}
  `;
}

['exportFpsSelect', 'exportResSelect', 'exportBitrateSelect'].forEach((id) => {
  if ($(id)) $(id).addEventListener('change', updateExportSummaryBox);
});

if ($('exportSpeedRange')) {
  $('exportSpeedRange').addEventListener('input', (e) => {
    setExportSpeed(e.target.value);
  });
}

if ($('exportSpeedInput')) {
  $('exportSpeedInput').addEventListener('input', (e) => {
    const raw = e.target.value;
    if (raw === '' || raw === '.') return;
    setExportSpeed(raw, { skipInputSync: true });
  });
  $('exportSpeedInput').addEventListener('blur', (e) => {
    setExportSpeed(e.target.value);
  });
}

if ($('btnExportSpeedDown')) {
  $('btnExportSpeedDown').addEventListener('click', () => {
    setExportSpeed(exportSpeedState.speed - 0.1);
  });
}

if ($('btnExportSpeedUp')) {
  $('btnExportSpeedUp').addEventListener('click', () => {
    setExportSpeed(exportSpeedState.speed + 0.1);
  });
}

if ($('btnExportSpeedReset')) {
  $('btnExportSpeedReset').addEventListener('click', () => {
    setExportSpeed(1.0);
  });
}

if ($('exportSpeedTable')) {
  $('exportSpeedTable').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-export-speed]');
    if (!btn) return;
    setExportSpeed(Number(btn.dataset.exportSpeed));
  });
}

if ($('exportAudioSpeedMode')) {
  $('exportAudioSpeedMode').addEventListener('change', (e) => {
    exportSpeedState.audioMode = e.target.value || 'bgm-keep';
    updateExportSummaryBox();
    if (exportSpeedState.isPlaying) {
      startExportPreviewAudio();
    }
  });
}

if ($('btnExportPreviewPlay')) {
  $('btnExportPreviewPlay').addEventListener('click', () => {
    if (exportSpeedState.isPlaying) stopExportPreview();
    else startExportPreview();
  });
}

if ($('btnExportPreviewRestart')) {
  $('btnExportPreviewRestart').addEventListener('click', () => {
    exportSpeedState.srcTime = 0;
    if (exportSpeedState.speed > 0) {
      startExportPreview();
    } else {
      stopExportPreview();
      drawExportPreviewFrame(false);
    }
  });
}

if ($('btnExportPreviewMute')) {
  $('btnExportPreviewMute').addEventListener('click', () => {
    exportSpeedState.muted = !exportSpeedState.muted;
    $('btnExportPreviewMute').textContent = exportSpeedState.muted ? '🔇 음소거' : '🔊 소리';
    if (exportSpeedState.isPlaying) {
      startExportPreviewAudio();
    }
  });
}

if ($('exportPreviewScrub')) {
  $('exportPreviewScrub').addEventListener('input', (e) => {
    const baseTotal = Math.max(0.1, getTotalDuration(state.scenes));
    const wasPlaying = exportSpeedState.isPlaying;
    if (wasPlaying) stopExportPreview();
    exportSpeedState.srcTime = (Number(e.target.value) / 1000) * baseTotal;
    resetTransitionCache();
    drawExportPreviewFrame(false);
  });
}

$('btnExportVideo').addEventListener('click', () => {
  if (!state.scenes.length) {
    showToast('먼저 상품 사진을 추가하거나 샘플 상품을 불러오세요!');
    return;
  }
  stopPlayback();
  stopExportPreview();
  if (!activeLicense.isPro) {
    if ($('exportFpsSelect')) $('exportFpsSelect').value = '30';
    if ($('exportResSelect')) $('exportResSelect').value = '0.67';
    if ($('exportBitrateSelect')) $('exportBitrateSelect').value = '8000000';
  }
  exportSpeedState.srcTime = 0;
  if ($('exportAudioSpeedMode')) $('exportAudioSpeedMode').value = exportSpeedState.audioMode;
  if ($('chkExportAutoLoudness')) $('chkExportAutoLoudness').checked = state.audio.autoMaster !== false;
  if ($('btnExportPreviewMute')) $('btnExportPreviewMute').textContent = exportSpeedState.muted ? '🔇 음소거' : '🔊 소리';
  updateExportSpeedUI();
  if ($('exportModal')) $('exportModal').classList.remove('hidden');
  resetTransitionCache();
  requestAnimationFrame(() => drawExportPreviewFrame(false));
});

if ($('chkExportAutoLoudness')) {
  $('chkExportAutoLoudness').addEventListener('change', (e) => {
    state.audio.autoMaster = Boolean(e.target.checked);
    if ($('autoAudioMaster')) $('autoAudioMaster').checked = state.audio.autoMaster;
    scheduleAutoSave();
  });
}

if ($('btnCloseExportModal')) $('btnCloseExportModal').addEventListener('click', closeExportModal);
if ($('btnCancelExportModal')) $('btnCancelExportModal').addEventListener('click', closeExportModal);

if ($('btnCancelExport')) {
  $('btnCancelExport').addEventListener('click', () => {
    if (activeExportAbort) {
      activeExportAbort.aborted = true;
      showToast('⏹ 렌더링을 중단하고 있습니다...');
    }
  });
}

if ($('btnConfirmExport')) {
  $('btnConfirmExport').addEventListener('click', async () => {
    const exportSpeed = snapExportSpeed(exportSpeedState.speed);
    const audioSpeedMode = exportSpeedState.audioMode || 'bgm-keep';
    if (exportSpeed <= 0) {
      showToast('⛔ 0.0x는 정지 상태입니다. 0.1x 이상으로 속도를 설정해 주세요.');
      return;
    }

    const fps = Number($('exportFpsSelect')?.value || 30);
    const resolutionScale = Number($('exportResSelect')?.value || 1);
    const videoBitsPerSecond = Number($('exportBitrateSelect')?.value || 14000000);

    if (!activeLicense.isPro && (fps > 30 || resolutionScale >= 0.99 || videoBitsPerSecond > 8000000)) {
      closeExportModal();
      if (!requireProFeature('1080p 60fps 무워터마크 고화질 내보내기 (무료판은 720p 30fps 표준 화질 가능)')) {
        if ($('exportFpsSelect')) $('exportFpsSelect').value = '30';
        if ($('exportResSelect')) $('exportResSelect').value = '0.67';
        if ($('exportBitrateSelect')) $('exportBitrateSelect').value = '8000000';
        return;
      }
    }

    stopExportPreview();
    $('exportModal')?.classList.add('hidden');
    if (!state.scenes.length) return;
    stopPlayback();

    const overlay = $('exportOverlay');
    const bar = $('exportProgressBar');
    const sub = $('exportStatusSub');
    const warn = $('exportTabWarn');
    if ($('exportStatusTitle')) {
      const speedLabel = Math.abs(exportSpeed - 1.0) >= 0.05 ? ` · ⚡ ${exportSpeed.toFixed(1)}x` : '';
      $('exportStatusTitle').textContent = `고화질 영상 렌더링 중 (${fps} FPS${speedLabel})...`;
    }
    overlay.classList.remove('hidden');
    if (warn) warn.classList.add('hidden');
    bar.style.width = '0%';
    sub.textContent = '0%';

    activeExportAbort = { aborted: false };

    try {
      await ensureFontsLoaded('', 5000);
      const autoLoudness = $('chkExportAutoLoudness')
        ? Boolean($('chkExportAutoLoudness').checked)
        : state.audio.autoMaster !== false;
      const result = await exportReelsVideo({
        canvas,
        ctx,
        state,
        audioEngine,
        fps,
        videoBitsPerSecond,
        resolutionScale,
        exportSpeed,
        audioSpeedMode,
        autoLoudness,
        abortSignal: activeExportAbort,
        onVisibilityWarning: (isHidden) => {
          if (warn) warn.classList.toggle('hidden', !isHidden);
        },
        onProgress: (pct, cur, total, etaSec) => {
          bar.style.width = `${pct}%`;
          const etaText = Number.isFinite(etaSec) && etaSec > 0 ? ` · 약 ${etaSec}초 남음` : ' · 마무리 중…';
          sub.textContent = `${pct}% (${cur.toFixed(1)}s / ${total.toFixed(1)}s)${etaText}`;
        },
      });
      if (result.aborted) {
        showToast('⏹ 렌더링이 취소되었습니다.');
      } else {
        window.__lastExportResult = result;
        try { audioEngine.triggerSfx('shimmer'); } catch {}
        const hiddenNote = result.tabWasHidden ? ' (⚠️ 도중 탭 이동이 감지됨)' : '';
        showToast(`🎬 저장 완료! ${result.filename} (${result.sizeMB}MB)${hiddenNote}`, 5000);
        openExportDoneModal(result);
      }
    } catch (err) {
      console.error(err);
      showToast(`내보내기 오류: ${err.message}`, 4500);
    } finally {
      activeExportAbort = null;
      overlay.classList.add('hidden');
      if (warn) warn.classList.add('hidden');
      state.playback.currentTime = Math.min(0.5, getTotalDuration(state.scenes));
      drawCurrent();
    }
  });
}

// --- Package E: AI Theme & Genre Auto-Thumbnail Creator Studio ---
const thumbState = {
  themeKey: 'youtube-impact',
  ratio: '16:9',
  bgSource: 'current-frame',
  customBgImg: null,
  snapshotCanvas: null,
  badge: '',
  headline: '',
  subtext: '',
  tag: '',
  textScale: 1.0,
  dimStrength: 55,
  bgScale: 1.04,
  bgX: 0,
  bgY: 0,
  bgBrightness: 95,
  initializedOnce: false,
  lastProjectSig: '',
};

function initThumbnailStudioSelects() {
  const themeSel = $('thumbThemeSelect');
  if (themeSel && !themeSel.options.length) {
    THUMB_THEMES.forEach((t) => {
      const opt = document.createElement('option');
      opt.value = t.key;
      opt.textContent = t.label;
      themeSel.appendChild(opt);
    });
  }
  const ratioSel = $('thumbRatioSelect');
  if (ratioSel && !ratioSel.options.length) {
    Object.entries(THUMB_RATIOS).forEach(([k, v]) => {
      const opt = document.createElement('option');
      opt.value = k;
      opt.textContent = v.label;
      ratioSel.appendChild(opt);
    });
  }
}

function populateThumbBgSources() {
  const sel = $('thumbBgSource');
  if (!sel) return;
  const prev = sel.value || thumbState.bgSource;
  sel.innerHTML = '';

  const optSnap = document.createElement('option');
  optSnap.value = 'current-frame';
  optSnap.textContent = '📸 현재 미리보기 화면 그대로';
  sel.appendChild(optSnap);

  if (thumbState.customBgImg) {
    const optCustom = document.createElement('option');
    optCustom.value = 'custom-upload';
    optCustom.textContent = '📁 직접 업로드한 배경 사진';
    sel.appendChild(optCustom);
  }

  state.assets.forEach((a, idx) => {
    const opt = document.createElement('option');
    opt.value = `asset:${a.id}`;
    opt.textContent = `${a.type === 'video' ? '🎞️' : '🖼️'} 소재 #${idx + 1} ${a.name}`;
    sel.appendChild(opt);
  });

  if ([...sel.options].some((o) => o.value === prev)) {
    sel.value = prev;
  } else {
    sel.value = 'current-frame';
    thumbState.bgSource = 'current-frame';
  }
}

function getThumbBgElement() {
  if (thumbState.bgSource === 'custom-upload' && thumbState.customBgImg) {
    return thumbState.customBgImg;
  }
  if (thumbState.bgSource.startsWith('asset:')) {
    const id = thumbState.bgSource.slice(6);
    const asset = state.assets.find((a) => a.id === id);
    if (asset) {
      return asset.type === 'video' ? asset.videoEl : asset.img;
    }
  }
  return thumbState.snapshotCanvas || canvas;
}

function syncThumbInputsFromState() {
  if ($('thumbThemeSelect')) $('thumbThemeSelect').value = thumbState.themeKey;
  if ($('thumbRatioSelect')) $('thumbRatioSelect').value = thumbState.ratio;
  if ($('thumbBadgeInput')) $('thumbBadgeInput').value = thumbState.badge;
  if ($('thumbHeadlineInput')) $('thumbHeadlineInput').value = thumbState.headline;
  if ($('thumbSubtextInput')) $('thumbSubtextInput').value = thumbState.subtext;
  if ($('thumbTagInput')) $('thumbTagInput').value = thumbState.tag;
  if ($('thumbTextScale')) $('thumbTextScale').value = thumbState.textScale;
  if ($('thumbTextScaleVal')) $('thumbTextScaleVal').textContent = `${Math.round(thumbState.textScale * 100)}%`;
  if ($('thumbDimStrength')) $('thumbDimStrength').value = thumbState.dimStrength;
  if ($('thumbDimStrengthVal')) $('thumbDimStrengthVal').textContent = `${thumbState.dimStrength}%`;
  if ($('thumbBgScale')) $('thumbBgScale').value = thumbState.bgScale;
  if ($('thumbBgScaleVal')) $('thumbBgScaleVal').textContent = `${thumbState.bgScale.toFixed(2)}x`;
  if ($('thumbBgX')) $('thumbBgX').value = thumbState.bgX;
  if ($('thumbBgXVal')) $('thumbBgXVal').textContent = `${thumbState.bgX > 0 ? '+' : ''}${thumbState.bgX}%`;
  if ($('thumbBgY')) $('thumbBgY').value = thumbState.bgY;
  if ($('thumbBgYVal')) $('thumbBgYVal').textContent = `${thumbState.bgY > 0 ? '+' : ''}${thumbState.bgY}%`;
}

function redrawThumbStudio() {
  const c = $('thumbStudioCanvas');
  if (!c) return;
  renderThumbnailCanvas(c, thumbState, getThumbBgElement());
  const rInfo = THUMB_RATIOS[thumbState.ratio] || THUMB_RATIOS['16:9'];
  if ($('thumbResLabel')) $('thumbResLabel').textContent = `${rInfo.width} × ${rInfo.height} (${rInfo.label})`;
}

function runAutoThumbDesign(explicitThemeKey = null) {
  if ($('prodName')) state.product.name = $('prodName').value;
  if ($('prodFeatures')) state.product.features = $('prodFeatures').value;
  const plan = autoDesignThumbnailFromProject(state, explicitThemeKey);
  thumbState.themeKey = plan.themeKey;
  thumbState.badge = plan.badge;
  thumbState.headline = plan.headline;
  thumbState.subtext = plan.subtext;
  thumbState.tag = plan.tag;
  syncThumbInputsFromState();
  redrawThumbStudio();
}

if ($('btnOpenThumbStudio')) {
  $('btnOpenThumbStudio').addEventListener('click', () => {
    stopPlayback();
    initThumbnailStudioSelects();
    const snap = document.createElement('canvas');
    snap.width = canvas.width || 1080;
    snap.height = canvas.height || 1920;
    snap.getContext('2d').drawImage(canvas, 0, 0);
    thumbState.snapshotCanvas = snap;

    populateThumbBgSources();
    const projectSig = `${state.product.name || ''}|${state.scenes[0]?.id || ''}|${state.scenes.length}`;
    if (!thumbState.initializedOnce || thumbState.lastProjectSig !== projectSig) {
      thumbState.ratio = THUMB_RATIOS[state.design.aspectRatio] ? state.design.aspectRatio : '9:16';
      runAutoThumbDesign('auto');
      thumbState.initializedOnce = true;
      thumbState.lastProjectSig = projectSig;
    } else {
      syncThumbInputsFromState();
      redrawThumbStudio();
    }
    $('thumbnailModal')?.classList.remove('hidden');
  });
}

if ($('btnCloseThumbModal')) {
  $('btnCloseThumbModal').addEventListener('click', () => $('thumbnailModal')?.classList.add('hidden'));
}

if ($('btnThumbAutoDesign')) {
  $('btnThumbAutoDesign').addEventListener('click', () => {
    runAutoThumbDesign('auto');
    showToast('✨ 프로젝트 상품·씬 내용을 분석해 최적의 썸네일 테마와 카피를 자동 기획했습니다!');
  });
}

if ($('thumbThemeSelect')) {
  $('thumbThemeSelect').addEventListener('change', (e) => {
    const chosen = e.target.value;
    if (!FREE_THUMB_THEMES.has(chosen) && !requireProFeature('프리미엄 8종 AI 썸네일 테마')) {
      e.target.value = thumbState.themeKey;
      return;
    }
    thumbState.themeKey = chosen;
    const theme = THUMB_THEMES.find((t) => t.key === thumbState.themeKey);
    if (theme && !thumbState.badge) thumbState.badge = theme.defaultBadge;
    redrawThumbStudio();
  });
}
if ($('thumbRatioSelect')) {
  $('thumbRatioSelect').addEventListener('change', (e) => {
    thumbState.ratio = e.target.value;
    redrawThumbStudio();
  });
}
if ($('thumbBgSource')) {
  $('thumbBgSource').addEventListener('change', (e) => {
    thumbState.bgSource = e.target.value;
    redrawThumbStudio();
  });
}
if ($('btnThumbUploadBg') && $('inputThumbBgFile')) {
  $('btnThumbUploadBg').addEventListener('click', () => {
    $('inputThumbBgFile').value = '';
    $('inputThumbBgFile').click();
  });
  $('inputThumbBgFile').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      thumbState.customBgImg = await loadImageFromDataUrl(dataUrl);
      thumbState.bgSource = 'custom-upload';
      populateThumbBgSources();
      if ($('thumbBgSource')) $('thumbBgSource').value = 'custom-upload';
      redrawThumbStudio();
      showToast(`📁 배경 사진(${file.name})을 썸네일에 적용했습니다.`);
    } catch (err) {
      showToast(`사진 불러오기 실패: ${err.message}`, 4000);
    }
  });
}

const bindThumbText = (id, key) => {
  if (!$(id)) return;
  $(id).addEventListener('input', (e) => {
    thumbState[key] = e.target.value;
    redrawThumbStudio();
  });
};
bindThumbText('thumbBadgeInput', 'badge');
bindThumbText('thumbHeadlineInput', 'headline');
bindThumbText('thumbSubtextInput', 'subtext');
bindThumbText('thumbTagInput', 'tag');

const bindThumbSlider = (id, valId, key, fmt) => {
  if (!$(id)) return;
  $(id).addEventListener('input', (e) => {
    thumbState[key] = Number(e.target.value);
    if ($(valId)) $(valId).textContent = fmt(thumbState[key]);
    redrawThumbStudio();
  });
};
bindThumbSlider('thumbTextScale', 'thumbTextScaleVal', 'textScale', (v) => `${Math.round(v * 100)}%`);
bindThumbSlider('thumbDimStrength', 'thumbDimStrengthVal', 'dimStrength', (v) => `${v}%`);
bindThumbSlider('thumbBgScale', 'thumbBgScaleVal', 'bgScale', (v) => `${v.toFixed(2)}x`);
bindThumbSlider('thumbBgX', 'thumbBgXVal', 'bgX', (v) => `${v > 0 ? '+' : ''}${v}%`);
bindThumbSlider('thumbBgY', 'thumbBgYVal', 'bgY', (v) => `${v > 0 ? '+' : ''}${v}%`);

if ($('btnThumbAiCopy')) {
  $('btnThumbAiCopy').addEventListener('click', async () => {
    if (!state.settings.geminiKey?.trim()) {
      showToast('⚙️ Gemini API 키가 없어 내장 자동 기획 엔진으로 실행합니다. (설정에서 키 입력 시 AI 3안 카피 생성 가능!)', 4200);
      runAutoThumbDesign(thumbState.themeKey);
      return;
    }
    const btn = $('btnThumbAiCopy');
    const orig = btn.textContent;
    btn.disabled = true;
    btn.textContent = '🤖 AI 카피 기획중...';
    try {
      const theme = THUMB_THEMES.find((t) => t.key === thumbState.themeKey) || THUMB_THEMES[0];
      const bgEl = getThumbBgElement();
      let previewJpeg = '';
      if (bgEl) {
        const tmp = document.createElement('canvas');
        const mw = bgEl.videoWidth || bgEl.naturalWidth || bgEl.width || 512;
        const mh = bgEl.videoHeight || bgEl.naturalHeight || bgEl.height || 512;
        const s = Math.min(512 / mw, 512 / mh);
        tmp.width = Math.max(64, Math.round(mw * s));
        tmp.height = Math.max(64, Math.round(mh * s));
        tmp.getContext('2d').drawImage(bgEl, 0, 0, tmp.width, tmp.height);
        previewJpeg = tmp.toDataURL('image/jpeg', 0.8);
      }
      const res = await generateAiThumbnailCopies({
        product: state.product,
        scenes: state.scenes,
        themeLabel: theme.label,
        genreHint: theme.genreHint,
        imageDataUrl: previewJpeg,
        settings: state.settings,
      });
      const wrap = $('thumbAiVariantsWrap');
      const list = $('thumbAiVariantsList');
      if (wrap && list) {
        list.innerHTML = '';
        res.variants.forEach((v, i) => {
          const card = document.createElement('button');
          card.type = 'button';
          card.className = 'thumb-variant-btn';
          const strongName = document.createElement('strong');
          strongName.textContent = String(v.name || `안 ${i + 1}`);
          const spanHead = document.createElement('span');
          spanHead.textContent = String(v.headline || '').replace(/\n/g, ' ');
          card.appendChild(strongName);
          card.appendChild(spanHead);
          card.addEventListener('click', () => {
            thumbState.badge = v.badge || '';
            thumbState.headline = v.headline || '';
            thumbState.subtext = v.subtext || '';
            thumbState.tag = v.tag || '';
            syncThumbInputsFromState();
            redrawThumbStudio();
          });
          list.appendChild(card);
        });
        wrap.classList.remove('hidden');
      }
      const first = res.variants[0];
      if (first) {
        thumbState.badge = first.badge || '';
        thumbState.headline = first.headline || '';
        thumbState.subtext = first.subtext || '';
        thumbState.tag = first.tag || '';
        syncThumbInputsFromState();
        redrawThumbStudio();
      }
      showToast(`🤖 AI 클릭률 극대화 썸네일 카피 ${res.variants.length}안 생성 완료! (${res.modelUsed})`, 4000);
    } catch (err) {
      showToast(`AI 썸네일 기획 오류: ${err.message}`, 4500);
    } finally {
      btn.disabled = false;
      btn.textContent = orig;
    }
  });
}

if ($('btnThumbDownload')) {
  $('btnThumbDownload').addEventListener('click', async () => {
    await ensureFontsLoaded(
      [thumbState.headline, thumbState.subtext, thumbState.badge, thumbState.tag].join(''),
      5000
    );
    renderThumbnailCanvas($('thumbStudioCanvas'), thumbState, getThumbBgElement());
    downloadThumbnailCanvas($('thumbStudioCanvas'), state.product.name, thumbState.ratio, thumbState.themeKey);
    showToast('💾 고화질 썸네일(PNG)이 다운로드되었습니다!');
  });
}

if ($('btnThumbInsertScene')) {
  $('btnThumbInsertScene').addEventListener('click', async () => {
    if (!requireProFeature('썸네일 1번 커버컷 원클릭 삽입')) return;
    const c = $('thumbStudioCanvas');
    if (!c) return;
    try {
      const dataUrl = c.toDataURL('image/png');
      const img = await loadImageFromDataUrl(dataUrl);
      pushHistory('썸네일 커버 컷 삽입');
      const assetId = `asset_thumb_${Date.now()}`;
      state.assets.unshift({
        id: assetId,
        type: 'image',
        name: `썸네일_${thumbState.themeKey}.png`,
        angle: 'front',
        dataUrl,
        img,
      });
      const coverScene = {
        id: `sc_thumb_${Date.now()}`,
        role: 'hook',
        duration: 1.6,
        badge: '',
        headline: '',
        subtext: '',
        narration: '',
        motion: 'zoom-in',
        transition: 'none',
        assetId,
      };
      state.scenes.unshift(coverScene);
      state.selectedSceneId = coverScene.id;
      state.playback.currentTime = 0.2;
      renderAssetList();
      renderSceneTimeline();
      renderSceneInspector();
      drawCurrent();
      $('thumbnailModal')?.classList.add('hidden');
      showToast('🎬 완성된 썸네일을 타임라인 1번 커버 컷(1.6초)으로 삽입했습니다!', 4000);
    } catch (err) {
      showToast(`커버 컷 삽입 실패: ${err.message}`, 4000);
    }
  });
}

// Load Topic-Matched Sample Project (Replaces legacy hardcoded sports sample)
async function loadDemoProduct(topicIdOverride = null) {
  const tid = topicIdOverride || state.topicId || 'travel-vlog';
  await selectCreatorTopic(tid, { loadSample: true, closeWizard: false, announce: false });
}

function loadVideoFromUrl(url, name) {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.loop = false;
    video.preload = 'auto';
    if (!/^blob:|^data:/i.test(String(url || ''))) {
      video.crossOrigin = 'anonymous';
    }
    let settled = false;
    const finishOk = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        video.addEventListener('seeked', () => drawCurrent(), { once: true });
        video.currentTime = Math.min(0.05, Math.max(0.01, (video.duration || 1) * 0.02));
      } catch {}
      resolve({
        id: `vid_${name.replace(/\W/g, '_')}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: 'video',
        name,
        dataUrl: url,
        duration: Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 3,
        videoEl: video,
      });
    };
    const finishErr = (msg) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(new Error(msg));
    };
    const timer = setTimeout(() => {
      if (video.readyState >= 1) finishOk();
      else finishErr(`클립 로드 시간 초과: ${url}`);
    }, 8000);
    video.onloadeddata = finishOk;
    video.oncanplay = finishOk;
    video.onerror = () => finishErr(`클립 로드 실패: ${url}`);
    video.src = url;
    video.load();
  });
}

async function loadBf1002rProject() {
  stopPlayback();
  showToast('🏆 BF-1002R 720p 럭셔리 30초 프로젝트 불러오는 중...');
  const manifest = [
    { file: 'cut01.mp4', role: 'hook', badge: 'BODYFORCE', headline: '줄로만 당기는 로잉은 [끝]', subtext: '', narration: '줄 로잉은 이제 끝.', sfx: 'droplet', motion: 'static' },
    { file: 'cut02.mp4', role: 'feature', badge: '', headline: '거치대에서 팔을 펼치는 [순간]', subtext: '', narration: '양팔을 펼치는 순간,', sfx: 'metallic-click', motion: 'static' },
    { file: 'cut03.mp4', role: 'feature', badge: '', headline: '거실이 고요한 [호수] 위로', subtext: '양팔 독립형 풀 스트로크', narration: '거실이 고요한 호수로.', sfx: 'water-whoosh', motion: 'static' },
    { file: 'cut04.mp4', role: 'feature', badge: '', headline: '진짜 노를 젓는\n[양팔 독립] 로잉 궤적', subtext: '', narration: '진짜 노를 젓는 양팔 궤적.', sfx: 'water-whoosh', motion: 'static' },
    { file: 'cut05.mp4', role: 'detail', badge: 'ONE-TOUCH DIAL', headline: '손끝 하나로 끝내는\n전자식 [원터치 다이얼]', subtext: '', narration: '손끝 하나로, 원터치 다이얼.', sfx: 'metallic-click', motion: 'static' },
    { file: 'cut07.mp4', role: 'detail', badge: '', headline: '하체 · 코어 · 등 라인\n[단 한 번에]', subtext: '', narration: '하체와 코어, 등까지 한 번에.', sfx: 'water-whoosh', motion: 'static' },
    { file: 'cut09.mp4', role: 'detail', badge: 'CRAFTSMANSHIP', headline: '비교할 수 없는\n[묵직한 완성도]', subtext: '', narration: '비교할 수 없는 묵직한 완성도.', sfx: 'bass-drop', motion: 'static', clipStart: 0.69 },
    { file: 'cut10.mp4', role: 'detail', badge: '', headline: '가장 조용하고 품격 있는 [마무리]', subtext: '', narration: '조용하고 품격 있는 마무리.', sfx: 'metallic-click', motion: 'static' },
    { file: 'cut11.mp4', role: 'offer', badge: 'FOLDABLE DESIGN', headline: '간편한 [접이식] 보관\n거실 속 프리미엄 오브제', subtext: '', narration: '접어서 세우는 거실 오브제.', sfx: 'luxury-swell', motion: 'static' },
    { file: 'cut12.mp4', role: 'offer', badge: 'BODYFORCE', headline: '기구가 아닌 [프리미엄 오브제]', subtext: 'BF-1002R', narration: '바디포스, 비에프 천이알.', sfx: 'bass-drop', motion: 'static', audioMuteStart: 2.15, audioMuteEnd: 3.0 },
    { file: 'cut13.mp4', role: 'cta', badge: '', headline: '댓글에 [[로잉]] 입력 시\n상세 스펙 · 혜택 DM 발송', subtext: '010-4147-6307', narration: '댓글에 로잉, 혜택 받아가세요.', sfx: 'luxury-swell', motion: 'static' },
  ];

  const loadedAssets = [];
  const builtScenes = [];

  for (let i = 0; i < manifest.length; i++) {
    const m = manifest[i];
    try {
      const asset = await loadVideoFromUrl(`projects/bf1002r_720p/${m.file}`, m.file);
      const fullDur = Number((asset.duration || 3.0).toFixed(2));
      const cStart = m.clipStart != null ? Number(m.clipStart) : 0;
      const cEnd = m.clipEnd != null ? Number(m.clipEnd) : fullDur;
      const effDur = Number(Math.max(0.5, cEnd - cStart).toFixed(2));
      loadedAssets.push(asset);
      builtScenes.push({
        id: `bf_${i + 1}`,
        role: m.role,
        duration: effDur,
        clipStart: cStart,
        clipEnd: cEnd,
        speedMode: 'normal',
        badge: m.badge,
        headline: m.headline.replace('[[로잉]]', '[로잉]'),
        subtext: m.subtext,
        narration: m.narration || '',
        motion: m.motion || 'static',
        sfx: m.sfx,
        clipVolume: m.clipVolume != null ? m.clipVolume : 100,
        audioMuteStart: m.audioMuteStart != null ? m.audioMuteStart : null,
        audioMuteEnd: m.audioMuteEnd != null ? m.audioMuteEnd : null,
        assetId: asset.id,
      });
    } catch {
      // skip clips still downloading
    }
  }

  if (!loadedAssets.length) {
    showToast('아직 720p 클립 다운로드가 진행 중입니다. 잠시 후 다시 눌러주세요!', 4000);
    return;
  }

  state.isDemoMode = false;
  resetTransitionCache();
  state.assets = loadedAssets;
  state.scenes = builtScenes;
  state.selectedSceneId = builtScenes[0].id;
  state.playback.currentTime = 0.2;

  state.product = {
    name: '바디포스 BF-1002R 로잉머신',
    category: 'fitness',
    tone: 'premium',
    originalPrice: '',
    salePrice: '',
    features: '양팔 독립형 리얼 로잉 궤적\n전자식 원터치 LED 다이얼\n간편한 수직 접이식 보관 & 이동 바퀴',
    cta: '댓글에 [로잉] 남기고 혜택 받기',
  };
  state.design.template = 'luxury-dark';
  state.design.accentColor = '#D4AF37';
  state.design.transitionStyle = 'fade';
  state.design.colorGrade = 'original';
  state.design.showSubtitles = true;
  state.design.cropWatermark = true;
  state.design.enableVisualFx = true;
  state.design.endBrandOnly = true;
  state.audio.bgmPreset = 'chanel-minimal';
  state.audio.bgmVolume = 34;
  state.audio.enableBgm = true;
  state.audio.enableSfx = true;
  state.audio.enableTtsVoice = true;
  state.audio.keepClipAudio = true;
  state.audio.autoDuck = true;
  undoStack.length = 0;
  redoStack.length = 0;
  updateUndoRedoButtons();

  state.caption = [
    '🖤 기구가 아닌 프리미엄 오브제, 바디포스 BF-1002R',
    '',
    '줄로만 당기는 로잉은 이제 잊으세요.',
    '거치대에서 양팔을 펼치는 순간, 거실이 고요한 호수 위로 바뀝니다.',
    '',
    '✅ 중앙 줄 없는 양팔 독립형 리얼 로잉 궤적',
    '✅ 손끝 하나로 끝내는 전자식 원터치 LED 다이얼',
    '✅ 간편한 수직 접이식 보관으로 거실 인테리어까지',
    '',
    '💬 댓글에 [로잉] 남겨주시면 상세 스펙과 단독 혜택을 DM으로 보내드립니다.',
  ].join('\n');
  state.hashtags = '#로잉머신 #홈트레이닝 #전신유산소 #실내유산소 #홈짐인테리어 #로잉머신추천 #프리미엄홈트 #헬스기구 #BF1002R #바디포스 #동화스포츠';

  $('transitionStyle').value = 'fade';
  if ($('colorGrade')) $('colorGrade').value = 'original';
  $('bgmPreset').value = 'chanel-minimal';
  $('bgmVolume').value = 34;
  $('bgmVolumeVal').textContent = '34%';
  $('chkShowSubtitles').checked = true;
  $('chkCropWatermark').checked = true;

  syncAllControlsFromState();
  applyAudioAndFxState();
  if (typeof renderCategoryBrandPresets === 'function') renderCategoryBrandPresets();
  if (typeof flowDirectorState !== 'undefined') {
    flowDirectorState.selectedRecIdx = 0;
    flowDirectorState.userEditedPrompt = false;
  }
  renderAssetList();
  renderSceneTimeline();
  renderSceneInspector();
  drawCurrent();
  scheduleAutoSave();
  showToast(`🏆 BF-1002R 720p 클립 ${loadedAssets.length}개 로드 완료! (1.0x 매끄러운 60fps 재생 준비됨)`, 4500);
}

if ($('btnLoadBf1002r')) {
  $('btnLoadBf1002r').addEventListener('click', loadBf1002rProject);
}

async function loadMixedVideoAndPhotoSample() {
  document.querySelectorAll('.topbar-dropdown').forEach((d) => d.classList.add('hidden'));
  stopPlayback();
  showToast('🎬 실제 MP4 영상 + 고화질 사진 혼합 샘플을 불러오는 중입니다…', 2600);
  try {
    const resp = await fetch('projects/bf1002r_720p/cut01.mp4');
    if (!resp.ok) throw new Error('샘플 MP4 클립을 찾을 수 없습니다.');
    const mp4Blob = await resp.blob();
    const mp4File = new File([mp4Blob], '02_sample_motion_clip.mp4', { type: 'video/mp4' });

    const off = document.createElement('canvas');
    off.width = 1080;
    off.height = 1920;
    const octx = off.getContext('2d');
    const grad = octx.createLinearGradient(0, 0, 1080, 1920);
    grad.addColorStop(0, '#1e293b');
    grad.addColorStop(0.5, '#334155');
    grad.addColorStop(1, '#0f172a');
    octx.fillStyle = grad;
    octx.fillRect(0, 0, 1080, 1920);
    octx.fillStyle = 'rgba(250, 204, 21, 0.22)';
    octx.beginPath();
    octx.arc(540, 660, 340, 0, Math.PI * 2);
    octx.fill();
    octx.fillStyle = '#f8fafc';
    octx.textAlign = 'center';
    octx.font = '800 68px "Pretendard Variable", sans-serif';
    octx.fillText('CHALKIP PHOTO CUT #1', 540, 680);
    const jpgBlob = await new Promise((res) => off.toBlob(res, 'image/jpeg', 0.9));
    const photoFile = new File([jpgBlob], '01_sample_intro_photo.jpg', { type: 'image/jpeg' });

    pushHistory('영상+사진 혼합 샘플');
    state.isDemoMode = false;
    state.assets = [];
    state.scenes = [];
    await handleFiles([photoFile, mp4File], false, { autoAddToTimeline: true });
    if (state.scenes[0]) {
      state.scenes[0].headline = '사진과 실제 MP4 영상을 한 번에';
      state.scenes[0].subtext = '새로고침해도 원본 그대로 유지됩니다';
    }
    if (state.scenes[1]) {
      state.scenes[1].headline = '실제 MP4 클립 편집 · 초단위 분할 가능';
      state.scenes[1].subtext = '우측 패널에서 메인+보조 자막을 같이 수정해 보세요';
    }
    renderSceneTimeline();
    renderSceneInspector();
    drawCurrent();
    await flushWorkspaceAutoSaveNow();
  } catch (err) {
    showToast(`혼합 샘플 불러오기 안내: ${err.message}`, 4200);
  }
}

if ($('btnLoadMixedVideoSample')) {
  $('btnLoadMixedVideoSample').addEventListener('click', loadMixedVideoAndPhotoSample);
}

async function loadForceBumperProject() {
  stopPlayback();
  showToast('🏋️ 포스 범퍼플레이트 × MD-6115 720p 크로스핏 프로젝트 불러오는 중...');
  const manifest = [
    {
      file: 'cut01.mp4',
      role: 'hook',
      badge: 'CROSSFIT · HYROX',
      headline: '아직도 [쇠 원판] 쓰세요?',
      subtext: '바닥에 던질 때마다 관장님 눈치 보였다면',
      narration: '',
      sfx: 'plate-slam',
      impactEffect: 'bass-shake',
      motion: 'static',
      clipStart: 0.15,
      clipEnd: 2.95,
      duration: 3.15,
      speedMode: 'normal',
    },
    {
      file: 'cut02.mp4',
      role: 'feature',
      badge: '100% SOLID RUBBER',
      headline: '겉만 고무? 속까지 [통고무]',
      subtext: '3개월 만에 갈라지는 저가형과 급이 다름',
      narration: '',
      sfx: 'barbell-clank',
      impactEffect: 'none',
      motion: 'static',
      clipStart: 0.05,
      clipEnd: 2.85,
      duration: 2.8,
      speedMode: 'normal',
    },
    {
      file: 'cut03.mp4',
      role: 'detail',
      badge: '50MM STAINLESS',
      headline: '던져도 찌그러짐 [ZERO]',
      subtext: '마모 없는 50mm 정밀 스테인리스 홀',
      narration: '',
      sfx: 'metallic-click',
      impactEffect: 'none',
      motion: 'static',
      clipStart: 0,
      clipEnd: 2.8,
      duration: 2.8,
      speedMode: 'normal',
    },
    {
      file: 'cut04.mp4',
      role: 'feature',
      badge: 'OLYMPIC 45CM',
      headline: '올블랙 [5~25KG] 풀라인업',
      subtext: '지름 45cm 국제 규격 · 낱개 구매 가능',
      narration: '',
      sfx: 'chalk-whoosh',
      impactEffect: 'none',
      motion: 'static',
      clipStart: 0,
      clipEnd: 2.85,
      duration: 2.85,
      speedMode: 'normal',
    },
    {
      file: 'cut05.mp4',
      role: 'detail',
      badge: 'HYROX SEASON',
      headline: '진짜들은 [올블랙]으로 든다',
      subtext: '크로스핏 박스 · 홈짐 끝판왕 세팅',
      narration: '',
      sfx: 'bass-drop',
      impactEffect: 'bass-shake',
      motion: 'static',
      clipStart: 0,
      clipEnd: 2.95,
      duration: 2.95,
      speedMode: 'normal',
    },
    {
      file: 'cut06.mp4',
      role: 'offer',
      badge: 'BONUS · MD-6115',
      headline: '원판 굴러다니면 [이거]',
      subtext: '바퀴 달린 16칸 완조립 거치대 MD-6115',
      narration: '',
      sfx: 'metallic-click',
      impactEffect: 'none',
      motion: 'static',
      clipStart: 0,
      clipEnd: 2.95,
      duration: 2.95,
      speedMode: 'normal',
    },
    {
      file: 'cut07.mp4',
      role: 'cta',
      badge: 'DONGHWA SPORTS',
      headline: '댓글에 [범퍼] 남기면',
      subtext: '5~25kg 낱개 단가 · 거치대 특가 DM',
      narration: '',
      sfx: 'bass-drop',
      impactEffect: 'none',
      motion: 'static',
      clipStart: 0,
      clipEnd: 3.0,
      duration: 3.8,
      speedMode: 'normal',
    },
  ];

  const loadedAssets = [];
  const builtScenes = [];

  for (let i = 0; i < manifest.length; i++) {
    const m = manifest[i];
    try {
      const asset = await loadVideoFromUrl(`projects/force_bumper_720p/${m.file}`, m.file);
      const fullDur = Number((asset.duration || 3.0).toFixed(2));
      const cStart = m.clipStart != null ? Number(m.clipStart) : 0;
      const cEnd = m.clipEnd != null ? Math.min(fullDur, Number(m.clipEnd)) : fullDur;
      const effDur = m.duration != null ? Number(m.duration) : Number(Math.max(0.5, cEnd - cStart).toFixed(2));
      loadedAssets.push(asset);
      builtScenes.push({
        id: `fb_${i + 1}`,
        role: m.role,
        duration: effDur,
        clipStart: cStart,
        clipEnd: cEnd,
        speedMode: m.speedMode || 'normal',
        badge: m.badge,
        headline: m.headline,
        subtext: m.subtext,
        narration: m.narration || '',
        motion: m.motion || 'static',
        sfx: m.sfx,
        impactEffect: m.impactEffect || 'none',
        clipVolume: 100,
        audioMuteStart: null,
        audioMuteEnd: null,
        assetId: asset.id,
      });
    } catch {
      // skip unavailable
    }
  }

  if (!loadedAssets.length) {
    showToast('아직 포스 범퍼플레이트 720p 클립 다운로드가 진행 중입니다!', 4000);
    return;
  }

  state.isDemoMode = false;
  resetTransitionCache();
  state.assets = loadedAssets;
  state.scenes = builtScenes;
  state.selectedSceneId = builtScenes[0].id;
  state.playback.currentTime = 0.25;

  state.product = {
    name: '포스 범퍼플레이트 5~25kg & 전용 랙 MD-6115',
    category: 'fitness',
    tone: 'energetic',
    originalPrice: '',
    salePrice: '',
    features:
      '내부까지 100% 고밀도 통고무 (크로스핏 드랍 전용)\n50mm 스테인리스 정밀 홀 & 돌출 엣지 테두리\n국제 규격 지름 45cm (5/10/15/20/25kg 올블랙)\n16칸 완조립 이동식 전용 랙 MD-6115',
    cta: '댓글에 [범퍼] 남기고 특가 받기',
  };

  state.design.aspectRatio = '9:16';
  state.design.template = 'luxury-dark';
  state.design.accentColor = '#C8FF00';
  state.design.fontPreset = 'modern-trend';
  state.design.fontScale = '1';
  state.design.subtitleStyle = 'bold-stroke';
  state.design.subtitlePos = 'bottom';
  state.design.subtitleOffsetY = 3;
  state.design.subtitleWeight = 900;
  state.design.subtitleBgOpacity = 86;
  state.design.subtitleAnim = 'fade-up';
  state.design.subtitleAnimSpeed = 1.6;
  state.design.subtitleLineHeight = 1.24;
  state.design.transitionStyle = 'flash';
  state.design.transitionDuration = 0.18;
  state.design.colorGrade = 'high-contrast';
  state.design.colorGradeStrength = 55;
  state.design.showSubtitles = true;
  state.design.cropWatermark = true;
  state.design.cornerCoverMode = 'donghwa-pill';
  state.design.enableVisualFx = true;
  state.design.endBrandOnly = true;

  state.audio.bgmPreset = 'nike-dark';
  state.audio.bgmVolume = 64;
  state.audio.sfxVolume = 78;
  state.audio.enableBgm = true;
  state.audio.autoDuck = false; // Beat-driven CrossFit hype reel (no speech) -> keep heavy Nike pulse pumping full energy!
  state.audio.enableSfx = true;
  state.audio.enableTtsVoice = false;
  state.audio.keepClipAudio = true;

  state.caption = [
    '🏋️‍♂️ 바닥에 원판 던질 때마다 눈치 보였던 사람 손 🙋‍♂️',
    '아직도 쇠 원판·겉만 고무 원판 쓰시나요?',
    '',
    '크로스핏 · 하이록스 시즌, 진짜들이 선택하는 올블랙',
    '포스(FORCE) 범퍼플레이트 5kg ~ 25kg 🖤⚡',
    '',
    '✅ 내부까지 100% 고밀도 통고무 — 과격한 드랍에도 파손·갈라짐 걱정 ZERO',
    '✅ 내경 50mm 스테인리스 정밀 홀 — 매일 꽂고 빼도 찌그러짐 없음',
    '✅ 5/10/15/20/25kg 국제 규격 45cm · 필요한 무게만 낱개 구매 가능!',
    '✅ 바닥에 원판 굴러다닌다면? 바퀴 달린 16칸 완조립 전용 랙 MD-6115까지 한 번에 정리 끝',
    '',
    '💬 댓글에 [범퍼] 남겨주시면 무게별 낱개 단가 · MD-6115 거치대 링크를 바로 DM으로 보내드립니다!',
    '📞 크로스핏 박스 · PT샵 단체 납품 견적: 010-4147-6307',
  ].join('\n');
  state.hashtags =
    '#크로스핏 #하이록스 #범퍼플레이트 #포스범퍼플레이트 #바벨원판 #홈짐인테리어 #크로스핏박스 #웨이트트레이닝 #오운완 #원판거치대 #MD6115 #동화스포츠';

  undoStack.length = 0;
  redoStack.length = 0;
  updateUndoRedoButtons();
  syncAllControlsFromState();
  applyAudioAndFxState();
  if (typeof renderCategoryBrandPresets === 'function') renderCategoryBrandPresets();
  if (typeof flowDirectorState !== 'undefined') {
    flowDirectorState.selectedRecIdx = 0;
    flowDirectorState.userEditedPrompt = false;
  }
  renderAssetList();
  renderSceneTimeline();
  renderSceneInspector();
  drawCurrent();
  scheduleAutoSave();
  showToast(`🏋️ 포스 범퍼플레이트 × MD-6115 720p 클립 ${loadedAssets.length}개 로드 완료! (18.3초 하이임팩트)`, 4500);
}

if ($('btnLoadForceBumper')) {
  $('btnLoadForceBumper').addEventListener('click', loadForceBumperProject);
}

$('btnLoadDemo').addEventListener('click', loadDemoProduct);

// 50-Tester Request: New Blank Project Reset
if ($('btnNewProject')) {
  $('btnNewProject').addEventListener('click', () => {
    stopPlayback();
    stopBgmPreview();
    pushHistory('새 빈 프로젝트');
    state.isDemoMode = false;
    state.assets = [];
    state.detailAssets = [];
    state.scenes = [];
    state.beatMarkers = [];
    state.selectedSceneId = null;
    selectedOverlayId = null;
    state.design.template = 'none';
    state.design.showTemplateBadge = false;
    state.design.templateBadgeText = '';
    state.design.templateBadgeOffsetX = 0;
    state.design.templateBadgeOffsetY = 0;
    state.design.templateBadgeScale = 1.0;
    state.design.showWatermark = false;
    state.design.showProgress = false;
    state.design.colorGrade = 'original';
    state.design.subtitleBoxEnabled = false;
    syncAllControlsFromState();
    state.product = {
      name: '',
      category: 'running',
      tone: 'energetic',
      originalPrice: '',
      salePrice: '',
      features: '',
      cta: state.settings.defaultCta || '프로필 링크에서 지금 바로 확인 👉',
    };
    state.caption = '';
    state.hashtags = '';
    state.playback.currentTime = 0;
    audioEngine.clearVoice();
    resetTransitionCache();
    thumbState.initializedOnce = false;
    thumbState.lastProjectSig = '';
    syncProductInputsFromState();
    renderAngleChecklist();
    renderAssetList();
    renderSceneTimeline();
    renderSceneInspector();
    drawCurrent();
    showToast('✨ 새 빈 작업실이 열렸습니다! 사진이나 MP4를 화면 어디에나 드래그해 시작하세요.', 4000);
  });
}

// Save & Load Project JSON (v2: Clear warning before save + Missing media relink UI!)
function performProjectJsonDownload() {
  const payload = buildSerializableProjectPayload();
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(state.product.name || '숏폼_프로젝트').replace(/[^\w가-힣-]+/g, '_')}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
  showToast('💾 프로젝트 파일(.json)이 저장되었습니다! (영상 원본 파일은 별도로 보관해 주세요)', 4200);
}

$('btnSaveProject').addEventListener('click', () => {
  if ($('saveProjectNoticeModal')) {
    $('saveProjectNoticeModal').classList.remove('hidden');
  } else {
    performProjectJsonDownload();
  }
});

$('btnConfirmSaveProjectJson')?.addEventListener('click', () => {
  $('saveProjectNoticeModal')?.classList.add('hidden');
  performProjectJsonDownload();
});

let pendingMissingRelinkItems = [];
let activeSingleRelinkAssetId = null;

function renderMissingMediaRelinkList() {
  const list = $('missingMediaRelinkList');
  const summary = $('missingRelinkSummary');
  if (!list) return;
  list.textContent = '';
  let remaining = 0;

  pendingMissingRelinkItems.forEach((item) => {
    const isLinked = Boolean(item.linked);
    if (!isLinked) remaining++;
    const cutNums = state.scenes
      .map((s, idx) => (s.assetId === item.id ? idx + 1 : -1))
      .filter((n) => n > 0);
    const row = document.createElement('div');
    row.className = `relink-file-row${isLinked ? ' is-linked' : ''}`;

    const meta = document.createElement('div');
    meta.className = 'relink-file-meta';
    const nameEl = document.createElement('div');
    nameEl.className = 'relink-file-name';
    nameEl.textContent = `${item.type === 'video' ? '🎬' : '🖼️'} ${item.name || '원본 파일'}`;
    const subEl = document.createElement('div');
    subEl.className = 'relink-file-sub';
    subEl.textContent = isLinked
      ? `✅ 연결 완료${item.linkedName && item.linkedName !== item.name ? ` (${item.linkedName})` : ''}`
      : `${cutNums.length ? `${cutNums.join(', ')}번 컷` : '소재함'} · 원본 없음`;
    meta.appendChild(nameEl);
    meta.appendChild(subEl);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = isLinked ? 'btn btn-ghost btn-xs' : 'btn btn-outline btn-xs';
    btn.textContent = isLinked ? '다시 선택' : '이 파일 연결';
    btn.addEventListener('click', () => {
      activeSingleRelinkAssetId = item.id;
      const inp = $('inputRelinkSingleFile');
      if (inp) {
        inp.value = '';
        inp.click();
      }
    });

    row.appendChild(meta);
    row.appendChild(btn);
    list.appendChild(row);
  });

  if (summary) {
    summary.textContent =
      remaining === 0
        ? '✅ 빠진 원본 파일이 모두 연결되었습니다!'
        : `아직 연결되지 않은 파일: ${remaining}개`;
  }
}

function openMissingMediaRelinkModal(missingList) {
  pendingMissingRelinkItems = (missingList || []).map((m) => ({ ...m, linked: false, linkedName: '' }));
  if (!pendingMissingRelinkItems.length || !$('missingMediaRelinkModal')) return;
  renderMissingMediaRelinkList();
  $('missingMediaRelinkModal').classList.remove('hidden');
}

async function relinkAssetWithLocalFile(missingItem, file) {
  if (!missingItem || !file) return false;
  const isVid = file.type.startsWith('video/') || /\.(mp4|mov|webm|m4v)$/i.test(file.name);
  let newAsset;
  if (isVid) {
    const url = URL.createObjectURL(file);
    const loaded = await loadVideoFromUrl(url, file.name);
    newAsset = {
      ...loaded,
      id: missingItem.id || loaded.id,
      angle: missingItem.angle || loaded.angle,
      _rawFile: file,
      _idbSaved: false,
    };
  } else {
    const loaded = await loadAssetFromFile(file);
    newAsset = {
      ...loaded,
      id: missingItem.id || loaded.id,
      angle: missingItem.angle || loaded.angle,
      _rawFile: file,
      _idbSaved: false,
    };
  }
  const existingIdx = state.assets.findIndex((a) => a.id === newAsset.id);
  if (existingIdx >= 0) state.assets[existingIdx] = newAsset;
  else state.assets.push(newAsset);

  try {
    await putMediaBlob(newAsset.id, file, { name: file.name, type: newAsset.type });
    newAsset._idbSaved = true;
  } catch {}

  missingItem.linked = true;
  missingItem.linkedName = file.name;
  return true;
}

$('inputRelinkSingleFile')?.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file || !activeSingleRelinkAssetId) return;
  const target = pendingMissingRelinkItems.find((m) => m.id === activeSingleRelinkAssetId);
  if (!target) return;
  try {
    await relinkAssetWithLocalFile(target, file);
    renderAssetList();
    renderSceneTimeline();
    renderSceneInspector();
    drawCurrent();
    scheduleAutoSave();
    renderMissingMediaRelinkList();
    showToast(`🔗 [${file.name}] 원본 파일이 연결되었습니다!`);
  } catch (err) {
    showToast(`파일 연결 실패: ${err.message}`, 4000);
  }
});

$('inputRelinkBatchFiles')?.addEventListener('change', async (e) => {
  const files = Array.from(e.target.files || []);
  e.target.value = '';
  if (!files.length) return;
  let linkedCount = 0;
  for (const file of files) {
    const target =
      pendingMissingRelinkItems.find((m) => !m.linked && String(m.name || '').toLowerCase() === file.name.toLowerCase()) ||
      pendingMissingRelinkItems.find((m) => !m.linked && String(m.name || '').replace(/\.[^.]+$/, '').toLowerCase() === file.name.replace(/\.[^.]+$/, '').toLowerCase());
    if (target) {
      try {
        await relinkAssetWithLocalFile(target, file);
        linkedCount++;
      } catch {}
    }
  }
  if (linkedCount > 0) {
    renderAssetList();
    renderSceneTimeline();
    renderSceneInspector();
    drawCurrent();
    scheduleAutoSave();
    renderMissingMediaRelinkList();
    showToast(`🔗 파일명 매칭으로 원본 ${linkedCount}개를 자동 연결했습니다!`, 4200);
  } else {
    showToast('일치하는 파일명이 없습니다. 아래 목록에서 [이 파일 연결]로 직접 지정해 주세요.', 4200);
  }
});

$('inputLoadProject').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const res = await restoreProjectFromData(data);
    scheduleAutoSave();
    if (Array.isArray(res.missingAssets) && res.missingAssets.length > 0) {
      openMissingMediaRelinkModal(res.missingAssets);
      showToast(
        `📂 프로젝트 불러오기 완료! 빠진 원본 ${res.missingAssets.length}개를 화면에서 다시 연결해 주세요.`,
        4800
      );
    } else {
      showToast(
        `📂 프로젝트를 성공적으로 불러왔습니다! (${res.restoredCount}개 소재 · ${res.sceneCount}컷)`,
        4200
      );
    }
  } catch (err) {
    showToast(`프로젝트 불러오기 실패: ${err.message}`, 4500);
  }
  e.target.value = '';
});

// Auto-Save Recovery Banner Actions
if ($('btnRestoreAutoSave')) {
  $('btnRestoreAutoSave').addEventListener('click', async () => {
    try {
      const found = await getBestAutoSavePayload();
      if (!found?.payload) {
        showToast('복구할 자동 저장 작업이 없습니다.');
        return;
      }
      const res = await restoreProjectFromData(found.payload);
      $('autoSaveRestoreBanner')?.classList.add('hidden');
      $('topicWizardModal')?.classList.add('hidden');
      showToast(`♻️ 이전 자동 저장 작업이 사진·영상 원본 그대로 복구되었습니다! (${res.restoredCount}개 소재 · ${res.sceneCount}컷)`, 4400);
    } catch (err) {
      showToast(`자동 저장 복구 실패: ${err.message}`, 4000);
    }
  });
}
if ($('btnDismissAutoSave')) {
  $('btnDismissAutoSave').addEventListener('click', () => {
    $('autoSaveRestoreBanner')?.classList.add('hidden');
  });
}

// Topbar Compact Dropdown Menus (Samples & Project File)
function closeAllTopbarMenus() {
  document.querySelectorAll('.topbar-dropdown').forEach((el) => el.classList.add('hidden'));
}
document.querySelectorAll('[data-menu-toggle]').forEach((trigger) => {
  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    const wrap = $(trigger.dataset.menuToggle);
    const dd = wrap?.querySelector('.topbar-dropdown');
    if (!dd) return;
    const wasHidden = dd.classList.contains('hidden');
    closeAllTopbarMenus();
    if (wasHidden) dd.classList.remove('hidden');
  });
});
document.querySelectorAll('.topbar-dropdown .dropdown-item').forEach((item) => {
  item.addEventListener('click', () => closeAllTopbarMenus());
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('.topbar-menu')) closeAllTopbarMenus();
});
// Keyboard Escape: close any open modal or topbar dropdown immediately
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  closeAllTopbarMenus();
  ['settingsModal', 'exportModal', 'thumbnailModal', 'licenseModal', 'topicWizardModal', 'shortcutsModal', 'helpFaqModal', 'visualGuideModal', 'bulkSubtitleModal', 'projectVaultModal', 'accountProfileModal', 'exportDoneModal', 'saveProjectNoticeModal', 'missingMediaRelinkModal'].forEach((id) => {
    const m = $(id);
    if (m && !m.classList.contains('hidden')) {
      m.classList.add('hidden');
      if (id === 'visualGuideModal' && typeof stopVguideAutoPlay === 'function') stopVguideAutoPlay();
    }
  });
});

// Dynamic Studio Theme & White-Label Branding
// Default: Concept C (atelier-daylight) <-> 1-Click Dark Mode: Concept A (obsidian-cinema)
function applyStudioThemeAndBrand() {
  const rawTheme = state.settings.studioTheme || 'atelier-daylight';
  const theme =
    rawTheme === 'obsidian-gold'
      ? 'obsidian-cinema'
      : rawTheme === 'atelier-ivory'
      ? 'atelier-daylight'
      : rawTheme;
  if (theme === 'atelier-daylight') {
    document.documentElement.removeAttribute('data-studio-theme');
  } else {
    document.documentElement.setAttribute('data-studio-theme', theme);
  }

  const isDark = theme === 'obsidian-cinema' || theme === 'midnight-cinema';
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', theme === 'midnight-cinema' ? '#0b0d12' : isDark ? '#08080a' : '#efede8');
  }

  // Item 8: 3-Way Theme Cycle (다크 -> 라이트 -> 블루)
  if ($('themeIconSun')) $('themeIconSun').classList.toggle('hidden', theme !== 'atelier-daylight');
  if ($('themeIconMoon')) $('themeIconMoon').classList.toggle('hidden', theme !== 'obsidian-cinema');
  if ($('themeIconBlue')) $('themeIconBlue').classList.toggle('hidden', theme !== 'midnight-cinema');
  if ($('themeToggleLabel')) {
    $('themeToggleLabel').textContent =
      theme === 'obsidian-cinema' ? '다크' : theme === 'midnight-cinema' ? '블루' : '라이트';
  }
  if ($('btnThemeToggle')) {
    const nextName =
      theme === 'obsidian-cinema' ? '라이트' : theme === 'midnight-cinema' ? '다크' : '블루(네이비)';
    $('btnThemeToggle').title = `현재 테마 (${$('themeToggleLabel')?.textContent}) · 클릭 시 [${nextName}] 테마로 전환 (다크 → 라이트 → 블루 순환)`;
  }

  const brand = (state.settings.brandName || '').trim();
  const handle = (state.settings.igHandle || '').trim();
  if ($('brandHeaderSubtitle')) {
    $('brandHeaderSubtitle').textContent = brand
      ? `${brand}${handle ? ` (${handle})` : ''} · CHALKIP 찰킵`
      : '사진 한 장이 3분 만에 영상으로 · 릴스 · 쇼츠 · 롱폼';
  }
}

if ($('btnThemeToggle')) {
  $('btnThemeToggle').addEventListener('click', () => {
    const raw = state.settings.studioTheme || 'atelier-daylight';
    const cur = raw === 'obsidian-gold' ? 'obsidian-cinema' : raw === 'atelier-ivory' ? 'atelier-daylight' : raw;
    // Exact user-requested order: 다크 -> 라이트 -> 블루 -> 다크
    const cycleOrder = ['obsidian-cinema', 'atelier-daylight', 'midnight-cinema'];
    const curIdx = cycleOrder.indexOf(cur);
    const nextTheme = cycleOrder[(curIdx + 1) % cycleOrder.length];
    state.settings.studioTheme = nextTheme;
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(state.settings));
      localStorage.setItem(THEME_V2_DEFAULT_KEY, '1');
    } catch {}
    if ($('setStudioTheme')) $('setStudioTheme').value = nextTheme;
    applyStudioThemeAndBrand();
    const toastLabels = {
      'obsidian-cinema': '🌙 다크 테마(옵시디언)로 전환했습니다 · 다음 클릭: 라이트',
      'atelier-daylight': '☀️ 라이트 테마(데이라이트)로 전환했습니다 · 다음 클릭: 블루',
      'midnight-cinema': '🌌 다크 블루 테마(네이비 스튜디오)로 전환했습니다 · 다음 클릭: 다크',
    };
    showToast(toastLabels[nextTheme] || '테마를 변경했습니다.', 2600);
  });
}

// ============================================================================
// MULTI-TRACK TIMELINE LANES (FX / STICKERS / AVATAR + BGM)
// ============================================================================
function renderMultiTrackLanes() {
  const fxLane = $('fxTimelineTrack');
  const bgmLane = $('bgmTimelineTrack');

  if (fxLane) {
    const chips = [];
    let stickerCount = 0;
    let otherOvCount = 0;
    for (const sc of state.scenes) {
      for (const ov of sc.overlays || []) {
        if (ov.type === 'motion-sticker' || ov.type === 'gif-sticker') stickerCount++;
        else otherOvCount++;
      }
    }
    if (state.avatarPip?.enabled) {
      const avLabel =
        state.avatarPip.mode === 'chromakey-pip'
          ? `크로마키 PIP (${state.avatarPip.chromaKeyPreset || 'green'})`
          : `말하는 아바타 (${state.avatarPip.nameTag || 'PNGTuber'})`;
      chips.push(`<span class="mt-chip avatar" data-jump-tab="avatar">${avLabel}</span>`);
    }
    if (stickerCount > 0) {
      chips.push(`<span class="mt-chip" data-jump-tab="sticker">움짤·스티커 ${stickerCount}개</span>`);
    }
    if (otherOvCount > 0) {
      chips.push(`<span class="mt-chip" data-jump-tab="inspector">모자이크·PIP ${otherOvCount}개</span>`);
    }
    fxLane.innerHTML = chips.length
      ? chips.join('')
      : (document.body.classList.contains('easy-mode')
          ? '<span class="mt-empty">꾸미기 트랙 · 왼쪽 [스티커] 탭에서 스티커를 추가해 보세요</span>'
          : '<span class="mt-empty">꾸미기 트랙 · 왼쪽 [스티커] 또는 [아바타] 탭에서 레이어를 추가하세요</span>');
  }

  if (bgmLane) {
    const presetNames = {
      'vlog-lofi': '여행·브이로그 Lo-Fi 피아노 (84 BPM)',
      'cafe-bossa': '맛집·카페 어쿠스틱 그루브 (102 BPM)',
      'cute-marimba': '아기·일상 포근한 마림바 (108 BPM)',
      'pet-bouncy': '반려동물 톡톡 피치카토 (116 BPM)',
      'info-clean': '꿀팁·리뷰 깔끔 미니멀 비트 (104 BPM)',
      'chanel-minimal': '럭셔리 CF 미니멀 피아노 (76 BPM)',
      'nike-dark': '다크 시네마틱 펄스 (94 BPM)',
      luxury: '다크 럭셔리 시네마틱 (88 BPM)',
      energy: '에너지 스포츠 비트 (126 BPM)',
      trap: '트렌디 스트릿 비트 (96 BPM)',
      lookbook: '프리미엄 신스 그루브 (110 BPM)',
      custom: $('customBgmName')?.textContent || '커스텀 BGM',
      none: 'BGM 없음',
    };
    const isOff = state.audio.enableBgm === false || state.audio.bgmPreset === 'none';
    const gVol = state.audio.globalClipVolume != null ? Number(state.audio.globalClipVolume) : 100;
    const bgmLabel = isOff
      ? `BGM 꺼짐 · 원본 영상 볼륨 ${gVol}%`
      : `BGM · ${presetNames[state.audio.bgmPreset] || state.audio.bgmPreset} (${state.audio.bgmVolume}%) · 영상 원본음 ${gVol}%`;
    bgmLane.textContent = '';
    const bgmChip = document.createElement('span');
    bgmChip.className = 'mt-chip';
    bgmChip.textContent = bgmLabel;
    bgmLane.appendChild(bgmChip);
  }
}

if ($('fxTimelineTrack')) {
  $('fxTimelineTrack').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-jump-tab]');
    const target = chip?.dataset.jumpTab || 'sticker';
    if (target === 'avatar' || target === 'sticker') {
      document.querySelector(`.tab[data-tab="${target}"]`)?.click();
    }
  });
}
if ($('bgmTimelineTrack')) {
  $('bgmTimelineTrack').addEventListener('click', () => {
    document.querySelector('.tab[data-tab="audio"]')?.click();
  });
}
if ($('btnJumpToStickerTab')) {
  $('btnJumpToStickerTab').addEventListener('click', () => {
    document.querySelector('.tab[data-tab="sticker"]')?.click();
  });
}
if ($('btnJumpToAvatarTab')) {
  $('btnJumpToAvatarTab').addEventListener('click', () => {
    document.querySelector('.tab[data-tab="avatar"]')?.click();
  });
}

// ============================================================================
// NEW FEATURE 1: GIF / WEBP & 12 BUILT-IN 60FPS MOTION STICKERS STUDIO
// ============================================================================
function renderActiveStickerList(scene) {
  const list = $('activeStickerList');
  const badge = $('stickerActiveCountBadge');
  if (!list || !scene) return;
  const stickers = (scene.overlays || []).filter((o) => o.type === 'motion-sticker' || o.type === 'gif-sticker');
  if (badge) badge.textContent = `${stickers.length}개`;
  if (!stickers.length) {
    list.innerHTML = '<div class="wave-hint">위 스티커를 클릭하거나 움짤 파일을 올리면 캔버스에서 드래그·크기 조절할 수 있습니다.</div>';
    return;
  }

  list.innerHTML = '';
  stickers.forEach((st, idx) => {
    const card = document.createElement('div');
    card.className = `overlay-item-card${st.id === selectedOverlayId ? ' active' : ''}`;
    const isMotion = st.type === 'motion-sticker';
    card.innerHTML = `
      <div class="overlay-item-head">
        <span class="st-item-title"></span>
        <button type="button" class="btn btn-danger btn-xs st-del-btn">삭제</button>
      </div>
      ${
        isMotion
          ? `<div class="overlay-item-controls" style="margin-top:4px;">
               <span>문구</span>
               <input type="text" class="st-text-input" style="flex:1;padding:3px 6px;font-size:11px;" />
             </div>`
          : ''
      }
      <div class="overlay-item-controls" style="margin-top:4px;">
        <span>모션</span>
        <select class="st-anim-select" style="flex:1;padding:2px 5px;font-size:11px;">
          <option value="auto" ${st.anim === 'auto' || !st.anim ? 'selected' : ''}>자동 추천</option>
          <option value="bounce" ${st.anim === 'bounce' ? 'selected' : ''}>탄력 바운스</option>
          <option value="pulse" ${st.anim === 'pulse' ? 'selected' : ''}>두근 펄스</option>
          <option value="float" ${st.anim === 'float' ? 'selected' : ''}>부드러운 둥둥</option>
          <option value="wiggle" ${st.anim === 'wiggle' ? 'selected' : ''}>시선강탈 흔들림</option>
          <option value="none" ${st.anim === 'none' ? 'selected' : ''}>고정</option>
        </select>
      </div>
    `;
    const stTitleEl = card.querySelector('.st-item-title');
    if (stTitleEl) {
      stTitleEl.textContent = isMotion
        ? `모션 · ${st.text || st.name || `#${idx + 1}`}`
        : `움짤 · ${st.name || `GIF #${idx + 1}`}`;
    }
    const stInputInit = card.querySelector('.st-text-input');
    if (stInputInit) stInputInit.value = String(st.text || '');

    card.addEventListener('click', (e) => {
      if (e.target.closest('button') || e.target.closest('input') || e.target.closest('select')) return;
      selectedOverlayId = st.id;
      renderSceneOverlayList(scene);
      renderCanvasInteractLayer();
    });

    const txtInput = card.querySelector('.st-text-input');
    if (txtInput) {
      txtInput.addEventListener('input', (e) => {
        pushSceneEditHistory('스티커 문구 수정');
        st.text = e.target.value;
        drawCurrent();
      });
    }

    const animSelect = card.querySelector('.st-anim-select');
    if (animSelect) {
      animSelect.addEventListener('change', (e) => {
        pushHistory('스티커 모션 변경');
        st.anim = e.target.value;
        drawCurrent();
      });
    }

    const delBtn = card.querySelector('.st-del-btn');
    if (delBtn) {
      delBtn.addEventListener('click', () => {
        pushHistory('스티커 삭제');
        scene.overlays = (scene.overlays || []).filter((item) => item.id !== st.id);
        if (selectedOverlayId === st.id) selectedOverlayId = null;
        renderSceneOverlayList(scene);
        renderSceneTimeline();
        drawCurrent();
        showToast('스티커를 삭제했습니다.');
      });
    }

    list.appendChild(card);
  });
}

function addStickerToTargetScenes(makeOverlay) {
  const curScene = state.scenes.find((s) => s.id === state.selectedSceneId) || state.scenes[0];
  if (!curScene) {
    showToast('먼저 타임라인에 씬을 추가하거나 샘플을 불러오세요.');
    return;
  }
  const applyAll = Boolean($('chkStickerAllScenes')?.checked);
  const targets = applyAll ? state.scenes : [curScene];
  pushHistory(applyAll ? '전체 컷 스티커 추가' : '스티커 추가');
  let lastId = null;
  targets.forEach((sc, idx) => {
    if (!Array.isArray(sc.overlays)) sc.overlays = [];
    const ov = makeOverlay(idx);
    sc.overlays.push(ov);
    if (sc.id === curScene.id) lastId = ov.id;
  });
  selectedOverlayId = lastId;
  renderSceneOverlayList(curScene);
  renderSceneTimeline();
  drawCurrent();
}

function initStickerStudio() {
  const grid = $('motionStickerGrid');
  if (grid) {
    grid.innerHTML = '';
    const isCommerceTopic = Boolean(getTopicById(state.topicId)?.isCommerce);
    const COMMERCE_STICKER_IDS = new Set(['hot-sale', 'sold-out-soon', 'free-ship', 'timer-hurry', 'click-tap']);
    const orderedStickers = isCommerceTopic
      ? MOTION_STICKERS_12
      : [
          ...MOTION_STICKERS_12.filter((s) => !COMMERCE_STICKER_IDS.has(s.id)),
          ...MOTION_STICKERS_12.filter((s) => COMMERCE_STICKER_IDS.has(s.id)),
        ];
    orderedStickers.forEach((preset) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sticker-chip';
      btn.title = `${preset.label} (${preset.sub}) — 클릭하여 캔버스에 배치`;
      btn.innerHTML = `
        <span class="sticker-badge-demo" style="background:${preset.bg};color:${preset.fg};">${preset.label}</span>
        <span class="st-sub">${preset.sub}</span>
      `;
      btn.addEventListener('click', () => {
        const customText = ($('stickerCustomText')?.value || '').trim();
        const anim = $('stickerAnimPreset')?.value || 'auto';
        const r = preset.defaultRect;
        const curSc = state.scenes.find((s) => s.id === state.selectedSceneId) || state.scenes[0];
        const existingStickers = (curSc?.overlays || []).filter((o) => o.type === 'motion-sticker' || o.type === 'gif-sticker').length;
        const staggerY = (existingStickers % 5) * 0.11;
        addStickerToTargetScenes((idx) => ({
          id: `st_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
          type: 'motion-sticker',
          stickerId: preset.id,
          name: preset.label,
          text: customText || preset.label,
          anim,
          x: r.x,
          y: Number(Math.min(0.78, r.y + staggerY).toFixed(4)),
          w: r.w,
          h: r.h,
          opacity: 1,
          rotation: 0,
        }));
        showToast(`[${customText || preset.label}] 60fps 모션 스티커를 추가했습니다 (캔버스에서 드래그 이동 가능)`);
      });
      grid.appendChild(btn);
    });
  }

  if ($('inputGifSticker')) {
    $('inputGifSticker').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        showToast('움짤 프레임을 디코딩하고 있습니다...');
        const loaded = await loadStickerMediaFile(file);
        const anim = $('stickerAnimPreset')?.value || 'none';
        const aspect = loaded.width / Math.max(1, loaded.height);
        const cw = canvas.width || 1080;
        const ch = canvas.height || 1920;
        const boxW = 0.28;
        const boxH = Math.min(0.45, Math.max(0.08, (boxW * cw) / (aspect * ch)));

        addStickerToTargetScenes((idx) => ({
          id: `gif_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
          type: 'gif-sticker',
          name: file.name,
          dataUrl: loaded.dataUrl,
          mimeType: loaded.mimeType,
          anim: anim === 'auto' ? 'none' : anim,
          x: 0.62,
          y: 0.12,
          w: Number(boxW.toFixed(4)),
          h: Number(boxH.toFixed(4)),
          opacity: 1,
          radius: 10,
          shadow: true,
        }));
        const infoTxt = loaded.frameCount > 1 ? `(${loaded.frameCount}프레임 60fps 움짤)` : loaded.mediaKind === 'video' ? '(루프 MP4 스티커)' : '(스티커 이미지)';
        showToast(`${file.name} ${infoTxt} 배치 완료!`);
      } catch (err) {
        showToast(`움짤 불러오기 실패: ${err.message || err}`);
      } finally {
        e.target.value = '';
      }
    });
  }
}

// ============================================================================
// NEW FEATURE 2: AUDIO-REACTIVE TALKING AVATAR (PNGTUBER) & CHROMA-KEY PIP
// ============================================================================
let avatarTestPreviewRaf = null;
function syncAvatarTestPreviewLoop() {
  const shouldRun = Boolean(
    state.avatarPip?.enabled &&
      state.avatarPip.mode === 'talking-avatar' &&
      state.avatarPip.testSpeak &&
      !state.playback.isPlaying
  );
  if (shouldRun && !avatarTestPreviewRaf) {
    const testLoop = (now) => {
      if (
        !state.avatarPip?.enabled ||
        state.avatarPip.mode !== 'talking-avatar' ||
        !state.avatarPip.testSpeak ||
        state.playback.isPlaying
      ) {
        state._liveVoiceLevel = 0;
        avatarTestPreviewRaf = null;
        drawCurrent();
        return;
      }
      const sec = now / 1000;
      state._liveVoiceLevel = 0.25 + 0.65 * Math.abs(Math.sin(sec * 7.2) * Math.cos(sec * 2.9));
      renderFrame(ctx, state, state.playback.currentTime, false);
      avatarTestPreviewRaf = requestAnimationFrame(testLoop);
    };
    avatarTestPreviewRaf = requestAnimationFrame(testLoop);
  } else if (!shouldRun && avatarTestPreviewRaf) {
    cancelAnimationFrame(avatarTestPreviewRaf);
    avatarTestPreviewRaf = null;
    if (!state.playback.isPlaying) {
      state._liveVoiceLevel = 0;
      drawCurrent();
    }
  }
}

function syncAvatarPipUiFromState() {
  const av = state.avatarPip || createDefaultAvatarPipState();
  if ($('chkAvatarPipEnabled')) $('chkAvatarPipEnabled').checked = Boolean(av.enabled);
  if ($('avatarPipStatusPill')) {
    $('avatarPipStatusPill').textContent = av.enabled ? '활성 ON' : '꺼짐';
    $('avatarPipStatusPill').classList.toggle('modified', Boolean(av.enabled));
  }
  const isChroma = av.mode === 'chromakey-pip';
  if ($('btnAvatarModeTalking')) $('btnAvatarModeTalking').classList.toggle('active', !isChroma);
  if ($('btnAvatarModeChroma')) $('btnAvatarModeChroma').classList.toggle('active', isChroma);
  if ($('avatarTalkingControls')) $('avatarTalkingControls').classList.toggle('hidden', isChroma);
  if ($('avatarChromaControls')) $('avatarChromaControls').classList.toggle('hidden', !isChroma);

  if ($('avatarRingStyle')) $('avatarRingStyle').value = av.ringStyle || 'gold-eq';
  if ($('avatarNameTag')) $('avatarNameTag').value = av.nameTag ?? '';
  if ($('avatarSensitivity')) $('avatarSensitivity').value = av.sensitivity ?? 1.4;
  if ($('avatarSensitivityVal')) $('avatarSensitivityVal').textContent = `${Number(av.sensitivity ?? 1.4).toFixed(1)}x`;
  if ($('avatarBounce')) $('avatarBounce').value = av.bounce ?? 70;
  if ($('avatarBounceVal')) $('avatarBounceVal').textContent = `${Math.round(av.bounce ?? 70)}%`;
  if ($('chkAvatarTestSpeak')) $('chkAvatarTestSpeak').checked = Boolean(av.testSpeak);

  if ($('chromaKeyPreset')) $('chromaKeyPreset').value = av.chromaKeyPreset || 'green';
  if ($('chromaKeyColor')) $('chromaKeyColor').value = av.chromaKeyColor || '#00d84a';
  if ($('chromaSimilarity')) $('chromaSimilarity').value = av.chromaSimilarity ?? 38;
  if ($('chromaSimilarityVal')) $('chromaSimilarityVal').textContent = `${Math.round(av.chromaSimilarity ?? 38)}%`;
  if ($('chromaSmoothness')) $('chromaSmoothness').value = av.chromaSmoothness ?? 14;
  if ($('chromaSmoothnessVal')) $('chromaSmoothnessVal').textContent = `${Math.round(av.chromaSmoothness ?? 14)}%`;
  if ($('chromaSpill')) $('chromaSpill').value = av.chromaSpill ?? 65;
  if ($('chromaSpillVal')) $('chromaSpillVal').textContent = `${Math.round(av.chromaSpill ?? 65)}%`;
  if ($('chkChromaMuteVideo')) $('chkChromaMuteVideo').checked = Boolean(av.chromaMuted);

  if ($('avatarSizeSlider')) $('avatarSizeSlider').value = Math.round((Number(av.w) || 0.22) * 100);
  if ($('avatarSizeVal')) $('avatarSizeVal').textContent = `${Math.round((Number(av.w) || 0.22) * 100)}%`;
  if ($('chkAvatarAllScenes')) $('chkAvatarAllScenes').checked = av.applyToAllScenes !== false;

  document.querySelectorAll('.avatar-preset-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.presetId === av.presetId && !av.idleImageDataUrl);
  });
  syncAvatarTestPreviewLoop();
}

function initAvatarPipStudio() {
  const presetWrap = $('avatarBuiltinPresets');
  if (presetWrap) {
    presetWrap.innerHTML = '';
    AVATAR_PIP_PRESETS.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'avatar-preset-btn';
      btn.dataset.presetId = p.id;
      btn.innerHTML = `
        <div class="avatar-preset-dot" style="background:linear-gradient(135deg,${p.bg1},${p.bg2});border:2px solid ${p.ring};">${p.short}</div>
        <span>${p.name}</span>
      `;
      btn.addEventListener('click', () => {
        pushHistory('아바타 프리셋 선택');
        state.avatarPip.enabled = true;
        state.avatarPip.mode = 'talking-avatar';
        state.avatarPip.presetId = p.id;
        state.avatarPip.idleImageDataUrl = '';
        state.avatarPip.talkImageDataUrl = '';
        state.avatarPip._idleImg = null;
        state.avatarPip._talkImg = null;
        if ($('avatarUploadStatus')) $('avatarUploadStatus').textContent = `[${p.name}] 스튜디오 아바타 활성 (재생 시 목소리에 자동 반응)`;
        syncAvatarPipUiFromState();
        renderSceneTimeline();
        drawCurrent();
        showToast(`[${p.name}] 말하는 원형 아바타가 캔버스에 배치되었습니다!`);
      });
      presetWrap.appendChild(btn);
    });
  }

  if ($('chkAvatarPipEnabled')) {
    $('chkAvatarPipEnabled').addEventListener('change', (e) => {
      pushHistory('아바타 PIP 토글');
      state.avatarPip.enabled = e.target.checked;
      if (!state.avatarPip.applyToAllScenes && !state.avatarPip.sceneId) {
        state.avatarPip.sceneId = state.selectedSceneId;
      }
      syncAvatarPipUiFromState();
      renderSceneTimeline();
      drawCurrent();
    });
  }

  [$('btnAvatarModeTalking'), $('btnAvatarModeChroma')].forEach((btn) => {
    if (!btn) return;
    btn.addEventListener('click', () => {
      pushHistory('아바타 PIP 모드 변경');
      const nextMode = btn.dataset.avatarMode;
      state.avatarPip.mode = nextMode;
      if (nextMode === 'talking-avatar') {
        state.avatarPip.enabled = true;
      } else if (nextMode === 'chromakey-pip') {
        // Only enable chroma layer if chroma media is actually loaded
        if (state.avatarPip.chromaMediaUrl) state.avatarPip.enabled = true;
        if (state.avatarPip.w < 0.28) {
          state.avatarPip.w = 0.34;
          state.avatarPip.h = 0.34;
          state.avatarPip.x = 0.62;
          state.avatarPip.y = 0.56;
        }
      }
      syncAvatarPipUiFromState();
      renderSceneTimeline();
      drawCurrent();
    });
  });

  if ($('inputAvatarIdleImg')) {
    $('inputAvatarIdleImg').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const dataUrl = await fileToDataUrl(file);
        const img = await loadImageFromDataUrl(dataUrl);
        pushHistory('아바타 평소 사진 업로드');
        state.avatarPip.enabled = true;
        state.avatarPip.mode = 'talking-avatar';
        state.avatarPip.idleImageDataUrl = dataUrl;
        state.avatarPip._idleImg = img;
        if ($('avatarUploadStatus')) $('avatarUploadStatus').textContent = `평소 사진: ${file.name} 적용됨`;
        syncAvatarPipUiFromState();
        renderSceneTimeline();
        drawCurrent();
        showToast('말하는 원형 아바타 사진이 적용되었습니다!');
      } finally {
        e.target.value = '';
      }
    });
  }

  if ($('inputAvatarTalkImg')) {
    $('inputAvatarTalkImg').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const dataUrl = await fileToDataUrl(file);
        const img = await loadImageFromDataUrl(dataUrl);
        pushHistory('아바타 말할 때 사진 업로드');
        state.avatarPip.enabled = true;
        state.avatarPip.mode = 'talking-avatar';
        state.avatarPip.talkImageDataUrl = dataUrl;
        state.avatarPip._talkImg = img;
        if ($('avatarUploadStatus')) $('avatarUploadStatus').textContent = `PNGTuber 2프레임(평소 + 말할 때: ${file.name}) 완료!`;
        syncAvatarPipUiFromState();
        drawCurrent();
        showToast('PNGTuber 말할 때(입 벌림) 프레임이 연결되었습니다!');
      } finally {
        e.target.value = '';
      }
    });
  }

  if ($('avatarRingStyle')) {
    $('avatarRingStyle').addEventListener('change', (e) => {
      state.avatarPip.ringStyle = e.target.value;
      drawCurrent();
    });
  }
  if ($('avatarNameTag')) {
    $('avatarNameTag').addEventListener('input', (e) => {
      state.avatarPip.nameTag = e.target.value;
      renderSceneTimeline();
      drawCurrent();
    });
  }
  if ($('avatarSensitivity')) {
    $('avatarSensitivity').addEventListener('input', (e) => {
      state.avatarPip.sensitivity = Number(e.target.value) || 1.4;
      if ($('avatarSensitivityVal')) $('avatarSensitivityVal').textContent = `${state.avatarPip.sensitivity.toFixed(1)}x`;
      drawCurrent();
    });
  }
  if ($('avatarBounce')) {
    $('avatarBounce').addEventListener('input', (e) => {
      state.avatarPip.bounce = Number(e.target.value) || 0;
      if ($('avatarBounceVal')) $('avatarBounceVal').textContent = `${Math.round(state.avatarPip.bounce)}%`;
      drawCurrent();
    });
  }
  if ($('chkAvatarTestSpeak')) {
    $('chkAvatarTestSpeak').addEventListener('change', (e) => {
      state.avatarPip.testSpeak = e.target.checked;
      if (e.target.checked) state.avatarPip.enabled = true;
      syncAvatarPipUiFromState();
    });
  }

  // Chroma-Key Media Upload (MP4 / WebM / Image)
  if ($('inputChromaMedia')) {
    $('inputChromaMedia').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const isVid = (file.type || '').startsWith('video/') || /\.(mp4|webm|mov)$/i.test(file.name || '');
        pushHistory('크로마키 미디어 업로드');
        state.avatarPip.enabled = true;
        state.avatarPip.mode = 'chromakey-pip';
        state.avatarPip.chromaMediaName = file.name;
        if (isVid) {
          const objUrl = URL.createObjectURL(file);
          const v = document.createElement('video');
          v.src = objUrl;
          v.loop = true;
          v.muted = true;
          v.playsInline = true;
          v.crossOrigin = 'anonymous';
          await new Promise((resolve) => {
            v.addEventListener('loadeddata', resolve, { once: true });
            v.addEventListener('error', resolve, { once: true });
            setTimeout(resolve, 2500);
          });
          state.avatarPip.chromaMediaType = 'video';
          state.avatarPip.chromaDataUrl = objUrl;
          state.avatarPip._chromaVideoEl = v;
          state.avatarPip._chromaImg = null;
        } else {
          const dataUrl = await fileToDataUrl(file);
          const img = await loadImageFromDataUrl(dataUrl);
          state.avatarPip.chromaMediaType = 'image';
          state.avatarPip.chromaDataUrl = dataUrl;
          state.avatarPip._chromaImg = img;
          state.avatarPip._chromaVideoEl = null;
        }
        if (state.avatarPip.w < 0.28) {
          state.avatarPip.w = 0.34;
          state.avatarPip.x = 0.62;
          state.avatarPip.y = 0.56;
        }
        if ($('chromaMediaStatus')) $('chromaMediaStatus').textContent = `${file.name} · 실시간 크로마키 배경 제거 활성`;
        syncAvatarPipUiFromState();
        renderSceneTimeline();
        drawCurrent();
        showToast(`[${file.name}] 크로마키 배경 제거 PIP가 적용되었습니다!`);
      } finally {
        e.target.value = '';
      }
    });
  }

  if ($('btnLoadChromaDemo')) {
    $('btnLoadChromaDemo').addEventListener('click', async () => {
      const demoUrl = createChromaDemoDataUrl();
      const img = await loadImageFromDataUrl(demoUrl);
      pushHistory('크로마키 데모 테스트');
      state.avatarPip.enabled = true;
      state.avatarPip.mode = 'chromakey-pip';
      state.avatarPip.chromaMediaType = 'image';
      state.avatarPip.chromaDataUrl = demoUrl;
      state.avatarPip.chromaMediaName = '그린스크린 데모 호스트';
      state.avatarPip._chromaImg = img;
      state.avatarPip._chromaVideoEl = null;
      state.avatarPip.chromaKeyPreset = 'green';
      state.avatarPip.w = 0.34;
      state.avatarPip.x = 0.63;
      state.avatarPip.y = 0.55;
      if ($('chromaMediaStatus')) $('chromaMediaStatus').textContent = '그린스크린 데모 호스트 — 초록 배경 실시간 투명 제거 중';
      syncAvatarPipUiFromState();
      renderSceneTimeline();
      drawCurrent();
      showToast('그린스크린 데모 호스트의 초록 배경을 실시간 제거해 배치했습니다!');
    });
  }

  if ($('chromaKeyPreset')) {
    $('chromaKeyPreset').addEventListener('change', (e) => {
      state.avatarPip.chromaKeyPreset = e.target.value;
      renderSceneTimeline();
      drawCurrent();
    });
  }
  if ($('chromaKeyColor')) {
    $('chromaKeyColor').addEventListener('input', (e) => {
      state.avatarPip.chromaKeyColor = e.target.value;
      state.avatarPip.chromaKeyPreset = 'custom';
      if ($('chromaKeyPreset')) $('chromaKeyPreset').value = 'custom';
      drawCurrent();
    });
  }
  if ($('chromaSimilarity')) {
    $('chromaSimilarity').addEventListener('input', (e) => {
      state.avatarPip.chromaSimilarity = Number(e.target.value);
      if ($('chromaSimilarityVal')) $('chromaSimilarityVal').textContent = `${e.target.value}%`;
      drawCurrent();
    });
  }
  if ($('chromaSmoothness')) {
    $('chromaSmoothness').addEventListener('input', (e) => {
      state.avatarPip.chromaSmoothness = Number(e.target.value);
      if ($('chromaSmoothnessVal')) $('chromaSmoothnessVal').textContent = `${e.target.value}%`;
      drawCurrent();
    });
  }
  if ($('chromaSpill')) {
    $('chromaSpill').addEventListener('input', (e) => {
      state.avatarPip.chromaSpill = Number(e.target.value);
      if ($('chromaSpillVal')) $('chromaSpillVal').textContent = `${e.target.value}%`;
      drawCurrent();
    });
  }
  if ($('chkChromaMuteVideo')) {
    $('chkChromaMuteVideo').addEventListener('change', (e) => {
      state.avatarPip.chromaMuted = e.target.checked;
      if (state.avatarPip._chromaVideoEl) state.avatarPip._chromaVideoEl.muted = e.target.checked;
    });
  }

  // Corner Quick Position Presets & Size & Scope
  document.querySelectorAll('.avatar-pos-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      pushHistory('아바타 위치 변경');
      const w = Number(state.avatarPip.w) || 0.22;
      const pos = btn.dataset.pos;
      if (pos === 'br') { state.avatarPip.x = Math.max(0.04, 0.94 - w); state.avatarPip.y = 0.62; }
      else if (pos === 'bl') { state.avatarPip.x = 0.06; state.avatarPip.y = 0.62; }
      else if (pos === 'tr') { state.avatarPip.x = Math.max(0.04, 0.94 - w); state.avatarPip.y = 0.08; }
      else if (pos === 'tl') { state.avatarPip.x = 0.06; state.avatarPip.y = 0.08; }
      drawCurrent();
    });
  });

  if ($('avatarSizeSlider')) {
    $('avatarSizeSlider').addEventListener('input', (e) => {
      const pct = Number(e.target.value) || 22;
      state.avatarPip.w = Number((pct / 100).toFixed(4));
      state.avatarPip.h = state.avatarPip.w;
      if ($('avatarSizeVal')) $('avatarSizeVal').textContent = `${pct}%`;
      drawCurrent();
    });
  }

  if ($('chkAvatarAllScenes')) {
    $('chkAvatarAllScenes').addEventListener('change', (e) => {
      state.avatarPip.applyToAllScenes = e.target.checked;
      if (!e.target.checked) state.avatarPip.sceneId = state.selectedSceneId;
      drawCurrent();
    });
  }

  syncAvatarPipUiFromState();
}

// ============================================================================
// UNIVERSAL 8-TOPIC CREATOR ENGINE & CALM WELCOME WIZARD
// ============================================================================
function applyTopicLabelsAndMode(topic) {
  document.body.dataset.topicMode = topic.isCommerce ? 'commerce' : 'personal';
  if ($('currentTopicLabel')) $('currentTopicLabel').textContent = topic.shortName;
  if ($('currentTopicDot')) $('currentTopicDot').style.background = topic.accentSwatch;
  if ($('step2CardTitle')) {
    const rawStep2 = String(topic.form.sectionTitle || '제목 · 자막 내용').replace(/^2단계\.?\s*/, '');
    $('step2CardTitle').innerHTML = `<span class="step-num-pill">2단계</span> <span class="step-title-text">${rawStep2}</span>`;
  }
  if ($('step2TopicPill')) $('step2TopicPill').textContent = topic.shortName;
  if ($('labelProdName')) $('labelProdName').textContent = topic.form.nameLabel;
  if ($('prodName')) $('prodName').placeholder = topic.form.namePlaceholder;
  if ($('labelProdFeatures')) $('labelProdFeatures').textContent = topic.form.featuresLabel;
  if ($('prodFeatures')) $('prodFeatures').placeholder = topic.form.featuresPlaceholder;
  if ($('labelProdCta')) $('labelProdCta').textContent = topic.form.ctaLabel;

  document.querySelectorAll('.topic-card').forEach((card) => {
    card.classList.toggle('active', card.dataset.topicId === topic.id);
  });
  if ($('captureNoteInput')) {
    $('captureNoteInput').placeholder = `짧은 한 줄 설명 (${getCapturePlaceholderForTopic(topic.id)})`;
  }
  if (typeof initStickerStudio === 'function') initStickerStudio();
  if (captureConceptState.img || ($('captureNoteInput')?.value || '').trim()) {
    refreshCaptureConceptRecommendations({ keepSelection: false });
  }
}

function startBlankProject({ closeWizard = true, announce = true } = {}) {
  stopPlayback();
  stopBgmPreview();
  resetTransitionCache();
  state.isDemoMode = false;
  state._hasUserEdits = false;
  state.assets = [];
  state.detailAssets = [];
  state.scenes = [];
  state.beatMarkers = [];
  state.selectedSceneId = null;
  selectedOverlayId = null;
  state.product = {
    name: '',
    category: 'general',
    tone: 'neutral',
    originalPrice: '',
    salePrice: '',
    features: '',
    cta: '',
  };
  state.design = {
    ...state.design,
    template: 'none',
    showTemplateBadge: false,
    templateBadgeText: '',
    templateBadgeOffsetX: 0,
    templateBadgeOffsetY: 0,
    templateBadgeScale: 1.0,
    showWatermark: false,
    showProgress: false,
    colorGrade: 'original',
    colorGradeStrength: 0,
    subtitleBoxEnabled: false,
  };
  state.audio = {
    ...state.audio,
    bgmPreset: 'none',
  };
  state.caption = '';
  state.hashtags = '';
  state.playback.currentTime = 0;
  audioEngine.clearVoice();
  if ($('currentTopicLabel')) $('currentTopicLabel').textContent = '자유 제작';
  if ($('currentTopicDot')) $('currentTopicDot').style.background = '#94a3b8';
  syncAllControlsFromState();
  syncProductInputsFromState();
  if ($('igCaption')) $('igCaption').value = '';
  if ($('igHashtags')) $('igHashtags').value = '';
  applyAudioAndFxState();
  renderAngleChecklist();
  renderAssetList();
  renderSceneTimeline();
  renderSceneInspector();
  drawCurrent();
  if (closeWizard && $('topicWizardModal')) {
    $('topicWizardModal').classList.add('hidden');
  }
  if (announce) {
    showToast('⬜ 템플릿 없는 빈 작업실이 열렸습니다! 사진이나 영상을 올려 자유롭게 시작하세요.', 4000);
  }
}

async function selectCreatorTopic(topicId, { loadSample = false, closeWizard = true, announce = true } = {}) {
  const topic = getTopicById(topicId);
  stopPlayback();
  resetTransitionCache();
  state.topicId = topic.id;
  try {
    localStorage.setItem(LAST_TOPIC_STORAGE_KEY, topic.id);
  } catch {}

  // Apply genre-matched design & audio presets (zero logos / zero luxury CF BGM on personal vlogs!)
  const p = topic.preset;
  if (p.aspectRatio) {
    applyAspectRatio(p.aspectRatio, false);
  } else {
    applyAspectRatio('9:16', false);
  }
  state.design = {
    ...state.design,
    template: p.template,
    colorGrade: p.colorGrade,
    colorGradeStrength: p.colorGradeStrength ?? 100,
    fontPreset: p.fontPreset,
    subtitleStyle: p.subtitleStyle,
    subtitleAnim: p.subtitleAnim,
    subtitlePos: p.subtitlePos,
    transitionStyle: p.transitionStyle,
    accentColor: p.accentColor,
    cornerCoverMode: p.cornerCoverMode,
    endBrandOnly: Boolean(p.endBrandOnly),
    showWatermark: Boolean(p.showWatermark),
    showProgress: Boolean(p.showProgress),
    multiAnglePace: p.multiAnglePace || '2.5',
    cropWatermark: Boolean(p.cropWatermark),
  };
  state.audio = {
    ...state.audio,
    bgmPreset: p.bgmPreset,
    bgmVolume: p.bgmVolume ?? 34,
    keepClipAudio: p.keepClipAudio !== false,
  };

  applyTopicLabelsAndMode(topic);
  filterTemplatesByCategory(TOPIC_TO_TPL_CAT[topic.id] || 'all');

  const shouldLoadSampleAssets = loadSample || state.isDemoMode || !state.assets.length;
  if (shouldLoadSampleAssets) {
    const demoAssets = await createTopicDemoAssets(topic.id);
    state.isDemoMode = true;
    state._hasUserEdits = false;
    state.assets = demoAssets;
    state.product = {
      ...state.product,
      name: topic.form.defaultTitle,
      category: topic.isCommerce ? (state.product.category === 'running' ? 'general' : state.product.category) : 'general',
      originalPrice: topic.isCommerce ? '49,000' : '',
      salePrice: topic.isCommerce ? '29,000' : '',
      features: topic.form.defaultFeatures,
      cta: topic.form.ctaDefault,
    };
    const feats = splitFeatures(topic.form.defaultFeatures);
    const plan = topic.buildStoryboard(topic.form.defaultTitle, feats, topic.form.ctaDefault);
    state.scenes = plan.scenes.map((sc, i) => ({
      ...sc,
      id: `sc_${topic.id}_${Date.now()}_${i}`,
      assetId: demoAssets[i % demoAssets.length]?.id || '',
      transition: 'inherit',
      impactEffect: 'none',
      speedMode: 'normal',
      clipVolume: 100,
    }));
    state.caption = plan.caption;
    state.hashtags = plan.hashtags;
    state.selectedSceneId = state.scenes[0]?.id || null;
    state.playback.currentTime = 0.45;
  }

  syncAllControlsFromState();
  syncProductInputsFromState();
  if ($('igCaption')) $('igCaption').value = state.caption || '';
  if ($('igHashtags')) $('igHashtags').value = state.hashtags || '';
  applyAudioAndFxState();
  if (typeof renderCategoryBrandPresets === 'function') renderCategoryBrandPresets();
  if (typeof flowDirectorState !== 'undefined') {
    flowDirectorState.selectedRecIdx = 0;
    flowDirectorState.userEditedPrompt = false;
  }
  renderAssetList();
  renderSceneTimeline();
  renderSceneInspector();
  drawCurrent();
  scheduleFontLoadAndRedraw(true);

  if (closeWizard && $('topicWizardModal')) {
    $('topicWizardModal').classList.add('hidden');
  }
  if (announce) {
    showToast(`[${topic.name}] 맞춤 세팅 완료! 내 사진·영상을 올리면 바로 적용됩니다.`, 3800);
  }
}

function openTopicWizard() {
  const modal = $('topicWizardModal');
  if (!modal) return;
  try {
    const hasAutoSave = Boolean(localStorage.getItem(AUTOSAVE_STORAGE_KEY));
    if ($('btnWizardResumeAutoSave')) $('btnWizardResumeAutoSave').classList.toggle('hidden', !hasAutoSave);
  } catch {}
  applyTopicLabelsAndMode(getTopicById(state.topicId));
  modal.classList.remove('hidden');
}

function initTopicWizard() {
  const grid = $('topicWizardGrid');
  if (grid) {
    grid.innerHTML = '';
    CREATOR_TOPICS.forEach((topic) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `topic-card${topic.id === state.topicId ? ' active' : ''}`;
      card.dataset.topicId = topic.id;
      card.innerHTML = `
        <div class="topic-card-icon" style="background:${topic.accentSwatch};">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${topic.svgIcon}</svg>
        </div>
        <strong>${topic.name}</strong>
        <span>${topic.tagline}</span>
      `;
      card.addEventListener('click', () => {
        selectCreatorTopic(topic.id, { loadSample: state.isDemoMode || !state.assets.length, closeWizard: true, announce: true });
      });
      grid.appendChild(card);
    });
  }

  [$('btnOpenTopicWizard'), $('btnOpenTopicWizardMenu'), $('btnChangeTopicBanner')].forEach((btn) => {
    if (btn) btn.addEventListener('click', openTopicWizard);
  });
  [$('btnCloseTopicWizard'), $('btnWizardSkip')].forEach((btn) => {
    if (btn) btn.addEventListener('click', () => $('topicWizardModal')?.classList.add('hidden'));
  });
  const BLANK_DEFAULT_KEY = 'chalkip_start_blank_default_v1';
  if ($('chkStartBlankDefault')) {
    try {
      $('chkStartBlankDefault').checked = localStorage.getItem(BLANK_DEFAULT_KEY) === '1';
    } catch {}
    $('chkStartBlankDefault').addEventListener('change', (e) => {
      try {
        localStorage.setItem(BLANK_DEFAULT_KEY, e.target.checked ? '1' : '0');
      } catch {}
    });
  }
  if ($('btnWizardStartBlank')) {
    $('btnWizardStartBlank').addEventListener('click', () => {
      startBlankProject({ closeWizard: true, announce: true });
    });
  }
  if ($('btnWizardResumeAutoSave')) {
    $('btnWizardResumeAutoSave').addEventListener('click', () => {
      $('topicWizardModal')?.classList.add('hidden');
      $('btnRestoreAutoSave')?.click();
    });
  }
  const launchWizardAiMode = (mode) => {
    $('topicWizardModal')?.classList.add('hidden');
    document.querySelector('.tab[data-tab="product"]')?.click();
    setStep1SourceMode(mode);
    const leftPanel = document.querySelector('.panel-left');
    if (leftPanel) leftPanel.scrollTop = 0;
    const focusEl = mode === 'flow' ? $('flowCustomWishInput') : $('aiImageConceptInput');
    setTimeout(() => focusEl?.focus(), 60);
    showToast(
      mode === 'flow'
        ? '🎬 사진·카테고리 맞춤 Flow 영상 디렉터 준비 완료! 추천을 고르거나 원하는 움직임을 적어보세요.'
        : '🎨 Gemini AI 이미지 만들기 준비 완료! 원하는 그림을 적거나 예시를 누른 뒤 버튼을 클릭하세요.',
      4500
    );
  };
  $('btnWizardStartAiImage')?.addEventListener('click', () => launchWizardAiMode('ai'));
  $('btnWizardStartAiVideo')?.addEventListener('click', () => launchWizardAiMode('flow'));

  // Easy Mode Step-3 Quick Next-Step Tab Jumps
  document.querySelectorAll('[data-quick-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetTab = btn.dataset.quickTab;
      if (targetTab) document.querySelector(`.tab[data-tab="${targetTab}"]`)?.click();
    });
  });
}

// ============================================================================
// STUDIO ERGONOMICS: 20-FONT SYNC, GRID GUIDES, RESIZABLE SPLITTERS,
// DYNAMIC STAGE EXPANSION, VIDEO VOLUME, BOTTOM SPLIT & SHORTCUTS MODAL
// ============================================================================
let fontLoadDebounceTimer = null;

function collectSubtitleFontText(extraText = '') {
  const parts = [
    state.product?.name || '',
    state.product?.cta || '',
    state.design?.endingCtaText || '',
    state.design?.templateBadgeText || '',
    extraText || '',
  ];
  for (const sc of state.scenes || []) {
    if (sc.headline) parts.push(sc.headline);
    if (sc.subtext) parts.push(sc.subtext);
    if (sc.badge) parts.push(sc.badge);
    if (Array.isArray(sc.subCues)) {
      for (const cue of sc.subCues) {
        if (cue.text) parts.push(cue.text);
        if (cue.subtext) parts.push(cue.subtext);
      }
    }
  }
  const unique = Array.from(new Set(parts.join(''))).join('');
  return unique || '가나다ABC123';
}

async function ensureFontsLoaded(extraText = '', timeoutMs = 5000) {
  if (typeof document === 'undefined' || !document.fonts || typeof document.fonts.load !== 'function') return;
  const preset = FONT_PRESETS[state.design.fontPreset] || FONT_PRESETS['modern-trend'];
  const text = collectSubtitleFontText(extraText);
  const specs = Array.from(new Set([
    `${preset.headWeight || '400'} 64px ${preset.head}`,
    `400 64px ${preset.sub}`,
    `700 64px ${preset.sub}`,
    `700 64px ${preset.badge}`,
    `800 64px ${preset.badge}`,
  ]));
  const loadAll = Promise.allSettled(specs.map((spec) => document.fonts.load(spec, text)));
  await Promise.race([loadAll, new Promise((resolve) => setTimeout(resolve, timeoutMs))]);
}

function scheduleFontLoadAndRedraw(immediate = false) {
  if (fontLoadDebounceTimer) {
    clearTimeout(fontLoadDebounceTimer);
    fontLoadDebounceTimer = null;
  }
  const run = () => {
    ensureFontsLoaded().then(() => drawCurrent()).catch(() => {});
  };
  if (immediate) {
    run();
  } else {
    fontLoadDebounceTimer = setTimeout(run, 220);
  }
}

function syncFontSelection(fontKey) {
  state.design.fontPreset = fontKey || 'modern-trend';
  if ($('fontPreset')) $('fontPreset').value = state.design.fontPreset;
  if ($('quickFontPreset')) $('quickFontPreset').value = state.design.fontPreset;
  drawCurrent();
  scheduleFontLoadAndRedraw(true);
  if (typeof scheduleAutoSave === 'function') scheduleAutoSave();
}

if ($('quickFontPreset')) {
  $('quickFontPreset').addEventListener('change', (e) => {
    pushHistory('자막 폰트 변경');
    syncFontSelection(e.target.value);
  });
}
if ($('fontPreset')) {
  $('fontPreset').addEventListener('change', (e) => {
    syncFontSelection(e.target.value);
  });
}

// Grid / Center Crosshair Alignment Guide Toggle
if ($('gridGuideMode')) {
  $('gridGuideMode').addEventListener('change', (e) => {
    const mode = e.target.value;
    const ov = $('gridGuideOverlay');
    if (!ov) return;
    ov.classList.remove('hidden', 'mode-center', 'mode-thirds', 'mode-both');
    if (mode === 'off') {
      ov.classList.add('hidden');
    } else {
      ov.classList.add(`mode-${mode}`);
    }
  });
}

// Dynamic Stage Fit & Zoom (Expanding side panels / hiding drawers immediately enlarges preview canvas!)
function resizeStageFrame() {
  const stage = $('phoneStage');
  const frame = $('phoneFrame') || document.querySelector('.phone-frame');
  if (!stage || !frame) return;
  const preset = ASPECT_PRESETS[state.design.aspectRatio] || ASPECT_PRESETS['9:16'];
  const ratio = preset.width / preset.height;
  const padX = 28;
  const padY = 24;
  const availW = Math.max(160, stage.clientWidth - padX);
  const availH = Math.max(160, stage.clientHeight - padY);

  let fitW = availW;
  let fitH = fitW / ratio;
  if (fitH > availH) {
    fitH = availH;
    fitW = fitH * ratio;
  }

  const zoomVal = $('stageZoomSelect')?.value || 'fit';
  const zoomMult = zoomVal === 'fit' ? 1 : Number(zoomVal) || 1;
  const finalW = Math.max(140, Math.round(fitW * zoomMult));
  const finalH = Math.max(140, Math.round(fitH * zoomMult));

  frame.style.width = `${finalW}px`;
  frame.style.height = `${finalH}px`;
  stage.style.alignItems = finalH > availH ? 'flex-start' : 'center';
  stage.style.justifyContent = finalW > availW ? 'flex-start' : 'center';
}

if ($('stageZoomSelect')) {
  $('stageZoomSelect').addEventListener('change', () => resizeStageFrame());
}
if ($('phoneStage') && typeof ResizeObserver !== 'undefined') {
  const stageRo = new ResizeObserver(() => resizeStageFrame());
  stageRo.observe($('phoneStage'));
}
window.addEventListener('resize', () => resizeStageFrame());

// Resizable Side Panels & Timeline Splitters
function setupWorkspaceSplitters() {
  const root = document.documentElement;
  const ws = document.querySelector('.workspace');
  const splitL = $('splitterLeft');
  const splitR = $('splitterRight');
  const splitT = $('splitterTimeline');
  const tlViewport = $('timelineViewport');

  const clampPx = (v, min, max) => Math.max(min, Math.min(max, Math.round(v)));

  if (splitL && ws) {
    splitL.addEventListener('pointerdown', (e) => {
      if (ws.classList.contains('hide-left')) return;
      e.preventDefault();
      splitL.setPointerCapture(e.pointerId);
      splitL.classList.add('dragging');
      const startX = e.clientX;
      const startW = parseFloat(getComputedStyle(root).getPropertyValue('--left-drawer-w')) || 304;
      const onMove = (ev) => {
        const nextW = clampPx(startW + (ev.clientX - startX), 190, 520);
        root.style.setProperty('--left-drawer-w', `${nextW}px`);
        resizeStageFrame();
      };
      const onUp = (ev) => {
        splitL.classList.remove('dragging');
        try { splitL.releasePointerCapture(ev.pointerId); } catch {}
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        resizeStageFrame();
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
    splitL.addEventListener('dblclick', () => {
      root.style.setProperty('--left-drawer-w', '304px');
      resizeStageFrame();
    });
  }

  if (splitR && ws) {
    splitR.addEventListener('pointerdown', (e) => {
      if (ws.classList.contains('hide-right')) return;
      e.preventDefault();
      splitR.setPointerCapture(e.pointerId);
      splitR.classList.add('dragging');
      const startX = e.clientX;
      const startW = parseFloat(getComputedStyle(root).getPropertyValue('--right-insp-w')) || 316;
      const onMove = (ev) => {
        const nextW = clampPx(startW - (ev.clientX - startX), 210, 520);
        root.style.setProperty('--right-insp-w', `${nextW}px`);
        resizeStageFrame();
      };
      const onUp = (ev) => {
        splitR.classList.remove('dragging');
        try { splitR.releasePointerCapture(ev.pointerId); } catch {}
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        resizeStageFrame();
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
    splitR.addEventListener('dblclick', () => {
      root.style.setProperty('--right-insp-w', '316px');
      resizeStageFrame();
    });
  }

  if (splitT && tlViewport) {
    splitT.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      splitT.setPointerCapture(e.pointerId);
      splitT.classList.add('dragging');
      const startY = e.clientY;
      const startH = tlViewport.getBoundingClientRect().height || 126;
      const onMove = (ev) => {
        const nextH = clampPx(startH - (ev.clientY - startY), 84, 340);
        tlViewport.style.height = `${nextH}px`;
        resizeStageFrame();
      };
      const onUp = (ev) => {
        splitT.classList.remove('dragging');
        try { splitT.releasePointerCapture(ev.pointerId); } catch {}
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        resizeStageFrame();
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
    splitT.addEventListener('dblclick', () => {
      tlViewport.style.height = '';
      resizeStageFrame();
    });
  }
}

// Global Video Original Volume + Easy-Mode Per-Clip Volume
if ($('globalClipVolume')) {
  $('globalClipVolume').addEventListener('input', (e) => {
    const val = Number(e.target.value);
    state.audio.globalClipVolume = val;
    if ($('globalClipVolumeVal')) $('globalClipVolumeVal').textContent = `${val}%`;
    renderMultiTrackLanes();
  });
}

if ($('easySceneClipVolume')) {
  $('easySceneClipVolume').addEventListener('input', (e) => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene) return;
    const val = Number(e.target.value);
    scene.clipVolume = val;
    if ($('easySceneClipVolumeVal')) $('easySceneClipVolumeVal').textContent = `${val}%`;
    if ($('sceneClipVolume')) $('sceneClipVolume').value = Math.min(100, val);
    if ($('sceneClipVolumeVal')) $('sceneClipVolumeVal').textContent = `${val}%`;
    if ($('btnEasyMuteScene')) {
      $('btnEasyMuteScene').textContent = val === 0 ? '소리 켜기' : '음소거';
      $('btnEasyMuteScene').classList.toggle('open', val === 0);
    }
    renderSceneTimeline();
  });
}

if ($('btnEasyMuteScene')) {
  $('btnEasyMuteScene').addEventListener('click', () => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene) return;
    pushHistory('이 영상 음소거 토글');
    scene.clipVolume = Number(scene.clipVolume ?? 100) === 0 ? 100 : 0;
    renderSceneInspector();
    renderSceneTimeline();
    showToast(scene.clipVolume === 0 ? '이 영상 클립 소리를 껐습니다 (0%)' : '이 영상 클립 소리를 켰습니다 (100%)');
  });
}

// Bottom Timeline Prominent Cut Split Button
if ($('btnSplitSceneBottom')) {
  $('btnSplitSceneBottom').addEventListener('click', () => {
    if ($('btnSplitScene')) $('btnSplitScene').click();
  });
}

// Bottom Timeline Cut Merge / Subtitle Link Button (Req 2)
if ($('btnMergeSceneBottom')) {
  $('btnMergeSceneBottom').addEventListener('click', () => {
    const idx = state.scenes.findIndex((s) => s.id === state.selectedSceneId);
    if (idx < 0) {
      showToast('합치거나 연결할 컷을 먼저 선택해 주세요.');
      return;
    }
    if (idx >= state.scenes.length - 1) {
      showToast('다음 컷이 없습니다. 앞 컷을 선택한 뒤 누르면 다음 컷과 합치거나 자막을 연결합니다.');
      return;
    }
    const cur = state.scenes[idx];
    const next = state.scenes[idx + 1];
    if (cur.assetId && cur.assetId === next.assetId) {
      pushHistory('같은 소재 컷 합치기');
      const curDur = Math.max(0.2, Number(cur.duration) || 2.5);
      const nextDur = Math.max(0.2, Number(next.duration) || 2.5);
      const mergedDur = Number((curDur + nextDur).toFixed(2));
      const nextText = (next.headline || '').trim();
      const curText = (cur.headline || '').trim();
      if (nextText && nextText !== curText) {
        const existingCues = Array.isArray(cur.subCues) && cur.subCues.length
          ? cur.subCues.map((c) => ({ ...c }))
          : curText
          ? [{ start: 0, end: curDur, text: curText, subtext: cur.subtext || '' }]
          : [];
        const nextCues = Array.isArray(next.subCues) && next.subCues.length
          ? next.subCues.map((c) => ({
              ...c,
              start: Number((curDur + (Number(c.start) || 0)).toFixed(2)),
              end: Number((curDur + (Number(c.end) || nextDur)).toFixed(2)),
            }))
          : [{ start: curDur, end: mergedDur, text: nextText, subtext: next.subtext || '' }];
        cur.subCues = [...existingCues, ...nextCues];
      }
      cur.duration = mergedDur;
      if (next.clipEnd != null) {
        cur.clipEnd = Number(next.clipEnd);
      } else if (cur.clipEnd != null) {
        cur.clipEnd = Number((Number(cur.clipEnd) + nextDur).toFixed(2));
      }
      if (next.audioMuteEnd != null) {
        cur.audioMuteStart = cur.audioMuteStart ?? next.audioMuteStart;
        cur.audioMuteEnd = next.audioMuteEnd;
      }
      state.scenes.splice(idx + 1, 1);
      resetTransitionCache();
      if (state.scenes.some((s) => s._voiceClip)) {
        audioEngine.rebuildSyncedVoiceTrack(state.scenes, state.audio.ttsSyncMode || 'fit-speed');
      }
      renderSceneTimeline();
      renderSceneInspector();
      drawCurrent();
      scheduleAutoSave();
      showToast(`🔗 ${idx + 1}번·${idx + 2}번 컷을 하나로 합쳤습니다 (${mergedDur.toFixed(1)}s).`);
    } else {
      pushHistory('컷 자막 연결 토글');
      next.linkSubtitlePrev = !next.linkSubtitlePrev;
      renderSceneTimeline();
      renderSceneInspector();
      drawCurrent();
      scheduleAutoSave();
      showToast(
        next.linkSubtitlePrev
          ? `🔗 서로 다른 소재라 ${idx + 2}번 컷에 [자막 연결]을 켰습니다. 화면이 바뀌어도 ${idx + 1}번 컷 자막이 끊김 없이 유지됩니다.`
          : `${idx + 2}번 컷의 자막 연결을 해제했습니다.`
      );
    }
  });
}

// Bottom-Left Icon Rail Shortcuts Guide Modal
if ($('btnOpenShortcutsModal')) {
  $('btnOpenShortcutsModal').addEventListener('click', () => {
    $('shortcutsModal')?.classList.remove('hidden');
  });
}
[$('btnCloseShortcutsModal'), $('btnCloseShortcutsFooter')].forEach((btn) => {
  if (btn) btn.addEventListener('click', () => $('shortcutsModal')?.classList.add('hidden'));
});
document.addEventListener('keydown', (e) => {
  if (e.key === '?' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName || '')) {
    e.preventDefault();
    $('shortcutsModal')?.classList.toggle('hidden');
  }
});

// Settings Modal
function openSettingsModal(aiKeyOnlyMode = false) {
  if ($('setStudioTheme')) $('setStudioTheme').value = state.settings.studioTheme || 'atelier-daylight';
  $('setBrandName').value = state.settings.brandName || '';
  $('setIgHandle').value = state.settings.igHandle || '@my_channel';
  $('setDefaultCta').value = state.settings.defaultCta;
  $('setGeminiKey').value = state.settings.geminiKey;
  $('setGeminiModel').value = state.settings.geminiModel;
  if ($('settingsGeneralFields')) $('settingsGeneralFields').classList.toggle('hidden', aiKeyOnlyMode);
  if ($('settingsAiKeyBanner')) $('settingsAiKeyBanner').classList.toggle('hidden', !aiKeyOnlyMode);
  if ($('settingsModalTitle')) {
    $('settingsModalTitle').textContent = aiKeyOnlyMode
      ? '🔑 나노바나나 AI 키 연결 (1회만 입력)'
      : '⚙️ 브랜드 · 스튜디오 테마 & AI 설정';
  }
  $('settingsModal').classList.remove('hidden');
  if (aiKeyOnlyMode) {
    setTimeout(() => $('setGeminiKey')?.focus(), 80);
  }
}

$('btnSettings').addEventListener('click', () => openSettingsModal(false));

if ($('btnUseFreeTopicBgInstead')) {
  $('btnUseFreeTopicBgInstead').addEventListener('click', async () => {
    $('settingsModal')?.classList.add('hidden');
    await selectCreatorTopic(state.topicId || 'travel-vlog', { loadSample: true, closeWizard: true, announce: false });
    showToast('✨ API 키 없이 무료 감성 배경 4장이 바로 적용되었습니다! 자막만 수정해 보세요.');
  });
}

if ($('setStudioTheme')) {
  $('setStudioTheme').addEventListener('change', (e) => {
    state.settings.studioTheme = e.target.value;
    applyStudioThemeAndBrand();
  });
}

$('btnCloseSettings').addEventListener('click', () => $('settingsModal').classList.add('hidden'));
if ($('btnClearGeminiKey')) {
  $('btnClearGeminiKey').addEventListener('click', () => {
    if ($('setGeminiKey')) $('setGeminiKey').value = '';
    state.settings.geminiKey = '';
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(state.settings));
    } catch {}
    updateAiHint();
    showToast('🗑️ 저장된 Gemini API 키를 이 브라우저에서 삭제했습니다.');
  });
}
$('btnSaveSettings').addEventListener('click', () => {
  state.settings = {
    studioTheme: $('setStudioTheme')?.value || 'atelier-daylight',
    brandName: $('setBrandName').value.trim(),
    igHandle: $('setIgHandle').value.trim() || '@my_channel',
    defaultCta: $('setDefaultCta').value.trim() || '평생 간직할 우리의 기록 ✨',
    geminiKey: $('setGeminiKey').value.trim(),
    geminiModel: $('setGeminiModel').value,
  };
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(state.settings));
  localStorage.setItem(THEME_V2_DEFAULT_KEY, '1');
  localStorage.setItem(BRAND_CLEAN_V2_KEY, '1');
  $('settingsModal').classList.add('hidden');
  applyStudioThemeAndBrand();
  updateAiHint();
  drawCurrent();
  showToast('채널 · 테마 & AI 설정이 저장되었습니다.');
});

// --- Step 1 3-Way Source Switcher (My Files Upload | Gemini AI Image | Google Flow AI Video) ---
function setStep1SourceMode(mode) {
  const safeMode = mode === 'ai' || mode === 'flow' ? mode : 'upload';
  const tabs = [
    ['upload', 'btnSourceTabUpload', 'sourcePaneUpload'],
    ['ai', 'btnSourceTabAi', 'sourcePaneAi'],
    ['flow', 'btnSourceTabFlow', 'sourcePaneFlow'],
  ];
  tabs.forEach(([key, btnId, paneId]) => {
    const active = safeMode === key;
    $(btnId)?.classList.toggle('active', active);
    $(btnId)?.setAttribute('aria-selected', active ? 'true' : 'false');
    $(paneId)?.classList.toggle('hidden', !active);
  });
  if (safeMode === 'flow') {
    renderFlowDirector();
  }
}

$('btnSourceTabUpload')?.addEventListener('click', () => setStep1SourceMode('upload'));
$('btnSourceTabAi')?.addEventListener('click', () => setStep1SourceMode('ai'));
$('btnSourceTabFlow')?.addEventListener('click', () => setStep1SourceMode('flow'));

function setAiFlowStatus(kind, html) {
  const box = $('aiFlowStatusBox');
  if (!box) return;
  if (!kind) {
    box.className = 'ai-gen-status-box hidden';
    box.innerHTML = '';
    return;
  }
  box.className = `ai-gen-status-box is-${kind}`;
  box.innerHTML = html;
}

// ============================================================================
// PHOTO + CATEGORY MATCHED GOOGLE FLOW AI VIDEO DIRECTOR (I2V & T2V)
// ============================================================================
const FLOW_CATEGORY_RECS = {
  'travel-vlog': [
    {
      title: '🌅 바람·햇살 감성 슬로우 줌인',
      desc: '풍경과 인물에 잔잔한 바람·햇살이 흐르며 부드럽게 다가가는 브이로그 무드',
      motionEn: 'gentle natural breeze swaying surroundings, soft warm sunlight shimmering subtly across the scenery, lifelike atmospheric depth',
      cameraEn: 'slow cinematic dolly-in camera movement keeping the main subject perfectly stable',
    },
    {
      title: '🌊 하늘·물결·배경 살아있는 패닝',
      desc: '구름·물결·나뭇잎이 자연스럽게 움직이며 옆으로 넓게 펼쳐지는 여행 컷',
      motionEn: 'drifting soft clouds, rippling water reflections and subtle organic background motion while preserving the exact composition',
      cameraEn: 'silky smooth slow horizontal panning shot across the scenic frame',
    },
    {
      title: '🎞️ 필름 감성 시네마틱 스틸 무드',
      desc: '카메라는 차분히 고정하고 사진 속 공기감·빛결만 살아 움직이는 감성 컷',
      motionEn: 'calm lifelike breathing motion, subtle floating sunlit dust motes and gentle swaying foliage, aesthetic 35mm film mood',
      cameraEn: 'ultra-steady subtle handheld cinema drift with natural lens bokeh',
    },
  ],
  'food-cafe': [
    {
      title: '☕ 모락모락 김 · 윤기 클로즈업',
      desc: '음식·커피 위로 따뜻한 김이 피어오르고 윤기가 반짝이는 먹음직스러운 컷',
      motionEn: 'delicate wisps of warm steam rising gently from the dish/drink, appetizing glossy highlights glistening subtly under café light',
      cameraEn: 'slow appetizing macro push-in toward the delicious centerpiece',
    },
    {
      title: '✨ 카페 테이블 부드러운 궤도 무빙',
      desc: '유리잔과 디저트 주변을 고급스럽게 훑고 지나가는 감성 카페 릴스 컷',
      motionEn: 'soft dappled window sunlight shifting delicately across the table and glassware, cozy artisan café atmosphere',
      cameraEn: 'smooth gentle orbital camera glide around the food and coffee cup',
    },
    {
      title: '🍯 한 입 직전 생동감 줌인',
      desc: '질감과 소스·크림 디테일이 생생하게 돋보이는 시선 고정 클로즈업',
      motionEn: 'vivid tactile food textures, subtle micro-shimmer on sauces and toppings, rich warm culinary lighting',
      cameraEn: 'gradual silky zoom-in with shallow cinematic depth of field',
    },
  ],
  'baby-family': [
    {
      title: '🧸 따뜻한 눈 깜빡 · 포근한 미소',
      desc: '원본 얼굴을 100% 유지하며 눈 깜빡임과 포근한 숨결·미소가 살아나는 컷',
      motionEn: 'gentle natural eye blinking, soft heartwarming smile and subtle breathing movement while preserving facial identity 100%',
      cameraEn: 'very slow tender dolly-in camera movement with warm soft daylight',
    },
    {
      title: '☀️ 햇살 포근한 동화 같은 순간',
      desc: '창가 햇살과 부드러운 빛방울이 감싸는 따뜻한 가족 성장 기록 무드',
      motionEn: 'warm afternoon sunbeams glowing gently, subtle floating sunlit dust particles and soft cozy natural movement',
      cameraEn: 'calm floating camera drift with creamy shallow depth of field',
    },
    {
      title: '🌸 바람 살랑 · 행복한 야외 산책 톤',
      desc: '머리카락과 옷자락·배경 꽃잎이 부드럽게 흔들리는 자연스러운 야외 컷',
      motionEn: 'light spring breeze softly ruffling hair and background leaves, authentic joyful family moment',
      cameraEn: 'gentle smooth pull-back revealing the warm peaceful surroundings',
    },
  ],
  'pet-animal': [
    {
      title: '🐾 눈 깜빡 · 귀 쫑긋 생동감',
      desc: '반려동물이 자연스럽게 눈을 깜빡이고 귀를 쫑긋거리며 숨 쉬는 사랑스러운 컷',
      motionEn: 'adorable pet blinking softly, gently twitching ears, subtle natural breathing and fur texture detail while keeping the exact pet identity',
      cameraEn: 'slow cozy dolly-in focusing warmly on the pet’s expressive eyes',
    },
    {
      title: '☀️ 햇살 낮잠 · 꼬리 살랑 감성',
      desc: '따뜻한 햇살 아래 평화롭게 숨 쉬고 꼬리나 수염이 살짝 움직이는 힐링 컷',
      motionEn: 'warm sunlight beams across soft fur, subtle gentle whisker and tail movement, peaceful cozy home atmosphere',
      cameraEn: 'steady gentle camera push with dreamy shallow bokeh',
    },
    {
      title: '🌿 호기심 가득 고개 갸웃 무드',
      desc: '주변 소리에 반응하듯 자연스럽게 고개를 살짝 움직이며 시선을 끄는 컷',
      motionEn: 'subtle curious micro head-tilt, expressive eyes sparkling softly, delicate ambient breeze in the background',
      cameraEn: 'smooth slight arc movement around the charming pet portrait',
    },
  ],
  'beauty-ootd': [
    {
      title: '✨ 머리카락 살랑 · 화보 아이컨택',
      desc: '부드러운 바람에 머리카락·옷감이 흐르고 빛이 반짝이는 매거진 화보 무드',
      motionEn: 'soft breeze gently flowing hair and fabric textures, luminous skin glow and subtle eye shimmer preserving exact appearance',
      cameraEn: 'editorial fashion slow dolly-in with sleek magazine lighting',
    },
    {
      title: '💫 글로우 조명 · 럭셔리 스튜디오 컷',
      desc: '은은한 림라이트가 피사체와 액세서리에 반짝이며 스치는 고급 뷰티 컷',
      motionEn: 'delicate studio highlight gliding smoothly across textures, glass-like glossy shimmer, clean editorial aesthetic',
      cameraEn: 'smooth subtle vertical tilt-up / orbital fashion glide',
    },
    {
      title: '🌷 감성 자연광 슬로우 모션',
      desc: '부드러운 햇살 아래 자연스러운 표정과 우아한 움직임이 돋보이는 데일리 룩',
      motionEn: 'dreamy slow-motion natural posture shift, warm golden-hour window light, soft effortless elegance',
      cameraEn: 'silky slow pull-back framing the full outfit cleanly',
    },
  ],
  'info-review': [
    {
      title: '🔍 핵심 포인트 선명한 클로즈업',
      desc: '리뷰 대상의 디테일이 또렷하게 다가오며 신뢰감을 주는 깔끔한 정보 컷',
      motionEn: 'crisp clean surface clarity, subtle natural ambient lighting shift highlighting key details accurately without morphing',
      cameraEn: 'smooth controlled dolly-in centered squarely on the key subject',
    },
    {
      title: '📐 깔끔한 좌우 스캔 · 구성 소개',
      desc: '전체 구성을 차분하고 전문적으로 훑어 보여주는 테크·꿀팁 리뷰 스타일',
      motionEn: 'clean realistic studio ambience, crisp reflections, stable distortion-free object geometry',
      cameraEn: 'steady horizontal slider pan across the subject',
    },
    {
      title: '💡 부드러운 입체감 3D 시차 줌',
      desc: '배경과 피사체 사이 입체감이 살아나는 세련된 미니멀 다큐 무드',
      motionEn: 'subtle natural lighting depth separating foreground subject from softly blurred background',
      cameraEn: 'gentle parallax camera arc with professional documentary polish',
    },
  ],
  'fitness-diet': [
    {
      title: '🔥 에너지 넘치는 다이나믹 줌인',
      desc: '강렬한 대비와 묵직한 긴장감으로 시선을 확 사로잡는 오운완·피트니스 컷',
      motionEn: 'crisp energetic studio lighting, subtle athletic motion intensity, sharp contrast and authentic textures',
      cameraEn: 'confident smooth punch-in camera push toward the main focal point',
    },
    {
      title: '⚡ 스튜디오 림라이트 · 디테일 회전',
      desc: '근육·장비·식단의 선명한 질감을 따라 빛이 흐르는 하이엔드 스포츠 컷',
      motionEn: 'dramatic rim light gliding subtly over metallic/textured surfaces, crisp high-contrast commercial look',
      cameraEn: 'smooth controlled orbital glide around the subject',
    },
    {
      title: '🥗 상쾌한 아침 햇살 · 헬시 무드',
      desc: '신선한 식단과 운동 공간에 상쾌한 아침 빛이 스며드는 깔끔한 루틴 컷',
      motionEn: 'fresh morning sunlight rays illuminating the scene gently, crisp natural vitality and subtle airiness',
      cameraEn: 'steady gentle push-in with clean modern tones',
    },
  ],
  'commerce-ad': [
    {
      title: '💎 프리미엄 360° 스튜디오 조명 스윕',
      desc: '제품 원형을 100% 보존하며 고급스러운 빛이 표면을 따라 반짝이는 광고 컷',
      motionEn: 'luxury commercial lighting sweep gliding smoothly across product surfaces, subtle realistic reflections, strictly preserve exact product shape and details with zero morphing',
      cameraEn: 'silky smooth slow studio dolly-in highlighting craftsmanship',
    },
    {
      title: '🔄 고급 제품 부드러운 궤도 쇼케이스',
      desc: '명품 CF처럼 제품 주변을 우아하게 회전하며 입체감을 강조하는 메인 컷',
      motionEn: 'clean high-end studio atmosphere, crisp edge highlights, 100% faithful product geometry and color',
      cameraEn: 'smooth steady 45-degree orbital camera showcase around the product',
    },
    {
      title: '✨ 라이프스타일 감성 무드 빛결',
      desc: '실제 사용 공간에서 은은한 자연광과 깊이감이 살아나는 구매 전환 컷',
      motionEn: 'warm natural daylight gently shifting across the backdrop while the product stays razor-sharp and faithful',
      cameraEn: 'gentle cinematic push-in with soft foreground/background depth',
    },
  ],
  'longform-youtube': [
    {
      title: '🎬 와이드 시네마틱 16:9 슬로우 패닝',
      desc: '유튜브 다큐·브이로그처럼 넓고 깊이 있게 화면을 훑어주는 영화 같은 컷',
      motionEn: 'rich cinematic atmosphere, subtle organic movement in light, clouds or ambient details, 4K filmic texture',
      cameraEn: 'wide smooth cinema slider pan across the 16:9 frame',
    },
    {
      title: '🎥 몰입감 있는 다큐멘터리 줌인',
      desc: '나레이션에 맞춰 천천히 피사체에 집중시키는 스토리텔링 인트로 컷',
      motionEn: 'authentic lifelike motion, gentle ambient lighting evolution, balanced film color grading',
      cameraEn: 'slow deliberate push-in drawing viewer attention naturally',
    },
    {
      title: '🌄 웅장한 공간감 풀백 리빌',
      desc: '주인공에서 천천히 멀어지며 전체 배경의 스케일을 보여주는 엔딩·전환 컷',
      motionEn: 'natural subtle breeze and ambient light shimmer across the entire wide scene',
      cameraEn: 'smooth graceful crane pull-back revealing the full scene',
    },
  ],
};

const flowDirectorState = {
  selectedAssetId: null,
  isAllPhotos: true,
  isTextOnly: false,
  selectedRecIdx: 0,
  oneTakePackMode: false,
  antiAiRealism: true,
  visionRecsByAsset: new Map(),
  visionSummaryByAsset: new Map(),
  visionHasTextByAsset: new Map(),
  analysisCache: new Map(),
  userEditedPrompt: false,
};

const ONE_TAKE_FLOW_RECS = [
  {
    title: '🔄 1. 어깨·등 가림막 와이프 (컷 아웃)',
    desc: '인물 주변을 부드럽게 돌다가 어두운 어깨/등 뒤로 미끄러져 렌즈를 자연스럽게 가리는 전환 컷',
    motionEn: 'Subjects converse naturally with subtle realistic gestures while camera smoothly orbits clockwise and slides closely behind the dark shoulder/back so an out-of-focus dark silhouette fills the lens frame cleanly at the end as a hidden occlusion wipe',
    cameraEn: 'continuous smooth 35mm cinema Steadicam orbit ending in foreground shoulder occlusion wipe',
  },
  {
    title: '🚪 2. 가림막 뒤 등장 → 전진 푸시인',
    desc: '좌측 어두운 전경 실루엣 뒤에서 미끄러져 나오며 다음 인물에게 다가가는 원테이크 연결 컷',
    motionEn: 'Starting from behind a heavily out-of-focus dark foreground shoulder on the left edge, camera glides smoothly rightward to reveal subjects in natural candid interaction, pushing forward steadily then passing closely over the right shoulder at the end',
    cameraEn: 'seamless Steadicam reveal emerging from left foreground blur into steady forward dolly push-in',
  },
  {
    title: '🫰 3. 정면 응시 → 핑거스냅 반전 컷',
    desc: '카메라를 똑바로 바라보다가 오른손을 들어 딱! 손가락을 튕기는 핵심 매치컷 (소리피크 컷 추천)',
    motionEn: 'Subject holds calm composed eye contact straight down the lens, smoothly raises right hand to shoulder-cheek height, and executes one crisp confident finger snap toward camera with natural 5-finger anatomy and clean crisp finger snap audio only (no spoken dialogue)',
    cameraEn: 'slow strictly symmetrical centered dolly push-in locking on direct eye contact',
  },
  {
    title: '🎬 4. 반전 직후 연속 후진 달리 (풀아웃)',
    desc: '핑거스냅 직후 바뀐 배경에서 손을 자연스럽게 내리며 카메라가 뒤로 쭉 빠지는 2막 오프닝 컷',
    motionEn: 'Starting immediately on raised post-snap hand, subject lowers hand smoothly with a subtle confident micro-smile while maintaining calm eye contact as the camera pulls continuously backward from close-up to full-body wide shot',
    cameraEn: 'continuous fluid backward dolly pull-out revealing the deep seamless studio space',
  },
  {
    title: '✋ 5. 다층 원근 후진 → 손바닥 렌즈 와이프',
    desc: '여러 인물이 깊이감 있게 선 복도를 뒤로 빠지다가 마지막에 손바닥이 렌즈를 덮으며 암전되는 엔딩 컷',
    motionEn: 'Subjects stand poised in layered depth with natural subtle breathing as camera glides smoothly backward; in the final second a real 5-finger human hand reaches up cleanly from bottom-center across the lens filling the frame in warm out-of-focus blur as a natural wipe to black',
    cameraEn: 'steady backward dolly pull-out ending in natural hand-over-lens wipe transition',
  },
];

const ANTI_AI_REALISM_EN = 'Shot on 35mm cinema camera (ARRI Alexa aesthetic, subtle organic film grain, natural unretouched human skin texture with real pores and slight imperfections, realistic fabric creases, authentic diffused lighting). Strictly avoid glossy plastic AI sheen, artificial 8K over-sharpening, or overly airbrushed model faces.';

function analyzePhotoMoodLocal(asset) {
  if (!asset) return null;
  if (flowDirectorState.analysisCache.has(asset.id)) {
    return flowDirectorState.analysisCache.get(asset.id);
  }
  const w = asset.width || asset.img?.naturalWidth || 1080;
  const h = asset.height || asset.img?.naturalHeight || 1920;
  const orientKo = h > w * 1.1 ? '세로 9:16 숏폼 최적' : w > h * 1.1 ? '가로 16:9 와이드' : '정사각 밸런스';
  const ratioEn = h > w * 1.1 ? '9:16 vertical' : w > h * 1.1 ? '16:9 widescreen' : '1:1 square';
  let moodKo = '자연스러운 균형 톤';
  let moodEn = 'natural balanced lighting and authentic colors';

  try {
    if (asset.img && asset.img.complete && asset.img.naturalWidth > 0) {
      const c = document.createElement('canvas');
      c.width = 24;
      c.height = 24;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(asset.img, 0, 0, 24, 24);
      const data = ctx.getImageData(0, 0, 24, 24).data;
      let rSum = 0, gSum = 0, bSum = 0, lumSum = 0, satSum = 0, count = 0;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i + 1], b = data[i + 2];
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        rSum += r; gSum += g; bSum += b;
        lumSum += 0.299 * r + 0.587 * g + 0.114 * b;
        satSum += max === 0 ? 0 : (max - min) / max;
        count++;
      }
      const avgLum = lumSum / Math.max(1, count);
      const avgWarm = (rSum - bSum) / Math.max(1, count);
      const avgSat = satSum / Math.max(1, count);

      if (avgLum > 165) {
        moodKo = avgWarm > 14 ? '화사한 따뜻한 햇살 톤' : '밝고 깨끗한 데이라이트 톤';
        moodEn = avgWarm > 14 ? 'bright warm golden daylight and airy highlights' : 'bright clean natural daylight and crisp soft shadows';
      } else if (avgLum < 85) {
        moodKo = avgWarm > 12 ? '깊고 무드 있는 골든 야경 톤' : '시네마틱 다크 무드 톤';
        moodEn = avgWarm > 12 ? 'moody warm low-key golden lighting with rich contrast' : 'cinematic moody low-key lighting with subtle specular glow';
      } else if (avgWarm > 18) {
        moodKo = '포근한 웜 감성 톤';
        moodEn = 'cozy warm golden-hour atmosphere and gentle soft shadows';
      } else if (avgWarm < -14) {
        moodKo = '청량하고 시원한 쿨 톤';
        moodEn = 'fresh cool-toned natural atmosphere with crisp clarity';
      } else if (avgSat > 0.42) {
        moodKo = '선명하고 생동감 있는 컬러';
        moodEn = 'vibrant lively color palette and crisp rich details';
      }
    }
  } catch {
    // Fallback safely on tainted canvas
  }

  const res = { orientKo, ratioEn, moodKo, moodEn };
  flowDirectorState.analysisCache.set(asset.id, res);
  return res;
}

function translateKoreanWishToFlowEn(wishText) {
  const raw = String(wishText || '').trim();
  if (!raw) return '';
  const dict = [
    [/하품/, 'gently yawning with natural relaxed motion'],
    [/기지개/, 'stretching naturally and comfortably'],
    [/눈\s*깜빡|깜빡/, 'blinking eyes softly and naturally'],
    [/미소|웃/, 'forming a gentle warm natural smile'],
    [/고개|쳐다/, 'slowly turning head naturally toward the camera'],
    [/꼬리/, 'tail swaying or wagging gently'],
    [/귀\s*쫑긋|귀/, 'ears twitching delicately'],
    [/김|연기|모락모락/, 'delicate warm steam rising slowly into the air'],
    [/바람|살랑|머리카락|휘날/, 'gentle breeze softly swaying hair, fabric and surroundings'],
    [/햇살|빛|반짝|윤기/, 'warm sunlight beams glistening and shimmering softly'],
    [/벚꽃|꽃잎/, 'delicate flower petals drifting slowly through the air'],
    [/눈송이|눈\s*내리|함박눈/, 'soft snowflakes drifting down gently'],
    [/비|빗방울/, 'gentle rain droplets shimmering softly'],
    [/파도|물결|바다/, 'calm ocean waves and water surface rippling softly'],
    [/천천히|슬로우|느리게/, 'ultra-smooth dreamy slow-motion pacing'],
    [/빠르게|역동|다이나믹/, 'energetic crisp dynamic motion'],
    [/줌\s*인|가까이/, 'smooth gradual dolly-in zoom toward the focal point'],
    [/줌\s*아웃|멀어/, 'smooth graceful pull-back reveal'],
    [/회전|돌아|360/, 'smooth gentle orbital camera glide around the subject'],
    [/커피|라떼|붓|따르/, 'smooth liquid pouring with rich creamy ripples'],
    [/불빛|네온|보케/, 'soft dreamy bokeh lights twinkling gently in the background'],
    [/춤|흔들/, 'gentle rhythmic lively movement'],
  ];
  const matched = [];
  dict.forEach(([regex, en]) => {
    if (regex.test(raw)) matched.push(en);
  });
  return matched.length ? `${matched.join(', ')} (User direction: ${raw})` : raw;
}

function getFlowImageAssets() {
  return state.assets.filter((a) => a.type !== 'video');
}

function getSelectedFlowAsset() {
  if (flowDirectorState.isTextOnly || flowDirectorState.isAllPhotos) return null;
  const imgs = getFlowImageAssets();
  if (!imgs.length) return null;
  const found = imgs.find((a) => a.id === flowDirectorState.selectedAssetId);
  if (found) return found;
  flowDirectorState.selectedAssetId = imgs[0].id;
  return imgs[0];
}

function getFlowRecsForCurrentContext(asset) {
  if (flowDirectorState.oneTakePackMode) {
    return ONE_TAKE_FLOW_RECS;
  }
  if (asset && flowDirectorState.visionRecsByAsset.has(asset.id)) {
    return flowDirectorState.visionRecsByAsset.get(asset.id);
  }
  const tid = state.topicId || 'travel-vlog';
  const base = FLOW_CATEGORY_RECS[tid] || FLOW_CATEGORY_RECS['travel-vlog'];
  if (!asset) return base;

  // Differentiate recommendations uniquely per photo (cut role + visual brightness/warmth analysis!)
  const imgs = getFlowImageAssets();
  const cutIdx = Math.max(0, imgs.findIndex((a) => a.id === asset.id));
  const mood = analyzePhotoMoodLocal(asset);
  const moodTag = mood?.moodKo || '자연 톤';
  const linkedScene = state.scenes.find((s) => s.assetId === asset.id);
  const cutLabel = (linkedScene?.headline || '').replace(/[\[\]\n]+/g, ' ').trim().slice(0, 14);
  const cutTag = cutLabel ? `· "${cutLabel}"` : '';

  const roleVariants = [
    [
      {
        title: `🎬 [사진 ${cutIdx + 1} 오프닝] 시선강탈 줌인`,
        desc: `${moodTag} 첫인상 컷 ${cutTag} — 0.5초 만에 눈길 끄는 부드러운 전진 무빙`,
        motionEn: `${base[0].motionEn}, engaging opening energy tailored for hook frame #${cutIdx + 1}`,
        cameraEn: 'confident slow cinematic dolly-in drawing immediate viewer focus',
      },
      {
        title: `✨ [사진 ${cutIdx + 1}] ${moodTag} 빛결 리빌`,
        desc: `이 사진의 ${moodTag} 분위기를 극대화하는 감성 조명·공기감 연출`,
        motionEn: `${base[1].motionEn}, highlighting ${mood?.moodEn || 'natural lighting'}`,
        cameraEn: base[1].cameraEn,
      },
      {
        title: `🎥 [사진 ${cutIdx + 1}] 살아있는 스틸 무드`,
        desc: `원본 구도를 100% 지키며 피사체와 배경만 은은히 살아 움직이는 컷`,
        motionEn: base[2].motionEn,
        cameraEn: 'ultra-steady cinema tripod with organic micro-motion',
      },
    ],
    [
      {
        title: `🔥 [사진 ${cutIdx + 1} 핵심] 입체감 부드러운 패닝`,
        desc: `${moodTag} 중간 전개 컷 ${cutTag} — 옆으로 부드럽게 훑으며 공간감 강조`,
        motionEn: `${base[1].motionEn}, dynamic mid-story continuity for shot #${cutIdx + 1}`,
        cameraEn: 'silky smooth horizontal slider pan revealing subject depth',
      },
      {
        title: `💫 [사진 ${cutIdx + 1}] 주인공 중심 궤도 무빙`,
        desc: `피사체 주변을 은은하게 감싸 돌며 고급 영상미를 만드는 추천`,
        motionEn: `${base[0].motionEn}, rich lifelike parallax depth`,
        cameraEn: 'gentle 30-degree orbital camera arc keeping main subject centered',
      },
      {
        title: `☀️ [사진 ${cutIdx + 1}] ${moodTag} 생동감 줌`,
        desc: `자연스러운 숨결·바람·빛 반사가 어우러진 매끄러운 줌인`,
        motionEn: base[2].motionEn,
        cameraEn: 'gradual smooth push-in with creamy shallow depth of field',
      },
    ],
    [
      {
        title: `🔍 [사진 ${cutIdx + 1} 디테일] 질감 클로즈업 줌`,
        desc: `${moodTag} 강조 컷 ${cutTag} — 핵심 질감과 표정이 또렷하게 다가오는 컷`,
        motionEn: `${base[2].motionEn}, crisp macro detail clarity and subtle highlights`,
        cameraEn: 'slow precision macro push-in highlighting fine textures',
      },
      {
        title: `✨ [사진 ${cutIdx + 1}] 반짝임·빛 스윕 연출`,
        desc: `표면과 배경에 고급스러운 빛결이 천천히 스쳐 지나가는 연출`,
        motionEn: `${base[0].motionEn}, delicate specular light sweeping across the subject`,
        cameraEn: 'steady subtle diagonal glide with cinematic bokeh',
      },
      {
        title: `🌿 [사진 ${cutIdx + 1}] 자연 공기감 슬로우모션`,
        desc: `잔잔한 슬로우모션으로 감성 여운을 깊게 만드는 디테일 컷`,
        motionEn: `${base[1].motionEn}, dreamy subtle slow-motion ambience`,
        cameraEn: 'ultra-gentle floating camera drift',
      },
    ],
    [
      {
        title: `🌅 [사진 ${cutIdx + 1} 엔딩] 여운 남는 풀백 마무리`,
        desc: `${moodTag} 마지막 컷 ${cutTag} — 천천히 멀어지며 깔끔하게 여운을 남기는 엔딩`,
        motionEn: `${base[0].motionEn}, warm memorable closing atmosphere for final shot #${cutIdx + 1}`,
        cameraEn: 'graceful slow pull-back reveal finishing with calm balance',
      },
      {
        title: `🎞️ [사진 ${cutIdx + 1}] 영화 같은 엔딩 고정 컷`,
        desc: `구도는 차분히 유지하고 빛·바람·감정만 살아 숨 쉬는 마무리`,
        motionEn: `${base[2].motionEn}, peaceful lingering ambient motion`,
        cameraEn: 'calm locked cinema frame with gentle light glow',
      },
      {
        title: `✨ [사진 ${cutIdx + 1}] 따뜻한 줌인 피날레`,
        desc: `핵심 장면에 한 번 더 집중시키며 끝맺는 임팩트 엔딩`,
        motionEn: base[1].motionEn,
        cameraEn: 'slow emotional dolly-in finale',
      },
    ],
  ];

  return roleVariants[cutIdx % roleVariants.length];
}

const FLOW_TEXT_SIGN_RE = /간판|메뉴|가격|표지판|외관|입구|안내|포스터|전단|배너|현수막|글자|텍스트|sign|menu|price|storefront|exterior|banner|poster|text/i;

function detectFlowTextSignHint(imgAsset, scHint = '') {
  if (!imgAsset) return false;
  if (flowDirectorState.visionHasTextByAsset.get(imgAsset.id) === true) return true;
  const visionSum = String(flowDirectorState.visionSummaryByAsset.get(imgAsset.id) || '');
  const hay = `${imgAsset.name || ''} ${scHint || ''} ${visionSum}`;
  return FLOW_TEXT_SIGN_RE.test(hay);
}

function resolvePerCutFlowMotionAndCamera(imgAsset, idx, topic, scHint, fallbackRec) {
  const visionRecs = imgAsset ? flowDirectorState.visionRecsByAsset.get(imgAsset.id) : null;
  const hasTextSign = detectFlowTextSignHint(imgAsset, scHint);
  if (hasTextSign) {
    const camChoices = [
      'very slow steady forward dolly-in keeping every letter razor sharp',
      'ultra-smooth gentle horizontal glide with zero perspective warping',
      'subtle slow pull-back revealing the storefront and surroundings steadily',
    ];
    return {
      motionEn:
        'Keep all visible signs, menus, and text 100% locked without distortion or morphing; move only the camera slowly (글자는 변형 없이 고정, 카메라만 천천히 이동)',
      cameraEn: (visionRecs?.[0]?.cameraEn) || camChoices[idx % camChoices.length],
      hasTextSign: true,
    };
  }
  if (Array.isArray(visionRecs) && visionRecs.length > 0) {
    const picked = visionRecs[Math.min(flowDirectorState.selectedRecIdx, visionRecs.length - 1)] || visionRecs[0];
    return {
      motionEn: picked.motionEn || fallbackRec.motionEn,
      cameraEn: picked.cameraEn || fallbackRec.cameraEn,
      hasTextSign: false,
    };
  }
  // Local per-cut differentiation so All-Photos mode never repeats identical cafe-steam copy on every cut
  const cueText = `${imgAsset?.name || ''} ${scHint || ''}`;
  if (/국물|찌개|전골|탕|솥밥|조림|구이|한식|밥|라면|면|국수/i.test(cueText)) {
    return {
      motionEn: 'subtle warm natural steam rising gently from the hot dish while ingredients and tableware remain completely solid and authentic',
      cameraEn: idx === 0 ? 'slow steady close-up dolly-in over the hot Korean dish' : 'gentle smooth overhead tilt-pan showcasing the full table spread',
      hasTextSign: false,
    };
  }
  if (/반찬|셀프|테이블|세팅|매장|실내|분위기|인테리어/i.test(cueText)) {
    return {
      motionEn: 'calm authentic restaurant ambiance with soft natural light and zero artificial morphing of dishes or furniture',
      cameraEn: 'smooth steady horizontal tracking pan across the space',
      hasTextSign: false,
    };
  }
  const perCutLocalVariations = [
    {
      motionEn: 'subtle natural ambient light shift with authentic lifelike texture and zero object distortion',
      cameraEn: 'slow inviting dolly-in reveal keeping the main subject centered',
    },
    {
      motionEn: 'gentle realistic depth-of-field parallax highlighting the main subject naturally',
      cameraEn: 'smooth steady medium showcase pan from left to right',
    },
    {
      motionEn: 'crisp tactile surface detail preserved faithfully with delicate natural lighting movement',
      cameraEn: 'gentle macro close-up glide focusing on key texture details',
    },
    {
      motionEn: 'calm cohesive atmospheric finish preserving every detail cleanly without warping',
      cameraEn: 'graceful slow pull-back finish framing the full scene',
    },
  ];
  if (idx === 0 && topic.id !== 'food-cafe') {
    return { motionEn: fallbackRec.motionEn, cameraEn: fallbackRec.cameraEn, hasTextSign: false };
  }
  const v = perCutLocalVariations[idx % perCutLocalVariations.length];
  return { motionEn: v.motionEn, cameraEn: v.cameraEn, hasTextSign: false };
}

function buildSingleCutFlowPromptForAll(imgAsset, idx, opts) {
  const { topic, prodTitle, rec, wishEn, realismLine, cutRoles } = opts;
  const mood = analyzePhotoMoodLocal(imgAsset);
  const role = cutRoles[idx % cutRoles.length];
  const sc = state.scenes.find((s) => s.assetId === imgAsset.id);
  const scHint = (sc?.headline || '').replace(/[\[\]\n]+/g, ' ').trim();
  const visionSummary = flowDirectorState.visionSummaryByAsset.get(imgAsset.id) || '';
  const oneTakeItem = flowDirectorState.oneTakePackMode
    ? ONE_TAKE_FLOW_RECS[(flowDirectorState.selectedRecIdx + idx) % ONE_TAKE_FLOW_RECS.length]
    : null;
  const resolved = resolvePerCutFlowMotionAndCamera(imgAsset, idx, topic, scHint, rec);
  const textRule = resolved.hasTextSign
    ? 'Text Lock Rule: 글자는 변형 없이 고정, 카메라만 천천히 이동. Keep every existing Korean/English character on signs or menus 100% sharp and unchanged.'
    : 'Preserve original subject & colors 100%, smooth natural continuous shot, NO added text/logos/watermarks.';
  const motionText = oneTakeItem ? oneTakeItem.motionEn : resolved.motionEn;
  const cameraText = oneTakeItem ? oneTakeItem.cameraEn : resolved.cameraEn;
  const subjectHint = [visionSummary, scHint].filter(Boolean).join(' · ');
  return [
    `--- [사진 ${idx + 1} · ${oneTakeItem ? oneTakeItem.title : (visionSummary || role.ko)}] (Flow [시작] 칸에 ${idx + 1}번째 사진 첨부) ---`,
    `Start seamlessly from uploaded photo #${idx + 1}${prodTitle ? ` featuring ${prodTitle}` : ''}${subjectHint ? ` (${subjectHint})` : ''}.`,
    `Motion: ${motionText}. Camera: ${cameraText}.`,
    mood ? `Lighting: ${mood.moodEn}.` : '',
    wishEn ? `Custom Request: ${wishEn}.` : '',
    realismLine,
    textRule,
  ].filter(Boolean).join(' ');
}

function renderFlowPerCutCopyList() {
  const wrap = $('flowPerCutCopyList');
  if (!wrap) return;
  const imgs = getFlowImageAssets();
  if (flowDirectorState.isTextOnly || imgs.length === 0) {
    wrap.classList.add('hidden');
    wrap.textContent = '';
    return;
  }
  const topic = getTopicById(state.topicId) || CREATOR_TOPICS[0];
  const asset = getSelectedFlowAsset();
  const recs = getFlowRecsForCurrentContext(asset);
  const rec = recs[Math.min(flowDirectorState.selectedRecIdx, recs.length - 1)] || recs[0];
  const customWish = ($('flowCustomWishInput')?.value || '').trim();
  const wishEn = translateKoreanWishToFlowEn(customWish);
  const prodTitle = ($('prodName')?.value || state.product.name || '').trim();
  const antiAiOn = flowDirectorState.antiAiRealism !== false;
  const realismLine = antiAiOn ? `Realism Style: ${ANTI_AI_REALISM_EN}` : '';
  const cutRoles = [
    { ko: '오프닝 시선 컷', cam: 'slow inviting dolly-in reveal' },
    { ko: '핵심 포인트 컷', cam: 'smooth steady medium showcase pan' },
    { ko: '디테일 강조 컷', cam: 'gentle macro close-up glide' },
    { ko: '감성 엔딩 컷', cam: 'graceful slow pull-back finish' },
  ];

  wrap.classList.remove('hidden');
  wrap.textContent = '';
  const titleEl = document.createElement('div');
  titleEl.className = 'flow-percut-copy-title';
  titleEl.textContent = `✂️ 컷별 개별 복사 (${imgs.length}장 · Flow에 1장씩 붙여넣기 편함)`;
  wrap.appendChild(titleEl);

  imgs.forEach((imgAsset, idx) => {
    const sc = state.scenes.find((s) => s.assetId === imgAsset.id);
    const scHint = (sc?.headline || '').replace(/[\[\]\n]+/g, ' ').trim();
    const visionSum = flowDirectorState.visionSummaryByAsset.get(imgAsset.id) || '';
    const hasTextSign = detectFlowTextSignHint(imgAsset, scHint);
    const cutPrompt = buildSingleCutFlowPromptForAll(imgAsset, idx, {
      topic,
      prodTitle,
      rec,
      wishEn,
      realismLine,
      cutRoles,
    });

    const row = document.createElement('div');
    row.className = 'flow-percut-row';

    const info = document.createElement('div');
    info.className = 'flow-percut-info';
    const strong = document.createElement('strong');
    strong.textContent = `사진 ${idx + 1}${hasTextSign ? ' · 🪧 글자 고정' : ''}`;
    const span = document.createElement('span');
    span.textContent = visionSum || scHint || imgAsset.name || cutRoles[idx % cutRoles.length].ko;
    info.appendChild(strong);
    info.appendChild(span);

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn btn-outline btn-xs flow-cut-copy-btn';
    copyBtn.dataset.cutIndex = String(idx);
    copyBtn.textContent = '이 컷 복사';
    copyBtn.addEventListener('click', async () => {
      await copyTextSafe(cutPrompt);
      showToast(`📋 [사진 ${idx + 1}] 전용 Flow 프롬프트를 복사했습니다!`);
    });

    row.appendChild(info);
    row.appendChild(copyBtn);
    wrap.appendChild(row);
  });
}

function buildLiveFlowPrompt() {
  const imgs = getFlowImageAssets();
  const asset = getSelectedFlowAsset();
  const topic = getTopicById(state.topicId) || CREATOR_TOPICS[0];
  const recs = getFlowRecsForCurrentContext(asset);
  const rec = recs[Math.min(flowDirectorState.selectedRecIdx, recs.length - 1)] || recs[0];
  const customWish = ($('flowCustomWishInput')?.value || '').trim();
  const wishEn = translateKoreanWishToFlowEn(customWish);
  const ratio = state.design.aspectRatio || '9:16';
  const prodTitle = ($('prodName')?.value || state.product.name || '').trim();

  const antiAiOn = flowDirectorState.antiAiRealism !== false;
  const realismLine = antiAiOn ? `Realism Style: ${ANTI_AI_REALISM_EN}` : '';

  // Mode 1: ALL PHOTOS Story Pack (Analyzes every uploaded photo individually!)
  if (flowDirectorState.isAllPhotos && !flowDirectorState.isTextOnly && imgs.length > 0) {
    const cutRoles = [
      { ko: '오프닝 시선 컷', cam: 'slow inviting dolly-in reveal' },
      { ko: '핵심 포인트 컷', cam: 'smooth steady medium showcase pan' },
      { ko: '디테일 강조 컷', cam: 'gentle macro close-up glide' },
      { ko: '감성 엔딩 컷', cam: 'graceful slow pull-back finish' },
    ];
    const header = `[Google Flow · 전체 ${imgs.length}장 스토리 영상 프롬프트 · ${ratio} · ${topic.name}${prodTitle ? ` (${prodTitle})` : ''}${flowDirectorState.oneTakePackMode ? ' · 원테이크 전환팩' : ''}]`;
    const perCut = imgs.map((imgAsset, idx) =>
      buildSingleCutFlowPromptForAll(imgAsset, idx, { topic, prodTitle, rec, wishEn, realismLine, cutRoles })
    );
    return [header, ...perCut].join('\n\n');
  }

  // Mode 2: Single Photo Cut
  if (asset) {
    const mood = analyzePhotoMoodLocal(asset);
    const visionSummary = flowDirectorState.visionSummaryByAsset.get(asset.id);
    const sc = state.scenes.find((s) => s.assetId === asset.id);
    const scHint = (sc?.headline || '').replace(/[\[\]\n]+/g, ' ').trim();
    const hasTextSign = detectFlowTextSignHint(asset, scHint);
    const motionOut = hasTextSign
      ? 'Keep all visible signs, menus, and text 100% locked without distortion or morphing; move only the camera slowly (글자는 변형 없이 고정, 카메라만 천천히 이동)'
      : rec.motionEn;
    const ruleOut = hasTextSign
      ? 'Rules: 글자는 변형 없이 고정, 카메라만 천천히 이동. Keep every existing letter on signs/menus sharp and unchanged. Preserve the original subject, colors and composition 100%.'
      : 'Rules: Preserve the original subject, identity, colors and composition 100% faithfully. Single continuous realistic smooth shot. Strictly NO added text, NO subtitles, NO logos, NO watermarks.';
    const lines = [
      `[Google Flow · 사진→영상 (${ratio}) · ${topic.name}${prodTitle ? ` · ${prodTitle}` : ''}${flowDirectorState.oneTakePackMode ? ' · 원테이크 전환' : ''}]`,
      `Start seamlessly from this exact uploaded reference photo (${topic.name}${prodTitle ? ` · ${prodTitle}` : ''}${visionSummary ? ` · ${visionSummary}` : ''}).`,
      `Motion: ${motionOut}.`,
      `Camera: ${rec.cameraEn}.`,
      mood ? `Lighting & Mood: ${mood.moodEn}.` : '',
      wishEn ? `Custom Request: ${wishEn}.` : '',
      realismLine,
      ruleOut,
    ].filter(Boolean);
    return lines.join('\n');
  }

  // Mode 3: Text-only fallback
  const linkedScene = state.scenes[0];
  const cutHint = (linkedScene?.headline || prodTitle || '').replace(/[\[\]\n]+/g, ' ').trim();
  const subjectText = customWish || cutHint || `${topic.name} 감성 숏폼 장면`;
  const lines = [
    `[Google Flow · 텍스트→영상 (${ratio})${flowDirectorState.oneTakePackMode ? ' · 원테이크 전환' : ''}]`,
    `Scene: ${subjectText}`,
    `Motion & Style (${topic.name}): ${rec.motionEn}.`,
    `Camera: ${rec.cameraEn}.`,
    wishEn && customWish ? `Directed Details: ${wishEn}.` : '',
    realismLine,
    `Rules: Single continuous smooth shot, natural realistic cinema motion, strictly NO text, NO subtitles, NO logos, NO watermarks.`,
  ].filter(Boolean);
  return lines.join('\n');
}

function syncFlowPromptBox(force = false) {
  const box = $('flowPromptPreview');
  if (!box) return;
  if (!force && flowDirectorState.userEditedPrompt) return;
  box.value = buildLiveFlowPrompt();
  flowDirectorState.userEditedPrompt = false;
}

function renderFlowDirector() {
  const picker = $('flowPhotoPicker');
  const badge = $('flowAnalysisBadge');
  const recWrap = $('flowRecCards');
  const replaceRow = $('flowReplaceRow');
  if (!picker || !recWrap) return;

  const imgs = getFlowImageAssets();
  if (!imgs.length) {
    flowDirectorState.isAllPhotos = false;
  }
  const selectedAsset = getSelectedFlowAsset();
  const topic = getTopicById(state.topicId) || CREATOR_TOPICS[0];
  const prodTitle = ($('prodName')?.value || state.product.name || '').trim();

  // 1. Render Photo Picker Strip: [✨ 전체 분석] + [사진 1..N] + [✍️ 글로만]
  picker.innerHTML = '';

  if (imgs.length > 0) {
    const allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = `flow-photo-chip is-all-photos${flowDirectorState.isAllPhotos && !flowDirectorState.isTextOnly ? ' active' : ''}`;
    allBtn.title = `올린 사진 ${imgs.length}장을 한 번에 분석해 연결된 스토리 프롬프트로 만듭니다`;
    allBtn.innerHTML = `<span>✨</span><span>전체 ${imgs.length}장</span>`;
    allBtn.addEventListener('click', () => {
      flowDirectorState.isAllPhotos = true;
      flowDirectorState.isTextOnly = false;
      flowDirectorState.userEditedPrompt = false;
      setAiFlowStatus('', '');
      renderFlowDirector();
    });
    picker.appendChild(allBtn);
  }

  imgs.forEach((asset, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `flow-photo-chip${!flowDirectorState.isAllPhotos && !flowDirectorState.isTextOnly && selectedAsset?.id === asset.id ? ' active' : ''}`;
    btn.title = `사진 ${idx + 1}만 선택 — 이 사진 1장에 맞춘 Flow 프롬프트 만들기`;
    const safeImgUrl = sanitizeImageUrl(asset.dataUrl);
    if (safeImgUrl) {
      const imgEl = document.createElement('img');
      imgEl.src = safeImgUrl;
      imgEl.alt = String(asset.name || `사진 ${idx + 1}`);
      btn.appendChild(imgEl);
    }
    const numSpan = document.createElement('span');
    numSpan.className = 'flow-photo-num';
    numSpan.textContent = `사진 ${idx + 1}`;
    btn.appendChild(numSpan);
    btn.addEventListener('click', () => {
      flowDirectorState.isAllPhotos = false;
      flowDirectorState.isTextOnly = false;
      flowDirectorState.selectedAssetId = asset.id;
      flowDirectorState.selectedRecIdx = 0;
      flowDirectorState.userEditedPrompt = false;
      setAiFlowStatus('', '');
      renderFlowDirector();
    });
    picker.appendChild(btn);
  });

  const textBtn = document.createElement('button');
  textBtn.type = 'button';
  textBtn.className = `flow-photo-chip is-text-only${flowDirectorState.isTextOnly || !imgs.length ? ' active' : ''}`;
  textBtn.title = '사진 없이 글 설명만으로 새 AI 영상 프롬프트 만들기';
  textBtn.innerHTML = `<span>✍️</span><span>글로만</span>`;
  textBtn.addEventListener('click', () => {
    flowDirectorState.isTextOnly = true;
    flowDirectorState.isAllPhotos = false;
    flowDirectorState.selectedRecIdx = 0;
    flowDirectorState.userEditedPrompt = false;
    setAiFlowStatus('', '');
    renderFlowDirector();
  });
  picker.appendChild(textBtn);

  // 2. Render Selected Photo Card & Analysis Badge
  const selCard = $('flowSelectedCard');
  if (selCard) {
    if (selectedAsset && !flowDirectorState.isAllPhotos && !flowDirectorState.isTextOnly) {
      const idx = imgs.findIndex((a) => a.id === selectedAsset.id) + 1;
      const mood = analyzePhotoMoodLocal(selectedAsset);
      const roleNames = ['오프닝 훅 컷', '핵심 전개 컷', '디테일 강조 컷', '감성 엔딩 컷'];
      const roleName = roleNames[(idx - 1) % roleNames.length];
      selCard.classList.remove('hidden');
      selCard.textContent = '';
      const safeSelUrl = sanitizeImageUrl(selectedAsset.dataUrl);
      if (safeSelUrl) {
        const selImg = document.createElement('img');
        selImg.src = safeSelUrl;
        selImg.alt = `사진 ${idx}`;
        selCard.appendChild(selImg);
      }
      const infoDiv = document.createElement('div');
      infoDiv.className = 'flow-selected-card-info';
      const strongMode = document.createElement('strong');
      strongMode.textContent = `✅ [사진 ${idx}] 전용 프롬프트 모드 · ${roleName}`;
      const spanMood = document.createElement('span');
      spanMood.textContent = `${mood.moodKo} · ${mood.orientKo} 기준으로 아래 3안이 맞춤 생성됐습니다`;
      infoDiv.appendChild(strongMode);
      infoDiv.appendChild(spanMood);
      selCard.appendChild(infoDiv);
    } else {
      selCard.classList.add('hidden');
      selCard.innerHTML = '';
    }
  }
  if (badge) {
    if (flowDirectorState.isAllPhotos && !flowDirectorState.isTextOnly && imgs.length > 0) {
      const firstMood = analyzePhotoMoodLocal(imgs[0]);
      const titleTag = prodTitle ? ` · ${prodTitle}` : '';
      badge.textContent = '';
      badge.appendChild(document.createTextNode('✨ '));
      const strongAll = document.createElement('strong');
      strongAll.textContent = `전체 사진 ${imgs.length}장 일괄 분석 ([${topic.name}]${titleTag}):`;
      badge.appendChild(strongAll);
      badge.appendChild(document.createTextNode(` ${firstMood.moodKo} · ${imgs.length}장 스토리 연결 프롬프트 준비됨!`));
    } else if (selectedAsset) {
      const idx = imgs.findIndex((a) => a.id === selectedAsset.id) + 1;
      const visionNote = flowDirectorState.visionSummaryByAsset.get(selectedAsset.id);
      badge.textContent = '';
      if (visionNote) {
        badge.appendChild(document.createTextNode('🔍 '));
        const strongVis = document.createElement('strong');
        strongVis.textContent = `AI 정밀 분석 ([사진 ${idx}] · ${topic.name}):`;
        badge.appendChild(strongVis);
        badge.appendChild(document.createTextNode(` ${visionNote}`));
      } else {
        badge.appendChild(document.createTextNode('💡 다른 사진을 누르면 '));
        const strongTip = document.createElement('strong');
        strongTip.textContent = '그 사진의 역할·색감에 맞춰';
        badge.appendChild(strongTip);
        badge.appendChild(document.createTextNode(' 아래 3가지 추천이 즉시 바뀝니다!'));
      }
    } else {
      badge.textContent = '';
      badge.appendChild(document.createTextNode('✍️ '));
      const strongTxt = document.createElement('strong');
      strongTxt.textContent = `글로만 영상 만들기 ([${topic.name}]):`;
      badge.appendChild(strongTxt);
      badge.appendChild(document.createTextNode(' 아래 칸에 원하는 장면을 적으면 프롬프트가 완성됩니다.'));
    }
  }
  if ($('chkFlowAutoCropWm')) $('chkFlowAutoCropWm').checked = Boolean(state.design.cropWatermark);
  if ($('chkFlowAntiAi')) $('chkFlowAntiAi').checked = flowDirectorState.antiAiRealism !== false;
  if ($('btnFlowOneTakeToggle')) {
    $('btnFlowOneTakeToggle').classList.toggle('active', Boolean(flowDirectorState.oneTakePackMode));
  }
  if ($('flowRecHeading')) {
    $('flowRecHeading').textContent = flowDirectorState.oneTakePackMode
      ? '🎞️ 원테이크 전환팩 5종 (1클릭)'
      : '맞춤 움직임 추천 (1클릭)';
  }

  // 3. Render Category/Photo OR One-Take Pack Recommendations
  const recs = getFlowRecsForCurrentContext(selectedAsset);
  if (flowDirectorState.selectedRecIdx >= recs.length) flowDirectorState.selectedRecIdx = 0;
  recWrap.innerHTML = '';
  recs.forEach((rec, i) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `flow-rec-card${flowDirectorState.selectedRecIdx === i ? ' active' : ''}`;
    const recStrong = document.createElement('strong');
    recStrong.textContent = String(rec.title || '');
    const recSpan = document.createElement('span');
    recSpan.textContent = String(rec.desc || '');
    card.appendChild(recStrong);
    card.appendChild(recSpan);
    card.addEventListener('click', () => {
      flowDirectorState.selectedRecIdx = i;
      flowDirectorState.userEditedPrompt = false;
      renderFlowDirector();
    });
    recWrap.appendChild(card);
  });

  // 4. Crystal-Clear Cut-Replace button label (ZERO number confusion!)
  if (replaceRow) {
    const showReplace = !flowDirectorState.isTextOnly && imgs.length > 0;
    replaceRow.classList.toggle('hidden', !showReplace);
    const replaceBtn = $('btnReplaceCutWithFlowMp4');
    if (replaceBtn && showReplace) {
      if (flowDirectorState.isAllPhotos) {
        replaceBtn.textContent = `📥 완성된 Flow 영상(MP4) 여러 개 불러오기`;
      } else if (selectedAsset) {
        const idx = imgs.findIndex((a) => a.id === selectedAsset.id) + 1;
        replaceBtn.textContent = `🔄 선택한 [사진 ${idx}]만 완성 MP4로 바꾸기`;
      }
    }
  }

  // 5. Update live prompt preview & per-cut copy buttons
  syncFlowPromptBox(false);
  renderFlowPerCutCopyList();
}

function openFlowDirectorForAsset(assetId) {
  document.querySelector('.tab[data-tab="product"]')?.click();
  flowDirectorState.isAllPhotos = false;
  flowDirectorState.isTextOnly = false;
  flowDirectorState.selectedAssetId = assetId;
  flowDirectorState.selectedRecIdx = 0;
  flowDirectorState.userEditedPrompt = false;
  setStep1SourceMode('flow');
  setAiFlowStatus('', '');
  const leftPanel = document.querySelector('.panel-left');
  if (leftPanel) leftPanel.scrollTop = 0;
  showToast('🎬 선택한 사진과 현재 카테고리에 맞는 Flow 영상 프롬프트 3안을 추천했습니다!');
}

// Live custom wish input -> instantly updates Flow prompt!
$('flowCustomWishInput')?.addEventListener('input', () => {
  flowDirectorState.userEditedPrompt = false;
  syncFlowPromptBox(true);
});

// Quick modifier chips -> append cleanly to custom wish & update prompt live!
if ($('flowWishChips')) {
  $('flowWishChips').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-wish]');
    if (!btn) return;
    const input = $('flowCustomWishInput');
    if (!input) return;
    const wish = btn.dataset.wish || '';
    const cur = input.value.trim();
    if (!cur) {
      input.value = wish;
    } else if (!cur.includes(wish)) {
      input.value = `${cur}, ${wish}`;
    }
    flowDirectorState.userEditedPrompt = false;
    syncFlowPromptBox(true);
    input.focus();
  });
}

$('flowPromptPreview')?.addEventListener('input', () => {
  flowDirectorState.userEditedPrompt = true;
});

$('btnFlowResetPrompt')?.addEventListener('click', (e) => {
  e.preventDefault();
  e.stopPropagation();
  flowDirectorState.userEditedPrompt = false;
  syncFlowPromptBox(true);
  showToast('↻ 사진·카테고리 추천과 원하는 점에 맞춰 프롬프트를 새로 구성했습니다.');
});

// Upload a photo right inside the Flow tab and select it immediately!
$('inputFlowPhotoFile')?.addEventListener('change', async (e) => {
  const files = e.target.files;
  if (!files || !files.length) return;
  const prevIds = new Set(state.assets.map((a) => a.id));
  await handleFiles(files, false);
  e.target.value = '';
  const addedImg = state.assets.find((a) => a.type !== 'video' && !prevIds.has(a.id)) || getFlowImageAssets().slice(-1)[0];
  if (addedImg) {
    flowDirectorState.isTextOnly = false;
    flowDirectorState.selectedAssetId = addedImg.id;
    flowDirectorState.selectedRecIdx = 0;
    flowDirectorState.userEditedPrompt = false;
    renderFlowDirector();
    showToast('📸 사진 추가 완료! 이 사진과 카테고리에 맞는 움직임 3안을 바로 추천했습니다.');
  }
});

async function analyzeSingleFlowPhotoWithGemini(asset, apiKey, topic) {
  const c = document.createElement('canvas');
  const srcW = asset.img?.naturalWidth || asset.width || 512;
  const srcH = asset.img?.naturalHeight || asset.height || 512;
  const scale = Math.min(1, 512 / Math.max(srcW, srcH));
  c.width = Math.max(64, Math.round(srcW * scale));
  c.height = Math.max(64, Math.round(srcH * scale));
  c.getContext('2d').drawImage(asset.img, 0, 0, c.width, c.height);
  const b64 = c.toDataURL('image/jpeg', 0.82).split(',')[1];

  const res = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `You are an expert Google Flow (Veo) Image-to-Video director. Look carefully at THIS specific photo (category: "${topic.name}").
1. Identify the exact real subject in the photo (e.g., Korean tofu stew & stone-pot rice, restaurant exterior signboard, menu board, side-dish bar, dessert, portrait, etc.). NEVER invent unrelated cafe steam or sparkling drinks if not actually in the photo.
2. Detect if the photo prominently features readable text such as a storefront signboard, menu board, price list, poster, or banner (set "hasTextSign": true).
3. If "hasTextSign" is true, every recommendation MUST instruct to keep all visible text completely fixed without distortion and move only the camera slowly ("글자는 변형 없이 고정, 카메라만 천천히 이동").
Return ONLY valid JSON with this exact schema:
{"sceneSummaryKo":"사진 속 핵심 피사체/장면 18자 이내 한글 요약","hasTextSign":false,"recs":[{"title":"이모지 포함 짧은 추천명 (16자 이내)","desc":"한글 1줄 설명 (32자 이내)","motionEn":"concise realistic English motion prompt matching ONLY the real objects in this photo","cameraEn":"concise smooth English camera direction"}]}
Provide exactly 3 distinct, natural, morph-free Image-to-Video recommendations.`,
              },
              { inlineData: { mimeType: 'image/jpeg', data: b64 } },
            ],
          },
        ],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.45 },
      }),
    }
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const parsed = JSON.parse(txt);
  if (!Array.isArray(parsed?.recs) || parsed.recs.length < 1) {
    throw new Error('응답 형식 오류');
  }
  flowDirectorState.visionRecsByAsset.set(asset.id, parsed.recs.slice(0, 3));
  if (parsed.sceneSummaryKo) flowDirectorState.visionSummaryByAsset.set(asset.id, String(parsed.sceneSummaryKo).trim());
  flowDirectorState.visionHasTextByAsset.set(asset.id, Boolean(parsed.hasTextSign));
  return parsed;
}

// Optional Gemini Vision Deep Analysis (supports BOTH single-photo & All-Photos per-cut analysis!)
$('btnFlowVisionAnalyze')?.addEventListener('click', async () => {
  const imgs = getFlowImageAssets();
  const singleAsset = getSelectedFlowAsset();
  const targets = flowDirectorState.isAllPhotos && imgs.length > 0
    ? imgs
    : singleAsset
    ? [singleAsset]
    : [];
  if (!targets.length) {
    showToast('먼저 분석할 기준 사진을 선택하거나 [+ 사진 추가]로 올려주세요!');
    return;
  }
  const apiKey = (state.settings.geminiKey || '').trim();
  if (!apiKey) {
    targets.forEach((a) => flowDirectorState.analysisCache.delete(a.id));
    flowDirectorState.userEditedPrompt = false;
    renderFlowDirector();
    showToast('✨ 사진별 색감·자막 키워드 기반 자동 분석 완료! (Gemini API 키를 넣으면 사진 속 피사체·간판 글자까지 AI가 직접 분석합니다)', 4600);
    return;
  }
  const btn = $('btnFlowVisionAnalyze');
  const origText = btn?.textContent || '🔍 AI 정밀분석';
  if (btn) { btn.disabled = true; btn.textContent = targets.length > 1 ? `분석 중 (1/${targets.length})…` : '분석 중…'; }
  const topic = getTopicById(state.topicId) || CREATOR_TOPICS[0];
  let okCount = 0;
  try {
    for (let i = 0; i < targets.length; i++) {
      if (btn && targets.length > 1) {
        btn.textContent = `분석 중 (${i + 1}/${targets.length})…`;
      }
      try {
        await analyzeSingleFlowPhotoWithGemini(targets[i], apiKey, topic);
        okCount++;
      } catch (innerErr) {
        console.warn(`Flow vision analyze photo #${i + 1} skipped:`, innerErr);
      }
    }
    if (okCount > 0) {
      flowDirectorState.selectedRecIdx = 0;
      flowDirectorState.userEditedPrompt = false;
      renderFlowDirector();
      showToast(
        targets.length > 1
          ? `🔍 AI가 사진 ${okCount}장을 각각 분석해 피사체 맞춤 움직임과 글자 고정 규칙을 반영했습니다!`
          : '🔍 AI가 사진 속 장면을 직접 보고 초정밀 움직임 3안을 새로 추천했습니다!',
        4600
      );
    } else {
      throw new Error('분석 가능한 응답을 받지 못했습니다');
    }
  } catch (err) {
    console.warn('Flow vision analyze fallback:', err);
    showToast('기본 사진·카테고리 자동 추천으로 유지합니다. (③번 칸에 원하는 움직임을 직접 추가해 보세요!)', 4000);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = origText; }
  }
});

// Sync 1-click AI Watermark Auto-Crop checkbox in Flow tab <-> Design tab!
$('chkFlowAutoCropWm')?.addEventListener('change', (e) => {
  state.design.cropWatermark = Boolean(e.target.checked);
  if ($('chkCropWatermark')) $('chkCropWatermark').checked = state.design.cropWatermark;
  drawCurrent();
  showToast(
    state.design.cropWatermark
      ? '✂️ 우측 하단 AI 워터마크 자동 가리기(1.07x 확대)가 켜졌습니다!'
      : '우측 하단 자동 크롭이 꺼졌습니다.'
  );
});

// Copy finalized prompt & open Google Flow (Exact Korean Google Flow UI guide!)
if ($('btnCopyPromptToFlow')) {
  $('btnCopyPromptToFlow').addEventListener('click', async () => {
    const promptText = ($('flowPromptPreview')?.value || '').trim() || buildLiveFlowPrompt();
    if (!promptText) {
      setAiFlowStatus('error', '⚠️ 추천 움직임을 선택하거나 원하는 장면을 입력해 주세요.');
      return;
    }
    const imgs = getFlowImageAssets();
    const asset = getSelectedFlowAsset();
    const cutIdx = asset ? imgs.findIndex((a) => a.id === asset.id) + 1 : 0;
    const ratioLabel = (state.design.aspectRatio || '9:16') === '16:9' ? '16:9' : '9:16';

    await copyTextSafe(promptText);
    window.open('https://flow.google', '_blank', 'noopener,noreferrer');
    setAiFlowStatus(
      'success',
      flowDirectorState.isAllPhotos && imgs.length > 0
        ? `✅ <strong>전체 ${imgs.length}장 스토리 프롬프트 복사 + Google Flow 열기 완료!</strong><br/>① Flow 화면에서 <strong>[동영상] → [프레임] → [${ratioLabel}]</strong> 선택 → ② 아래 <strong>[시작]</strong> 칸에 사진 넣고 <code>Ctrl+V</code> 붙여넣어 생성 → ③ 완성 MP4들을 아래 <strong>[📥 완성된 Flow 영상 불러오기]</strong>로 넣으세요! <button type="button" class="flow-mini-link" style="margin-top:4px;" onclick="document.getElementById('btnOpenFlowVisualGuide')?.click()">📖 그림으로 따라하기</button>`
        : asset
        ? `✅ <strong>[사진 ${cutIdx}] 맞춤 프롬프트 복사 + Google Flow 열기 완료!</strong><br/>① Flow 화면에서 <strong>[동영상] → [프레임] → [${ratioLabel}]</strong> 선택 → ② 아래 <strong>[시작]</strong> 칸에 사진 ${cutIdx} 넣고 <code>Ctrl+V</code> 붙여넣기 → ③ 완성 MP4를 아래 <strong>[🔄 선택한 사진 ${cutIdx}만 바꾸기]</strong>로 불러오세요!`
        : `✅ <strong>영상 프롬프트 복사 + Google Flow 열기 완료!</strong><br/>① Flow 화면에서 <strong>[동영상] → [${ratioLabel}]</strong> 선택 → ② 입력창에 <code>Ctrl+V</code> 붙여넣기 후 <strong>→</strong> 버튼 클릭!`
    );
    showToast('🎬 맞춤 Flow 프롬프트 복사 + flow.google 열기 완료! [동영상]→[프레임]→[시작]에 사진 넣고 Ctrl+V 하세요.', 6000);
  });
}

// Replace selected photo (or batch-replace multiple photos in All-Photos mode) with finished Flow MP4s!
$('btnReplaceCutWithFlowMp4')?.addEventListener('click', () => {
  const imgs = getFlowImageAssets();
  if (!imgs.length) {
    showToast('교체할 사진 컷이 없습니다.');
    return;
  }
  $('inputFlowReplaceMp4')?.click();
});

$('inputFlowReplaceMp4')?.addEventListener('change', async (e) => {
  const files = Array.from(e.target.files || []);
  e.target.value = '';
  if (!files.length) return;
  try {
    pushHistory('Flow AI 영상으로 컷 교체');
    const imgs = getFlowImageAssets();
    let targets = [];
    if (flowDirectorState.isAllPhotos) {
      targets = imgs.slice(0, files.length);
    } else {
      const one = getSelectedFlowAsset();
      if (one) targets = [one];
    }
    if (!targets.length) return;

    let replacedCount = 0;
    for (let i = 0; i < targets.length; i++) {
      const targetAsset = targets[i];
      const file = files[i];
      if (!file) break;
      const url = URL.createObjectURL(file);
      const loaded = await loadVideoFromUrl(url, file.name);
      const idx = state.assets.findIndex((a) => a.id === targetAsset.id);
      if (idx === -1) continue;
      const preservedId = targetAsset.id;
      const preservedAngle = targetAsset.angle;
      state.assets[idx] = { ...loaded, id: preservedId, angle: preservedAngle, isFlowVideo: true };
      const vidDur = Math.max(1.2, Number(loaded.duration || 4));
      state.scenes.forEach((s) => {
        if (s.assetId === preservedId) {
          s.clipStart = 0;
          s.clipEnd = vidDur;
          s.duration = Math.min(8, Math.max(1.5, Math.round(vidDur * 10) / 10));
        }
      });
      replacedCount++;
    }
    state.isDemoMode = false;
    flowDirectorState.selectedAssetId = null;
    renderAssetList();
    renderSceneTimeline();
    renderSceneInspector();
    drawCurrent();
    setAiFlowStatus(
      'success',
      `🎉 <strong>Flow AI 영상 ${replacedCount}개로 컷 교체가 완료되었습니다!</strong> 자막·음악·순서가 그대로 유지되었으니 재생 버튼으로 확인해 보세요.`
    );
    showToast(`🎉 Flow 영상 ${replacedCount}개로 컷이 교체되었습니다! 자막과 순서가 그대로 유지됐어요.`, 5000);
  } catch (err) {
    console.error('Flow MP4 replace error:', err);
    showToast('MP4 영상을 불러오지 못했습니다. 파일 형식을 확인해 주세요.');
  }
});

// ============================================================================
// SCREEN-AWARE AUTO SUBTITLE RECOMMENDATIONS (Right Inspector · 1-Click Apply)
// ============================================================================
const autoSubRecState = {
  variantOffset: 0,
  aiCache: new Map(),
};

function buildLocalScreenSubtitleRecs(scene) {
  const topic = getTopicById(state.topicId) || CREATOR_TOPICS[0];
  const tid = topic.id || 'travel-vlog';
  const prodName = ($('prodName')?.value || state.product.name || '').trim();
  const cleanTitle = prodName && !/스포츠\s*아이템/.test(prodName) ? prodName : '';
  const rawSubj = cleanTitle || topic.name.split('·')[0].trim();
  const subject = (() => {
    if (rawSubj.length <= 15) return rawSubj;
    const words = rawSubj.split(/\s+/).filter(Boolean);
    let acc = '';
    for (const w of words) {
      const next = acc ? `${acc} ${w}` : w;
      if (next.length > 16) break;
      acc = next;
    }
    if (!acc) return rawSubj.slice(0, 14);
    // Avoid ending on a dangling Korean adnominal modifier (e.g. "자는", "예쁜")
    const parts = acc.split(' ');
    if (parts.length >= 2 && /[는은한된할]$/.test(parts[parts.length - 1])) {
      const nextWord = words[parts.length];
      if (nextWord && `${acc} ${nextWord}`.length <= 19) {
        return `${acc} ${nextWord}`;
      }
      parts.pop();
      return parts.join(' ');
    }
    return acc.replace(/[,·]+$/, '').trim();
  })();
  const subjectWithTopic = /[는은한된]$/.test(subject) ? `${subject} 순간` : subject;
  const idx = state.scenes.findIndex((s) => s.id === scene.id);
  const total = Math.max(1, state.scenes.length);
  const pos = idx === 0 ? 'open' : idx === total - 1 && total > 1 ? 'end' : 'mid';
  const asset = state.assets.find((a) => a.id === scene.assetId);
  const mood = asset && asset.type !== 'video' ? analyzePhotoMoodLocal(asset) : null;
  const isBright = mood?.moodKo?.includes('밝') || mood?.moodKo?.includes('화사');
  const isWarm = mood?.moodKo?.includes('따뜻') || mood?.moodKo?.includes('포근') || mood?.moodKo?.includes('웜');
  const isDark = mood?.moodKo?.includes('다크') || mood?.moodKo?.includes('깊');

  const pools = {
    'commerce-ad': {
      open: [
        { h: `매일 손이 가는\n[${subject}]`, s: isWarm ? '실물 보자마자 반한 감성 디자인' : '직접 써보고 추천하는 핵심 포인트' },
        { h: `다들 어디 거냐고 묻는\n[${subject}]`, s: '요즘 제일 많이 찾는 이유 정리' },
        { h: `쓰고부터 달라진 하루\n[${subject}]`, s: '한 번 쓰면 못 돌아가는 실사용 후기' },
        { h: `실물이 훨씬 예쁜\n[${subject}]`, s: isDark ? '고급스러운 디테일 그대로 공개' : '가성비·퀄리티 둘 다 잡은 픽' },
      ],
      mid: [
        { h: `디테일이 다른\n[${subject}] 포인트`, s: '가까이서 보면 확실히 느껴지는 차이' },
        { h: `하루 종일 함께하는\n[${subject}]`, s: '가볍고 편해서 매일 챙기게 돼요' },
        { h: `직접 써보니 딱 좋은\n[핵심 장점]`, s: `${subject} 실사용 솔직 체크` },
        { h: `꼼꼼히 비교해도\n[${subject}]인 이유`, s: '마감·실용성 하나하나 확인해 보세요' },
      ],
      end: [
        { h: `지금 바로 만나보세요\n[${subject}]`, s: '저장해 두고 필요할 때 꼭 확인하기' },
        { h: `오늘의 인생 픽\n[${subject}] ✨`, s: '프로필 링크에서 자세히 확인하세요' },
        { h: `고민은 배송만 늦출 뿐\n[${subject}]`, s: '놓치면 아쉬운 추천 아이템' },
      ],
    },
    'food-cafe': {
      open: [
        { h: `첫 입에 반한\n[${subject}]`, s: isWarm ? '따뜻한 분위기에 맛까지 완벽' : '여긴 진짜 저장 필수 코스' },
        { h: `줄 서서 먹는 이유\n[${subject}]`, s: '비주얼부터 남다른 오늘의 한 컷' },
        { h: `주말에 꼭 가봐야 할\n[${subject}]`, s: '사진보다 실물이 더 맛있는 곳' },
      ],
      mid: [
        { h: `보기만 해도 군침 도는\n[오늘의 디테일]`, s: `${subject} 시그니처 메뉴 추천` },
        { h: `분위기·맛 전부\n[합격점] ✨`, s: '친구랑 또 오고 싶은 감성 공간' },
        { h: `한 입 베어 물면\n[행복 충전]`, s: '놓치면 아쉬운 숨은 꿀조합' },
      ],
      end: [
        { h: `저장해 두고\n[이번 주말] 꼭 가기 📌`, s: `${subject} 강력 추천!` },
        { h: `같이 가고 싶은 사람\n[태그] 해두기`, s: '오늘도 맛있는 하루 기록 ✨' },
        { h: `재방문 의사\n[200%] 확정!`, s: '다음엔 다른 메뉴도 도전해 볼게요' },
      ],
    },
    'pet-animal': {
      open: [
        { h: `심장 녹는 일상\n[${subject}] 🐾`, s: '보기만 해도 피로가 싹 풀리는 순간' },
        { h: `오늘도 귀여움\n[한도 초과]`, s: `${subjectWithTopic}의 사랑스러운 하루 기록` },
        { h: `집사 심장 저격한\n[오늘의 한 컷]`, s: isBright ? '햇살 아래 더 반짝이는 미모' : '이 표정 안 찍을 수가 없었어요' },
      ],
      mid: [
        { h: `이 귀여운 표정\n[실화인가요?] 😍`, s: '하루 종일 봐도 안 질리는 매력' },
        { h: `간식 앞에서는\n[초집중 모드]`, s: '눈빛부터 달라지는 사랑둥이' },
        { h: `작고 소중한 순간\n[${subject}]`, s: '평생 간직하고 싶은 힐링 타임' },
      ],
      end: [
        { h: `오늘도 건강하고\n[행복하자] ❤️`, s: `${subject} 성장 일기 계속됩니다` },
        { h: `귀여우면 [좋아요]\n꾹 눌러주세요 🐾`, s: '내일도 더 예쁜 모습으로 만나요' },
        { h: `우리 집 최고\n[힐링 요정] ✨`, s: '저장해 두고 매일 꺼내보기' },
      ],
    },
    'baby-family': {
      open: [
        { h: `하루가 다르게 크는\n[${subject}]`, s: '지나고 나면 제일 그리울 오늘의 기록' },
        { h: `웃음꽃 활짝 핀\n[우리 가족 하루]`, s: isWarm ? '햇살처럼 따뜻한 소중한 순간' : '놓치기 아까운 사랑스러운 표정' },
        { h: `세상에서 제일 소중한\n[오늘의 미소]`, s: '사진첩에 평생 간직할 장면' },
      ],
      mid: [
        { h: `이 작은 손짓 하나까지\n[사랑스러워]`, s: '매 순간이 감동인 성장 일기' },
        { h: `함께라서 더 빛나는\n[우리의 시간]`, s: '천천히 커 줬으면 좋겠는 마음' },
        { h: `웃음소리 가득한\n[행복한 하루] ✨`, s: '가족과 함께라 더 특별한 기록' },
      ],
      end: [
        { h: `언제나 지금처럼\n[건강하고 행복하게]`, s: '사랑하는 마음을 담아 기록해요 ❤️' },
        { h: `평생 꺼내 볼\n[우리 가족 보물]`, s: '오늘 하루도 고맙고 사랑해' },
        { h: `다음 추억도\n[함께 채워가요] ✨`, s: '소중한 성장 기록' },
      ],
    },
  };

  const defaultPool = {
    open: [
      { h: `놓치기 아까운\n[${subject}]`, s: isBright ? '화사한 분위기 그대로 담아봤어요' : isDark ? '분위기 있는 무드 그대로 한 컷' : '오늘의 가장 빛나는 순간' },
      { h: `지금 바로 확인하는\n[${subject}]`, s: '핵심만 깔끔하게 모아봤습니다' },
      { h: `기억에 오래 남을\n[${subject}] ✨`, s: '한눈에 빠져드는 감성 기록' },
      { h: `직접 담아본 이야기\n[${subject}]`, s: '끝까지 보면 더 좋아지는 장면' },
    ],
    mid: [
      { h: `이 장면이 진짜\n[하이라이트]`, s: `${subject} 가장 마음에 들었던 순간` },
      { h: `눈을 뗄 수 없는\n[디테일 한 컷]`, s: '가까이서 보니 더 매력적인 포인트' },
      { h: `분위기가 다 했다\n[${subject}]`, s: '자연스러운 흐름 그대로 감상해요' },
      { h: `알아두면 좋은\n[핵심 포인트] 💡`, s: '놓치지 말고 꼭 체크해 보세요' },
    ],
    end: [
      { h: `저장해 두고\n[다시 꺼내보기] 📌`, s: `${subject} 기록 끝까지 감사해요` },
      { h: `오늘의 순간 완성\n[${subject}] ✨`, s: '도움이 됐다면 좋아요 꾹!' },
      { h: `다음 이야기도\n[기대해 주세요]`, s: '평생 간직하고 싶은 나만의 영상' },
    ],
  };

  const bank = (pools[tid] && pools[tid][pos]) || defaultPool[pos];
  const offset = autoSubRecState.variantOffset % bank.length;
  const out = [];
  for (let i = 0; i < Math.min(3, bank.length); i++) {
    out.push(bank[(offset + i) % bank.length]);
  }
  return out;
}

function renderSceneAutoSubRecs(scene) {
  const list = $('sceneAutoSubRecList');
  if (!list || !scene) return;
  const recs = autoSubRecState.aiCache.get(scene.id) || buildLocalScreenSubtitleRecs(scene);
  list.innerHTML = '';
  recs.forEach((rec) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'auto-sub-rec-btn';
    const subStrong = document.createElement('strong');
    subStrong.textContent = String(rec.h || '');
    const subSpan = document.createElement('span');
    subSpan.textContent = String(rec.s || '');
    btn.appendChild(subStrong);
    btn.appendChild(subSpan);
    btn.addEventListener('click', () => {
      pushSceneEditHistory('추천 자막 1클릭 적용');
      scene.showSubtitle = true;
      scene.subCues = [];
      scene.headline = rec.h;
      if (rec.s) scene.subtext = rec.s;
      renderSceneInspector();
      renderSceneTimeline();
      drawCurrent();
      showToast('✨ 추천 자막을 현재 컷에 바로 적용했습니다!', 3500, { label: '되돌리기', onClick: undoHistory });
    });
    list.appendChild(btn);
  });
}

$('btnRefreshAutoSubRecs')?.addEventListener('click', async () => {
  const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
  if (!scene) return;
  const apiKey = (state.settings.geminiKey || '').trim();
  const asset = state.assets.find((a) => a.id === scene.assetId);

  if (!apiKey || !asset) {
    autoSubRecState.aiCache.delete(scene.id);
    autoSubRecState.variantOffset++;
    renderSceneAutoSubRecs(scene);
    showToast('✨ 현재 화면 색감·주제를 다시 분석해 새로운 추천 자막 3안을 제안했습니다!');
    return;
  }

  const btn = $('btnRefreshAutoSubRecs');
  const orig = btn?.textContent || '🔍 화면 인식';
  if (btn) { btn.disabled = true; btn.textContent = '인식 중…'; }
  try {
    const c = document.createElement('canvas');
    const srcEl = asset.type === 'video' ? asset.videoEl : asset.img;
    const sw = srcEl?.videoWidth || srcEl?.naturalWidth || 512;
    const sh = srcEl?.videoHeight || srcEl?.naturalHeight || 512;
    const scale = Math.min(1, 512 / Math.max(sw, sh));
    c.width = Math.max(64, Math.round(sw * scale));
    c.height = Math.max(64, Math.round(sh * scale));
    if (srcEl) c.getContext('2d').drawImage(srcEl, 0, 0, c.width, c.height);
    const b64 = c.toDataURL('image/jpeg', 0.8).split(',')[1];
    const topic = getTopicById(state.topicId) || CREATOR_TOPICS[0];
    const prodName = ($('prodName')?.value || state.product.name || '').trim();

    const res = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `Look carefully at this video/photo frame (topic: "${topic.name}", title/product: "${prodName || '없음'}").
Recommend 3 natural, catchy Korean short-form subtitles that accurately describe what is actually visible in the image.
Return ONLY valid JSON: {"recs":[{"h":"메인 자막 (핵심 1단어는 [대괄호] 강조, 18자 이내)","s":"보조 자막 (20자 이내)"}]}`,
                },
                { inlineData: { mimeType: 'image/jpeg', data: b64 } },
              ],
            },
          ],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.6 },
        }),
      }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const parsed = JSON.parse(data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
    if (Array.isArray(parsed?.recs) && parsed.recs.length >= 2) {
      autoSubRecState.aiCache.set(scene.id, parsed.recs.slice(0, 3));
      renderSceneAutoSubRecs(scene);
      showToast('🔍 AI가 현재 화면을 직접 보고 딱 맞는 추천 자막 3안을 만들었습니다!');
    } else {
      throw new Error('empty');
    }
  } catch {
    autoSubRecState.aiCache.delete(scene.id);
    autoSubRecState.variantOffset++;
    renderSceneAutoSubRecs(scene);
    showToast('✨ 화면 색감·주제 기반 새 추천 자막 3안을 제안했습니다!');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = orig; }
  }
});

// ============================================================================
// INTERACTIVE VISUAL ILLUSTRATED GUIDE FOR BEGINNERS & SENIORS (4-Step Slides)
// ============================================================================
const VISUAL_GUIDE_SLIDES = [
  {
    title: '1단계. 사진·영상 올리기 (없으면 AI로 무료 생성!)',
    svg: `<svg viewBox="0 0 680 250" xmlns="http://www.w3.org/2000/svg">
      <rect width="680" height="250" fill="#14161e"/>
      <rect x="24" y="20" width="290" height="210" rx="14" fill="#1e222e" stroke="#363c4f" stroke-width="1.5"/>
      <rect x="40" y="36" width="84" height="26" rx="7" fill="#f4d37d"/>
      <text x="82" y="53" text-anchor="middle" font-size="11.5" font-weight="800" fill="#14151a">내 사진·영상</text>
      <rect x="130" y="36" width="76" height="26" rx="7" fill="#2a3040"/>
      <text x="168" y="53" text-anchor="middle" font-size="11" font-weight="700" fill="#cfd6e6">AI 이미지</text>
      <rect x="212" y="36" width="86" height="26" rx="7" fill="#2a3040"/>
      <text x="255" y="53" text-anchor="middle" font-size="11" font-weight="700" fill="#cfd6e6">AI 영상(Flow)</text>
      <rect x="40" y="78" width="258" height="106" rx="12" fill="#171a24" stroke="#f4d37d" stroke-width="2" stroke-dasharray="6 5"/>
      <text x="169" y="122" text-anchor="middle" font-size="24">📸</text>
      <text x="169" y="148" text-anchor="middle" font-size="13" font-weight="800" fill="#ffffff">여기에 사진·MP4 끌어다 놓기</text>
      <rect x="104" y="160" width="130" height="20" rx="6" fill="#f4d37d"/>
      <text x="169" y="174" text-anchor="middle" font-size="10.5" font-weight="800" fill="#14151a">사진 / 영상 선택하기</text>
      <circle cx="48" cy="84" r="14" fill="#f4d37d" class="vguide-pulse"/>
      <text x="48" y="89" text-anchor="middle" font-size="13" font-weight="900" fill="#14151a">1</text>
      <path d="M332 125 L376 125" stroke="#f4d37d" stroke-width="4" stroke-linecap="round"/>
      <polygon points="374,116 392,125 374,134" fill="#f4d37d"/>
      <rect x="408" y="20" width="248" height="210" rx="14" fill="#1e222e" stroke="#363c4f" stroke-width="1.5"/>
      <text x="532" y="54" text-anchor="middle" font-size="13" font-weight="800" fill="#f4d37d">사진이 하나도 없다면?</text>
      <rect x="428" y="72" width="208" height="58" rx="10" fill="#252b3b" stroke="#475069"/>
      <text x="532" y="96" text-anchor="middle" font-size="12" font-weight="800" fill="#ffffff">🎨 [AI 이미지] 탭 클릭</text>
      <text x="532" y="116" text-anchor="middle" font-size="11" fill="#b7c0d6">Gemini에서 무료로 4장 뚝딱!</text>
      <rect x="428" y="144" width="208" height="58" rx="10" fill="#252b3b" stroke="#f4d37d" stroke-width="1.5"/>
      <text x="532" y="168" text-anchor="middle" font-size="12" font-weight="800" fill="#f4d37d">🎬 [AI 영상 (Flow)] 탭 클릭</text>
      <text x="532" y="188" text-anchor="middle" font-size="11" fill="#b7c0d6">내 사진이 움직이는 AI 영상으로!</text>
      <circle cx="428" cy="146" r="14" fill="#f4d37d" class="vguide-pulse"/>
      <text x="428" y="151" text-anchor="middle" font-size="13" font-weight="900" fill="#14151a">2</text>
    </svg>`,
    steps: [
      '왼쪽 <strong>[사진 / 영상 선택하기]</strong> 버튼으로 내 폰·컴퓨터 사진이나 MP4를 올립니다.',
      '사진이 없으면 <strong>[AI 이미지]</strong>나 <strong>[AI 영상 (Flow)]</strong> 탭에서 무료 구글 계정으로 바로 만들 수 있어요.',
    ],
  },
  {
    title: '2단계. 실제 Google Flow 한글 화면 그대로 따라하기!',
    svg: `<svg viewBox="0 0 680 265" xmlns="http://www.w3.org/2000/svg">
      <rect width="680" height="265" fill="#090a0d"/>
      <text x="20" y="24" font-size="11.5" font-weight="700" fill="#9ca3af">실제 Google Flow (flow.google) 화면 순서대로 따라 누르세요</text>
      <!-- Top Flow Modal Replica -->
      <rect x="195" y="34" width="290" height="122" rx="14" fill="#181a20" stroke="#323644" stroke-width="1.5"/>
      <rect x="207" y="44" width="128" height="28" rx="8" fill="#232630"/>
      <text x="271" y="62" text-anchor="middle" font-size="11.5" fill="#9ca3af">🖼 이미지</text>
      <rect x="343" y="44" width="130" height="28" rx="8" fill="#ffffff" stroke="#f4d37d" stroke-width="2.5"/>
      <text x="408" y="62" text-anchor="middle" font-size="12" font-weight="800" fill="#111216">🎬 동영상</text>
      <circle cx="472" cy="46" r="13" fill="#f4d37d" class="vguide-pulse"/>
      <text x="472" y="51" text-anchor="middle" font-size="12.5" font-weight="900" fill="#14151a">1</text>

      <rect x="207" y="80" width="128" height="28" rx="8" fill="#ffffff" stroke="#f4d37d" stroke-width="2.5"/>
      <text x="271" y="98" text-anchor="middle" font-size="12" font-weight="800" fill="#111216">[ ] 프레임</text>
      <rect x="343" y="80" width="130" height="28" rx="8" fill="#232630"/>
      <text x="408" y="98" text-anchor="middle" font-size="11.5" fill="#9ca3af">소재</text>
      <circle cx="207" cy="82" r="13" fill="#f4d37d" class="vguide-pulse"/>
      <text x="207" y="87" text-anchor="middle" font-size="12.5" font-weight="900" fill="#14151a">2</text>

      <rect x="207" y="116" width="128" height="26" rx="7" fill="#232630"/>
      <text x="271" y="133" text-anchor="middle" font-size="11" fill="#9ca3af">16:9 가로</text>
      <rect x="343" y="116" width="130" height="26" rx="7" fill="#2d3242" stroke="#f4d37d" stroke-width="2"/>
      <text x="408" y="133" text-anchor="middle" font-size="11.5" font-weight="800" fill="#f4d37d">📱 9:16 세로 선택</text>

      <!-- Bottom Flow Prompt Bar Replica -->
      <rect x="96" y="170" width="488" height="78" rx="16" fill="#181a20" stroke="#363b4c" stroke-width="1.5"/>
      <rect x="112" y="182" width="54" height="44" rx="10" fill="#262b38" stroke="#f4d37d" stroke-width="2.5"/>
      <text x="139" y="209" text-anchor="middle" font-size="12.5" font-weight="800" fill="#ffffff">시작</text>
      <circle cx="112" cy="182" r="13" fill="#f4d37d" class="vguide-pulse"/>
      <text x="112" y="187" text-anchor="middle" font-size="12.5" font-weight="900" fill="#14151a">3</text>
      <rect x="178" y="182" width="54" height="44" rx="10" fill="#20242f" stroke="#323644"/>
      <text x="205" y="209" text-anchor="middle" font-size="11.5" fill="#8b92a6">종료</text>
      <rect x="248" y="184" width="262" height="42" rx="10" fill="#101218" stroke="#f4d37d" stroke-width="1.8" stroke-dasharray="4 3"/>
      <text x="379" y="209" text-anchor="middle" font-size="12" font-weight="800" fill="#f4d37d">여기에 Ctrl+V 붙여넣기!</text>
      <circle cx="546" cy="205" r="20" fill="#f4d37d" class="vguide-pulse"/>
      <text x="546" y="211" text-anchor="middle" font-size="18" font-weight="900" fill="#14151a">→</text>
      <circle cx="566" cy="184" r="13" fill="#22c55e"/>
      <text x="566" y="189" text-anchor="middle" font-size="12.5" font-weight="900" fill="#ffffff">4</text>
    </svg>`,
    steps: [
      '구글 Flow가 열리면 가운데 메뉴에서 <strong>[동영상]</strong>을 먼저 누릅니다.',
      '바로 아래 <strong>[프레임]</strong>과 <strong>[9:16]</strong>(유튜브 가로는 16:9)을 고릅니다.',
      '아래쪽 <strong>[시작]</strong> 네모 칸을 눌러 내 사진을 올립니다.',
      '<strong>"무엇을 만들고 싶으신가요?"</strong> 칸에 <strong>Ctrl+V</strong>로 붙여넣고 <strong>→</strong> 버튼을 누르면 영상 완성!',
    ],
  },
  {
    title: '3단계. 오른쪽 화면에서 추천 자막 · 배속 · 필터 1클릭 꾸미기',
    svg: `<svg viewBox="0 0 680 250" xmlns="http://www.w3.org/2000/svg">
      <rect width="680" height="250" fill="#14161e"/>
      <rect x="24" y="20" width="290" height="210" rx="14" fill="#1e222e" stroke="#363c4f" stroke-width="1.5"/>
      <text x="42" y="46" font-size="12.5" font-weight="800" fill="#f4d37d">✨ 이 화면 추천 자막 (클릭 시 적용)</text>
      <rect x="40" y="60" width="258" height="40" rx="8" fill="#282f42" stroke="#f4d37d" stroke-width="2"/>
      <text x="54" y="84" font-size="12" font-weight="800" fill="#ffffff">매일 손이 가는 [인생 텀블러]</text>
      <rect x="40" y="108" width="258" height="36" rx="8" fill="#232838"/>
      <text x="54" y="130" font-size="11.5" fill="#d2d8e6">다들 어디 거냐고 묻는 [텀블러]</text>
      <rect x="40" y="152" width="258" height="36" rx="8" fill="#232838"/>
      <text x="54" y="174" font-size="11.5" fill="#d2d8e6">이 [텀블러] 쓰고부터 달라진 하루</text>
      <circle cx="290" cy="64" r="14" fill="#f4d37d" class="vguide-pulse"/>
      <text x="290" y="69" text-anchor="middle" font-size="13" font-weight="900" fill="#14151a">1</text>

      <rect x="340" y="20" width="316" height="210" rx="14" fill="#1e222e" stroke="#363c4f" stroke-width="1.5"/>
      <text x="358" y="46" font-size="12.5" font-weight="800" fill="#ffffff">🎬 동영상 배속 · 자르기 · 색감 필터</text>
      <rect x="358" y="62" width="52" height="30" rx="7" fill="#252b3b"/>
      <text x="384" y="81" text-anchor="middle" font-size="11" font-weight="700" fill="#cfd6e6">0.5x</text>
      <rect x="416" y="62" width="52" height="30" rx="7" fill="#252b3b"/>
      <text x="442" y="81" text-anchor="middle" font-size="11" font-weight="700" fill="#cfd6e6">1.0x</text>
      <rect x="474" y="62" width="58" height="30" rx="7" fill="#f4d37d"/>
      <text x="503" y="81" text-anchor="middle" font-size="11.5" font-weight="900" fill="#14151a">1.5x</text>
      <rect x="538" y="62" width="52" height="30" rx="7" fill="#252b3b"/>
      <text x="564" y="81" text-anchor="middle" font-size="11" font-weight="700" fill="#cfd6e6">2.0x</text>
      <circle cx="528" cy="62" r="14" fill="#f4d37d" class="vguide-pulse"/>
      <text x="528" y="67" text-anchor="middle" font-size="13" font-weight="900" fill="#14151a">2</text>

      <rect x="358" y="108" width="134" height="34" rx="8" fill="#252b3b" stroke="#4c5670"/>
      <text x="425" y="129" text-anchor="middle" font-size="11.5" font-weight="700" fill="#ffffff">✂️ 분할 · ❄️ 정지컷</text>
      <rect x="500" y="108" width="138" height="34" rx="8" fill="#252b3b" stroke="#4c5670"/>
      <text x="569" y="129" text-anchor="middle" font-size="11.5" font-weight="700" fill="#f4d37d">🔇 무음 자동컷</text>
      <rect x="358" y="156" width="280" height="54" rx="10" fill="#252b3b" stroke="#f4d37d" stroke-width="1.5"/>
      <text x="498" y="179" text-anchor="middle" font-size="12" font-weight="800" fill="#ffffff">🎨 1클릭 색감 필터 6종</text>
      <text x="498" y="198" text-anchor="middle" font-size="11" fill="#b7c0d6">감성필름 · 화사브이로그 · 선명먹방 · 뽀얀뷰티</text>
    </svg>`,
    steps: [
      '오른쪽 <strong>[이 화면 추천 자막]</strong>에서 마음에 드는 문장을 클릭하면 자막이 바로 들어갑니다.',
      '영상 컷은 <strong>0.5x~2.0x 배속</strong>, <strong>✂️ 분할</strong>, <strong>❄️ 정지컷</strong>, <strong>🔇 무음컷</strong>, <strong>🎨 색감 필터</strong>로 1초 만에 꾸밀 수 있어요.',
    ],
  },
  {
    title: '4단계. 완성 영상 저장하기 & 내 컴퓨터에서 파일 찾기',
    svg: `<svg viewBox="0 0 680 250" xmlns="http://www.w3.org/2000/svg">
      <rect width="680" height="250" fill="#14161e"/>
      <rect x="24" y="24" width="632" height="56" rx="12" fill="#1e222e" stroke="#363c4f"/>
      <text x="46" y="57" font-size="14" font-weight="900" fill="#f4d37d">CK CHALKIP 찰킵</text>
      <rect x="502" y="34" width="138" height="36" rx="9" fill="#f4d37d"/>
      <text x="571" y="57" text-anchor="middle" font-size="13" font-weight="900" fill="#14151a">내보내기 (9:16)</text>
      <circle cx="502" cy="34" r="14" fill="#22c55e" class="vguide-pulse"/>
      <text x="502" y="39" text-anchor="middle" font-size="13" font-weight="900" fill="#ffffff">1</text>

      <rect x="56" y="106" width="256" height="114" rx="14" fill="#1e222e" stroke="#f4d37d" stroke-width="1.8"/>
      <text x="184" y="142" text-anchor="middle" font-size="26">📂</text>
      <text x="184" y="170" text-anchor="middle" font-size="13.5" font-weight="800" fill="#ffffff">[다운로드 (Downloads)] 폴더</text>
      <text x="184" y="192" text-anchor="middle" font-size="11.5" fill="#b7c0d6">완성된 영상이 자동으로 저장됩니다</text>
      <circle cx="66" cy="116" r="14" fill="#f4d37d" class="vguide-pulse"/>
      <text x="66" y="121" text-anchor="middle" font-size="13" font-weight="900" fill="#14151a">2</text>

      <rect x="368" y="106" width="256" height="114" rx="14" fill="#1e222e" stroke="#363c4f"/>
      <text x="496" y="142" text-anchor="middle" font-size="26">⬇️</text>
      <text x="496" y="170" text-anchor="middle" font-size="13.5" font-weight="800" fill="#ffffff">브라우저 우측 상단 ↓ 아이콘</text>
      <text x="496" y="192" text-anchor="middle" font-size="11.5" fill="#b7c0d6">누르면 방금 만든 영상을 바로 재생!</text>
    </svg>`,
    steps: [
      '화면 오른쪽 맨 위의 <strong>[내보내기]</strong> 버튼을 누르면 고화질 영상으로 저장됩니다.',
      '저장이 끝나면 컴퓨터의 <strong>[다운로드]</strong> 폴더 또는 브라우저 오른쪽 위 <strong>↓ 아이콘</strong>에서 바로 확인하세요!',
    ],
  },
];

let vguideIdx = 0;
let vguideTimer = null;

function stopVguideAutoPlay() {
  if (vguideTimer) {
    clearInterval(vguideTimer);
    vguideTimer = null;
  }
  const btn = $('btnVguideAutoPlay');
  if (btn) btn.textContent = '▶ 영상처럼 자동 넘김';
}

function renderVisualGuideSlide(idx) {
  const safe = ((idx % VISUAL_GUIDE_SLIDES.length) + VISUAL_GUIDE_SLIDES.length) % VISUAL_GUIDE_SLIDES.length;
  vguideIdx = safe;
  const slide = VISUAL_GUIDE_SLIDES[safe];
  const stage = $('vguideStage');
  if (stage) {
    const stepsHtml = slide.steps
      .map((txt, i) => `<li><span class="vguide-num">${i + 1}</span><span>${txt}</span></li>`)
      .join('');
    stage.innerHTML = `
      <div class="vguide-visual-wrap">${slide.svg}</div>
      <div class="vguide-caption">
        <h3>${slide.title}</h3>
        <ol class="vguide-steps-ol">${stepsHtml}</ol>
      </div>
    `;
  }
  if ($('vguideCounter')) $('vguideCounter').textContent = `${safe + 1} / ${VISUAL_GUIDE_SLIDES.length} 단계`;
  document.querySelectorAll('#vguideStepTabs .vguide-step-tab').forEach((t) => {
    t.classList.toggle('active', Number(t.dataset.slide) === safe);
  });
  if ($('btnVguideNext')) {
    $('btnVguideNext').textContent = safe === VISUAL_GUIDE_SLIDES.length - 1 ? '완료 (닫기)' : '다음 그림 ▶';
  }
}

function openVisualGuideModal(startSlide = 0) {
  stopVguideAutoPlay();
  renderVisualGuideSlide(startSlide);
  $('helpFaqModal')?.classList.add('hidden');
  $('visualGuideModal')?.classList.remove('hidden');
}

$('btnOpenStep1Guide')?.addEventListener('click', () => openVisualGuideModal(0));
$('btnOpenVisualGuideBanner')?.addEventListener('click', () => openVisualGuideModal(0));
$('btnOpenVisualGuideFromFaq')?.addEventListener('click', () => openVisualGuideModal(0));
$('btnOpenFlowVisualGuide')?.addEventListener('click', () => openVisualGuideModal(1));
$('btnCloseVisualGuide')?.addEventListener('click', () => {
  stopVguideAutoPlay();
  $('visualGuideModal')?.classList.add('hidden');
});
$('btnVguidePrev')?.addEventListener('click', () => {
  stopVguideAutoPlay();
  renderVisualGuideSlide(vguideIdx - 1);
});
$('btnVguideNext')?.addEventListener('click', () => {
  stopVguideAutoPlay();
  if (vguideIdx === VISUAL_GUIDE_SLIDES.length - 1) {
    $('visualGuideModal')?.classList.add('hidden');
  } else {
    renderVisualGuideSlide(vguideIdx + 1);
  }
});
$('btnVguideAutoPlay')?.addEventListener('click', () => {
  if (vguideTimer) {
    stopVguideAutoPlay();
    return;
  }
  const btn = $('btnVguideAutoPlay');
  if (btn) btn.textContent = '⏸ 자동 넘김 멈추기';
  vguideTimer = setInterval(() => {
    renderVisualGuideSlide(vguideIdx + 1);
  }, 4500);
});
$('vguideStepTabs')?.addEventListener('click', (e) => {
  const tab = e.target.closest('.vguide-step-tab[data-slide]');
  if (!tab) return;
  stopVguideAutoPlay();
  renderVisualGuideSlide(Number(tab.dataset.slide));
});

// Live-sync Step 2 product/title typing into Right Inspector Auto Subtitle Recs & Flow Director!
$('prodName')?.addEventListener('input', () => {
  state.product.name = $('prodName').value;
  const sc = state.scenes.find((s) => s.id === state.selectedSceneId);
  if (sc) {
    autoSubRecState.aiCache.delete(sc.id);
    renderSceneAutoSubRecs(sc);
  }
  if (!$('sourcePaneFlow')?.classList.contains('hidden')) {
    flowDirectorState.userEditedPrompt = false;
    renderFlowDirector();
  }
});

if ($('aiConceptChips')) {
  $('aiConceptChips').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-concept]');
    if (!btn) return;
    if ($('aiImageStyleSelect') && btn.dataset.style) {
      $('aiImageStyleSelect').value = btn.dataset.style;
    }
    if ($('aiImageConceptInput')) {
      $('aiImageConceptInput').value = btn.dataset.concept || '';
      $('aiImageConceptInput').dataset.presetTitle = btn.dataset.title || '';
      $('aiImageConceptInput').focus();
    }
    if (btn.dataset.title) {
      state.product.name = btn.dataset.title;
      state.product.features = btn.dataset.concept || '';
      if ($('prodName')) $('prodName').value = btn.dataset.title;
      if ($('prodFeatures')) $('prodFeatures').value = btn.dataset.concept || '';
    }
    setAiGenStatus('', '');
    showToast(`🎨 [${btn.textContent}] 컨셉과 2단계 제목이 자동 입력되었습니다!`);
  });
}

// --- Hybrid AI Image & Avatar Generator (Paid Nano Banana 2.1/3 -> Automatic Zero-Key Free AI Fallback!) ---
async function generateAiImageForScene(scene, index, total) {
  const apiKey = (state.settings.geminiKey || '').trim();
  const topic = getTopicById(state.topicId);
  const artStyle = $('aiImageStyleSelect')?.value || 'realistic';
  const conceptPrompt = ($('aiImageConceptInput')?.value || '').trim();
  const prompt = buildSceneImagePrompt({
    topicName: topic?.name || '숏폼 영상',
    title: state.product.name || topic?.form?.defaultTitle || '숏폼 스토리',
    conceptPrompt,
    artStyle,
    scene,
    index,
    total,
    aspectRatio: state.design.aspectRatio || '9:16',
  });
  const res = await generateSmartAiImage({
    apiKey,
    prompt,
    concept: conceptPrompt || [scene?.headline, state.product.name].filter(Boolean).join(' '),
    artStyle,
    aspectRatio: state.design.aspectRatio || '9:16',
    seed: Math.floor(Math.random() * 900000 + 1000),
  });
  const img = await loadImageFromDataUrl(res.dataUrl);
  const asset = {
    id: `ai_nb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type: 'image',
    name: `AI_${artStyle}_컷${index + 1}.jpg`,
    dataUrl: res.dataUrl,
    img,
    width: img.naturalWidth || 1080,
    height: img.naturalHeight || 1920,
    isAiGenerated: true,
  };
  return { asset, modelUsed: res.modelUsed, usedFreeFallback: Boolean(res.usedFreeFallback) };
}

if ($('btnCopyPromptToGemini')) {
  $('btnCopyPromptToGemini').addEventListener('click', async () => {
    const rawConcept = ($('aiImageConceptInput')?.value || '').trim();
    if (!rawConcept) {
      setAiGenStatus(
        'error',
        '⚠️ 먼저 위 <strong>[어떤 그림·장면을 만들까요?]</strong> 칸에 만들고 싶은 그림을 직접 적거나, 예시 버튼(<code>카툰 고양이</code> 등)을 눌러주세요!'
      );
      $('aiImageConceptInput')?.focus();
      showToast('⚠️ [어떤 그림·장면을 만들까요?] 칸에 컨셉을 먼저 입력해 주세요!', 3500);
      return;
    }
    const styleLabel = $('aiImageStyleSelect')?.selectedOptions?.[0]?.textContent || '실사 사진';
    const desiredCount = Math.max(4, Math.min(6, Number($('aiImageCountSelect')?.value || 4)));
    const concept = rawConcept;
    const ratio = state.design.aspectRatio || '9:16';

    const presetTitle = ($('aiImageConceptInput')?.dataset?.presetTitle || '').trim();
    const cleanTitle =
      presetTitle && $('aiImageConceptInput')?.value?.trim() === rawConcept
        ? presetTitle
        : makeCleanKoreanTitle(rawConcept);
    state.product.name = cleanTitle;
    state.product.features = rawConcept;
    if ($('prodName')) $('prodName').value = cleanTitle;
    if ($('prodFeatures')) $('prodFeatures').value = rawConcept;

    const shotLines =
      desiredCount >= 6
        ? [
            `1장 (오프닝 전체 샷): "${concept}"의 전체 분위기가 한눈에 보이는 시선 강탈 오프닝 장면`,
            `2장 (핵심 미디엄 샷): "${concept}"의 주인공/핵심 대상이 또렷하게 드러나는 장면`,
            `3장 (스토리 전개 샷): "${concept}" 속 생동감 있는 행동·움직임이 느껴지는 장면`,
            `4장 (감성 클로즈업): "${concept}"의 표정·질감·디테일이 돋보이는 클로즈업 장면`,
            `5장 (하이라이트 샷): "${concept}"의 가장 인상적이고 빛나는 절정 장면`,
            `6장 (따뜻한 엔딩 샷): "${concept}"의 여운이 남는 깔끔한 마무리 장면`,
          ]
        : [
            `1장 (오프닝 전체 샷): "${concept}"의 전체 분위기가 한눈에 보이는 시선 강탈 오프닝 장면`,
            `2장 (핵심 미디엄 샷): "${concept}"의 주인공/핵심 대상이 또렷하게 드러나는 장면`,
            `3장 (감성 클로즈업): "${concept}"의 표정·질감·디테일이 돋보이는 클로즈업 장면`,
            `4장 (따뜻한 엔딩 샷): "${concept}"의 여운이 남는 깔끔한 마무리 장면`,
          ];

    const useAntiAi = $('chkAiImageAntiAi')?.checked !== false;
    const antiAiRuleLine = useAntiAi
      ? `- 자연 실사 디렉션 (AI 티 빼기): '8K', '완벽한 무결점 피부', '인위적 광택' 같은 과장 표현은 절대 배제하고, 35mm 필름 카메라로 실제 한국인 일상·공간을 촬영한 것처럼 자연스러운 피부 결·생활감 있는 옷 주름·부드러운 자연광으로 사실적으로 표현해줘.`
      : '';
    const promptPack = [
      `아래 컨셉과 그림체로 ${ratio} 숏폼 영상용 이미지 ${desiredCount}장을 1장씩 차례대로 생성해줘. (이미지 안에 글자·로고·워터마크는 절대 넣지 말 것!)`,
      `- 원하는 그림체: ${styleLabel}`,
      `- 핵심 컨셉: ${concept}`,
      antiAiRuleLine,
      ...shotLines,
    ].filter(Boolean).join('\n');

    const copied = await copyTextSafe(promptPack);
    window.open('https://gemini.google.com/app', '_blank', 'noopener,noreferrer');
    const escapedPreview = escapeHtmlText(promptPack);
    const escapedCleanTitle = escapeHtmlText(cleanTitle);
    setAiGenStatus(
      'success',
      `✅ <strong>[${escapedCleanTitle}] ${desiredCount}컷 프롬프트 ${copied ? '복사' : '생성'} + Gemini 열기 완료!</strong><br/>` +
        `① 열린 Gemini 창에서 <strong>무료 구글 로그인</strong> → ② <code>Ctrl+V</code> 붙여넣어 이미지 생성 → ③ 다운받은 이미지를 찰킵 화면에 끌어다 놓으세요!` +
        `<details style="margin-top:6px;"><summary style="cursor:pointer;font-weight:700;">📋 방금 복사된 프롬프트 확인하기</summary><pre style="white-space:pre-wrap;font-size:10.5px;margin:5px 0 0;padding:6px;border-radius:6px;background:rgba(0,0,0,0.06);max-height:140px;overflow:auto;">${escapedPreview}</pre></details>`
    );
    showToast(`📋 [${cleanTitle}] ${desiredCount}컷 프롬프트 복사 + Gemini 열기 완료!`, 5500);
  });
}

function setAiGenStatus(kind, html) {
  const box = $('aiGenStatusBox');
  if (!box) return;
  if (!kind) {
    box.className = 'ai-gen-status-box hidden';
    box.innerHTML = '';
    return;
  }
  box.className = `ai-gen-status-box is-${kind}`;
  box.innerHTML = html;
}

function makeCleanKoreanTitle(conceptText) {
  const cleaned = String(conceptText || '')
    .replace(/^(귀여운|따뜻한|감성적인|세련된|예쁜)\s+(카툰|웹툰|수채화|동화|픽사\s*3D|3D\s*애니메이션)\s*(형식의|스타일의|스타일로\s*그린|풍의)?\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '나만의 AI 영상';
  if (cleaned.length <= 20) return cleaned;
  // Break cleanly at the last space before 20 chars — NEVER chop mid-word!
  const cut = cleaned.slice(0, 20);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace >= 6 ? cut.slice(0, lastSpace) : cut).replace(/[이가은는을를의로에,]+$/, '').trim() || '나만의 AI 영상';
}

if ($('btnAiGenAllScenes')) {
  $('btnAiGenAllScenes').addEventListener('click', async () => {
    const conceptText = ($('aiImageConceptInput')?.value || '').trim();
    const desiredCount = Math.max(1, Math.min(6, Number($('aiImageCountSelect')?.value || 4)));

    if (!conceptText) {
      setAiGenStatus('error', '⚠️ 위 <strong>[어떤 그림·장면을 만들까요?]</strong> 칸에 컨셉을 적거나 예시 버튼을 눌러주세요.');
      $('aiImageConceptInput')?.focus();
      return;
    }

    // Populate clean, non-truncated Step 2 title & full memo so Step 2 -> Step 3 flows naturally!
    if (conceptText) {
      const presetTitle = ($('aiImageConceptInput')?.dataset?.presetTitle || '').trim();
      const cleanTitle =
        presetTitle && $('aiImageConceptInput')?.value?.trim() === conceptText
          ? presetTitle
          : makeCleanKoreanTitle(conceptText);
      state.product.name = cleanTitle;
      state.product.features = conceptText;
      if ($('prodName')) $('prodName').value = cleanTitle;
      if ($('prodFeatures')) $('prodFeatures').value = conceptText;
    }

    while (state.scenes.length < desiredCount) {
      const idx = state.scenes.length;
      state.scenes.push({
        id: `sc_ai_${Date.now()}_${idx}`,
        role: idx === 0 ? 'hook' : idx === desiredCount - 1 ? 'cta' : 'feature',
        duration: Number(state.design.multiAnglePace) || 2.5,
        badge: '',
        headline: idx === 0 ? `[${state.product.name || '나만의 AI 스토리'}]` : '',
        subtext: '',
        narration: '',
        motion: idx % 2 === 0 ? 'slow-dolly-in' : 'pan-right',
        sfx: 'none',
        transition: 'inherit',
        impactEffect: 'none',
        assetId: null,
      });
    }

    const targets = state.scenes.slice(0, desiredCount);
    const btn = $('btnAiGenAllScenes');
    const origText = btn.textContent;
    btn.disabled = true;
    pushHistory('AI 컨셉 이미지 생성');
    let okCount = 0;
    let lastModel = '';
    let usedFreeMode = false;
    setAiGenStatus('loading', '⏳ <strong>AI가 이미지를 그리는 중입니다…</strong> (약 5~10초 소요 · 잠시만 기다려 주세요)');
    try {
      const replaceDemo = state.isDemoMode;
      if (replaceDemo) {
        state.assets = [];
        state.isDemoMode = false;
      }
      const multiAngleMotions = ['slow-dolly-in', 'zoom-in', 'pan-right', 'zoom-out', 'pan-left', 'slow-dolly-in'];
      const multiAngleScales = [1.0, 1.18, 1.24, 1.05, 1.15, 1.0];

      for (let i = 0; i < targets.length; i++) {
        btn.textContent = i === 0 ? '🎨 AI 이미지 그리는 중…' : `AI 이미지 생성 중 (${i + 1}/${targets.length})…`;
        if (i > 0) {
          setAiGenStatus('loading', `⏳ <strong>나노바나나 AI 생성 중 (${i + 1} / ${targets.length}장)…</strong>`);
        }
        const generated = await generateAiImageForScene(targets[i], i, targets.length);
        if (!generated) break;
        state.assets.push(generated.asset);
        targets[i].assetId = generated.asset.id;
        lastModel = generated.modelUsed;
        okCount++;

        if (generated.usedFreeFallback) {
          usedFreeMode = true;
          for (let j = 0; j < targets.length; j++) {
            targets[j].assetId = generated.asset.id;
            targets[j].motion = multiAngleMotions[j % multiAngleMotions.length];
            targets[j].mediaScale = multiAngleScales[j % multiAngleScales.length];
          }
          renderAssetList();
          renderSceneTimeline();
          renderSceneInspector();
          drawCurrent();
          break;
        }

        renderAssetList();
        renderSceneTimeline();
        renderSceneInspector();
        drawCurrent();
      }
      if (okCount > 0) {
        state._hasUserEdits = true;
        scheduleAutoSave();
        const doneMsg = usedFreeMode
          ? `✅ <strong>AI 이미지 생성 완료!</strong> 아래 컷 목록과 중앙 화면에 자동 배치됐습니다.<br/>👉 <strong>2단계 제목</strong>을 확인한 뒤 맨 아래 <strong>[3단계 원클릭 자동 완성]</strong>을 눌러주세요!`
          : `✅ <strong>나노바나나(${escapeHtmlText(lastModel)}) ${okCount}장 생성 완료!</strong><br/>👉 <strong>2단계 제목</strong> 확인 후 <strong>[3단계 원클릭 자동 완성]</strong>을 눌러 마무리하세요!`;
        setAiGenStatus('success', doneMsg);
        showToast('✨ AI 이미지 생성 완료! 중앙 화면과 아래 컷 목록을 확인해 보세요.', 4800);
        $('assetList')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    } catch (err) {
      setAiGenStatus('error', `⚠️ <strong>생성 대기/오류:</strong> ${escapeHtmlText(err.message)}`);
      showToast(`AI 이미지 생성 안내: ${err.message}`, 5500);
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
    }
  });
}

if ($('btnAiGenCurrentScene')) {
  $('btnAiGenCurrentScene').addEventListener('click', async () => {
    const idx = state.scenes.findIndex((s) => s.id === state.selectedSceneId);
    const scene = idx >= 0 ? state.scenes[idx] : state.scenes[0];
    if (!scene) {
      showToast('먼저 편집할 컷을 선택해 주세요!');
      return;
    }
    const btn = $('btnAiGenCurrentScene');
    const origText = btn.textContent;
    btn.disabled = true;
    btn.textContent = '그리는 중…';
    try {
      pushHistory('현재 컷 AI 이미지 생성');
      const generated = await generateAiImageForScene(scene, Math.max(0, idx), state.scenes.length);
      if (generated) {
        if (state.isDemoMode) {
          state.isDemoMode = false;
        }
        state.assets.push(generated.asset);
        scene.assetId = generated.asset.id;
        state._hasUserEdits = true;
        renderAssetList();
        renderSceneTimeline();
        renderSceneInspector();
        drawCurrent();
        scheduleAutoSave();
        showToast(`✨ 현재 컷 AI 이미지 생성 완료! (${generated.modelUsed})`, 4200);
      }
    } catch (err) {
      showToast(`AI 이미지 생성 안내: ${err.message}`, 5500);
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
    }
  });
}

if ($('btnAiGenAvatar')) {
  $('btnAiGenAvatar').addEventListener('click', async () => {
    const apiKey = (state.settings.geminiKey || '').trim();
    const btn = $('btnAiGenAvatar');
    const origText = btn.textContent;
    btn.disabled = true;
    btn.textContent = '그리는 중…';
    try {
      const styleKey = $('avatarAiStyle')?.value || '3d-creator';
      const customPrompt = $('avatarAiPrompt')?.value || '';
      const prompt = buildAvatarImagePrompt({ styleKey, customPrompt });
      const avatarStyleMap = {
        '3d-creator': '3d-pixar',
        'real-host': 'realistic',
        'cute-mascot': 'cute-cartoon',
        'luxury-brand': 'cinematic',
      };
      showToast('🎨 AI가 원형 말하는 아바타를 그리고 있습니다… (약 5~10초)', 3800);
      const res = await generateSmartAiImage({
        apiKey,
        prompt,
        concept: `${customPrompt || '친근한 스튜디오 호스트 캐릭터 얼굴 프로필'}`,
        artStyle: avatarStyleMap[styleKey] || '3d-pixar',
        aspectRatio: '1:1',
      });
      const img = await loadImageFromDataUrl(res.dataUrl);
      pushHistory('나노바나나 AI 아바타 생성');
      state.avatarPip.enabled = true;
      state.avatarPip.mode = 'talking-avatar';
      state.avatarPip.idleImageDataUrl = res.dataUrl;
      state.avatarPip._idleImg = img;
      if ($('avatarUploadStatus')) {
        $('avatarUploadStatus').textContent = `✨ AI 아바타 적용 완료 (${res.modelUsed})`;
      }
      syncAvatarPipUiFromState();
      renderSceneTimeline();
      drawCurrent();
      scheduleAutoSave();
      showToast(`✨ 나노바나나 AI 아바타가 캔버스에 적용되었습니다!`, 4200);
    } catch (err) {
      showToast(`AI 아바타 생성 실패: ${err.message}`, 4800);
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
    }
  });
}

// --- v2.4: 100-Tester & Senior/Mobile/CS-Zero Enhancements ---
const LARGE_TEXT_STORAGE_KEY = 'ai_shortform_large_text_v1';
const PROJECT_VAULT_STORAGE_KEY = 'ai_shortform_project_vault_v1';

function applyLargeTextMode(enabled, persist = true) {
  document.documentElement.classList.toggle('large-text-mode', Boolean(enabled));
  const btn = $('btnLargeTextToggle');
  if (btn) {
    btn.classList.toggle('active', Boolean(enabled));
    btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    btn.textContent = enabled ? '가- 기본글씨' : '가+';
  }
  if (persist) {
    try { localStorage.setItem(LARGE_TEXT_STORAGE_KEY, enabled ? '1' : '0'); } catch {}
  }
  setTimeout(() => resizeStageFrame(), 50);
}

try {
  if (localStorage.getItem(LARGE_TEXT_STORAGE_KEY) === '1') {
    applyLargeTextMode(true, false);
  }
} catch {}

if ($('btnLargeTextToggle')) {
  $('btnLargeTextToggle').addEventListener('click', () => {
    const next = !document.documentElement.classList.contains('large-text-mode');
    applyLargeTextMode(next, true);
    showToast(next ? '🔍 큰 글씨 모드가 켜졌습니다! (어르신·편안한 가독성)' : '기본 글씨 크기로 돌아왔습니다.');
  });
}

// 5-Second Self-Service Help & FAQ Modal
if ($('btnOpenHelpFaq')) {
  $('btnOpenHelpFaq').addEventListener('click', () => $('helpFaqModal')?.classList.remove('hidden'));
}
['btnCloseHelpFaq', 'btnCloseHelpFaqFooter'].forEach((id) => {
  if ($(id)) $(id).addEventListener('click', () => $('helpFaqModal')?.classList.add('hidden'));
});

// Export Completion Friendly Guide Modal + Instant Re-Download
function openExportDoneModal(result) {
  const modal = $('exportDoneModal');
  if (!modal || !result) return;
  if ($('exportDoneFileInfo')) {
    const spdText =
      result.speed != null && Number.isFinite(result.durationSec)
        ? `<div><strong>최종 배속 · 길이:</strong> ⚡ ${Number(result.speed).toFixed(1)}x · <strong>${formatDurationKorean(result.durationSec)}</strong>${result.baseDurationSec ? ` (원본 ${formatDurationKorean(result.baseDurationSec)})` : ''}</div>`
        : '';
    $('exportDoneFileInfo').innerHTML = `
      <div><strong>저장 파일명:</strong> <span class="export-done-filename"></span></div>
      <div><strong>해상도 · 용량:</strong> ${Number(result.width) || 0} × ${Number(result.height) || 0} (${Number(result.fps) || 30} FPS) · <strong>${escapeHtmlText(result.sizeMB)} MB</strong></div>
      ${spdText}
    `;
    const fnSpan = $('exportDoneFileInfo').querySelector('.export-done-filename');
    if (fnSpan) fnSpan.textContent = String(result.filename || '');
  }
  const fmtTip = $('exportDoneFormatTip');
  if (fmtTip) {
    if (result.ext === 'webm') {
      fmtTip.classList.remove('hidden');
      fmtTip.innerHTML = `
        <strong>💡 아이폰·카카오톡 전송 팁 (.webm 파일)</strong>
        <p>현재 브라우저 코덱 정책상 <code>.webm</code> 고화질 포맷으로 저장되었습니다. 유튜브·PC 재생은 바로 가능하며, 아이폰 카톡 전송 시에는 무료 온라인 변환기(cloudconvert 등)나 최신 Chrome/Safari MP4 환경에서 바로 MP4로 뽑으실 수 있습니다.</p>
      `;
    } else {
      fmtTip.classList.add('hidden');
    }
  }
  modal.classList.remove('hidden');
}

['btnCloseExportDone', 'btnCloseExportDoneFooter'].forEach((id) => {
  if ($(id)) $(id).addEventListener('click', () => $('exportDoneModal')?.classList.add('hidden'));
});
if ($('btnRedownloadLastExport')) {
  $('btnRedownloadLastExport').addEventListener('click', () => {
    const last = window.__lastExportResult;
    if (!last || !last.blob) {
      showToast('다시 다운로드할 최근 렌더링 파일이 없습니다.');
      return;
    }
    const url = URL.createObjectURL(last.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = last.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    showToast(`💾 ${last.filename} 다시 다운로드했습니다!`);
  });
}
if ($('btnCopyCaptionFromDone')) {
  $('btnCopyCaptionFromDone').addEventListener('click', async () => {
    const text = `${$('igCaption')?.value || state.caption || ''}\n\n${$('igHashtags')?.value || state.hashtags || ''}`.trim();
    if (!text) {
      showToast('복사할 본문·해시태그가 비어 있습니다.');
      return;
    }
    await copyTextSafe(text);
    showToast('📋 인스타·쇼츠 본문과 해시태그가 복사되었습니다!');
  });
}

// 1-Click Word Highlight ([대괄호] wrapper without typing brackets!) + Emoji Bar
if ($('btnHighlightSelection')) {
  $('btnHighlightSelection').addEventListener('click', () => {
    const ta = $('sceneHeadline');
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!ta || !scene) return;
    const val = ta.value || '';
    if (!val.trim()) {
      showToast('먼저 메인 자막에 글자를 입력한 뒤 강조할 단어를 드래그해 주세요!');
      ta.focus();
      return;
    }
    pushHistory('자막 단어 강조 색칠');
    let start = ta.selectionStart ?? 0;
    let end = ta.selectionEnd ?? 0;
    let nextVal = val;
    if (end > start) {
      const sel = val.slice(start, end);
      const toggled = /^\[.*\]$/.test(sel) ? sel.slice(1, -1) : `[${sel.replace(/\[|\]/g, '')}]`;
      nextVal = val.slice(0, start) + toggled + val.slice(end);
    } else {
      // No selection: toggle highlight around the last word on the current line!
      const trimmed = val.trimEnd();
      const m = trimmed.match(/(\[[^\]]+\]|\S+)$/);
      if (m) {
        const word = m[1];
        const toggled = /^\[.*\]$/.test(word) ? word.slice(1, -1) : `[${word}]`;
        nextVal = trimmed.slice(0, trimmed.length - word.length) + toggled;
      }
    }
    ta.value = nextVal;
    syncActiveCueFromHeadline(scene, nextVal);
    state._hasUserEdits = true;
    renderSceneTimeline();
    drawCurrent();
    scheduleAutoSave();
    showToast('✨ 자막 강조 색상이 적용되었습니다!');
  });
}

if ($('quickEmojiBar')) {
  $('quickEmojiBar').addEventListener('click', (e) => {
    const chip = e.target.closest('.emoji-chip');
    if (!chip) return;
    const emoji = chip.dataset.emoji || '';
    const ta = $('sceneHeadline');
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!ta || !scene || !emoji) return;
    pushHistory('이모티콘 삽입');
    if (scene.hideSubtitle) scene.hideSubtitle = false;
    const pos = ta.selectionStart ?? ta.value.length;
    const end = ta.selectionEnd ?? pos;
    ta.value = ta.value.slice(0, pos) + emoji + ta.value.slice(end);
    syncActiveCueFromHeadline(scene, ta.value);
    state._hasUserEdits = true;
    ta.focus();
    const caret = pos + emoji.length;
    try { ta.setSelectionRange(caret, caret); } catch {}
    renderSceneTimeline();
    renderSceneInspector();
    drawCurrent();
    scheduleAutoSave();
  });
}

// Double-clicking on canvas subtitle jumps directly to #sceneHeadline for instant typing!
if ($('canvasInteractLayer')) {
  $('canvasInteractLayer').addEventListener('dblclick', () => {
    if ($('sceneHeadline')) {
      $('sceneHeadline').focus();
      $('sceneHeadline').select();
      showToast('✏️ 우측 자막 입력창으로 바로 이동했습니다!');
    }
  });
}

// Bulk All-Scenes Subtitle Notepad Modal
function openBulkSubtitleModal() {
  if (!state.scenes.length) {
    showToast('먼저 수정할 컷을 만들어 주세요!');
    return;
  }
  const list = $('bulkSubtitleList');
  if (!list) return;
  list.innerHTML = '';
  state.scenes.forEach((sc, idx) => {
    const row = document.createElement('div');
    row.className = 'bulk-sub-row';
    row.dataset.sceneId = sc.id;
    row.innerHTML = `
      <div class="bulk-sub-head">
        <span>컷 #${idx + 1} (${Number(sc.duration || 2.5).toFixed(1)}초)</span>
        <span>${sc.hideSubtitle ? '자막 숨김 상태' : '표시 중'}</span>
      </div>
      <textarea class="bulk-headline-in" rows="2" placeholder="메인 자막 (강조 단어는 [대괄호])"></textarea>
      <input type="text" class="bulk-subtext-in" placeholder="보조 자막 (선택)" />
    `;
    row.querySelector('.bulk-headline-in').value = sc.headline || '';
    row.querySelector('.bulk-subtext-in').value = sc.subtext || '';
    list.appendChild(row);
  });
  $('bulkSubtitleModal')?.classList.remove('hidden');
}

if ($('btnOpenBulkSubModal')) {
  $('btnOpenBulkSubModal').addEventListener('click', openBulkSubtitleModal);
}
['btnCloseBulkSubModal', 'btnCancelBulkSub'].forEach((id) => {
  if ($(id)) $(id).addEventListener('click', () => $('bulkSubtitleModal')?.classList.add('hidden'));
});
if ($('btnApplyBulkSubtitles')) {
  $('btnApplyBulkSubtitles').addEventListener('click', () => {
    const rows = document.querySelectorAll('#bulkSubtitleList .bulk-sub-row');
    if (!rows.length) return;
    pushHistory('전체 컷 자막 일괄 수정');
    rows.forEach((row) => {
      const sc = state.scenes.find((s) => s.id === row.dataset.sceneId);
      if (!sc) return;
      const hl = row.querySelector('.bulk-headline-in')?.value ?? '';
      const st = row.querySelector('.bulk-subtext-in')?.value ?? '';
      sc.headline = hl;
      sc.subtext = st;
      if (hl.trim() || st.trim()) sc.hideSubtitle = false;
    });
    state._hasUserEdits = true;
    $('bulkSubtitleModal')?.classList.add('hidden');
    renderSceneTimeline();
    renderSceneInspector();
    drawCurrent();
    scheduleAutoSave();
    showToast(`📝 전체 ${rows.length}개 컷 자막이 한 번에 반영되었습니다!`);
  });
}

// Bottom Touch-Friendly Reorder Buttons & 1-Click Tempo Unifier
if ($('btnMoveSceneLeftBottom')) {
  $('btnMoveSceneLeftBottom').addEventListener('click', () => moveSelectedScene(-1));
}
if ($('btnMoveSceneRightBottom')) {
  $('btnMoveSceneRightBottom').addEventListener('click', () => moveSelectedScene(1));
}
if ($('quickTempoSelect')) {
  $('quickTempoSelect').addEventListener('change', (e) => {
    const sec = Number(e.target.value);
    e.target.value = '';
    if (!Number.isFinite(sec) || sec < 0.3 || !state.scenes.length) return;
    pushHistory(`전체 사진 컷 속도 ${sec}초 통일`);
    let count = 0;
    state.scenes.forEach((sc) => {
      const asset = state.assets.find((a) => a.id === sc.assetId);
      if (asset?.type !== 'video') {
        sc.duration = sec;
        count++;
      }
    });
    state.design.multiAnglePace = String(sec);
    state._hasUserEdits = true;
    renderSceneTimeline();
    renderSceneInspector();
    drawCurrent();
    scheduleAutoSave();
    showToast(
      count > 0
        ? `⏱️ 사진 컷 ${count}개의 넘어가는 속도를 ${sec}초로 한 번에 맞췄습니다!`
        : '영상 클립은 원본 길이가 유지됩니다 (우측 길이 칸 또는 앞뒤 자르기 사용).'
    );
  });
}

// Quick Playhead Video Trim ([여기서 시작 / 여기서 끝]) & 90° Rotation
function quickTrimCurrentVideoAtPlayhead(mode) {
  const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
  if (!scene) return;
  const asset = state.assets.find((a) => a.id === scene.assetId);
  if (!asset || asset.type !== 'video') {
    showToast('영상(MP4/MOV) 컷에서만 앞뒤 구간 자르기가 가능합니다.');
    return;
  }
  const info = getSceneAtTime(state.scenes, state.playback.currentTime);
  const localT = info && info.scene.id === scene.id ? info.localTime : 0;
  const vidDur = Math.max(0.4, Number(asset.duration) || Number(scene.clipEnd) || 5);
  const curStart = Number(scene.clipStart) || 0;
  const curEnd = Number(scene.clipEnd) > curStart ? Number(scene.clipEnd) : vidDur;
  const playheadClipTime = Math.min(vidDur, Math.max(0, curStart + localT));

  if (mode === 'in') {
    if (playheadClipTime >= curEnd - 0.3 || localT < 0.08) {
      showToast('자르고 싶은 장면까지 재생 막대를 조금 이동한 뒤 [여기서 시작]을 눌러주세요!');
      return;
    }
    pushHistory('영상 앞부분 자르기');
    scene.clipStart = Number(playheadClipTime.toFixed(2));
    scene.duration = Number(Math.max(0.3, curEnd - scene.clipStart).toFixed(2));
  } else {
    if (playheadClipTime <= curStart + 0.3) {
      showToast('끝내고 싶은 장면까지 재생 막대를 이동한 뒤 [여기서 끝]을 눌러주세요!');
      return;
    }
    pushHistory('영상 뒷부분 자르기');
    scene.clipEnd = Number(playheadClipTime.toFixed(2));
    scene.duration = Number(Math.max(0.3, scene.clipEnd - curStart).toFixed(2));
  }
  state._hasUserEdits = true;
  renderSceneTimeline();
  renderSceneInspector();
  drawCurrent();
  scheduleAutoSave();
  showToast(mode === 'in' ? '✂️ 현재 장면부터 시작하도록 앞부분을 잘랐습니다!' : '✂️ 현재 장면에서 끝나도록 뒷부분을 잘랐습니다!', 5000, {
    label: '되돌리기',
    onClick: undoHistory,
  });
}

if ($('btnSetClipInHere')) {
  $('btnSetClipInHere').addEventListener('click', () => quickTrimCurrentVideoAtPlayhead('in'));
}
if ($('btnSetClipOutHere')) {
  $('btnSetClipOutHere').addEventListener('click', () => quickTrimCurrentVideoAtPlayhead('out'));
}

if ($('btnRotateScene90')) {
  $('btnRotateScene90').addEventListener('click', () => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (!scene) return;
    pushHistory('화면 90° 회전');
    scene.rotation = (((Number(scene.rotation) || 0) + 90) % 360);
    state._hasUserEdits = true;
    renderSceneInspector();
    drawCurrent();
    scheduleAutoSave();
    showToast(`↻ 이 컷을 ${scene.rotation}° 회전했습니다!`);
  });
}
if ($('btnResetSceneTransform')) {
  $('btnResetSceneTransform').addEventListener('click', () => {
    const scene = state.scenes.find((s) => s.id === state.selectedSceneId);
    if (scene && scene.rotation) {
      scene.rotation = 0;
      drawCurrent();
    }
  });
}

// 5-Slot Browser Project Vault (Switch between up to 5 videos effortlessly!)
function loadVaultSlots() {
  try {
    const raw = localStorage.getItem(PROJECT_VAULT_STORAGE_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function saveVaultSlots(slots) {
  try {
    localStorage.setItem(PROJECT_VAULT_STORAGE_KEY, JSON.stringify(slots.slice(0, 5)));
    return true;
  } catch {
    showToast('브라우저 저장 공간이 가득 차서 사진 원본 대신 가벼운 프로젝트 파일(.json) 저장을 권장합니다.', 5000);
    return false;
  }
}

async function renderVaultModalList() {
  const autoGrid = $('workspaceAutoSaveList');
  const savedGrid = $('projectVaultList');
  const countPill = $('workspaceSavedCount');
  if (!savedGrid) return;

  // Migrate any legacy 5-slot localStorage projects into IndexedDB automatically
  const legacySlots = loadVaultSlots();
  if (legacySlots.length > 0) {
    for (const ls of legacySlots) {
      if (ls?.id && ls?.payload) {
        const existing = await getWorkspaceProjectRecord(ls.id);
        if (!existing) {
          await saveWorkspaceProjectRecord({
            id: ls.id,
            title: ls.title || '보관된 작업',
            isAutoSave: false,
            savedAt: ls.savedAt || Date.now(),
            cutCount: Array.isArray(ls.payload?.scenes) ? ls.payload.scenes.length : 0,
            photoCount: (ls.payload?.assets || []).filter((a) => a.type !== 'video').length,
            videoCount: (ls.payload?.assets || []).filter((a) => a.type === 'video').length,
            thumbDataUrl: '',
            payload: ls.payload,
          });
        }
      }
    }
  }

  const allRecords = await listWorkspaceProjects();
  const autoSaves = allRecords.filter((r) => r.isAutoSave || String(r.id).startsWith('autosave_'));
  const savedProjects = allRecords.filter((r) => !r.isAutoSave && !String(r.id).startsWith('autosave_'));

  if (countPill) countPill.textContent = `${savedProjects.length}개`;

  const buildCardEl = (rec, isAuto = false) => {
    const card = document.createElement('div');
    card.className = `ws-project-card${isAuto ? ' is-autosave' : ''}`;
    const dateStr = new Date(rec.savedAt || Date.now()).toLocaleString('ko-KR', {
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    const cuts = rec.cutCount ?? (Array.isArray(rec.payload?.scenes) ? rec.payload.scenes.length : 0);
    const pCnt = rec.photoCount ?? (rec.payload?.assets || []).filter((a) => a.type !== 'video').length;
    const vCnt = rec.videoCount ?? (rec.payload?.assets || []).filter((a) => a.type === 'video').length;
    const mediaLabel = [pCnt ? `사진 ${pCnt}` : '', vCnt ? `영상 ${vCnt}` : ''].filter(Boolean).join(' · ') || '소재 보존';
    const safeTitle = escapeCaptureHtml(rec.title || '이름 없는 작업');
    const safeThumbUrl = sanitizeImageUrl(rec.thumbDataUrl);
    const badgeLabel = isAuto
      ? rec.id === 'autosave_current'
        ? '🟢 최신 자동 임시저장'
        : '🕒 이전 시점 자동백업'
      : escapeCaptureHtml(rec.topicName || '내 작업물');

    card.innerHTML = `
      <div class="ws-card-thumb">
        ${safeThumbUrl ? '' : `<div class="ws-card-thumb-placeholder">🎬 ${cuts}컷 프로젝트</div>`}
        <span class="ws-card-badge">${badgeLabel}</span>
        <span class="ws-card-media-pill">${mediaLabel} · ${cuts}컷</span>
      </div>
      <div class="ws-card-body">
        <div class="ws-card-title">${safeTitle}</div>
        <div class="ws-card-meta">${dateStr} 저장${rec.durationSec ? ` · 총 ${rec.durationSec}초` : ''}</div>
        <div class="ws-card-actions">
          <button type="button" class="btn btn-primary btn-xs ws-open-btn">${isAuto ? '♻️ 이어서 편집' : '📂 열기'}</button>
          ${isAuto ? '' : '<button type="button" class="btn btn-outline btn-xs ws-overwrite-btn" style="flex:0 0 auto;" title="현재 화면 내용으로 덮어쓰기">갱신</button>'}
          <button type="button" class="btn btn-ghost btn-xs ws-del-btn" style="flex:0 0 auto;" title="삭제">✕</button>
        </div>
      </div>
    `;
    if (safeThumbUrl) {
      const thumbWrap = card.querySelector('.ws-card-thumb');
      if (thumbWrap) {
        const thumbImg = document.createElement('img');
        thumbImg.src = safeThumbUrl;
        thumbImg.alt = String(rec.title || '이름 없는 작업');
        thumbWrap.prepend(thumbImg);
      }
    }

    card.querySelector('.ws-open-btn')?.addEventListener('click', async () => {
      pushHistory('워크스페이스 작업 열기 전');
      const res = await restoreProjectFromData(rec.payload);
      $('projectVaultModal')?.classList.add('hidden');
      $('autoSaveRestoreBanner')?.classList.add('hidden');
      $('topicWizardModal')?.classList.add('hidden');
      showToast(`📂 [${rec.title}] 사진·동영상 원본과 자막(${res.sceneCount}컷)을 그대로 불러왔습니다!`, 4200);
    });

    card.querySelector('.ws-overwrite-btn')?.addEventListener('click', async () => {
      await ensureAllAssetsPersistedInIdb();
      const payload = buildSerializableProjectPayload({ stripHeavyInlineMedia: true });
      await saveWorkspaceProjectRecord({
        ...rec,
        savedAt: Date.now(),
        cutCount: state.scenes.length,
        photoCount: state.assets.filter((a) => a.type !== 'video').length,
        videoCount: state.assets.filter((a) => a.type === 'video').length,
        durationSec: Number(getTotalDuration(state.scenes).toFixed(1)),
        thumbDataUrl: captureCompactStageThumb() || rec.thumbDataUrl,
        payload,
      });
      await renderVaultModalList();
      showToast(`💾 [${rec.title}] 카드에 현재 작업 내용을 덮어써서 업데이트했습니다!`);
    });

    card.querySelector('.ws-del-btn')?.addEventListener('click', async () => {
      await deleteWorkspaceProjectRecord(rec.id);
      const filteredLegacy = loadVaultSlots().filter((s) => s.id !== rec.id);
      try { localStorage.setItem(PROJECT_VAULT_STORAGE_KEY, JSON.stringify(filteredLegacy)); } catch {}
      if (rec.id === 'autosave_current') {
        try { localStorage.removeItem(AUTOSAVE_STORAGE_KEY); } catch {}
        $('autoSaveRestoreBanner')?.classList.add('hidden');
      }
      await renderVaultModalList();
      showToast('선택한 작업 카드를 워크스페이스에서 삭제했습니다.');
    });

    return card;
  };

  if (autoGrid) {
    autoGrid.innerHTML = '';
    if (!autoSaves.length) {
      autoGrid.innerHTML = '<div class="wave-hint">사진·영상을 올리거나 자막을 수정하면 실시간 자동 임시저장 카드가 여기에 즉시 생성됩니다.</div>';
    } else {
      autoSaves.forEach((rec) => autoGrid.appendChild(buildCardEl(rec, true)));
    }
  }

  savedGrid.innerHTML = '';
  if (!savedProjects.length) {
    savedGrid.innerHTML = '<div class="wave-hint">위에서 작업물 이름을 입력하고 [💾 현재 작업 새 카드로 저장]을 누르면 미리캔버스처럼 카드별로 영구 보관됩니다.</div>';
  } else {
    savedProjects.forEach((rec) => savedGrid.appendChild(buildCardEl(rec, false)));
  }
}

async function openWorkspaceGalleryModal() {
  document.querySelectorAll('.topbar-dropdown').forEach((d) => d.classList.add('hidden'));
  if ((!state.isDemoMode || state._hasUserEdits) && (state.scenes.length || state.assets.length)) {
    await flushWorkspaceAutoSaveNow();
  }
  if ($('vaultSlotNameInput')) {
    $('vaultSlotNameInput').value = state.product.name || getTopicById(state.topicId)?.shortName || '내 영상 작업';
  }
  await renderVaultModalList();
  $('projectVaultModal')?.classList.remove('hidden');
}

['btnOpenProjectVault', 'btnOpenWorkspaceTop', 'btnAutoSavePill'].forEach((id) => {
  if ($(id)) $(id).addEventListener('click', openWorkspaceGalleryModal);
});
['btnCloseVaultModal', 'btnCloseVaultFooter'].forEach((id) => {
  if ($(id)) $(id).addEventListener('click', () => $('projectVaultModal')?.classList.add('hidden'));
});
if ($('btnSaveToVault')) {
  $('btnSaveToVault').addEventListener('click', async () => {
    const title = ($('vaultSlotNameInput')?.value || '').trim() || state.product.name || '내 영상 작업';
    await ensureAllAssetsPersistedInIdb();
    const payload = buildSerializableProjectPayload({ stripHeavyInlineMedia: true });
    const topic = getTopicById(state.topicId);
    const ok = await saveWorkspaceProjectRecord({
      id: `ws_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title,
      isAutoSave: false,
      savedAt: Date.now(),
      cutCount: state.scenes.length,
      photoCount: state.assets.filter((a) => a.type !== 'video').length,
      videoCount: state.assets.filter((a) => a.type === 'video').length,
      durationSec: Number(getTotalDuration(state.scenes).toFixed(1)),
      topicId: state.topicId,
      topicName: topic?.shortName || '프로젝트',
      thumbDataUrl: captureCompactStageThumb(),
      payload,
    });
    if (ok) {
      await renderVaultModalList();
      showToast(`💾 [${title}] 작업물이 사진·영상 원본과 함께 내 워크스페이스에 저장되었습니다!`, 4000);
    }
  });
}

// Flush any pending Auto-Save immediately on refresh/close; only show browser leave-confirm during active MP4 render
window.addEventListener('pagehide', () => {
  if (autoSaveTimer) {
    clearTimeout(autoSaveTimer);
    autoSaveTimer = null;
    flushWorkspaceAutoSaveNow();
  }
});
window.addEventListener('beforeunload', (e) => {
  if (autoSaveTimer) {
    clearTimeout(autoSaveTimer);
    autoSaveTimer = null;
    flushWorkspaceAutoSaveNow();
  }
  if (state.isExporting) {
    e.preventDefault();
    e.returnValue = '';
  }
});

// Interactive Free vs PRO Visual Stage & Hover/Click Plan Selector
const LICENSE_PLAN_VISUALS = {
  free: {
    col: 'free',
    res: '720p HD · 30fps',
    tag: '무료 기본 출력',
    mockSub: '초간단·전체 도구 + AI 연동 무료!',
    mockWm: '✦ CHALKIP · 찰킵 (미니 워터마크)',
    eyebrow: '🆓 가입·결제 없이 0원 시작',
    title: '무료판 — 기본 영상 편집·AI 이미지/영상 연동·무료 성우까지 전부 0원!',
    desc: '초간단 화면과 전체 도구 모두 무료로 쓸 수 있습니다. 720p 30fps로 저장되며 우측 하단에 작은 CHALKIP 미니 워터마크가 포함됩니다.',
    pills: ['기본 편집·배속·무음컷 무료', 'Gemini · Flow AI 연동', '720p 30fps · 워터마크 포함'],
    hintHtml: '선택 플랜: <strong>🆓 무료판 (₩0)</strong> — 키 없이 바로 무료 이용 가능',
  },
  monthly: {
    col: 'pro',
    res: '1080p Full HD · 60fps',
    tag: 'PRO 선명 고화질',
    mockSub: '워터마크 0% · 초부드러운 60fps!',
    mockWm: '✨ 워터마크 완전 제거됨',
    eyebrow: '📅 부담 없는 월간 시작',
    title: '월간 PRO — ₩9,900으로 워터마크 제거 + 1080p 60fps 풀화질 즉시 해금!',
    desc: '상업용 인스타 릴스·유튜브 쇼츠에 바로 올릴 수 있도록 워터마크가 완전히 사라지고, 1080p 60fps 초선명 화질과 8종 AI 썸네일이 열립니다.',
    pills: ['워터마크 100% 제거', '1080p 60fps 풀화질', 'AI 썸네일 8종 전체 해금'],
    hintHtml: '선택 플랜: <strong>📅 월간 PRO (₩9,900/월)</strong> — MON 키 입력 시 즉시 활성화',
  },
  lifetime: {
    col: 'pro',
    res: '1080p Full HD · 60fps',
    tag: 'PRO 평생 소장',
    mockSub: '구독료 0원 · 평생 무제한 60fps!',
    mockWm: '👑 워터마크 완전 제거 + 평생 이용',
    eyebrow: '🔥 가장 인기 · 런칭 특가 (₩89,000 → ₩59,000)',
    title: '평생 소장 PRO — 월 구독료 0원으로 워터마크·화질 제한 평생 해제!',
    desc: '6개월만 써도 월간 요금보다 훨씬 이득입니다. 단 1회 결제로 워터마크 없는 1080p 60fps 화질, 프리미엄 8종 썸네일, 1년 무료 업데이트를 평생 소장하세요.',
    pills: ['월 구독료 ₩0 평생 소장', '워터마크 100% 제거', '1080p 60fps · 1년 업데이트'],
    hintHtml: '선택 플랜: <strong>👑 평생 소장 PRO (₩59,000)</strong> — PRO 키 입력 시 즉시 활성화',
  },
  team: {
    col: 'team',
    res: '1080p Full HD · 60fps',
    tag: '5PC 화이트라벨',
    mockSub: '우리 회사 로고 · 5대 PC 동시 제작!',
    mockWm: '🏢 자체 브랜드 로고 화이트라벨 ✓',
    eyebrow: '🏢 기업 · 쇼핑몰 팀 · 학원/강의용',
    title: '비즈니스 팀 — 5대 PC 동시 라이선스 + 우리 회사 전용 로고 세팅!',
    desc: '사내 마케팅팀·직원 5명이 각자 PC에서 동시에 워터마크 없는 1080p 60fps 영상을 제작하고, 1:1 온보딩 교육까지 지원받으실 수 있습니다.',
    pills: ['5대 PC 동시 라이선스', '자체 브랜드 화이트라벨', '1:1 직원 온보딩 교육'],
    hintHtml: '선택 플랜: <strong>🏢 비즈니스 팀 (₩290,000/5PC)</strong> — TEAM 키 입력 시 즉시 활성화',
  },
};

let lockedLicensePlan = 'lifetime';

function renderLicenseVisualPreview(planKey) {
  const key = LICENSE_PLAN_VISUALS[planKey] ? planKey : 'lifetime';
  const cfg = LICENSE_PLAN_VISUALS[key];
  const stage = $('licenseVisualStage');
  if (stage) {
    stage.className = `license-visual-stage plan-${key}`;
  }
  if ($('lvResBadge')) $('lvResBadge').textContent = cfg.res;
  if ($('lvQualityTag')) $('lvQualityTag').textContent = cfg.tag;
  if ($('lvMockSub')) $('lvMockSub').textContent = cfg.mockSub;
  if ($('lvMockWm')) $('lvMockWm').textContent = cfg.mockWm;
  if ($('lvStageEyebrow')) $('lvStageEyebrow').textContent = cfg.eyebrow;
  if ($('lvStageTitle')) $('lvStageTitle').textContent = cfg.title;
  if ($('lvStageDesc')) $('lvStageDesc').textContent = cfg.desc;
  if ($('lvStagePills')) {
    $('lvStagePills').innerHTML = cfg.pills.map((p) => `<span class="lv-pill">✓ ${p}</span>`).join('');
  }
  if ($('licenseSelectedPlanHint')) {
    $('licenseSelectedPlanHint').innerHTML = cfg.hintHtml;
  }
  document.querySelectorAll('#licenseCompareTable [data-col]').forEach((cell) => {
    cell.classList.toggle('col-active', cell.dataset.col === cfg.col);
  });
}

function selectLicensePlanCard(planKey, focusKeyInput = false) {
  lockedLicensePlan = LICENSE_PLAN_VISUALS[planKey] ? planKey : 'lifetime';
  document.querySelectorAll('#licensePlanCards .pricing-card').forEach((card) => {
    const isAct = card.dataset.plan === lockedLicensePlan;
    card.classList.toggle('active', isAct);
    card.setAttribute('aria-checked', isAct ? 'true' : 'false');
  });
  renderLicenseVisualPreview(lockedLicensePlan);
  if (focusKeyInput && lockedLicensePlan !== 'free' && !activeLicense.isPro) {
    $('inputLicenseKey')?.focus();
  }
}

if ($('licensePlanCards')) {
  $('licensePlanCards').querySelectorAll('.pricing-card[data-plan]').forEach((card) => {
    card.addEventListener('mouseenter', () => renderLicenseVisualPreview(card.dataset.plan));
    card.addEventListener('focus', () => renderLicenseVisualPreview(card.dataset.plan));
    card.addEventListener('click', () => selectLicensePlanCard(card.dataset.plan, true));
  });
  $('licensePlanCards').addEventListener('mouseleave', () => renderLicenseVisualPreview(lockedLicensePlan));
  renderLicenseVisualPreview(lockedLicensePlan);
}

// Initial Boot — Universal Creator Studio + Calm Topic Picker Start Screen!
applyStudioThemeAndBrand();
refreshLicenseUi();
initStickerStudio();
initAvatarPipStudio();
initTopicWizard();
setupWorkspaceSplitters();
syncAllControlsFromState();
applyAudioAndFxState();
resizeStageFrame();
const startBlankDefault = (() => {
  try {
    return localStorage.getItem('chalkip_start_blank_default_v1') === '1';
  } catch {
    return false;
  }
})();
const savedTopicId = (() => {
  try {
    return localStorage.getItem(LAST_TOPIC_STORAGE_KEY) || 'travel-vlog';
  } catch {
    return 'travel-vlog';
  }
})();
if (startBlankDefault) {
  startBlankProject({ closeWizard: true, announce: false });
  initAccountAndLicenseFromDb().then(async (profile) => {
    const hasAuto = await checkAutoSaveRecoveryBanner();
    if (profile?.autoRestoreOnLoad && hasAuto) {
      const found = await getBestAutoSavePayload();
      if (found?.payload) {
        await restoreProjectFromData(found.payload);
        $('autoSaveRestoreBanner')?.classList.add('hidden');
        showToast('♻️ 내 계정 자동 이어열기 설정으로 마지막 작업을 바로 열었습니다!', 4200);
      }
    }
  });
} else {
  selectCreatorTopic(savedTopicId, { loadSample: true, closeWizard: false, announce: false }).then(async () => {
    const profile = await initAccountAndLicenseFromDb();
    const hasAuto = await checkAutoSaveRecoveryBanner();
    if (profile?.autoRestoreOnLoad && hasAuto) {
      const found = await getBestAutoSavePayload();
      if (found?.payload) {
        await restoreProjectFromData(found.payload);
        $('autoSaveRestoreBanner')?.classList.add('hidden');
        showToast('♻️ 내 계정 자동 이어열기 설정으로 마지막 작업(사진·영상 원본 포함)을 바로 열었습니다!', 4200);
        return;
      }
    }
    openTopicWizard();
  });
}
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => drawCurrent());
}

/* ============================================================================
   CHALKIP v2.11 — Priority 1 & Priority 2 Studio Upgrades
   1) Anti-AI Realism Toggle + One-Take Flow Pack (5 Recipes)
   2) Cinema No-Subtitle One-Take Preset + 1-Click Luxury Brand Endcard Generator
   3) 6-Frame Cut Seam & Match-Cut Inspector Modal + Live 2s Seam Preview
   4) 1-Click Audio Snap/Clap Peak Auto-Trim
   ============================================================================ */

// --- 1. Anti-AI Realism Toggle & One-Take Flow Pack Controls ---
$('btnFlowOneTakeToggle')?.addEventListener('click', () => {
  flowDirectorState.oneTakePackMode = !flowDirectorState.oneTakePackMode;
  flowDirectorState.selectedRecIdx = 0;
  flowDirectorState.userEditedPrompt = false;
  renderFlowDirector();
  showToast(
    flowDirectorState.oneTakePackMode
      ? '🎞️ 원테이크 전환팩 5종(가림막 와이프 · 핑거스냅 반전 · 후진 달리 · 손바닥 와이프)을 열었습니다!'
      : '맞춤 움직임 추천 모드로 돌아왔습니다.',
    3200
  );
});

$('chkFlowAntiAi')?.addEventListener('change', (e) => {
  flowDirectorState.antiAiRealism = Boolean(e.target.checked);
  flowDirectorState.userEditedPrompt = false;
  syncFlowPromptBox(true);
  showToast(
    flowDirectorState.antiAiRealism
      ? '📷 AI 티 빼기 ON — 35mm 자연 실사 톤을 프롬프트에 자동 반영합니다.'
      : '📷 AI 티 빼기 OFF — 기본 프롬프트 톤으로 전환했습니다.',
    2600
  );
});

// --- 2A. Cinema No-Subtitle One-Take Preset (1-Click) ---
$('btnCinemaOneTakePreset')?.addEventListener('click', () => {
  if (!state.scenes.length) {
    showToast('먼저 사진이나 MP4 영상을 올려주세요!');
    return;
  }
  pushHistory('시네마 무자막 원테이크 톤 적용');
  state.design.showSubtitles = false;
  state.design.showProgress = false;
  state.design.showWatermark = false;
  state.design.endBrandOnly = false;
  state.design.enableVisualFx = false;
  state.design.transitionStyle = 'none';
  state.design.transitionDuration = 0;
  state.design.template = 'clean-lookbook';
  state.design.colorGrade = 'original';
  state.scenes.forEach((sc) => {
    sc.transition = 'none';
  });
  state.audio.bgmPreset = 'luxury';
  state.audio.bgmVolume = 46;
  state.audio.enableBgm = true;
  state.audio.enableSfx = true;
  state.audio.keepClipAudio = true;
  resetTransitionCache();
  syncAllControlsFromState();
  applyAudioAndFxState();
  renderSceneTimeline();
  renderSceneInspector();
  drawCurrent();
  showToast('🎬 시네마 무자막 원테이크 톤 적용 완료! (자막 OFF · 하드컷 · 럭셔리 BGM)', 4400, {
    label: '되돌리기',
    onClick: undoHistory,
  });
});

// --- 2B. 1-Click Luxury Brand Endcard Generator ---
const ENDCARD_THEMES = {
  obsidian: { bg: '#08080c', title: '#f8f6f0', line: 'rgba(212, 175, 55, 0.72)', sub: '#e4c88a' },
  crimson: { bg: '#5e0b14', title: '#faf7f2', line: 'rgba(250, 240, 225, 0.55)', sub: '#f3d8b6' },
  ivory: { bg: '#efede8', title: '#18181d', line: 'rgba(140, 108, 42, 0.55)', sub: '#5c5446' },
};
let selectedEndcardTheme = 'obsidian';

function drawEndcardToCanvas(targetCanvas, { brand, tagline, themeKey, wideTrack }) {
  const ctx = targetCanvas.getContext('2d');
  const W = targetCanvas.width;
  const H = targetCanvas.height;
  const th = ENDCARD_THEMES[themeKey] || ENDCARD_THEMES.obsidian;

  ctx.save();
  ctx.fillStyle = th.bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle radial vignette for rich cinema finish
  const rad = ctx.createRadialGradient(W * 0.5, H * 0.48, Math.min(W, H) * 0.08, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
  if (themeKey === 'ivory') {
    rad.addColorStop(0, 'rgba(255,255,255,0.22)');
    rad.addColorStop(1, 'rgba(0,0,0,0.06)');
  } else {
    rad.addColorStop(0, 'rgba(255,255,255,0.05)');
    rad.addColorStop(1, 'rgba(0,0,0,0.42)');
  }
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, W, H);

  const rawBrand = (brand || '').trim() || 'CHALKIP';
  const displayBrand = wideTrack ? rawBrand.split('').join('  ') : rawBrand;
  const baseUnit = Math.min(W, H);
  const minTitlePx = Math.max(7, Math.round(baseUnit * 0.022));
  let titlePx = Math.round(baseUnit * (W >= H ? 0.078 : 0.072));
  const titleFontFamily = 'Georgia, "Noto Serif KR", "Gowun Batang", serif';

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${titlePx}px ${titleFontFamily}`;
  const maxTextW = W * 0.84;
  while (titlePx > minTitlePx && ctx.measureText(displayBrand).width > maxTextW) {
    titlePx = Math.max(minTitlePx, Math.floor(titlePx * 0.9));
    ctx.font = `600 ${titlePx}px ${titleFontFamily}`;
  }

  const hasSub = Boolean((tagline || '').trim());
  const titleY = hasSub ? H * 0.455 : H * 0.5;
  ctx.fillStyle = th.title;
  ctx.fillText(displayBrand, W * 0.5, titleY);

  if (hasSub) {
    const lineW = Math.min(W * 0.28, Math.max(W * 0.14, ctx.measureText(displayBrand).width * 0.45));
    const lineY = titleY + titlePx * 0.82;
    ctx.strokeStyle = th.line;
    ctx.lineWidth = Math.max(1.2, baseUnit * 0.0016);
    ctx.beginPath();
    ctx.moveTo(W * 0.5 - lineW / 2, lineY);
    ctx.lineTo(W * 0.5 + lineW / 2, lineY);
    ctx.stroke();

    const minSubPx = Math.max(6, Math.round(baseUnit * 0.015));
    let subPx = Math.round(baseUnit * (W >= H ? 0.025 : 0.028));
    const subFontFamily = '"Pretendard", "Noto Sans KR", "Malgun Gothic", sans-serif';
    ctx.font = `500 ${subPx}px ${subFontFamily}`;
    while (subPx > minSubPx && ctx.measureText(tagline.trim()).width > maxTextW) {
      subPx = Math.max(minSubPx, Math.floor(subPx * 0.9));
      ctx.font = `500 ${subPx}px ${subFontFamily}`;
    }
    ctx.fillStyle = th.sub;
    ctx.fillText(tagline.trim(), W * 0.5, lineY + subPx * 1.45);
  }
  ctx.restore();
}

function updateEndcardPreview() {
  const cv = $('endcardPreviewCanvas');
  if (!cv) return;
  const preset = ASPECT_PRESETS[state.design.aspectRatio] || ASPECT_PRESETS['9:16'];
  const scale = preset.width >= preset.height ? 560 / preset.width : 240 / preset.height;
  cv.width = Math.max(180, Math.round(preset.width * scale));
  cv.height = Math.max(180, Math.round(preset.height * scale));
  drawEndcardToCanvas(cv, {
    brand: $('endcardBrandInput')?.value || 'CHALKIP',
    tagline: $('endcardTaglineInput')?.value || '',
    themeKey: selectedEndcardTheme,
    wideTrack: $('chkEndcardWideTrack')?.checked !== false,
  });
}

function openEndcardModal() {
  const modal = $('endcardModal');
  if (!modal) return;
  const defaultBrand = (state.settings?.brandName || '').trim() || 'CHALKIP';
  if ($('endcardBrandInput') && !$('endcardBrandInput').dataset.userTouched) {
    $('endcardBrandInput').value = defaultBrand;
  }
  modal.classList.remove('hidden');
  updateEndcardPreview();
  $('endcardBrandInput')?.focus();
}

function closeEndcardModal() {
  $('endcardModal')?.classList.add('hidden');
}

$('btnOpenEndcardModal')?.addEventListener('click', openEndcardModal);
$('btnCloseEndcardModal')?.addEventListener('click', closeEndcardModal);
$('btnCancelEndcardModal')?.addEventListener('click', closeEndcardModal);
$('endcardBrandInput')?.addEventListener('input', (e) => {
  e.target.dataset.userTouched = '1';
  updateEndcardPreview();
});
$('endcardTaglineInput')?.addEventListener('input', updateEndcardPreview);
$('chkEndcardWideTrack')?.addEventListener('change', updateEndcardPreview);
$('endcardThemeRow')?.querySelectorAll('.endcard-theme-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedEndcardTheme = btn.dataset.theme || 'obsidian';
    $('endcardThemeRow').querySelectorAll('.endcard-theme-btn').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
    updateEndcardPreview();
  });
});

$('btnInsertEndcardCut')?.addEventListener('click', async () => {
  const preset = ASPECT_PRESETS[state.design.aspectRatio] || ASPECT_PRESETS['9:16'];
  const brand = ($('endcardBrandInput')?.value || '').trim() || 'CHALKIP';
  const tagline = ($('endcardTaglineInput')?.value || '').trim();
  const dur = Math.max(0.8, Math.min(5, Number($('endcardDurationSelect')?.value || 1.5)));
  const wideTrack = $('chkEndcardWideTrack')?.checked !== false;

  const off = document.createElement('canvas');
  off.width = preset.width;
  off.height = preset.height;
  drawEndcardToCanvas(off, { brand, tagline, themeKey: selectedEndcardTheme, wideTrack });
  const dataUrl = off.toDataURL('image/png');

  const img = new Image();
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = reject;
    img.src = dataUrl;
  });

  pushHistory(`브랜드 엔드카드 추가 (${brand})`);
  const assetId = `endcard_${Date.now()}`;
  const asset = {
    id: assetId,
    type: 'image',
    name: `${brand}_엔드카드.png`,
    dataUrl,
    img,
    width: preset.width,
    height: preset.height,
  };
  state.assets.push(asset);

  const newSceneId = `sc_endcard_${Date.now()}`;
  const newScene = {
    id: newSceneId,
    assetId,
    duration: dur,
    headline: '',
    subtext: '',
    motion: 'static',
    transition: 'none',
    sfx: 'luxury-swell',
    clipVolume: 0,
    role: 'cta',
    isEndcard: true,
    endcardBrand: brand,
  };
  state.design.endBrandOnly = false;
  state.scenes.push(newScene);
  state.selectedSceneId = newSceneId;
  resetTransitionCache();
  renderAssetList();
  renderSceneTimeline();
  renderSceneInspector();

  // Seek right onto the newly appended endcard so user immediately sees it on stage!
  const endStart = state.scenes.slice(0, -1).reduce((acc, sc) => acc + (Number(sc.duration) || 2.5), 0);
  state.playback.currentTime = Math.max(0, endStart + 0.05);
  updateTimelinePlayhead(true);
  drawCurrent();
  closeEndcardModal();
  showToast(`🖤 [${brand}] ${dur.toFixed(1)}초 브랜드 엔드카드를 마지막 컷에 추가했습니다!`, 4200, {
    label: '되돌리기',
    onClick: undoHistory,
  });
});

// --- 3. 1-Click Audio Snap / Clap Peak Auto-Trim ---
function getSceneSpeedRate(sc) {
  const m = sc?.speedMode || 'normal';
  if (m === '0.5x') return 0.5;
  if (m === '0.75x') return 0.75;
  if (m === '1.5x') return 1.5;
  if (m === '2.0x') return 2.0;
  return 1.0;
}

async function runSnapToAudioPeakOnSelected() {
  const sc = state.scenes.find((s) => s.id === state.selectedSceneId) || state.scenes[0];
  if (!sc) {
    showToast('먼저 영상 컷을 선택해 주세요!');
    return;
  }
  const asset = state.assets.find((a) => a.id === sc.assetId);
  if (!asset || asset.type !== 'video') {
    showToast('⚡ 소리피크 컷은 MP4 동영상 컷을 선택한 상태에서 눌러주세요!');
    return;
  }
  const btn = $('btnSnapToAudioPeak');
  const origLabel = btn?.textContent || '⚡ 소리피크 컷';
  if (btn) {
    btn.disabled = true;
    btn.textContent = '⏳ 소리 분석중...';
  }
  try {
    const clipStart = Number(sc.clipStart) || 0;
    const fullDur = Number(asset.duration || asset.videoEl?.duration || sc.duration || 5);
    const res = await audioEngine.findStrongestAudioPeak(asset.dataUrl, { clipStart, clipEnd: fullDur });
    if (!res.hasAudio) {
      showToast('🔇 이 영상에는 스냅·박수처럼 뚜렷한 소리 피크가 감지되지 않았습니다.', 3800);
      return;
    }
    const targetEnd = Math.min(fullDur, Number((res.peakTime + 0.03).toFixed(2)));
    const trimmedSpan = targetEnd - clipStart;
    if (trimmedSpan < 0.3) {
      showToast(`⚠️ 가장 큰 소리(${res.peakTime.toFixed(2)}초)가 시작점과 너무 가까워 자르기를 건너뛰었습니다.`, 3800);
      return;
    }
    pushHistory('소리 피크 자동 컷');
    const rate = getSceneSpeedRate(sc);
    sc.clipStart = clipStart;
    sc.clipEnd = targetEnd;
    sc.duration = Number(Math.max(0.3, trimmedSpan / rate).toFixed(2));
    resetTransitionCache();
    renderSceneTimeline();
    renderSceneInspector();
    // Seek playhead right before cut end so user sees the snapped frame
    const idx = state.scenes.findIndex((s) => s.id === sc.id);
    const sceneOffset = state.scenes.slice(0, idx).reduce((acc, s) => acc + (Number(s.duration) || 2.5), 0);
    state.playback.currentTime = Math.max(0, sceneOffset + Math.max(0, sc.duration - 0.12));
    updateTimelinePlayhead(true);
    drawCurrent();
    showToast(`⚡ ${res.peakTime.toFixed(2)}초 소리 피크(스냅/임팩트)를 찾아 컷 끝을 딱 맞췄습니다!`, 4500, {
      label: '되돌리기',
      onClick: undoHistory,
    });
  } catch (err) {
    showToast(`소리 피크 분석 오류: ${err.message}`, 3600);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = origLabel;
    }
  }
}

$('btnSnapToAudioPeak')?.addEventListener('click', runSnapToAudioPeakOnSelected);

// --- 4. 6-Frame Cut Seam & Match-Cut Inspector Modal ---
const seamState = {
  pairIdx: 0,
  leftStart: 0,
  leftEnd: 0,
  leftFullDur: 5,
  leftIsVideo: false,
  leftAsset: null,
  leftVideo: null,
  rightStart: 0,
  rightEnd: 0,
  rightFullDur: 5,
  rightIsVideo: false,
  rightAsset: null,
  rightVideo: null,
  renderToken: 0,
  previewRaf: 0,
  previewPlaying: false,
};

function createHiddenSeamVideo(src) {
  return new Promise((resolve, reject) => {
    const v = document.createElement('video');
    v.muted = true;
    v.playsInline = true;
    v.preload = 'auto';
    v.crossOrigin = 'anonymous';
    v.onloadeddata = () => resolve(v);
    v.onerror = () => reject(new Error('seam video load failed'));
    v.src = src;
  });
}

function seekSeamVideo(v, t) {
  return new Promise((resolve) => {
    const clamped = Math.max(0, Math.min(Math.max(0, (v.duration || 5) - 0.02), t));
    if (Math.abs(v.currentTime - clamped) < 0.008 && v.readyState >= 2) {
      resolve();
      return;
    }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      v.removeEventListener('seeked', finish);
      resolve();
    };
    v.addEventListener('seeked', finish);
    v.currentTime = clamped;
    setTimeout(finish, 1800);
  });
}

function stopSeamPreviewLoop() {
  if (seamState.previewRaf) {
    cancelAnimationFrame(seamState.previewRaf);
    seamState.previewRaf = 0;
  }
  seamState.previewPlaying = false;
  if ($('btnSeamPreviewPlay')) $('btnSeamPreviewPlay').textContent = '▶ 경계 2초 미리보기';
}

function drawSeamSourceToCanvas(canvas, sourceEl) {
  if (!canvas || !sourceEl) return;
  const preset = ASPECT_PRESETS[state.design.aspectRatio] || ASPECT_PRESETS['16:9'];
  const cw = preset.width >= preset.height ? 240 : 135;
  const ch = preset.width >= preset.height ? 135 : 240;
  if (canvas.width !== cw || canvas.height !== ch) {
    canvas.width = cw;
    canvas.height = ch;
  }
  canvas.style.aspectRatio = `${cw} / ${ch}`;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#06060a';
  ctx.fillRect(0, 0, cw, ch);
  const sw = sourceEl.videoWidth || sourceEl.naturalWidth || cw;
  const sh = sourceEl.videoHeight || sourceEl.naturalHeight || ch;
  const scale = Math.max(cw / sw, ch / sh);
  const dw = sw * scale;
  const dh = sh * scale;
  ctx.drawImage(sourceEl, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
}

async function renderSeamFrames() {
  const token = ++seamState.renderToken;
  stopSeamPreviewLoop();
  const leftSc = state.scenes[seamState.pairIdx];
  const rightSc = state.scenes[seamState.pairIdx + 1];
  if (!leftSc || !rightSc) return;

  if ($('seamLeftTitle')) $('seamLeftTitle').textContent = `${seamState.pairIdx + 1}번 컷 끝 (3프레임)`;
  if ($('seamRightTitle')) $('seamRightTitle').textContent = `${seamState.pairIdx + 2}번 컷 시작 (3프레임)`;
  if ($('seamLeftTimeBadge')) {
    $('seamLeftTimeBadge').textContent = seamState.leftIsVideo
      ? `끝 ${seamState.leftEnd.toFixed(2)}s (길이 ${(seamState.leftEnd - seamState.leftStart).toFixed(2)}s)`
      : `사진 ${(Number(leftSc.duration) || 2.5).toFixed(1)}s`;
  }
  if ($('seamRightTimeBadge')) {
    $('seamRightTimeBadge').textContent = seamState.rightIsVideo
      ? `시작 ${seamState.rightStart.toFixed(2)}s (길이 ${(seamState.rightEnd - seamState.rightStart).toFixed(2)}s)`
      : `사진 ${(Number(rightSc.duration) || 2.5).toFixed(1)}s`;
  }

  $('seamLeftNudgeRow')?.querySelectorAll('button').forEach((b) => { b.disabled = !seamState.leftIsVideo; });
  $('seamRightNudgeRow')?.querySelectorAll('button').forEach((b) => { b.disabled = !seamState.rightIsVideo; });
  if ($('btnSeamAudioPeakOut')) $('btnSeamAudioPeakOut').disabled = !seamState.leftIsVideo;

  const noteParts = [];
  if (!seamState.leftIsVideo) noteParts.push(`${seamState.pairIdx + 1}번 컷은 정지 사진입니다`);
  if (!seamState.rightIsVideo) noteParts.push(`${seamState.pairIdx + 2}번 컷은 정지 사진입니다`);
  if ($('seamStatusNote')) {
    $('seamStatusNote').textContent = noteParts.length
      ? `💡 ${noteParts.join(' · ')}. 동영상 컷의 끝/시작 지점을 0.05초씩 조절해 매치컷을 맞춰보세요.`
      : `💡 가운데 [앞 컷 끝 ${seamState.leftEnd.toFixed(2)}s] ↔ [뒤 컷 시작 ${seamState.rightStart.toFixed(2)}s] 두 프레임이 자연스럽게 이어지는지 확인하고 0.05초 단위로 미세 조정하세요.`;
  }

  // Render Left 3 Frames
  const leftOffsets = [-0.3, -0.15, -0.02];
  for (let i = 0; i < 3; i++) {
    if (token !== seamState.renderToken) return;
    const cv = $(`seamCanvas${i}`);
    const lbl = $(`seamLbl${i}`);
    if (seamState.leftIsVideo && seamState.leftVideo) {
      const t = Math.max(seamState.leftStart, Math.min(seamState.leftFullDur - 0.02, seamState.leftEnd + leftOffsets[i]));
      await seekSeamVideo(seamState.leftVideo, t);
      if (token !== seamState.renderToken) return;
      drawSeamSourceToCanvas(cv, seamState.leftVideo);
      if (lbl) lbl.textContent = i === 2 ? `끝 ${t.toFixed(2)}s` : `${leftOffsets[i].toFixed(2)}s (${t.toFixed(2)}s)`;
    } else if (seamState.leftAsset?.img) {
      drawSeamSourceToCanvas(cv, seamState.leftAsset.img);
      if (lbl) lbl.textContent = i === 2 ? '끝 (사진)' : '사진 유지';
    }
  }

  // Render Right 3 Frames
  const rightOffsets = [0.02, 0.15, 0.35];
  for (let i = 0; i < 3; i++) {
    if (token !== seamState.renderToken) return;
    const cv = $(`seamCanvas${3 + i}`);
    const lbl = $(`seamLbl${3 + i}`);
    if (seamState.rightIsVideo && seamState.rightVideo) {
      const t = Math.max(0, Math.min(seamState.rightEnd - 0.02, seamState.rightStart + rightOffsets[i]));
      await seekSeamVideo(seamState.rightVideo, t);
      if (token !== seamState.renderToken) return;
      drawSeamSourceToCanvas(cv, seamState.rightVideo);
      if (lbl) lbl.textContent = i === 0 ? `시작 ${t.toFixed(2)}s` : `+${rightOffsets[i].toFixed(2)}s (${t.toFixed(2)}s)`;
    } else if (seamState.rightAsset?.img) {
      drawSeamSourceToCanvas(cv, seamState.rightAsset.img);
      if (lbl) lbl.textContent = i === 0 ? '시작 (사진)' : '사진 유지';
    }
  }

  // Seam Guard Auto-Warning: check RGB difference between outgoing edge (seamCanvas2) & incoming edge (seamCanvas3)
  try {
    const cvOut = $('seamCanvas2');
    const cvIn = $('seamCanvas3');
    if (cvOut && cvIn && $('seamStatusNote')) {
      const ctxOut = cvOut.getContext('2d');
      const ctxIn = cvIn.getContext('2d');
      const d1 = ctxOut.getImageData(0, 0, cvOut.width, cvOut.height).data;
      const d2 = ctxIn.getImageData(0, 0, cvIn.width, cvIn.height).data;
      let diffSum = 0;
      let pxCount = 0;
      for (let i = 0; i < d1.length; i += 16) {
        diffSum += (Math.abs(d1[i] - d2[i]) + Math.abs(d1[i + 1] - d2[i + 1]) + Math.abs(d1[i + 2] - d2[i + 2])) / 3;
        pxCount++;
      }
      const avgDiff = pxCount ? diffSum / pxCount : 0;
      const effTrans = rightSc.transition && rightSc.transition !== 'inherit'
        ? rightSc.transition
        : (state.design?.transitionStyle || 'none');
      if (avgDiff > 42 && effTrans === 'none') {
        $('seamStatusNote').innerHTML = `<span style="color:#f59e0b;font-weight:700;">⚠️ 점프컷 경고 (프레임 변화 ${avgDiff.toFixed(1)}):</span> 앞/뒤 컷 차이가 커서 하드 컷 시 뚝 끊겨 보입니다. <b>whip-blur(고속 휩 팬)</b> 또는 <b>whip-zoom(원테이크 줌 블러)</b> 전환을 적용하거나 트림을 조정하세요.`;
      }
    }
  } catch {}
}

async function loadSeamPair(pairIdx) {
  stopSeamPreviewLoop();
  const maxIdx = Math.max(0, state.scenes.length - 2);
  seamState.pairIdx = Math.max(0, Math.min(maxIdx, pairIdx));
  const leftSc = state.scenes[seamState.pairIdx];
  const rightSc = state.scenes[seamState.pairIdx + 1];
  if (!leftSc || !rightSc) return;

  const leftAsset = state.assets.find((a) => a.id === leftSc.assetId);
  const rightAsset = state.assets.find((a) => a.id === rightSc.assetId);
  seamState.leftAsset = leftAsset;
  seamState.rightAsset = rightAsset;
  seamState.leftIsVideo = Boolean(leftAsset?.type === 'video' && leftAsset.dataUrl);
  seamState.rightIsVideo = Boolean(rightAsset?.type === 'video' && rightAsset.dataUrl);

  const lRate = getSceneSpeedRate(leftSc);
  const rRate = getSceneSpeedRate(rightSc);
  seamState.leftFullDur = seamState.leftIsVideo ? Number(leftAsset.duration || leftAsset.videoEl?.duration || 5) : (Number(leftSc.duration) || 2.5);
  seamState.rightFullDur = seamState.rightIsVideo ? Number(rightAsset.duration || rightAsset.videoEl?.duration || 5) : (Number(rightSc.duration) || 2.5);

  seamState.leftStart = seamState.leftIsVideo ? Math.max(0, Number(leftSc.clipStart) || 0) : 0;
  const computedLeftEnd = leftSc.clipEnd != null
    ? Number(leftSc.clipEnd)
    : seamState.leftStart + (Number(leftSc.duration) || 2.5) * lRate;
  seamState.leftEnd = seamState.leftIsVideo
    ? Math.max(seamState.leftStart + 0.3, Math.min(seamState.leftFullDur, computedLeftEnd))
    : seamState.leftFullDur;

  seamState.rightStart = seamState.rightIsVideo ? Math.max(0, Number(rightSc.clipStart) || 0) : 0;
  const computedRightEnd = rightSc.clipEnd != null
    ? Number(rightSc.clipEnd)
    : seamState.rightStart + (Number(rightSc.duration) || 2.5) * rRate;
  seamState.rightEnd = seamState.rightIsVideo
    ? Math.max(seamState.rightStart + 0.3, Math.min(seamState.rightFullDur, computedRightEnd))
    : seamState.rightFullDur;

  if ($('seamStatusNote')) $('seamStatusNote').textContent = '⏳ 6개 경계 프레임을 정밀 추출하는 중...';
  seamState.leftVideo = seamState.leftIsVideo ? await createHiddenSeamVideo(leftAsset.dataUrl).catch(() => null) : null;
  seamState.rightVideo = seamState.rightIsVideo ? await createHiddenSeamVideo(rightAsset.dataUrl).catch(() => null) : null;
  if (seamState.leftVideo) seamState.leftFullDur = seamState.leftVideo.duration || seamState.leftFullDur;
  if (seamState.rightVideo) seamState.rightFullDur = seamState.rightVideo.duration || seamState.rightFullDur;

  await renderSeamFrames();
}

function openSeamInspectorModal() {
  if (state.scenes.length < 2) {
    showToast('✂️ 컷이 2개 이상 있을 때 컷과 컷 사이 경계를 검수할 수 있습니다!');
    return;
  }
  if (state.playback.isPlaying) stopPlayback();
  const sel = $('seamPairSelect');
  if (sel) {
    sel.innerHTML = '';
    for (let i = 0; i < state.scenes.length - 1; i++) {
      const a1 = state.assets.find((a) => a.id === state.scenes[i].assetId);
      const a2 = state.assets.find((a) => a.id === state.scenes[i + 1].assetId);
      const n1 = a1?.name ? a1.name.slice(0, 14) : (a1?.type === 'video' ? '영상' : '사진');
      const n2 = a2?.name ? a2.name.slice(0, 14) : (a2?.type === 'video' ? '영상' : '사진');
      const opt = document.createElement('option');
      opt.value = String(i);
      opt.textContent = `${i + 1}번 컷 (${n1}) ↔ ${i + 2}번 컷 (${n2})`;
      sel.appendChild(opt);
    }
    const curIdx = state.scenes.findIndex((s) => s.id === state.selectedSceneId);
    const defaultPair = curIdx >= 0 ? Math.min(curIdx, state.scenes.length - 2) : 0;
    sel.value = String(defaultPair);
  }
  $('seamInspectorModal')?.classList.remove('hidden');
  loadSeamPair(Number(sel?.value || 0));
}

function closeSeamInspectorModal() {
  stopSeamPreviewLoop();
  seamState.leftVideo = null;
  seamState.rightVideo = null;
  $('seamInspectorModal')?.classList.add('hidden');
}

$('btnSeamInspector')?.addEventListener('click', openSeamInspectorModal);
$('btnCloseSeamModal')?.addEventListener('click', closeSeamInspectorModal);
$('btnCancelSeamModal')?.addEventListener('click', closeSeamInspectorModal);
document.querySelector('#seamInspectorModal .modal-backdrop')?.addEventListener('click', closeSeamInspectorModal);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!$('endcardModal')?.classList.contains('hidden')) closeEndcardModal();
    if (!$('seamInspectorModal')?.classList.contains('hidden')) closeSeamInspectorModal();
  }
});
$('seamPairSelect')?.addEventListener('change', (e) => loadSeamPair(Number(e.target.value || 0)));

document.querySelectorAll('[data-seam-nudge]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const side = btn.dataset.seamNudge;
    const delta = Number(btn.dataset.delta || 0);
    if (side === 'left' && seamState.leftIsVideo) {
      seamState.leftEnd = Number(
        Math.max(seamState.leftStart + 0.3, Math.min(seamState.leftFullDur, seamState.leftEnd + delta)).toFixed(2)
      );
      renderSeamFrames();
    } else if (side === 'right' && seamState.rightIsVideo) {
      seamState.rightStart = Number(
        Math.max(0, Math.min(seamState.rightEnd - 0.3, seamState.rightStart + delta)).toFixed(2)
      );
      renderSeamFrames();
    }
  });
});

$('btnSeamAudioPeakOut')?.addEventListener('click', async () => {
  if (!seamState.leftIsVideo || !seamState.leftAsset?.dataUrl) return;
  const btn = $('btnSeamAudioPeakOut');
  btn.disabled = true;
  btn.textContent = '⏳ 분석중...';
  try {
    const res = await audioEngine.findStrongestAudioPeak(seamState.leftAsset.dataUrl, {
      clipStart: seamState.leftStart,
      clipEnd: seamState.leftFullDur,
    });
    if (!res.hasAudio || res.peakTime - seamState.leftStart < 0.3) {
      showToast('🔇 앞 컷에서 뚜렷한 스냅/박수 소리 피크를 찾지 못했습니다.', 3400);
      return;
    }
    seamState.leftEnd = Math.min(seamState.leftFullDur, Number((res.peakTime + 0.03).toFixed(2)));
    await renderSeamFrames();
    showToast(`⚡ 앞 컷 끝점을 ${res.peakTime.toFixed(2)}초 소리 피크에 자동 맞췄습니다!`, 3400);
  } finally {
    btn.disabled = !seamState.leftIsVideo;
    btn.textContent = '⚡ 앞 컷 소리피크 맞춤';
  }
});

$('btnSeamPreviewPlay')?.addEventListener('click', async () => {
  if (seamState.previewPlaying) {
    stopSeamPreviewLoop();
    await renderSeamFrames();
    return;
  }
  seamState.previewPlaying = true;
  if ($('btnSeamPreviewPlay')) $('btnSeamPreviewPlay').textContent = '⏹ 미리보기 정지';
  const cvEdgeL = $('seamCanvas2');
  const cvEdgeR = $('seamCanvas3');
  const tStart = performance.now();
  const halfMs = 1000;
  const totalMs = 2000;

  const step = async () => {
    if (!seamState.previewPlaying) return;
    const elapsed = (performance.now() - tStart) % totalMs;
    if (elapsed < halfMs) {
      const rem = (halfMs - elapsed) / 1000;
      if (seamState.leftIsVideo && seamState.leftVideo) {
        const t = Math.max(seamState.leftStart, seamState.leftEnd - rem);
        await seekSeamVideo(seamState.leftVideo, t);
        if (!seamState.previewPlaying) return;
        drawSeamSourceToCanvas(cvEdgeL, seamState.leftVideo);
      }
      if ($('seamStatusNote')) $('seamStatusNote').textContent = `▶ 재생중: 앞 컷 끝 -${rem.toFixed(2)}초 → 경계 진입`;
    } else {
      const into = (elapsed - halfMs) / 1000;
      if (seamState.rightIsVideo && seamState.rightVideo) {
        const t = Math.min(seamState.rightEnd - 0.02, seamState.rightStart + into);
        await seekSeamVideo(seamState.rightVideo, t);
        if (!seamState.previewPlaying) return;
        drawSeamSourceToCanvas(cvEdgeR, seamState.rightVideo);
      }
      if ($('seamStatusNote')) $('seamStatusNote').textContent = `▶ 재생중: 뒤 컷 시작 +${into.toFixed(2)}초 (중복 동작 여부 확인!)`;
    }
    if (seamState.previewPlaying) {
      seamState.previewRaf = requestAnimationFrame(step);
    }
  };
  seamState.previewRaf = requestAnimationFrame(step);
});

$('btnApplySeamEdits')?.addEventListener('click', () => {
  const leftSc = state.scenes[seamState.pairIdx];
  const rightSc = state.scenes[seamState.pairIdx + 1];
  if (!leftSc || !rightSc) {
    closeSeamInspectorModal();
    return;
  }
  pushHistory(`컷 경계 미세조정 (${seamState.pairIdx + 1}↔${seamState.pairIdx + 2}컷)`);
  if (seamState.leftIsVideo) {
    const lRate = getSceneSpeedRate(leftSc);
    leftSc.clipStart = seamState.leftStart;
    leftSc.clipEnd = seamState.leftEnd;
    leftSc.duration = Number(Math.max(0.3, (seamState.leftEnd - seamState.leftStart) / lRate).toFixed(2));
  }
  if (seamState.rightIsVideo) {
    const rRate = getSceneSpeedRate(rightSc);
    rightSc.clipStart = seamState.rightStart;
    rightSc.clipEnd = seamState.rightEnd;
    rightSc.duration = Number(Math.max(0.3, (seamState.rightEnd - seamState.rightStart) / rRate).toFixed(2));
  }
  resetTransitionCache();
  renderSceneTimeline();
  renderSceneInspector();
  // Jump playhead to 0.4s before the adjusted seam so user can immediately hit Play and verify!
  const seamPos = state.scenes.slice(0, seamState.pairIdx + 1).reduce((acc, s) => acc + (Number(s.duration) || 2.5), 0);
  state.playback.currentTime = Math.max(0, seamPos - 0.5);
  updateTimelinePlayhead(true);
  drawCurrent();
  closeSeamInspectorModal();
  showToast(`✅ ${seamState.pairIdx + 1}↔${seamState.pairIdx + 2}번 컷 경계 적용 완료! 스페이스바로 바로 확인해 보세요.`, 4200, {
    label: '되돌리기',
    onClick: undoHistory,
  });
});

/* ============================================================================
   CHALKIP v2.13 — Universal Screen Capture (Ctrl+V / Upload) + 1-Line Concept Director
   (captureConceptState is hoisted near top state so startup topic boot has zero TDZ!)
   ============================================================================ */

function escapeCaptureHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function renderCapturePromptPreview() {
  const actionsEl = $('capturePromptActions');
  const previewEl = $('capturePromptPreviewWrap');
  const concept = captureConceptState.concepts[captureConceptState.selectedIdx];
  if (!actionsEl || !previewEl) return;
  if (!concept) {
    actionsEl.classList.add('hidden');
    previewEl.classList.add('hidden');
    previewEl.innerHTML = '';
    return;
  }
  actionsEl.classList.remove('hidden');
  previewEl.classList.remove('hidden');
  previewEl.innerHTML = `
    <strong>🎨 Gemini 이미지 추천 방향</strong>
    <p>${escapeCaptureHtml(concept.imageConceptKo)}</p>
    <strong style="margin-top:5px;">🎬 Google Flow 무빙 추천</strong>
    <p>${escapeCaptureHtml(concept.flowWishKo)}</p>
  `;
}

function renderCaptureRecCards() {
  const section = $('captureRecSection');
  const list = $('captureRecCards');
  const statusEl = $('captureRecStatusText');
  if (!section || !list) return;

  if (!captureConceptState.concepts.length) {
    section.classList.add('hidden');
    list.innerHTML = '';
    renderCapturePromptPreview();
    return;
  }

  section.classList.remove('hidden');
  if (statusEl) {
    statusEl.textContent = captureConceptState.visionData
      ? '🔍 AI 화면 정밀 인식 반영 · 컨셉 3안 (클릭 시 1초 적용)'
      : '✨ 색감·키워드 맞춤 컨셉 3안 (클릭 시 1초 적용)';
  }

  list.innerHTML = '';
  captureConceptState.concepts.forEach((concept, idx) => {
    const isApplied = captureConceptState.appliedOnce && captureConceptState.appliedIdx === idx;
    const isSelected = captureConceptState.selectedIdx === idx;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `capture-rec-card${isApplied ? ' active' : isSelected ? ' is-preview' : ''}`;
    btn.dataset.captureIdx = String(idx);
    const pillsHtml = (concept.metaPills || []).map((p) => `<span>${escapeCaptureHtml(p)}</span>`).join('');
    const actionLabel = isApplied ? '✓ 적용됨' : '1클릭 적용';
    btn.innerHTML = `
      <div class="capture-rec-card-meta">
        <span class="capture-rec-step">${escapeCaptureHtml(concept.badgeLabel)}</span>
        <span class="capture-rec-badge">${actionLabel}</span>
      </div>
      <strong class="capture-rec-title">${escapeCaptureHtml(concept.title)}</strong>
      <div class="capture-rec-desc">${escapeCaptureHtml(concept.desc)}</div>
      <div class="capture-rec-pills">${pillsHtml}</div>
    `;
    btn.addEventListener('click', () => applyCaptureConcept(idx));
    list.appendChild(btn);
  });

  renderCapturePromptPreview();
}

function refreshCaptureConceptRecommendations({ keepSelection = true } = {}) {
  const noteText = ($('captureNoteInput')?.value || '').trim();
  if (!captureConceptState.img && !noteText) {
    captureConceptState.concepts = [];
    captureConceptState.selectedIdx = -1;
    captureConceptState.suggestedTopicId = null;
    if ($('btnSwitchSuggestedTopic')) $('btnSwitchSuggestedTopic').classList.add('hidden');
    renderCaptureRecCards();
    return null;
  }

  const res = buildCaptureConceptRecommendations({
    topicId: state.topicId || 'travel-vlog',
    noteText,
    analysis: captureConceptState.analysis,
    visionData: captureConceptState.visionData,
    aspectRatio: state.design.aspectRatio || '9:16',
  });
  captureConceptState.concepts = res.concepts;
  if (!keepSelection || captureConceptState.selectedIdx < 0 || captureConceptState.selectedIdx >= res.concepts.length) {
    captureConceptState.selectedIdx = 0;
    captureConceptState.appliedIdx = -1;
    captureConceptState.appliedOnce = false;
  }

  const sugId = res.parsed?.suggestedTopicId;
  captureConceptState.suggestedTopicId = sugId;
  const sugBtn = $('btnSwitchSuggestedTopic');
  if (sugBtn) {
    if (sugId && sugId !== state.topicId) {
      const sugTopic = getTopicById(sugId);
      sugBtn.textContent = `💡 ${sugTopic.shortName} 주제로 전환`;
      sugBtn.classList.remove('hidden');
    } else {
      sugBtn.classList.add('hidden');
    }
  }

  renderCaptureRecCards();
  return res;
}

function applyCaptureConcept(idx, { announce = true } = {}) {
  const concept = captureConceptState.concepts[idx];
  if (!concept) return;

  stopPlayback();
  pushHistory(`캡처 컨셉 적용 (${concept.badgeLabel})`);
  captureConceptState.selectedIdx = idx;
  captureConceptState.appliedIdx = idx;
  captureConceptState.appliedOnce = true;

  const topic = getTopicById(state.topicId || 'travel-vlog');
  const pPatch = concept.productPatch || {};
  state.product = {
    ...state.product,
    name: pPatch.name || state.product.name,
    category: topic.isCommerce && pPatch.category ? pPatch.category : state.product.category,
    features: pPatch.features || state.product.features,
    cta: pPatch.cta || state.product.cta,
    originalPrice: topic.isCommerce && pPatch.originalPrice ? pPatch.originalPrice : state.product.originalPrice,
    salePrice: topic.isCommerce && pPatch.salePrice ? pPatch.salePrice : state.product.salePrice,
  };

  state.design = {
    ...state.design,
    ...concept.designPatch,
  };

  state.audio = {
    ...state.audio,
    ...concept.audioPatch,
  };

  const cScenes = concept.scenes || [];
  const hasAnyVideo = state.assets.some((a) => a.type === 'video');
  const shouldExpandSinglePhoto = !hasAnyVideo && state.assets.length === 1 && state.scenes.length === 1;
  if (state.scenes.length > 0 && !shouldExpandSinglePhoto) {
    const bodyCScenes = cScenes.length > 1 ? cScenes.slice(0, -1) : cScenes;
    const endingCScene = cScenes[cScenes.length - 1];
    state.scenes.forEach((sc, i) => {
      const isLast = i === state.scenes.length - 1 && state.scenes.length > 1;
      const isBody = !isLast && i < bodyCScenes.length;
      const src = isLast ? endingCScene : isBody ? bodyCScenes[i] : bodyCScenes[bodyCScenes.length - 1];
      if (!src) return;
      const asset = state.assets.find((a) => a.id === sc.assetId);
      const isVid = asset?.type === 'video';
      sc.role = i === 0 ? 'hook' : isLast ? 'cta' : isBody ? src.role : 'feature';
      sc.badge = isLast || isBody ? src.badge : '';
      sc.headline = isLast || isBody ? src.headline : sc.headline;
      sc.subtext = isLast || isBody ? src.subtext : sc.subtext;
      sc.narration = isLast || isBody ? src.narration : sc.narration;
      if (!isVid) {
        sc.motion = src.motion || sc.motion;
        if (state.isDemoMode && src.duration) {
          sc.duration = src.duration;
        }
      }
      sc.sfx = isLast || isBody ? (src.sfx || 'none') : 'none';
      sc.transition = 'inherit';
    });
  } else {
    state.scenes = cScenes.map((src, i) => ({
      id: `sc_cap_${Date.now()}_${i}`,
      assetId: state.assets[i % Math.max(1, state.assets.length)]?.id || '',
      role: src.role,
      badge: src.badge,
      headline: src.headline,
      subtext: src.subtext,
      narration: src.narration,
      motion: src.motion || 'slow-dolly-in',
      sfx: src.sfx || 'none',
      transition: 'inherit',
      impactEffect: 'none',
      speedMode: 'normal',
      clipVolume: 100,
      duration: src.duration || 2.5,
    }));
  }

  state.caption = concept.caption || state.caption;
  state.hashtags = concept.hashtags || state.hashtags;
  if ($('igCaption')) $('igCaption').value = state.caption;
  if ($('igHashtags')) $('igHashtags').value = state.hashtags;
  if (state.scenes.length && !state.scenes.some((s) => s.id === state.selectedSceneId)) {
    state.selectedSceneId = state.scenes[0].id;
    state.playback.currentTime = 0.25;
  }
  flowDirectorState.oneTakePackMode = concept.id === 'cinema';

  if ($('aiImageConceptInput')) {
    $('aiImageConceptInput').value = concept.imageConceptKo;
    $('aiImageConceptInput').dataset.presetTitle = pPatch.name || '';
  }
  if ($('aiImageStyleSelect') && concept.imageStyle) {
    $('aiImageStyleSelect').value = concept.imageStyle;
  }
  if ($('flowCustomWishInput')) {
    $('flowCustomWishInput').value = concept.flowWishKo;
  }
  if ($('flowPromptPreview')) {
    $('flowPromptPreview').value = concept.flowPromptFull;
    flowDirectorState.userEditedPrompt = true;
  }

  syncAllControlsFromState();
  applyAudioAndFxState();
  resetTransitionCache();
  renderSceneTimeline();
  renderSceneInspector();
  renderCaptureRecCards();
  drawCurrent();
  scheduleAutoSave();

  if (announce) {
    showToast(`✨ [${concept.title}] 1클릭 적용 완료! 제목·자막·BGM·AI 프롬프트가 맞춰졌습니다.`, 4200, {
      label: '되돌리기',
      onClick: undoHistory,
    });
  }
}

async function downscaleCaptureDataUrl(rawUrl, maxDim = 960) {
  const img = await loadImageFromDataUrl(rawUrl);
  const iw = img.naturalWidth || 1080;
  const ih = img.naturalHeight || 1080;
  const scale = Math.min(1, maxDim / Math.max(iw, ih));
  const w = Math.max(64, Math.round(iw * scale));
  const h = Math.max(64, Math.round(ih * scale));
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  cv.getContext('2d').drawImage(img, 0, 0, w, h);
  const compactUrl = cv.toDataURL('image/jpeg', 0.88);
  const compactImg = await loadImageFromDataUrl(compactUrl);
  return { dataUrl: compactUrl, img: compactImg, width: w, height: h };
}

async function loadCaptureFromFileOrBlob(fileOrBlob, sourceLabel = '화면 캡처') {
  if (!fileOrBlob) return;
  const isHeic = /\.(heic|heif)$/i.test(fileOrBlob.name || '') || /heic|heif/i.test(fileOrBlob.type || '');
  try {
    const rawDataUrl = await fileToDataUrl(fileOrBlob);
    const { dataUrl, img, width, height } = await downscaleCaptureDataUrl(rawDataUrl, 960);
    const analysis = analyzeCaptureImageLocal(img, width, height);

    captureConceptState.dataUrl = dataUrl;
    captureConceptState.img = img;
    captureConceptState.analysis = analysis;
    captureConceptState.visionData = null;

    if ($('capturePreviewImg')) $('capturePreviewImg').src = dataUrl;
    if ($('captureEmptyPrompt')) $('captureEmptyPrompt').classList.add('hidden');
    if ($('capturePreviewStrip')) $('capturePreviewStrip').classList.remove('hidden');
    if ($('btnClearCapture')) $('btnClearCapture').classList.remove('hidden');
    if ($('captureMoodTitle')) {
      $('captureMoodTitle').textContent = `${analysis.toneKo} (${analysis.dominantColorKo})`;
    }
    if ($('captureMoodSub')) {
      $('captureMoodSub').textContent = `${analysis.aspectKo} · ${analysis.isCatalogLike ? '상세/화면 캡처' : '실사/장면 캡처'}`;
    }

    refreshCaptureConceptRecommendations({ keepSelection: false });
    showToast(`📸 ${sourceLabel} 인식 완료! 아래 맞춤 컨셉 3안을 바로 적용해 보세요.`, 4200);
  } catch {
    showToast(
      isHeic
        ? '아이폰 HEIC 파일은 바로 열리지 않습니다. JPG로 저장하거나 화면 캡처 후 Ctrl+V 해주세요!'
        : '캡처 이미지를 읽지 못했습니다. PNG/JPG 이미지 또는 Ctrl+V 캡처로 다시 시도해 주세요.',
      4500
    );
  }
}

function clearCaptureState() {
  captureConceptState.dataUrl = '';
  captureConceptState.img = null;
  captureConceptState.analysis = null;
  captureConceptState.visionData = null;
  captureConceptState.suggestedTopicId = null;
  if ($('capturePreviewImg')) $('capturePreviewImg').removeAttribute('src');
  if ($('capturePreviewStrip')) $('capturePreviewStrip').classList.add('hidden');
  if ($('captureEmptyPrompt')) $('captureEmptyPrompt').classList.remove('hidden');
  if ($('btnClearCapture')) $('btnClearCapture').classList.add('hidden');
  if ($('btnSwitchSuggestedTopic')) $('btnSwitchSuggestedTopic').classList.add('hidden');
  refreshCaptureConceptRecommendations({ keepSelection: false });
}

// Paste (Ctrl+V) anywhere on the page: automatically catches clipboard images!
document.addEventListener('paste', (e) => {
  const items = Array.from(e.clipboardData?.items || []);
  const imgItem = items.find((it) => it.kind === 'file' && it.type && it.type.startsWith('image/'));
  if (!imgItem) return;
  const blob = imgItem.getAsFile();
  if (!blob) return;
  e.preventDefault();
  document.querySelector('.tab[data-tab="product"]')?.click();
  setStep1SourceMode('upload');
  loadCaptureFromFileOrBlob(blob, 'Ctrl+V 클립보드 캡처');
});

$('btnPasteCaptureClipboard')?.addEventListener('click', async () => {
  if (!navigator.clipboard?.read) {
    $('capturePasteZone')?.focus();
    showToast('화면 캡처(Win+Shift+S / Cmd+Shift+4) 후 Ctrl+V 를 바로 눌러주세요!', 4000);
    return;
  }
  try {
    const items = await navigator.clipboard.read();
    for (const item of items) {
      const imgType = item.types.find((t) => t.startsWith('image/'));
      if (imgType) {
        const blob = await item.getType(imgType);
        await loadCaptureFromFileOrBlob(blob, '클립보드 캡처');
        return;
      }
    }
    showToast('클립보드에 복사된 이미지가 없습니다. 화면을 캡처(Win+Shift+S)한 뒤 다시 눌러주세요!', 4200);
  } catch {
    $('capturePasteZone')?.focus();
    showToast('클립보드 버튼 권한이 제한돼 있습니다. 캡처 후 키보드 Ctrl+V 를 바로 눌러주세요!', 4200);
  }
});

$('captureEmptyPrompt')?.addEventListener('click', () => {
  $('inputCaptureFile')?.click();
});
$('captureEmptyPrompt')?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    $('inputCaptureFile')?.click();
  }
});
$('capturePasteZone')?.addEventListener('dragover', (e) => {
  e.preventDefault();
  e.stopPropagation();
  $('capturePasteZone')?.classList.add('dragover');
});
$('capturePasteZone')?.addEventListener('dragleave', () => {
  $('capturePasteZone')?.classList.remove('dragover');
});
$('capturePasteZone')?.addEventListener('drop', (e) => {
  e.preventDefault();
  e.stopPropagation();
  $('capturePasteZone')?.classList.remove('dragover');
  const f = Array.from(e.dataTransfer?.files || []).find((file) =>
    (file.type && file.type.startsWith('image/')) || /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(file.name || '')
  );
  if (f) {
    loadCaptureFromFileOrBlob(f, '드롭한 캡처 이미지');
  } else {
    showToast('이미지 파일(JPG·PNG·WebP)을 놓아주세요!');
  }
});

$('inputCaptureFile')?.addEventListener('change', (e) => {
  const f = e.target.files?.[0];
  e.target.value = '';
  if (f) loadCaptureFromFileOrBlob(f, '선택한 캡처 이미지');
});

$('btnClearCapture')?.addEventListener('click', (e) => {
  e.stopPropagation();
  clearCaptureState();
  showToast('올린 캡처 이미지를 비웠습니다.');
});

let captureNoteDebounceTimer = null;
$('captureNoteInput')?.addEventListener('input', () => {
  captureConceptState.visionData = null;
  clearTimeout(captureNoteDebounceTimer);
  captureNoteDebounceTimer = setTimeout(() => {
    refreshCaptureConceptRecommendations({ keepSelection: true });
  }, 140);
});
$('captureNoteInput')?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    refreshCaptureConceptRecommendations({ keepSelection: false });
    if (captureConceptState.concepts.length) {
      applyCaptureConcept(Math.max(0, captureConceptState.selectedIdx));
    }
  }
});

$('btnAnalyzeCapture')?.addEventListener('click', () => {
  const noteText = ($('captureNoteInput')?.value || '').trim();
  if (!captureConceptState.img && !noteText) {
    $('captureNoteInput')?.focus();
    showToast('📸 캡처를 붙여넣거나(Ctrl+V) 한 줄 설명을 먼저 입력해 주세요!', 3800);
    return;
  }
  refreshCaptureConceptRecommendations({ keepSelection: false });
  showToast('✨ 맞춤 컨셉 3안을 추천했습니다! 마음에 드는 카드를 눌러 바로 적용해 보세요.', 3800);
});

$('btnCaptureVision')?.addEventListener('click', async () => {
  if (!captureConceptState.dataUrl) {
    showToast('먼저 화면 캡처 이미지를 붙여넣거나(Ctrl+V) 올려주세요!', 3600);
    return;
  }
  const apiKey = (state.settings.geminiKey || '').trim();
  if (!apiKey) {
    refreshCaptureConceptRecommendations({ keepSelection: true });
    showToast('✨ 무료 색감·키워드 추천이 작동 중입니다! [⚙️ 설정]에 Gemini 키를 넣으면 화면 속 글자까지 AI가 읽습니다.', 4500);
    return;
  }
  const btn = $('btnCaptureVision');
  const orig = btn?.textContent || '🔍 정밀 인식';
  if (btn) {
    btn.disabled = true;
    btn.textContent = '⏳ 분석중';
  }
  try {
    const topic = getTopicById(state.topicId || 'travel-vlog');
    const noteText = ($('captureNoteInput')?.value || '').trim();
    const visionRes = await analyzeCaptureWithGeminiVision({
      apiKey,
      model: state.settings.geminiModel,
      dataUrl: captureConceptState.dataUrl,
      topicName: topic.name,
      noteText,
    });
    if (visionRes) {
      captureConceptState.visionData = visionRes;
      if (!noteText && $('captureNoteInput') && visionRes.subjectKo) {
        $('captureNoteInput').value = visionRes.subjectKo;
      }
      refreshCaptureConceptRecommendations({ keepSelection: false });
      showToast(`🔍 AI가 캡처 속 [${visionRes.subjectKo}] 내용을 읽어 컨셉 3안을 업그레이드했습니다!`, 4400);
    } else {
      refreshCaptureConceptRecommendations({ keepSelection: true });
      showToast('로컬 색감·키워드 추천으로 유지합니다. (한 줄 설명을 더 적으면 정확해집니다!)', 3800);
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = orig;
    }
  }
});

$('btnSwitchSuggestedTopic')?.addEventListener('click', async (e) => {
  e.stopPropagation();
  const sugId = captureConceptState.suggestedTopicId;
  if (!sugId) return;
  await selectCreatorTopic(sugId, {
    loadSample: state.isDemoMode || !state.assets.length,
    closeWizard: true,
    announce: false,
  });
  refreshCaptureConceptRecommendations({ keepSelection: false });
  if (captureConceptState.concepts.length) {
    applyCaptureConcept(0, { announce: false });
  }
  const t = getTopicById(sugId);
  showToast(`💡 [${t.name}] 주제에 맞춰 컨셉 3안과 기본 세팅을 전환했습니다!`, 4000);
});

$('btnAddCaptureToTimeline')?.addEventListener('click', (e) => {
  e.stopPropagation();
  if (!captureConceptState.dataUrl || !captureConceptState.img) {
    showToast('먼저 캡처 이미지를 붙여넣어 주세요!');
    return;
  }
  pushHistory('캡처 이미지를 영상 컷에 추가');
  const capAsset = {
    id: `cap_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type: 'image',
    name: '화면캡처_1.jpg',
    dataUrl: captureConceptState.dataUrl,
    img: captureConceptState.img,
    width: captureConceptState.img.naturalWidth || 1080,
    height: captureConceptState.img.naturalHeight || 1920,
    angle: 'front',
  };

  if (state.isDemoMode) {
    state.isDemoMode = false;
    state.assets = [capAsset];
    const motionCycle = ['slow-dolly-in', 'zoom-in', 'pan-right', 'zoom-out'];
    if (state.scenes.length) {
      state.scenes.forEach((sc, idx) => {
        sc.assetId = capAsset.id;
        sc.motion = motionCycle[idx % motionCycle.length];
      });
    } else {
      state.scenes = [
        {
          id: `sc_cap_${Date.now()}`,
          assetId: capAsset.id,
          role: 'hook',
          badge: 'CAPTURE',
          headline: state.product.name ? `[${state.product.name}]` : '',
          subtext: '',
          narration: '',
          motion: 'slow-dolly-in',
          sfx: 'none',
          transition: 'inherit',
          impactEffect: 'none',
          speedMode: 'normal',
          clipVolume: 100,
          duration: Number(state.design.multiAnglePace) || 2.5,
        },
      ];
    }
    state.selectedSceneId = state.scenes[0]?.id || null;
  } else {
    state.assets.push(capAsset);
    const newSc = {
      id: `sc_cap_${Date.now()}`,
      assetId: capAsset.id,
      role: state.scenes.length === 0 ? 'hook' : 'feature',
      badge: 'CAPTURE',
      headline: state.product.name ? `[${state.product.name}]` : '',
      subtext: '',
      narration: '',
      motion: 'slow-dolly-in',
      sfx: 'none',
      transition: 'inherit',
      impactEffect: 'none',
      speedMode: 'normal',
      clipVolume: 100,
      duration: Number(state.design.multiAnglePace) || 2.5,
    };
    state.scenes.push(newSc);
    state.selectedSceneId = newSc.id;
  }

  state._hasUserEdits = true;
  renderAssetList();
  renderSceneTimeline();
  renderSceneInspector();
  drawCurrent();
  scheduleAutoSave();
  showToast('📸 캡처 이미지를 타임라인 영상 컷에 추가했습니다!', 3800, {
    label: '되돌리기',
    onClick: undoHistory,
  });
});

$('btnCaptureToAiImage')?.addEventListener('click', async () => {
  const idx = Math.max(0, captureConceptState.selectedIdx);
  const concept = captureConceptState.concepts[idx];
  if (!concept) return;
  if (!captureConceptState.appliedOnce) {
    applyCaptureConcept(idx, { announce: false });
  }
  await copyTextSafe(concept.imagePromptFull);
  setStep1SourceMode('ai');
  $('aiImageConceptInput')?.focus();
  showToast('🎨 추천 이미지 프롬프트 적용 + 복사 완료! [Gemini 무료 생성] 또는 [앱 안에서 바로 생성]을 눌러보세요.', 4800);
});

$('btnCaptureToFlow')?.addEventListener('click', async () => {
  const idx = Math.max(0, captureConceptState.selectedIdx);
  const concept = captureConceptState.concepts[idx];
  if (!concept) return;
  if (!captureConceptState.appliedOnce) {
    applyCaptureConcept(idx, { announce: false });
  }
  await copyTextSafe(concept.flowPromptFull);
  flowDirectorState.oneTakePackMode = concept.id === 'cinema';
  setStep1SourceMode('flow');
  if ($('flowPromptPreview')) {
    $('flowPromptPreview').value = concept.flowPromptFull;
    flowDirectorState.userEditedPrompt = true;
  }
  showToast('🎬 추천 Flow 무빙 프롬프트 적용 + 복사 완료! [Google Flow 열기]를 눌러 붙여넣으세요.', 4800);
});

$('btnCopyCaptureGeminiPack')?.addEventListener('click', async () => {
  const concept = captureConceptState.concepts[Math.max(0, captureConceptState.selectedIdx)];
  if (!concept) return;
  await copyTextSafe(concept.imagePromptFull);
  showToast('📋 Gemini/ChatGPT용 4컷 이미지 프롬프트를 복사했습니다!', 3600);
});

$('btnCopyCaptureFlowPack')?.addEventListener('click', async () => {
  const concept = captureConceptState.concepts[Math.max(0, captureConceptState.selectedIdx)];
  if (!concept) return;
  await copyTextSafe(concept.flowPromptFull);
  showToast('📋 Google Flow 무빙 프롬프트를 복사했습니다!', 3600);
});

if ($('captureNoteInput')) {
  $('captureNoteInput').placeholder = `짧은 한 줄 설명 (${getCapturePlaceholderForTopic(savedTopicId)})`;
}

/* ============================================================================
   CHALKIP v2.14 — Subtitle BgBox Tool, Final-Cut Ending CTA Manager & Persistent Account Profile
   ============================================================================ */

// --- Item 5: Per-Cut Subtitle Background Box Controller (Default OFF = Clean Text Only!) ---
$('chkSubtitleBoxEnabled')?.addEventListener('change', (e) => {
  pushHistory('자막 배경 박스 토글');
  const on = Boolean(e.target.checked);
  const curSc = state.scenes.find((s) => s.id === state.selectedSceneId);
  if (curSc) {
    curSc.subtitleBoxEnabled = on;
  } else {
    state.design.subtitleBoxEnabled = on;
  }
  syncAllControlsFromState();
  drawCurrent();
  scheduleAutoSave();
  showToast(
    on
      ? '🟫 이 컷에 자막 배경 박스를 켰습니다. (전체 컷에 넣으려면 [전체 적용]을 누르세요)'
      : '✨ 이 컷의 자막 배경 박스를 껐습니다.'
  );
});

$('btnApplySubBoxAll')?.addEventListener('click', () => {
  if (!state.scenes.length) return;
  const curSc = state.scenes.find((s) => s.id === state.selectedSceneId);
  const targetOn =
    curSc && typeof curSc.subtitleBoxEnabled === 'boolean'
      ? curSc.subtitleBoxEnabled
      : Boolean($('chkSubtitleBoxEnabled')?.checked);
  pushHistory('자막 배경 박스 전체 적용');
  state.design.subtitleBoxEnabled = targetOn;
  state.scenes.forEach((sc) => {
    sc.subtitleBoxEnabled = targetOn;
  });
  syncAllControlsFromState();
  drawCurrent();
  scheduleAutoSave();
  showToast(
    targetOn
      ? `🟫 전체 ${state.scenes.length}컷에 자막 배경 박스를 일괄 켰습니다.`
      : `✨ 전체 ${state.scenes.length}컷의 자막 배경 박스를 일괄 껐습니다.`
  );
});

$('endingCtaPosY')?.addEventListener('input', (e) => {
  const val = Math.max(15, Math.min(90, Number(e.target.value) || 81));
  state.design.endingCtaPosY = val;
  if ($('endingCtaPosYVal')) $('endingCtaPosYVal').textContent = `${val}%`;
  drawCurrent();
  scheduleAutoSave();
});

$('subtitleBoxShape')?.addEventListener('change', (e) => {
  pushHistory('자막 박스 모양');
  const curSc = state.scenes.find((s) => s.id === state.selectedSceneId);
  if (curSc) curSc.subtitleBoxEnabled = true;
  else state.design.subtitleBoxEnabled = true;
  state.design.subtitleBoxShape = e.target.value;
  syncAllControlsFromState();
  drawCurrent();
  scheduleAutoSave();
});

$('subtitleBoxRadius')?.addEventListener('change', (e) => {
  pushHistory('자막 박스 모서리');
  state.design.subtitleBoxRadius = e.target.value;
  drawCurrent();
  scheduleAutoSave();
});

$('subtitleBoxColor')?.addEventListener('input', (e) => {
  const curSc = state.scenes.find((s) => s.id === state.selectedSceneId);
  if (curSc) curSc.subtitleBoxEnabled = true;
  else state.design.subtitleBoxEnabled = true;
  state.design.subtitleBoxColor = e.target.value;
  syncAllControlsFromState();
  drawCurrent();
  scheduleAutoSave();
});

$('subtitleBoxSwatches')?.addEventListener('click', (e) => {
  const sw = e.target.closest('.sub-box-swatch');
  if (!sw) return;
  pushHistory('자막 박스 색상');
  const curSc = state.scenes.find((s) => s.id === state.selectedSceneId);
  if (curSc) curSc.subtitleBoxEnabled = true;
  else state.design.subtitleBoxEnabled = true;
  const rawCol = sw.dataset.boxColor;
  state.design.subtitleBoxColor = rawCol === 'accent' ? state.design.accentColor || '#f5d08a' : rawCol || '#0b0d14';
  syncAllControlsFromState();
  drawCurrent();
  scheduleAutoSave();
});

$('subtitleBgOpacityQuick')?.addEventListener('input', (e) => {
  const val = Number(e.target.value) || 72;
  state.design.subtitleBgOpacity = val;
  syncAllControlsFromState();
  drawCurrent();
  scheduleAutoSave();
});

// Keep legacy #subtitleStyle dropdown in harmony with the new Subtitle Box tool
$('subtitleStyle')?.addEventListener('change', (e) => {
  const val = e.target.value;
  if (['glass-pill', 'neon-bar', 'cinema-box'].includes(val)) {
    state.design.subtitleBoxEnabled = true;
    state.design.subtitleBoxShape = val === 'glass-pill' ? 'full-pill' : val === 'neon-bar' ? 'point-bar' : 'rounded';
  } else if (val === 'editorial' || val === 'bold-stroke') {
    state.design.subtitleBoxEnabled = false;
  }
  syncAllControlsFromState();
  drawCurrent();
  scheduleAutoSave();
});

// --- Item 3: Relocated Final-Cut Ending CTA Manager & Saved Ending Presets ---
let cachedAccountProfile = loadLocalAccountSync();

function renderEndingPresetChips() {
  const wrap = $('endingPresetList');
  if (!wrap) return;
  wrap.innerHTML = '';
  const presets = Array.isArray(cachedAccountProfile?.endingPresets) ? cachedAccountProfile.endingPresets : [];
  presets.forEach((phrase, idx) => {
    const chip = document.createElement('div');
    chip.className = 'ending-preset-chip';
    chip.innerHTML = `
      <button type="button" class="ending-preset-apply" title="클릭 시 이 엔딩 문구를 즉시 적용합니다">${escapeCaptureHtml(phrase)}</button>
      <button type="button" class="ending-preset-del" title="저장 목록에서 삭제" aria-label="문구 삭제">✕</button>
    `;
    chip.querySelector('.ending-preset-apply').addEventListener('click', () => {
      pushHistory('저장 엔딩 문구 적용');
      state.product.cta = phrase;
      if ($('prodCta')) $('prodCta').value = phrase;
      applyEndingToTargetCutNow(true);
    });
    chip.querySelector('.ending-preset-del').addEventListener('click', async () => {
      const next = presets.filter((_, i) => i !== idx);
      cachedAccountProfile = await saveAccountProfile({ endingPresets: next });
      renderEndingPresetChips();
      showToast('저장된 엔딩 문구를 삭제했습니다.');
    });
    wrap.appendChild(chip);
  });
}

function applyEndingToTargetCutNow(announce = true) {
  if (!state.scenes.length) return;
  const ctaVal = String($('prodCta')?.value ?? state.product.cta ?? '').trim();
  state.product.cta = ctaVal;
  const mode = state.design.endingApplyMode || 'last-only';
  if (mode === 'off') {
    drawCurrent();
    if (announce) showToast('엔딩 유도 문구가 [사용 안 함] 상태입니다. 위 목록에서 적용 방식을 선택해 주세요.');
    return;
  }
  let targetIdx = state.scenes.length - 1;
  if (mode === 'selected-cut') {
    const found = state.scenes.findIndex((s) => s.isEndingTarget);
    targetIdx = found >= 0 ? found : Math.max(0, state.scenes.findIndex((s) => s.id === state.selectedSceneId));
    state.scenes.forEach((s, i) => {
      s.isEndingTarget = i === targetIdx;
    });
  } else {
    enforceFinalCutEndingRule();
    targetIdx = state.scenes.length - 1;
  }

  const targetSc = state.scenes[targetIdx];
  if (targetSc && state.design.syncEndingHeadline !== false && ctaVal && !targetSc.isEndcard) {
    if (!targetSc._isAutoEndingHeadline && targetSc.headline && targetSc.headline !== ctaVal) {
      targetSc._beforeEndingHeadline = targetSc.headline;
    }
    targetSc.headline = ctaVal;
    targetSc._isAutoEndingHeadline = true;
  }

  renderSceneTimeline();
  renderSceneInspector();
  drawCurrent();
  scheduleAutoSave();
  if (announce) {
    showToast(`🏁 [${targetIdx + 1}번 컷${targetIdx === state.scenes.length - 1 ? ' · 맨 마지막 컷' : ''}]에 엔딩 문구를 반영했습니다!`);
  }
}

$('endingApplyMode')?.addEventListener('change', (e) => {
  pushHistory('엔딩 문구 위치 규칙');
  state.design.endingApplyMode = e.target.value;
  if (state.design.endingApplyMode === 'selected-cut' && !state.scenes.some((s) => s.isEndingTarget)) {
    const cur = state.scenes.find((s) => s.id === state.selectedSceneId) || state.scenes[state.scenes.length - 1];
    if (cur) cur.isEndingTarget = true;
  }
  enforceFinalCutEndingRule();
  syncAllControlsFromState();
  renderSceneTimeline();
  renderSceneInspector();
  drawCurrent();
  scheduleAutoSave();
});

$('btnMarkCurrentAsEnding')?.addEventListener('click', () => {
  const curIdx = state.scenes.findIndex((s) => s.id === state.selectedSceneId);
  if (curIdx < 0) return;
  pushHistory('특정 컷 엔딩 지정');
  state.design.endingApplyMode = 'selected-cut';
  state.scenes.forEach((s, i) => {
    s.isEndingTarget = i === curIdx;
  });
  applyEndingToTargetCutNow(false);
  syncAllControlsFromState();
  showToast(`🎯 현재 선택된 [${curIdx + 1}번 컷]에만 엔딩 문구가 표시되도록 고정했습니다!`);
});

$('chkSyncEndingHeadline')?.addEventListener('change', (e) => {
  state.design.syncEndingHeadline = Boolean(e.target.checked);
  if (state.design.syncEndingHeadline) applyEndingToTargetCutNow(false);
  else {
    drawCurrent();
    scheduleAutoSave();
  }
});

$('chkShowEndingPill')?.addEventListener('change', (e) => {
  state.design.showEndingPill = Boolean(e.target.checked);
  drawCurrent();
  scheduleAutoSave();
});

$('prodCta')?.addEventListener('input', () => {
  state.product.cta = $('prodCta').value;
  if (state.design.syncEndingHeadline !== false && state.scenes.length) {
    const mode = state.design.endingApplyMode || 'last-only';
    const tIdx = mode === 'selected-cut'
      ? state.scenes.findIndex((s) => s.isEndingTarget)
      : state.scenes.length - 1;
    const tSc = state.scenes[tIdx];
    if (tSc && !tSc.isEndcard && (tSc._isAutoEndingHeadline || tIdx === state.scenes.length - 1)) {
      tSc.headline = state.product.cta;
      tSc._isAutoEndingHeadline = true;
      if (tSc.id === state.selectedSceneId && $('sceneHeadline')) {
        $('sceneHeadline').value = tSc.headline;
      }
      renderSceneTimeline();
    }
  }
  drawCurrent();
  scheduleAutoSave();
});

$('btnApplyEndingNow')?.addEventListener('click', () => {
  pushHistory('엔딩 문구 반영');
  applyEndingToTargetCutNow(true);
});

$('btnSaveEndingPreset')?.addEventListener('click', async () => {
  const phrase = String($('prodCta')?.value || state.product.cta || '').trim();
  if (!phrase) {
    showToast('저장할 엔딩 문구를 먼저 입력해 주세요!');
    return;
  }
  const curList = Array.isArray(cachedAccountProfile?.endingPresets) ? cachedAccountProfile.endingPresets : [];
  const deduped = [phrase, ...curList.filter((p) => p !== phrase)].slice(0, 12);
  cachedAccountProfile = await saveAccountProfile({ endingPresets: deduped });
  renderEndingPresetChips();
  showToast(`💾 [${phrase}] 문구를 내 엔딩 목록에 영구 저장했습니다!`);
});

$('btnJumpToEndingBox')?.addEventListener('click', () => {
  const box = $('inspectorEndingCtaBox');
  if (box) {
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    $('prodCta')?.focus();
  }
});

// --- Item 4: Persistent Local Account Profile & Zero-Reentry PRO License Sync ---
function renderAccountTopbarAndModal(profile) {
  const p = profile || cachedAccountProfile || loadLocalAccountSync();
  const nick = (p.nickname || '').trim();
  if ($('accountTopLabel')) {
    $('accountTopLabel').textContent = nick
      ? `👤 ${nick.slice(0, 8)}${activeLicense.isPro ? ' · PRO' : ''}`
      : activeLicense.isPro
      ? '👤 내 계정 · PRO'
      : '👤 내 계정';
  }
  if ($('accountAvatarInitial')) {
    $('accountAvatarInitial').textContent = nick ? nick.slice(0, 2).toUpperCase() : 'CK';
  }
  if ($('accountStatusTitle')) {
    $('accountStatusTitle').textContent = nick
      ? `${nick}${p.accountId ? ` (${p.accountId})` : ''}`
      : '내 로컬 크리에이터 계정';
  }
  if ($('accountLicensePill')) {
    $('accountLicensePill').textContent = activeLicense.isPro ? activeLicense.plan || 'PRO' : 'FREE';
  }
}

async function initAccountAndLicenseFromDb() {
  const profile = await loadAccountProfileFromDb();
  cachedAccountProfile = profile;
  // Auto-restore PRO license from IndexedDB profile if localStorage ever reset across updates!
  if (!activeLicense.isPro && profile?.licenseKey) {
    const restored = activateLicenseKey(profile.licenseKey);
    if (restored?.valid) {
      activeLicense = restored;
      refreshLicenseUi();
    }
  } else if (activeLicense.isPro && activeLicense.key && profile?.licenseKey !== activeLicense.key) {
    cachedAccountProfile = await saveAccountProfile({ licenseKey: activeLicense.key });
  }
  if (profile?.brandName && !state.settings.brandName) {
    state.settings.brandName = profile.brandName;
  }
  if (profile?.igHandle && state.settings.igHandle === '@my_channel') {
    state.settings.igHandle = profile.igHandle;
  }
  applyStudioThemeAndBrand();
  renderEndingPresetChips();
  renderAccountTopbarAndModal(cachedAccountProfile);
  return cachedAccountProfile;
}

function openAccountProfileModal() {
  $('projectVaultModal')?.classList.add('hidden');
  const p = cachedAccountProfile || loadLocalAccountSync();
  if ($('accNicknameInput')) $('accNicknameInput').value = p.nickname || '';
  if ($('accIdInput')) $('accIdInput').value = p.accountId || '';
  if ($('accBrandInput')) $('accBrandInput').value = p.brandName || state.settings.brandName || '';
  if ($('accHandleInput')) $('accHandleInput').value = p.igHandle || state.settings.igHandle || '@my_channel';
  if ($('accLicenseKeyInput')) $('accLicenseKeyInput').value = activeLicense.key || p.licenseKey || '';
  if ($('chkAccAutoRestore')) $('chkAccAutoRestore').checked = Boolean(p.autoRestoreOnLoad);
  renderAccountTopbarAndModal(p);
  $('accountProfileModal')?.classList.remove('hidden');
}

['btnOpenAccountModal', 'btnOpenAccountFromWs'].forEach((id) => {
  if ($(id)) $(id).addEventListener('click', openAccountProfileModal);
});
['btnCloseAccountModal', 'btnCancelAccountModal'].forEach((id) => {
  if ($(id)) $(id).addEventListener('click', () => $('accountProfileModal')?.classList.add('hidden'));
});

$('btnSaveAccountProfile')?.addEventListener('click', async () => {
  const nickname = ($('accNicknameInput')?.value || '').trim();
  const accountId = ($('accIdInput')?.value || '').trim();
  const brandName = ($('accBrandInput')?.value || '').trim();
  const igHandle = ($('accHandleInput')?.value || '').trim() || '@my_channel';
  const rawKey = ($('accLicenseKeyInput')?.value || '').trim();
  const autoRestoreOnLoad = Boolean($('chkAccAutoRestore')?.checked);

  let validSavedKey = '';
  if (rawKey) {
    const check = validateLicenseKey(rawKey);
    if (!check.valid) {
      showToast(`❌ 라이선스 키 확인: ${check.reason}`, 4200);
      $('accLicenseKeyInput')?.focus();
      return;
    }
    activeLicense = activateLicenseKey(rawKey);
    validSavedKey = activeLicense.key;
  } else if (activeLicense.isPro) {
    activeLicense = deactivateLicenseKey();
  }

  state.settings.brandName = brandName;
  state.settings.igHandle = igHandle;
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(state.settings));
  } catch {}

  cachedAccountProfile = await saveAccountProfile({
    nickname,
    accountId,
    brandName,
    igHandle,
    licenseKey: validSavedKey,
    autoRestoreOnLoad,
  });

  applyStudioThemeAndBrand();
  refreshLicenseUi();
  renderAccountTopbarAndModal(cachedAccountProfile);
  $('accountProfileModal')?.classList.add('hidden');
  showToast(
    `👤 내 계정${nickname ? `(${nickname})` : ''}과 ${activeLicense.isPro ? `${activeLicense.label} 라이선스` : '설정'}가 브라우저 이중 저장소에 영구 등록되었습니다!`,
    4500
  );
});

$('btnExportAccountBackup')?.addEventListener('click', () => {
  const backup = {
    chalkipAccountBackupVersion: 1,
    exportedAt: Date.now(),
    account: cachedAccountProfile,
    licenseKey: activeLicense.key || cachedAccountProfile?.licenseKey || '',
    settings: {
      brandName: state.settings.brandName,
      igHandle: state.settings.igHandle,
      defaultCta: state.settings.defaultCta,
      studioTheme: state.settings.studioTheme,
    },
    brandKits: loadCustomBrandKits(),
    hiddenBuiltinKits: loadHiddenBuiltinKitIds(),
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeNick = (cachedAccountProfile?.nickname || '내계정').replace(/[^\w가-힣-]+/g, '_');
  a.href = url;
  a.download = `CHALKIP_계정백업_${safeNick}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
  showToast('📥 내 계정 · PRO 라이선스 · 브랜드키트 통합 백업파일을 다운로드했습니다!', 4200);
});

$('inputImportAccountBackup')?.addEventListener('change', async (e) => {
  const f = e.target.files?.[0];
  e.target.value = '';
  if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (!data || (!data.account && !data.licenseKey)) {
      throw new Error('올바른 CHALKIP 계정 백업파일이 아닙니다.');
    }
    const keyToRestore = data.licenseKey || data.account?.licenseKey || '';
    if (keyToRestore) {
      const act = activateLicenseKey(keyToRestore);
      if (act?.valid) activeLicense = act;
    }
    if (Array.isArray(data.brandKits)) saveCustomBrandKits(data.brandKits);
    if (Array.isArray(data.hiddenBuiltinKits)) saveHiddenBuiltinKitIds(data.hiddenBuiltinKits);
    if (data.settings) {
      const { geminiKey: _ignoredKey, ...safeImportedSettings } = data.settings;
      state.settings = { ...state.settings, ...safeImportedSettings };
      try { localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(state.settings)); } catch {}
    }
    cachedAccountProfile = await saveAccountProfile({
      ...(data.account || {}),
      licenseKey: activeLicense.key || keyToRestore,
    });
    applyStudioThemeAndBrand();
    refreshLicenseUi();
    renderBrandKitList();
    renderEndingPresetChips();
    openAccountProfileModal();
    showToast('🎉 계정 백업파일 복원 완료! 프로필·라이선스·브랜드키트가 즉시 적용되었습니다.', 4600);
  } catch (err) {
    showToast(`백업파일 불러오기 실패: ${err.message}`, 4200);
  }
});

renderEndingPresetChips();
renderAccountTopbarAndModal(cachedAccountProfile);
