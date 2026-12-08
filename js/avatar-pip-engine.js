// Audio-Reactive Talking Circular Avatar (PNGTuber) & Real-Time Chroma-Key Transparent PIP Engine

export const AVATAR_PIP_PRESETS = [
  {
    id: 'studio-host',
    name: '골드 호스트',
    short: 'MC',
    bg1: '#272420',
    bg2: '#0f0e0d',
    ring: '#e7c268',
    skin: '#f6d5b8',
    hair: '#1e1b18',
    outfit: '#d4af37',
  },
  {
    id: 'coach-pro',
    name: '트레이너',
    short: 'PRO',
    bg1: '#1d2b3a',
    bg2: '#0c131d',
    ring: '#38bdf8',
    skin: '#f1c7a5',
    hair: '#141821',
    outfit: '#0284c7',
  },
  {
    id: 'creator-mint',
    name: '리뷰어',
    short: 'REV',
    bg1: '#15322b',
    bg2: '#091916',
    ring: '#34d399',
    skin: '#fae0c8',
    hair: '#3b2419',
    outfit: '#10b981',
  },
  {
    id: 'luxury-mc',
    name: '아틀리에',
    short: 'AT',
    bg1: '#35222d',
    bg2: '#150d12',
    ring: '#f472b6',
    skin: '#f8dcc4',
    hair: '#24171c',
    outfit: '#be185d',
  },
];

export function createDefaultAvatarPipState() {
  return {
    enabled: false,
    mode: 'talking-avatar', // 'talking-avatar' | 'chromakey-pip'
    applyToAllScenes: true,
    sceneId: null,
    x: 0.72,
    y: 0.64,
    w: 0.22,
    h: 0.22,
    presetId: 'studio-host',
    ringStyle: 'gold-eq', // 'gold-eq' | 'gold-pulse' | 'neon-cyan' | 'minimal-white'
    nameTag: 'AI 호스트',
    sensitivity: 1.4,
    bounce: 70,
    testSpeak: false,
    idleImageDataUrl: '',
    talkImageDataUrl: '',
    // Chroma-Key settings
    chromaMediaType: '', // 'video' | 'image' | ''
    chromaDataUrl: '',
    chromaMediaName: '',
    chromaKeyPreset: 'green', // 'green' | 'blue' | 'black' | 'custom'
    chromaKeyColor: '#00d84a',
    chromaSimilarity: 38,
    chromaSmoothness: 14,
    chromaSpill: 65,
    chromaMuted: false,
    // Runtime non-serialized handles
    _idleImg: null,
    _talkImg: null,
    _chromaImg: null,
    _chromaVideoEl: null,
  };
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function hexToRgb(hex) {
  const clean = String(hex || '#00d84a').replace('#', '');
  if (clean.length !== 6) return { r: 0, g: 216, b: 74 };
  return {
    r: parseInt(clean.slice(0, 2), 16) || 0,
    g: parseInt(clean.slice(2, 4), 16) || 0,
    b: parseInt(clean.slice(4, 6), 16) || 0,
  };
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

// Runtime image cache for serialized dataUrls
const imgCache = new Map();
function resolveCachedImage(dataUrl) {
  if (!dataUrl) return null;
  let img = imgCache.get(dataUrl);
  if (!img) {
    img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = dataUrl;
    imgCache.set(dataUrl, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

// Reusable scratch canvas for 60fps real-time Chroma-Key pixel processing
let chromaScratch = null;
let chromaCtx = null;

function ensureChromaScratch(w, h) {
  if (!chromaScratch) {
    chromaScratch = document.createElement('canvas');
    chromaCtx = chromaScratch.getContext('2d', { willReadFrequently: true });
  }
  if (chromaScratch.width !== w || chromaScratch.height !== h) {
    chromaScratch.width = w;
    chromaScratch.height = h;
  }
  return chromaScratch;
}

/**
 * Generates a realistic green-screen presenter test PNG (dataUrl) so users can verify real-time
 * Chroma-Key green removal + spill suppression in 1 click without needing external files.
 */
export function createChromaDemoDataUrl() {
  const c = document.createElement('canvas');
  c.width = 480;
  c.height = 600;
  const ctx = c.getContext('2d');

  // Classic Flow / HeyGen studio green screen backdrop (#00d84a)
  ctx.fillStyle = '#00d84a';
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle green screen studio shading (tests real tolerance + spill!)
  const g = ctx.createRadialGradient(240, 260, 40, 240, 300, 340);
  g.addColorStop(0, 'rgba(20, 238, 92, 0.35)');
  g.addColorStop(1, 'rgba(0, 175, 58, 0.35)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);

  // Presenter torso / tailored charcoal blazer
  ctx.fillStyle = '#1f232c';
  ctx.beginPath();
  ctx.moveTo(85, 600);
  ctx.quadraticCurveTo(105, 410, 240, 396);
  ctx.quadraticCurveTo(375, 410, 395, 600);
  ctx.closePath();
  ctx.fill();

  // Crisp ivory inner shirt & gold lapel pin
  ctx.fillStyle = '#f5f2eb';
  ctx.beginPath();
  ctx.moveTo(200, 400);
  ctx.lineTo(240, 515);
  ctx.lineTo(280, 400);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#e7c268';
  ctx.beginPath();
  ctx.arc(308, 470, 7, 0, Math.PI * 2);
  ctx.fill();

  // Neck
  ctx.fillStyle = '#eac09d';
  ctx.fillRect(216, 336, 48, 72);

  // Hair back
  ctx.fillStyle = '#1b1817';
  ctx.beginPath();
  ctx.ellipse(240, 224, 96, 108, 0, 0, Math.PI * 2);
  ctx.fill();

  // Face
  ctx.fillStyle = '#f6d2b4';
  ctx.beginPath();
  ctx.ellipse(240, 242, 76, 94, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hair bangs
  ctx.fillStyle = '#1b1817';
  ctx.beginPath();
  ctx.arc(240, 205, 80, Math.PI * 1.05, Math.PI * 1.95);
  ctx.quadraticCurveTo(286, 198, 240, 184);
  ctx.quadraticCurveTo(192, 198, 160, 205);
  ctx.fill();

  // Eyes & warm smile
  ctx.fillStyle = '#181715';
  ctx.beginPath();
  ctx.arc(212, 242, 7, 0, Math.PI * 2);
  ctx.arc(268, 242, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(214, 240, 2.3, 0, Math.PI * 2);
  ctx.arc(270, 240, 2.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#9f4f3c';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(240, 272, 22, 0.18 * Math.PI, 0.82 * Math.PI);
  ctx.stroke();

  // Subtle lapel mic
  ctx.fillStyle = '#09090b';
  ctx.fillRect(256, 446, 12, 18);
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(262, 452, 2.2, 0, Math.PI * 2);
  ctx.fill();

  return c.toDataURL('image/png');
}

/**
 * Draws a procedural stylish studio avatar face that smoothly opens its mouth & blinks in sync with `level`.
 */
function drawBuiltinAvatarPortrait(ctx, preset, cx, cy, r, level, globalTime) {
  const grad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  grad.addColorStop(0, preset.bg1);
  grad.addColorStop(1, preset.bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Subtle studio rim backlight
  const rim = ctx.createRadialGradient(cx, cy - r * 0.15, r * 0.1, cx, cy, r);
  rim.addColorStop(0, `${preset.ring}33`);
  rim.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rim;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Shoulders
  ctx.fillStyle = preset.outfit;
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.92, r * 0.72, r * 0.48, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Neck
  ctx.fillStyle = preset.skin;
  ctx.fillRect(cx - r * 0.13, cy + r * 0.25, r * 0.26, r * 0.34);

  // Head
  ctx.fillStyle = preset.hair;
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.08, r * 0.44, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = preset.skin;
  ctx.beginPath();
  ctx.ellipse(cx, cy - r * 0.01, r * 0.36, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hair fringe
  ctx.fillStyle = preset.hair;
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.14, r * 0.39, Math.PI * 1.06, Math.PI * 1.94);
  ctx.fill();

  // Periodic natural eye blink every ~3.8s
  const blinkPhase = globalTime % 3.8;
  const isBlinking = blinkPhase > 3.66;
  ctx.fillStyle = '#181715';
  if (isBlinking) {
    ctx.strokeStyle = '#181715';
    ctx.lineWidth = Math.max(2, r * 0.045);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.18, cy - r * 0.02);
    ctx.lineTo(cx - r * 0.08, cy - r * 0.02);
    ctx.moveTo(cx + r * 0.08, cy - r * 0.02);
    ctx.lineTo(cx + r * 0.18, cy - r * 0.02);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx - r * 0.13, cy - r * 0.02, r * 0.045, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.13, cy - r * 0.02, r * 0.045, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - r * 0.115, cy - r * 0.035, r * 0.016, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.145, cy - r * 0.035, r * 0.016, 0, Math.PI * 2);
    ctx.fill();
  }

  // Audio-reactive mouth (opens proportionally to speech level!)
  const openAmt = clamp(level, 0, 1);
  if (openAmt > 0.1) {
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.17, r * (0.09 + openAmt * 0.05), r * (0.03 + openAmt * 0.085), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fda4af';
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * (0.19 + openAmt * 0.03), r * 0.06, r * (0.02 + openAmt * 0.025), 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#8b4533';
    ctx.lineWidth = Math.max(2, r * 0.035);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.11, r * 0.1, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  }
}

function drawTalkingCircularAvatar(ctx, cfg, voiceLevel, globalTime, W, H, u) {
  const rx = clamp(Number(cfg.x) || 0.72, 0, 0.94) * W;
  const ry = clamp(Number(cfg.y) || 0.64, 0, 0.94) * H;
  const side = clamp(Number(cfg.w) || 0.22, 0.1, 0.6) * W;
  const r = side / 2;
  const cx = rx + r;
  const cy = ry + r;

  const sens = clamp(Number(cfg.sensitivity) || 1.4, 0.5, 2.5);
  const testLevel = cfg.testSpeak ? 0.35 + 0.55 * Math.abs(Math.sin(globalTime * 8.5) * Math.cos(globalTime * 3.1)) : 0;
  const level = clamp(Math.max(voiceLevel * sens, testLevel), 0, 1);
  const bounceFactor = clamp(Number(cfg.bounce ?? 70) / 100, 0, 1.5);
  const isTalking = level > 0.12;

  const scaleX = 1 + level * 0.065 * bounceFactor;
  const scaleY = 1 + level * 0.085 * bounceFactor;
  const liftY = -level * 14 * u * bounceFactor;
  const tilt = isTalking ? Math.sin(globalTime * 11) * 0.045 * level * bounceFactor : Math.sin(globalTime * 1.8) * 0.012;

  const preset = AVATAR_PIP_PRESETS.find((p) => p.id === cfg.presetId) || AVATAR_PIP_PRESETS[0];
  const ringStyle = cfg.ringStyle || 'gold-eq';
  const ringColor =
    ringStyle === 'neon-cyan'
      ? '#22d3ee'
      : ringStyle === 'minimal-white'
      ? '#f8fafc'
      : '#e7c268';

  ctx.save();
  ctx.translate(cx, cy + liftY);

  // 1. Outer Audio-Reactive Waveform Ring / Pulse Halo
  if (ringStyle === 'gold-eq' || ringStyle === 'neon-cyan') {
    const barCount = 28;
    const baseR = r + 7 * u;
    ctx.save();
    for (let i = 0; i < barCount; i++) {
      const ang = (i / barCount) * Math.PI * 2 - Math.PI / 2;
      const harmonic = 0.45 + 0.55 * Math.abs(Math.sin(globalTime * 9.5 + i * 0.85));
      const barLen = (4 + level * 26 * harmonic) * u;
      const x1 = Math.cos(ang) * baseR;
      const y1 = Math.sin(ang) * baseR;
      const x2 = Math.cos(ang) * (baseR + barLen);
      const y2 = Math.sin(ang) * (baseR + barLen);
      ctx.strokeStyle = isTalking ? ringColor : `${ringColor}66`;
      ctx.lineWidth = Math.max(2.5, 4.2 * u);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    // Smooth concentric pulse halo ring
    const haloR = r + (6 + level * 22) * u;
    ctx.beginPath();
    ctx.arc(0, 0, haloR, 0, Math.PI * 2);
    ctx.fillStyle = `${ringColor}${Math.round((0.12 + level * 0.24) * 255)
      .toString(16)
      .padStart(2, '0')}`;
    ctx.fill();
  }

  // 2. Circular Avatar Body (with squash/stretch + subtle tilt)
  ctx.save();
  ctx.rotate(tilt);
  ctx.scale(scaleX, scaleY);

  ctx.shadowColor = 'rgba(0, 0, 0, 0.58)';
  ctx.shadowBlur = 24 * u;
  ctx.shadowOffsetY = 8 * u;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = '#121218';
  ctx.fill();

  ctx.save();
  ctx.shadowColor = 'transparent';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();

  const idleImg = cfg._idleImg?.complete && cfg._idleImg.naturalWidth > 0 ? cfg._idleImg : resolveCachedImage(cfg.idleImageDataUrl);
  const talkImg = cfg._talkImg?.complete && cfg._talkImg.naturalWidth > 0 ? cfg._talkImg : resolveCachedImage(cfg.talkImageDataUrl);
  const chosenImg = isTalking && talkImg ? talkImg : idleImg;

  if (chosenImg) {
    // Cover-crop portrait nicely inside the circle
    const iw = chosenImg.naturalWidth || chosenImg.width || 1;
    const ih = chosenImg.naturalHeight || chosenImg.height || 1;
    const sc = Math.max((r * 2) / iw, (r * 2) / ih);
    const dw = iw * sc;
    const dh = ih * sc;
    ctx.drawImage(chosenImg, -dw / 2, -dh / 2, dw, dh);
  } else {
    drawBuiltinAvatarPortrait(ctx, preset, 0, 0, r, level, globalTime);
  }
  ctx.restore();

  // Crisp Border Ring
  ctx.shadowColor = 'transparent';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = Math.max(3, (isTalking ? 6.5 : 4.5) * u);
  ctx.stroke();
  ctx.restore();

  // 3. Optional Bottom Name Tag / Live Speaking Pill
  const tagText = (cfg.nameTag || '').trim();
  if (tagText) {
    const fontSize = Math.round(clamp(side * 0.115, 16 * u, 30 * u));
    ctx.font = `800 ${fontSize}px "Pretendard", sans-serif`;
    const tw = ctx.measureText(tagText).width;
    const pw = tw + 28 * u + (isTalking ? 14 * u : 0);
    const ph = fontSize + 14 * u;
    const py = r - ph * 0.35;

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 10 * u;
    roundRectPath(ctx, -pw / 2, py, pw, ph, ph / 2);
    ctx.fillStyle = 'rgba(14, 14, 18, 0.88)';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = isTalking ? ringColor : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = Math.max(1.5, 2 * u);
    ctx.stroke();

    if (isTalking) {
      ctx.beginPath();
      ctx.arc(-pw / 2 + 14 * u, py + ph / 2, 4.5 * u, 0, Math.PI * 2);
      ctx.fillStyle = '#22c55e';
      ctx.fill();
    }

    ctx.fillStyle = '#f8f6f0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tagText, isTalking ? 5 * u : 0, py + ph / 2 + 1 * u);
    ctx.restore();
  }

  ctx.restore();
}

function drawChromaKeyPip(ctx, cfg, globalTime, isPlaying, W, H, u) {
  let source = null;
  let srcW = 0;
  let srcH = 0;

  if (cfg.chromaMediaType === 'video' && cfg._chromaVideoEl) {
    const v = cfg._chromaVideoEl;
    if (v.readyState >= 2 && v.videoWidth > 0) {
      if (!isPlaying && v.duration && Number.isFinite(v.duration) && v.duration > 0.05) {
        const target = ((Math.max(0, globalTime) % v.duration) + v.duration) % v.duration;
        if (Math.abs(v.currentTime - target) > 0.14) {
          try {
            v.currentTime = target;
          } catch {}
        }
      }
      source = v;
      srcW = v.videoWidth;
      srcH = v.videoHeight;
    }
  } else {
    const img =
      cfg._chromaImg?.complete && cfg._chromaImg.naturalWidth > 0
        ? cfg._chromaImg
        : resolveCachedImage(cfg.chromaDataUrl);
    if (img) {
      source = img;
      srcW = img.naturalWidth;
      srcH = img.naturalHeight;
    }
  }

  if (!source || !srcW || !srcH) return;

  // Scale processing buffer to max 420px on longest edge for silky 60fps real-time pixel keying!
  const maxProc = 420;
  const procScale = Math.min(1, maxProc / Math.max(srcW, srcH));
  const pw = Math.max(16, Math.round(srcW * procScale));
  const ph = Math.max(16, Math.round(srcH * procScale));

  const scratch = ensureChromaScratch(pw, ph);
  chromaCtx.clearRect(0, 0, pw, ph);
  chromaCtx.drawImage(source, 0, 0, pw, ph);

  const imgData = chromaCtx.getImageData(0, 0, pw, ph);
  const d = imgData.data;

  const keyPreset = cfg.chromaKeyPreset || 'green';
  const sim = clamp(Number(cfg.chromaSimilarity ?? 38), 4, 85) / 100;
  const smooth = clamp(Number(cfg.chromaSmoothness ?? 14), 0, 45) / 100;
  const spill = clamp(Number(cfg.chromaSpill ?? 65), 0, 100) / 100;

  let keyR = 0;
  let keyG = 216;
  let keyB = 74;
  if (keyPreset === 'blue') {
    keyR = 16;
    keyG = 72;
    keyB = 232;
  } else if (keyPreset === 'custom') {
    const c = hexToRgb(cfg.chromaKeyColor);
    keyR = c.r;
    keyG = c.g;
    keyB = c.b;
  }

  const maxDist = 441.67; // sqrt(255^2 * 3)
  const lowDist = sim * maxDist * 0.72;
  const highDist = (sim + Math.max(0.01, smooth)) * maxDist * 0.72;
  const rangeDist = Math.max(1, highDist - lowDist);

  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];

    if (keyPreset === 'black') {
      // Luma key for black-background Flow/AI clips
      const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      const tLow = sim * 0.65;
      const tHigh = tLow + Math.max(0.02, smooth * 0.5);
      if (luma <= tLow) {
        d[i + 3] = 0;
      } else if (luma < tHigh) {
        d[i + 3] = Math.round(((luma - tLow) / (tHigh - tLow)) * d[i + 3]);
      }
      continue;
    }

    if (keyPreset === 'green') {
      // Fast studio green-screen dominance + RGB distance hybrid
      const maxRB = Math.max(r, b);
      const greenExcess = g - maxRB;
      const dr = r - keyR;
      const dg = g - keyG;
      const db = b - keyB;
      const dist = Math.sqrt(dr * dr + dg * dg + db * db);

      // Pure green backdrop test
      const threshExcess = Math.max(12, 95 - sim * 110);
      const softBand = Math.max(8, smooth * 140);
      if (greenExcess > threshExcess && g > 55 && dist < highDist * 1.35) {
        if (greenExcess >= threshExcess + softBand) {
          d[i + 3] = 0;
        } else {
          const keep = 1 - (greenExcess - threshExcess) / softBand;
          d[i + 3] = Math.round(clamp(keep, 0, 1) * d[i + 3]);
        }
      } else if (dist < lowDist) {
        d[i + 3] = 0;
      } else if (dist < highDist) {
        d[i + 3] = Math.round(((dist - lowDist) / rangeDist) * d[i + 3]);
      }

      // Green spill suppression on edge pixels (eliminates green halo around hair/shoulders!)
      if (spill > 0 && d[i + 3] > 0 && g > maxRB) {
        const excess = g - maxRB;
        d[i + 1] = Math.round(g - excess * spill * 0.85);
      }
    } else if (keyPreset === 'blue') {
      const maxRG = Math.max(r, g);
      const blueExcess = b - maxRG;
      const threshExcess = Math.max(12, 95 - sim * 110);
      const softBand = Math.max(8, smooth * 140);
      if (blueExcess > threshExcess && b > 55) {
        if (blueExcess >= threshExcess + softBand) {
          d[i + 3] = 0;
        } else {
          const keep = 1 - (blueExcess - threshExcess) / softBand;
          d[i + 3] = Math.round(clamp(keep, 0, 1) * d[i + 3]);
        }
      }
      if (spill > 0 && d[i + 3] > 0 && b > maxRG) {
        d[i + 2] = Math.round(b - (b - maxRG) * spill * 0.85);
      }
    } else {
      // Custom color Euclidean chroma key
      const dr = r - keyR;
      const dg = g - keyG;
      const db = b - keyB;
      const dist = Math.sqrt(dr * dr + dg * dg + db * db);
      if (dist <= lowDist) {
        d[i + 3] = 0;
      } else if (dist < highDist) {
        d[i + 3] = Math.round(((dist - lowDist) / rangeDist) * d[i + 3]);
      }
    }
  }

  chromaCtx.putImageData(imgData, 0, 0);

  // Preserve source aspect ratio inside user's PIP box!
  const boxX = clamp(Number(cfg.x) || 0.64, 0, 0.94) * W;
  const boxY = clamp(Number(cfg.y) || 0.56, 0, 0.94) * H;
  const boxW = clamp(Number(cfg.w) || 0.32, 0.1, 0.85) * W;
  const boxH = boxW * (srcH / srcW);

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 18 * u;
  ctx.shadowOffsetY = 6 * u;
  ctx.drawImage(scratch, boxX, boxY, boxW, boxH);
  ctx.restore();
}

/**
 * Main canvas render entrypoint for Avatar / Chroma-Key PIP layer.
 */
export function drawAvatarPipLayer(ctx, state, scene, globalTime, isPlaying) {
  const cfg = state?.avatarPip;
  if (!cfg || !cfg.enabled) return;
  if (!cfg.applyToAllScenes && cfg.sceneId && scene && cfg.sceneId !== scene.id) return;

  const W = ctx.canvas.width || 1080;
  const H = ctx.canvas.height || 1920;
  const u = Math.min(W, H) / 1080;

  if (cfg.mode === 'chromakey-pip') {
    drawChromaKeyPip(ctx, cfg, globalTime, isPlaying, W, H, u);
  } else {
    const level = Number(state._liveVoiceLevel) || 0;
    drawTalkingCircularAvatar(ctx, cfg, level, globalTime, W, H, u);
  }
}
