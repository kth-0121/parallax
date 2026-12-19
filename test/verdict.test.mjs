// node --test : 판정 규칙이 깨지면 실패하는 최소 테스트
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { consensus, stability, agreement, sourceMix, grade, modelName, verdictLine, josa } from '../docs/verdict.js';

test('consensus: 언급이 1번이라도 있는 AI 수', () => {
  const c = consensus({ cells: [{ mentions: 6, trials: 32 }, { mentions: 0, trials: 32 }, { mentions: 1, trials: 32 }] });
  assert.deepEqual(c, { agree: 2, total: 3, mentions: 7, trials: 96 });
});

test('stability: 방법론 주 버전이 바뀐 앞쪽 주는 연속 기록에서 뺀다', () => {
  const weeks = [['10-25', '4.3'], ['11-01', '4.3'], ['12-06', '7.0'], ['12-13', '7.1']].map(([w, v]) => ({ week_start: w, methodology_version: v }));
  const pts = [['10-25', 1], ['11-01', 1], ['12-06', 1], ['12-13', 1]].map(([w, r]) => ({ week_start: w, rank: r }));
  const s = stability(weeks, pts);
  assert.equal(s.streak, 2);          // 4.x 두 주는 세지 않음
  assert.equal(s.comparable, 2);
  assert.equal(s.label, '2주째 그대로');   // 2주만으로는 '꾸준함'이라 하지 않음
});

test('stability: 순위가 오르면 오르는 중', () => {
  const weeks = ['a', 'b', 'c'].map((w) => ({ week_start: w, methodology_version: '7.1' }));
  const s = stability(weeks, [{ week_start: 'a', rank: 6 }, { week_start: 'b', rank: 4 }, { week_start: 'c', rank: 2 }]);
  assert.equal(s.label, '오르는 중');
  assert.equal(s.now, 2);
});

test('agreement: AI별 최다 언급 브랜드가 같으면 한목소리', () => {
  const surfaces = Array(6).fill({});
  const rows = [{ name: 'A', cells: [5, 5, 5, 5, 1, 0].map((m) => ({ mentions: m })) }, { name: 'B', cells: [1, 1, 1, 1, 3, 2].map((m) => ({ mentions: m })) }];
  const a = agreement({ surfaces, rows });
  assert.equal(a.topName, 'A'); assert.equal(a.topCount, 4); assert.equal(a.level, 'high');
});

test('sourceMix: 비율 합은 1, 가장 많은 유형이 main', () => {
  const m = sourceMix({ types: [{ type: 'portal', by_model: [{ responses: 3 }, { responses: 1 }] }, { type: 'shopping', by_model: [{ responses: 1 }] }, { type: 'media', by_model: [{ responses: 0 }] }] });
  assert.equal(m.main.type, 'portal');
  assert.ok(Math.abs(m.list.reduce((s, x) => s + x.share, 0) - 1) < 1e-9);
  assert.equal(m.list.length, 2);
});

test('grade와 문장, 모델 이름', () => {
  assert.equal(grade({ agree: 6, total: 6 }, { level: 'high' }).g, 'A');
  assert.equal(grade({ agree: 2, total: 6 }, { level: 'low' }).g, 'C');
  assert.equal(modelName('serpapi/naver-ai-overview'), '네이버 AI 브리핑');
  assert.match(verdictLine('꿈비', { agree: 6, total: 6 }, { now: 1, streak: 2 }), /2주 연속 1위/);
});

test('josa: 받침 따라 을/를', () => {
  assert.equal(josa('꿈비', '을', '를'), '꿈비를');
  assert.equal(josa('도노도노', '을', '를'), '도노도노를');
  assert.equal(josa('이삿짐센터', '을', '를'), '이삿짐센터를');
  assert.equal(josa('한샘', '을', '를'), '한샘을');
  assert.equal(josa('IKEA', '을', '를'), 'IKEA을(를)');
  assert.equal(josa('조이 아이스핀 360', '을', '를'), '조이 아이스핀 360을');
  assert.equal(josa('폭스5', '을', '를'), '폭스5를');
});
