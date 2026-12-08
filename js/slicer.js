// Image loader, Long Detail-Page Auto Slicer, and Instant Demo Product Generator

let assetCounter = 1;
export function nextAssetId() {
  return `asset_${Date.now()}_${assetCounter++}`;
}

export function loadImageFromDataUrl(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = dataUrl;
  });
}

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function loadAssetFromFile(file) {
  const dataUrl = await fileToDataUrl(file);
  const img = await loadImageFromDataUrl(dataUrl);
  return {
    id: nextAssetId(),
    name: file.name,
    dataUrl,
    img,
  };
}

/**
 * Slices a tall Korean e-commerce detail page image (e.g. 860x4500)
 * into clean 9:16 / 4:5 friendly scenes automatically.
 */
export async function sliceLongDetailImage(file, maxSlices = 6) {
  const dataUrl = await fileToDataUrl(file);
  const img = await loadImageFromDataUrl(dataUrl);
  const w = img.naturalWidth;
  const h = img.naturalHeight;

  // Target slice height around 1.25x width (looks great in 9:16 with motion)
  const idealSliceH = Math.round(w * 1.28);
  if (h <= idealSliceH * 1.35) {
    return [
      {
        id: nextAssetId(),
        name: file.name,
        dataUrl,
        img,
      },
    ];
  }

  const sliceCount = Math.min(maxSlices, Math.max(2, Math.round(h / idealSliceH)));
  const stepH = h / sliceCount;
  const results = [];

  for (let i = 0; i < sliceCount; i++) {
    const sy = Math.round(i * stepH);
    const sh = Math.min(h - sy, Math.round(stepH));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = sh;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, sy, w, sh, 0, 0, w, sh);

    const sliceUrl = canvas.toDataURL('image/jpeg', 0.92);
    const sliceImg = await loadImageFromDataUrl(sliceUrl);
    results.push({
      id: nextAssetId(),
      name: `${file.name.replace(/\.[^.]+$/, '')}_컷${i + 1}.jpg`,
      dataUrl: sliceUrl,
      img: sliceImg,
    });
  }

  return results;
}

/**
 * Creates 4 crisp synthetic sports product visuals so users can test
 * the studio immediately without uploading files first.
 */
export async function createDemoProductAssets() {
  const configs = [
    {
      title: 'AERO SPEED PRO',
      sub: '210g ULTRA LIGHT CARBON',
      bg1: '#0f172a',
      bg2: '#1e3a8a',
      accent: '#c8ff00',
      icon: '👟',
      badge: '2026 NEW',
    },
    {
      title: 'DUAL CUSHION',
      sub: '충격 흡수 42% 향상 미드솔',
      bg1: '#111827',
      bg2: '#065f46',
      accent: '#34d399',
      icon: '⚡',
      badge: 'TECH 01',
    },
    {
      title: 'AIR MESH 360°',
      sub: '장시간 러닝에도 쾌적한 통기성',
      bg1: '#18181b',
      bg2: '#4c1d95',
      accent: '#38bdf8',
      icon: '💨',
      badge: 'TECH 02',
    },
    {
      title: 'DONGHWA SPORTS',
      sub: '런칭 기념 한정 특가 이벤트',
      bg1: '#1e1b4b',
      bg2: '#991b1b',
      accent: '#facc15',
      icon: '🔥',
      badge: 'SPECIAL OFFER',
    },
  ];

  const assets = [];
  for (let i = 0; i < configs.length; i++) {
    const c = configs[i];
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext('2d');

    // Dynamic sport gradient background
    const grad = ctx.createLinearGradient(0, 0, 1080, 1920);
    grad.addColorStop(0, c.bg1);
    grad.addColorStop(1, c.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1920);

    // Decorative diagonal energy lines
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 4;
    for (let k = -400; k < 1800; k += 120) {
      ctx.beginPath();
      ctx.moveTo(k, 0);
      ctx.lineTo(k - 500, 1920);
      ctx.stroke();
    }
    ctx.restore();

    // Glowing product spotlight circle
    const rad = ctx.createRadialGradient(540, 760, 40, 540, 760, 420);
    rad.addColorStop(0, `${c.accent}55`);
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 260, 1080, 1000);

    // Stylized geometric shoe/product emblem card
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(540, 760, 250, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = '210px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(c.icon, 540, 770);
    ctx.restore();

    // Subtle graphic typography baked into sample visual
    ctx.fillStyle = c.accent;
    ctx.font = '900 34px "Noto Sans KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(c.badge, 540, 420);

    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '900 64px "Noto Sans KR", sans-serif';
    ctx.fillText(c.title, 540, 1080);

    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '500 32px "Noto Sans KR", sans-serif';
    ctx.fillText(c.sub, 540, 1148);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const img = await loadImageFromDataUrl(dataUrl);
    assets.push({
      id: nextAssetId(),
      name: `샘플_이미지_${i + 1}.jpg`,
      dataUrl,
      img,
    });
  }

  return assets;
}
