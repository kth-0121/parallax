// 개발용: 카테고리 전체 목록(1회 호출)과 주간 실행 상태를 .cache/에 저장 — 공개 저장소에 올리지 않음(지수 재배포 금지)
import { writeFileSync } from 'node:fs';
import { get, quota } from './genrank.mjs';
const runs = await get('/runs', { weeks: 2 });
const cats = await get('/categories', { limit: 1000 });
writeFileSync('.cache/runs.json', JSON.stringify(runs, null, 1));
writeFileSync('.cache/categories.json', JSON.stringify(cats, null, 1));
console.log('runs', runs.runs.map((r) => `${r.week_start} ${r.scope} ${r.status}`).join(' | '));
console.log('categories', cats.total, 'quota left today', quota.day, 'month', quota.month);
