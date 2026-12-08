// Gemini Omni 1.2 Flash (gemini-omni-1.2-flash) Cinematic 9:16 AI Video Engine
// Enforces Donghwa Sports Brand Rules: strict product geometry preservation via reference images

const LUXURY_DIRECTING_STYLES = {
  'luxury-obsidian': {
    label: '🖤 다크 옵시디언 스튜디오 (화장품/명품 광고 무드)',
    camera: 'Ultra-smooth slow orbital arc shot transitioning into an intimate macro texture close-up',
    lighting: 'Moody obsidian black studio backdrop (#050608), dramatic overhead warm-gold & silver rim lighting, volumetric soft haze, subtle sweeping specular light reflections across the surface',
    pacing: 'Hypnotic, high-fashion luxury commercial pacing that makes viewers stop scrolling and wonder what this product is',
  },
  'spotlight-smoke': {
    label: '🌫️ 스포트라이트 & 드라이아이스 무드 (압도적 무게감)',
    camera: 'Low-angle hero reveal pushing slowly forward, then cutting cleanly to a tight side-profile detail shot',
    lighting: 'Pitch-black studio with a single sharp theatrical spotlight from above, slow drifting floor mist/smoke curling gently around the base, crisp metallic highlights',
    pacing: 'Suspenseful, powerful athletic gear reveal with zero text clutter',
  },
  'macro-water': {
    label: '💧 매크로 질감 & 라이트 스윕 (초근접 디테일)',
    camera: 'Extreme macro slider pan across the authentic surface texture, followed by a sleek 45-degree hero pull-back',
    lighting: 'Deep charcoal studio background, crisp studio softbox key light sweeping slowly across edges, razor-sharp focus on material grain and craftsmanship',
    pacing: 'Sensorial ASMR-like luxury product commercial',
  },
  'neon-rim': {
    label: '⚡ 다크 네온 엣지 라이트 (하이테크 스포츠 무드)',
    camera: 'Dynamic gimbal orbit with a smooth speed-ramped reveal into a centered hero frame',
    lighting: 'Dark matte studio background with subtle electric-lime and cool-cyan edge rim lights tracing the product silhouette',
    pacing: 'Sleek futuristic sportswear commercial',
  },
};

export function getLuxuryStyles() {
  return LUXURY_DIRECTING_STYLES;
}

async function uploadImageToGeminiFiles(blob, apiKey, displayName = 'product.jpg') {
  const uploadUrl = `https://generativelanguage.googleapis.com/upload/v1beta/files?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      'Content-Type': blob.type || 'image/jpeg',
      'X-Goog-Upload-Protocol': 'raw',
      'X-Goog-Upload-Command': 'upload, finalize',
      'X-Goog-Upload-Header-Content-Length': String(blob.size),
      'X-Goog-Upload-Header-Content-Type': blob.type || 'image/jpeg',
    },
    body: blob,
  });

  if (!res.ok) {
    throw new Error(`Files API upload failed (${res.status})`);
  }
  const json = await res.json();
  const fileObj = json.file || json;
  if (!fileObj?.uri) throw new Error('Files API did not return URI');
  return { uri: fileObj.uri, mimeType: fileObj.mimeType || 'image/jpeg' };
}

function resizeImageToBlob(asset, maxDim = 1280) {
  return new Promise((resolve) => {
    if (asset.img && asset.img.naturalWidth > 0) {
      const iw = asset.img.naturalWidth;
      const ih = asset.img.naturalHeight;
      const scale = Math.min(1, maxDim / Math.max(iw, ih));
      const w = Math.max(1, Math.round(iw * scale));
      const h = Math.max(1, Math.round(ih * scale));
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      ctx.drawImage(asset.img, 0, 0, w, h);
      c.toBlob(
        (blob) => {
          const dataUrl = c.toDataURL('image/jpeg', 0.88);
          resolve({ blob, mimeType: 'image/jpeg', data: dataUrl.split(',')[1] });
        },
        'image/jpeg',
        0.88
      );
      return;
    }
    resolve(null);
  });
}

export function buildCinematicPrompt({ product, styleKey, customPrompt, endBrandOnly, brandName }) {
  const style = LUXURY_DIRECTING_STYLES[styleKey] || LUXURY_DIRECTING_STYLES['luxury-obsidian'];
  const prodDesc = product.name?.trim() ? `the exact product "${product.name.trim()}"` : 'the exact product';

  const fidelityLock = [
    `CRITICAL PRODUCT FIDELITY RULE: Keep ${prodDesc} from the reference image(s) 100% identical in physical shape, geometry, polygon/edge count (e.g., if 12-sided, keep strictly 12-sided), handle/grip texture, proportions, colors, and details.`,
    `Do NOT alter, morph, simplify, or reinvent the product structure during camera movement.`,
  ].join(' ');

  const textRule = endBrandOnly
    ? `NO floating ad copy, NO price tags, NO cluttered subtitles anywhere in the video. Only if natural at the very final 1.5 seconds, fade in a tiny minimalist luxury brand signature "${brandName || 'DONGHWA SPORTS'}" on the dark backdrop — or leave completely text-free.`
    : `ZERO text, ZERO subtitles, ZERO watermarks anywhere in the video.`;

  const extra = customPrompt?.trim() ? `Additional creative direction: ${customPrompt.trim()}.` : '';

  return [
    `High-end luxury commercial 9:16 vertical reel featuring ${prodDesc} shown in the reference image(s).`,
    `Camera & Motion: ${style.camera}.`,
    `Lighting & Set: ${style.lighting}.`,
    `Mood & Pacing: ${style.pacing}.`,
    fidelityLock,
    textRule,
    extra,
    `Photorealistic 35mm cinema lens, shallow depth of field, rich shadows, no cheesy graphics.`,
  ]
    .filter(Boolean)
    .join(' ');
}

function base64ToBlob(b64, mimeType = 'video/mp4') {
  const binStr = atob(b64);
  const len = binStr.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binStr.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

/**
 * Calls Gemini Omni 1.2 Flash (gemini-omni-1.2-flash) via Interactions REST API
 * to generate a real 9:16 cinematic MP4 video using uploaded product photos as references.
 */
export async function generateOmniCinematicVideo({
  apiKey,
  assets,
  product,
  styleKey = 'luxury-obsidian',
  durationSec = 10,
  resolution = '720p',
  customPrompt = '',
  endBrandOnly = true,
  brandName = 'MY STUDIO',
  onStatus,
}) {
  const key = (apiKey || '').trim();
  if (!key) {
    throw new Error('생성형 AI 영상 제작을 위해 우측 상단 [⚙️ 브랜드·AI 설정]에서 Gemini API 키를 입력해 주세요.');
  }
  if (!assets || assets.length === 0) {
    throw new Error('먼저 제품 사진(정면/측면 등 실제 사진)을 1장 이상 올려주세요.');
  }

  const resizedList = (
    await Promise.all(assets.slice(0, 6).map((a) => resizeImageToBlob(a, 1280)))
  ).filter(Boolean);

  const prompt = buildCinematicPrompt({
    product,
    styleKey,
    customPrompt,
    endBrandOnly,
    brandName,
  });

  if (onStatus) onStatus('📤 제품 이미지를 Gemini Files API에 업로드 중...');

  const inputParts = [];
  for (let idx = 0; idx < resizedList.length; idx++) {
    const item = resizedList[idx];
    try {
      const uploaded = await uploadImageToGeminiFiles(item.blob, key, `ref_${idx + 1}.jpg`);
      inputParts.push({
        type: 'image',
        uri: uploaded.uri,
        mime_type: uploaded.mimeType,
      });
    } catch {
      // Fallback to inline base64 if raw file upload is blocked by browser CORS
      inputParts.push({
        type: 'image',
        mime_type: item.mimeType,
        data: item.data,
      });
    }
  }

  if (onStatus) onStatus('🎬 Gemini Omni 1.2 Flash에 시네마틱 영상 생성 요청 중... (약 1~3분 소요)');

  inputParts.push({
    type: 'text',
    text: `${prompt} Use the first image as the starting frame and keep every angle consistent with the reference images.`,
  });

  const payload = {
    model: 'gemini-omni-1.2-flash',
    input: inputParts,
    background: true,
    response_format: {
      type: 'video',
      aspect_ratio: '9:16',
      duration: `${Math.min(15, Math.max(3, Number(durationSec) || 10))}s`,
      resolution: resolution || '720p',
    },
  };

  const url = `https://generativelanguage.googleapis.com/v1beta/interactions?key=${encodeURIComponent(key)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini Omni 1.2 Flash 오류 (v1beta ${res.status}): ${errText.slice(0, 300)}`);
  }

  let data = await res.json();

  // If background interaction started, poll GET /v1beta/interactions/{id} until completed
  if (data.id && data.status && data.status !== 'completed') {
    const pollUrl = `https://generativelanguage.googleapis.com/v1beta/interactions/${encodeURIComponent(data.id)}?key=${encodeURIComponent(key)}`;
    const maxPolls = 90; // up to ~7.5 minutes
    for (let i = 0; i < maxPolls; i++) {
      if (onStatus) {
        onStatus(`🎬 시네마틱 영상 렌더링 중... (${i * 5}초 경과 · 상태: ${data.status})`);
      }
      await new Promise((r) => setTimeout(r, 5000));
      const pRes = await fetch(pollUrl);
      if (!pRes.ok) {
        const pErr = await pRes.text();
        throw new Error(`상태 조회 오류 (${pRes.status}): ${pErr.slice(0, 200)}`);
      }
      data = await pRes.json();
      if (data.status === 'completed') break;
      if (data.status === 'failed' || data.status === 'cancelled') {
        const cleanMeta = { ...data };
        delete cleanMeta.steps;
        const errDetail =
          data.error?.message ||
          JSON.stringify(cleanMeta).slice(0, 360);
        throw new Error(`영상 생성 실패 (${data.status}): ${errDetail}`);
      }
    }
  }

  // Extract video block from steps[].content[]
  const videoPart = (data.steps || [])
    .filter((s) => s.type === 'model_output')
    .flatMap((s) => s.content || [])
    .filter((c) => c.type === 'video')
    .pop();

  if (!videoPart) {
    throw new Error('영상 생성 응답에 비디오 데이터가 없습니다. (지역 제한 또는 프롬프트 정책을 확인해 주세요.)');
  }

  let blob = null;
  if (videoPart.data) {
    blob = base64ToBlob(videoPart.data, videoPart.mime_type || 'video/mp4');
  } else if (videoPart.uri) {
    if (onStatus) onStatus('📥 생성된 고화질 MP4 다운로드 중...');
    const dlUrl = videoPart.uri.includes('?')
      ? `${videoPart.uri}&key=${encodeURIComponent(key)}`
      : `${videoPart.uri}?key=${encodeURIComponent(key)}`;
    const dlRes = await fetch(dlUrl);
    if (!dlRes.ok) throw new Error(`비디오 다운로드 실패 (${dlRes.status})`);
    blob = await dlRes.blob();
  }

  if (!blob || blob.size === 0) {
    throw new Error('생성된 비디오 파일이 비어 있습니다.');
  }

  const objectUrl = URL.createObjectURL(blob);
  return {
    blob,
    objectUrl,
    interactionId: data.id || null,
    prompt,
    sizeMB: (blob.size / (1024 * 1024)).toFixed(2),
  };
}
