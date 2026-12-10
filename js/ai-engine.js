// Reels Ad Script, Detail-Page Auto-Extractor & Latest Gemini 4 / Gemini 3.8 TTS Engine

const CATEGORY_META = {
  general: {
    label: '추천 아이템',
    hook: '직접 써보고 반한\n인생 필수 아이템!',
    tags: '#추천템 #내돈내산 #솔직리뷰 #데일리템 #꿀템',
  },
  living: {
    label: '리빙·생활·주방',
    hook: '매일 쓰는 거니까\n퀄리티가 달라야죠!',
    tags: '#리빙템 #생활꿀템 #인테리어소품 #주방템 #자취필수템',
  },
  beauty: {
    label: '뷰티·패션',
    hook: '분위기가 달라지는\n데일리 감성 픽!',
    tags: '#뷰티추천 #패션템 #데일리룩 #인생템 #감성아이템',
  },
  food: {
    label: '푸드·카페',
    hook: '한 입에 반해버린\n진짜 맛있는 픽!',
    tags: '#맛집추천 #카페투어 #홈카페 #간식추천 #먹스타그램',
  },
  running: {
    label: '러닝화',
    hook: '러닝 기록이 달라지는\n결정적 한 끗!',
    tags: '#러닝화추천 #마라톤 #러닝스타그램 #운동화추천 #조깅',
  },
  soccer: {
    label: '축구·풋살',
    hook: '그라운드를 지배하는\n폭발적인 스피드!',
    tags: '#축구화 #풋살화 #조기축구 #풋살 #축구용품',
  },
  fitness: {
    label: '헬스·트레이닝',
    hook: '운동 효율을 높이는\n트레이닝 필수 기어!',
    tags: '#헬스타그램 #오운완 #운동용품 #홈트 #웨이트트레이닝',
  },
  apparel: {
    label: '스포츠 의류',
    hook: '입는 순간 핏이 다른\n기능성 웨어!',
    tags: '#애슬레저룩 #운동복추천 #오운완 #데일리웨어',
  },
  racket: {
    label: '배드민턴·테니스',
    hook: '플레이가 달라지는\n프로급 밸런스!',
    tags: '#배드민턴 #테니스 #라켓스포츠 #운동용품',
  },
  outdoor: {
    label: '아웃도어·캠핑',
    hook: '어디서나 가볍고 완벽한\n아웃도어 필수템!',
    tags: '#아웃도어 #캠핑용품 #등산용품 #주말나들이',
  },
};

/**
 * Downscales an image element to maxDim (e.g. 1024px) JPEG base64
 * so large product photos & detail pages never exceed Gemini API payload limits.
 */
function resizeAssetToBase64(asset, maxDim = 1024) {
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
    const dataUrl = c.toDataURL('image/jpeg', 0.8);
    return { mimeType: 'image/jpeg', data: dataUrl.split(',')[1] };
  }
  if (asset.dataUrl && asset.dataUrl.includes(',')) {
    const [meta, b64] = asset.dataUrl.split(',');
    const m = meta.match(/data:(.*?);/);
    return { mimeType: m ? m[1] : 'image/jpeg', data: b64 };
  }
  return null;
}

function extractJsonObject(rawText) {
  const cleaned = String(rawText || '')
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1) {
    throw new Error('AI 응답에서 JSON을 찾지 못했습니다.');
  }
  return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
}

export function generateBuiltinReelsPlan(product, assets, settings) {
  const brand = (settings.brandName || '').trim() || '내 채널';
  const name = product.name?.trim() || '오늘의 추천 아이템';
  const isSportsName = /헬스|운동|러닝|축구|풋살|덤벨|바벨|로잉|요가|필라테스|배드민턴|테니스|크로스핏/.test(name);
  const effectiveCatKey =
    product.category && CATEGORY_META[product.category] && (product.category !== 'fitness' || isSportsName)
      ? product.category
      : 'general';
  const cat = CATEGORY_META[effectiveCatKey] || CATEGORY_META.general;
  const featureLines = (product.features || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  const f1 = featureLines[0] || `${name} 핵심 포인트 1`;
  const f2 = featureLines[1] || `${name} 디테일 & 활용성`;
  const f3 = featureLines[2] || '지금 바로 확인해 보세요';

  const orig = product.originalPrice?.trim();
  const sale = product.salePrice?.trim();
  const priceLine = sale
    ? orig
      ? `정가 ${orig}원 → 특가 ${sale}원`
      : `지금 ${sale}원 특가 진행중`
    : '지금 한정 혜택 진행중';

  const pickAsset = (idx) => (assets.length ? assets[idx % assets.length].id : null);

  const toneHook =
    product.tone === 'promo'
      ? `지금 안 사면 품절!\n[${name}] 한정특가`
      : product.tone === 'premium'
      ? `매일의 품격을 바꾸는\n[${name}]`
      : product.tone === 'friendly'
      ? `요즘 다들 찾는 이유!\n[${name}] 핵심 정리`
      : name !== '오늘의 추천 아이템'
      ? `직접 써보고 반한\n[${name}] 실사용 리뷰`
      : cat.hook;

  const scenes = [
    {
      id: `sc_${Date.now()}_1`,
      role: 'hook',
      duration: 2.4,
      badge: 'HOT PICK',
      headline: toneHook,
      subtext: name,
      narration: `요즘 주목받는 ${name}, 핵심 포인트만 빠르게 확인해보세요!`,
      motion: 'multi-angle',
      assetId: pickAsset(0),
    },
    {
      id: `sc_${Date.now()}_2`,
      role: 'feature',
      duration: 2.6,
      badge: 'POINT 01',
      headline: f1.length > 16 ? `${f1.slice(0, 12)}\n${f1.slice(12)}` : f1,
      subtext: '직접 써보면 바로 체감되는 차이',
      narration: `첫 번째! ${f1}.`,
      motion: 'multi-angle',
      assetId: pickAsset(1),
    },
    {
      id: `sc_${Date.now()}_3`,
      role: 'detail',
      duration: 2.6,
      badge: 'POINT 02',
      headline: f2.length > 16 ? `${f2.slice(0, 12)}\n${f2.slice(12)}` : f2,
      subtext: f3,
      narration: `두 번째! ${f2}. 거기에 ${f3}.`,
      motion: 'multi-angle',
      assetId: pickAsset(2),
    },
    {
      id: `sc_${Date.now()}_4`,
      role: 'offer',
      duration: 2.5,
      badge: 'SPECIAL PRICE',
      headline: '지금 놓치면 아까운\n한정 특가 혜택',
      subtext: priceLine,
      narration: `지금 단독 특가로 만나보실 수 있습니다.`,
      motion: 'multi-angle',
      assetId: pickAsset(3),
    },
    {
      id: `sc_${Date.now()}_5`,
      role: 'cta',
      duration: 2.5,
      badge: 'LIMITED OFFER',
      headline: `지금 바로 확인하고\n득템하세요!`,
      subtext: '재고 소진 시 조기 마감될 수 있습니다',
      narration: `${brand} 프로필 링크에서 지금 바로 확인해보세요!`,
      motion: 'zoom-in',
      assetId: pickAsset(0),
    },
  ];

  const caption = [
    `🔥 [${brand}] ${name}`,
    ``,
    `✅ ${f1}`,
    `✅ ${f2}`,
    `✅ ${f3}`,
    ``,
    `🏷️ ${priceLine}`,
    `👉 ${product.cta || settings.defaultCta || '프로필 링크에서 지금 바로 확인!'}`,
  ].join('\n');

  const hashtags = `#${brand.replace(/\s+/g, '')} #${name.replace(/\s+/g, '')} ${cat.tags} #스포츠용품 #운동필수템 #릴스추천`;

  return { scenes, missingAngles: [], extractedProduct: null, caption, hashtags };
}

/**
 * Latest Gemini 4 Multimodal Reels Planner
 * Automatically reads uploaded product photos + detail page slices to extract product info
 * AND generate high-converting Reels scenes without hallucinating product specs.
 */
export async function generateGeminiReelsPlan(product, assets, settings) {
  const apiKey = settings.geminiKey?.trim();
  if (!apiKey) {
    return generateBuiltinReelsPlan(product, assets, settings);
  }

  let model = settings.geminiModel || 'gemini-4-hydrogen';
  if (model.startsWith('gemini-2.') || model.startsWith('gemini-1.')) {
    model = 'gemini-4-hydrogen';
  }

  const prompt = `당신은 인스타그램 릴스 · 유튜브 쇼츠 · 틱톡 전문 크리에이터 디렉터입니다.
브랜드/채널명: "${(settings.brandName || '').trim() || '내 채널'}"
첨부된 실제 제품 사진 및 상세페이지 이미지를 꼼꼼히 읽고, 시청자가 2~3초 안에 이탈하지 않고 끝까지 보게 만드는 12~14초 분량의 5개 씬(hook, feature, detail, offer, cta) 릴스 광고 기획안을 JSON으로 작성하세요.

[사용자 추가 입력 (비어 있으면 반드시 첨부된 상세페이지/사진에서 직접 읽어 채우세요)]
- 상품명: ${product.name || '(사진/상세페이지에서 자동 추출)'}
- 카테고리: ${product.category}
- 톤앤매너: ${product.tone}
- 정가: ${product.originalPrice || '(상세페이지에 있으면 추출, 없으면 빈문자열)'}
- 판매가: ${product.salePrice || '(상세페이지에 있으면 추출, 없으면 빈문자열)'}
- 특징: ${product.features || '(사진/상세페이지에서 확인되는 실제 특징만 추출)'}
- CTA: ${product.cta || '프로필 링크에서 지금 바로 확인 👉'}

[절대 준수 — 광고 진실성 및 제품 원형 보존 규칙]
1. 첨부된 실제 사진·상세페이지와 사용자 입력에 없는 스펙·소재·무게·형태·수치·구성품을 절대 추측하거나 지어내지 마세요 (허위·과장 광고 금지, 12각을 6각으로 바꾸는 등 제품 변형/오류 절대 금지).
2. 첨부된 사진 중 광고 설득력과 멀티앵글 이탈 방지를 위해 추가로 필요한 실제 제품 각도(예: 측면 컷, 손잡이/밑창 디테일 컷, 실제 착용/사용 컷)가 빠져 있다면 "missingAngles" 배열에 구체적으로 요청할 사진 각도를 적어주세요.
3. 초반 1~4번 씬에는 광고 거부감이 없도록 브랜드명을 넣지 말고, 마지막 5번 엔딩 씬에만 자연스럽게 마무리 문구를 넣으세요.
4. headline은 화면에 크게 들어갈 2줄 이내 짧은 한국어 카피 (줄바꿈 \\n 포함, 각 줄 12자 이내 권장)
5. subtext는 20자 이내 핵심 보조 문구
6. narration은 AI 성우가 자연스럽게 읽을 1~2문장의 한국어 구어체 대본
7. 반드시 아래 순수 JSON 객체만 출력하세요 (설명 문장이나 마크다운 금지):
{
  "extractedProduct": {
    "name": "사진/상세페이지에서 확인된 정확한 상품명",
    "category": "running|soccer|fitness|apparel|racket|outdoor",
    "originalPrice": "확인된 정가 숫자만(예: 129,000) 또는 빈문자열",
    "salePrice": "확인된 판매가 숫자만(예: 79,000) 또는 빈문자열",
    "features": ["확인된 실제 특징 1", "확인된 실제 특징 2", "확인된 실제 특징 3"]
  },
  "scenes": [
    { "role": "hook", "duration": 2.4, "badge": "HOT PICK", "headline": "메인자막", "subtext": "보조자막", "narration": "성우대본" }
  ],
  "missingAngles": ["추가로 필요한 실제 사진 각도"],
  "caption": "인스타그램 릴스 본문 텍스트 (확인된 사실만 기재)",
  "hashtags": "#해시태그1 #해시태그2 ..."
}`;

  // Prepare resized images: detail pages (for text/spec extraction) + product photos (for angle check)
  const detailAssets = (settings._detailAssets || []);
  const combinedForAi = [...detailAssets.slice(0, 3), ...assets.slice(0, 4)];
  const resizedImages = combinedForAi
    .map((a) => resizeAssetToBase64(a, 1024))
    .filter(Boolean);

  let rawText = '';
  const errors = [];

  // Attempt 1 & 2: Modern Gemini Interactions API (v1 then v1beta)
  for (const ver of ['v1', 'v1beta']) {
    if (rawText) break;
    try {
      const interactionsUrl = `https://generativelanguage.googleapis.com/${ver}/interactions?key=${encodeURIComponent(apiKey)}`;
      const contentParts = [{ type: 'text', text: prompt }];
      for (const img of resizedImages) {
        contentParts.push({
          type: 'image',
          mime_type: img.mimeType,
          data: img.data,
        });
      }

      const res = await fetch(interactionsUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          input: [{ type: 'user_input', content: contentParts }],
          generation_config: { temperature: 0.5 },
        }),
      });

      if (!res.ok) {
        const errBody = await res.text();
        errors.push(`${ver}/interactions(${res.status}): ${errBody.slice(0, 120)}`);
        continue;
      }

      const data = await res.json();
      const modelOutputs = (data.steps || []).filter((s) => s.type === 'model_output');
      rawText = modelOutputs
        .flatMap((s) => s.content || [])
        .filter((c) => c.type === 'text')
        .map((c) => c.text)
        .join('\n')
        .trim();
    } catch (e) {
      errors.push(`${ver}/interactions: ${e.message}`);
    }
  }

  // Attempt 3: v1beta generateContent fallback
  if (!rawText) {
    const fallbackUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const gcParts = [{ text: prompt }];
    for (const img of resizedImages) {
      gcParts.push({
        inlineData: {
          mimeType: img.mimeType,
          data: img.data,
        },
      });
    }

    const res2 = await fetch(fallbackUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: gcParts }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.5,
        },
      }),
    });

    if (!res2.ok) {
      const errText2 = await res2.text();
      errors.push(`generateContent(${res2.status}): ${errText2.slice(0, 140)}`);
      throw new Error(`Gemini API 호출 실패 — API 키 또는 모델(${model}) 접근 권한을 확인해 주세요.\n상세: ${errors[errors.length - 1]}`);
    }

    const data2 = await res2.json();
    rawText = data2?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  }

  if (!rawText) throw new Error('Gemini 응답이 비어 있습니다.');

  const parsed = extractJsonObject(rawText);
  const pickAsset = (idx) => (assets.length ? assets[idx % assets.length].id : null);

  const scenes = (parsed.scenes || []).map((s, idx) => ({
    id: `sc_${Date.now()}_${idx}`,
    role: s.role || (idx === 0 ? 'hook' : idx === 4 ? 'cta' : 'feature'),
    duration: Number(s.duration) || 2.5,
    badge: s.badge || `POINT 0${idx + 1}`,
    headline: s.headline || '',
    subtext: s.subtext || '',
    narration: s.narration || '',
    motion: idx === 4 ? 'zoom-in' : 'multi-angle',
    assetId: pickAsset(idx),
  }));

  return {
    scenes,
    extractedProduct: parsed.extractedProduct || null,
    missingAngles: Array.isArray(parsed.missingAngles) ? parsed.missingAngles : [],
    caption: parsed.caption || '',
    hashtags: parsed.hashtags || '',
  };
}

export const VOICE_PROFILES = {
  Algenib: {
    voice: 'Algenib',
    label: '🎙️ 저음·두꺼운 남자 (Algenib — 묵직한 중저음 CF 추천)',
    style: 'deep, thick, rich baritone male voice, calm and authoritative luxury commercial narrator, clear Korean diction',
  },
  Charon: {
    voice: 'Charon',
    label: '🎙️ 묵직한 저음 아나운서 남자 (Charon — 신뢰감)',
    style: 'low-pitched, resonant, trustworthy male narrator, composed commercial pacing, crisp Korean',
  },
  Leda: {
    voice: 'Leda',
    label: '✨ 20대 발랄한 여자 (Leda — 상큼·생기발랄 릴스 추천)',
    style: 'bright, youthful, lively 20s Korean female voice, cheerful and natural Instagram Reels energy',
  },
  Zephyr: {
    voice: 'Zephyr',
    label: '✨ 20대 맑고 화사한 여자 (Zephyr — 트렌디·세련)',
    style: 'bright, fresh, polished 20s Korean female voice, upbeat lifestyle commercial tone',
  },
  Kore: {
    voice: 'Kore',
    label: '🖤 차분·고급 여자 (Kore — 명품 화장품 CF)',
    style: 'calm, refined, luxurious Korean female cosmetics commercial narrator, poised and crisp',
  },
  Aoede: {
    voice: 'Aoede',
    label: '💎 부드럽고 세련된 여자 (Aoede — 감성 룩북)',
    style: 'soft, smooth, elegant Korean female voice, warm premium brand narration',
  },
  Puck: {
    voice: 'Puck',
    label: '⚡ 경쾌한 젊은 남자 (Puck — 스포츠 에너지)',
    style: 'upbeat, energetic, friendly young Korean male sports commercial tone',
  },
  Fenrir: {
    voice: 'Fenrir',
    label: '🔥 강렬·박력 있는 남자 (Fenrir — 퍼포먼스)',
    style: 'bold, powerful, deep energetic Korean male fitness commercial voice',
  },
};

/**
 * Synthesizes verbatim text via Gemini TTS in ONLY 1 SINGLE API CALL (preserves Free Tier daily quota!).
 * Automatically falls back across 3 separate model quotas:
 *  1) gemini-3.8-flash-tts  2) gemini-3.8-flash-lite-tts  3) gemini-3.1-flash-tts-preview
 */
export async function generateSingleLineTts(text, voiceName, settings) {
  const apiKey = settings.geminiKey?.trim();
  if (!apiKey) {
    throw new Error('AI 성우 생성을 위해 우측 상단 [⚙️ 브랜드·AI 설정]에서 Gemini API 키를 입력해 주세요.');
  }
  const cleanText = String(text || '').replace(/[\[\]]/g, '').replace(/\n/g, ' ').trim();
  if (!cleanText) return null;

  const profile = VOICE_PROFILES[voiceName] || VOICE_PROFILES.Kore;
  const models = [
    { id: 'gemini-3.8-flash-tts', useAnnotations: true },
    { id: 'gemini-3.8-flash-lite-tts', useAnnotations: true },
    { id: 'gemini-3.1-flash-tts-preview', useAnnotations: false },
  ];
  const errors = [];

  for (const m of models) {
    try {
      const endpoint = 'https://generativelanguage.googleapis.com/v1beta/interactions';
      // For 3.1 fallback, strip `<long pause>` into clean ellipses pause so it's never read literally
      const payload = m.useAnnotations
        ? {
            model: m.id,
            input: [
              {
                type: 'user_input',
                content: [
                  {
                    type: 'text',
                    text: cleanText,
                    annotations: [
                      {
                        type: 'speech_metadata',
                        style: profile.style,
                      },
                    ],
                  },
                ],
              },
            ],
            response_format: { type: 'audio' },
            generation_config: {
              speech_config: [{ voice: profile.voice }],
            },
          }
        : {
            model: m.id,
            input: cleanText.replace(/<long pause>/g, ' ... ... '),
            response_format: { type: 'audio' },
            generation_config: {
              speech_config: [{ voice: profile.voice }],
            },
          };

      const res = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint, apiKey, payload }),
      });

      if (!res.ok) {
        const errText = await res.text();
        errors.push(`${m.id}(${res.status}): ${errText.slice(0, 100)}`);
        continue;
      }

      const data = await res.json();
      const parts = [
        ...(data.steps || []).filter((s) => s.type === 'model_output').flatMap((s) => s.content || []),
        ...(data.outputs || []),
      ];
      const audioPart = parts.filter((c) => c.type === 'audio' && c.data).pop();
      if (!audioPart?.data) {
        errors.push(`${m.id}: 음성 데이터 없음`);
        continue;
      }

      const binStr = atob(audioPart.data);
      const bytes = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
      return { arrayBuffer: bytes.buffer, modelUsed: m.id };
    } catch (e) {
      errors.push(`${m.id}: ${e.message}`);
    }
  }

  throw new Error(
    `오늘 Gemini 무료 TTS 한도를 모두 사용했습니다.\n(내일 초기화되며, 지금 바로 쓰려면 Google AI Studio 무료 웹에서 WAV를 뽑아 아래 [음성 파일 업로드]로 넣으실 수 있습니다.)\n상세: ${errors[errors.length - 1] || ''}`
  );
}

/**
 * Generates ALL scenes in 1 SINGLE API CALL (uses double `<long pause>` boundaries for exact scene splitting + WSOLA sync!)
 * Never burns 11 API requests per video!
 */
export async function generateGeminiTts(scenesOrScript, voiceName, settings) {
  if (!Array.isArray(scenesOrScript)) {
    const res = await generateSingleLineTts(scenesOrScript, voiceName, settings);
    return { arrayBuffer: res?.arrayBuffer || null, modelUsed: res?.modelUsed || '', sceneIndices: null };
  }

  const spokenLines = [];
  const sceneIndices = [];

  for (let i = 0; i < scenesOrScript.length; i++) {
    const sc = scenesOrScript[i];
    const raw = (sc.narration || '').trim() || (sc.headline || '').replace(/[\[\]]/g, '').replace(/\n/g, ' ').trim();
    if (!raw) continue;
    // Remove internal commas so the ONLY long silent pauses are the exact scene boundaries!
    const cleanLine = raw.replace(/[,·]/g, ' ').replace(/\s+/g, ' ').trim();
    spokenLines.push(cleanLine);
    sceneIndices.push(i);
  }

  if (!spokenLines.length) {
    throw new Error('나레이션 대본이나 자막이 비어 있습니다.');
  }

  const joined = spokenLines.join(' <long pause> <long pause> ');
  const res = await generateSingleLineTts(joined, voiceName, settings);
  return {
    arrayBuffer: res?.arrayBuffer || null,
    modelUsed: res?.modelUsed || '',
    sceneIndices,
  };
}

/**
 * Package C: Gemini Multimodal Audio -> Timestamped Korean Auto-Subtitles (STT)
 */
export async function generateAutoSubtitlesFromWav(wavBase64, clipDurationSec, settings) {
  const apiKey = settings?.geminiKey?.trim();
  if (!apiKey) {
    throw new Error('Gemini API 키가 필요합니다. 상단 [⚙️ 설정]에서 무료 Gemini API 키를 입력해 주세요.');
  }
  const dur = Math.max(0.5, Number(clipDurationSec) || 3);
  const prompt = `첨부된 오디오(길이 약 ${dur.toFixed(1)}초)의 한국어 발화를 정확히 받아쓰기하여, 숏폼/유튜브 영상 자막에 알맞게 1~2.5초 단위 짧은 타임코드 자막 배열 JSON으로 출력하세요.
규칙:
1. 핵심 강조 단어 1개 정도만 [대괄호]로 감싸도 좋습니다.
2. 각 자막은 한 화면에 읽기 좋게 14자 이내(줄바꿈 \\n 가능)로 끊어주세요.
3. start와 end는 0.0 이상 ${dur.toFixed(2)} 이하의 초 단위 숫자입니다.
4. 말이 전혀 없거나 배경음만 있으면 {"cues": []}를 반환하세요.
5. 오직 순수 JSON만 출력하세요:
{"cues":[{"start":0.0,"end":1.4,"text":"첫 번째 [자막]"},{"start":1.4,"end":2.8,"text":"두 번째 자막"}]}`;

  const models = [settings?.geminiModel || 'gemini-4-hydrogen', 'gemini-3.5-flash-lite', 'gemini-2.5-flash'];
  const errors = [];
  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inlineData: { mimeType: 'audio/wav', data: wavBase64 } },
              ],
            },
          ],
          generationConfig: { temperature: 0.2 },
        }),
      });
      if (!resp.ok) {
        errors.push(`${model}: HTTP ${resp.status}`);
        continue;
      }
      const data = await resp.json();
      const raw = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
      const parsed = extractJsonObject(raw);
      if (parsed && Array.isArray(parsed.cues)) {
        const clean = parsed.cues
          .map((c) => ({
            start: Math.max(0, Math.min(dur - 0.1, Number(c.start) || 0)),
            end: Math.max(0.2, Math.min(dur, Number(c.end) || dur)),
            text: String(c.text || '').trim(),
          }))
          .filter((c) => c.text && c.end > c.start + 0.08);
        return { cues: clean, modelUsed: model };
      }
    } catch (e) {
      errors.push(`${model}: ${e.message}`);
    }
  }
  throw new Error(`AI 자동 자막 생성 실패 (${errors[errors.length - 1] || '네트워크/모델 오류'})`);
}

/**
 * Package E: Gemini High-CTR Thumbnail Copy Generator (3 variations tailored to chosen genre/theme)
 */
export async function generateAiThumbnailCopies({ product, scenes, themeLabel, genreHint, imageDataUrl, settings }) {
  const apiKey = settings?.geminiKey?.trim();
  if (!apiKey) {
    throw new Error('Gemini API 키가 없으면 아래 내장 자동 기획 엔진을 무료로 사용할 수 있습니다.');
  }
  const sceneLines = (scenes || [])
    .slice(0, 6)
    .map((s) => `${s.headline || ''} ${s.subtext || ''}`.trim())
    .filter(Boolean)
    .join(' / ');

  const prompt = `당신은 클릭률(CTR) 10% 이상을 만드는 한국 최정상 유튜브·인스타 릴스·커머스 썸네일 디자이너입니다.
아래 프로젝트 정보와 선택한 썸네일 테마에 딱 맞는 고클릭률 썸네일 카피 3가지 안을 JSON으로 제안하세요.

- 선택한 테마/장르: ${themeLabel} (${genreHint || ''})
- 상품/주제명: ${product?.name || '(영상 내용 기반)'}
- 카테고리: ${product?.category || 'general'}
- 가격: 정가 ${product?.originalPrice || '없음'} / 판매가 ${product?.salePrice || '없음'}
- 주요 특징/씬 자막: ${product?.features || ''} / ${sceneLines}

규칙:
1. headline은 강렬한 2줄(줄바꿈 \\n 포함, 줄당 5~10자)이며 가장 눈에 띄어야 할 핵심 키워드 1개를 [대괄호]로 감싸세요.
2. badge는 상단 2~6자 시선 강탈 배지 (예: "충격 비교", "단독 특가", "실사용 30일", "PRO 리뷰").
3. subtext는 하단 12자 이내 짧은 보조 문구.
4. tag는 우측 하단/가격 포인트 짧은 태그 (예: "최대 40% OFF", "210g 초경량", "초보 필독").
5. 오직 순수 JSON만 출력하세요:
{"variants":[{"name":"안 1 (호기심 자극)","badge":"...","headline":"첫줄\\n[강조] 둘째줄","subtext":"...","tag":"..."}]}`;

  const parts = [{ text: prompt }];
  if (imageDataUrl && String(imageDataUrl).startsWith('data:image/')) {
    const [meta, b64] = imageDataUrl.split(',');
    const mimeMatch = meta.match(/data:(image\/[\w+.-]+);base64/);
    if (b64 && mimeMatch) {
      parts.push({ inlineData: { mimeType: mimeMatch[1], data: b64 } });
    }
  }

  const models = [settings?.geminiModel || 'gemini-4-hydrogen', 'gemini-3.5-flash-lite', 'gemini-2.5-flash'];
  const errors = [];
  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: { temperature: 0.7 },
        }),
      });
      if (!resp.ok) {
        errors.push(`${model}: HTTP ${resp.status}`);
        continue;
      }
      const data = await resp.json();
      const raw = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
      const parsed = extractJsonObject(raw);
      if (parsed && Array.isArray(parsed.variants) && parsed.variants.length) {
        return { variants: parsed.variants.slice(0, 3), modelUsed: model };
      }
    } catch (e) {
      errors.push(`${model}: ${e.message}`);
    }
  }
  throw new Error(`AI 썸네일 카피 생성 실패 (${errors[errors.length - 1] || '오류'})`);
}

/**
 * Builds a style-aware Nano Banana prompt for a single video scene
 * supporting Realistic, Cute Cartoon, 3D Pixar, Watercolor, Cinematic, and Anime styles,
 * while strictly keeping text/watermarks out of the image (our studio renders crisp Korean subtitles on top).
 */
export function buildSceneImagePrompt({
  topicName = '',
  title = '',
  conceptPrompt = '',
  artStyle = 'realistic',
  scene = {},
  index = 0,
  total = 4,
  aspectRatio = '9:16',
}) {
  const cleanText = (s) => String(s || '').replace(/\[|\]/g, '').replace(/\s+/g, ' ').trim();
  const concept = cleanText(conceptPrompt);
  const headline = cleanText(scene.headline);
  const subtext = cleanText(scene.subtext);
  const narration = cleanText(scene.narration);

  const styleMap = {
    realistic:
      'Photorealistic, high-aesthetic editorial photography, crisp natural lighting, realistic lens bokeh, refined filmic color grading.',
    'cute-cartoon':
      'Adorable Korean 2D cute cartoon / webtoon illustration style, clean soft outlines, charming expressive character design, warm pastel cozy palette, storybook cuteness.',
    '3d-pixar':
      'Charming 3D animated movie style inspired by Pixar / Disney, soft global illumination, tactile fluffy/smooth 3D textures, expressive lovable character, vibrant cinematic lighting.',
    watercolor:
      'Warm hand-painted Korean emotional watercolor and gouache illustration, delicate brush textures, dreamy soft sunlight, gentle fairy-tale atmosphere.',
    cinematic:
      'High-budget commercial cinema film still, dramatic anamorphic lighting, rich contrast, moody depth of field, luxury studio polish.',
    anime:
      'Lush Japanese hand-drawn anime film background and character art style, luminous skies, nostalgic warm sunlight, crisp expressive linework.',
  };
  const styleDesc = styleMap[artStyle] || styleMap.realistic;

  const beatByIndex = [
    'Scene 1 (Opening Hook): Eye-catching establishing hero shot introducing the main subject and mood.',
    'Scene 2 (Main Action): Vivid mid-shot showing the character or subject in an engaging lively moment.',
    'Scene 3 (Cute/Rich Detail): Expressive close-up detail shot highlighting emotion, texture, or charm.',
    'Scene 4 (Warm Ending): Memorable heartwarming closing shot with clean breathing room in the lower third for ending subtitles.',
    'Scene 5 (Bonus Moment): Dynamic lifestyle angle continuing the exact same character and visual world.',
    'Scene 6 (Finale): Uplifting wide atmospheric finale shot keeping the exact same style and character.',
  ];
  const beatDesc = beatByIndex[index % beatByIndex.length];

  const ratioDesc =
    aspectRatio === '16:9'
      ? 'horizontal 16:9 widescreen framing'
      : aspectRatio === '1:1'
      ? 'balanced 1:1 square framing'
      : aspectRatio === '4:5'
      ? 'vertical 4:5 Instagram portrait framing'
      : 'vertical 9:16 mobile short-form framing';

  const sceneDetail = [headline, subtext, narration].filter(Boolean).join(' — ');

  return [
    `Create artwork for Cut ${index + 1} of ${total} in a cohesive visual story series.`,
    `MANDATORY ART STYLE: ${styleDesc}`,
    concept
      ? `USER VISUAL CONCEPT (PRIMARY — FOLLOW FAITHFULLY): ${concept}`
      : `Topic / Genre: ${topicName || 'Lifestyle story'} | Title: ${title || 'Shortform Story'}`,
    sceneDetail && !concept ? `Scene Context: ${sceneDetail}` : sceneDetail ? `Cut Subtitle Mood Hint: ${sceneDetail}` : '',
    `Story Progression: ${beatDesc}`,
    `Framing: ${ratioDesc}. Maintain consistent character appearance, color palette, and art style across every cut in the series.`,
    `STRICT RULES: Do NOT draw any text, letters, Korean/English words, speech bubbles with words, logos, UI buttons, watermarks, or split comic panels. Pure single clean visual scene only.`,
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Builds a circular-avatar-friendly 1:1 Nano Banana portrait prompt (for PNGTuber / Talking Avatar PIP).
 */
export function buildAvatarImagePrompt({ styleKey = '3d-creator', customPrompt = '' }) {
  const styleMap = {
    '3d-creator': 'Stylized Pixar-inspired charming 3D Korean creator character portrait, expressive warm smile, soft rim lighting, clean minimalist studio gradient backdrop',
    'real-host': 'Photorealistic friendly Korean studio host portrait in their late 20s, smart casual minimalist attire, warm confident smile, soft key light, clean uncluttered dark charcoal backdrop',
    'cute-mascot': 'Adorable stylized 3D mascot animal character (fluffy Shiba Inu or cute cat wearing tiny creator headphones), cheerful expression, studio rim lighting, clean soft pastel backdrop',
    'luxury-brand': 'High-fashion minimalist Korean editorial model portrait, refined modern monochrome styling, sculpted warm champagne studio lighting, deep matte obsidian backdrop',
  };
  const base = styleMap[styleKey] || styleMap['3d-creator'];
  const extra = String(customPrompt || '').trim();
  return [
    `${base}.`,
    extra ? `Additional user request: ${extra}.` : '',
    `Composition: Centered chest-up head-and-shoulders portrait perfectly framed for a circular profile avatar (1:1 square), clear face in the center with breathing room around head.`,
    `STRICT RULES: No text, no watermark, no frame borders, clean single subject only.`,
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Generates an image using Google Gemini Nano Banana (gemini-nano-banana-2.1 primary,
 * with automatic fallback to gemini-3.1-flash-image / gemini-2.5-flash-image).
 * Works both on localhost (via /api/gemini proxy) and static HTTPS sites (direct browser CORS).
 */
export async function generateNanoBananaImage({ apiKey, prompt, aspectRatio = '9:16', referenceDataUrl = null }) {
  const key = String(apiKey || '').trim();
  if (!key) {
    throw new Error('설정(⚙️)에서 Gemini API 키를 입력하면 나노바나나 AI로 이미지를 바로 생성할 수 있습니다.');
  }

  const validRatio = ['9:16', '16:9', '4:5', '1:1', '3:4', '4:3'].includes(aspectRatio) ? aspectRatio : '9:16';
  const refMatch =
    referenceDataUrl && String(referenceDataUrl).startsWith('data:image/')
      ? String(referenceDataUrl).match(/^data:(image\/[\w+.-]+);base64,(.+)$/)
      : null;

  const isLocalHost =
    typeof window !== 'undefined' &&
    /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname);

  const errors = [];

  // Helper to extract base64 image from Interactions response
  const extractFromInteractions = (data) => {
    if (data?.output_image?.data) {
      return {
        mimeType: data.output_image.mime_type || 'image/png',
        data: data.output_image.data,
      };
    }
    const arrays = [data?.outputs, ...(data?.steps || []).map((s) => s?.content)].filter(Array.isArray);
    for (const arr of arrays) {
      for (const item of arr) {
        if (item?.type === 'image' && item?.data) {
          return { mimeType: item.mime_type || 'image/png', data: item.data };
        }
      }
    }
    return null;
  };

  // Attempt 1 (Localhost proxy): Official Modern Interactions API with gemini-nano-banana-2.1
  if (isLocalHost) {
    try {
      const inputParts = [{ type: 'text', text: prompt }];
      if (refMatch) {
        inputParts.push({ type: 'image', mime_type: refMatch[1], data: refMatch[2] });
      }
      const res = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          endpoint: 'https://generativelanguage.googleapis.com/v1beta/interactions',
          apiKey: key,
          payload: {
            model: 'gemini-nano-banana-2.1',
            input: inputParts,
            response_format: {
              type: 'image',
              mime_type: 'image/jpeg',
              aspect_ratio: validRatio,
            },
          },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const found = extractFromInteractions(data);
        if (found) {
          return {
            dataUrl: `data:${found.mimeType};base64,${found.data}`,
            mimeType: found.mimeType,
            modelUsed: 'gemini-nano-banana-2.1',
          };
        }
      } else {
        errors.push(`interactions(HTTP ${res.status})`);
      }
    } catch (e) {
      errors.push(`interactions(${e.message})`);
    }
  }

  // Attempt 2 (Universal: localhost & GitHub Pages HTTPS): generateContent with IMAGE modality across Nano Banana models
  const models = [
    'gemini-nano-banana-2.1',
    'gemini-3.1-flash-lite-image',
    'gemini-3.1-flash-image',
    'gemini-2.5-flash-image',
  ];
  let sawQuotaZero = false;
  let sawRateLimit = false;
  for (const model of models) {
    try {
      const parts = [{ text: prompt }];
      if (refMatch) {
        parts.push({ inlineData: { mimeType: refMatch[1], data: refMatch[2] } });
      }
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            responseModalities: ['IMAGE', 'TEXT'],
            imageConfig: { aspectRatio: validRatio },
          },
        }),
      });
      if (!res.ok) {
        let errSnippet = '';
        try { errSnippet = (await res.text()).slice(0, 300); } catch {}
        if (res.status === 429) {
          if (/limit:\s*0|free_tier|billing|exceeded your current quota/i.test(errSnippet)) {
            sawQuotaZero = true;
            errors.push(`${model}(무료키 이미지 한도 0)`);
          } else {
            sawRateLimit = true;
            errors.push(`${model}(429 속도제한)`);
          }
          continue; // Try all fallback models before giving up!
        }
        if (res.status === 401 || res.status === 403) {
          errors.push(`${model}(API 키 권한 확인 필요 ${res.status})`);
          continue;
        }
        errors.push(`${model}(HTTP ${res.status})`);
        continue;
      }
      const data = await res.json();
      const candParts = data?.candidates?.[0]?.content?.parts || [];
      for (const p of candParts) {
        const inline = p.inlineData || p.inline_data;
        if (inline?.data) {
          const mime = inline.mimeType || inline.mime_type || 'image/png';
          return {
            dataUrl: `data:${mime};base64,${inline.data}`,
            mimeType: mime,
            modelUsed: model,
          };
        }
      }
      errors.push(`${model}(이미지 미반환)`);
    } catch (e) {
      errors.push(`${model}(${e.message})`);
    }
  }

  if (sawQuotaZero && !sawRateLimit) {
    throw new Error(
      'QUOTA_ZERO: 구글 AI Studio 무료 API 키는 나노바나나 이미지 생성 한도가 0입니다(429/402).'
    );
  }
  if (sawRateLimit) {
    throw new Error('RATE_LIMIT: 요청이 잠시 몰렸습니다(429). 잠시 후 다시 시도해 주세요.');
  }
  throw new Error(`PAID_REQUIRED: 나노바나나 API 결제 필요 (${errors.slice(-2).join(' / ')})`);
}

/**
 * Lightweight Korean -> English visual prompt translator so free zero-key AI image models
 * render vivid, accurate results from Korean descriptions (uses Free Gemini Text if key exists,
 * otherwise a fast built-in Korean visual dictionary).
 */
async function translateConceptToEnglish({ concept = '', artStyle = 'realistic', apiKey = '' }) {
  const stylePrefixMap = {
    realistic: 'editorial photo, warm sunlight',
    'cute-cartoon': 'cute 2D cartoon illustration, pastel',
    '3d-pixar': '3D Pixar style animation, cute',
    watercolor: 'warm watercolor storybook art',
    cinematic: 'cinematic luxury film still',
    anime: 'cozy anime illustration, sunlit',
  };
  const stylePrefix = stylePrefixMap[artStyle] || stylePrefixMap.realistic;
  const raw = String(concept || '').trim();
  if (!raw) return `${stylePrefix}, cozy aesthetic scene, no text`;

  const trimForUrl = (str) => {
    const cleaned = String(str || '').replace(/[^\w\s,.-]/g, ' ').replace(/\s+/g, ' ').trim();
    // Keep single URL path segment safely under 155 chars (<210 bytes URL-encoded -> prevents HTTP 400!)
    return cleaned.length <= 150 ? cleaned : cleaned.slice(0, 150).replace(/[\s,]+[^\s,]*$/, '').trim();
  };

  // If user already has a Free Gemini API key, use free Gemini Text to translate concisely in <1s
  if (apiKey && String(apiKey).trim()) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `Translate this Korean visual concept into one very short English image prompt (max 14 words, no quotes, no explanation): ${raw}` }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 45 },
        }),
      });
      if (res.ok) {
        const d = await res.json();
        const en = (d?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim().replace(/^["']|["']$/g, '');
        if (en && /[a-zA-Z]{4,}/.test(en)) {
          return trimForUrl(`${stylePrefix}, ${en}, no text`);
        }
      }
    } catch {}
  }

  // Built-in zero-key Korean visual keyword translator (short, vivid, guaranteed <150 chars!)
  const dict = [
    ['치즈 고양이', 'ginger tabby cat'],
    ['아기 고양이', 'baby kitten'],
    ['고양이', 'cute cat'],
    ['강아지', 'fluffy puppy'],
    ['반려동물', 'cute pet'],
    ['신혼여행', 'romantic honeymoon'],
    ['가족여행', 'happy family trip'],
    ['효도여행', 'warm family trip'],
    ['할머니', 'smiling grandmother'],
    ['할아버지', 'smiling grandfather'],
    ['손주', 'happy child'],
    ['아기', 'cute baby'],
    ['카페', 'cozy cafe'],
    ['커피', 'latte coffee'],
    ['라떼', 'creamy latte'],
    ['크루아상', 'croissant'],
    ['디저트', 'dessert'],
    ['맛집', 'delicious Korean food'],
    ['제주', 'Jeju island ocean'],
    ['발리', 'Bali sunset beach'],
    ['바다', 'blue ocean'],
    ['노을', 'golden sunset'],
    ['햇살', 'warm sunlight'],
    ['창가', 'sunny window'],
    ['낮잠', 'napping'],
    ['장난치는', 'playing happily'],
    ['산책', 'walking in park'],
    ['공원', 'sunny park'],
    ['봄꽃', 'cherry blossoms'],
    ['운동', 'fitness workout'],
    ['헬스', 'modern gym'],
    ['러닝', 'outdoor running'],
    ['뷰티', 'beauty editorial'],
    ['패션', 'fashion lookbook'],
    ['화장품', 'skincare bottle'],
    ['행복한', 'happy'],
    ['동화', 'fairy tale'],
    ['로봇', 'friendly robot'],
    ['호스트', 'friendly studio host'],
    ['캐릭터', 'charming character'],
    ['안경', 'glasses'],
    ['미소', 'warm smile'],
  ];
  let translated = raw;
  const matched = [];
  for (const [kr, en] of dict) {
    if (translated.includes(kr)) {
      if (!matched.includes(en)) matched.push(en);
      translated = translated.split(kr).join(' ');
    }
    if (matched.length >= 6) break;
  }
  const leftovers = translated.replace(/[가-힣ㄱ-ㅎㅏ-ㅣ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const body = [...matched, leftovers].filter(Boolean).join(', ') || 'warm cozy Korean lifestyle scene';
  return trimForUrl(`${stylePrefix}, ${body}, no text`);
}

/**
 * Generates a real AI image with ZERO API key and ZERO billing via public zero-key endpoint,
 * cleanly cropping the tiny bottom corner badge into a crisp local dataUrl for canvas export.
 */
export async function generateFreeZeroKeyAiImage({
  concept = '',
  artStyle = 'realistic',
  aspectRatio = '9:16',
  apiKey = '',
  seed = null,
}) {
  const dimMap = {
    '9:16': { w: 720, h: 1280 },
    '16:9': { w: 1280, h: 720 },
    '4:5': { w: 800, h: 1000 },
    '1:1': { w: 768, h: 768 },
  };
  const { w, h } = dimMap[aspectRatio] || dimMap['9:16'];
  const enPrompt = await translateConceptToEnglish({ concept, artStyle, apiKey });
  const finalSeed = seed ?? Math.floor(Math.random() * 900000 + 1000);
  const rawUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(enPrompt)}?width=${w}&height=${h}&nologo=true&seed=${finalSeed}`;
  const isLocalHost =
    typeof window !== 'undefined' &&
    /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname);
  const fetchUrl = isLocalHost
    ? `/api/proxy-image?url=${encodeURIComponent(rawUrl)}`
    : rawUrl;

  let res = await fetch(fetchUrl, isLocalHost ? {} : { mode: 'cors', referrerPolicy: 'no-referrer' });
  if (!res.ok) {
    let errText = '';
    try { errText = await res.text(); } catch {}
    const retryMatch = errText.match(/Retry after (\d+)s/i);
    const waitSec = retryMatch ? Number(retryMatch[1]) : 0;
    // Automatically retry once when public free queue asks for a short <=12s wait!
    if ((res.status === 503 || res.status === 429 || res.status === 402) && waitSec > 0 && waitSec <= 12) {
      await new Promise((r) => setTimeout(r, (waitSec + 1) * 1000));
      res = await fetch(fetchUrl, isLocalHost ? {} : { mode: 'cors', referrerPolicy: 'no-referrer' });
      if (!res.ok) {
        try { errText = await res.text(); } catch {}
      }
    }
    if (!res.ok) {
      const retry2 = errText.match(/Retry after (\d+)s/i);
      if (retry2) {
        throw new Error(`무료 AI 서버 대기 중(${retry2[1]}초 후 다시 가능) — 지금 바로 원하시면 아래 [4컷 프롬프트 복사 → Gemini 무료 열기]를 눌러주세요!`);
      }
      throw new Error('무료 AI 이미지 서버가 잠시 혼잡합니다. 아래 [4컷 프롬프트 복사 → Gemini 무료 열기] 버튼으로 바로 무료 생성해 끌어다 놓으실 수 있습니다!');
    }
  }

  const blob = await res.blob();
  const objUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error('생성된 이미지 디코딩 실패'));
      im.src = objUrl;
    });
    // Trim bottom 7% cleanly so no tiny corner watermark appears on the user's video!
    const trimBottom = Math.round(img.naturalHeight * 0.075);
    const cropH = Math.max(64, img.naturalHeight - trimBottom);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const cctx = c.getContext('2d');
    const srcRatio = img.naturalWidth / cropH;
    const dstRatio = w / h;
    let sx = 0, sy = 0, sw = img.naturalWidth, sh = cropH;
    if (srcRatio > dstRatio) {
      sw = Math.round(cropH * dstRatio);
      sx = Math.round((img.naturalWidth - sw) / 2);
    } else {
      sh = Math.round(img.naturalWidth / dstRatio);
      sy = Math.round((cropH - sh) / 2);
    }
    cctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    const dataUrl = c.toDataURL('image/jpeg', 0.92);
    return { dataUrl, mimeType: 'image/jpeg', modelUsed: '무료 AI (키 불필요)', enPrompt };
  } finally {
    URL.revokeObjectURL(objUrl);
  }
}

/**
 * Smart Hybrid AI Image Generator:
 * 1. If user has a paid Gemini API key -> uses Nano Banana 2.1/3 (highest fidelity, fast batch)
 * 2. If NO API key OR Free Gemini key (402/429 quota 0) -> AUTOMATICALLY falls back to Free Zero-Key AI Engine!
 */
export async function generateSmartAiImage({
  apiKey = '',
  prompt = '',
  concept = '',
  artStyle = 'realistic',
  aspectRatio = '9:16',
  seed = null,
}) {
  const key = String(apiKey || '').trim();
  if (key) {
    try {
      const nb = await generateNanoBananaImage({ apiKey: key, prompt, aspectRatio });
      return { ...nb, usedFreeFallback: false };
    } catch (err) {
      // Seamless automatic fallback to Free Zero-Key AI Engine whenever key is Free-Tier (402/429)!
      const freeRes = await generateFreeZeroKeyAiImage({ concept: concept || prompt, artStyle, aspectRatio, apiKey: key, seed });
      return { ...freeRes, usedFreeFallback: true, fallbackReason: err.message };
    }
  }
  const freeRes = await generateFreeZeroKeyAiImage({ concept: concept || prompt, artStyle, aspectRatio, apiKey: '', seed });
  return { ...freeRes, usedFreeFallback: true, fallbackReason: 'NO_KEY' };
}
