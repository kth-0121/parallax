// Parallax — 화면. 데이터는 scripts/fetch.mjs가 매주 만든 data/*.json (출처: GenRank.com)
import { verdictLine, grade, stability, josa } from './verdict.js?v=3';

const app = document.getElementById('app');
const AI_COLORS = { ChatGPT: '#10a37f', Claude: '#d97757', Gemini: '#4285f4', '구글 AI 개요': '#ea4335', '네이버 AI 브리핑': '#03c75a', '네이버 AI탭': '#0b7a5a' };
const TYPE_COLORS = { portal: '#03c75a', social: '#ff5a36', community: '#7c5cff', directory: '#00a3c4', shopping: '#ffb000', media: '#1f3dff', reference: '#5e8c31', public: '#4b5563', other: '#c9cbc4' };
const GRADE_TEXT = { A: '여러 AI가 같은 답', B: '대체로 비슷한 답', C: 'AI마다 1순위가 달라요' };

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cache = new Map();
const load = (p) => {
  if (!cache.has(p)) cache.set(p, fetch(p).then((r) => { if (!r.ok) throw new Error(`데이터 ${r.status}`); return r.json(); }));
  return cache.get(p);
};
const ai = (name) => `<span class="ai" style="--mc:${AI_COLORS[name] || '#9a9ea5'}">${esc(name)}</span>`;
const bars = (n, total) => `<span class="bars" role="img" aria-label="AI ${total}곳 중 ${n}곳이 언급">${Array.from({ length: total }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span><small>${n}/${total}</small>`;
const g = (x) => `<span class="g ${x || 'none'}">${x || '–'}</span>`;
const pill = (x) => x ? `<span class="pill ${x}">${x} · ${GRADE_TEXT[x]}</span>` : '<span class="g none">준비 중</span>';
const crumb = (...parts) => `<p class="crumb">${parts.map((p) => (Array.isArray(p) ? `<a href="${p[1]}">${esc(p[0])}</a>` : esc(p))).join('<i>/</i>')}</p>`;
const ready = (c) => c.leader != null;
const uniq = (arr) => arr.filter((c, i) => arr.findIndex((x) => x.key === c.key) === i);
const mainSource = (list) => {
  const top = list.find((x) => x.type !== 'other');            // '기타'는 정보가 없어 제목에서 뺌
  return top ? `${josa(top.label, '이', '가')} 근거로 가장 많이 쓰였어요` : '근거 사이트 유형';
};

function home(index) {
  const cats = uniq(index.situations.flatMap((s) => s.categories)).filter(ready);
  const pick = (x) => cats.filter((c) => c.grade === x).sort((a, b) => b.agree - a.agree).slice(0, 5);
  app.innerHTML = `
    <section class="hero">
      <div class="hero-grid">
        <div>
          <p class="eyebrow">GenRank.com 데이터로 만든 AI 추천 비교 서비스</p>
          <h1>AI마다<br><em>추천이 다릅니다.</em></h1>
          <p class="sub">같은 질문을 해도 ChatGPT·Claude·Gemini·네이버·구글 AI가 고른 1위는 제각각입니다. Parallax는 AI 6곳의 답을 한 화면에 모아, 그 추천을 얼마나 믿어도 될지 보여 줍니다.</p>
          <div class="cta"><a class="btn dark" href="#situations" data-scroll>상황별로 보기</a><a class="btn" href="#/how">판정 방법</a></div>
        </div>
        <div id="demo" class="demo-slot"></div>
      </div>
      <div class="stats">
        <div><small>측정 AI</small><b>6곳</b></div>
        <div><small>준비된 카테고리</small><b class="num">${cats.length}개</b></div>
        <div><small>기준 주</small><b class="num">${esc(index.latest_week)}</b></div>
        <div><small>방법론</small><b>${index.methodology ? 'v' + esc(index.methodology) : '–'}</b></div>
      </div>
    </section>

    <div class="sec-head" id="situations"><div><h2 class="sec">상황별로 보기</h2><p>한꺼번에 여러 가지를 골라야 할 때, 필요한 카테고리를 묶어 두었습니다.</p></div></div>
    <div class="cards">${index.situations.map((s) => {
      const done = s.categories.filter(ready);
      const cnt = ['A', 'B', 'C'].map((x) => [x, done.filter((c) => c.grade === x).length]).filter(([, n]) => n);
      return `<a class="card" href="#/s/${s.id}">
        <h3>${esc(s.title)}</h3><p class="d">${esc(s.desc)}</p>
        <ul class="mini">${s.categories.slice(0, 4).map((c) => `<li><span>${esc(c.name)}</span><span>${ready(c) ? esc(c.leader) : '준비 중'}</span></li>`).join('')}</ul>
        <div class="count">${cnt.length ? cnt.map(([x, n]) => `<span class="g ${x}">${x} ${n}</span>`).join('') : '<span class="g none">이번 주 준비 중</span>'}</div>
      </a>`;
    }).join('')}</div>

    <div class="sec-head"><div><h2 class="sec">이번 주 눈여겨볼 카테고리</h2><p>1위라고 다 같은 1위가 아닙니다.</p></div></div>
    <div class="hl">
      ${highlight('AI마다 1순위가 다른 카테고리', '종합 1위가 있어도 AI마다 가장 많이 꼽은 브랜드는 제각각이었어요. 직접 비교해 보고 고르세요.', pick('C'))}
      ${highlight('여섯 AI가 한목소리인 카테고리', '거의 모든 AI가 같은 브랜드를 가장 많이 꼽았어요.', pick('A'))}
    </div>`;
  if (index.featured?.length) demo([].concat(index.featured));
  app.querySelector('[data-scroll]').addEventListener('click', (e) => { e.preventDefault(); document.getElementById('situations').scrollIntoView({ behavior: 'smooth' }); });
}

// 같은 질문에 AI마다 꼽은 1위를 선으로 잇는 그림 (같은 답이면 선이 한 점으로 모이고, 다르면 흩어짐)
const cut = (t, n) => (t.length > n ? t.slice(0, n - 1) + '…' : t);
function flow(answers, { W = 520, rowH = 46, lead = null } = {}) {
  const rows = answers.map((a) => ({ m: a.model, p: a.status === 'ok' && a.picks[0] ? a.picks[0] : null }));
  const counts = new Map();
  for (const r of rows) counts.set(r.p ?? '추천 없음', (counts.get(r.p ?? '추천 없음') || 0) + 1);
  const brands = [...counts.entries()].sort((x, y) => (x[0] === '추천 없음') - (y[0] === '추천 없음') || y[1] - x[1]);
  const H = rowH * rows.length + 8, ax = 150, bx = W - 196;
  const yA = (i) => 4 + rowH * (i + 0.5);
  const gap = (H - 8) / brands.length, yB = new Map(brands.map(([b], k) => [b, 4 + gap * (k + 0.5)]));
  const paths = rows.map((r, i) => {
    const b = r.p ?? '추천 없음', y1 = yA(i), y2 = yB.get(b), c = AI_COLORS[r.m] || '#9a9ea5';
    return `<path d="M${ax},${y1.toFixed(1)} C${(ax + bx) / 2},${y1.toFixed(1)} ${(ax + bx) / 2},${y2.toFixed(1)} ${bx},${y2.toFixed(1)}" pathLength="1" stroke="${c}" class="fl${r.p ? '' : ' none'}" style="animation-delay:${(i * 0.09).toFixed(2)}s"/>`;
  }).join('');
  const aiNodes = rows.map((r, i) => `<g><text x="${ax - 14}" y="${yA(i) + 5}" text-anchor="end" class="fa">${esc(r.m)}</text><circle cx="${ax}" cy="${yA(i)}" r="5" fill="${AI_COLORS[r.m] || '#9a9ea5'}"/></g>`).join('');
  const bNodes = brands.map(([b, n], k) => {
    const y = yB.get(b), r = 5 + 3.2 * (n - 1), none = b === '추천 없음', hit = lead && b === lead;
    return `<g class="fb" style="animation-delay:${(0.45 + k * 0.06).toFixed(2)}s"><circle cx="${bx}" cy="${y}" r="${r}" class="${none ? 'bn' : hit ? 'bh' : 'bb'}"/>
      <text x="${bx + r + 10}" y="${y + 5}" class="${none ? 'ft none' : 'ft'}">${esc(cut(b, n > 1 ? 11 : 15))}${n > 1 ? ` <tspan class="fc">AI ${n}곳</tspan>` : ''}</text><title>${esc(b)}</title></g>`;
  }).join('');
  const label = `AI ${rows.length}곳의 1위: ${brands.map(([b, n]) => `${b} ${n}곳`).join(', ')}`;
  return `<svg class="flow" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${paths}${aiNodes}${bNodes}</svg>`;
}

// 첫 화면 예시: 이번 주 실제 질문들에 AI 6곳이 꼽은 1위를 돌아가며 보여 줌
let demoTimer = null;
async function demo(keys) {
  const box = document.getElementById('demo');
  if (!box) return;
  const list = (await Promise.all(keys.map((k) => load(`data/c/${encodeURIComponent(k)}.json`).catch(() => null)))).filter((d) => d?.question);
  if (!list.length) return;
  let i = 0, paused = false;
  const card = (d) => {
    const kinds = new Set(d.question.answers.map((a) => a.picks[0]).filter(Boolean)).size;
    const lead = [...d.question.answers.map((a) => a.picks[0]).filter(Boolean).reduce((m, p) => m.set(p, (m.get(p) || 0) + 1), new Map())].sort((x, y) => y[1] - x[1])[0];
    const msg = kinds <= 1 ? `AI들이 <b>한목소리</b>로 같은 브랜드를 꼽았어요` : lead && lead[1] >= 3 ? `AI ${lead[1]}곳이 같은 답, 나머지는 <b>${kinds - 1}갈래</b>로 갈렸어요` : `1위가 <b>${kinds}갈래</b>로 갈렸어요`;
    return `<a class="demo-in" href="#/c/${d.key}">
      <p class="dq"><span>실제 질문 · ${esc(d.question.week)} 주 · ${esc(d.name)}</span>“${esc(d.question.text)}”</p>
      ${flow(d.question.answers)}
      <p class="dfoot"><span>${msg}</span><span class="dmore">비교 전체 보기 →</span></p></a>`;
  };
  box.innerHTML = `<div class="demo" aria-live="polite"><div class="demo-body">${card(list[0])}</div>
    ${list.length > 1 ? `<div class="ddots" role="tablist" aria-label="예시 질문">${list.map((d, k) => `<button type="button" role="tab" aria-label="${esc(d.name)}" aria-selected="${k === 0}"></button>`).join('')}</div>` : ''}</div>`;
  const body = box.querySelector('.demo-body'), dots = [...box.querySelectorAll('.ddots button')];
  const show = (k) => {
    i = (k + list.length) % list.length;
    body.classList.add('fade');
    setTimeout(() => { body.innerHTML = card(list[i]); body.classList.remove('fade'); dots.forEach((b, n) => b.setAttribute('aria-selected', n === i)); }, 220);
  };
  dots.forEach((b, n) => b.addEventListener('click', () => show(n)));
  box.addEventListener('mouseenter', () => { paused = true; });
  box.addEventListener('mouseleave', () => { paused = false; });
  clearInterval(demoTimer);
  if (list.length > 1 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    demoTimer = setInterval(() => { if (!paused && document.body.contains(box)) show(i + 1); else if (!document.body.contains(box)) clearInterval(demoTimer); }, 4000);
  }
}

const highlight = (title, desc, list) => `<div class="card"><h3>${esc(title)}</h3><p class="d">${esc(desc)}</p>
  <ol>${list.length ? list.map((c) => `<li><a href="#/c/${c.key}"><b>${esc(c.name)}</b><span>${esc(c.leader)} · ${c.agree}/${c.total}</span></a></li>`).join('') : '<li class="empty">이번 주에는 없어요</li>'}</ol></div>`;

function situation(index, id) {
  const s = index.situations.find((x) => x.id === id);
  if (!s) return notFound();
  app.innerHTML = `
    ${crumb(['처음', '#/'], s.title)}
    <p class="eyebrow">상황</p>
    <h1 class="page">${esc(s.title)}</h1>
    <p class="lead">${esc(s.desc)} <span>— 카테고리를 누르면 여섯 AI의 답을 나란히 볼 수 있어요.</span></p>
    <div class="list" style="margin-top:28px">
      <div class="hd"><span>카테고리</span><span>종합 1위</span><span>1위를 언급한 AI</span><span>판정</span></div>
      ${s.categories.map((c) => ready(c)
        ? `<a class="it" href="#/c/${c.key}"><span class="nm">${esc(c.name)}</span><span class="ld">${esc(c.leader)}</span><span class="agr">${bars(c.agree, c.total)}</span><span>${pill(c.grade)}</span></a>`
        : `<a class="it" href="#/s/${s.id}" aria-disabled="true"><span class="nm">${esc(c.name)}</span><span class="wait">이번 주 데이터 준비 중</span><span class="agr"></span><span>${pill(null)}</span></a>`).join('')}
    </div>`;
}

function spark(series) {
  const pts = series.filter((s) => s.rank != null);
  if (pts.length < 2) return '';
  const W = 88, H = 24, max = Math.max(...pts.map((p) => p.rank), 3);
  const x = (i) => 2 + (i / (series.length - 1)) * (W - 4), y = (r) => 3 + ((r - 1) / (max - 1 || 1)) * (H - 6);
  const cut = series.findIndex((s) => s.same);
  const path = series.map((s, i) => (s.rank == null ? null : `${x(i).toFixed(1)},${y(s.rank).toFixed(1)}`)).filter(Boolean).join(' ');
  const last = series[series.length - 1];
  return `<svg class="spark" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="최근 ${series.length}주 순위 흐름">
    ${cut > 0 ? `<rect x="0" y="0" width="${(x(cut) - 2).toFixed(1)}" height="${H}" rx="3" fill="#efefea"><title>방법론이 바뀌기 전(비교하지 않음)</title></rect>` : ''}
    <polyline points="${path}" fill="none" stroke="#16181a" stroke-width="1.6" stroke-linejoin="round"/>
    ${last.rank != null ? `<circle cx="${x(series.length - 1)}" cy="${y(last.rank)}" r="2.6" fill="#1f3dff"/>` : ''}</svg>`;
}

function category(d, index) {
  const sit = index.situations.find((s) => s.categories.some((c) => c.key === d.key));
  // 판정은 저장된 숫자로 화면에서 다시 계산 (문구를 고쳐도 API를 다시 부르지 않게)
  for (const t of d.top) t.stab.label = stability(t.stab.series.map((x) => ({ week_start: x.week, methodology_version: x.same ? 'cur' : 'old' })), t.stab.series.filter((x) => x.rank != null).map((x) => ({ week_start: x.week, rank: x.rank }))).label;
  const lead = d.top[0];
  const v = lead && { line: verdictLine(lead.name, lead.con, lead.stab), ...grade(lead.con, d.agreement) };
  const maxM = Math.max(1, ...d.top.flatMap((t) => t.cells));
  const q = d.question;
  app.innerHTML = `
    ${crumb(['처음', '#/'], ...(sit ? [[sit.title, `#/s/${sit.id}`]] : []), d.name)}
    <p class="eyebrow">카테고리</p>
    <h1 class="page">${esc(d.name)}</h1>
    <p class="lead">여섯 AI에게 같은 질문을 매주 묻고, 답에 나온 브랜드를 셌습니다. <span>상위 ${d.top.length}개 브랜드와 실제 답변을 비교합니다.</span></p>
    <div class="meta"><span>기준 주<b>${esc(d.week)}</b></span><span>방법론<b>v${esc(d.methodology)}</b></span><span>측정 AI<b>${d.surfaces.length}곳</b></span><span>집계 기간<b>${esc(d.window?.from_week)}부터 4주</b></span></div>

    <div class="layout">
      ${v ? `<section class="box"><h2>판정</h2>
        <div class="verdict" style="margin-top:12px"><div class="big ${v.g}">${v.g}</div>
          <div><p class="t">${esc(v.text)}</p><p>${esc(v.line)}</p></div></div>
        <ul class="leaders" aria-label="AI별 가장 많이 언급한 브랜드">${d.agreement.leaders.map((l, i) => `<li>${ai(d.surfaces[i]?.name)}<b>${esc(l ?? '없음')}</b></li>`).join('')}</ul>
        <p class="s" style="margin:12px 0 0">AI마다 가장 많이 언급한 브랜드 · <b>${esc(d.agreement.label)}</b></p>
      </section>` : ''}

      <section class="box"><h2>AI가 근거로 삼은 사이트 · ${esc(d.sources.week)} 주</h2>
        <p class="t">${esc(mainSource(d.sources.list))}</p>
        <p class="s">블로그·커뮤니티 비중이 크면 광고성 후기가 섞였을 수 있으니 한 번 더 확인하세요.</p>
        <div class="stack" role="img" aria-label="출처 유형 비율">${d.sources.list.map((s) => `<span style="width:${(s.share * 100).toFixed(1)}%;background:${TYPE_COLORS[s.type]}"></span>`).join('')}</div>
        <div class="legend">${d.sources.list.map((s) => `<span><span><i style="background:${TYPE_COLORS[s.type]}"></i>${esc(s.label)}</span><b class="num">${Math.round(s.share * 100)}%</b></span>`).join('')}</div>
        <ul class="domains">${d.sources.domains.map((x) => `<li>${esc(x.domain)}<span class="num">답변 ${x.n}개</span></li>`).join('')}</ul>
      </section>
    </div>

    ${q ? `<section class="box wide"><h2>같은 질문, 여섯 AI의 대답 · ${esc(q.week)} 주</h2>
      <p class="question">“${esc(q.text)}”</p>
      <div class="flow-wrap">${flow(q.answers, { W: 760, rowH: 44, lead: lead?.name })}</div>
      <ul class="qgrid">${q.answers.map((a) => `<li>
        ${ai(a.model)}
        ${a.status !== 'ok' ? '<p class="none">이번 주에는 답변이 없었어요</p>'
          : a.picks.length ? `<ol>${a.picks.map((p) => `<li class="${p === lead?.name ? 'hit' : ''}">${esc(p)}</li>`).join('')}</ol>` : '<p class="none">브랜드를 꼽지 않았어요</p>'}
        ${a.excerpt ? `<details><summary>답변 앞부분 · 인용 출처 ${a.cites}개</summary><p>${esc(a.excerpt)}</p></details>` : ''}
      </li>`).join('')}</ul></section>` : ''}

    <section class="box wide"><h2>AI별 언급 횟수</h2>
      <p class="t">상위 ${d.top.length}개 브랜드</p>
      <p class="s">최근 4주 동안 AI마다 ${lead?.trials ?? ''}번씩 물었을 때 이름이 나온 횟수입니다. 순위 흐름의 회색 구간은 방법론이 바뀌기 전이라 비교하지 않았어요.</p>
      <div class="wrap"><table class="rank">
        <thead><tr><th colspan="2">브랜드</th>${d.surfaces.map((s) => `<th><span class="ai" style="--mc:${AI_COLORS[s.name]}">${esc(s.name)}</span></th>`).join('')}<th>언급한 AI</th><th>순위 흐름</th></tr></thead>
        <tbody>${d.top.map((t) => `<tr>
          <td class="n">${t.rank}</td><td class="b">${esc(t.name)}</td>
          ${t.cells.map((m) => (m ? `<td><span class="heat" style="background:rgba(31,61,255,${(0.06 + 0.42 * m / maxM).toFixed(2)})">${m}</span></td>` : '<td class="zero">–</td>')).join('')}
          <td>${bars(t.con.agree, t.con.total)}</td>
          <td class="trend">${spark(t.stab.series)}<small>${esc(t.stab.label)}</small></td></tr>`).join('')}
        </tbody></table></div>
    </section>
    <p class="src">출처: GenRank.com · <a href="${esc(d.genrank_url)}" target="_blank" rel="noopener">GenRank.com에서 이 카테고리 전체 순위 보기</a></p>`;
}

function how() {
  app.innerHTML = `
    ${crumb(['처음', '#/'], '판정 방법')}
    <p class="eyebrow">판정 방법</p>
    <h1 class="page">숫자는 GenRank.com, 해석은 Parallax</h1>
    <p class="lead">GenRank.com은 사람들이 AI에게 묻는 질문을 매주 여섯 AI 서비스에 똑같이 묻고, 답에 나온 브랜드를 셉니다. <span>Parallax는 그 결과에서 세 가지를 읽어 등급을 붙입니다.</span></p>
    <div class="how" style="margin-top:32px">
      <div class="card"><h3>${g('A')} 여러 AI가 같은 답</h3><p>종합 1위를 다섯 곳 이상의 AI가 언급했고, AI마다 가장 많이 꼽은 브랜드도 3분의 2 이상 같습니다.</p></div>
      <div class="card"><h3>${g('B')} 대체로 비슷한 답</h3><p>종합 1위를 절반 이상의 AI가 언급했고, AI들의 최다 언급 브랜드가 크게 갈리지 않습니다.</p></div>
      <div class="card"><h3>${g('C')} AI마다 1순위가 달라요</h3><p>종합 1위가 있더라도 AI마다 가장 많이 꼽은 브랜드가 서로 다릅니다. 직접 비교해 보고 고르세요.</p></div>
    </div>
    <div class="sec-head"><div><h2 class="sec">함께 보여 주는 것</h2></div></div>
    <div class="how">
      <div class="card"><h3>같은 질문, 여섯 AI의 대답</h3><p>카테고리의 대표 질문 하나에 AI마다 꼽은 상위 3개와 답변 앞부분, 인용한 출처 수.</p></div>
      <div class="card"><h3>순위 흐름</h3><p>최근 12주 순위. GenRank.com 방법론의 주 버전이 바뀐 주끼리는 비교하지 않고, 기간이 짧으면 '꾸준함' 대신 'N주째 그대로'라고 적습니다.</p></div>
      <div class="card"><h3>근거 사이트</h3><p>답변이 인용한 사이트를 포털 블로그·쇼핑몰·유튜브·언론 등 유형별 비율과 많이 인용된 도메인으로.</p></div>
    </div>
    <p class="src">데이터: GenRank.com API v2 — /categories/{key}/matrix · /history · /citations · /questions, /questions/{slug}/results, /runs. 출처: GenRank.com</p>`;
}

const notFound = () => { app.innerHTML = '<p class="empty">찾을 수 없는 페이지예요. <a href="#/">처음으로</a></p>'; };

// 헤더 검색
function search(index) {
  const input = document.getElementById('q'), drop = document.getElementById('drop');
  const all = uniq(index.situations.flatMap((s) => s.categories));
  const close = () => { drop.hidden = true; };
  input.addEventListener('input', () => {
    const t = input.value.trim();
    const hits = t ? all.filter((c) => c.name.includes(t) || (c.leader || '').includes(t)).slice(0, 8) : [];
    drop.innerHTML = hits.length ? hits.map((c) => `<a href="${ready(c) ? `#/c/${c.key}` : '#/'}"><b>${esc(c.name)}</b><span>${ready(c) ? esc(c.leader) : '준비 중'}</span></a>`).join('')
      : t ? '<a href="#/"><span>준비된 카테고리가 없어요</span></a>' : '';
    drop.hidden = !t;
  });
  drop.addEventListener('click', () => { input.value = ''; close(); });
  document.addEventListener('click', (e) => { if (!e.target.closest('.find')) close(); });
}

let wired = false;
async function route() {
  try {
    const index = await load('data/index.json');
    if (!wired) { search(index); wired = true; }
    document.getElementById('stamp').textContent = `데이터 기준 ${index.latest_week} 주 · 매주 일요일 측정, 월요일 갱신 · ${index.generated_at.slice(0, 10)} 받음`;
    const [, kind, id] = location.hash.split('/');
    document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('on', (a.dataset.nav === 'how') === (kind === 'how')));
    if (kind === 's') situation(index, decodeURIComponent(id));
    else if (kind === 'c') category(await load(`data/c/${encodeURIComponent(decodeURIComponent(id))}.json`), index);
    else if (kind === 'how') how();
    else home(index);
    app.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  } catch (e) {
    app.innerHTML = `<p class="empty">데이터를 불러오지 못했어요 (${esc(e.message)}). <a href="#/">처음으로</a></p>`;
  }
}
addEventListener('hashchange', route);
route();
