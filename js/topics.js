// Universal 8-Category Shortform Topic Engine (2025-2026 Reels · Shorts · TikTok Trends)
// Auto-configures BGM, Template, Color Grade, Typography, Subtitle Style, Watermark (OFF for personal), Form Copy & Storyboard!

export const CREATOR_TOPICS = [
  {
    id: 'travel-vlog',
    name: '여행 · 신혼 브이로그',
    shortName: '여행 브이로그',
    tagline: '따뜻한 브이로그 음악 · 깔끔 화면 · 필름 감성',
    isCommerce: false,
    accentSwatch: '#d97706',
    svgIcon: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
    preset: {
      template: 'youtube-vlog',
      bgmPreset: 'vlog-lofi',
      bgmVolume: 34,
      colorGrade: 'gold-warm',
      colorGradeStrength: 65,
      fontPreset: 'modern-trend',
      subtitleStyle: 'editorial',
      subtitleAnim: 'fade-up',
      subtitlePos: 'bottom',
      transitionStyle: 'fade',
      accentColor: '#f5d08a',
      cornerCoverMode: 'none',
      endBrandOnly: false,
      showWatermark: false,
      showProgress: false,
      keepClipAudio: true,
      multiAnglePace: '2.4',
      cropWatermark: false,
      subtitleBoxEnabled: false,
    },
    form: {
      sectionTitle: '2단계. 브이로그 정보 (한 줄만 써도 자동 완성)',
      nameLabel: '여행지 · 영상 제목',
      namePlaceholder: '예: 발리 신혼여행 3박 4일 / 제주 감성 카페 투어',
      featuresLabel: '기억하고 싶은 순간 · 한 줄 메모',
      featuresPlaceholder: '예: 노을 지던 바다, 눈 뜨자마자 펼쳐진 오션뷰, 가장 행복했던 저녁 식사',
      ctaLabel: '엔딩 한 마디 (비워도 OK)',
      ctaDefault: '평생 간직할 우리의 기록 ✨',
      defaultTitle: '발리 신혼여행 3박 4일',
      defaultFeatures: '눈 뜨자마자 펼쳐진 오션뷰, 노을 지던 프라이빗 비치, 둘만의 로맨틱 디너',
    },
    demoPalette: [
      ['#2d211d', '#9a5837', 'DAY 01', '비행기 창문 너머 설렘'],
      ['#1b3440', '#d99152', 'DAY 02', '노을 지는 프라이빗 비치'],
      ['#26241f', '#b38b59', 'DAY 03', '여유로운 조식과 커피'],
      ['#1a1d2b', '#e7c268', 'MEMORIES', '평생 잊지 못할 순간'],
    ],
    buildStoryboard: (title, feats, cta) => {
      const t = title || '우리의 신혼여행 브이로그';
      const f = feats.length ? feats : ['눈 뜨자마자 펼쳐진 꿈같은 풍경', '노을 아래 가장 행복했던 시간', '사진으로 다 담기지 않는 여유'];
      return {
        scenes: [
          { role: 'hook', badge: 'TRAVEL LOG', headline: `꿈만 같았던\n[${t}]`, subtext: '우리의 가장 빛나던 순간들', narration: `드디어 떠난 ${t}, 첫 순간부터 설렘 가득했어요.`, motion: 'slow-dolly-in', sfx: 'none', duration: 2.6 },
          { role: 'feature', badge: 'MOMENT 01', headline: `[${f[0]}]`, subtext: '카메라를 켜지 않을 수 없던 뷰', narration: `${f[0]}. 이 장면은 평생 못 잊을 것 같아요.`, motion: 'zoom-in', sfx: 'none', duration: 2.8 },
          { role: 'detail', badge: 'MOMENT 02', headline: `[${f[1] || '함께라서 더 완벽했던 시간'}]`, subtext: '천천히 흘러가길 바랐던 하루', narration: `${f[1] || '함께 걷는 모든 순간이 영화 같았어요'}.`, motion: 'pan-right', sfx: 'none', duration: 2.8 },
          { role: 'cta', badge: 'EPILOGUE', headline: cta || '평생 간직할 우리의 기록', subtext: t, narration: `소중한 추억을 영상으로 남겨둡니다.`, motion: 'zoom-out', sfx: 'none', duration: 2.6 },
        ],
        caption: `✈️ ${t} 브이로그 기록\n\n${f.map((x) => `• ${x}`).join('\n')}\n\n${cta || '평생 간직할 우리의 기록 ✨'}`,
        hashtags: '#여행브이로그 #신혼여행 #커플여행 #여행기록 #릴스브이로그 #감성영상 #데일리브이로그',
      };
    },
  },
  {
    id: 'food-cafe',
    name: '맛집 · 카페 · 레시피',
    shortName: '맛집 · 카페',
    tagline: '잔잔한 카페 음악 · 맛있는 색감 · 저장 유도',
    isCommerce: false,
    accentSwatch: '#ea580c',
    svgIcon: '<path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/>',
    preset: {
      template: 'food-menu',
      bgmPreset: 'cafe-bossa',
      bgmVolume: 36,
      colorGrade: 'gold-warm',
      colorGradeStrength: 55,
      fontPreset: 'modern-trend',
      subtitleStyle: 'glass-pill',
      subtitleAnim: 'pop',
      subtitlePos: 'bottom',
      transitionStyle: 'whip-blur',
      accentColor: '#fb923c',
      cornerCoverMode: 'none',
      endBrandOnly: false,
      showWatermark: false,
      showProgress: false,
      keepClipAudio: true,
      multiAnglePace: '1.8',
      cropWatermark: false,
      subtitleBoxEnabled: false,
    },
    form: {
      sectionTitle: '2단계. 맛집 · 카페 정보',
      nameLabel: '가게명 · 대표 메뉴',
      namePlaceholder: '예: 성수동 웨이팅 크루아상 / 3분 완성 계란볶음밥',
      featuresLabel: '위치 · 가격 · 맛 포인트',
      featuresPlaceholder: '예: 겉바속촉 버터 풍미, 평일 오전 웨이팅 없음, 아메리카노 5,500원',
      ctaLabel: '저장 유도 엔딩 문구',
      ctaDefault: '저장해 두고 주말에 꼭 가보세요!',
      defaultTitle: '성수동 웨이팅 디저트 카페',
      defaultFeatures: '한 입 베어 물면 터지는 버터 풍미, 채광 맛집 창가 자리, 평일 오전 방문 추천',
    },
    demoPalette: [
      ['#3b2316', '#c26d3a', 'MUST EAT', '첫 입부터 감탄 나오는 비주얼'],
      ['#2e1c14', '#e09145', 'SIGNATURE', '겉바속촉 시그니처 메뉴'],
      ['#241d1a', '#a87d56', 'MOOD', '햇살 가득한 감성 인테리어'],
      ['#1c1714', '#fb923c', 'SAVE IT', '주말 데이트 코스로 저장'],
    ],
    buildStoryboard: (title, feats, cta) => {
      const t = title || '요즘 제일 핫한 맛집';
      const f = feats.length ? feats : ['비주얼부터 미친 시그니처 메뉴', '한 입 먹자마자 찐 감탄', '재방문 의사 200% 꿀팁'];
      return {
        scenes: [
          { role: 'hook', badge: 'FOOD PICK', headline: `여긴 진짜 안 가면 손해\n[${t}]`, subtext: '첫 3초 만에 침 고이는 비주얼', narration: `요즘 줄 서서 먹는다는 ${t}, 직접 다녀왔어요!`, motion: 'zoom-in', sfx: 'pop-bubble', duration: 2.3 },
          { role: 'feature', badge: 'POINT 01', headline: `[${f[0]}]`, subtext: '시그니처 메뉴 클로즈업', narration: `${f[0]}. 한 입 먹자마자 이유를 알겠더라고요.`, motion: 'slow-dolly-in', sfx: 'ding-chime', duration: 2.5 },
          { role: 'detail', badge: 'TIP', headline: `[${f[1] || '꿀조합 메뉴 & 방문 팁'}]`, subtext: f[2] || '웨이팅 줄이는 방문 팁', narration: `${f[1] || '이 조합으로 꼭 시켜보세요'}.`, motion: 'pan-left', sfx: 'none', duration: 2.5 },
          { role: 'cta', badge: 'SAVE', headline: cta || '저장해 두고 꼭 가보세요!', subtext: t, narration: `잊어버리기 전에 저장해 두고 주말에 꼭 가보세요!`, motion: 'zoom-out', sfx: 'pop-bubble', duration: 2.4 },
        ],
        caption: `☕ ${t} 솔직 후기\n\n${f.map((x) => `✔ ${x}`).join('\n')}\n\n📌 ${cta || '저장해 두고 주말에 꼭 가보세요!'}`,
        hashtags: '#맛집추천 #카페투어 #먹스타그램 #맛집릴스 #디저트맛집 #주말데이트 #레시피',
      };
    },
  },
  {
    id: 'baby-family',
    name: '아기 · 육아 성장 기록',
    shortName: '아기 · 육아',
    tagline: '포근한 동화 음악 · 둥근 손글씨 · 깔끔 화면',
    isCommerce: false,
    accentSwatch: '#f59e0b',
    svgIcon: '<circle cx="12" cy="12" r="9"/><path d="M9 10h.01"/><path d="M15 10h.01"/><path d="M9.5 15a3.5 3.5 0 0 0 5 0"/><path d="M12 3a3 3 0 0 1 2 2.5"/>',
    preset: {
      template: 'cute-diary',
      bgmPreset: 'cute-marimba',
      bgmVolume: 32,
      colorGrade: 'gold-warm',
      colorGradeStrength: 35,
      fontPreset: 'soft-friendly',
      subtitleStyle: 'glass-pill',
      subtitleAnim: 'pop',
      subtitlePos: 'bottom',
      transitionStyle: 'fade',
      accentColor: '#fbbf24',
      cornerCoverMode: 'none',
      endBrandOnly: false,
      showWatermark: false,
      showProgress: false,
      keepClipAudio: true,
      multiAnglePace: '2.2',
      cropWatermark: false,
      subtitleBoxEnabled: false,
    },
    form: {
      sectionTitle: '2단계. 우리 아기 성장 메모',
      nameLabel: '아이 이름 · 개월수 / 제목',
      namePlaceholder: '예: 서준이 생후 14개월 첫 걸음마 / 오늘의 옹알이',
      featuresLabel: '오늘의 귀여운 에피소드',
      featuresPlaceholder: '예: 까르르 웃는 천사 미소, 간식 보고 달려오는 발걸음, 오늘도 무럭무럭',
      ctaLabel: '엔딩 사랑 한 마디',
      ctaDefault: '천천히 자라줘 우리 아기 💛',
      defaultTitle: '우리 아기 생후 14개월 기록',
      defaultFeatures: '심장 녹이는 눈웃음 한 방, 아장아장 귀여운 첫 걸음, 하루가 다르게 크는 요즘',
    },
    demoPalette: [
      ['#423326', '#f2b866', 'BABY LOG', '오늘도 심장 녹이는 미소'],
      ['#3b2f2a', '#f4a261', 'DAY BY DAY', '아장아장 소중한 순간'],
      ['#2d3632', '#95d5b2', 'SMILE', '엄마 아빠 힐링 타임'],
      ['#362c28', '#fbbf24', 'LOVE YOU', '천천히 자라줘 우리 아기'],
    ],
    buildStoryboard: (title, feats, cta) => {
      const t = title || '우리 아기 성장 기록';
      const f = feats.length ? feats : ['이 표정 진짜 반칙 아닌가요?', '까르르 웃음소리에 피로 순삭', '하루하루가 너무 소중한 요즘'];
      return {
        scenes: [
          { role: 'hook', badge: 'BABY DIARY', headline: `오늘도 심장 녹이는\n[${t}]`, subtext: '볼 때마다 웃음 나는 순간', narration: `오늘도 귀여움 한도 초과한 ${t}이에요.`, motion: 'slow-dolly-in', sfx: 'pop-bubble', duration: 2.5 },
          { role: 'feature', badge: 'CUTE', headline: `[${f[0]}]`, subtext: '이 순간은 꼭 남겨야 해', narration: `${f[0]}. 진짜 너무 사랑스럽죠?`, motion: 'zoom-in', sfx: 'sparkle-magic', duration: 2.6 },
          { role: 'detail', badge: 'MEMORY', headline: `[${f[1] || '하루가 다르게 크는 우리 아기'}]`, subtext: '엄마 아빠 원동력 100%', narration: `${f[1] || '매일매일 예쁘게 자라줘서 고마워'}.`, motion: 'pan-right', sfx: 'none', duration: 2.6 },
          { role: 'cta', badge: 'LOVE', headline: cta || '천천히 자라줘 우리 아기 💛', subtext: t, narration: `오늘의 귀여움도 소중히 저장 완료!`, motion: 'zoom-out', sfx: 'none', duration: 2.5 },
        ],
        caption: `💛 ${t}\n\n${f.map((x) => `• ${x}`).join('\n')}\n\n${cta || '천천히 자라줘 우리 아기 💛'}`,
        hashtags: '#육아일기 #아기성장기록 #육아소통 #아기릴스 #도치맘 #아기동영상 #육아스타그램',
      };
    },
  },
  {
    id: 'pet-animal',
    name: '고양이 · 강아지 펫',
    shortName: '반려동물',
    tagline: '통통 튀는 귀여운 음악 · 속마음 자막 · 원본소리 유지',
    isCommerce: false,
    accentSwatch: '#ec4899',
    svgIcon: '<circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/>',
    preset: {
      template: 'pet-bubble',
      bgmPreset: 'pet-bouncy',
      bgmVolume: 30,
      colorGrade: 'original',
      colorGradeStrength: 100,
      fontPreset: 'soft-friendly',
      subtitleStyle: 'bold-stroke',
      subtitleAnim: 'pop',
      subtitlePos: 'bottom',
      transitionStyle: 'fade',
      accentColor: '#f472b6',
      cornerCoverMode: 'none',
      endBrandOnly: false,
      showWatermark: false,
      showProgress: false,
      keepClipAudio: true,
      multiAnglePace: '1.8',
      cropWatermark: false,
      subtitleBoxEnabled: false,
    },
    form: {
      sectionTitle: '2단계. 우리 댕냥이 이야기',
      nameLabel: '반려동물 이름 · 제목',
      namePlaceholder: '예: 치즈냥 뭉치의 간식 기다리는 법 / 산책 가자고 눈치 주는 강아지',
      featuresLabel: '귀여운 행동 · 속마음 대사',
      featuresPlaceholder: '예: 집사야 간식 언제 줄 거야?, 꾹꾹이 발사, 젤리 발바닥 클로즈업',
      ctaLabel: '엔딩 문구',
      ctaDefault: '심쿵했으면 좋아요 꾹 🐾',
      defaultTitle: '치즈냥 뭉치의 간식 타임',
      defaultFeatures: '집사야 지금 간식 꺼내는 거 다 봤다옹, 초롱초롱 눈빛 공격 발사, 오늘도 냥생 성공적',
    },
    demoPalette: [
      ['#36242f', '#f472b6', 'PET CAM', '집사야 간식 언제 줄 거야?'],
      ['#2f2720', '#fb923c', 'CLOSE UP', '초롱초롱 눈빛 공격 발사'],
      ['#252936', '#c084fc', 'HEALING', '심장 폭행 젤리 발바닥'],
      ['#262028', '#f472b6', 'PAW LOVE', '심쿵했으면 좋아요 꾹'],
    ],
    buildStoryboard: (title, feats, cta) => {
      const t = title || '우리 댕냥이 일상';
      const f = feats.length ? feats : ['집사야 간식 언제 줄 거야?', '초롱초롱 눈빛 공격에 항복', '오늘도 귀여움 한도 초과'];
      return {
        scenes: [
          { role: 'hook', badge: 'PET LIFE', headline: `[${t}]`, subtext: '오늘도 평화로운 집사의 하루', narration: `오늘의 주인공, ${t}입니다!`, motion: 'zoom-in', sfx: 'pop-bubble', duration: 2.3 },
          { role: 'feature', badge: '속마음', headline: `"${f[0]}"`, subtext: '말만 못 하지 다 알고 있음', narration: `${f[0]}`, motion: 'punch', sfx: 'ding-chime', duration: 2.4 },
          { role: 'detail', badge: '심쿵주의', headline: `[${f[1] || '클로즈업 반칙 타임'}]`, subtext: '이걸 보고 어떻게 안 줘요', narration: `${f[1] || '결국 간식을 꺼낼 수밖에 없었어요'}.`, motion: 'slow-dolly-in', sfx: 'sparkle-magic', duration: 2.5 },
          { role: 'cta', badge: 'PAW', headline: cta || '심쿵했으면 좋아요 꾹 🐾', subtext: t, narration: `오늘도 행복한 하루 보내세요!`, motion: 'zoom-out', sfx: 'pop-bubble', duration: 2.3 },
        ],
        caption: `🐾 ${t}\n\n${f.map((x) => `• ${x}`).join('\n')}\n\n${cta || '심쿵했으면 좋아요 꾹 🐾'}`,
        hashtags: '#고양이 #강아지 #반려동물 #냥스타그램 #멍스타그램 #펫릴스 #집사일기 #힐링영상',
      };
    },
  },
  {
    id: 'beauty-ootd',
    name: '뷰티 · 패션 OOTD',
    shortName: '뷰티 · OOTD',
    tagline: '잡지 화보 느낌 · 세련된 감성 음악',
    isCommerce: false,
    accentSwatch: '#be185d',
    svgIcon: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
    preset: {
      template: 'beauty-editorial',
      bgmPreset: 'lookbook',
      bgmVolume: 35,
      colorGrade: 'gold-warm',
      colorGradeStrength: 45,
      fontPreset: 'modern-trend',
      subtitleStyle: 'editorial',
      subtitleAnim: 'fade-up',
      subtitlePos: 'bottom',
      transitionStyle: 'fade',
      accentColor: '#f3b7c8',
      cornerCoverMode: 'none',
      endBrandOnly: false,
      showWatermark: false,
      showProgress: false,
      keepClipAudio: false,
      multiAnglePace: '1.8',
      cropWatermark: false,
      subtitleBoxEnabled: false,
    },
    form: {
      sectionTitle: '2단계. 뷰티 · 코디 컨셉',
      nameLabel: '코디 · 메이크업 제목',
      namePlaceholder: '예: 5분 완성 데일리 물광 메이크업 / 꾸안꾸 데일리룩',
      featuresLabel: '착용 아이템 · 뷰티 꿀팁',
      featuresPlaceholder: '예: 촉촉한 톤업 베이스, 로즈 베이지 립 포인트, 데일리 핏 실루엣',
      ctaLabel: '엔딩 문구',
      ctaDefault: '아이템 정보는 댓글로 물어보세요 ✨',
      defaultTitle: '꾸안꾸 데일리룩 OOTD',
      defaultFeatures: '자연스럽게 떨어지는 실루엣, 포인트 컬러 매치, 어디에나 어울리는 데일리 무드',
    },
    demoPalette: [
      ['#2b1d26', '#c07a94', 'GRWM', '오늘의 데일리 무드 완성'],
      ['#241b22', '#e0a9b9', 'DETAIL', '디테일이 만드는 한 끗 차이'],
      ['#1e191d', '#d4af37', 'STYLING', '매일 손이 가는 데일리 핏'],
      ['#191418', '#f3b7c8', 'OOTD', '아이템 정보는 댓글로'],
    ],
    buildStoryboard: (title, feats, cta) => {
      const t = title || '오늘의 데일리 OOTD';
      const f = feats.length ? feats : ['분위기를 바꾸는 한 끗 디테일', '매일 손이 가는 자연스러운 무드', '누구나 쉽게 따라 하는 스타일링'];
      return {
        scenes: [
          { role: 'hook', badge: 'EDITORIAL', headline: `오늘 분위기 완성\n[${t}]`, subtext: '꾸안꾸 데일리 무드', narration: `오늘은 ${t} 스타일링 보여드릴게요.`, motion: 'slow-dolly-in', sfx: 'sparkle-magic', duration: 2.3 },
          { role: 'feature', badge: 'POINT 01', headline: `[${f[0]}]`, subtext: '가장 신경 쓴 핵심 포인트', narration: `${f[0]}. 이 디테일이 포인트예요.`, motion: 'zoom-in', sfx: 'none', duration: 2.4 },
          { role: 'detail', badge: 'LOOK', headline: `[${f[1] || '전체 핏 & 무드 체크'}]`, subtext: '자연스러운 실루엣', narration: `${f[1] || '전체 밸런스가 정말 깔끔하게 떨어져요'}.`, motion: 'pan-left', sfx: 'none', duration: 2.4 },
          { role: 'cta', badge: 'INFO', headline: cta || '정보는 댓글로 물어보세요', subtext: t, narration: `궁금한 아이템은 댓글로 편하게 남겨주세요.`, motion: 'zoom-out', sfx: 'none', duration: 2.4 },
        ],
        caption: `✨ ${t}\n\n${f.map((x) => `• ${x}`).join('\n')}\n\n${cta || '아이템 정보는 댓글로 물어보세요 ✨'}`,
        hashtags: '#오오티디 #OOTD #데일리룩 #뷰티릴스 #GRWM #메이크업 #패션코디',
      };
    },
  },
  {
    id: 'info-review',
    name: '꿀팁 · 리뷰 · 정보',
    shortName: '꿀팁 · 리뷰',
    tagline: '깔끔한 리듬 음악 · 읽기 편한 또렷한 자막',
    isCommerce: false,
    accentSwatch: '#2563eb',
    svgIcon: '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
    preset: {
      template: 'review-fact',
      bgmPreset: 'info-clean',
      bgmVolume: 28,
      colorGrade: 'original',
      colorGradeStrength: 100,
      fontPreset: 'modern-trend',
      subtitleStyle: 'neon-bar',
      subtitleAnim: 'pop',
      subtitlePos: 'bottom',
      transitionStyle: 'whip-blur',
      accentColor: '#38bdf8',
      cornerCoverMode: 'none',
      endBrandOnly: false,
      showWatermark: false,
      showProgress: true,
      keepClipAudio: true,
      multiAnglePace: '2.0',
      cropWatermark: false,
      subtitleBoxEnabled: false,
    },
    form: {
      sectionTitle: '2단계. 핵심 정보 · 리뷰 요약',
      nameLabel: '영상 주제 · 훅 질문',
      namePlaceholder: '예: 모르면 손해 보는 아이폰 숨은 꿀팁 3가지 / 한 달 내돈내산 후기',
      featuresLabel: '핵심 포인트 3가지 (쉼표로 구분)',
      featuresPlaceholder: '예: 1초 만에 배터리 아끼는 설정, 사진 화질 2배 올리는 법, 실사용 장단점 정리',
      ctaLabel: '저장·팔로우 유도 문구',
      ctaDefault: '나중에 꺼내 보려면 저장 필수!',
      defaultTitle: '모르면 손해 보는 생활 꿀팁 3가지',
      defaultFeatures: '첫 번째 10초 만에 끝내는 핵심 설정, 두 번째 시간 절반 줄여주는 숨은 기능, 세 번째 직접 써본 솔직 결론',
    },
    demoPalette: [
      ['#0f172a', '#2563eb', 'FACT CHECK', '아직도 이렇게 쓰고 계세요?'],
      ['#111827', '#0ea5e9', 'TIP 01', '10초 만에 끝내는 핵심 비법'],
      ['#0f172a', '#38bdf8', 'TIP 02', '직접 써보고 확인한 솔직 결론'],
      ['#0b1120', '#60a5fa', 'SAVE', '잊기 전에 지금 저장하세요'],
    ],
    buildStoryboard: (title, feats, cta) => {
      const t = title || '꼭 알아야 할 핵심 꿀팁';
      const f = feats.length ? feats : ['첫 번째 핵심 포인트', '두 번째 꼭 챙겨야 할 팁', '직접 해보고 정리한 결론'];
      return {
        scenes: [
          { role: 'hook', badge: 'FACT CHECK', headline: `아직도 모르셨나요?\n[${t}]`, subtext: '30초 만에 핵심만 정리', narration: `오늘 딱 30초만 투자해서 ${t} 챙겨가세요.`, motion: 'punch', sfx: 'whoosh-fast', duration: 2.3 },
          { role: 'feature', badge: 'POINT 01', headline: `[${f[0]}]`, subtext: '가장 먼저 바꿔야 할 한 가지', narration: `첫 번째, ${f[0]}.`, motion: 'zoom-in', sfx: 'ding-chime', duration: 2.6 },
          { role: 'detail', badge: 'POINT 02', headline: `[${f[1] || '실전 활용 꿀팁'}]`, subtext: f[2] || '바로 적용 가능', narration: `두 번째, ${f[1] || '이 방법만 알아도 훨씬 편해져요'}.`, motion: 'pan-right', sfx: 'type-click', duration: 2.6 },
          { role: 'cta', badge: 'SAVE', headline: cta || '나중에 보려면 저장 필수!', subtext: '유용했다면 팔로우', narration: `나중에 필요할 때 바로 꺼내 보시려면 저장해 두세요!`, motion: 'zoom-out', sfx: 'pop-bubble', duration: 2.4 },
        ],
        caption: `💡 ${t}\n\n${f.map((x, i) => `${i + 1}. ${x}`).join('\n')}\n\n📌 ${cta || '나중에 꺼내 보려면 저장 필수!'}`,
        hashtags: '#꿀팁 #생활꿀팁 #내돈내산 #솔직리뷰 #정보공유 #쇼츠 #릴스추천',
      };
    },
  },
  {
    id: 'fitness-diet',
    name: '운동 · 다이어트 · 오운완',
    shortName: '운동 · 오운완',
    tagline: '신나는 운동 음악 · 빠른 전환 · 선명한 색감',
    isCommerce: false,
    accentSwatch: '#16a34a',
    svgIcon: '<path d="m6.5 6.5 11 11"/><path d="m21 21-1-1"/><path d="m3 3 1 1"/><path d="m18 22 4-4"/><path d="m2 6 4-4"/><path d="m3 10 7-7"/><path d="m14 21 7-7"/>',
    preset: {
      template: 'dynamic-sport',
      bgmPreset: 'energy',
      bgmVolume: 36,
      colorGrade: 'high-contrast',
      colorGradeStrength: 70,
      fontPreset: 'sport-impact',
      subtitleStyle: 'bold-stroke',
      subtitleAnim: 'pop',
      subtitlePos: 'bottom',
      transitionStyle: 'whip-blur',
      accentColor: '#a3e635',
      cornerCoverMode: 'none',
      endBrandOnly: false,
      showWatermark: false,
      showProgress: true,
      keepClipAudio: false,
      multiAnglePace: '1.6',
      cropWatermark: false,
      subtitleBoxEnabled: false,
    },
    form: {
      sectionTitle: '2단계. 운동 · 식단 루틴',
      nameLabel: '루틴 · 오운완 제목',
      namePlaceholder: '예: 하루 5분 코어 루틴 / 2주 -3kg 고단백 식단',
      featuresLabel: '핵심 동작 · 변화 포인트',
      featuresPlaceholder: '예: 집에서 매트 하나로 끝, 허리 부담 제로, 매일 3세트 반복',
      ctaLabel: '함께 도전 엔딩 문구',
      ctaDefault: '저장하고 오늘 바로 시작해요 🔥',
      defaultTitle: '하루 5분 전신 유산소 루틴',
      defaultFeatures: '층간소음 없는 홈트 동작, 땀 폭발 3세트 구성, 2주 만에 달라지는 체력',
    },
    demoPalette: [
      ['#0d1812', '#65a30d', 'WORKOUT', '하루 5분으로 몸이 달라진다'],
      ['#111a14', '#84cc16', 'SET 01', '집에서 바로 따라 하는 동작'],
      ['#0e1518', '#22c55e', 'BURN', '꾸준함이 만드는 확실한 변화'],
      ['#0c120e', '#a3e635', 'DONE', '오늘도 오운완 완료'],
    ],
    buildStoryboard: (title, feats, cta) => {
      const t = title || '오늘의 홈트 루틴';
      const f = feats.length ? feats : ['딱 3동작으로 끝내는 핵심 루틴', '하루 5분 꾸준함이 만드는 변화', '초보자도 무리 없이 가능'];
      return {
        scenes: [
          { role: 'hook', badge: 'WORKOUT', headline: `딱 5분만 따라 하세요\n[${t}]`, subtext: '오늘 바로 시작하는 변화', narration: `바빠도 이것만은 꼭! ${t} 같이 시작해 봐요.`, motion: 'punch', sfx: 'whoosh-fast', duration: 2.2 },
          { role: 'feature', badge: 'STEP 01', headline: `[${f[0]}]`, subtext: '호흡에 집중하며 천천히', narration: `${f[0]}. 자세가 제일 중요해요!`, motion: 'zoom-in', sfx: 'bass-drop', duration: 2.4 },
          { role: 'detail', badge: 'STEP 02', headline: `[${f[1] || '매일 3세트 반복'}]`, subtext: '포기하지 말고 끝까지', narration: `${f[1] || '딱 2주만 꾸준히 해보세요'}.`, motion: 'speed-ramp', sfx: 'whoosh-fast', duration: 2.4 },
          { role: 'cta', badge: 'CHALLENGE', headline: cta || '오늘도 오운완 완료 🔥', subtext: t, narration: `저장해 두고 오늘 저녁 바로 따라 해보세요!`, motion: 'zoom-out', sfx: 'ding-chime', duration: 2.3 },
        ],
        caption: `🔥 ${t}\n\n${f.map((x) => `✔ ${x}`).join('\n')}\n\n${cta || '저장하고 오늘 바로 시작해요 🔥'}`,
        hashtags: '#오운완 #홈트 #다이어트 #운동루틴 #운동하는여자 #운동하는남자 #헬스릴스',
      };
    },
  },
  {
    id: 'commerce-ad',
    name: '쇼핑몰 · 제품 홍보',
    shortName: '제품 · 쇼핑몰',
    tagline: '상품 주소 불러오기 · 가격 강조 · 구매 유도 엔딩',
    isCommerce: true,
    accentSwatch: '#a16207',
    svgIcon: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    preset: {
      template: 'flash-promo',
      bgmPreset: 'chanel-minimal',
      bgmVolume: 30,
      colorGrade: 'original',
      colorGradeStrength: 100,
      fontPreset: 'modern-trend',
      subtitleStyle: 'auto',
      subtitleAnim: 'pop',
      subtitlePos: 'bottom',
      transitionStyle: 'whip-blur',
      accentColor: '#e7c268',
      cornerCoverMode: 'none',
      endBrandOnly: true,
      showWatermark: false,
      showProgress: true,
      keepClipAudio: false,
      multiAnglePace: '1.8',
      cropWatermark: false,
      subtitleBoxEnabled: false,
    },
    form: {
      sectionTitle: '2단계. 상품 정보 (URL 또는 직접 입력)',
      nameLabel: '상품명',
      namePlaceholder: '예: 초경량 무선 청소기 / 에어핏 데일리 텀블러',
      featuresLabel: '핵심 소구점 · 장점',
      featuresPlaceholder: '예: 350g 초경량, 24시간 보냉 유지, 오늘만 40% 단독 특가',
      ctaLabel: '마지막 구매 유도 CTA',
      ctaDefault: '프로필 링크에서 단독 특가 확인 👉',
      defaultTitle: '에어핏 프리미엄 스튜디오 텀블러',
      defaultFeatures: '24시간 얼음 유지 진공 단열, 한 손에 착 감기는 슬림 그립, 오늘만 한정 특가',
    },
    demoPalette: [
      ['#15141a', '#e7c268', 'NEW ARRIVAL', '차원이 다른 데일리 퀄리티'],
      ['#1b1d26', '#d4af37', 'DETAIL 01', '디테일에서 느껴지는 완성도'],
      ['#141923', '#f59e0b', 'SPECIAL', '오늘만 단독 특가 혜택'],
      ['#111116', '#e7c268', 'SHOP NOW', '프로필 링크에서 바로 확인'],
    ],
    buildStoryboard: (title, feats, cta) => {
      const t = title || '프리미엄 신제품';
      const f = feats.length ? feats : ['직접 써보면 바로 느껴지는 차이', '완성도 높은 프리미엄 디테일', '오늘만 진행하는 단독 혜택'];
      return {
        scenes: [
          { role: 'hook', badge: 'HOT PICK', headline: `왜 다들 이걸 찾을까?\n[${t}]`, subtext: '첫눈에 반하는 디테일', narration: `요즘 가장 반응 뜨거운 ${t}, 핵심만 보여드릴게요.`, motion: 'punch', sfx: 'whoosh-fast', duration: 2.3 },
          { role: 'feature', badge: 'POINT 01', headline: `[${f[0]}]`, subtext: '타협 없는 완성도', narration: `${f[0]}. 직접 비교해 보면 확실히 다릅니다.`, motion: 'zoom-in', sfx: 'ding-chime', duration: 2.5 },
          { role: 'offer', badge: 'SPECIAL', headline: `[${f[1] || '지금만 단독 특가 혜택'}]`, subtext: '한정 수량 특별 조건', narration: `${f[1] || '지금 가장 좋은 조건으로 만나보실 수 있어요'}.`, motion: 'slow-dolly-in', sfx: 'cash-register', duration: 2.5 },
          { role: 'cta', badge: 'LINK', headline: cta || '프로필 링크에서 특가 확인', subtext: t, narration: `품절 전에 프로필 링크에서 지금 바로 확인해 보세요!`, motion: 'zoom-out', sfx: 'luxury-swell', duration: 2.5 },
        ],
        caption: `🛍️ ${t}\n\n${f.map((x) => `✔ ${x}`).join('\n')}\n\n👉 ${cta || '프로필 링크에서 단독 특가 확인'}`,
        hashtags: '#신상추천 #인생템 #쇼핑몰추천 #특가 #릴스광고 #리뷰추천',
      };
    },
  },
  {
    id: 'longform-youtube',
    name: '유튜브 롱폼 (16:9 가로)',
    shortName: '16:9 롱폼',
    tagline: '가로 고화질(16:9) · 긴 영상 이어붙이기 · 자막',
    isCommerce: false,
    accentSwatch: '#dc2626',
    svgIcon: '<rect x="2" y="5" width="20" height="14" rx="3"/><polygon points="10 9 15 12 10 15 10 9" fill="currentColor"/>',
    preset: {
      aspectRatio: '16:9',
      template: 'longform-docu',
      bgmPreset: 'vlog-lofi',
      bgmVolume: 24,
      colorGrade: 'original',
      colorGradeStrength: 100,
      fontPreset: 'gowun-dodum',
      subtitleStyle: 'cinema-box',
      subtitleAnim: 'fade-up',
      subtitlePos: 'bottom',
      transitionStyle: 'fade',
      accentColor: '#f5d08a',
      cornerCoverMode: 'none',
      endBrandOnly: false,
      showWatermark: false,
      showProgress: false,
      keepClipAudio: true,
      multiAnglePace: '3.0',
      cropWatermark: false,
      subtitleBoxEnabled: false,
    },
    form: {
      sectionTitle: '2단계. 롱폼 영상 제목 · 챕터 메모',
      nameLabel: '유튜브 롱폼 제목',
      namePlaceholder: '예: 발리 신혼여행 4박 5일 풀 브이로그 / 자취생 주말 브이로그',
      featuresLabel: '주요 챕터 · 구간 메모 (선택)',
      featuresPlaceholder: '예: 1일차 공항 출발, 리조트 룸투어, 선셋 디너, 마지막 날 정리',
      ctaLabel: '엔딩 인사 문구 (비워도 OK)',
      ctaDefault: '오늘도 끝까지 시청해 주셔서 감사합니다 ✨',
      defaultTitle: '신혼여행 4박 5일 풀 브이로그',
      defaultFeatures: '설레는 공항 출발, 꿈같던 리조트 룸투어, 노을 지는 저녁 산책',
    },
    demoPalette: [
      ['#1c1b22', '#8f5d3d', 'EPISODE 01', '16:9 가로 롱폼 브이로그'],
      ['#162633', '#c8844c', 'CHAPTER 02', '긴 영상을 여러 개 이어붙여 편집'],
      ['#211f1b', '#a88454', 'CHAPTER 03', '원본 볼륨 + 깔끔한 하단 자막'],
      ['#14151c', '#e7c268', 'OUTRO', '끝까지 시청해 주셔서 감사합니다'],
    ],
    buildStoryboard: (title, feats, cta) => {
      const t = title || '나의 첫 16:9 풀 브이로그';
      const f = feats.length ? feats : ['설레는 시작 순간', '가장 기억에 남는 하이라이트', '여유로웠던 오후의 기록'];
      return {
        scenes: [
          { role: 'hook', badge: 'FULL VLOG', headline: `[${t}]`, subtext: '16:9 와이드 브이로그', narration: `안녕하세요! 오늘은 ${t} 영상을 담아봤어요.`, motion: 'static', sfx: 'none', duration: 4.0 },
          { role: 'feature', badge: 'CHAPTER 01', headline: `[${f[0]}]`, subtext: '첫 번째 이야기', narration: `${f[0]}부터 시작해 볼게요.`, motion: 'static', sfx: 'none', duration: 4.0 },
          { role: 'detail', badge: 'CHAPTER 02', headline: `[${f[1] || '하이라이트 순간'}]`, subtext: '가장 좋았던 순간', narration: `${f[1] || '이 장면이 정말 좋았어요'}.`, motion: 'static', sfx: 'none', duration: 4.0 },
          { role: 'cta', badge: 'OUTRO', headline: cta || '끝까지 시청해 주셔서 감사합니다', subtext: t, narration: `다음 영상에서 또 만나요!`, motion: 'static', sfx: 'none', duration: 3.5 },
        ],
        caption: `🎬 ${t}\n\n${f.map((x, i) => `0${i + 1}. ${x}`).join('\n')}\n\n${cta || '끝까지 시청해 주셔서 감사합니다 ✨'}`,
        hashtags: '#유튜브브이로그 #롱폼브이로그 #여행브이로그 #신혼여행브이로그 #일상브이로그',
      };
    },
  },
];

export function getTopicById(topicId) {
  return CREATOR_TOPICS.find((t) => t.id === topicId) || CREATOR_TOPICS[0];
}

/**
 * Generates 4 crisp, topic-matched 1080x1920 sample cards (NO running shoes / NO rowing machines!)
 * so when a user picks "여행 브이로그" or "고양이", the stage immediately matches their vibe.
 */
export async function createTopicDemoAssets(topicId) {
  const topic = getTopicById(topicId);
  const palette = topic.demoPalette || CREATOR_TOPICS[0].demoPalette;
  const assets = [];

  for (let i = 0; i < palette.length; i++) {
    const [c1, c2, badge, subtitle] = palette[i];
    const cv = document.createElement('canvas');
    cv.width = 1080;
    cv.height = 1920;
    const ctx = cv.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 1080, 1920);
    grad.addColorStop(0, c1);
    grad.addColorStop(0.55, c2);
    grad.addColorStop(1, '#0d0d12');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1920);

    // Soft editorial ambient bokeh light circles
    const glow = ctx.createRadialGradient(540, 740, 40, 540, 740, 460);
    glow.addColorStop(0, 'rgba(255,255,255,0.20)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1080, 1920);

    // Subtle film frame border
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 3;
    ctx.strokeRect(56, 76, 968, 1768);

    // Center minimal sample cue (invites user to drop their own photos!)
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = '800 32px "Montserrat", "Pretendard", sans-serif';
    ctx.fillText(badge, 540, 730);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 54px "Pretendard", sans-serif';
    ctx.fillText(subtitle, 540, 818);

    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    ctx.font = '500 28px "Pretendard", sans-serif';
    ctx.fillText(`샘플 화면 ${i + 1}/4 · 내 사진·영상을 올리면 자동 교체됩니다`, 540, 902);

    const dataUrl = cv.toDataURL('image/jpeg', 0.88);
    const img = await new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = reject;
      im.src = dataUrl;
    });
    assets.push({
      id: `demo_${topic.id}_${i + 1}`,
      type: 'image',
      name: `${topic.shortName}_샘플_${i + 1}.jpg`,
      dataUrl,
      img,
      angle: ['front', 'side', 'detail', 'wearing'][i] || 'front',
    });
  }
  return assets;
}
