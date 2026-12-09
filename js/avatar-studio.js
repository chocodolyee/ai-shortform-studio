// Situation-based Avatar Matcher & 10-Angle Viral 3D Camera Flow Directing Kit
// Built around Nano Banana 3 / 2.1 (Start A + End B) -> Flow Omni 1.2 Flash (360p 3s A->B) -> 720p Upscale

export const AVATAR_PRESETS = {
  female_pilates: {
    id: 'female_pilates',
    gender: 'female',
    label: '👩 여자 아바타 — 필라테스 / PT샵 / 요가 (추천)',
    persona:
      'Athletic Korean woman in her early 20s, sleek matte-charcoal racerback crop top and high-waist leggings, clean high ponytail, calm focused poise, no logos or jewelry',
    setting:
      'Minimalist obsidian-dark luxury studio with subtle mirror water floor and warm champagne-silver rim lighting',
  },
  male_gym: {
    id: 'male_gym',
    gender: 'male',
    label: '👨 남자 아바타 — 헬스 / 웨이트 / 크로스핏 (추천)',
    persona:
      'Fit athletic Korean man in his mid-20s, neat short black hair, matte-charcoal slim compression short-sleeve shirt and black athletic pants, sharp masculine silhouette, no watch or logos',
    setting:
      'Dark obsidian luxury strength studio, dramatic sculptural overhead rim light, reflective matte dark floor',
  },
  female_running: {
    id: 'female_running',
    gender: 'female',
    label: '👩 여자 아바타 — 러닝 / 애슬레저 / 아웃도어',
    persona:
      'Energetic Korean female runner in her 20s, sleek matte dark-charcoal technical running apparel, high ponytail, poised athletic stance',
    setting:
      'Moody architectural dusk concrete tunnel with crisp silver rim lighting and shallow depth of field',
  },
  male_soccer: {
    id: 'male_soccer',
    gender: 'male',
    label: '👨 남자 아바타 — 축구 / 풋살 / 라켓 스포츠',
    persona:
      'Agile Korean male athlete in his 20s, matte black fitted training kit, focused stance, crisp athletic posture',
    setting:
      'Nighttime stadium tunnel / dark architectural indoor court with single dramatic overhead spotlight and faint mist',
  },
  product_only: {
    id: 'product_only',
    gender: 'none',
    label: '🖤 아바타 없음 — 제품 단독 다크 럭셔리 CF',
    persona: 'No human model — pure museum-grade luxury object hero focus',
    setting:
      'Obsidian black commercial tabletop studio (#050608), mirror black surface, champagne-gold & silver rim lights',
  },
};

// 10 Viral Instagram Reels 3D Camera Angles & Moves (Must be generated in Flow for real 3D parallax!)
export const CAMERA_ANGLES_10 = [
  {
    id: 'fpv-flythrough',
    icon: '🚁',
    name: 'FPV 매크로 플라이스루',
    tag: '인스타 최강 훅',
    cameraSpec: 'Dynamic FPV Macro Fly-Through (24mm wide cinema lens gliding through the structural gap of the product with dramatic 3D parallax)',
    startShot: 'Ultra-wide 24mm low front approach just centimeters outside the main frame/handle gap of the exact reference product, dramatic leading lines pulling the eye straight forward.',
    endShot: 'Camera has glided smoothly forward past the front handle/neck gap, revealing the central control mechanism and silhouette in crisp close proximity with vivid 3D depth.',
    videoMove: '카메라가 제품 틈과 핸들 사이를 드론처럼 미끄러지듯 돌파하며 강한 3D 입체감을 만드는 FPV 매크로 플라이스루 3초 샷',
    recSfx: '🌊 water-whoosh',
    recSpeed: '⚡ 훅 가속 (ramp-hook)',
  },
  {
    id: 'crash-zoom',
    icon: '💥',
    name: '크래시 줌 (스냅 줌)',
    tag: '시선 강탈',
    cameraSpec: 'High-Impact Crash Zoom / Snap Zoom (rapid optical zoom punching straight into the signature focal accent)',
    startShot: 'Clean centered medium-wide shot showing the full sculpted dark silhouette of the exact reference product in dramatic studio contrast.',
    endShot: 'Razor-sharp extreme macro close-up locked dead-center on the product signature accent detail (dial, metallic ring, or red rim) with glowing specular reflections.',
    videoMove: '전체 실루엣에서 제품의 시그니처 디테일(다이얼·레드 링)로 순식간에 파고드는 광학 크래시 줌 3초 샷',
    recSfx: '🔊 bass-drop',
    recSpeed: '🔥 프로 스피드 램프 (ramp-pro)',
  },
  {
    id: 'orbit-180',
    icon: '🔄',
    name: '180° 패스트 오빗',
    tag: '3D 입체 쇼케이스',
    cameraSpec: 'Fast Smooth 180-Degree Hero Orbit (camera sweeping rapidly around the product in a crisp semicircular 3D arc)',
    startShot: 'Left 45-degree hero angle of the exact reference product on an obsidian mirror floor, crisp champagne-silver rim light catching the front edges.',
    endShot: 'Opposite right 45-degree hero angle showing the rear structural craft and metallic rail from the other side, with specular studio reflections sweeping across the body.',
    videoMove: '제품 주위를 180도 반원으로 매끄럽고 빠르게 선회하며 모든 면의 입체감과 금속 광택을 보여주는 3D 오빗 3초 샷',
    recSfx: '🌊 water-whoosh',
    recSpeed: '🔥 프로 스피드 램프 (ramp-pro)',
  },
  {
    id: 'dutch-low',
    icon: '📐',
    name: '더치 틸트 로우앵글',
    tag: '나이키 · 하이패션',
    cameraSpec: 'Dramatic 15-Degree Dutch Tilt Low-Angle (floor-level 24mm lens looking powerfully upward with edgy diagonal horizon)',
    startShot: 'Floor-level 15-degree Dutch-tilted low-angle shot looking powerfully up at the exact reference product and athletic silhouette against dark dramatic overhead spotlights.',
    endShot: 'Slightly closer Dutch-tilted low-angle capturing peak athletic drive tension and glowing rim light along the lower frame and muscles, zero hardware distortion.',
    videoMove: '바닥에서 15도 기울인 로우앵글로 피사체의 압도적 존재감과 역동성을 극대화하는 하이패션 더치 틸트 3초 샷',
    recSfx: '🔊 bass-drop',
    recSpeed: '⚡ 훅 가속 (ramp-hook)',
  },
  {
    id: 'topdown-90',
    icon: '🛰️',
    name: '90° 탑다운 버즈아이',
    tag: '애플 · 대칭 미학',
    cameraSpec: 'Strict 90-Degree Overhead Top-Down Bird’s Eye (camera directly above pointing straight down with surgical geometric symmetry)',
    startShot: 'Strict 90-degree overhead bird’s-eye flat-lay looking straight down at the exact reference product centered symmetrically on dark mirror water/stone with crisp architectural shadows.',
    endShot: 'Slightly pulled-back overhead 90-degree top-down frame showing full symmetrical motion expansion and concentric champagne-gold light ripples radiating outward.',
    videoMove: '천장 수직 90도에서 완벽한 기하학적 대칭으로 내려다보며 서서히 상승하는 애플/필라테스 스타일 탑다운 3초 샷',
    recSfx: '💧 droplet',
    recSpeed: '1.0x 정속 또는 0.75x 슬로우',
  },
  {
    id: 'vertigo-dolly',
    icon: '🌀',
    name: '버티고 (돌리 줌)',
    tag: '몰입감 폭발',
    cameraSpec: 'Cinematic Dolly Zoom / Vertigo Effect (camera tracks backward while optically zooming in so foreground subject stays locked while background perspective warps)',
    startShot: 'Wide-lens medium shot with the exact reference product hero-centered in foreground and deep dark architectural studio columns visible behind it.',
    endShot: 'Telephoto compressed perspective where the exact reference product stays the EXACT same size in frame, while the dark architectural background looms dramatically closer and shallower.',
    videoMove: '제품 크기는 화면 중앙에 고정된 채 배경 공간감만 압축되며 소름 돋는 집중감을 주는 영화적 버티고 돌리줌 3초 샷',
    recSfx: '🔊 bass-drop',
    recSpeed: '🔥 프로 스피드 램프 (ramp-pro)',
  },
  {
    id: 'crane-up',
    icon: '🏗️',
    name: '크레인 업 리빌',
    tag: '오프닝 · 리빌',
    cameraSpec: 'Vertical Pedestal / Crane-Up Reveal (camera starts skimming the obsidian floor/water surface and glides vertically upward)',
    startShot: 'Extreme low floor-skimming macro on the obsidian mirror water reflection and lower wheel/red-ring drum edge of the exact reference product.',
    endShot: 'Elevated eye-level three-quarter hero shot after rising smoothly vertically, revealing the entire matte-black sculpted product silhouette in full grandeur.',
    videoMove: '검은 거울 바닥과 하단 드럼에서 시작해 수직으로 우아하게 솟아오르며 제품 전체를 공개하는 크레인 업 리빌 3초 샷',
    recSfx: '✨ luxury-swell',
    recSpeed: '⚡ 훅 가속 (ramp-hook)',
  },
  {
    id: 'whip-pan',
    icon: '💨',
    name: '휩 팬 (고속 패닝)',
    tag: '리듬 컷 연결',
    cameraSpec: 'Energetic Horizontal Whip Pan (crisp left-to-right high-speed pan with natural optical motion blur at the tail for seamless cut transition)',
    startShot: 'Left-side tight detail framing on the front housing, metallic bezel, and hand grip of the exact reference product in crisp studio focus.',
    endShot: 'Right-side framing sweeping cleanly along the brushed aluminum rail and rear silhouette with subtle horizontal kinetic momentum.',
    videoMove: '앞쪽 디테일에서 뒤쪽 라인까지 빠르게 훑고 지나가며 다음 컷과 휩 블러로 연결되는 고속 패닝 3초 샷',
    recSfx: '⚙️ metallic-click',
    recSpeed: '🚀 아웃 가속 (ramp-out)',
  },
  {
    id: 'ots-pov',
    icon: '👀',
    name: '오버 더 숄더 / 1인칭 POV',
    tag: '실사용 몰입',
    cameraSpec: 'Intimate Over-The-Shoulder / First-Person POV (looking past the user shoulder or hands straight onto the control dial & grip)',
    startShot: 'Intimate over-the-shoulder perspective from just behind the athlete’s shoulder (face NOT visible) looking down at both hands gripping the authentic black handles and central LED dial.',
    endShot: 'Slightly tighter POV push-in as the fingers turn the illuminated circular LED dial or pull the rigid handles cleanly back in real use.',
    videoMove: '사용자의 어깨 너머 1인칭 시점으로 손끝 조작감과 실제 사용법을 바로 눈앞에서 체험하게 하는 몰입형 POV 3초 샷',
    recSfx: '⚙️ metallic-click',
    recSpeed: '1.0x 정속 (스튜디오 컷 자르기 1.8초 추천)',
  },
  {
    id: 'reverse-pullback',
    icon: '🎬',
    name: '리버스 풀백 리빌',
    tag: '오브제 엔딩',
    cameraSpec: 'Grand Reverse Pull-Back Reveal (starts on ultra-tight tactile macro texture and glides smoothly backward to reveal the luxury living room / studio)',
    startShot: 'Ultra-tight macro close-up of the matte-black sculpted edge and brushed silver ring of the exact reference product catching warm indirect architectural light.',
    endShot: 'Wide architectural gallery shot revealing the exact folded or full product standing like a luxury sculpture inside a warm travertine & walnut minimalist interior, clean dark lower margin.',
    videoMove: '초근접 소재 질감에서 뒤로 길게 빠지며 고급 인테리어 공간 속 오브제 전체를 보여주는 리버스 풀백 엔딩 3초 샷',
    recSfx: '✨ luxury-swell',
    recSpeed: '🚀 아웃 가속 또는 1.0x 정속',
  },
];

export const BRAND_CAMERA_RECIPES = {
  'chanel-dior': {
    id: 'chanel-dior',
    label: '🖤 샤넬 · 디올 (화장품 매크로 · 버즈아이 · 리버스 풀백)',
    bgm: 'chanel-minimal (76 BPM 미니멀 글래스 피아노 & 서브)',
    subtitleRule: '하단 릴스 안전영역 · [대괄호] 핵심 1단어만 샴페인 골드 하이라이트',
    defaultAngles: ['crane-up', 'topdown-90', 'ots-pov', 'vertigo-dolly', 'reverse-pullback'],
  },
  'nike-dark': {
    id: 'nike-dark',
    label: '⚡ 나이키 · 아디다스 (FPV 돌파 · 더치 로우앵글 · 크래시 줌 · 휩 팬)',
    bgm: 'nike-dark (94 BPM 다크 시네마틱 펄스)',
    subtitleRule: '중앙/하단 임팩트 자막 · [핵심 동사] 포인트 컬러 강조 · 1.4~2.0초 숏컷',
    defaultAngles: ['fpv-flythrough', 'crash-zoom', 'dutch-low', 'whip-pan', 'orbit-180'],
  },
  'apple-dyson': {
    id: 'apple-dyson',
    label: '✨ 애플 · 다이슨 (180° 오빗 · 90° 탑다운 · 1인칭 POV · 풀백)',
    bgm: 'luxury (88 BPM 미니멀 시네마틱)',
    subtitleRule: '영문 소형 배지 + 초간결 스펙 1줄 · 정밀 메탈 틱 SFX 조합',
    defaultAngles: ['crash-zoom', 'orbit-180', 'ots-pov', 'topdown-90', 'reverse-pullback'],
  },
  'viral-all10': {
    id: 'viral-all10',
    label: '🔥 인스타 화제 10대 3D 앵글·무빙 올인원 풀세트 (10컷)',
    bgm: 'nike-dark 또는 chanel-minimal (컷당 1.5~2.2초 트리밍 + 스피드 램프)',
    subtitleRule: '초반 3초 FPV+크래시줌 훅 → 중반 오빗/더치/POV → 엔딩 풀백',
    defaultAngles: CAMERA_ANGLES_10.map((a) => a.id),
  },
};

export function recommendAvatarForCategory(category) {
  switch (category) {
    case 'fitness':
      return 'male_gym';
    case 'soccer':
    case 'racket':
      return 'male_soccer';
    case 'apparel':
      return 'female_pilates';
    case 'running':
    case 'outdoor':
      return 'female_running';
    default:
      return 'female_pilates';
  }
}

export function buildNanoBananaAndFlowKit({ product, avatarKey, styleKey, recipeKey = 'chanel-dior', selectedAngleIds = [] }) {
  const avatar = AVATAR_PRESETS[avatarKey] || AVATAR_PRESETS.female_pilates;
  const recipe = BRAND_CAMERA_RECIPES[recipeKey] || BRAND_CAMERA_RECIPES['chanel-dior'];
  const prodName = product.name?.trim() || 'the exact sports product from the uploaded reference image';
  const hasAvatar = avatar.gender !== 'none';

  const ids = selectedAngleIds && selectedAngleIds.length ? selectedAngleIds : recipe.defaultAngles;
  const chosenAngles = ids
    .map((id) => CAMERA_ANGLES_10.find((a) => a.id === id))
    .filter(Boolean);

  const fidelityGuard = [
    `[CRITICAL HARDWARE LOCK]: Reproduce ${prodName} 100% IDENTICALLY to the uploaded reference photo.`,
    `Do NOT alter lever/handle geometry, color, bezel rings, proportions, or folding orientation.`,
    `STRICTLY ZERO printed model text, ZERO fake brand letters/logos, ZERO extra cables/ropes/strings, ZERO watermarks.`,
  ].join(' ');

  const moodDesc =
    styleKey === 'spotlight-smoke'
      ? 'single dramatic overhead spotlight, subtle drifting floor mist, deep obsidian shadows'
      : styleKey === 'macro-water'
      ? 'razor-sharp macro detail, obsidian mirror water reflection, dramatic specular light sweep'
      : styleKey === 'neon-rim'
      ? 'dark matte obsidian studio with crisp edge rim lighting'
      : 'luxury cosmetics-style dark obsidian studio, champagne-gold & silver rim light, moody contrast';

  const nanoPrompts = [];
  const flowPrompts = [];

  chosenAngles.forEach((ang, idx) => {
    const cutNum = idx + 1;
    const modelLine = hasAvatar ? `Model: ${avatar.persona}.` : 'No human model (product hero only).';

    nanoPrompts.push({
      title: `컷 ${cutNum} · ${ang.icon} ${ang.name} [시작 프레임 A] (Nano Banana 3 / 2.1 · 9:16 · x1)`,
      prompt: `Vertical 9:16 photorealistic 8K luxury commercial photograph. Camera setup: ${ang.cameraSpec}. Composition: ${ang.startShot} ${modelLine} Environment: ${avatar.setting}. Lighting: ${moodDesc}. ${fidelityGuard}`,
    });
    nanoPrompts.push({
      title: `컷 ${cutNum} · ${ang.icon} ${ang.name} [끝 프레임 B] (시작 A를 첨부해 생성)`,
      prompt: `Vertical 9:16 photorealistic 8K luxury commercial photograph. Edit the attached Start Frame A into the exact finishing camera position 2.5 seconds later for ${ang.cameraSpec}: ${ang.endShot} Preserve lighting and ${prodName} 100% identically. ${fidelityGuard}`,
    });
    flowPrompts.push({
      title: `Flow 영상 ${cutNum} · ${ang.icon} ${ang.name} (Omni 1.2 Flash · 360p · 3초 A→B → 검수 후 720p)`,
      prompt: `카메라 앵글·무빙: ${ang.cameraSpec}\n화면 연출: ${ang.videoMove} (시작 프레임 A → 끝 프레임 B 단일 원테이크, 컷 점프 금지)\n조명/톤: ${moodDesc}\n오디오 규칙: BGM·소음·기합 일체 금지. 건조하고 품격 있는 스튜디오 한국어 나레이션만 출력 (영상 종료 0.5초 전 완료)\n금지 사항: 제품 변형·가짜 모델명 글자·없는 줄/케이블·자막 생성 절대 금지\n[스튜디오 편집 추천] 배속: ${ang.recSpeed} · SFX: ${ang.recSfx} · 컷 길이 1.5~2.4초 트리밍 권장`,
    });
  });

  return {
    avatar,
    recipe,
    chosenAngles,
    nanoPrompts,
    flowPrompts,
    directingSummary: `선택된 3D 앵글 ${chosenAngles.length}종 | BGM: ${recipe.bgm} | 자막 룰: ${recipe.subtitleRule}`,
  };
}

// Free & Legally Safe Multi-AI Collaboration Brief Generator (ChatGPT + Claude + Gemini/Flow + Studio)
export function buildMultiAiBriefs({ product, goalKey = 'viral-reels' }) {
  const prodName = product.name?.trim() || '내 영상 주제';
  const features = product.features?.trim() || '핵심 장점·사용 편의성·프리미엄 디자인';
  const priceLine = product.salePrice
    ? `판매가 ${product.salePrice}원${product.originalPrice ? ` (정가 ${product.originalPrice}원)` : ''}`
    : '상세페이지 기준 가격/혜택';

  const goalMeta = {
    'viral-reels': {
      label: '🔥 조회수·공유 폭발 릴스/쇼츠',
      focus: '첫 3초 뼈 때리는 공감 훅 + 저장/공유 유도 루틴 + 댓글 DM 전환',
    },
    'card-news': {
      label: '📑 저장·팔로우 폭주 4:5 카드뉴스 (7장)',
      focus: '표지 클릭 유발 + 라이프 ROI/비교 체크리스트 + 마지막 장 팔로우·댓글 DM',
    },
    'luxury-cf': {
      label: '🖤 브랜드 각인 명품 화장품 CF 릴스',
      focus: '절제된 1줄 에디토리얼 자막 + 10대 3D 카메라 앵글 + 프리미엄 오브제 무드',
    },
    'comment-dm': {
      label: '💬 댓글·DM 자동화 매출 전환 캠페인',
      focus: '저장할 수밖에 없는 정보/가이드 제공 + 댓글 키워드 1단어 입력 시 DM 혜택 발송',
    },
  }[goalKey] || {
    label: '🔥 조회수·공유 폭발 릴스/쇼츠',
    focus: '첫 3초 공감 훅 + 저장/공유/댓글 DM 전환',
  };

  return {
    goalLabel: goalMeta.label,
    briefs: [
      {
        ai: '🟢 ChatGPT (무료 웹) — 후킹 카피 · 댓글 DM · 시안 이미지',
        prompt: [
          `너는 한국 인스타그램 릴스·커머스 조회수 100만 전문 카피라이터야.`,
          `[제품] ${prodName} (${priceLine})`,
          `[핵심 특징] ${features}`,
          `[목표] ${goalMeta.label} (${goalMeta.focus})`,
          ``,
          `아래 3가지를 바로 복붙해서 쓸 수 있게 써줘:`,
          `1) 첫 3초 이탈을 막는 강력한 후킹 자막 5가지 (12자 이내, [대괄호]로 강조 단어 1개 표시)`,
          `2) 인스타그램 저장·공유·댓글을 폭발시키는 댓글 키워드 + 자동 DM 발송 시나리오 2안`,
          `3) 카드뉴스 표지 또는 릴스 썸네일용 무료 이미지 생성 프롬프트 2개 (제품 변형 금지, 가짜 글자 금지)`,
        ].join('\n'),
      },
      {
        ai: '🟠 Claude (무료 웹) — 스토리 구조화 · 카드뉴스 원고 · 브랜드 톤',
        prompt: [
          `너는 대기업 브랜드 마케팅 팀장이야. 사장님께 보고해도 바로 통과될 수준의 완성도로 기획해줘.`,
          `[제품] ${prodName} (${priceLine})`,
          `[핵심 특징] ${features}`,
          `[목표] ${goalMeta.label} (${goalMeta.focus})`,
          ``,
          `아래 3가지를 작성해줘:`,
          `1) 조회수·팔로우·매출이 터질 수밖에 없는 서로 다른 3가지 광고 컨셉 제안 (릴스/쇼츠/4:5 카드뉴스 자유 조합)`,
          `2) 4:5 인스타그램 카드뉴스 7장 슬라이드 원고 (1장 표지 후킹 → 2~5장 문제/비교/사용법 → 6장 라이프 ROI → 7장 팔로우·댓글 DM)`,
          `3) 광고 티가 덜 나면서도 신뢰가 생기는 인스타그램 본문 캡션 2버전 (고급 감성형 / 진정성 공감형)`,
        ].join('\n'),
      },
      {
        ai: '🔵 Gemini / Google Flow (AI Pro) — 실물 고정 3D 앵글 A/B 영상',
        prompt: [
          `[제작 공식] Nano Banana 3 / 2.1 (9:16 · x1) 시작(A)+끝(B) 키프레임 검수 → Omni 1.2 Flash (360p · 3초 · 프레임 A→B) 검수 → 720p 업스케일`,
          `[제품] ${prodName}`,
          `[필수 3D 카메라 앵글 조합] FPV 플라이스루 / 크래시 줌 / 180° 패스트 오빗 / 90° 탑다운 / 1인칭 POV / 리버스 풀백 중 4~6개 교차 배치`,
          `[절대 금지] 제품 본체에 없는 모델명 글자 생성 금지, 없는 케이블/줄 생성 금지, 샘플 색상(우드 등) 금지, 컷 전환 금지, BGM/소음 생성 금지`,
          `[안전 운영] 구글 보호 알림 방지를 위해 한 번에 2~3컷씩 여유 간격을 두고 생성·검수`,
        ].join('\n'),
      },
      {
        ai: '🟣 CHALKIP (찰킵) 로컬 편집 (비용 0원 · 저작권 0%) — 최종 편집 체크리스트',
        prompt: [
          `1) 컷 자르기: 3초 원본에서 제일 좋은 1.6~2.5초 구간만 In/Out 트리밍`,
          `2) 부분 배속: 액션 컷에 [프로 스피드 램프] 또는 [훅 급가속] 적용`,
          `3) 오디오 분리: 배속/슬로우 적용 시 상단 바 [🔇 원본 목소리 제거] 클릭 → 늘어짐 방지`,
          `4) 자막 강조: 핵심 단어에 [대괄호] 적용 (예: 줄로만 당기는 로잉은 [끝])`,
          `5) 저작권 안전 확인: 내장 Web Audio BGM·SFX + OFL 무료 폰트 + 우측 하단 AI 마크 1.07x 자동 크롭`,
        ].join('\n'),
      },
    ],
  };
}

