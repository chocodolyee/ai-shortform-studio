// Package E: Genre & Theme AI Auto-Thumbnail Creator Studio (100% Local Canvas + Optional Gemini AI)

export const THUMB_RATIOS = {
  '16:9': { label: '🖥️ 16:9 유튜브 (1280×720)', width: 1280, height: 720 },
  '9:16': { label: '📱 9:16 릴스·쇼츠 커버 (1080×1920)', width: 1080, height: 1920 },
  '4:5': { label: '🖼️ 4:5 인스타 피드 (1080×1350)', width: 1080, height: 1350 },
  '1:1': { label: '🛒 1:1 스마트스토어·쿠팡 (1000×1000)', width: 1000, height: 1000 },
};

export const THUMB_THEMES = [
  {
    key: 'youtube-impact',
    label: '🔥 유튜브 어그로 · 임팩트',
    genreHint: '유튜브 클릭률 극대화, 강렬한 옐로우/레드 강조, 큰 외곽선 타이틀',
    accent: '#FFE600',
    accent2: '#FF3B30',
    bgTint: 'rgba(6, 9, 18, 0.56)',
    font: '"Black Han Sans", "Do Hyeon", "Pretendard", sans-serif',
    layout: 'impact',
    defaultBadge: '🔥 실화냐 이거?!',
    defaultTag: '끝까지 보세요',
  },
  {
    key: 'luxury-cf',
    label: '🖤 럭셔리 명품 CF',
    genreHint: '샤넬·디올 감성, 다크 옵시디언, 샴페인 골드 프레임, 절제된 고급 타이포',
    accent: '#D4AF37',
    accent2: '#F5E6B3',
    bgTint: 'rgba(5, 6, 10, 0.54)',
    font: '"Pretendard", "Noto Sans KR", sans-serif',
    layout: 'luxury',
    defaultBadge: 'PREMIUM EDITION',
    defaultTag: 'OFFICIAL COLLECTION',
  },
  {
    key: 'sports-pro',
    label: '⚡ 스포츠 · 크로스핏 퍼포먼스',
    genreHint: '나이키·크로스핏 하이콘트라스트, 네온 라임 사선 스피드, 역동적 에너지',
    accent: '#C8FF00',
    accent2: '#38BDF8',
    bgTint: 'rgba(8, 12, 22, 0.52)',
    font: '"Do Hyeon", "Pretendard", sans-serif',
    layout: 'sports',
    defaultBadge: '⚡ PRO PERFORMANCE',
    defaultTag: '한계 돌파 스펙',
  },
  {
    key: 'commerce-sale',
    label: '🏷️ 쿠팡 · 스마트스토어 특가',
    genreHint: '전환율 특화 쇼핑몰 대표 썸네일, 할인 배지, 명확한 혜택 강조',
    accent: '#FF4D4F',
    accent2: '#FFE58F',
    bgTint: 'rgba(10, 12, 20, 0.45)',
    font: '"Pretendard", "Noto Sans KR", sans-serif',
    layout: 'commerce',
    defaultBadge: '🔥 오늘만 단독 특가',
    defaultTag: '무료배송 · 한정수량',
  },
  {
    key: 'vlog-lookbook',
    label: '📹 브이로그 · 감성 룩북',
    genreHint: '따뜻한 필름 감성, 미니멀 화이트 프레임, 데일리·인테리어·라이프스타일',
    accent: '#FDE68A',
    accent2: '#FFFFFF',
    bgTint: 'rgba(20, 16, 12, 0.34)',
    font: '"Jua", "Pretendard", sans-serif',
    layout: 'vlog',
    defaultBadge: 'DAILY LOG',
    defaultTag: '감성 브이로그',
  },
  {
    key: 'review-vs',
    label: '🔍 솔직 리뷰 · 비교 분석',
    genreHint: '내돈내산 팩트체크, 장단점 완벽 비교, 신뢰감 있는 리뷰어 스타일',
    accent: '#38BDF8',
    accent2: '#FACC15',
    bgTint: 'rgba(9, 14, 26, 0.58)',
    font: '"Pretendard", "Noto Sans KR", sans-serif',
    layout: 'review',
    defaultBadge: '🔍 30일 솔직 리뷰',
    defaultTag: '★★★★★ 실사용 검증',
  },
  {
    key: 'tutorial-tip',
    label: '🎓 강의 · 노하우 · 꿀팁',
    genreHint: '강사·전문가 정보 전달형, 시안/네이비 고가독성, 핵심 요약',
    accent: '#22D3EE',
    accent2: '#A78BFA',
    bgTint: 'rgba(7, 16, 36, 0.62)',
    font: '"Pretendard", "Noto Sans KR", sans-serif',
    layout: 'tutorial',
    defaultBadge: '🎓 1분 핵심 정리',
    defaultTag: '초보자 필독 가이드',
  },
  {
    key: 'shock-warning',
    label: '🚨 충격 비교 · 주의보',
    genreHint: '호기심 자극 경고형, 레드/옐로우 강렬한 대비, 구매 전 필독 스타일',
    accent: '#FF3B30',
    accent2: '#FFE600',
    bgTint: 'rgba(14, 6, 8, 0.62)',
    font: '"Black Han Sans", "Pretendard", sans-serif',
    layout: 'warning',
    defaultBadge: '🚨 사기 전에 꼭 보세요',
    defaultTag: '충격 실물 비교',
  },
];

function clamp(v, mn, mx) {
  return Math.max(mn, Math.min(mx, v));
}

function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function parsePriceNum(str) {
  const n = Number(String(str || '').replace(/[^\d]/g, ''));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function drawHighlightedLine(ctx, line, x, y, align, baseColor, hiColor, strokeColor, strokeWidth) {
  const parts = [];
  const regex = /\[([^\]]+)\]/g;
  let last = 0;
  let m;
  while ((m = regex.exec(line)) !== null) {
    if (m.index > last) parts.push({ text: line.slice(last, m.index), hi: false });
    parts.push({ text: m[1], hi: true });
    last = regex.lastIndex;
  }
  if (last < line.length) parts.push({ text: line.slice(last), hi: false });
  if (!parts.length) return;

  const totalW = parts.reduce((acc, p) => acc + ctx.measureText(p.text).width, 0);
  let curX = align === 'center' ? x - totalW / 2 : align === 'right' ? x - totalW : x;

  ctx.textAlign = 'left';
  for (const p of parts) {
    if (strokeWidth > 0) {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = strokeWidth;
      ctx.lineJoin = 'round';
      ctx.strokeText(p.text, curX, y);
    }
    ctx.fillStyle = p.hi ? hiColor : baseColor;
    ctx.fillText(p.text, curX, y);
    curX += ctx.measureText(p.text).width;
  }
}

/**
 * Smart zero-API auto-planner: inspects project product + scenes + tone and builds a tailored thumbnail config!
 */
export function autoDesignThumbnailFromProject(state, explicitThemeKey = null) {
  const prod = state?.product || {};
  const scenes = state?.scenes || [];
  const firstScene = scenes[0] || {};
  const prodName = (prod.name || '').trim();
  const origP = parsePriceNum(prod.originalPrice);
  const saleP = parsePriceNum(prod.salePrice);
  const discountPct = origP > saleP && saleP > 0 ? Math.round(((origP - saleP) / origP) * 100) : 0;
  const isLegacySportsText = (txt) => /스포츠\s*아이템|득근|트레이닝\s*기어|운동인/.test(String(txt || ''));

  let themeKey = explicitThemeKey;
  if (!themeKey || themeKey === 'auto') {
    const tid = state?.topicId || '';
    const isSportsTopicOrName =
      tid === 'fitness-diet' || /헬스|운동|러닝|축구|풋살|덤벨|바벨|로잉|크로스핏/.test(prodName);
    if (tid === 'travel-vlog' || tid === 'food-cafe' || tid === 'baby-family' || tid === 'pet-animal' || tid === 'beauty-ootd') {
      themeKey = 'vlog-lookbook';
    } else if (tid === 'info-review') {
      themeKey = 'review-vs';
    } else if (tid === 'longform-youtube') {
      themeKey = 'tutorial-tip';
    } else if (isSportsTopicOrName) {
      themeKey = 'sports-pro';
    } else if (discountPct >= 15 || prod.tone === 'sale' || tid === 'commerce-ad') {
      themeKey = state?.design?.template === 'luxury-dark' ? 'luxury-cf' : 'commerce-sale';
    } else if (state?.design?.template === 'luxury-dark' || prod.tone === 'luxury') {
      themeKey = 'luxury-cf';
    } else if (prod.tone === 'review') {
      themeKey = 'review-vs';
    } else {
      themeKey = 'vlog-lookbook';
    }
  }
  const theme = THUMB_THEMES.find((t) => t.key === themeKey) || THUMB_THEMES[0];

  // Pick crisp headline strictly matching the user's real product/title (never stale sports placeholders!)
  let headline = '';
  const rawHook = (firstScene.headline || '').trim();
  const safeHook = rawHook && !isLegacySportsText(rawHook) ? rawHook : '';
  const cleanProdName = prodName && !isLegacySportsText(prodName) ? prodName : '';

  if (cleanProdName && (!safeHook || !safeHook.includes(cleanProdName.slice(0, Math.min(4, cleanProdName.length))))) {
    const shortName = cleanProdName.length > 15 ? cleanProdName.slice(0, 15) : cleanProdName;
    if (themeKey === 'commerce-sale') {
      headline = `${shortName}\n[${discountPct > 0 ? `${discountPct}% 파격특가` : '실사용 추천 픽'}]`;
    } else if (themeKey === 'luxury-cf') {
      headline = `${shortName}\n[압도적 디테일]`;
    } else if (themeKey === 'review-vs') {
      headline = `${shortName}\n[솔직 실사용 후기]`;
    } else if (themeKey === 'shock-warning') {
      headline = `${shortName}\n[사기 전 꼭 보세요]`;
    } else if (themeKey === 'tutorial-tip') {
      headline = `${shortName}\n[핵심 3가지 정리]`;
    } else {
      headline = `${shortName}\n[직접 써봤습니다]`;
    }
  } else if (safeHook) {
    headline = safeHook;
  } else {
    headline = '조회수 터지는\n[감성 썸네일] 완성';
  }

  let badge = theme.defaultBadge;
  if (discountPct >= 10 && themeKey === 'commerce-sale') {
    badge = `🔥 ${discountPct}% 단독 할인`;
  } else if (firstScene.badge && themeKey === 'luxury-cf' && !isLegacySportsText(firstScene.badge)) {
    badge = firstScene.badge;
  }

  const rawSub = (firstScene.subtext || '').trim();
  const safeSub = rawSub && !isLegacySportsText(rawSub) ? rawSub : '';
  const subtext =
    (prod.features ? prod.features.split(/(?:\r?\n)+|·+|(?<!\d),+|,+(?!\d)/)[0].trim().slice(0, 24) : '') ||
    safeSub ||
    (cleanProdName ? `${cleanProdName} 핵심 포인트` : 'CHALKIP 추천 픽');

  let tag = theme.defaultTag;
  if (saleP > 0) {
    tag = `${saleP.toLocaleString('ko-KR')}원${discountPct > 0 ? ` (${discountPct}% OFF)` : ''}`;
  } else if (state?.settings?.brandName) {
    tag = state.settings.brandName;
  }

  return {
    themeKey: theme.key,
    badge,
    headline,
    subtext,
    tag,
  };
}

/**
 * Renders a high-resolution, genre-authentic thumbnail onto the given <canvas>.
 */
export function renderThumbnailCanvas(canvas, cfg, bgMediaEl) {
  if (!canvas) return;
  const ratioInfo = THUMB_RATIOS[cfg.ratio] || THUMB_RATIOS['16:9'];
  if (canvas.width !== ratioInfo.width || canvas.height !== ratioInfo.height) {
    canvas.width = ratioInfo.width;
    canvas.height = ratioInfo.height;
  }
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const u = Math.min(W, H) / 720;
  const isWide = W > H * 1.15;
  const theme = THUMB_THEMES.find((t) => t.key === cfg.themeKey) || THUMB_THEMES[0];

  ctx.clearRect(0, 0, W, H);

  // 1. Background Base + Media Render (Cover with Zoom/Pan/Brightness)
  const baseGrad = ctx.createLinearGradient(0, 0, W, H);
  baseGrad.addColorStop(0, '#0b1020');
  baseGrad.addColorStop(1, '#1a2238');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, W, H);

  if (bgMediaEl) {
    const mw = bgMediaEl.videoWidth || bgMediaEl.naturalWidth || bgMediaEl.width || 0;
    const mh = bgMediaEl.videoHeight || bgMediaEl.naturalHeight || bgMediaEl.height || 0;
    if (mw > 0 && mh > 0) {
      const coverScale = Math.max(W / mw, H / mh) * clamp(Number(cfg.bgScale) || 1.04, 0.6, 2.4);
      const dw = mw * coverScale;
      const dh = mh * coverScale;
      const ox = ((Number(cfg.bgX) || 0) / 100) * W;
      const oy = ((Number(cfg.bgY) || 0) / 100) * H;
      const bright = clamp(Number(cfg.bgBrightness ?? 95), 40, 150);
      const contrast = theme.layout === 'sports' || theme.layout === 'impact' ? 1.12 : theme.layout === 'vlog' ? 0.98 : 1.05;
      const sat = theme.layout === 'luxury' ? 0.92 : theme.layout === 'vlog' ? 1.08 : 1.14;

      ctx.save();
      ctx.filter = `brightness(${(bright / 100).toFixed(2)}) contrast(${contrast}) saturate(${sat})`;
      ctx.drawImage(bgMediaEl, W / 2 - dw / 2 + ox, H / 2 - dh / 2 + oy, dw, dh);
      ctx.restore();
    }
  }

  // 2. Genre-Specific Lighting, Vignette & Graphic Accents
  const dim = clamp(Number(cfg.dimStrength ?? 55) / 100, 0, 0.95);
  if (isWide && (theme.layout === 'impact' || theme.layout === 'tutorial' || theme.layout === 'review')) {
    // Side dramatic gradient (keeps subject bright on one side & text razor-sharp on the other)
    const g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, `rgba(6, 9, 18, ${(dim * 0.92).toFixed(2)})`);
    g.addColorStop(0.58, `rgba(6, 9, 18, ${(dim * 0.58).toFixed(2)})`);
    g.addColorStop(1, `rgba(6, 9, 18, ${(dim * 0.22).toFixed(2)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, `rgba(5, 7, 14, ${(dim * 0.55).toFixed(2)})`);
    g.addColorStop(0.42, `rgba(5, 7, 14, ${(dim * 0.18).toFixed(2)})`);
    g.addColorStop(1, `rgba(5, 7, 14, ${(dim * 0.94).toFixed(2)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  // Theme decorative frames & accents
  ctx.save();
  if (theme.layout === 'luxury') {
    const pad = 28 * u;
    ctx.strokeStyle = `${theme.accent}AA`;
    ctx.lineWidth = 2 * u;
    ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
    ctx.strokeStyle = `${theme.accent}44`;
    ctx.lineWidth = 1 * u;
    ctx.strokeRect(pad + 8 * u, pad + 8 * u, W - (pad + 8 * u) * 2, H - (pad + 8 * u) * 2);
  } else if (theme.layout === 'sports') {
    ctx.fillStyle = `${theme.accent}28`;
    ctx.beginPath();
    ctx.moveTo(W - 220 * u, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W - 110 * u, H * 0.48);
    ctx.lineTo(W - 330 * u, H * 0.48);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = theme.accent;
    ctx.fillRect(0, H - 12 * u, W, 12 * u);
  } else if (theme.layout === 'warning') {
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 16 * u;
    ctx.strokeRect(8 * u, 8 * u, W - 16 * u, H - 16 * u);
  } else if (theme.layout === 'vlog') {
    const pad = 22 * u;
    ctx.strokeStyle = 'rgba(255,255,255,0.72)';
    ctx.lineWidth = 3 * u;
    roundRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 18 * u);
    ctx.stroke();
  } else if (theme.layout === 'commerce') {
    ctx.fillStyle = theme.accent;
    ctx.fillRect(0, 0, W, 14 * u);
    ctx.fillRect(0, H - 14 * u, W, 14 * u);
  } else if (theme.layout === 'tutorial') {
    ctx.fillStyle = theme.accent;
    ctx.fillRect(36 * u, H * 0.2, 10 * u, H * 0.52);
  }
  ctx.restore();

  // 3. Typography & Badges
  const textScale = clamp(Number(cfg.textScale) || 1.0, 0.65, 1.45);
  const lines = String(cfg.headline || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const badgeText = String(cfg.badge || '').trim();
  const subText = String(cfg.subtext || '').trim();
  const tagText = String(cfg.tag || '').trim();

  const leftAligned = isWide && (theme.layout === 'impact' || theme.layout === 'tutorial' || theme.layout === 'review');
  const align = leftAligned ? 'left' : 'center';
  const anchorX = leftAligned ? (theme.layout === 'tutorial' ? 68 * u : 58 * u) : W / 2;

  const baseHeadSize =
    theme.layout === 'luxury'
      ? 58
      : theme.layout === 'vlog'
      ? 56
      : theme.layout === 'impact' || theme.layout === 'warning'
      ? 86
      : 74;
  const headSize = Math.round(baseHeadSize * (isWide ? 1.02 : 0.94) * textScale * u);
  const lineH = headSize * 1.18;
  const totalHeadH = lines.length * lineH;

  let startY = leftAligned
    ? Math.max(150 * u, (H - totalHeadH) / 2 - 12 * u)
    : theme.layout === 'luxury'
    ? H * 0.62
    : H * 0.56;
  if (!leftAligned && startY + totalHeadH > H - 130 * u) {
    startY = Math.max(130 * u, H - 130 * u - totalHeadH);
  }

  // Top Badge Pill
  if (badgeText) {
    ctx.save();
    const bFontSize = Math.round(25 * textScale * u);
    ctx.font = `900 ${bFontSize}px "Pretendard", sans-serif`;
    const bw = ctx.measureText(badgeText).width + 44 * u;
    const bh = 52 * u;
    const bx = leftAligned ? anchorX : W / 2 - bw / 2;
    const by = startY - bh - 24 * u;

    if (theme.layout === 'impact' || theme.layout === 'warning') {
      ctx.translate(bx + bw / 2, by + bh / 2);
      ctx.rotate(-0.035);
      ctx.fillStyle = theme.layout === 'warning' ? theme.accent : theme.accent2;
      roundRect(ctx, -bw / 2, -bh / 2, bw, bh, 10 * u);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeText, 0, 2 * u);
    } else if (theme.layout === 'luxury') {
      ctx.fillStyle = theme.accent;
      ctx.font = `700 ${Math.round(21 * textScale * u)}px "Pretendard", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`✦  ${badgeText.toUpperCase()}  ✦`, W / 2, by + bh / 2);
    } else {
      ctx.fillStyle = theme.accent;
      roundRect(ctx, bx, by, bw, bh, bh / 2);
      ctx.fill();
      ctx.fillStyle = theme.layout === 'commerce' ? '#FFFFFF' : '#090D16';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeText, bx + bw / 2, by + bh / 2 + 1 * u);
    }
    ctx.restore();
  }

  // Main Headline (2-line punchy typography with [highlight] coloring)
  ctx.save();
  const headWeight = theme.layout === 'luxury' ? '600' : '900';
  ctx.font = `${headWeight} ${headSize}px ${theme.font}`;
  ctx.textBaseline = 'top';
  ctx.shadowColor = 'rgba(0,0,0,0.82)';
  ctx.shadowBlur = 22 * u;
  ctx.shadowOffsetY = 6 * u;

  const strokeW =
    theme.layout === 'luxury' || theme.layout === 'vlog'
      ? 0
      : Math.max(4, Math.round(13 * u));
  const hiColor = theme.layout === 'warning' ? theme.accent2 : theme.accent;

  lines.forEach((line, idx) => {
    const y = startY + idx * lineH;
    drawHighlightedLine(ctx, line, anchorX, y, align, '#FFFFFF', hiColor, '#05070E', strokeW);
  });
  ctx.restore();

  // Subtext Bar
  if (subText) {
    ctx.save();
    const subSize = Math.round(27 * textScale * u);
    ctx.font = `700 ${subSize}px "Pretendard", sans-serif`;
    const sw = Math.min(W - 88 * u, ctx.measureText(subText).width + 44 * u);
    const sh = 50 * u;
    const sy = startY + totalHeadH + 16 * u;
    const sx = leftAligned ? anchorX : W / 2 - sw / 2;

    if (theme.layout === 'luxury' || theme.layout === 'vlog') {
      ctx.fillStyle = theme.accent;
      ctx.textAlign = align;
      ctx.textBaseline = 'top';
      ctx.shadowColor = 'rgba(0,0,0,0.75)';
      ctx.shadowBlur = 12 * u;
      ctx.fillText(subText, anchorX, sy + 4 * u);
    } else {
      ctx.fillStyle = 'rgba(8, 12, 22, 0.84)';
      roundRect(ctx, sx, sy, sw, sh, 12 * u);
      ctx.fill();
      ctx.strokeStyle = `${theme.accent}77`;
      ctx.lineWidth = 2 * u;
      ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(subText, sx + sw / 2, sy + sh / 2 + 1 * u);
    }
    ctx.restore();
  }

  // Bottom-Right Corner Tag / Price / Brand Seal
  if (tagText) {
    ctx.save();
    const tSize = Math.round(23 * u);
    ctx.font = `800 ${tSize}px "Pretendard", sans-serif`;
    const tw = ctx.measureText(tagText).width + 38 * u;
    const th = 48 * u;
    const tx = W - tw - 36 * u;
    const ty = H - th - 32 * u;

    ctx.fillStyle = theme.layout === 'commerce' ? theme.accent : 'rgba(9, 13, 22, 0.86)';
    roundRect(ctx, tx, ty, tw, th, 12 * u);
    ctx.fill();
    ctx.strokeStyle = theme.layout === 'commerce' ? '#FFE58F' : `${theme.accent}99`;
    ctx.lineWidth = 2 * u;
    ctx.stroke();
    ctx.fillStyle = theme.layout === 'commerce' ? '#FFFFFF' : theme.accent;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tagText, tx + tw / 2, ty + th / 2 + 1 * u);
    ctx.restore();
  }
}

export function downloadThumbnailCanvas(canvas, productName, ratioKey, themeKey) {
  if (!canvas) return;
  const safeName = (productName || '동화스튜디오').replace(/[^\w가-힣-]+/g, '_');
  const ratioSafe = String(ratioKey || '16x9').replace(':', 'x');
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName}_썸네일_${themeKey}_${ratioSafe}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }, 'image/png');
}
