// Multi-Aspect Ratio Motion Graphics & Transition Engine (9:16, 4:5, 1:1, 16:9)
// Zero-stall GPU snapshot transitions + Unified Subtitle Position/Style/Animation + Multi-Angle Engine
import { drawStickerOverlay } from './stickers-engine.js';
import { drawAvatarPipLayer } from './avatar-pip-engine.js';

export const WIDTH = 1080;
export const HEIGHT = 1920;

export const ASPECT_PRESETS = {
  '9:16': { width: 1080, height: 1920, label: '9:16 릴스·쇼츠', badge: '9:16 REELS', cssRatio: '9 / 16' },
  '4:5': { width: 1080, height: 1350, label: '4:5 인스타 피드', badge: '4:5 FEED', cssRatio: '4 / 5' },
  '1:1': { width: 1080, height: 1080, label: '1:1 스마트스토어', badge: '1:1 SQUARE', cssRatio: '1 / 1' },
  '16:9': { width: 1920, height: 1080, label: '16:9 유튜브·가로', badge: '16:9 WIDE', cssRatio: '16 / 9' },
};

// 20 Commercially Free (SIL OFL) Popular Korean & Editorial Fonts
export const FONT_PRESETS = {
  'modern-trend': {
    label: '프리텐다드 (모던 표준 · 추천)',
    head: '"Pretendard", -apple-system, sans-serif',
    headWeight: '800',
    sub: '"Pretendard", -apple-system, sans-serif',
    badge: '"Montserrat", "Pretendard", sans-serif',
    letterSpacing: -1,
  },
  'noto-sans': {
    label: '노토산스 KR (깔끔 정보/유튜브)',
    head: '"Noto Sans KR", "Pretendard", sans-serif',
    headWeight: '800',
    sub: '"Noto Sans KR", "Pretendard", sans-serif',
    badge: '"Montserrat", "Noto Sans KR", sans-serif',
    letterSpacing: -0.5,
  },
  'ibm-plex': {
    label: 'IBM 플렉스 (세련된 에디토리얼)',
    head: '"IBM Plex Sans KR", "Pretendard", sans-serif',
    headWeight: '700',
    sub: '"IBM Plex Sans KR", "Pretendard", sans-serif',
    badge: '"Montserrat", "IBM Plex Sans KR", sans-serif',
    letterSpacing: -0.5,
  },
  'gowun-dodum': {
    label: '고운돋움 (감성 브이로그 · 담백)',
    head: '"Gowun Dodum", "Pretendard", sans-serif',
    headWeight: '400',
    sub: '"Gowun Dodum", "Pretendard", sans-serif',
    badge: '"Gowun Dodum", sans-serif',
    letterSpacing: 0,
  },
  'gowun-batang': {
    label: '고운바탕 (신혼여행 · 감성 영화)',
    head: '"Gowun Batang", "Noto Serif KR", serif',
    headWeight: '700',
    sub: '"Gowun Batang", serif',
    badge: '"Montserrat", "Gowun Batang", serif',
    letterSpacing: 0,
  },
  'noto-serif': {
    label: '본명조 (매거진 · 고급 화보)',
    head: '"Noto Serif KR", serif',
    headWeight: '700',
    sub: '"Noto Serif KR", serif',
    badge: '"Montserrat", "Noto Serif KR", serif',
    letterSpacing: 0,
  },
  'nanum-myeongjo': {
    label: '나눔명조 (따뜻한 에세이 · 추억)',
    head: '"Nanum Myeongjo", serif',
    headWeight: '800',
    sub: '"Nanum Myeongjo", serif',
    badge: '"Nanum Myeongjo", serif',
    letterSpacing: 0,
  },
  'song-myung': {
    label: '송명 (시네마 포스터 타이틀)',
    head: '"Song Myung", "Nanum Myeongjo", serif',
    headWeight: '400',
    sub: '"Gowun Batang", serif',
    badge: '"Montserrat", serif',
    letterSpacing: 0,
  },
  'sport-impact': {
    label: '배민 도현체 (예능 · 스포츠 임팩트)',
    head: '"Do Hyeon", "Pretendard", sans-serif',
    headWeight: '400',
    sub: '"Pretendard", sans-serif',
    badge: '"Montserrat", "Pretendard", sans-serif',
    letterSpacing: 0,
  },
  'bold-poster': {
    label: '검은고딕 (시선강탈 굵은 제목)',
    head: '"Black Han Sans", "Pretendard", sans-serif',
    headWeight: '400',
    sub: '"Pretendard", sans-serif',
    badge: '"Montserrat", "Pretendard", sans-serif',
    letterSpacing: 0,
  },
  'soft-friendly': {
    label: '배민 주아체 (귀여운 육아 · 펫)',
    head: '"Jua", "Pretendard", sans-serif',
    headWeight: '400',
    sub: '"Pretendard", sans-serif',
    badge: '"Jua", sans-serif',
    letterSpacing: 0,
  },
  'bagel-fat': {
    label: '베이글팻원 (통통 팝 · 디저트)',
    head: '"Bagel Fat One", "Jua", cursive',
    headWeight: '400',
    sub: '"Gowun Dodum", sans-serif',
    badge: '"Jua", sans-serif',
    letterSpacing: 0,
  },
  'sunflower': {
    label: '해바라기 (산뜻 깔끔 · 카페/일상)',
    head: '"Sunflower", "Pretendard", sans-serif',
    headWeight: '700',
    sub: '"Sunflower", sans-serif',
    badge: '"Sunflower", sans-serif',
    letterSpacing: 0,
  },
  'nanum-gothic': {
    label: '나눔고딕 (친숙 가독성 · 설명)',
    head: '"Nanum Gothic", "Pretendard", sans-serif',
    headWeight: '800',
    sub: '"Nanum Gothic", sans-serif',
    badge: '"Nanum Gothic", sans-serif',
    letterSpacing: 0,
  },
  'gamja-flower': {
    label: '감자꽃 (아기자기 손글씨 · 아기)',
    head: '"Gamja Flower", "Jua", cursive',
    headWeight: '400',
    sub: '"Gowun Dodum", sans-serif',
    badge: '"Gamja Flower", cursive',
    letterSpacing: 0,
  },
  'gaegu': {
    label: '개구 (장난꾸러기 손글씨 · 반려동물)',
    head: '"Gaegu", "Jua", cursive',
    headWeight: '700',
    sub: '"Gaegu", cursive',
    badge: '"Gaegu", cursive',
    letterSpacing: 0,
  },
  'hi-melody': {
    label: '하이멜로디 (포근 손글씨 · 일기)',
    head: '"Hi Melody", "Gowun Dodum", cursive',
    headWeight: '400',
    sub: '"Gowun Dodum", sans-serif',
    badge: '"Hi Melody", cursive',
    letterSpacing: 0,
  },
  'nanum-pen': {
    label: '나눔펜스크립트 (감성 캘리 손글씨)',
    head: '"Nanum Pen Script", "Gowun Batang", cursive',
    headWeight: '400',
    sub: '"Gowun Dodum", sans-serif',
    badge: '"Nanum Pen Script", cursive',
    letterSpacing: 0,
  },
  'single-day': {
    label: '싱글데이 (귀염 뽀짝 · 일상/먹방)',
    head: '"Single Day", "Jua", cursive',
    headWeight: '400',
    sub: '"Gowun Dodum", sans-serif',
    badge: '"Single Day", cursive',
    letterSpacing: 0,
  },
  'poor-story': {
    label: '서툰이야기 (소박 담백 · 감성 브이로그)',
    head: '"Poor Story", "Gowun Dodum", cursive',
    headWeight: '400',
    sub: '"Gowun Dodum", sans-serif',
    badge: '"Poor Story", cursive',
    letterSpacing: 0,
  },
};

const easeOutCubic = (t) => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);
const easeInOutCubic = (t) => {
  const x = Math.min(Math.max(t, 0), 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const easeOutQuint = (t) => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 5);
const easeOutBack = (t) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = Math.min(Math.max(t, 0), 1);
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

// Frame-exact export mode (WebCodecs): the exporter seeks every <video> to the exact frame time itself,
// so the renderer must never auto-play or drift-correct videos while this is on.
let frameExactMode = false;
export function setFrameExactMode(on) {
  frameExactMode = Boolean(on);
}

// --- Zero-Stall Transition Offscreen Snapshot Cache ---
// Stores the last cleanly rendered video/image frame of the outgoing scene so transitions
// NEVER seek or stall the outgoing <video> decoder during crossfades / slides / whip-pans!
const transCache = {
  lastSceneId: null,
  lastRenderedCanvas: null, // offscreen snapshot of currently playing scene
  outgoingCanvas: null,     // frozen outgoing frame used during transition into new scene
  outgoingSceneId: null,
  width: 0,
  height: 0,
};

function ensureOffscreenCanvas(existing, W, H) {
  if (!existing) {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    return c;
  }
  if (existing.width !== W || existing.height !== H) {
    existing.width = W;
    existing.height = H;
  }
  return existing;
}

export function resetTransitionCache() {
  transCache.lastSceneId = null;
  transCache.outgoingSceneId = null;
}

function getFonts(design) {
  return FONT_PRESETS[design.fontPreset] || FONT_PRESETS['modern-trend'];
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function wrapTextLines(ctx, text, maxWidth) {
  if (!text) return [];
  const paragraphs = String(text).split('\n');
  const lines = [];
  for (const para of paragraphs) {
    if (!para.trim()) continue;
    let current = '';
    for (const ch of para) {
      const test = current + ch;
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current.trim());
        current = ch;
      } else {
        current = test;
      }
    }
    if (current.trim()) lines.push(current.trim());
  }
  return lines;
}

function parsePriceNumber(str) {
  if (!str) return 0;
  const n = Number(String(str).replace(/[^\d]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function computeCameraTransform(progress, localTime, motion, sceneIndex, design, hasMultipleRealPhotos) {
  let scale = 1.02;
  let offsetX = 0;
  let offsetY = 0;
  let tiltDeg = 0;
  let angleCutPulse = 0;
  let shotIdx = 0;

  const preserve = design.preserveProduct !== false;
  const useMultiAngle = design.multiAngle || motion === 'multi-angle';

  if (useMultiAngle) {
    const pace = Math.max(1.0, Number(design.multiAnglePace) || 2.0);
    shotIdx = Math.floor(localTime / pace);
    const shotLocalTime = localTime - shotIdx * pace;
    const shotP = clamp(shotLocalTime / pace, 0, 1);

    if (shotIdx > 0 && shotLocalTime < 0.07) {
      angleCutPulse = (1 - shotLocalTime / 0.07) * 0.22;
    }

    const angleMode = (sceneIndex * 2 + shotIdx) % 4;
    if (preserve) {
      switch (angleMode) {
        case 0:
          scale = 1.03 + 0.11 * easeOutCubic(shotP);
          break;
        case 1:
          scale = hasMultipleRealPhotos ? 1.08 + 0.08 * shotP : 1.24 + 0.08 * shotP;
          offsetY = hasMultipleRealPhotos ? -18 : -55;
          tiltDeg = -1.2;
          break;
        case 2:
          scale = hasMultipleRealPhotos ? 1.12 - 0.07 * shotP : 1.28 - 0.08 * shotP;
          offsetX = 36 - 50 * shotP;
          tiltDeg = 1.5;
          break;
        case 3:
          scale = 1.16 - 0.09 * easeOutCubic(shotP);
          offsetX = -20;
          tiltDeg = -0.8;
          break;
      }
      return { scale, offsetX, offsetY, tiltDeg, angleCutPulse, shotIdx };
    }

    switch (angleMode) {
      case 0:
        scale = 1.04 + 0.12 * easeOutCubic(shotP);
        break;
      case 1:
        scale = 1.32 + 0.08 * shotP;
        offsetX = -30 + 40 * shotP;
        offsetY = -80;
        tiltDeg = -1.4;
        break;
      case 2:
        scale = 1.38 - 0.08 * shotP;
        offsetX = 45 - 60 * shotP;
        offsetY = 24;
        tiltDeg = 1.8;
        break;
      case 3:
        scale = 1.24 + 0.1 * easeOutCubic(shotP);
        offsetX = -20;
        offsetY = -36 + 28 * shotP;
        tiltDeg = -1.0;
        break;
    }
    return { scale, offsetX, offsetY, tiltDeg, angleCutPulse, shotIdx };
  }

  switch (motion) {
    case 'static':
      scale = 1.0;
      break;
    case 'slow-dolly-in':
      scale = 1.0 + 0.06 * easeOutCubic(progress);
      break;
    case 'luxury-reveal':
      scale = 1.07 - 0.06 * easeOutCubic(progress);
      break;
    case 'speed-ramp': {
      const fast = easeOutCubic(Math.min(progress * 2.8, 1));
      scale = 1.12 - 0.08 * fast + 0.03 * progress;
      break;
    }
    case 'zoom-in':
      scale = preserve ? 1.0 + 0.07 * progress : 1.04 + 0.14 * progress;
      break;
    case 'zoom-out':
      scale = preserve ? 1.08 - 0.07 * progress : 1.2 - 0.14 * progress;
      break;
    case 'pan-left':
      scale = preserve ? 1.06 : 1.16;
      offsetX = (0.5 - progress) * (preserve ? 44 : 110);
      break;
    case 'pan-right':
      scale = preserve ? 1.06 : 1.16;
      offsetX = (progress - 0.5) * (preserve ? 44 : 110);
      break;
    case 'punch': {
      const p = easeOutCubic(Math.min(progress * 3.5, 1));
      scale = preserve ? 1.1 - 0.08 * p + 0.03 * progress : 1.28 - 0.22 * p + 0.06 * progress;
      break;
    }
    default:
      scale = 1.02 + 0.06 * progress;
  }

  return { scale, offsetX, offsetY, tiltDeg: 0, angleCutPulse: 0, shotIdx: 0 };
}

function buildColorGradeFilter(gradeKey, strengthPct = 100) {
  const s = clamp((Number(strengthPct ?? 100)) / 100, 0, 1);
  if (!gradeKey || gradeKey === 'original' || s <= 0.01) return '';
  const lerp = (a, b) => (a + (b - a) * s).toFixed(3);
  switch (gradeKey) {
    case 'cinema-dark':
      return `contrast(${lerp(1, 1.15)}) saturate(${lerp(1, 0.84)}) brightness(${lerp(1, 0.9)})`;
    case 'gold-warm':
      return `contrast(${lerp(1, 1.1)}) sepia(${lerp(0, 0.22)}) saturate(${lerp(1, 1.18)}) brightness(${lerp(1, 0.96)})`;
    case 'cool-metal':
      return `contrast(${lerp(1, 1.12)}) saturate(${lerp(1, 0.78)}) hue-rotate(${(s * -8).toFixed(1)}deg) brightness(${lerp(1, 1.03)})`;
    case 'high-contrast':
      return `contrast(${lerp(1, 1.28)}) saturate(${lerp(1, 1.2)}) brightness(${lerp(1, 0.94)})`;
    default:
      return '';
  }
}

let lastSubtitleBox = null;
export function getLastSubtitleBox() {
  return lastSubtitleBox;
}

let lastTemplateBadgeBox = null;
export function getLastTemplateBadgeBox() {
  return lastTemplateBadgeBox;
}

let mosaicScratchCanvas = null;
let blurScratchCanvas = null;
const pipImgCache = new Map();

function getPipImage(ov, assets) {
  if (ov._img && ov._img.complete && ov._img.naturalWidth > 0) return ov._img;
  if (ov.assetId && Array.isArray(assets)) {
    const found = assets.find((a) => a.id === ov.assetId);
    if (found?.img && found.img.naturalWidth > 0) return found.img;
  }
  if (ov.dataUrl) {
    let cached = pipImgCache.get(ov.dataUrl);
    if (!cached) {
      cached = new Image();
      cached.crossOrigin = 'anonymous';
      cached.src = ov.dataUrl;
      pipImgCache.set(ov.dataUrl, cached);
    }
    if (cached.complete && cached.naturalWidth > 0) return cached;
  }
  return null;
}

function buildCombinedColorFilter(sceneObj, design, isVideo) {
  const parts = [];
  if (design.enableVisualFx !== false) {
    const globalGrade = buildColorGradeFilter(design.colorGrade || 'original', design.colorGradeStrength);
    if (globalGrade) {
      parts.push(globalGrade);
    } else if (!isVideo && design.template === 'luxury-dark') {
      parts.push('contrast(1.09) saturate(0.95) brightness(0.92)');
    }
  }
  const b = sceneObj?.brightness != null ? clamp(Number(sceneObj.brightness), 50, 160) : 100;
  const c = sceneObj?.contrast != null ? clamp(Number(sceneObj.contrast), 50, 160) : 100;
  const s = sceneObj?.saturation != null ? clamp(Number(sceneObj.saturation), 0, 200) : 100;
  if (b !== 100) parts.push(`brightness(${(b / 100).toFixed(2)})`);
  if (c !== 100) parts.push(`contrast(${(c / 100).toFixed(2)})`);
  if (s !== 100) parts.push(`saturate(${(s / 100).toFixed(2)})`);
  return parts.join(' ');
}

function drawSceneOverlays(ctx, state, scene, localTime = 0, globalTime = 0) {
  const overlays = Array.isArray(scene?.overlays) ? scene.overlays : [];
  if (!overlays.length) return;
  const W = ctx.canvas.width || WIDTH;
  const H = ctx.canvas.height || HEIGHT;
  const u = Math.min(W, H) / 1080;
  const accent = state.design?.accentColor || '#C8FF00';

  for (const ov of overlays) {
    if (ov.type === 'motion-sticker' || ov.type === 'gif-sticker') {
      drawStickerOverlay(ctx, ov, localTime, globalTime, W, H);
      continue;
    }
    const rx = clamp(Number(ov.x) || 0, 0, 0.96) * W;
    const ry = clamp(Number(ov.y) || 0, 0, 0.96) * H;
    const rw = clamp(Number(ov.w) || 0.25, 0.04, 1) * W;
    const rh = clamp(Number(ov.h) || 0.16, 0.04, 1) * H;
    const rad = clamp(Number(ov.radius ?? 14), 0, 80) * u;

    if (ov.type === 'mosaic') {
      const sx = Math.max(0, Math.floor(rx));
      const sy = Math.max(0, Math.floor(ry));
      const sw = Math.max(4, Math.min(W - sx, Math.ceil(rw)));
      const sh = Math.max(4, Math.min(H - sy, Math.ceil(rh)));
      if (sw < 4 || sh < 4) continue;

      ctx.save();
      roundRect(ctx, rx, ry, rw, rh, rad);
      ctx.clip();

      if (ov.style === 'blur') {
        const blurPx = clamp(Number(ov.strength) || 16, 2, 48) * u;
        const pad = Math.ceil(blurPx * 2);
        const bx = Math.max(0, sx - pad);
        const by = Math.max(0, sy - pad);
        const bw = Math.min(W - bx, sw + pad * 2);
        const bh = Math.min(H - by, sh + pad * 2);
        blurScratchCanvas = ensureOffscreenCanvas(blurScratchCanvas, bw, bh);
        const bCtx = blurScratchCanvas.getContext('2d');
        bCtx.clearRect(0, 0, bw, bh);
        bCtx.drawImage(ctx.canvas, bx, by, bw, bh, 0, 0, bw, bh);
        ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
        ctx.drawImage(blurScratchCanvas, 0, 0, bw, bh, bx, by, bw, bh);
      } else {
        const blockSize = clamp(Number(ov.strength) || 18, 4, 48) * u;
        const tinyW = Math.max(3, Math.round(sw / blockSize));
        const tinyH = Math.max(3, Math.round(sh / blockSize));
        mosaicScratchCanvas = ensureOffscreenCanvas(mosaicScratchCanvas, tinyW, tinyH);
        const mCtx = mosaicScratchCanvas.getContext('2d');
        mCtx.imageSmoothingEnabled = true;
        mCtx.clearRect(0, 0, tinyW, tinyH);
        mCtx.drawImage(ctx.canvas, sx, sy, sw, sh, 0, 0, tinyW, tinyH);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(mosaicScratchCanvas, 0, 0, tinyW, tinyH, sx, sy, sw, sh);
        ctx.imageSmoothingEnabled = true;
      }
      ctx.restore();
    } else if (ov.type === 'pip') {
      const img = getPipImage(ov, state.assets);
      if (!img) continue;
      ctx.save();
      ctx.globalAlpha = clamp(Number(ov.opacity ?? 1), 0.1, 1);
      if (ov.shadow !== false) {
        ctx.shadowColor = 'rgba(0,0,0,0.62)';
        ctx.shadowBlur = 24 * u;
        ctx.shadowOffsetY = 10 * u;
      }
      roundRect(ctx, rx, ry, rw, rh, rad);
      ctx.save();
      ctx.clip();
      ctx.shadowColor = 'transparent';
      ctx.drawImage(img, rx, ry, rw, rh);
      ctx.restore();
      if (ov.border !== false) {
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = `${accent}CC`;
        ctx.lineWidth = Math.max(2, 3 * u);
        roundRect(ctx, rx, ry, rw, rh, rad);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}

export function computeSpeedRamp(speedMode, p) {
  const x = clamp(p, 0, 1);
  switch (speedMode) {
    case '0.5x':
      return { mappedP: clamp(x * 0.5, 0, 1), rate: 0.5 };
    case '0.75x':
      return { mappedP: clamp(x * 0.75, 0, 1), rate: 0.75 };
    case '1.5x':
      return { mappedP: (x * 1.5) % 1, rate: 1.5 };
    case '2.0x':
      return { mappedP: (x * 2.0) % 1, rate: 2.0 };
    case 'ramp-pro': {
      if (x < 0.22) return { mappedP: (x / 0.22) * 0.36, rate: 1.65 };
      if (x < 0.78) return { mappedP: 0.36 + ((x - 0.22) / 0.56) * 0.28, rate: 0.5 };
      return { mappedP: 0.64 + ((x - 0.78) / 0.22) * 0.36, rate: 1.65 };
    }
    case 'ramp-hook': {
      if (x < 0.3) return { mappedP: (x / 0.3) * 0.52, rate: 1.75 };
      return { mappedP: 0.52 + ((x - 0.3) / 0.7) * 0.48, rate: 0.68 };
    }
    case 'ramp-out': {
      if (x < 0.7) return { mappedP: (x / 0.7) * 0.48, rate: 0.68 };
      return { mappedP: 0.48 + ((x - 0.7) / 0.3) * 0.52, rate: 1.75 };
    }
    default:
      return { mappedP: x, rate: 1.0 };
  }
}

function drawRichTextLine(ctx, line, anchorX, y, align, baseColor, accentColor, stroke = false, revealRatio = 1) {
  const parts = [];
  const regex = /\[([^\]]+)\]/g;
  let lastIdx = 0;
  let m;
  while ((m = regex.exec(line)) !== null) {
    if (m.index > lastIdx) parts.push({ text: line.slice(lastIdx, m.index), hi: false });
    parts.push({ text: m[1], hi: true });
    lastIdx = regex.lastIndex;
  }
  if (lastIdx < line.length) parts.push({ text: line.slice(lastIdx), hi: false });
  if (!parts.length) return;

  const fullTextLen = parts.reduce((acc, p) => acc + p.text.length, 0);
  const maxChars = revealRatio >= 0.999 ? fullTextLen : Math.max(1, Math.ceil(fullTextLen * clamp(revealRatio, 0, 1)));

  const visibleParts = [];
  let remaining = maxChars;
  for (const seg of parts) {
    if (remaining <= 0) break;
    if (seg.text.length <= remaining) {
      visibleParts.push(seg);
      remaining -= seg.text.length;
    } else {
      visibleParts.push({ text: seg.text.slice(0, remaining), hi: seg.hi });
      remaining = 0;
    }
  }

  const totalW = parts.reduce((sum, seg) => sum + ctx.measureText(seg.text).width, 0);
  let drawX = align === 'center' ? anchorX - totalW / 2 : anchorX;

  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  for (const seg of visibleParts) {
    if (stroke) ctx.strokeText(seg.text, drawX, y);
    ctx.fillStyle = seg.hi ? accentColor : baseColor;
    ctx.fillText(seg.text, drawX, y);
    drawX += ctx.measureText(seg.text).width;
  }
  ctx.textAlign = prevAlign;
}

function drawImageWithMotion(ctx, imgObjOrAssets, sceneOrAssetId, progress, localTime, motion, sceneIndex, design, isPlaying = false, previewRate = 1.0) {
  const W = ctx.canvas.width || WIDTH;
  const H = ctx.canvas.height || HEIGHT;
  const assets = Array.isArray(imgObjOrAssets) ? imgObjOrAssets : [];
  const hasMultipleRealPhotos = assets.length > 1;
  const sceneObj = typeof sceneOrAssetId === 'object' && sceneOrAssetId !== null ? sceneOrAssetId : null;
  const sceneAssetId = sceneObj ? sceneObj.assetId : sceneOrAssetId;

  let asset = null;
  let baseIdx = 0;
  if (assets.length > 0) {
    baseIdx = Math.max(0, assets.findIndex((a) => a.id === sceneAssetId));
    asset = assets[baseIdx] || assets[0];
  }
  const isBaseVideo = asset?.type === 'video' && Boolean(asset.videoEl);

  const effectiveDesign = isBaseVideo ? { ...design, multiAngle: false } : design;
  const effectiveMotion = isBaseVideo && motion === 'multi-angle' ? 'static' : motion;

  let { scale, offsetX, offsetY, tiltDeg, angleCutPulse, shotIdx } = computeCameraTransform(
    progress,
    localTime,
    effectiveMotion,
    sceneIndex,
    effectiveDesign,
    hasMultipleRealPhotos
  );
  if (sceneObj?.isEndcard) {
    scale *= 1 + clamp(progress, 0, 1) * 0.045;
  }

  if (!isBaseVideo && assets.length > 0 && (design.multiAngle || motion === 'multi-angle') && hasMultipleRealPhotos) {
    const activeIdx = (baseIdx + shotIdx) % assets.length;
    asset = assets[activeIdx] || assets[0];
  }

  const isVideo = asset?.type === 'video' && asset.videoEl;
  const mediaEl = isVideo ? asset.videoEl : asset?.img;

  const mw = isVideo ? mediaEl.videoWidth : mediaEl?.naturalWidth || 0;
  const mh = isVideo ? mediaEl.videoHeight : mediaEl?.naturalHeight || 0;

  if (!mediaEl || mw === 0 || mh === 0) {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#111827');
    g.addColorStop(1, '#1e293b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    return 0;
  }

  if (isVideo) {
    const vidDur = Math.max(0.2, mediaEl.duration || 3);
    const clipStart = clamp(Number(sceneObj?.clipStart) || 0, 0, Math.max(0, vidDur - 0.1));
    const rawEnd = sceneObj?.clipEnd != null && Number(sceneObj.clipEnd) > 0 ? Number(sceneObj.clipEnd) : vidDur;
    const clipEnd = clamp(rawEnd, Math.min(vidDur, clipStart + 0.1), vidDur);
    const span = Math.max(0.1, clipEnd - clipStart);
    const sceneDur = Math.max(0.2, Number(sceneObj?.duration) || span);

    const speedMode = sceneObj?.speedMode || 'normal';
    const CONST_SPEED_MUL = { '0.5x': 0.5, '0.75x': 0.75, normal: 1.0, '1.5x': 1.5, '2.0x': 2.0 };
    const constMul = CONST_SPEED_MUL[speedMode];
    const isConstSpeed = constMul != null;
    const { mappedP, rate } = computeSpeedRamp(speedMode, progress);

    // CRITICAL FIX: For constant speeds (0.5x ~ 2.0x including 1.0x), play smoothly at exact speedMul
    // without looping or stretching via (span / sceneDur) — matches CapCut / Premiere behavior!
    const targetT = isConstSpeed
      ? clamp(clipStart + localTime * constMul, clipStart, Math.max(clipStart, Math.min(vidDur - 0.03, clipEnd - 0.02)))
      : clamp(clipStart + mappedP * span, clipStart, Math.max(clipStart, clipEnd - 0.03));

    if (!isPlaying || frameExactMode) {
      if (Math.abs(mediaEl.currentTime - targetT) > 0.03) {
        try { mediaEl.currentTime = targetT; } catch {}
      }
      if (!mediaEl.paused) mediaEl.pause();
    } else {
      const safePreviewRate = clamp(Number(previewRate) || 1.0, 0.1, 8.0);
      const targetRate = isConstSpeed
        ? clamp(constMul * safePreviewRate, 0.08, 16.0)
        : clamp(rate * (span / sceneDur) * safePreviewRate, 0.08, 16.0);
      try {
        if (Math.abs((mediaEl.playbackRate || 1) - targetRate) > 0.04) {
          mediaEl.playbackRate = targetRate;
        }
      } catch {}

      const driftLimit = safePreviewRate > 3.5 || safePreviewRate < 0.25 ? 0.22 : 0.45;
      const outOfBounds = mediaEl.currentTime < clipStart - 0.12 || mediaEl.currentTime > clipEnd + 0.12;
      const hugeDrift = Math.abs(mediaEl.currentTime - targetT) > driftLimit;
      if ((outOfBounds || hugeDrift) && !mediaEl.seeking) {
        try { mediaEl.currentTime = targetT; } catch {}
      }
      if (mediaEl.paused && mediaEl.readyState >= 2) {
        mediaEl.play().catch(() => {});
      }
    }
  }

  const rotDeg = ((Number(sceneObj?.rotation) || 0) % 360 + 360) % 360;
  const isQuarterTurn = rotDeg === 90 || rotDeg === 270;
  const rotRad = (rotDeg * Math.PI) / 180;
  const iw = isQuarterTurn ? mh : mw;
  const ih = isQuarterTurn ? mw : mh;
  const imgRatio = iw / ih;
  const canvasRatio = W / H;

  const isAspectMismatch = imgRatio > canvasRatio * 1.18 || imgRatio < canvasRatio * 0.72;

  const userScale = sceneObj?.mediaScale != null ? clamp(Number(sceneObj.mediaScale) || 1, 0.5, 2.5) : 1;
  const userPanX = ((Number(sceneObj?.mediaOffsetX) || 0) / 100) * W;
  const userPanY = ((Number(sceneObj?.mediaOffsetY) || 0) / 100) * H;
  const flipSign = sceneObj?.flipH ? -1 : 1;
  const combinedFilter = buildCombinedColorFilter(sceneObj, design, isVideo);

  if (design.blurBg && isAspectMismatch && !isVideo) {
    ctx.save();
    ctx.filter = 'blur(28px) brightness(0.42)';
    const bgScale = Math.max(W / iw, H / ih) * 1.18;
    const bw = iw * bgScale;
    const bh = ih * bgScale;
    ctx.drawImage(mediaEl, (W - bw) / 2, (H - bh) / 2, bw, bh);
    ctx.restore();

    const targetW = W * 0.92;
    const fitScale = Math.min(targetW / iw, (H * 0.72) / ih);
    const frameW = iw * fitScale;
    const frameH = ih * fitScale;
    const fx = (W - frameW) / 2;
    const fy = (H - frameH) / 2 - (design.template === 'luxury-dark' ? 0 : H * 0.04);

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.75)';
    ctx.shadowBlur = 55;
    ctx.shadowOffsetY = 24;
    roundRect(ctx, fx, fy, frameW, frameH, design.template === 'luxury-dark' ? 18 : 34);
    ctx.clip();

    ctx.translate(fx + frameW / 2 + offsetX * 0.5 + userPanX, fy + frameH / 2 + offsetY * 0.5 + userPanY);
    if (tiltDeg !== 0 || rotDeg !== 0) ctx.rotate((tiltDeg * Math.PI) / 180 + rotRad);
    ctx.scale(scale * userScale * flipSign, scale * userScale);
    if (combinedFilter) {
      ctx.filter = combinedFilter;
    }
    const drawW = isQuarterTurn ? frameH : frameW;
    const drawH = isQuarterTurn ? frameW : frameH;
    ctx.drawImage(mediaEl, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  } else if (design.blurBg && isVideo && imgRatio < canvasRatio * 0.75) {
    // 9:16 portrait video displayed inside a wide 16:9 or 1:1 canvas -> crisp centered subject + subtle dark studio side-fill!
    ctx.save();
    ctx.fillStyle = '#06080d';
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 0.28;
    const bgScale = Math.max(W / iw, H / ih) * 1.12;
    ctx.drawImage(mediaEl, (W - iw * bgScale) / 2, (H - ih * bgScale) / 2, iw * bgScale, ih * bgScale);
    ctx.restore();

    const fitScale = Math.min(W / iw, H / ih) * (design.cropWatermark !== false ? 1.04 : 1.0) * userScale;
    const dw = (isQuarterTurn ? ih : iw) * fitScale;
    const dh = (isQuarterTurn ? iw : ih) * fitScale;
    ctx.save();
    ctx.translate(W / 2 + offsetX * 0.3 + userPanX, H / 2 + offsetY * 0.3 + userPanY);
    if (rotDeg !== 0) ctx.rotate(rotRad);
    if (flipSign < 0) ctx.scale(-1, 1);
    if (combinedFilter) ctx.filter = combinedFilter;
    ctx.drawImage(mediaEl, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  } else {
    const baseScale = Math.max(W / iw, H / ih);
    const watermarkCropScale =
      design.cornerCoverMode === 'dark-corner'
        ? 1.12
        : design.cropWatermark !== false
        ? 1.07
        : 1.01;
    const videoMotionBoost =
      motion === 'static' || motion === 'multi-angle' ? 1.0 : 1.0 + (scale - 1.0) * 0.65;
    const effScale = (isVideo ? watermarkCropScale * videoMotionBoost : scale * (design.cropWatermark ? 1.04 : 1.0)) * userScale;
    const effX = (isVideo ? offsetX * 0.35 : offsetX) + userPanX;
    const effY = (isVideo ? offsetY * 0.35 : offsetY) + userPanY;
    const dw = (isQuarterTurn ? ih : iw) * baseScale * effScale;
    const dh = (isQuarterTurn ? iw : ih) * baseScale * effScale;

    ctx.save();
    ctx.translate(W / 2 + effX, H / 2 + effY);
    if (rotDeg !== 0) ctx.rotate(rotRad);
    if (!isVideo && tiltDeg !== 0) ctx.rotate((tiltDeg * Math.PI) / 180);
    if (flipSign < 0) ctx.scale(-1, 1);
    if (combinedFilter) {
      ctx.filter = combinedFilter;
    }
    ctx.drawImage(mediaEl, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  }

  return angleCutPulse;
}

function drawCinematicScrim(ctx, subtitlePos) {
  const W = ctx.canvas.width || WIDTH;
  const H = ctx.canvas.height || HEIGHT;
  const topH = Math.round(H * 0.18);
  const topGrad = ctx.createLinearGradient(0, 0, 0, topH);
  topGrad.addColorStop(0, 'rgba(0,0,0,0.52)');
  topGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, W, topH);

  const botGrad = ctx.createLinearGradient(0, H * 0.44, 0, H);
  botGrad.addColorStop(0, 'rgba(0,0,0,0)');
  botGrad.addColorStop(0.55, 'rgba(0,0,0,0.44)');
  botGrad.addColorStop(1, 'rgba(0,0,0,0.86)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, H * 0.44, W, H * 0.56);

  if (subtitlePos === 'center') {
    const midGrad = ctx.createRadialGradient(W / 2, H / 2, W * 0.12, W / 2, H / 2, Math.max(W, H) * 0.42);
    midGrad.addColorStop(0, 'rgba(0,0,0,0.42)');
    midGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = midGrad;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawTopProgressAndBrand(ctx, state, sceneIndex, localProgress) {
  const W = ctx.canvas.width || WIDTH;
  const H = ctx.canvas.height || HEIGHT;
  const u = Math.min(W, H) / 1080;
  const { design, settings, scenes } = state;
  const fonts = getFonts(design);

  if (design.showProgress && scenes.length > 0) {
    const padX = Math.round(48 * u);
    const gap = Math.round(12 * u);
    const barY = Math.round(44 * u);
    const barH = Math.round(8 * u);
    const segW = (W - padX * 2 - gap * (scenes.length - 1)) / scenes.length;

    for (let i = 0; i < scenes.length; i++) {
      const x = padX + i * (segW + gap);
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      roundRect(ctx, x, barY, segW, barH, 4 * u);
      ctx.fill();

      let fillRatio = 0;
      if (i < sceneIndex) fillRatio = 1;
      else if (i === sceneIndex) fillRatio = clamp(localProgress, 0, 1);

      if (fillRatio > 0) {
        ctx.fillStyle = design.accentColor;
        roundRect(ctx, x, barY, segW * fillRatio, barH, 4 * u);
        ctx.fill();
      }
    }
  }

  if (design.showWatermark) {
    const brandText = settings.brandName || 'CHALKIP';
    const handleText = settings.igHandle || '@donghwa_sports';

    ctx.save();
    ctx.font = `800 ${Math.round(30 * u)}px ${fonts.sub}`;
    const bw = ctx.measureText(brandText).width;
    ctx.font = `500 ${Math.round(22 * u)}px ${fonts.badge}`;
    const hw = ctx.measureText(handleText).width;

    const pillW = Math.max(bw, hw) + 92 * u;
    const pillH = 72 * u;
    const px = 48 * u;
    const py = 82 * u;

    ctx.fillStyle = 'rgba(11, 13, 18, 0.62)';
    roundRect(ctx, px, py, pillW, pillH, 36 * u);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 2 * u;
    ctx.stroke();

    ctx.fillStyle = design.accentColor;
    ctx.beginPath();
    ctx.arc(px + 34 * u, py + pillH / 2, 12 * u, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${Math.round(26 * u)}px ${fonts.sub}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(brandText, px + 60 * u, py + 26 * u);

    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = `600 ${Math.round(19 * u)}px ${fonts.badge}`;
    ctx.fillText(handleText, px + 60 * u, py + 52 * u);
    ctx.restore();
  }
}

function drawLuxuryDarkAtmosphere(ctx, globalTime, accentColor) {
  const W = ctx.canvas.width || WIDTH;
  const H = ctx.canvas.height || HEIGHT;
  const maxDim = Math.max(W, H);

  const vig = ctx.createRadialGradient(W / 2, H * 0.48, Math.min(W, H) * 0.22, W / 2, H * 0.48, maxDim * 0.62);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(0.55, 'rgba(5,6,8,0.38)');
  vig.addColorStop(1, 'rgba(5,6,8,0.92)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  const spotX = W * 0.5 + Math.sin(globalTime * 0.7) * (W * 0.08);
  const spotY = H * 0.28 + Math.cos(globalTime * 0.5) * (H * 0.025);
  const spot = ctx.createRadialGradient(spotX, spotY, 20, spotX, spotY, maxDim * 0.36);
  spot.addColorStop(0, 'rgba(255, 248, 232, 0.14)');
  spot.addColorStop(0.45, `${accentColor}12`);
  spot.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, W, H);

  const sweepProgress = (globalTime * 0.28) % 1.4 - 0.2;
  const beamX = sweepProgress * (W + 600) - 300;
  const beamGrad = ctx.createLinearGradient(beamX - 180, 0, beamX + 180, H * 0.75);
  beamGrad.addColorStop(0, 'rgba(255,255,255,0)');
  beamGrad.addColorStop(0.5, 'rgba(255,250,240,0.09)');
  beamGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(beamX - 240, 0);
  ctx.lineTo(beamX + 140, 0);
  ctx.lineTo(beamX - 260, H);
  ctx.lineTo(beamX - 640, H);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const topFade = ctx.createLinearGradient(0, 0, 0, H * 0.12);
  topFade.addColorStop(0, 'rgba(5,6,8,0.75)');
  topFade.addColorStop(1, 'rgba(5,6,8,0)');
  ctx.fillStyle = topFade;
  ctx.fillRect(0, 0, W, H * 0.12);

  const botFade = ctx.createLinearGradient(0, H * 0.8, 0, H);
  botFade.addColorStop(0, 'rgba(5,6,8,0)');
  botFade.addColorStop(1, 'rgba(5,6,8,0.88)');
  ctx.fillStyle = botFade;
  ctx.fillRect(0, H * 0.8, W, H * 0.2);
}

function drawFinalBrandLockup(ctx, settings, accentColor, fonts, enterT, isLuxuryDark = false, subtitlePos = 'bottom') {
  const W = ctx.canvas.width || WIDTH;
  const H = ctx.canvas.height || HEIGHT;
  const u = Math.min(W, H) / 1080;
  const brandText = (settings.brandName || '').trim() || 'MY STUDIO';
  const handleText = (settings.igHandle || '').trim() || '@my_channel';
  const alpha = clamp(enterT * 1.4, 0, 1);

  if (isLuxuryDark) {
    ctx.save();
    ctx.globalAlpha = alpha;
    // Place brand signature opposite to subtitle if subtitle is bottom so they never collide!
    const cy = subtitlePos === 'bottom' ? H * 0.83 : H * 0.82;

    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2 * u;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 140 * u, cy - 54 * u);
    ctx.lineTo(W / 2 + 140 * u, cy - 54 * u);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 24 * u;
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `700 ${Math.round(52 * u)}px ${fonts.head}`;
    ctx.fillText(brandText, W / 2, cy);

    ctx.shadowBlur = 0;
    ctx.fillStyle = accentColor;
    ctx.font = `600 ${Math.round(22 * u)}px ${fonts.badge}`;
    ctx.fillText(handleText.toUpperCase(), W / 2, cy + 48 * u);
    ctx.restore();
    return;
  }

  const yShift = (1 - easeOutCubic(enterT)) * 30 * u;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(0, yShift);

  const cy = H * 0.25;
  ctx.font = `${fonts.headWeight} ${Math.round(68 * u)}px ${fonts.head}`;
  const tw = ctx.measureText(brandText).width;

  ctx.fillStyle = 'rgba(11, 13, 18, 0.58)';
  roundRect(ctx, W / 2 - tw / 2 - 72 * u, cy - 62 * u, tw + 144 * u, 160 * u, 28 * u);
  ctx.fill();
  ctx.strokeStyle = `${accentColor}AA`;
  ctx.lineWidth = 3 * u;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(brandText, W / 2, cy - 4 * u);

  ctx.fillStyle = accentColor;
  ctx.font = `700 ${Math.round(28 * u)}px ${fonts.badge}`;
  ctx.fillText(handleText, W / 2, cy + 54 * u);
  ctx.restore();
}

function drawPriceOfferOverlay(ctx, product, accentColor, fonts, enterT) {
  const W = ctx.canvas.width || WIDTH;
  const H = ctx.canvas.height || HEIGHT;
  const u = Math.min(W, H) / 1080;
  const orig = parsePriceNumber(product.originalPrice);
  const sale = parsePriceNumber(product.salePrice);
  if (!sale && !orig) return;

  const yOffset = (1 - easeOutBack(enterT)) * 56 * u;
  const cx = W / 2;
  const cy = H * 0.34 + yOffset;

  ctx.save();
  ctx.globalAlpha = clamp(enterT * 2, 0, 1);

  const cardW = Math.min(W * 0.78, 760 * u);
  const cardH = 248 * u;
  ctx.fillStyle = 'rgba(11, 13, 18, 0.84)';
  roundRect(ctx, cx - cardW / 2, cy - cardH / 2, cardW, cardH, 30 * u);
  ctx.fill();
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 5 * u;
  ctx.stroke();

  if (orig > sale && sale > 0) {
    const pct = Math.round(((orig - sale) / orig) * 100);
    const badgeW = 240 * u;
    const badgeH = 62 * u;
    ctx.fillStyle = '#EF4444';
    roundRect(ctx, cx - badgeW / 2, cy - cardH / 2 - badgeH / 2, badgeW, badgeH, badgeH / 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${Math.round(34 * u)}px ${fonts.badge}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${pct}% SALE`, cx, cy - cardH / 2);

    ctx.fillStyle = 'rgba(255,255,255,0.58)';
    ctx.font = `700 ${Math.round(40 * u)}px ${fonts.sub}`;
    const origStr = `${orig.toLocaleString()}원`;
    ctx.fillText(origStr, cx, cy - 36 * u);
    const ow = ctx.measureText(origStr).width;
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 5 * u;
    ctx.beginPath();
    ctx.moveTo(cx - ow / 2 - 12 * u, cy - 36 * u);
    ctx.lineTo(cx + ow / 2 + 12 * u, cy - 36 * u);
    ctx.stroke();
  }

  const displayPrice = sale > 0 ? sale : orig;
  ctx.fillStyle = accentColor;
  ctx.font = `900 ${Math.round(82 * u)}px ${fonts.badge}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${displayPrice.toLocaleString()}원`, cx, cy + 42 * u);
  ctx.restore();
}

function drawCtaButton(ctx, text, accentColor, fonts, localTime, enterT, posYPct = 81) {
  if (!text) return;
  const W = ctx.canvas.width || WIDTH;
  const H = ctx.canvas.height || HEIGHT;
  const u = Math.min(W, H) / 1080;
  const pulse = 1 + Math.sin(localTime * 8) * 0.035;
  const scale = easeOutBack(enterT) * pulse;
  const cx = W / 2;
  const cy = H * clamp((Number(posYPct ?? 81) || 81) / 100, 0.12, 0.92);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  ctx.font = `800 ${Math.round(40 * u)}px ${fonts.sub}`;
  const tw = ctx.measureText(text).width;
  const bw = Math.min(Math.max(tw + 110 * u, 480 * u), W * 0.86);
  const bh = 102 * u;

  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 30 * u;
  ctx.fillStyle = accentColor;
  roundRect(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.fillStyle = '#0B0D12';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 2 * u);
  ctx.restore();
}

function hexToRgbTuple(hex, fallback = [11, 13, 20]) {
  const m = String(hex || '').trim().match(/^#?([0-9a-f]{6}|[0-9a-f]{3})$/i);
  if (!m) return fallback;
  let h = m[1];
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function resolveSubtitleStyle(design, scene = null) {
  // v2.14+: Per-cut override takes priority; falls back to global design.subtitleBoxEnabled
  const boxEnabled =
    scene && typeof scene.subtitleBoxEnabled === 'boolean'
      ? scene.subtitleBoxEnabled
      : Boolean(design.subtitleBoxEnabled);
  if (!boxEnabled) {
    return design.subtitleStyle === 'editorial' ? 'editorial' : 'clean-text';
  }
  const shape = design.subtitleBoxShape || 'rounded';
  if (shape === 'full-pill') return 'glass-pill';
  if (shape === 'point-bar') return 'neon-bar';
  if (shape === 'highlight-strip') return 'highlight-strip';
  return 'cinema-box';
}

function computeSubtitleAnchorY(H, subtitlePos, offsetPct, isFinalLuxury, isEditorial) {
  let ratio;
  if (subtitlePos === 'top') {
    ratio = isEditorial ? 0.17 : 0.21;
  } else if (subtitlePos === 'center') {
    ratio = 0.47;
  } else {
    // bottom (Reels safe zone above IG caption bar!)
    ratio = isFinalLuxury ? 0.61 : isEditorial ? 0.72 : 0.67;
  }
  const fineShift = clamp(Number(offsetPct) || 0, -65, 45) / 100;
  return H * clamp(ratio + fineShift, 0.06, 0.88);
}

function drawTemplateOverlay(ctx, state, scene, sceneIndex, localTime) {
  lastSubtitleBox = null;
  lastTemplateBadgeBox = null;
  const W = ctx.canvas.width || WIDTH;
  const H = ctx.canvas.height || HEIGHT;
  const u = Math.min(W, H) / 1080;
  const { design, product, settings, scenes } = state;
  const tpl = design.template || 'none';
  const accent = design.accentColor || '#C8FF00';
  const fonts = getFonts(design);
  const fontScale = Number(design.fontScale || 1);
  const enterT = clamp(localTime / 0.36, 0, 1);

  // Resolve linked subtitle source when this cut continues the previous cut's subtitle
  let subRootIdx = sceneIndex;
  while (subRootIdx > 0 && scenes[subRootIdx]?.linkSubtitlePrev) {
    subRootIdx--;
  }
  const subSourceScene = scenes[subRootIdx] || scene;
  const isLinkedContinuation = subRootIdx !== sceneIndex;
  const nextContinuesSubtitle =
    sceneIndex + 1 < scenes.length && Boolean(scenes[sceneIndex + 1]?.linkSubtitlePrev);

  const subtitlePos = design.subtitlePos || 'bottom';
  const subtitleOffsetY =
    subSourceScene.subtitleOffsetY != null && subSourceScene.subtitleOffsetY !== ''
      ? Number(subSourceScene.subtitleOffsetY)
      : Number(design.subtitleOffsetY || 0);
  const subtitleShiftX = ((Number(subSourceScene.subtitleOffsetX) || 0) / 100) * W;
  const subtitleStyle = resolveSubtitleStyle(design, subSourceScene);
  const subtitleAnim =
    subSourceScene.subtitleAnim && subSourceScene.subtitleAnim !== 'inherit'
      ? subSourceScene.subtitleAnim
      : design.subtitleAnim || 'fade-up';
  const sceneDur = Math.max(1.2, Number(scene.duration) || 3);

  const showTplBadge = design.showTemplateBadge !== false && tpl !== 'none';
  const customBadgeText = String(design.templateBadgeText || '').trim();
  const badgeScale = clamp(Number(design.templateBadgeScale) || 1.0, 0.5, 2.0);
  const badgeShiftX = ((Number(design.templateBadgeOffsetX) || 0) / 100) * W;
  const badgeShiftY = ((Number(design.templateBadgeOffsetY) || 0) / 100) * H;
  const recordBadgeHitBox = (bx, by, bw, bh, defaultText) => {
    lastTemplateBadgeBox = {
      x: clamp(bx / W, 0, 0.96),
      y: clamp(by / H, 0, 0.96),
      w: clamp((bw * badgeScale) / W, 0.05, 0.96),
      h: clamp((bh * badgeScale) / H, 0.025, 0.4),
      defaultText,
    };
  };

  const isTrueLastCut = sceneIndex === scenes.length - 1;
  const endingMode = design.endingApplyMode || 'last-only';
  const shouldShowEndingCtaHere =
    !scene.isEndcard &&
    endingMode !== 'off' &&
    Boolean((product.cta || '').trim()) &&
    (endingMode === 'last-only'
      ? isTrueLastCut
      : endingMode === 'selected-cut'
      ? Boolean(scene.isEndingTarget)
      : isTrueLastCut);
  const isFinalScene = isTrueLastCut;

  // Dynamic sport angled speed stripes
  if (tpl === 'dynamic-sport') {
    ctx.save();
    ctx.globalAlpha = 0.22 * clamp(localTime / 0.22, 0, 1);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(W - 220 * u, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W - 140 * u, 320 * u);
    ctx.lineTo(W - 360 * u, 320 * u);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Flash promo urgency top ribbon
  if (tpl === 'flash-promo' && showTplBadge) {
    const defText = '🔥 한정 특가 진행중';
    const label = customBadgeText || defText;
    ctx.save();
    ctx.font = `800 ${Math.round(29 * u)}px ${fonts.sub}`;
    const pillW = Math.max(220 * u, ctx.measureText(label).width + 64 * u);
    const pillH = 64 * u;
    const bx = W - pillW - 46 * u + badgeShiftX;
    const by = 88 * u + badgeShiftY;
    ctx.translate(bx, by);
    ctx.scale(badgeScale, badgeScale);
    ctx.fillStyle = '#DC2626';
    roundRect(ctx, 0, 0, pillW, pillH, 32 * u);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pillW / 2, pillH / 2);
    ctx.restore();
    recordBadgeHitBox(bx, by, pillW, pillH, defText);
  }

  // NEW Template 5: YouTube Vlog / Cafe / Travel — warm minimalist film corner brackets + live REC timer
  if (tpl === 'youtube-vlog') {
    const pad = 42 * u;
    const arm = 36 * u;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 248, 232, 0.55)';
    ctx.lineWidth = 3 * u;
    ctx.beginPath();
    ctx.moveTo(pad, pad + arm); ctx.lineTo(pad, pad); ctx.lineTo(pad + arm, pad);
    ctx.moveTo(W - pad - arm, pad); ctx.lineTo(W - pad, pad); ctx.lineTo(W - pad, pad + arm);
    ctx.moveTo(pad, H - pad - arm); ctx.lineTo(pad, H - pad); ctx.lineTo(pad + arm, H - pad);
    ctx.moveTo(W - pad - arm, H - pad); ctx.lineTo(W - pad, H - pad); ctx.lineTo(W - pad, H - pad - arm);
    ctx.stroke();
    ctx.restore();

    if (showTplBadge) {
      const curT = Number(state.playback?.currentTime || localTime || 0);
      const mm = String(Math.floor(curT / 60)).padStart(2, '0');
      const ss = String(Math.floor(curT % 60)).padStart(2, '0');
      const defText = `REC ${mm}:${ss}`;
      const label = customBadgeText || defText;
      ctx.save();
      ctx.font = `700 ${Math.round(22 * u)}px "Montserrat", sans-serif`;
      const pillW = Math.max(156 * u, ctx.measureText(label).width + 64 * u);
      const pillH = 44 * u;
      const bx = pad + 18 * u + badgeShiftX;
      const by = pad + 16 * u + badgeShiftY;
      ctx.translate(bx, by);
      ctx.scale(badgeScale, badgeScale);
      ctx.fillStyle = 'rgba(15, 13, 12, 0.55)';
      roundRect(ctx, 0, 0, pillW, pillH, 22 * u);
      ctx.fill();
      ctx.fillStyle = '#F87171';
      ctx.beginPath();
      ctx.arc(24 * u, 22 * u, 7 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFBEB';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 40 * u, 23 * u);
      ctx.restore();
      recordBadgeHitBox(bx, by, pillW, pillH, defText);
    }
  }

  // NEW Template 6: Beauty & Fashion Magazine Editorial — delicate rose/champagne frame
  if (tpl === 'beauty-editorial') {
    const pad = 34 * u;
    ctx.save();
    ctx.strokeStyle = `${accent}88`;
    ctx.lineWidth = 2 * u;
    ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
    ctx.restore();

    if (showTplBadge) {
      const defText = '✦  EDITORIAL LOOKBOOK  ✦';
      const label = customBadgeText || defText;
      ctx.save();
      ctx.font = `600 ${Math.round(22 * u)}px "Montserrat", sans-serif`;
      const pillW = Math.max(260 * u, ctx.measureText(label).width + 44 * u);
      const pillH = 44 * u;
      const bx = W / 2 - pillW / 2 + badgeShiftX;
      const by = pad + 14 * u + badgeShiftY;
      ctx.translate(bx, by);
      ctx.scale(badgeScale, badgeScale);
      ctx.fillStyle = `${accent}E6`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, pillW / 2, pillH / 2);
      ctx.restore();
      recordBadgeHitBox(bx, by, pillW, pillH, defText);
    }
  }

  // NEW Template 7: Honest Review / Fact-Check — crisp top-right FACT CHECK pill
  if (tpl === 'review-fact' && showTplBadge) {
    const defText = '🔍 솔직 리뷰 · FACT';
    const label = customBadgeText || defText;
    ctx.save();
    ctx.font = `800 ${Math.round(24 * u)}px ${fonts.badge}`;
    const pillW = Math.max(210 * u, ctx.measureText(label).width + 52 * u);
    const pillH = 56 * u;
    const bx = W - pillW - 48 * u + badgeShiftX;
    const by = 82 * u + badgeShiftY;
    ctx.translate(bx, by);
    ctx.scale(badgeScale, badgeScale);
    ctx.fillStyle = 'rgba(9, 14, 28, 0.84)';
    roundRect(ctx, 0, 0, pillW, pillH, 14 * u);
    ctx.fill();
    ctx.strokeStyle = `${accent}BB`;
    ctx.lineWidth = 2.5 * u;
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pillW / 2, pillH / 2 + 1 * u);
    ctx.restore();
    recordBadgeHitBox(bx, by, pillW, pillH, defText);
  }

  // NEW Template 8: Pro Instructor / B2B Education — authoritative top-left PRO GUIDE badge + bottom hairline
  if (tpl === 'edu-pro') {
    ctx.save();
    ctx.fillStyle = `${accent}CC`;
    ctx.fillRect(0, H - 10 * u, W, 10 * u);
    ctx.restore();

    if (showTplBadge) {
      const defText = '🎓 핵심 포인트 정리';
      const label = customBadgeText || defText;
      ctx.save();
      ctx.font = `800 ${Math.round(24 * u)}px ${fonts.badge}`;
      const pillW = Math.max(210 * u, ctx.measureText(label).width + 48 * u);
      const pillH = 54 * u;
      const bx = 44 * u + badgeShiftX;
      const by = 76 * u + badgeShiftY;
      ctx.translate(bx, by);
      ctx.scale(badgeScale, badgeScale);
      ctx.fillStyle = 'rgba(7, 16, 36, 0.85)';
      roundRect(ctx, 0, 0, pillW, pillH, 12 * u);
      ctx.fill();
      ctx.fillStyle = accent;
      roundRect(ctx, 0, 0, 10 * u, pillH, 4 * u);
      ctx.fill();
      ctx.fillStyle = '#F8FAFC';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 24 * u, pillH / 2 + 1 * u);
      ctx.restore();
      recordBadgeHitBox(bx, by, pillW, pillH, defText);
    }
  }

  // NEW Template 9: Cinema Film Letterbox (Travel / Honeymoon / Emotional Vlog)
  if (tpl === 'cinema-film') {
    const barH = Math.round(H * 0.068);
    ctx.save();
    ctx.fillStyle = 'rgba(8, 8, 10, 0.94)';
    ctx.fillRect(0, 0, W, barH);
    ctx.fillRect(0, H - barH, W, barH);
    ctx.restore();

    if (showTplBadge) {
      const defText = 'FILM 24FPS · CINEMA LOG';
      const label = customBadgeText || defText;
      ctx.save();
      ctx.font = `600 ${Math.round(20 * u)}px "Montserrat", sans-serif`;
      const pillW = Math.max(200 * u, ctx.measureText(label).width + 24 * u);
      const pillH = Math.max(36 * u, barH * 0.72);
      const bx = 30 * u + badgeShiftX;
      const by = (barH - pillH) / 2 + badgeShiftY;
      ctx.translate(bx, by);
      ctx.scale(badgeScale, badgeScale);
      ctx.fillStyle = 'rgba(245, 224, 172, 0.78)';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 8 * u, pillH / 2);
      ctx.restore();
      ctx.save();
      ctx.fillStyle = 'rgba(245, 224, 172, 0.78)';
      ctx.font = `600 ${Math.round(20 * u)}px "Montserrat", sans-serif`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`SCENE ${String(sceneIndex + 1).padStart(2, '0')}`, W - 38 * u, barH / 2);
      ctx.restore();
      recordBadgeHitBox(bx, by, pillW, pillH, defText);
    }
  }

  // NEW Template 10: Food & Cafe Tasting Menu (Food / Cafe / Recipe)
  if (tpl === 'food-menu' && showTplBadge) {
    const defText = '☕ 오늘의 미식 기록';
    const label = customBadgeText || defText;
    ctx.save();
    ctx.font = `700 ${Math.round(22 * u)}px ${fonts.sub}`;
    const pillW = Math.max(200 * u, ctx.measureText(label).width + 52 * u);
    const pillH = 50 * u;
    const bx = 40 * u + badgeShiftX;
    const by = 74 * u + badgeShiftY;
    ctx.translate(bx, by);
    ctx.scale(badgeScale, badgeScale);
    ctx.fillStyle = 'rgba(38, 25, 16, 0.76)';
    roundRect(ctx, 0, 0, pillW, pillH, 25 * u);
    ctx.fill();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
    ctx.lineWidth = 2 * u;
    ctx.stroke();
    ctx.fillStyle = '#FEF3C7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pillW / 2, pillH / 2 + 1 * u);
    ctx.restore();
    recordBadgeHitBox(bx, by, pillW, pillH, defText);
  }

  // NEW Template 11: Pastel Baby & Family Diary (Baby / Parenting / Cute)
  if (tpl === 'cute-diary') {
    const pad = 28 * u;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 232, 220, 0.78)';
    ctx.lineWidth = 5 * u;
    roundRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 34 * u);
    ctx.stroke();
    ctx.restore();

    if (showTplBadge) {
      const defText = '✿ 소중한 성장 일기';
      const label = customBadgeText || defText;
      ctx.save();
      ctx.font = `700 ${Math.round(22 * u)}px ${fonts.sub}`;
      const pillW = Math.max(200 * u, ctx.measureText(label).width + 52 * u);
      const pillH = 48 * u;
      const bx = 50 * u + badgeShiftX;
      const by = 54 * u + badgeShiftY;
      ctx.translate(bx, by);
      ctx.scale(badgeScale, badgeScale);
      ctx.fillStyle = 'rgba(255, 247, 242, 0.86)';
      roundRect(ctx, 0, 0, pillW, pillH, 24 * u);
      ctx.fill();
      ctx.fillStyle = '#B45353';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, pillW / 2, pillH / 2 + 1 * u);
      ctx.restore();
      recordBadgeHitBox(bx, by, pillW, pillH, defText);
    }
  }

  // NEW Template 12: Playful Pet Moment (Cat / Dog / Pet Shorts)
  if (tpl === 'pet-bubble' && showTplBadge) {
    const defText = '🐾 오늘의 냥멍 모먼트';
    const label = customBadgeText || defText;
    ctx.save();
    ctx.font = `800 ${Math.round(22 * u)}px ${fonts.sub}`;
    const pillW = Math.max(200 * u, ctx.measureText(label).width + 48 * u);
    const pillH = 50 * u;
    const bx = 42 * u + badgeShiftX;
    const by = 72 * u + badgeShiftY;
    ctx.translate(bx, by);
    ctx.scale(badgeScale, badgeScale);
    ctx.fillStyle = 'rgba(255, 250, 235, 0.9)';
    roundRect(ctx, 0, 0, pillW, pillH, 25 * u);
    ctx.fill();
    ctx.strokeStyle = `${accent}CC`;
    ctx.lineWidth = 2.5 * u;
    ctx.stroke();
    ctx.fillStyle = '#3B2818';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pillW / 2, pillH / 2 + 1 * u);
    ctx.restore();
    recordBadgeHitBox(bx, by, pillW, pillH, defText);
  }

  // NEW Template 13: YouTube Longform Documentary / Chapter (16:9 Widescreen & Info)
  if (tpl === 'longform-docu' && showTplBadge) {
    const defText = `CH.${String(sceneIndex + 1).padStart(2, '0')} · LOG`;
    const label = customBadgeText || defText;
    ctx.save();
    ctx.font = `700 ${Math.round(21 * u)}px "Montserrat", sans-serif`;
    const pillW = Math.max(176 * u, ctx.measureText(label).width + 46 * u);
    const pillH = 46 * u;
    const bx = 44 * u + badgeShiftX;
    const by = 46 * u + badgeShiftY;
    ctx.translate(bx, by);
    ctx.scale(badgeScale, badgeScale);
    ctx.fillStyle = 'rgba(12, 16, 28, 0.78)';
    roundRect(ctx, 0, 0, pillW, pillH, 10 * u);
    ctx.fill();
    ctx.fillStyle = accent;
    roundRect(ctx, 0, 0, 8 * u, pillH, 4 * u);
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 22 * u, pillH / 2 + 1 * u);
    ctx.restore();
    recordBadgeHitBox(bx, by, pillW, pillH, defText);
  }

  // Final screen optional brand lockup (skip on dedicated custom endcards)
  if (isFinalScene && design.endBrandOnly && !scene.isEndcard) {
    drawFinalBrandLockup(ctx, settings, accent, fonts, enterT, tpl === 'luxury-dark', subtitlePos);
  }

  // Offer scene price card (non-luxury)
  if (scene.role === 'offer' && tpl !== 'luxury-dark') {
    drawPriceOfferOverlay(ctx, product, accent, fonts, enterT);
  }

  if (design.showSubtitles === false || subSourceScene.showSubtitle === false) {
    return;
  }

  // Package C: Multi-Cue Subtitles inside a single scene (subCues override headline/subtext by localTime!)
  let activeHeadline = subSourceScene.headline || '';
  let activeSubtext = subSourceScene.subtext || '';
  let cueAnimLocalTime = localTime;
  const subCues = Array.isArray(subSourceScene.subCues) ? subSourceScene.subCues : [];
  if (subCues.length > 0) {
    if (isLinkedContinuation) {
      const lastCue = subCues[subCues.length - 1];
      activeHeadline = (lastCue?.text || '').trim() || subSourceScene.headline || '';
      activeSubtext =
        lastCue?.subtext && String(lastCue.subtext).trim()
          ? lastCue.subtext
          : subSourceScene.subtext || '';
    } else {
      const matched =
        subCues.find(
          (c) => localTime >= (Number(c.start) || 0) && localTime <= (Number(c.end) || sceneDur)
        ) || subCues[subCues.length - 1];
      activeHeadline = (matched?.text || '').trim() || subSourceScene.headline || '';
      activeSubtext =
        matched?.subtext && String(matched.subtext).trim()
          ? matched.subtext
          : subSourceScene.subtext || '';
      cueAnimLocalTime = Math.max(0, localTime - (Number(matched?.start) || 0));
    }
  }
  const activeSceneForSub = { ...subSourceScene, headline: activeHeadline, subtext: activeSubtext };

  // Compute Subtitle Entrance Animation parameters (honoring user subtitleAnimSpeed!)
  const animSpeed = clamp(Number(design.subtitleAnimSpeed) || 1.0, 0.4, 2.5);
  const animTime = cueAnimLocalTime * animSpeed;
  const userWeight = Number(design.subtitleWeight) > 0 ? String(Math.round(Number(design.subtitleWeight))) : '';
  const bgOpacityFactor = clamp((design.subtitleBgOpacity != null ? Number(design.subtitleBgOpacity) : 78) / 100, 0, 1);
  const lineSpacing = clamp(Number(design.subtitleLineHeight) || 1.3, 1.0, 1.85);

  let animAlpha = 1;
  let animDX = 0;
  let animDY = 0;
  let animScale = 1;
  let revealRatio = 1;

  if (!isLinkedContinuation) {
    if (subtitleAnim === 'fade-up') {
      const fadeIn = clamp(animTime / 0.36, 0, 1);
      const fadeOut =
        subtitleStyle === 'editorial' && !nextContinuesSubtitle
          ? clamp((sceneDur - localTime) / 0.28, 0, 1)
          : 1;
      animAlpha = Math.min(fadeIn, fadeOut);
      animDY = (1 - easeOutCubic(fadeIn)) * (subtitleStyle === 'editorial' ? 22 : 44) * u;
    } else if (subtitleAnim === 'pop') {
      const p = clamp(animTime / 0.34, 0, 1);
      animAlpha = clamp(animTime / 0.16, 0, 1);
      animScale = 0.72 + 0.28 * easeOutBack(p);
    } else if (subtitleAnim === 'slide-left') {
      const p = clamp(animTime / 0.36, 0, 1);
      animAlpha = clamp(animTime / 0.2, 0, 1);
      animDX = (1 - easeOutCubic(p)) * 120 * u;
    } else if (subtitleAnim === 'type-reveal') {
      animAlpha = clamp(animTime / 0.12, 0, 1);
      revealRatio = clamp(animTime / Math.min(0.85, sceneDur * 0.45), 0.05, 1);
    }
  }

  const isEditorial = subtitleStyle === 'editorial';
  const anchorY = computeSubtitleAnchorY(H, subtitlePos, subtitleOffsetY, isFinalScene && tpl === 'luxury-dark', isEditorial);
  const badgeText = subSourceScene.badge || '';

  // --- STYLE 1: Luxury Editorial (Chanel / Dior minimalist typography — honors subtitlePos, offsetY, weight, lineSpacing, fontPreset!) ---
  if (subtitleStyle === 'editorial') {
    const edSize = Math.round(46 * fontScale * u);
    const edSubSize = Math.round(28 * fontScale * u);
    const edWeight = userWeight || '500';
    ctx.font = `${edWeight} ${edSize}px ${fonts.head}`;
    const headLines = wrapTextLines(ctx, activeHeadline, W - 160 * u);
    if (!headLines.length && !activeSubtext) return;

    const totalSubH = (badgeText && !isFinalScene ? 46 * u : 0) + headLines.length * (edSize * lineSpacing) + (activeSubtext ? edSubSize + 20 * u : 0) + 28 * u;
    const hitTop = anchorY - (badgeText && !isFinalScene ? 50 * u : 14 * u);
    const hitW = W * 0.84;
    const hitLeft = W / 2 + subtitleShiftX - hitW / 2;
    lastSubtitleBox = {
      x: clamp(hitLeft / W, 0.02, 0.92),
      y: clamp(hitTop / H, 0.02, 0.92),
      w: clamp(hitW / W, 0.12, 0.96),
      h: clamp(totalSubH / H, 0.06, 0.45),
    };

    ctx.save();
    ctx.globalAlpha = animAlpha;
    ctx.translate(W / 2 + subtitleShiftX + animDX, anchorY + animDY);
    ctx.scale(animScale, animScale);
    ctx.translate(-W / 2, -anchorY);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    if (badgeText && !isFinalScene) {
      ctx.fillStyle = `${accent}D9`;
      ctx.font = `600 ${Math.round(22 * u)}px ${fonts.badge}`;
      ctx.fillText(badgeText.toUpperCase(), W / 2, anchorY - 42 * u);
    }

    ctx.shadowColor = `rgba(0,0,0,${(0.35 + bgOpacityFactor * 0.65).toFixed(2)})`;
    ctx.shadowBlur = Math.round((10 + bgOpacityFactor * 18) * u);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.96)';
    ctx.font = `${edWeight} ${edSize}px ${fonts.head}`;

    let curY = anchorY;
    for (const line of headLines) {
      drawRichTextLine(ctx, line, W / 2, curY, 'center', 'rgba(248, 250, 252, 0.96)', accent, false, revealRatio);
      curY += edSize * lineSpacing;
    }

    if (activeSubtext) {
      ctx.shadowBlur = 14 * u;
      ctx.fillStyle = accent;
      ctx.font = `500 ${edSubSize}px ${fonts.sub}`;
      ctx.fillText(activeSubtext, W / 2, curY + 8 * u);
    }
    ctx.restore();
    return;
  }

  // --- STYLE 2: Glass Pill / Neon Bar / Cinema Box / Bold Stroke / Clean Text ---
  const headSize = Math.round((subtitleStyle === 'bold-stroke' ? 72 : 56) * fontScale * u);
  const subSize = Math.round((subtitleStyle === 'clean-text' ? 36 : 32) * fontScale * u);
  const effHeadWeight = userWeight || fonts.headWeight;
  ctx.font = `${effHeadWeight} ${headSize}px ${fonts.head}`;
  const headLines = wrapTextLines(ctx, activeHeadline, W - 160 * u);

  if (headLines.length || activeSubtext || badgeText) {
    const estH = (badgeText ? 68 * u : 0) + headLines.length * (headSize * lineSpacing) + (activeSubtext ? 74 * u : 0) + 54 * u;
    const hitTop = anchorY - (badgeText ? 76 * u : 32 * u);
    const hitW = W - 110 * u;
    const hitLeft = W / 2 + subtitleShiftX - hitW / 2;
    lastSubtitleBox = {
      x: clamp(hitLeft / W, 0.02, 0.92),
      y: clamp(hitTop / H, 0.02, 0.92),
      w: clamp(hitW / W, 0.12, 0.96),
      h: clamp(estH / H, 0.08, 0.5),
    };
  }

  ctx.save();
  ctx.globalAlpha = animAlpha;
  ctx.translate(W / 2 + subtitleShiftX + animDX, anchorY + animDY);
  ctx.scale(animScale, animScale);
  ctx.translate(-W / 2, -anchorY);

  const boxRgb = hexToRgbTuple(design.subtitleBoxColor || '#0b0d14', [11, 13, 20]);
  const boxLum = 0.299 * boxRgb[0] + 0.587 * boxRgb[1] + 0.114 * boxRgb[2];
  const boxMainTextColor = boxLum > 170 ? '#12141a' : '#F8FAFC';
  const boxSubTextColor = boxLum > 170 ? '#2d323e' : accent;
  const boxStrokeColor = boxLum > 170 ? 'rgba(15, 20, 30, 0.18)' : 'rgba(255, 255, 255, 0.22)';
  const radiusScale = design.subtitleBoxRadius === 'sharp' ? 0.25 : design.subtitleBoxRadius === 'pill' ? 1.85 : 1.0;

  if (subtitleStyle === 'glass-pill' || subtitleStyle === 'neon-bar') {
    const isNeon = subtitleStyle === 'neon-bar';
    const blockH =
      (badgeText ? 54 * u : 0) +
      headLines.length * (headSize * lineSpacing) +
      (activeSubtext ? 58 * u : 0) +
      56 * u;
    const boxY = anchorY - 30 * u;
    const boxX = 64 * u;
    const boxW = W - 128 * u;

    ctx.fillStyle = `rgba(${boxRgb[0]}, ${boxRgb[1]}, ${boxRgb[2]}, ${bgOpacityFactor.toFixed(2)})`;
    roundRect(ctx, boxX, boxY, boxW, blockH, Math.round((isNeon ? 18 : 28) * radiusScale * u));
    ctx.fill();
    ctx.strokeStyle = isNeon ? `${accent}AA` : boxStrokeColor;
    ctx.lineWidth = 2 * u;
    ctx.stroke();

    ctx.fillStyle = accent;
    roundRect(ctx, boxX + 26 * u, boxY + 28 * u, (isNeon ? 12 : 9) * u, blockH - 56 * u, 5 * u);
    ctx.fill();

    let curY = boxY + 34 * u;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    if (badgeText) {
      ctx.fillStyle = boxLum > 170 ? '#111318' : accent;
      ctx.font = `800 ${Math.round(26 * u)}px ${fonts.badge}`;
      ctx.fillText(badgeText, boxX + 58 * u, curY);
      curY += 46 * u;
    }

    ctx.font = `${effHeadWeight} ${headSize}px ${fonts.head}`;
    for (const line of headLines) {
      drawRichTextLine(ctx, line, boxX + 58 * u, curY, 'left', boxMainTextColor, accent, false, revealRatio);
      curY += headSize * lineSpacing;
    }

    if (activeSubtext) {
      curY += 8 * u;
      ctx.fillStyle = boxSubTextColor;
      ctx.font = `600 ${subSize}px ${fonts.sub}`;
      ctx.fillText(activeSubtext, boxX + 58 * u, curY);
    }
  } else if (subtitleStyle === 'highlight-strip') {
    let curY = anchorY;
    const lineH = headSize * lineSpacing;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = `${effHeadWeight} ${headSize}px ${fonts.head}`;
    for (const line of headLines) {
      const cleanW = ctx.measureText(line.replace(/[\[\]]/g, '')).width;
      const stripW = Math.min(W - 80 * u, cleanW + 46 * u);
      const stripH = headSize + 20 * u;
      ctx.fillStyle = `rgba(${boxRgb[0]}, ${boxRgb[1]}, ${boxRgb[2]}, ${bgOpacityFactor.toFixed(2)})`;
      roundRect(ctx, W / 2 - stripW / 2, curY - 8 * u, stripW, stripH, Math.round(14 * radiusScale * u));
      ctx.fill();
      drawRichTextLine(ctx, line, W / 2, curY, 'center', boxMainTextColor, boxLum > 170 ? '#b45309' : accent, false, revealRatio);
      curY += lineH + 8 * u;
    }
    if (activeSubtext) {
      ctx.font = `600 ${subSize}px ${fonts.sub}`;
      const subW = Math.min(W - 96 * u, ctx.measureText(activeSubtext).width + 38 * u);
      const subH = subSize + 18 * u;
      ctx.fillStyle = `rgba(${boxRgb[0]}, ${boxRgb[1]}, ${boxRgb[2]}, ${(bgOpacityFactor * 0.92).toFixed(2)})`;
      roundRect(ctx, W / 2 - subW / 2, curY + 2 * u, subW, subH, Math.round(12 * radiusScale * u));
      ctx.fill();
      ctx.fillStyle = boxSubTextColor;
      ctx.fillText(activeSubtext, W / 2, curY + 10 * u);
    }
  } else if (subtitleStyle === 'cinema-box') {
    const padX = 44 * u;
    const padY = 24 * u;
    const lineH = headSize * lineSpacing;
    const maxHeadW = headLines.reduce((mx, l) => Math.max(mx, ctx.measureText(l.replace(/[\[\]]/g, '')).width), 0);
    ctx.font = `600 ${subSize}px ${fonts.sub}`;
    const subMeasureW = activeSubtext ? ctx.measureText(activeSubtext).width : 0;
    const contentW = Math.max(maxHeadW, subMeasureW);
    const boxW = Math.min(W - 88 * u, Math.max(contentW + padX * 2, 260 * u));
    const boxH = headLines.length * lineH + padY * 2 + (activeSubtext ? subSize + 18 * u : 0);
    const boxX = (W - boxW) / 2;
    const boxY = anchorY - padY;

    ctx.fillStyle = `rgba(${boxRgb[0]}, ${boxRgb[1]}, ${boxRgb[2]}, ${bgOpacityFactor.toFixed(2)})`;
    roundRect(ctx, boxX, boxY, boxW, boxH, Math.round(18 * radiusScale * u));
    ctx.fill();
    ctx.strokeStyle = boxStrokeColor;
    ctx.lineWidth = 1.5 * u;
    ctx.stroke();

    let curY = anchorY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = `${effHeadWeight} ${headSize}px ${fonts.head}`;
    for (const line of headLines) {
      drawRichTextLine(ctx, line, W / 2, curY, 'center', boxMainTextColor, boxLum > 170 ? '#b45309' : accent, false, revealRatio);
      curY += lineH;
    }
    if (activeSubtext) {
      ctx.fillStyle = boxSubTextColor;
      ctx.font = `600 ${subSize}px ${fonts.sub}`;
      ctx.fillText(activeSubtext, W / 2, curY + 8 * u);
    }
  } else {
    // Clean Text-Only Default (NO opaque background box behind main OR subtext!)
    let curY = anchorY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    if (badgeText && design.subtitleStyle === 'bold-stroke') {
      ctx.font = `800 ${Math.round(26 * u)}px ${fonts.badge}`;
      ctx.shadowColor = 'rgba(0,0,0,0.75)';
      ctx.shadowBlur = 12 * u;
      ctx.fillStyle = accent;
      ctx.fillText(badgeText, W / 2, curY - 46 * u);
    }

    const isBoldOutline = design.subtitleStyle === 'bold-stroke';
    ctx.font = `${effHeadWeight} ${headSize}px ${fonts.head}`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(2, Math.round((isBoldOutline ? 10 : 4.5) * u));
    ctx.strokeStyle = isBoldOutline ? 'rgba(0,0,0,0.88)' : 'rgba(0,0,0,0.52)';
    ctx.shadowColor = 'rgba(0,0,0,0.68)';
    ctx.shadowBlur = Math.round(18 * u);

    headLines.forEach((line, idx) => {
      const y = curY + idx * (headSize * lineSpacing);
      const baseColor = idx === 0 && tpl === 'dynamic-sport' ? accent : '#FFFFFF';
      drawRichTextLine(ctx, line, W / 2, y, 'center', baseColor, accent, true, revealRatio);
    });

    curY += headLines.length * (headSize * lineSpacing) + 12 * u;

    if (activeSubtext) {
      ctx.font = `600 ${subSize}px ${fonts.sub}`;
      ctx.lineWidth = Math.max(1.5, Math.round(3.5 * u));
      ctx.strokeStyle = 'rgba(0,0,0,0.58)';
      ctx.shadowColor = 'rgba(0,0,0,0.72)';
      ctx.shadowBlur = Math.round(14 * u);
      ctx.strokeText(activeSubtext, W / 2, curY);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillText(activeSubtext, W / 2, curY);
    }
  }
  ctx.restore();

  if (shouldShowEndingCtaHere && design.showEndingPill !== false && tpl !== 'luxury-dark') {
    drawCtaButton(ctx, product.cta, accent, fonts, localTime, enterT, design.endingCtaPosY ?? 81);
  }
}

export function getSceneAtTime(scenes, timeSec) {
  let acc = 0;
  for (let i = 0; i < scenes.length; i++) {
    const dur = Math.max(0.2, Number(scenes[i].duration) || 2.2);
    if (timeSec < acc + dur || i === scenes.length - 1) {
      const localTime = clamp(timeSec - acc, 0, dur);
      return {
        scene: scenes[i],
        index: i,
        localTime,
        duration: dur,
        localProgress: clamp(localTime / dur, 0, 1),
      };
    }
    acc += dur;
  }
  return null;
}

export function getTotalDuration(scenes) {
  return scenes.reduce((sum, s) => sum + Math.max(0.2, Number(s.duration) || 2.2), 0);
}

/**
 * Renders the outgoing scene safely for smooth zero-stall transitions:
 * - During live playback / export: uses the GPU-cached snapshot of the outgoing scene (ZERO video seek stall!)
 * - When scrubbing manually while paused: renders prevScene directly if no cached snapshot matches.
 */
function drawOutgoingForTransition(ctx, state, prevScene, prevIndex, isPlaying) {
  const W = ctx.canvas.width || WIDTH;
  const H = ctx.canvas.height || HEIGHT;
  if (
    transCache.outgoingCanvas &&
    transCache.outgoingSceneId === prevScene.id &&
    transCache.outgoingCanvas.width === W &&
    transCache.outgoingCanvas.height === H
  ) {
    ctx.drawImage(transCache.outgoingCanvas, 0, 0, W, H);
    return;
  }
  // Fallback (e.g., manual scrub straight into a transition point while paused)
  if (!isPlaying) {
    drawImageWithMotion(ctx, state.assets, prevScene, 1, prevScene.duration, prevScene.motion, prevIndex, state.design, false);
  }
}

export function renderFrame(ctx, state, timeSec, forcePlaying = false) {
  const W = ctx.canvas.width || WIDTH;
  const H = ctx.canvas.height || HEIGHT;
  const u = Math.min(W, H) / 1080;
  ctx.clearRect(0, 0, W, H);
  const isPlaying = Boolean(forcePlaying || state.playback?.isPlaying);

  if (!state.scenes.length) {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#0f172a');
    g.addColorStop(1, '#1e293b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#e8c56b';
    ctx.font = `900 ${Math.round(56 * u)}px "Pretendard", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('CHALKIP · 찰킵', W / 2, H / 2 - 36 * u);
    ctx.fillStyle = '#94a3b8';
    ctx.font = `500 ${Math.round(30 * u)}px "Pretendard", sans-serif`;
    const emptyMsg = state.assets?.length
      ? `소재함에 ${state.assets.length}개 준비됨 · 하단 타임라인으로 드래그하세요`
      : '사진·영상을 올리거나 상단에서 주제를 선택하세요';
    ctx.fillText(emptyMsg, W / 2, H / 2 + 32 * u);
    return;
  }

  const info = getSceneAtTime(state.scenes, timeSec);
  if (!info) return;

  const { scene, index, localTime, localProgress } = info;

  // Detect scene boundary switch -> freeze last clean rendered frame as outgoing transition source!
  if (transCache.lastSceneId !== scene.id) {
    if (transCache.lastSceneId && transCache.lastRenderedCanvas && transCache.lastRenderedCanvas.width === W && transCache.lastRenderedCanvas.height === H) {
      transCache.outgoingCanvas = ensureOffscreenCanvas(transCache.outgoingCanvas, W, H);
      const oCtx = transCache.outgoingCanvas.getContext('2d');
      oCtx.clearRect(0, 0, W, H);
      oCtx.drawImage(transCache.lastRenderedCanvas, 0, 0);
      transCache.outgoingSceneId = transCache.lastSceneId;
    }
    transCache.lastSceneId = scene.id;
  }

  const transition =
    scene.transition && scene.transition !== 'inherit'
      ? scene.transition
      : state.design.transitionStyle || 'fade';
  const previewRate = forcePlaying
    ? clamp(Number(state._exportPlaybackRate) || 1.0, 0.1, 8.0)
    : clamp(Number(state.playback?.previewRate) || 1.0, 0.1, 8.0);
  const customTransDur = Number(state.design.transitionDuration);
  const transDur =
    transition === 'none'
      ? 0
      : customTransDur > 0.05
      ? clamp(customTransDur, 0.12, 0.9)
      : transition === 'fade' || transition === 'dip-black'
      ? 0.44
      : transition === 'whip-blur' || transition === 'slide'
      ? 0.34
      : 0.36;
  const transT =
    index > 0 && transDur > 0 && state.design.enableVisualFx !== false
      ? clamp(localTime / transDur, 0, 1)
      : 1;

  let cutPulse = 0;
  const prevScene = index > 0 ? state.scenes[index - 1] : null;

  ctx.save();
  // Per-Scene Impact Camera Shake / Punch (CrossFit plate slam & bass drop physical recoil!)
  const impact = scene.impactEffect || 'none';
  if (state.design.enableVisualFx !== false && impact !== 'none' && localTime < 0.24) {
    const decay = 1 - localTime / 0.24;
    const damp = decay * decay;
    if (impact === 'bass-shake') {
      const sx = Math.sin(localTime * 115) * 20 * damp * u;
      const sy = Math.cos(localTime * 140) * 16 * damp * u;
      const punch = 1 + 0.045 * damp;
      ctx.translate(W / 2 + sx, H / 2 + sy);
      ctx.scale(punch, punch);
      ctx.translate(-W / 2, -H / 2);
    } else if (impact === 'flash-punch') {
      const punch = 1 + 0.07 * damp;
      ctx.translate(W / 2, H / 2);
      ctx.scale(punch, punch);
      ctx.translate(-W / 2, -H / 2);
    }
  }
  if (transT < 1 && prevScene && transition === 'fade') {
    // Silky sinusoidal/cubic crossfade (zero black flash, zero video seek!)
    const p = easeInOutCubic(transT);
    drawOutgoingForTransition(ctx, state, prevScene, index - 1, isPlaying);
    ctx.save();
    ctx.globalAlpha = p;
    cutPulse = drawImageWithMotion(ctx, state.assets, scene, localProgress, localTime, scene.motion, index, state.design, isPlaying, previewRate);
    ctx.restore();
  } else if (transT < 1 && prevScene && transition === 'dip-black') {
    // True cinema dip-to-black: outgoing smoothly dims 0..0.48, incoming smoothly emerges 0.52..1.0
    ctx.fillStyle = '#040508';
    ctx.fillRect(0, 0, W, H);
    if (transT < 0.5) {
      const outA = 1 - easeInOutCubic(transT * 2);
      ctx.save();
      ctx.globalAlpha = outA;
      drawOutgoingForTransition(ctx, state, prevScene, index - 1, isPlaying);
      ctx.restore();
      // Keep incoming video advancing silently so it's warm & frame-ready at 0.5!
      const incomingAsset = state.assets.find((a) => a.id === scene.assetId);
      if (!frameExactMode && isPlaying && incomingAsset?.type === 'video' && incomingAsset.videoEl?.paused && incomingAsset.videoEl.readyState >= 2) {
        incomingAsset.videoEl.play().catch(() => {});
      }
    } else {
      const inA = easeInOutCubic((transT - 0.5) * 2);
      ctx.save();
      ctx.globalAlpha = inA;
      cutPulse = drawImageWithMotion(ctx, state.assets, scene, localProgress, localTime, scene.motion, index, state.design, isPlaying, previewRate);
      ctx.restore();
    }
  } else if (transT < 1 && prevScene && transition === 'slide') {
    // Smooth push-slide: outgoing slides left while incoming slides in seamlessly side-by-side
    const p = easeOutQuint(transT);
    ctx.save();
    ctx.translate(-p * W * 0.35, 0);
    ctx.globalAlpha = 1 - p * 0.35;
    drawOutgoingForTransition(ctx, state, prevScene, index - 1, isPlaying);
    ctx.restore();

    ctx.save();
    ctx.translate((1 - p) * W, 0);
    cutPulse = drawImageWithMotion(ctx, state.assets, scene, localProgress, localTime, scene.motion, index, state.design, isPlaying, previewRate);
    ctx.restore();
  } else if (transT < 1 && prevScene && transition === 'whip-blur') {
    // One-take directional whip-pan with 3-tap horizontal smear + kinetic stretch (0 CPU filter stutter)
    const p = easeOutQuint(transT);
    const speedPeak = Math.sin(p * Math.PI);
    const stretchX = 1 + speedPeak * 0.1;
    const smearPx = 28 * speedPeak;
    const drawSmeared = (drawFn, baseAlpha) => {
      const taps = smearPx > 1.5 ? [-smearPx, 0, smearPx] : [0];
      const weights = taps.length === 3 ? [0.24, 0.52, 0.24] : [1.0];
      for (let i = 0; i < taps.length; i++) {
        ctx.save();
        ctx.translate(W / 2 + taps[i], H / 2);
        ctx.scale(stretchX, 1);
        ctx.translate(-W / 2, -H / 2);
        ctx.globalAlpha = clamp(baseAlpha * weights[i] * (taps.length === 3 ? 1.15 : 1), 0, 1);
        drawFn();
        ctx.restore();
      }
    };

    ctx.save();
    ctx.translate(-p * W * 0.85, 0);
    drawSmeared(() => drawOutgoingForTransition(ctx, state, prevScene, index - 1, isPlaying), 1 - p * 0.85);
    ctx.restore();

    ctx.save();
    ctx.translate((1 - p) * W, 0);
    drawSmeared(() => {
      cutPulse = drawImageWithMotion(ctx, state.assets, scene, localProgress, localTime, scene.motion, index, state.design, isPlaying, previewRate);
    }, 1);
    ctx.restore();

    if (speedPeak > 0.05) {
      const streak = ctx.createLinearGradient(0, 0, W, 0);
      streak.addColorStop(0, 'rgba(255,255,255,0)');
      streak.addColorStop(0.5, `rgba(255,255,255,${speedPeak * 0.14})`);
      streak.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = streak;
      ctx.fillRect(0, 0, W, H);
    }
  } else if (transT < 1 && prevScene && transition === 'whip-zoom') {
    // One-take zoom-through blur: aggressive outgoing zoom (1.0 -> 1.32) with 2-tap radial smear + incoming snap (1.28 -> 1.0)
    const p = easeInOutCubic(transT);
    const speedPeak = Math.sin(p * Math.PI);
    const outS = 1 + p * 0.32;
    const outAlpha = 1 - p;

    const outTaps = speedPeak > 0.12 ? [outS * 0.96, outS] : [outS];
    const outWeights = outTaps.length === 2 ? [0.38, 0.68] : [1.0];
    for (let i = 0; i < outTaps.length; i++) {
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.scale(outTaps[i], outTaps[i]);
      ctx.translate(-W / 2, -H / 2);
      ctx.globalAlpha = clamp(outAlpha * outWeights[i], 0, 1);
      drawOutgoingForTransition(ctx, state, prevScene, index - 1, isPlaying);
      ctx.restore();
    }

    const inS = 1.28 - 0.28 * p;
    const inAlpha = clamp(p * 1.18, 0, 1);
    const inTaps = speedPeak > 0.12 ? [inS * 1.04, inS] : [inS];
    const inWeights = inTaps.length === 2 ? [0.35, 0.72] : [1.0];
    for (let i = 0; i < inTaps.length; i++) {
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.scale(inTaps[i], inTaps[i]);
      ctx.translate(-W / 2, -H / 2);
      ctx.globalAlpha = clamp(inAlpha * inWeights[i], 0, 1);
      cutPulse = drawImageWithMotion(ctx, state.assets, scene, localProgress, localTime, scene.motion, index, state.design, isPlaying, previewRate);
      ctx.restore();
    }
  } else if (transT < 1 && prevScene && transition === 'zoom') {
    // Smooth zoom-through crossfade: outgoing gently zooms in + fades out, incoming eases smoothly from 1.14 -> 1.0
    const p = easeInOutCubic(transT);
    ctx.save();
    const outS = 1 + p * 0.14;
    ctx.translate(W / 2, H / 2);
    ctx.scale(outS, outS);
    ctx.translate(-W / 2, -H / 2);
    ctx.globalAlpha = 1 - p;
    drawOutgoingForTransition(ctx, state, prevScene, index - 1, isPlaying);
    ctx.restore();

    ctx.save();
    const inS = 1.14 - 0.14 * p;
    ctx.translate(W / 2, H / 2);
    ctx.scale(inS, inS);
    ctx.translate(-W / 2, -H / 2);
    ctx.globalAlpha = clamp(p * 1.15, 0, 1);
    cutPulse = drawImageWithMotion(ctx, state.assets, scene, localProgress, localTime, scene.motion, index, state.design, isPlaying, previewRate);
    ctx.restore();
  } else {
    // Normal frame or flash transition base
    if (transT < 1 && prevScene && transition === 'flash' && transT < 0.35) {
      drawOutgoingForTransition(ctx, state, prevScene, index - 1, isPlaying);
    } else {
      cutPulse = drawImageWithMotion(ctx, state.assets, scene, localProgress, localTime, scene.motion, index, state.design, isPlaying, previewRate);
    }
  }
  ctx.restore();

  // Save clean raw media frame (before text/UI overlays) for the NEXT scene transition snapshot!
  if (transT >= 1 || localTime > 0.25) {
    transCache.lastRenderedCanvas = ensureOffscreenCanvas(transCache.lastRenderedCanvas, W, H);
    const lCtx = transCache.lastRenderedCanvas.getContext('2d');
    lCtx.clearRect(0, 0, W, H);
    lCtx.drawImage(ctx.canvas, 0, 0);
  }

  if (state.design.enableVisualFx !== false) {
    if (transT < 1 && transition === 'flash') {
      // Bell-curve flash peak right across the cut boundary (no harsh snap!)
      const flashAlpha = Math.sin(transT * Math.PI) * 0.78;
      ctx.fillStyle = `rgba(255,255,255,${flashAlpha})`;
      ctx.fillRect(0, 0, W, H);
    } else if (scene.impactEffect === 'flash-punch' && localTime < 0.14) {
      ctx.fillStyle = `rgba(255,255,255,${(1 - localTime / 0.14) * 0.55})`;
      ctx.fillRect(0, 0, W, H);
    } else if (cutPulse > 0) {
      ctx.fillStyle = `rgba(255,255,255,${cutPulse})`;
      ctx.fillRect(0, 0, W, H);
    }

    if (state.design.template === 'luxury-dark') {
      drawLuxuryDarkAtmosphere(ctx, timeSec, state.design.accentColor || '#D4AF37');
    } else {
      drawCinematicScrim(ctx, state.design.subtitlePos);
    }
  }

  drawSceneOverlays(ctx, state, scene, localTime, timeSec);
  drawAvatarPipLayer(ctx, state, scene, timeSec, isPlaying);
  drawTopProgressAndBrand(ctx, state, index, localProgress);
  drawCornerWatermarkCover(ctx, state);
  drawTemplateOverlay(ctx, state, scene, index, localTime);
  if (state._cardNewsSlide) {
    drawCardNewsChrome(ctx, state, state._cardNewsSlide);
  }
  if (state._isExporting && state._isPro === false) {
    drawFreeTierWatermark(ctx);
  }
}

function drawFreeTierWatermark(ctx) {
  const W = ctx.canvas.width || WIDTH;
  const H = ctx.canvas.height || HEIGHT;
  const u = Math.min(W, H) / 1080;
  ctx.save();
  const text = '✦ CHALKIP · 찰킵';
  ctx.font = `700 ${Math.round(22 * u)}px "Pretendard", sans-serif`;
  const tw = ctx.measureText(text).width + 36 * u;
  const th = 42 * u;
  const x = W - tw - 28 * u;
  const y = H - th - 26 * u;
  ctx.fillStyle = 'rgba(12, 11, 15, 0.72)';
  roundRect(ctx, x, y, tw, th, th / 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 197, 107, 0.5)';
  ctx.lineWidth = 1.5 * u;
  ctx.stroke();
  ctx.fillStyle = '#E8C56B';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + tw / 2, y + th / 2 + 1 * u);
  ctx.restore();
}

function drawCardNewsChrome(ctx, state, slideInfo) {
  const W = ctx.canvas.width || WIDTH;
  const H = ctx.canvas.height || HEIGHT;
  const u = Math.min(W, H) / 1080;
  const accent = state.design.accentColor || '#D4AF37';
  const fonts = getFonts(state.design);
  const { index, total, showSwipe = true } = slideInfo;

  ctx.save();
  // Top-right slide page pill (e.g. 1 / 11)
  const pageText = `${index + 1} / ${total}`;
  ctx.font = `800 ${Math.round(24 * u)}px ${fonts.badge}`;
  const pw = ctx.measureText(pageText).width + 44 * u;
  const ph = 48 * u;
  const px = W - pw - 36 * u;
  const py = 38 * u;
  ctx.fillStyle = 'rgba(8, 10, 16, 0.78)';
  roundRect(ctx, px, py, pw, ph, ph / 2);
  ctx.fill();
  ctx.strokeStyle = `${accent}88`;
  ctx.lineWidth = 2 * u;
  ctx.stroke();
  ctx.fillStyle = '#F8FAFC';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pageText, px + pw / 2, py + ph / 2 + 1);

  // Bottom-left swipe indicator on non-final slides
  if (showSwipe && index < total - 1) {
    const swipeText = 'SWIPE →';
    ctx.font = `800 ${Math.round(22 * u)}px ${fonts.badge}`;
    const sw = ctx.measureText(swipeText).width + 38 * u;
    const sh = 46 * u;
    const sx = 36 * u;
    const sy = H - sh - 54 * u;
    ctx.fillStyle = 'rgba(8, 10, 16, 0.72)';
    roundRect(ctx, sx, sy, sw, sh, sh / 2);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(swipeText, sx + sw / 2, sy + sh / 2 + 1);
  }
  ctx.restore();
}

function drawCornerWatermarkCover(ctx, state) {
  const W = ctx.canvas.width || WIDTH;
  const H = ctx.canvas.height || HEIGHT;
  const u = Math.min(W, H) / 1080;
  const { design, settings, product } = state;
  const mode = design.cornerCoverMode || 'none';
  if (mode === 'none') return;

  const accent = design.accentColor || '#D4AF37';
  const fonts = getFonts(design);
  const brandName = (settings.brandName || '').trim() || 'MY STUDIO';

  ctx.save();
  const rad = ctx.createRadialGradient(W - 95 * u, H - 105 * u, 18 * u, W - 95 * u, H - 105 * u, 255 * u);
  rad.addColorStop(0, 'rgba(4, 5, 8, 0.96)');
  rad.addColorStop(0.55, 'rgba(4, 5, 8, 0.72)');
  rad.addColorStop(1, 'rgba(4, 5, 8, 0)');
  ctx.fillStyle = rad;
  ctx.fillRect(W - 360 * u, H - 360 * u, 360 * u, 360 * u);

  if (mode === 'dark-corner') {
    ctx.restore();
    return;
  }

  if (mode === 'custom-logo' && design.customLogoImg) {
    const img = design.customLogoImg;
    const maxW = 240 * u;
    const maxH = 96 * u;
    const ratio = Math.min(maxW / (img.naturalWidth || 1), maxH / (img.naturalHeight || 1));
    const lw = Math.round((img.naturalWidth || 120) * ratio);
    const lh = Math.round((img.naturalHeight || 60) * ratio);
    const padX = 22 * u;
    const padY = 14 * u;
    const bx = W - lw - padX * 2 - 28 * u;
    const by = H - lh - padY * 2 - 44 * u;

    ctx.fillStyle = 'rgba(7, 9, 14, 0.88)';
    roundRect(ctx, bx, by, lw + padX * 2, lh + padY * 2, 18 * u);
    ctx.fill();
    ctx.strokeStyle = `${accent}66`;
    ctx.lineWidth = 2 * u;
    ctx.stroke();
    ctx.drawImage(img, bx + padX, by + padY, lw, lh);
    ctx.restore();
    return;
  }

  if (mode === 'product-tag') {
    const label = (product.name || 'MY CHANNEL').split(' ').slice(0, 2).join(' ').toUpperCase();
    ctx.font = `700 ${Math.round(24 * u)}px ${fonts.badge}`;
    const tw = Math.min(340 * u, ctx.measureText(label).width);
    const bw = tw + 56 * u;
    const bh = 62 * u;
    const bx = W - bw - 30 * u;
    const by = H - bh - 56 * u;

    ctx.fillStyle = 'rgba(7, 9, 14, 0.92)';
    roundRect(ctx, bx, by, bw, bh, 12 * u);
    ctx.fill();
    ctx.strokeStyle = `${accent}88`;
    ctx.lineWidth = 2 * u;
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.fillRect(bx + 18 * u, by + 20 * u, 4 * u, 22 * u);
    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx + 34 * u, by + bh / 2 + 1);
    ctx.restore();
    return;
  }

  ctx.font = `700 ${Math.round(26 * u)}px ${fonts.sub}`;
  const nameW = ctx.measureText(brandName).width;
  const bw = Math.max(228 * u, nameW + 106 * u);
  const bh = 74 * u;
  const bx = W - bw - 30 * u;
  const by = H - bh - 52 * u;

  ctx.fillStyle = 'rgba(7, 9, 14, 0.94)';
  roundRect(ctx, bx, by, bw, bh, 16 * u);
  ctx.fill();
  ctx.strokeStyle = `${accent}88`;
  ctx.lineWidth = 2 * u;
  ctx.stroke();

  ctx.fillStyle = accent;
  roundRect(ctx, bx + 14 * u, by + 14 * u, 46 * u, 46 * u, 10 * u);
  ctx.fill();
  ctx.fillStyle = '#07090E';
  ctx.font = `900 ${Math.round(22 * u)}px ${fonts.badge}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const initials = brandName.replace(/[^A-Za-z0-9가-힣]/g, '').slice(0, 2).toUpperCase() || 'MY';
  ctx.fillText(initials, bx + 37 * u, by + 38 * u);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#F8FAFC';
  ctx.font = `800 ${Math.round(24 * u)}px ${fonts.sub}`;
  ctx.fillText(brandName, bx + 74 * u, by + 29 * u);

  ctx.fillStyle = `${accent}CC`;
  ctx.font = `600 ${Math.round(15 * u)}px ${fonts.badge}`;
  ctx.fillText('OFFICIAL', bx + 74 * u, by + 54 * u);
  ctx.restore();
}

export function splitFeatures(raw) {
  return String(raw || '')
    .split(/(?:\r?\n)+|(?<!\d),+|,+(?!\d)/)
    .map((s) => s.trim())
    .filter(Boolean);
}
