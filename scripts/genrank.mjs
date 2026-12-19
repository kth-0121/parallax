// GenRank.com API v2 클라이언트 (서버·CI 전용: 키는 환경 변수 GENRANK_API_KEY)
// 분당 한도를 넘지 않게 요청 간격을 두고, 429/503이면 Retry-After만큼 기다렸다 다시 시도한다.
const BASE = 'https://www.genrank.com/api/v2';
const KEY = process.env.GENRANK_API_KEY;
const GAP_MS = Number(process.env.GENRANK_GAP_MS || 6500);   // 기본 키 분당 10건 → 6.5초. 대회 키(분당 20)는 3200 정도로
let last = 0;
export const quota = { day: null, month: null, calls: 0 };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function get(path, params = {}) {
  if (!KEY) throw new Error('GENRANK_API_KEY가 없습니다 (.env 또는 CI 비밀 값)');
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries({ language: 'ko', ...params })) if (v != null) url.searchParams.set(k, v);
  for (let attempt = 0; attempt < 4; attempt++) {
    const wait = last + GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    last = Date.now();
    const res = await fetch(url, { headers: { Authorization: `Bearer ${KEY}` } });
    quota.calls++;
    quota.day = res.headers.get('x-quota-remaining') ?? quota.day;
    quota.month = res.headers.get('x-quota-month-remaining') ?? quota.month;
    if (res.ok) return res.json();
    const body = await res.json().catch(() => ({}));
    if ((res.status === 429 && body.code === 'RATE_LIMITED') || res.status === 503) {
      await sleep(1000 * Number(res.headers.get('retry-after') || 10));
      continue;
    }
    const err = new Error(`${res.status} ${body.code || ''} ${path}: ${body.error || res.statusText}`);
    err.status = res.status; err.code = body.code;
    throw err;
  }
  throw new Error(`재시도 초과: ${path}`);
}
