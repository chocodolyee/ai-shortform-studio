// CHALKIP v2.13 — Universal Screen Capture (Ctrl+V / Image) + 1-Line Concept Director
// Works 100% offline/free via local Canvas tone analysis + Korean keyword engine,
// with optional Gemini Vision precision analysis when an API key is configured.

import { getTopicById } from './topics.js';

const ANTI_AI_35MM_RULE_EN =
  '35mm cinema film look, natural authentic textures, realistic diffused light, NO glossy plastic AI sheen, NO 8K over-sharpening, NO added text or watermarks.';

const TOPIC_CAPTURE_PROFILES = {
  'travel-vlog': {
    placeholder: '예: 제주 애월 노을 맛집 오션뷰 카페 / 발리 풀빌라',
    defaultSubject: '감성 여행 순간',
    defaultPoints: ['시선 머무는 그곳의 분위기', '오래 간직하고 싶은 순간'],
    storyName: '① 감성 여행 스토리형',
    reviewName: '② 여행 코스·꿀팁 요약형',
    cinemaName: '③ 시네마 필름 원테이크형',
    storyDesign: {
      template: 'youtube-vlog',
      subtitleStyle: 'editorial',
      subtitleAnim: 'fade-up',
      transitionStyle: 'fade',
      fontPreset: 'gowun-dodum',
      accentColor: '#f5d08a',
    },
    reviewDesign: {
      template: 'food-menu',
      subtitleStyle: 'glass-pill',
      subtitleAnim: 'pop',
      transitionStyle: 'whip-blur',
      fontPreset: 'modern-trend',
      accentColor: '#fbbf24',
    },
    cinemaDesign: {
      template: 'cinema-film',
      subtitleStyle: 'cinema-box',
      subtitleAnim: 'fade-up',
      transitionStyle: 'none',
      fontPreset: 'gowun-batang',
      accentColor: '#e7c268',
    },
    bgm: { story: 'vlog-lofi', review: 'cafe-bossa', cinema: 'chanel-minimal' },
    bgmLabel: { story: '감성 여행 Lo-Fi', review: '어쿠스틱 그루브', cinema: '미니멀 시네마 피아노' },
    imageStyle: { story: 'realistic', review: 'realistic', cinema: 'cinematic' },
    hashtags: '#여행브이로그 #감성여행 #여행기록 #주말나들이 #릴스추천',
    ctaDefault: '저장해 두고 다음 여행에 꼭 가보세요 ✨',
  },
  'food-cafe': {
    placeholder: '예: 성수동 소금빵 라떼 맛집 / 집에서 3분 계란볶음밥',
    defaultSubject: '오늘의 미식 픽',
    defaultPoints: ['비주얼부터 반하는 시그니처', '분위기·맛 모두 저장 필수'],
    storyName: '① 카페·미식 감성 스토리형',
    reviewName: '② 메뉴·가격 솔직 리뷰형',
    cinemaName: '③ 먹음직 클로즈업 원테이크형',
    storyDesign: {
      template: 'food-menu',
      subtitleStyle: 'glass-pill',
      subtitleAnim: 'fade-up',
      transitionStyle: 'fade',
      fontPreset: 'sunflower',
      accentColor: '#fb923c',
    },
    reviewDesign: {
      template: 'review-fact',
      subtitleStyle: 'neon-bar',
      subtitleAnim: 'pop',
      transitionStyle: 'whip-blur',
      fontPreset: 'modern-trend',
      accentColor: '#f59e0b',
    },
    cinemaDesign: {
      template: 'clean-lookbook',
      subtitleStyle: 'editorial',
      subtitleAnim: 'fade-up',
      transitionStyle: 'none',
      fontPreset: 'gowun-batang',
      accentColor: '#f5d08a',
    },
    bgm: { story: 'cafe-bossa', review: 'info-clean', cinema: 'chanel-minimal' },
    bgmLabel: { story: '카페 어쿠스틱', review: '깔끔 리듬 비트', cinema: '미니멀 피아노' },
    imageStyle: { story: 'realistic', review: 'realistic', cinema: 'cinematic' },
    hashtags: '#맛집추천 #카페투어 #먹스타그램 #디저트맛집 #저장필수',
    ctaDefault: '저장해 두고 주말에 꼭 가보세요 ☕',
  },
  'baby-family': {
    placeholder: '예: 14개월 서준이 공원 첫 걸음마 / 할머니와 봄나들이',
    defaultSubject: '우리 가족 소중한 순간',
    defaultPoints: ['볼 때마다 웃음 나는 미소', '하루가 다르게 크는 기록'],
    storyName: '① 포근한 동화 성장 스토리형',
    reviewName: '② 오늘의 귀여운 에피소드 요약형',
    cinemaName: '③ 햇살 영화 같은 원테이크형',
    storyDesign: {
      template: 'cute-diary',
      subtitleStyle: 'glass-pill',
      subtitleAnim: 'fade-up',
      transitionStyle: 'fade',
      fontPreset: 'gamja-flower',
      accentColor: '#fbbf24',
    },
    reviewDesign: {
      template: 'cute-diary',
      subtitleStyle: 'bold-stroke',
      subtitleAnim: 'pop',
      transitionStyle: 'fade',
      fontPreset: 'soft-friendly',
      accentColor: '#f59e0b',
    },
    cinemaDesign: {
      template: 'cinema-film',
      subtitleStyle: 'editorial',
      subtitleAnim: 'fade-up',
      transitionStyle: 'none',
      fontPreset: 'nanum-myeongjo',
      accentColor: '#f5d08a',
    },
    bgm: { story: 'cute-marimba', review: 'vlog-lofi', cinema: 'chanel-minimal' },
    bgmLabel: { story: '포근한 마림바', review: '따뜻한 Lo-Fi', cinema: '잔잔한 피아노' },
    imageStyle: { story: 'watercolor', review: 'realistic', cinema: 'realistic' },
    hashtags: '#육아일기 #성장기록 #가족추억 #아기동영상 #힐링기록',
    ctaDefault: '천천히 예쁘게 자라줘 💛',
  },
  'pet-animal': {
    placeholder: '예: 햇살 아래 낮잠 자는 치즈 고양이 / 간식 기다리는 강아지',
    defaultSubject: '사랑스러운 댕냥이',
    defaultPoints: ['집사 심장 저격하는 표정', '보기만 해도 피로 순삭 힐링'],
    storyName: '① 댕냥이 힐링 스토리형',
    reviewName: '② 속마음 대사·심쿵 요약형',
    cinemaName: '③ 눈빛 포커스 시네마 원테이크형',
    storyDesign: {
      template: 'pet-bubble',
      subtitleStyle: 'glass-pill',
      subtitleAnim: 'pop',
      transitionStyle: 'fade',
      fontPreset: 'soft-friendly',
      accentColor: '#f472b6',
    },
    reviewDesign: {
      template: 'pet-bubble',
      subtitleStyle: 'bold-stroke',
      subtitleAnim: 'pop',
      transitionStyle: 'whip-blur',
      fontPreset: 'gaegu',
      accentColor: '#fb923c',
    },
    cinemaDesign: {
      template: 'clean-lookbook',
      subtitleStyle: 'editorial',
      subtitleAnim: 'fade-up',
      transitionStyle: 'none',
      fontPreset: 'gowun-dodum',
      accentColor: '#f5d08a',
    },
    bgm: { story: 'pet-bouncy', review: 'cute-marimba', cinema: 'vlog-lofi' },
    bgmLabel: { story: '톡톡 피치카토', review: '귀여운 마림바', cinema: '잔잔한 힐링 Lo-Fi' },
    imageStyle: { story: 'cute-cartoon', review: '3d-pixar', cinema: 'realistic' },
    hashtags: '#반려동물 #고양이 #강아지 #집사일기 #힐링영상',
    ctaDefault: '귀여우면 좋아요 꾹 눌러주세요 🐾',
  },
  'beauty-ootd': {
    placeholder: '예: 가을 트렌치코트 꾸안꾸 코디 / 촉촉한 로즈 MLBB 립',
    defaultSubject: '데일리 무드 OOTD',
    defaultPoints: ['분위기를 살리는 한 끗 디테일', '어디서나 빛나는 데일리 핏'],
    storyName: '① 매거진 화보 스토리형',
    reviewName: '② 착용 아이템·꿀팁 요약형',
    cinemaName: '③ 럭셔리 런웨이 원테이크형',
    storyDesign: {
      template: 'beauty-editorial',
      subtitleStyle: 'editorial',
      subtitleAnim: 'fade-up',
      transitionStyle: 'fade',
      fontPreset: 'noto-serif',
      accentColor: '#f3b7c8',
    },
    reviewDesign: {
      template: 'clean-lookbook',
      subtitleStyle: 'glass-pill',
      subtitleAnim: 'pop',
      transitionStyle: 'whip-blur',
      fontPreset: 'modern-trend',
      accentColor: '#e7c268',
    },
    cinemaDesign: {
      template: 'luxury-dark',
      subtitleStyle: 'cinema-box',
      subtitleAnim: 'fade-up',
      transitionStyle: 'none',
      fontPreset: 'ibm-plex',
      accentColor: '#f4d37d',
    },
    bgm: { story: 'lookbook', review: 'info-clean', cinema: 'chanel-minimal' },
    bgmLabel: { story: '뷰티 신스 그루브', review: '세련 미니멀 비트', cinema: '럭셔리 피아노' },
    imageStyle: { story: 'realistic', review: 'realistic', cinema: 'cinematic' },
    hashtags: '#OOTD #데일리룩 #뷰티릴스 #코디추천 #GRWM',
    ctaDefault: '궁금한 아이템은 댓글로 남겨주세요 ✨',
  },
  'info-review': {
    placeholder: '예: 아이폰 배터리 오래 쓰는 설정 3가지 / 가성비 자취템 비교',
    defaultSubject: '핵심 꿀팁 가이드',
    defaultPoints: ['모르면 손해 보는 핵심 포인트', '바로 따라 하는 실전 꿀팁'],
    storyName: '① 공감 도입 스토리 리뷰형',
    reviewName: '② 3초 훅·팩트체크 요약형',
    cinemaName: '③ 깔끔한 다큐 원테이크형',
    storyDesign: {
      template: 'edu-pro',
      subtitleStyle: 'glass-pill',
      subtitleAnim: 'fade-up',
      transitionStyle: 'fade',
      fontPreset: 'noto-sans',
      accentColor: '#38bdf8',
    },
    reviewDesign: {
      template: 'review-fact',
      subtitleStyle: 'neon-bar',
      subtitleAnim: 'pop',
      transitionStyle: 'whip-blur',
      fontPreset: 'modern-trend',
      accentColor: '#38bdf8',
    },
    cinemaDesign: {
      template: 'longform-docu',
      subtitleStyle: 'cinema-box',
      subtitleAnim: 'fade-up',
      transitionStyle: 'none',
      fontPreset: 'ibm-plex',
      accentColor: '#93c5fd',
    },
    bgm: { story: 'vlog-lofi', review: 'info-clean', cinema: 'chanel-minimal' },
    bgmLabel: { story: '차분한 배경 Lo-Fi', review: '깔끔 정보 비트', cinema: '모던 미니멀 피아노' },
    imageStyle: { story: 'realistic', review: 'realistic', cinema: 'cinematic' },
    hashtags: '#생활꿀팁 #솔직리뷰 #내돈내산 #정보공유 #저장필수',
    ctaDefault: '나중에 꺼내 보려면 저장해 두세요 📌',
  },
  'fitness-diet': {
    placeholder: '예: 하루 5분 복근 홈트 루틴 / 닭가슴살 포케 5분 식단',
    defaultSubject: '데일리 오운완 루틴',
    defaultPoints: ['부담 없이 시작하는 핵심 루틴', '꾸준함이 만드는 확실한 변화'],
    storyName: '① 상쾌한 모닝 루틴 스토리형',
    reviewName: '② 핵심 동작·식단 3분 요약형',
    cinemaName: '③ 하이엔드 스포츠 원테이크형',
    storyDesign: {
      template: 'clean-lookbook',
      subtitleStyle: 'glass-pill',
      subtitleAnim: 'fade-up',
      transitionStyle: 'fade',
      fontPreset: 'modern-trend',
      accentColor: '#a3e635',
    },
    reviewDesign: {
      template: 'dynamic-sport',
      subtitleStyle: 'bold-stroke',
      subtitleAnim: 'pop',
      transitionStyle: 'whip-blur',
      fontPreset: 'sport-impact',
      accentColor: '#a3e635',
    },
    cinemaDesign: {
      template: 'luxury-dark',
      subtitleStyle: 'cinema-box',
      subtitleAnim: 'fade-up',
      transitionStyle: 'none',
      fontPreset: 'bold-poster',
      accentColor: '#d4af37',
    },
    bgm: { story: 'info-clean', review: 'energy', cinema: 'nike-dark' },
    bgmLabel: { story: '모던 리듬 비트', review: '에너지 운동 비트', cinema: '다크 시네마 펄스' },
    imageStyle: { story: 'realistic', review: 'realistic', cinema: 'cinematic' },
    hashtags: '#오운완 #홈트 #다이어트식단 #운동루틴 #헬스릴스',
    ctaDefault: '저장하고 오늘 바로 따라 해보세요 🔥',
  },
  'commerce-ad': {
    placeholder: '예: 초경량 스텐 텀블러 500ml 29,000원 / 무선 마사지기 특가',
    defaultSubject: '프리미엄 추천 제품',
    defaultPoints: ['실물이 더 돋보이는 디테일', '매일 손이 가는 실용성'],
    storyName: '① 라이프스타일 감성 스토리형',
    reviewName: '② 특장점·가격 구매전환 리뷰형',
    cinemaName: '③ 명품 CF 360° 원테이크형',
    storyDesign: {
      template: 'clean-lookbook',
      subtitleStyle: 'editorial',
      subtitleAnim: 'fade-up',
      transitionStyle: 'fade',
      fontPreset: 'modern-trend',
      accentColor: '#f5d08a',
    },
    reviewDesign: {
      template: 'flash-promo',
      subtitleStyle: 'bold-stroke',
      subtitleAnim: 'pop',
      transitionStyle: 'whip-blur',
      fontPreset: 'bold-poster',
      accentColor: '#e7c268',
    },
    cinemaDesign: {
      template: 'luxury-dark',
      subtitleStyle: 'cinema-box',
      subtitleAnim: 'fade-up',
      transitionStyle: 'none',
      fontPreset: 'noto-serif',
      accentColor: '#d4af37',
    },
    bgm: { story: 'lookbook', review: 'info-clean', cinema: 'luxury' },
    bgmLabel: { story: '세련된 룩북 그루브', review: '깔끔 쇼핑 리뷰 비트', cinema: '다크 럭셔리 CF' },
    imageStyle: { story: 'realistic', review: 'realistic', cinema: 'cinematic' },
    hashtags: '#인생템 #내돈내산 #제품추천 #신상리뷰 #특가추천',
    ctaDefault: '프로필 링크에서 지금 바로 확인하세요 👉',
  },
  'longform-youtube': {
    placeholder: '예: 교토 3박 4일 감성 여행 풀 브이로그 / 자취생 주말 집밥',
    defaultSubject: '16:9 풀 브이로그',
    defaultPoints: ['이야기가 시작되는 첫 장면', '가장 기억에 남는 하이라이트'],
    storyName: '① 서사형 감성 다큐 브이로그',
    reviewName: '② 챕터별 핵심 요약 롱폼형',
    cinemaName: '③ 와이드 극장판 시네마 원테이크형',
    storyDesign: {
      template: 'longform-docu',
      subtitleStyle: 'cinema-box',
      subtitleAnim: 'fade-up',
      transitionStyle: 'fade',
      fontPreset: 'gowun-dodum',
      accentColor: '#f5d08a',
    },
    reviewDesign: {
      template: 'edu-pro',
      subtitleStyle: 'neon-bar',
      subtitleAnim: 'fade-up',
      transitionStyle: 'fade',
      fontPreset: 'noto-sans',
      accentColor: '#60a5fa',
    },
    cinemaDesign: {
      template: 'cinema-film',
      subtitleStyle: 'editorial',
      subtitleAnim: 'fade-up',
      transitionStyle: 'none',
      fontPreset: 'gowun-batang',
      accentColor: '#e7c268',
    },
    bgm: { story: 'vlog-lofi', review: 'info-clean', cinema: 'chanel-minimal' },
    bgmLabel: { story: '여유로운 브이로그 Lo-Fi', review: '깔끔한 내레이션 비트', cinema: '시네마 피아노' },
    imageStyle: { story: 'realistic', review: 'realistic', cinema: 'cinematic' },
    hashtags: '#유튜브브이로그 #롱폼영상 #일상브이로그 #여행기록',
    ctaDefault: '끝까지 시청해 주셔서 감사합니다 ✨',
  },
};

const ENV_KEYWORD_DICT = [
  [/바다|해변|오션뷰|해수욕장/, 'ocean beach view', '바다 풍경'],
  [/노을|선셋|일몰|석양/, 'golden sunset sky', '노을 빛결'],
  [/제주/, 'Jeju island coastal scenery', '제주 감성'],
  [/발리|리조트|풀빌라/, 'tropical resort poolside', '리조트 무드'],
  [/교토|일본|도쿄|오사카/, 'Japanese street atmosphere', '감성 거리'],
  [/카페|커피|라떼|아메리카노/, 'artisan cafe table with coffee', '카페 무드'],
  [/크루아상|소금빵|케이크|디저트|빵/, 'fresh artisan bakery pastry', '베이커리 디테일'],
  [/맛집|파스타|고기|스테이크|라멘|식당/, 'appetizing freshly plated dish', '미식 비주얼'],
  [/아기|아가|걸음마|돌|개월|유아/, 'adorable smiling baby', '사랑스러운 아기'],
  [/고양이|냥이|치즈냥|아기고양이/, 'charming expressive cat', '귀여운 고양이'],
  [/강아지|댕댕이|푸들|말티즈|산책/, 'fluffy happy dog', '사랑스러운 강아지'],
  [/립|틴트|쿠션|화장품|세럼|스킨케어/, 'luxury beauty cosmetic texture', '뷰티 글로우'],
  [/코트|니트|원피스|데일리룩|코디|패션|OOTD/i, 'stylish Korean daily fashion outfit', '데일리 코디'],
  [/텀블러|보냉|보온|머그/, 'sleek insulated stainless tumbler', '텀블러 디테일'],
  [/가방|백팩|토트백/, 'minimalist everyday bag', '가방 실루엣'],
  [/청소기|가전|마사지기|가습기|조명|아이폰|노트북/, 'modern sleek lifestyle gadget', '스마트 제품 디테일'],
  [/운동|홈트|헬스|복근|러닝|요가|필라테스/, 'authentic fitness training atmosphere', '다이나믹 운동'],
  [/샐러드|식단|포케|단백질/, 'fresh colorful healthy meal bowl', '헬시 식단'],
  [/공원|산책|봄꽃|벚꽃|숲|캠핑/, 'sunlit natural park greenery', '자연 야외 풍경'],
];

/**
 * Analyzes an image element locally on a 32x32 offscreen canvas (zero API key required).
 * Returns brightness, warmth, saturation, white-background detection, dominant color, and suggested grade.
 */
export function analyzeCaptureImageLocal(img, width = 0, height = 0) {
  const w = width || img?.naturalWidth || 1080;
  const h = height || img?.naturalHeight || 1920;
  const aspectKo = h > w * 1.1 ? '세로 9:16' : w > h * 1.1 ? '가로 16:9' : '정사각 1:1';

  let avgLum = 135;
  let avgWarm = 6;
  let avgSat = 0.25;
  let brightRatio = 0.12;
  let darkRatio = 0.1;
  let edgeScore = 10;
  let rAvg = 135;
  let gAvg = 132;
  let bAvg = 128;

  try {
    if (img && img.complete && img.naturalWidth > 0) {
      const size = 32;
      const cv = document.createElement('canvas');
      cv.width = size;
      cv.height = size;
      const ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, size, size);
      const data = ctx.getImageData(0, 0, size, size).data;

      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let lumSum = 0;
      let satSum = 0;
      let brightCnt = 0;
      let pureWhiteCnt = 0;
      let borderWhiteCnt = 0;
      let borderTotal = 0;
      let darkCnt = 0;
      let edgeSum = 0;
      let sharpEdgeCnt = 0;
      let edgeCnt = 0;
      const total = size * size;

      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const i = (y * size + x) * 4;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          rSum += r;
          gSum += g;
          bSum += b;
          lumSum += lum;
          satSum += max === 0 ? 0 : (max - min) / max;
          if (lum >= 232) brightCnt++;
          if (r >= 238 && g >= 238 && b >= 238) pureWhiteCnt++;
          if (lum <= 48) darkCnt++;
          if (x === 0 || x === size - 1 || y === 0 || y === size - 1) {
            borderTotal++;
            if (r >= 236 && g >= 236 && b >= 236) borderWhiteCnt++;
          }
          if (x > 0) {
            const pi = i - 4;
            const pLum = 0.299 * data[pi] + 0.587 * data[pi + 1] + 0.114 * data[pi + 2];
            const diff = Math.abs(lum - pLum);
            edgeSum += diff;
            if (diff >= 50) sharpEdgeCnt++;
            edgeCnt++;
          }
          if (y > 0) {
            const ui = ((y - 1) * size + x) * 4;
            const uLum = 0.299 * data[ui] + 0.587 * data[ui + 1] + 0.114 * data[ui + 2];
            const diff = Math.abs(lum - uLum);
            edgeSum += diff;
            if (diff >= 50) sharpEdgeCnt++;
            edgeCnt++;
          }
        }
      }

      rAvg = rSum / total;
      gAvg = gSum / total;
      bAvg = bSum / total;
      avgLum = lumSum / total;
      avgWarm = rAvg - bAvg;
      avgSat = satSum / total;
      brightRatio = brightCnt / total;
      darkRatio = darkCnt / total;
      edgeScore = edgeCnt > 0 ? edgeSum / edgeCnt : 10;
      const pureWhiteRatio = pureWhiteCnt / total;
      const borderWhiteRatio = borderTotal > 0 ? borderWhiteCnt / borderTotal : 0;
      const sharpEdgeRatio = edgeCnt > 0 ? sharpEdgeCnt / edgeCnt : 0;
      var catalogDetected =
        (pureWhiteRatio >= 0.32 && borderWhiteRatio >= 0.42 && sharpEdgeRatio >= 0.018) ||
        (brightRatio > 0.45 && edgeScore > 14);
    }
  } catch {
    // Keep safe defaults if canvas read is restricted
  }

  const isCatalogLike = Boolean(typeof catalogDetected !== 'undefined' && catalogDetected);
  let toneKo = '자연스러운 균형 톤';
  let toneEn = 'balanced natural daylight lighting';
  let suggestedColorGrade = 'original';
  let suggestedGradeStrength = 70;

  if (isCatalogLike) {
    toneKo = '깔끔한 화이트 · 상세 캡처 톤';
    toneEn = 'clean bright studio white atmosphere with crisp subject clarity';
    suggestedColorGrade = 'high-contrast';
    suggestedGradeStrength = 45;
  } else if (avgLum > 168) {
    toneKo = avgWarm > 12 ? '화사한 따뜻한 햇살 톤' : '맑고 밝은 데이라이트 톤';
    toneEn = avgWarm > 12 ? 'bright warm golden sunlight and airy highlights' : 'bright crisp natural daylight';
    suggestedColorGrade = avgWarm > 12 ? 'gold-warm' : 'original';
    suggestedGradeStrength = 55;
  } else if (avgLum < 86 || darkRatio > 0.45) {
    toneKo = avgWarm > 10 ? '깊은 골든 야경 · 럭셔리 무드' : '시네마틱 다크 무드';
    toneEn = avgWarm > 10 ? 'moody warm low-key golden lighting' : 'cinematic low-key studio lighting with subtle highlights';
    suggestedColorGrade = 'cinema-dark';
    suggestedGradeStrength = 65;
  } else if (avgWarm > 16) {
    toneKo = '포근한 골든 웜 감성 톤';
    toneEn = 'cozy warm golden-hour atmosphere with gentle soft shadows';
    suggestedColorGrade = 'gold-warm';
    suggestedGradeStrength = 60;
  } else if (avgWarm < -14) {
    toneKo = '청량하고 시원한 쿨 톤';
    toneEn = 'cool fresh clear atmosphere with clean modern highlights';
    suggestedColorGrade = 'cool-metal';
    suggestedGradeStrength = 55;
  } else if (avgSat > 0.38) {
    toneKo = '생동감 있는 선명한 컬러';
    toneEn = 'vibrant lively color palette and rich tactile details';
    suggestedColorGrade = 'high-contrast';
    suggestedGradeStrength = 55;
  }

  let dominantColorKo = '뉴트럴 톤';
  let dominantColorEn = 'natural balanced tones';
  if (avgSat < 0.13) {
    dominantColorKo = avgLum > 160 ? '화이트·아이보리 계열' : avgLum < 80 ? '블랙·차콜 계열' : '모던 그레이 계열';
    dominantColorEn = avgLum > 160 ? 'clean ivory and off-white palette' : avgLum < 80 ? 'deep charcoal obsidian palette' : 'refined neutral monochrome';
  } else if (rAvg > bAvg + 18 && gAvg >= bAvg) {
    dominantColorKo = rAvg - gAvg > 35 ? '코랄·웜 레드 계열' : '골드·따뜻한 앰버 계열';
    dominantColorEn = rAvg - gAvg > 35 ? 'warm coral and rosy tones' : 'warm golden amber palette';
  } else if (gAvg > rAvg + 10 && gAvg > bAvg + 8) {
    dominantColorKo = '그린·내추럴 포레스트 계열';
    dominantColorEn = 'fresh natural greenery palette';
  } else if (bAvg > rAvg + 14) {
    dominantColorKo = '스카이·쿨 블루 계열';
    dominantColorEn = 'crisp ocean blue and cool slate palette';
  } else if (rAvg > gAvg + 12 && bAvg > gAvg + 4) {
    dominantColorKo = '로즈·라벤더 계열';
    dominantColorEn = 'soft rose and pastel violet tones';
  }

  return {
    width: w,
    height: h,
    aspectKo,
    avgLum: Math.round(avgLum),
    avgWarm: Math.round(avgWarm),
    avgSat: Number(avgSat.toFixed(2)),
    isCatalogLike,
    toneKo,
    toneEn,
    dominantColorKo,
    dominantColorEn,
    suggestedColorGrade,
    suggestedGradeStrength,
  };
}

/**
 * Extracts clean title, prices, feature chips, and English visual clues from a short Korean 1-line note.
 */
export function parseCaptureNoteKeywords(noteText = '', topicId = 'travel-vlog') {
  const raw = String(noteText || '').trim();
  const profile = TOPIC_CAPTURE_PROFILES[topicId] || TOPIC_CAPTURE_PROFILES['travel-vlog'];

  const priceMatches = raw.match(/\d{1,3}(?:,\d{3})+원|\d+원/g) || [];
  const discountMatch = raw.match(/(\d{1,2})%\s*(?:할인|특가|세일)?/);
  let salePrice = '';
  let originalPrice = '';
  if (priceMatches.length >= 2) {
    originalPrice = priceMatches[0].replace(/원/g, '');
    salePrice = priceMatches[1].replace(/원/g, '');
  } else if (priceMatches.length === 1) {
    salePrice = priceMatches[0].replace(/원/g, '');
  }

  // Strip price/discount tokens to leave a crisp Korean subject title
  const strippedTitle = raw
    .replace(/\d{1,3}(?:,\d{3})+원|\d+원/g, '')
    .replace(/\d{1,2}%\s*(?:할인|특가|세일)?/g, '')
    .replace(/[()[\]]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const segments = strippedTitle
    .split(/(?:(?<!\d),|,(?!\d)|[/|·])+/)
    .map((s) => s.trim())
    .filter(Boolean);

  let cleanSubject = segments[0] || strippedTitle || profile.defaultSubject;
  if (cleanSubject.length > 22) {
    const cut = cleanSubject.slice(0, 22);
    const lastSpace = cut.lastIndexOf(' ');
    cleanSubject = (lastSpace >= 6 ? cut.slice(0, lastSpace) : cut).trim();
  }

  const featureParts = segments.length > 1 ? segments.slice(1, 4) : [];

  let productCategory = 'general';
  if (/텀블러|머그|보온|보냉|주방|냄비|프라이팬|인테리어|리빙|수납|그릇|접시|가구/.test(raw)) {
    productCategory = 'living';
  } else if (/립|틴트|쿠션|화장품|세럼|스킨케어|선크림|코트|니트|원피스|데일리룩|가방|패션|향수/.test(raw)) {
    productCategory = 'beauty';
  } else if (/커피|라떼|소금빵|크루아상|디저트|맛집|식품|간식|샐러드|포케|음식/.test(raw)) {
    productCategory = 'food';
  } else if (/러닝화|운동화|조깅|마라톤/.test(raw)) {
    productCategory = 'running';
  } else if (/축구|풋살/.test(raw)) {
    productCategory = 'soccer';
  } else if (/배드민턴|테니스|라켓/.test(raw)) {
    productCategory = 'racket';
  } else if (/캠핑|등산|아웃도어|텐트/.test(raw)) {
    productCategory = 'outdoor';
  } else if (/헬스|덤벨|바벨|홈트|요가|필라테스|근력/.test(raw)) {
    productCategory = 'fitness';
  }

  const enHints = [];
  const koHints = [];
  for (const [regex, enCue, koCue] of ENV_KEYWORD_DICT) {
    if (regex.test(raw)) {
      if (!enHints.includes(enCue)) enHints.push(enCue);
      if (!koHints.includes(koCue)) koHints.push(koCue);
    }
  }

  // Gentle topic suggestion if user's text clearly points to another category
  let suggestedTopicId = null;
  if (topicId !== 'food-cafe' && /맛집|카페|라떼|소금빵|크루아상|디저트|파스타|레시피/.test(raw) && !/원|특가|할인|판매/.test(raw)) {
    suggestedTopicId = 'food-cafe';
  } else if (topicId !== 'pet-animal' && /고양이|치즈냥|강아지|댕댕이|반려견|반려묘/.test(raw) && !/원|특가|할인/.test(raw)) {
    suggestedTopicId = 'pet-animal';
  } else if (topicId !== 'commerce-ad' && (priceMatches.length > 0 || /특가|할인|구매|배송|가성비\s*제품|텀블러|마사지기/.test(raw))) {
    suggestedTopicId = 'commerce-ad';
  }

  return {
    raw,
    cleanSubject,
    featureParts,
    productCategory,
    originalPrice,
    salePrice,
    discountText: discountMatch ? discountMatch[0] : '',
    enHints: enHints.slice(0, 4),
    koHints: koHints.slice(0, 4),
    suggestedTopicId,
  };
}

export function getCapturePlaceholderForTopic(topicId) {
  return (TOPIC_CAPTURE_PROFILES[topicId] || TOPIC_CAPTURE_PROFILES['travel-vlog']).placeholder;
}

/**
 * Generates 3 tailored image + Flow video + subtitle + BGM concepts (0ms offline, optional Vision merge).
 */
export function buildCaptureConceptRecommendations({
  topicId = 'travel-vlog',
  noteText = '',
  analysis = null,
  visionData = null,
  aspectRatio = '9:16',
} = {}) {
  const profile = TOPIC_CAPTURE_PROFILES[topicId] || TOPIC_CAPTURE_PROFILES['travel-vlog'];
  const topic = getTopicById(topicId);
  const effectiveNote = [noteText, visionData?.detectedTextKo].filter(Boolean).join(' · ').trim();
  const parsed = parseCaptureNoteKeywords(effectiveNote || visionData?.subjectKo || '', topicId);

  const subject = (visionData?.subjectKo || parsed.cleanSubject || profile.defaultSubject).trim();
  const toneKo = analysis?.toneKo || '자연스러운 균형 톤';
  const colorKo = analysis?.dominantColorKo || '자연 뉴트럴 톤';
  const toneEn = analysis?.toneEn || 'natural balanced daylight';
  const colorEn = analysis?.dominantColorEn || 'cozy natural color palette';
  const visualCuesEn = [
    visionData?.subjectEn,
    ...(parsed.enHints || []),
    toneEn,
    colorEn,
  ]
    .filter(Boolean)
    .join(', ');

  const feats = [
    ...(Array.isArray(visionData?.keyPointsKo) ? visionData.keyPointsKo : []),
    ...parsed.featureParts,
  ]
    .map((s) => String(s || '').trim())
    .filter(Boolean);

  const topicFallbackPoints = profile.defaultPoints || ['눈길 사로잡는 첫 인상', '가까이서 볼수록 좋은 디테일'];
  const hintPoint1 = parsed.koHints.length >= 2
    ? `${parsed.koHints[0]} · ${parsed.koHints[1]}`
    : parsed.koHints[0]
    ? `${parsed.koHints[0]} 돋보이는 포인트`
    : topicFallbackPoints[0];
  const hintPoint2 = parsed.koHints[2]
    ? `${parsed.koHints[2]} 매력까지`
    : topicFallbackPoints[1];

  const f1 = feats[0] || hintPoint1;
  const f2 = feats[1] || hintPoint2;
  const priceLine = parsed.salePrice
    ? parsed.originalPrice
      ? `정가 ${parsed.originalPrice}원 → ${parsed.salePrice}원`
      : `${parsed.salePrice}원`
    : parsed.discountText || '';

  const ratioLabel = aspectRatio || '9:16';
  const buildImagePack = (styleDescKo, angleCueKo) =>
    [
      `아래 화면 캡처 분위기와 설명을 바탕으로 ${ratioLabel} 숏폼 이미지 4장을 1장씩 생성해줘. (글자·로고·워터마크 절대 금지)`,
      `- 주제/대상: ${subject}${parsed.raw ? ` (${parsed.raw})` : ''}`,
      `- 캡처 색감/분위기: ${toneKo} · ${colorKo}`,
      `- 스타일 지시: ${styleDescKo}`,
      `- 구도 가이드: ${angleCueKo}`,
      `- 35mm 자연 실사: 과도한 8K 광택·플라스틱 질감 금지, 실제 카메라로 찍은 듯 자연스러운 빛결과 질감으로 표현해줘.`,
    ].join('\n');

  const buildFlowPrompt = (labelKo, motionEn, cameraEn) =>
    [
      `[Google Flow · ${labelKo} (${ratioLabel}) · ${topic.name} · ${subject}]`,
      `Start seamlessly from the uploaded reference frame (${visualCuesEn}).`,
      `Motion: ${motionEn}.`,
      `Camera: ${cameraEn}.`,
      `Realism: ${ANTI_AI_35MM_RULE_EN}`,
      `Preserve original subject shape, identity and colors 100% faithfully. Single smooth continuous shot.`,
    ].join('\n');

  const uniqueFeats = [...new Set([parsed.raw, ...feats].map((s) => String(s || '').trim()).filter(Boolean))];
  const baseFeaturesText = uniqueFeats.slice(0, 3).join(', ') || f1;
  const ctaText = profile.ctaDefault;
  const captionTitle = `${subject}${priceLine ? ` (${priceLine})` : ''}`;
  const extraImageTag =
    parsed.raw && parsed.raw !== subject && !parsed.raw.startsWith(subject)
      ? parsed.raw
      : parsed.koHints.slice(0, 2).join(' · ') || topic.shortName;

  const concept1 = {
    id: 'story',
    badgeLabel: '1안 · 감성 스토리',
    title: profile.storyName,
    desc: `${toneKo}(${colorKo})에 맞춰 [${subject}]의 분위기와 스토리를 따뜻하게 풀어내는 추천안`,
    metaPills: [`BGM: ${profile.bgmLabel.story}`, `톤: ${toneKo.split(' ')[0]}`, '감성 자막'],
    imageStyle: profile.imageStyle.story,
    imageConceptKo: `${subject}, ${toneKo} · ${colorKo} 분위기의 감성 스토리 장면 (${extraImageTag})`,
    imagePromptFull: buildImagePack(
      '감성 스토리텔링 톤 — 첫 컷부터 시선을 끄는 자연광 오프닝과 주인공/소재가 따뜻하게 어우러진 4컷',
      '1컷 오프닝 전경 → 2컷 주인공 행동·디테일 → 3컷 감성 클로즈업 → 4컷 여운 남는 엔딩'
    ),
    flowWishKo: `${toneKo} 분위기 살려 부드럽게 줌인, 자연스러운 바람·햇살 빛결`,
    flowPromptFull: buildFlowPrompt(
      '감성 스토리형',
      `subtle organic ambient motion, warm natural light drifting softly across ${parsed.enHints[0] || 'the main subject'}`,
      'gentle slow cinematic dolly-in keeping the original framing calm and steady'
    ),
    designPatch: {
      ...profile.storyDesign,
      colorGrade: analysis?.suggestedColorGrade || 'gold-warm',
      colorGradeStrength: analysis?.suggestedGradeStrength ?? 60,
      subtitlePos: 'bottom',
      showSubtitles: true,
      subtitleBoxEnabled: false,
      showWatermark: false,
      showProgress: false,
      endBrandOnly: topic.isCommerce,
    },
    audioPatch: {
      bgmPreset: profile.bgm.story,
      bgmVolume: 34,
      keepClipAudio: true,
    },
    productPatch: {
      name: subject,
      category: parsed.productCategory || 'general',
      features: baseFeaturesText,
      cta: ctaText,
      originalPrice: parsed.originalPrice || '',
      salePrice: parsed.salePrice || '',
    },
    scenes: [
      { role: 'hook', badge: 'STORY 01', headline: `요즘 자꾸 생각나는\n[${subject}]`, subtext: `${toneKo} 그대로 담은 순간`, narration: `오늘은 보기만 해도 기분 좋아지는 ${subject} 이야기를 담아봤어요.`, motion: 'slow-dolly-in', sfx: 'none', duration: 2.6 },
      { role: 'feature', badge: 'MOOD', headline: `[${f1}]`, subtext: parsed.koHints[0] ? `${parsed.koHints[0]} 포인트` : '분위기가 다 했던 한 컷', narration: `${f1}. 이 순간이 정말 마음에 들었어요.`, motion: 'zoom-in', sfx: 'none', duration: 2.7 },
      { role: 'detail', badge: 'DETAIL', headline: `[${f2}]`, subtext: '가까이서 보면 더 예쁜 디테일', narration: `${f2}. 소소하지만 오래 기억에 남는 장면이에요.`, motion: 'pan-right', sfx: 'none', duration: 2.7 },
      { role: 'cta', badge: 'EPILOGUE', headline: ctaText, subtext: captionTitle, narration: `오늘의 기록도 소중하게 남겨둘게요.`, motion: 'zoom-out', sfx: 'none', duration: 2.5 },
    ],
    caption: `✨ ${captionTitle}\n\n• ${f1}\n• ${f2}\n\n${ctaText}`,
    hashtags: profile.hashtags,
  };

  const concept2 = {
    id: 'review',
    badgeLabel: '2안 · 핵심 요약',
    title: profile.reviewName,
    desc: `3초 훅과 핵심 포인트·장점${priceLine ? `(${priceLine})` : ''}을 또렷한 자막으로 정리하는 추천안`,
    metaPills: [`BGM: ${profile.bgmLabel.review}`, '또렷한 핵심 자막', '저장·공감 훅'],
    imageStyle: profile.imageStyle.review,
    imageConceptKo: `${subject} 핵심 포인트가 한눈에 또렷하게 보이는 깔끔한 리뷰·소개 컷 (${extraImageTag})`,
    imagePromptFull: buildImagePack(
      '또렷하고 깔끔한 실용 리뷰·정보 소개 톤 — 핵심 피사체가 정중앙에 선명하게 드러나는 구도',
      '1컷 시선 집중 메인 샷 → 2컷 핵심 특징 강조 컷 → 3컷 디테일/비교 컷 → 4컷 깔끔한 마무리 컷'
    ),
    flowWishKo: `핵심 대상이 또렷하게 보이도록 부드럽게 훑어주는 슬라이더 패닝`,
    flowPromptFull: buildFlowPrompt(
      '핵심 요약·리뷰형',
      `crisp clean focus on ${parsed.enHints[0] || 'the key subject'}, subtle realistic highlight shift with zero geometry distortion`,
      'smooth controlled horizontal showcase pan followed by gentle push-in'
    ),
    designPatch: {
      ...profile.reviewDesign,
      colorGrade: analysis?.isCatalogLike ? 'high-contrast' : 'original',
      colorGradeStrength: analysis?.isCatalogLike ? 50 : 80,
      subtitlePos: 'bottom',
      showSubtitles: true,
      subtitleBoxEnabled: false,
      showWatermark: false,
      showProgress: true,
      endBrandOnly: topic.isCommerce,
    },
    audioPatch: {
      bgmPreset: profile.bgm.review,
      bgmVolume: 30,
      keepClipAudio: true,
    },
    productPatch: {
      name: subject,
      category: parsed.productCategory || 'general',
      features: baseFeaturesText,
      cta: ctaText,
      originalPrice: parsed.originalPrice || '',
      salePrice: parsed.salePrice || '',
    },
    scenes: [
      { role: 'hook', badge: 'KEY PICK', headline: `딱 15초 핵심 정리\n[${subject}]`, subtext: priceLine || '꼭 확인해야 할 포인트만 모았어요', narration: `요즘 많이 찾는 ${subject}, 핵심만 빠르게 정리해 드릴게요.`, motion: 'punch', sfx: 'whoosh-fast', duration: 2.3 },
      { role: 'feature', badge: 'POINT 01', headline: `[${f1}]`, subtext: '가장 먼저 눈에 띄는 장점', narration: `첫 번째 포인트는 ${f1}입니다.`, motion: 'zoom-in', sfx: 'ding-chime', duration: 2.5 },
      { role: 'detail', badge: priceLine ? 'CHECK' : 'POINT 02', headline: priceLine ? `[${priceLine}]` : `[${f2}]`, subtext: priceLine ? f1 : '실사용에서 확실히 느껴지는 차이', narration: priceLine ? `${priceLine} 조건까지 깔끔하게 확인해 보세요.` : `두 번째, ${f2} 부분도 만족스러웠어요.`, motion: 'pan-left', sfx: 'pop-bubble', duration: 2.5 },
      { role: 'cta', badge: 'SAVE', headline: ctaText, subtext: subject, narration: `도움이 됐다면 저장해 두고 필요할 때 바로 꺼내 보세요!`, motion: 'zoom-out', sfx: 'sparkle-magic', duration: 2.4 },
    ],
    caption: `📌 ${captionTitle} 핵심 요약\n\n✔ ${f1}\n✔ ${f2}\n\n👉 ${ctaText}`,
    hashtags: `${profile.hashtags} #핵심요약 #솔직후기`,
  };

  const concept3 = {
    id: 'cinema',
    badgeLabel: '3안 · 시네마 원테이크',
    title: profile.cinemaName,
    desc: `35mm 영화 무드 + 끊김 없는 원테이크 무빙으로 고급 영상미를 극대화하는 추천안`,
    metaPills: [`BGM: ${profile.bgmLabel.cinema}`, '하드컷 · 35mm 무드', '원테이크 프롬프트'],
    imageStyle: profile.imageStyle.cinema,
    imageConceptKo: `${subject}, 35mm 시네마 필름 감성과 ${colorKo} 림라이트가 살아있는 영화 스틸컷`,
    imagePromptFull: buildImagePack(
      '하이엔드 35mm 시네마틱 필름 스틸 — 깊은 명암 대비, 자연스러운 아나모픽 보케, 고급스러운 여백',
      '1컷 와이드 오프닝 → 2컷 부드러운 30도 궤도 샷 → 3컷 질감 매크로 샷 → 4컷 여운 있는 풀백 엔딩'
    ),
    flowWishKo: `35mm 시네마 스테디캠으로 피사체 주변을 부드럽게 감싸 도는 원테이크 오빗`,
    flowPromptFull: buildFlowPrompt(
      '시네마 원테이크형',
      `refined 35mm cinematic lighting evolution, subtle natural micro-motion and atmospheric depth around ${parsed.enHints[0] || 'the subject'}`,
      'continuous silky Steadicam 35-degree orbital arc smoothly transitioning into slow backward pull-out'
    ),
    designPatch: {
      ...profile.cinemaDesign,
      colorGrade: analysis?.avgLum < 105 ? 'cinema-dark' : analysis?.suggestedColorGrade || 'gold-warm',
      colorGradeStrength: 65,
      subtitlePos: 'bottom',
      showSubtitles: true,
      subtitleBoxEnabled: false,
      showWatermark: false,
      showProgress: false,
      endBrandOnly: false,
    },
    audioPatch: {
      bgmPreset: profile.bgm.cinema,
      bgmVolume: 42,
      keepClipAudio: false,
    },
    productPatch: {
      name: subject,
      category: parsed.productCategory || 'general',
      features: baseFeaturesText,
      cta: ctaText,
      originalPrice: parsed.originalPrice || '',
      salePrice: parsed.salePrice || '',
    },
    scenes: [
      { role: 'hook', badge: 'SCENE 01', headline: `[${subject}]`, subtext: '35mm 필름 무드로 담아낸 시선', narration: '', motion: 'slow-dolly-in', sfx: 'none', duration: 2.8 },
      { role: 'feature', badge: 'SCENE 02', headline: f1, subtext: colorKo, narration: '', motion: 'luxury-reveal', sfx: 'none', duration: 2.8 },
      { role: 'detail', badge: 'SCENE 03', headline: f2, subtext: '흔들림 없는 한 컷의 몰입감', narration: '', motion: 'pan-right', sfx: 'none', duration: 2.7 },
      { role: 'cta', badge: 'FINALE', headline: ctaText, subtext: subject, narration: '', motion: 'zoom-out', sfx: 'none', duration: 2.7 },
    ],
    caption: `🎞️ ${subject} — Cinema One-Take\n\n${f1}\n\n${ctaText}`,
    hashtags: `${profile.hashtags} #시네마틱 #원테이크 #감성필름`,
  };

  return {
    analysis: analysis || {
      toneKo,
      dominantColorKo: colorKo,
      aspectKo: ratioLabel,
      isCatalogLike: false,
    },
    parsed,
    concepts: [concept1, concept2, concept3],
    usedVision: Boolean(visionData),
  };
}

/**
 * Optional Gemini Vision call (only runs when user has configured a Gemini API key).
 * Extracts visible text, prices, and subjects inside the screenshot for ultra-precise concepts.
 */
export async function analyzeCaptureWithGeminiVision({
  apiKey = '',
  model = 'gemini-2.5-flash',
  dataUrl = '',
  topicName = '',
  noteText = '',
} = {}) {
  const key = String(apiKey || '').trim();
  const match = String(dataUrl || '').match(/^data:(image\/[\w+.-]+);base64,(.+)$/);
  if (!key || !match) return null;

  const targetModel = /^gemini-(2\.5|3\.|4)/.test(model) ? model : 'gemini-2.5-flash';
  const candidateModels = [...new Set([targetModel, 'gemini-2.5-flash'])];

  const prompt = `당신은 한국 최정상 숏폼(릴스/쇼츠) 디렉터입니다.
첨부된 화면 캡처 이미지와 사용자의 한 줄 설명을 보고, 이미지 속 사물·분위기·텍스트(상품명/장소명/가격 등)를 정확히 읽어 JSON으로 반환하세요.
- 선택된 주제: ${topicName || '일반'}
- 사용자 한 줄 설명: ${noteText || '(없음 — 화면 이미지에서 직접 파악하세요)'}

오직 순수 JSON만 출력하세요:
{
  "subjectKo": "화면 속 핵심 대상/장소/제품명 (16자 이내 깔끔한 한국어)",
  "subjectEn": "concise English visual description of what is actually in the screenshot (max 12 words)",
  "detectedTextKo": "화면에서 읽힌 가격·핵심 텍스트 요약 (없으면 빈문자열)",
  "keyPointsKo": ["시각적/내용 핵심 포인트 1 (18자 이내)", "핵심 포인트 2 (18자 이내)"]
}`;

  for (const m of candidateModels) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inlineData: { mimeType: match[1], data: match[2] } },
              ],
            },
          ],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.3 },
        }),
      });
      if (!res.ok) continue;
      const payload = await res.json();
      const raw = payload?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const cleaned = raw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '').trim();
      const first = cleaned.indexOf('{');
      const last = cleaned.lastIndexOf('}');
      if (first === -1 || last === -1) continue;
      const parsed = JSON.parse(cleaned.slice(first, last + 1));
      if (parsed && (parsed.subjectKo || parsed.subjectEn)) {
        return {
          subjectKo: String(parsed.subjectKo || '').trim(),
          subjectEn: String(parsed.subjectEn || '').trim(),
          detectedTextKo: String(parsed.detectedTextKo || '').trim(),
          keyPointsKo: Array.isArray(parsed.keyPointsKo) ? parsed.keyPointsKo.slice(0, 3) : [],
          modelUsed: m,
        };
      }
    } catch {
      // Try next fallback model
    }
  }
  return null;
}
