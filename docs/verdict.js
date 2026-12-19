// Parallax — 판정 규칙 (브라우저와 Node가 함께 쓰는 순수 함수)
// 숫자는 GenRank.com API 응답 그대로이고, 아래 판정 문구는 이 서비스의 해석이다(GenRank.com의 순위가 아님).

export const MODEL_NAMES = {
  'openai/': 'ChatGPT',
  'anthropic/': 'Claude',
  'google/gemini': 'Gemini',
  'serpapi/google-ai-overview': '구글 AI 개요',
  'serpapi/naver-ai-overview': '네이버 AI 브리핑',
  'serpapi/naver-ai-mode': '네이버 AI탭',
};
export function modelName(id = '') {
  const hit = Object.keys(MODEL_NAMES).find((p) => id.startsWith(p));
  return hit ? MODEL_NAMES[hit] : id;
}

export const SOURCE_LABELS = {
  portal: '포털 블로그·카페', social: '유튜브·SNS', community: '커뮤니티', directory: '지도·업체 목록',
  shopping: '쇼핑몰', media: '언론', reference: '백과·참고 자료', public: '공공기관', other: '브랜드 사이트 등 기타',
};

/** 한 브랜드를 몇 개 AI가 언급했나 (매트릭스 한 줄: 최근 4주) */
export function consensus(row) {
  const cells = row?.cells || [];
  const agree = cells.filter((c) => c.mentions > 0).length;
  const mentions = cells.reduce((s, c) => s + c.mentions, 0);
  const trials = cells.reduce((s, c) => s + c.trials, 0);
  return { agree, total: cells.length, mentions, trials };
}

const major = (v) => (v == null ? null : String(v).split('.')[0]);

/**
 * 순위가 얼마나 꾸준한가. 방법론 주 버전이 다른 주는 비교하지 않는다(API 문서 규칙).
 * weeks: [{week_start, methodology_version}] (오래된 순), points: [{week_start, rank}] (해당 브랜드)
 */
export function stability(weeks, points) {
  if (!weeks?.length) return { streak: 0, comparable: 0, label: '기록 없음', series: [] };
  const cur = major(weeks[weeks.length - 1].methodology_version);
  const byWeek = new Map(points.map((p) => [p.week_start, p.rank]));
  const series = weeks.map((w) => ({ week: w.week_start, rank: byWeek.get(w.week_start) ?? null, same: major(w.methodology_version) === cur }));
  const comp = series.filter((s) => s.same);
  const now = comp[comp.length - 1]?.rank ?? null;
  let streak = 0;
  for (let i = comp.length - 1; i >= 0 && now != null && comp[i].rank === now; i--) streak++;
  const first = comp.find((s) => s.rank != null)?.rank ?? null;
  let label;
  if (now == null) label = '이번 주 순위 밖';
  else if (comp.filter((s) => s.rank != null).length < 2) label = '새로 등장';
  else if (streak === comp.length) label = streak >= 4 ? '꾸준함' : `${streak}주째 그대로`;   // 비교 가능한 주가 짧으면 과장하지 않음
  else if (first != null && first - now >= 2) label = '오르는 중';
  else if (first != null && now - first >= 2) label = '내려가는 중';
  else label = '오르내림';
  return { now, streak, comparable: comp.length, label, series };
}

/** AI별로 가장 많이 언급한 브랜드가 같은가 → 카테고리의 'AI 의견 일치도' */
export function agreement(matrix) {
  const rows = matrix?.rows || [];
  const n = matrix?.surfaces?.length || 0;
  const leaders = [];
  for (let i = 0; i < n; i++) {
    let best = null;
    for (const r of rows) {
      const m = r.cells[i]?.mentions || 0;
      if (m > 0 && (!best || m > best.m)) best = { name: r.name, m };
    }
    leaders.push(best?.name ?? null);
  }
  const counts = {};
  for (const l of leaders) if (l) counts[l] = (counts[l] || 0) + 1;
  const [topName, topCount] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0] || [null, 0];
  const level = topCount >= Math.ceil(n * 2 / 3) ? 'high' : topCount >= Math.ceil(n / 2) ? 'mid' : 'low';
  const label = { high: '한목소리', mid: '대체로 비슷', low: '의견 갈림' }[level];
  return { leaders, topName, topCount, total: n, level, label };
}

/** AI 답변이 어떤 종류의 사이트를 근거로 삼았나 (citations.types 합계) */
export function sourceMix(citations) {
  const types = (citations?.types || []).map((t) => ({ type: t.type, n: t.by_model.reduce((s, b) => s + b.responses, 0) }));
  const sum = types.reduce((s, t) => s + t.n, 0) || 1;
  const list = types.filter((t) => t.n > 0).map((t) => ({ ...t, label: SOURCE_LABELS[t.type] || t.type, share: t.n / sum })).sort((a, b) => b.share - a.share);
  return { list, main: list[0] || null };
}

/** 받침에 맞는 조사 (한글이 아니면 '을(를)') */
export function josa(word, withBatchim, without) {
  const last = word.trim().slice(-1);
  if (/[0-9]/.test(last)) return word + ('0136781'.includes(last) ? withBatchim : without);   // 영·일·삼·육·칠·팔 → 받침
  const c = last.charCodeAt(0);
  if (c < 0xac00 || c > 0xd7a3) return `${word}${withBatchim}(${without})`;
  return word + ((c - 0xac00) % 28 ? withBatchim : without);
}

/** 1위 브랜드 한 줄 판정 */
export function verdictLine(name, con, stab) {
  const who = `AI ${con.total}곳 중 ${con.agree}곳이 ${josa(name, '을', '를')} 추천에 올렸고`;
  const when = stab.now == null ? '이번 주 순위에는 없습니다'
    : stab.streak >= 2 ? `지금 방법론 기준 ${stab.streak}주 연속 ${stab.now}위입니다`
    : `이번 주 ${stab.now}위입니다`;
  return `${who}, ${when}.`;
}

/** 추천을 얼마나 믿고 참고해도 될지 등급 (A/B/C) */
export function grade(con, agr) {
  if (con.agree >= con.total - 1 && agr.level === 'high') return { g: 'A', text: '여러 AI가 같은 답' };
  if (con.agree >= Math.ceil(con.total / 2) && agr.level !== 'low') return { g: 'B', text: '대체로 비슷한 답' };
  return { g: 'C', text: 'AI마다 1순위가 달라요' };
}
