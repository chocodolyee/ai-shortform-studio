// Commercial License Engine — Free ↔ PRO / TEAM / BIZ / MON Verification (Serverless 0-Cost Edition)

const LICENSE_STORAGE_KEY = 'ai_shortform_studio_pro_license_v1';
const LEGACY_LICENSE_KEYS = [
  'chalkip_pro_license_permanent_v1',
  'donghwa_reels_pro_license_v1',
  'chalkip_account_profile_v1',
];
const LICENSE_COOKIE_NAME = 'chalkip_pro_lic';
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const SIG_SALT = 'AISP_2026_ATELIER_PRO_V1_9F4C';

export const FREE_TEMPLATES = new Set([
  'none',
  'youtube-vlog',
  'cinema-film',
  'clean-lookbook',
  'food-menu',
  'cute-diary',
  'pet-bubble',
  'longform-docu',
  'luxury-dark',
  'dynamic-sport',
  'flash-promo',
]);
export const FREE_THUMB_THEMES = new Set(['youtube-impact', 'commerce-sale', 'vlog-lookbook']);

function computeChecksum4(payload) {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  const str = `${SIG_SALT}::${payload.toUpperCase()}`;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c + i * 31), 0x85ebca6b) >>> 0;
    h2 ^= h2 >>> 13;
  }
  const combined = ((h1 ^ (h2 >>> 3)) >>> 0);
  let out = '';
  let n = combined;
  for (let i = 0; i < 4; i++) {
    out += ALPHABET[n % ALPHABET.length];
    n = Math.floor(n / ALPHABET.length) ^ ((h2 >>> (i * 5)) & 31);
    n = Math.abs(n);
  }
  return out;
}

export function validateLicenseKey(rawKey) {
  const cleaned = String(rawKey || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
  const parts = cleaned.split('-');
  if (parts.length !== 4) {
    return { valid: false, reason: '형식이 올바르지 않습니다. (예: PRO-XXXX-XXXX-XXXX)' };
  }
  const [prefix, seg1, seg2, sig] = parts;
  const planMap = {
    PRO: { plan: 'PRO', label: '👑 평생 소장 PRO' },
    TEAM: { plan: 'TEAM', label: '🏢 사내·팀 PRO' },
    BIZ: { plan: 'BIZ', label: '💼 비즈니스 PRO' },
    MON: { plan: 'MON', label: '📅 월간 구독 PRO' },
  };
  if (!planMap[prefix]) {
    return { valid: false, reason: '지원하지 않는 라이선스 접두어입니다.' };
  }
  if (!/^[0-9A-Z]{4}$/.test(seg1) || !/^[0-9A-Z]{4}$/.test(seg2) || !/^[0-9A-Z]{4}$/.test(sig)) {
    return { valid: false, reason: '라이선스 키는 영문 대문자·숫자 4자리씩 입력해 주세요.' };
  }
  const expected = computeChecksum4(`${prefix}-${seg1}-${seg2}`);
  if (sig !== expected) {
    return { valid: false, reason: '유효하지 않은 라이선스 키입니다. 오타가 없는지 확인해 주세요.' };
  }

  let expiresLabel = '평생 이용';
  if (prefix === 'MON') {
    // seg1 encodes YYMM using digits (e.g. 2612 -> 2026-12)
    const yy = Number(seg1.slice(0, 2));
    const mm = Number(seg1.slice(2, 4));
    if (!Number.isFinite(yy) || !Number.isFinite(mm) || mm < 1 || mm > 12) {
      return { valid: false, reason: '월간 키 만료 정보 오류' };
    }
    const now = new Date();
    const expYear = 2000 + yy;
    const expEnd = new Date(expYear, mm, 0, 23, 59, 59);
    if (now > expEnd) {
      return { valid: false, expired: true, reason: `월간 구독이 만료되었습니다 (${expYear}년 ${mm}월 만료).` };
    }
    expiresLabel = `${expYear}.${String(mm).padStart(2, '0')} 까지`;
  }

  return {
    valid: true,
    key: cleaned,
    plan: planMap[prefix].plan,
    label: planMap[prefix].label,
    expiresLabel,
  };
}

function readCookieLicense() {
  if (typeof document === 'undefined') return '';
  const m = document.cookie.match(new RegExp(`(?:^|;\\s*)${LICENSE_COOKIE_NAME}=([^;]+)`));
  return m ? decodeURIComponent(m[1]) : '';
}

function writeCookieLicense(key) {
  if (typeof document === 'undefined') return;
  if (!key) {
    document.cookie = `${LICENSE_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
    return;
  }
  document.cookie = `${LICENSE_COOKIE_NAME}=${encodeURIComponent(key)}; path=/; max-age=315360000; SameSite=Lax`;
}

export function loadActiveLicense() {
  try {
    const candidates = [];
    const primaryRaw = localStorage.getItem(LICENSE_STORAGE_KEY);
    if (primaryRaw) {
      try {
        const p = JSON.parse(primaryRaw);
        if (p?.key) candidates.push(p.key);
      } catch {
        candidates.push(primaryRaw);
      }
    }
    for (const k of LEGACY_LICENSE_KEYS) {
      const r = localStorage.getItem(k);
      if (!r) continue;
      try {
        const parsed = JSON.parse(r);
        if (parsed?.key) candidates.push(parsed.key);
        if (parsed?.licenseKey) candidates.push(parsed.licenseKey);
      } catch {
        candidates.push(r);
      }
    }
    const cookieKey = readCookieLicense();
    if (cookieKey) candidates.push(cookieKey);

    let lastExpiredReason = '';
    for (const cand of candidates) {
      if (!cand) continue;
      const check = validateLicenseKey(cand);
      if (check.valid) {
        // Self-heal all persistent slots so version updates never ask again!
        const payload = JSON.stringify({ key: check.key, activatedAt: Date.now() });
        try {
          localStorage.setItem(LICENSE_STORAGE_KEY, payload);
          localStorage.setItem('chalkip_pro_license_permanent_v1', payload);
        } catch {}
        writeCookieLicense(check.key);
        return { isPro: true, ...check };
      }
      if (check.reason) lastExpiredReason = check.reason;
    }
    return { isPro: false, plan: 'FREE', label: '🆓 무료 체험판', key: '', expiresLabel: '', expiredReason: lastExpiredReason };
  } catch {
    return { isPro: false, plan: 'FREE', label: '🆓 무료 체험판', key: '', expiresLabel: '' };
  }
}

export function activateLicenseKey(rawKey) {
  const res = validateLicenseKey(rawKey);
  if (!res.valid) return res;
  try {
    const payload = JSON.stringify({ key: res.key, activatedAt: Date.now() });
    localStorage.setItem(LICENSE_STORAGE_KEY, payload);
    localStorage.setItem('chalkip_pro_license_permanent_v1', payload);
  } catch {}
  writeCookieLicense(res.key);
  return { ...res, isPro: true };
}

export function deactivateLicenseKey() {
  try {
    localStorage.removeItem(LICENSE_STORAGE_KEY);
    localStorage.removeItem('chalkip_pro_license_permanent_v1');
    const accRaw = localStorage.getItem('chalkip_account_profile_v1');
    if (accRaw) {
      const acc = JSON.parse(accRaw);
      acc.licenseKey = '';
      localStorage.setItem('chalkip_account_profile_v1', JSON.stringify(acc));
    }
  } catch {}
  writeCookieLicense('');
  return { isPro: false, plan: 'FREE', label: '🆓 무료 체험판', key: '', expiresLabel: '' };
}
