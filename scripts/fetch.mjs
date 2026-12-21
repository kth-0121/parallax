// 주간 데이터 빌드: config/situations.json의 카테고리마다 GenRank.com API 5건을 읽어
// 화면에 필요한 값만 docs/data/에 저장한다. (지수 전체가 아니라 고른 카테고리의 상위 5개만 — 이용약관 3조)
// 사용: npm run fetch            (이번 주 것이 이미 있으면 건너뜀)
//       npm run fetch -- --force  (모두 다시)   npm run fetch -- --only key1,key2
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { get, quota } from './genrank.mjs';
import { consensus, stability, agreement, sourceMix, grade, verdictLine, modelName } from '../docs/verdict.js';

const args = process.argv.slice(2);
const FORCE = args.includes('--force');
const INDEX_ONLY = args.includes('--index-only');   // API를 부르지 않고 받아 둔 파일로 목록만 다시 만듦
const ONLY = (args[args.indexOf('--only') + 1] || '').split(',').filter((s) => args.includes('--only') && s);
const OUT = 'docs/data';
mkdirSync(`${OUT}/c`, { recursive: true });
const { situations } = JSON.parse(readFileSync('config/situations.json', 'utf8'));

const excerpt = (t = '', n = 220) => {
  const s = t.replace(/\[(\d+)\]/g, '').replace(/[#*_`>|]/g, ' ').replace(/\s+/g, ' ').trim();
  return s.length > n ? s.slice(0, n).replace(/\s\S*$/, '') + '…' : s;
};

async function buildCategory(key, name) {
  const hist = await get(`/categories/${key}/history`, { weeks: 12, top: 5 });
  const mat = await get(`/categories/${key}/matrix`, { limit: 5 });
  const cit = await get(`/categories/${key}/citations`, { limit: 6, urls: 0 });
  const qs = await get(`/categories/${key}/questions`, { limit: 3 });
  const q = qs.questions.find((x) => x.status === 'active') || qs.questions[0];
  const res = q ? await get(`/questions/${q.slug}/results`) : null;

  const weeks = hist.weeks;
  const surfaces = mat.surfaces.map((s) => ({ id: s.model_id, name: modelName(s.model_id) }));
  const top = mat.rows.map((r) => {
    const con = consensus(r);
    const stab = stability(weeks, hist.points.filter((p) => p.entity_id === r.id));
    return { id: r.id, slug: r.slug, name: r.name, rank: r.rank, cells: r.cells.map((c) => c.mentions), trials: r.cells[0]?.trials ?? 0, con, stab: { now: stab.now, streak: stab.streak, label: stab.label, series: stab.series } };
  });
  const agr = agreement(mat);
  const mix = sourceMix(cit);
  const lead = top[0];
  const data = {
    key, name,
    week: weeks[weeks.length - 1]?.week_start, methodology: weeks[weeks.length - 1]?.methodology_version,
    window: mat.window, surfaces, top,
    agreement: { ...agr, leaders: agr.leaders },
    sources: { list: mix.list.map(({ type, label, share }) => ({ type, label, share: +share.toFixed(3) })), domains: cit.domains.map((d) => ({ domain: d.domain, type: d.type, n: d.responses })), week: cit.week_start },
    question: res && {
      slug: q.slug, text: res.question.text, week: res.week_start,
      answers: res.responses.map((r) => ({ model: modelName(r.model_id), status: r.status, picks: (r.entities || []).slice(0, 3).map((e) => e.name), cites: (r.citations || []).length, excerpt: excerpt(r.response_text) })),
    },
    verdict: lead && { line: verdictLine(lead.name, lead.con, lead.stab), ...grade(lead.con, agr) },
    genrank_url: `https://www.genrank.com/ko-kr/c/${key}`,
  };
  writeFileSync(`${OUT}/c/${key}.json`, JSON.stringify(data));
  return data;
}

const latest = INDEX_ONLY ? null : (await get('/runs', { weeks: 1 })).runs.find((r) => r.status === 'completed')?.week_start;
const seen = new Map();
for (const s of situations) for (const c of s.categories) seen.set(c.key, c.name);
const failed = [];
for (const [key, name] of seen) {
  if (INDEX_ONLY) break;
  if (ONLY.length && !ONLY.includes(key)) continue;
  const file = `${OUT}/c/${key}.json`;
  if (!FORCE && existsSync(file) && JSON.parse(readFileSync(file, 'utf8')).week === latest) continue;
  try { await buildCategory(key, name); console.log('ok', key, 'quota', quota.day); }
  catch (e) { failed.push(key); console.error('fail', key, e.message); if (e.code === 'QUOTA_EXCEEDED') break; }
}

// 목록 화면용 요약(이미 받은 카테고리 파일에서)
const summary = (key) => {
  const f = `${OUT}/c/${key}.json`;
  if (!existsSync(f)) return null;
  const d = JSON.parse(readFileSync(f, 'utf8'));
  const g = d.top[0] ? grade(d.top[0].con, d.agreement) : null;
  return { leader: d.top[0]?.name ?? null, grade: g?.g ?? null, gradeText: g?.text ?? null, agree: d.top[0]?.con.agree ?? null, total: d.surfaces.length, week: d.week, methodology: d.methodology };
};
const sums = situations.flatMap((s) => s.categories.map((c) => summary(c.key))).filter(Boolean);
const weeks = sums.map((x) => x.week).sort();
// 첫 화면 예시: 같은 질문에 AI들이 꼽은 1위가 가장 제각각인 카테고리들(돌아가며 보여 줌)
const firstPicks = (key) => {
  const f = `${OUT}/c/${key}.json`;
  if (!existsSync(f)) return 0;
  const q = JSON.parse(readFileSync(f, 'utf8')).question;
  return q ? new Set(q.answers.map((x) => x.picks[0]).filter(Boolean)).size : 0;
};
const featured = [...seen.keys()].map((k) => [k, firstPicks(k)]).filter(([, n]) => n >= 3).sort((x, y) => y[1] - x[1]).slice(0, 6).map(([k]) => k);   // 1위가 가장 제각각인 질문 6개
const index = {
  generated_at: new Date().toISOString(), latest_week: latest || weeks[weeks.length - 1] || null,
  methodology: sums.find((x) => x.week === weeks[weeks.length - 1])?.methodology ?? null,
  featured,
  situations: situations.map((s) => ({ ...s, categories: s.categories.map((c) => ({ ...c, ...summary(c.key) })) })),
};
writeFileSync(`${OUT}/index.json`, JSON.stringify(index, null, 1));
console.log(`done. calls ${quota.calls}, quota left today ${quota.day}, month ${quota.month}${failed.length ? ', failed ' + failed.join(',') : ''}`);
if (failed.length && !existsSync(`${OUT}/index.json`)) process.exit(1);
