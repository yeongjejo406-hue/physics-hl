import test from 'node:test';
import assert from 'node:assert/strict';
import { parseNum, grade, review, inReview, isDue, addDays, merge, outcome, passes } from '../src/grade.js';

test('여러 꼴의 수를 읽는다', () => {
  for (const [s, v] of [['0.42', 0.42], ['−1.3', -1.3], ['-1.3 m s^-1', -1.3], ['1,400', 1400], ['1.5e11', 1.5e11], ['1.5×10^11', 1.5e11], ['1.5 x 10^-3', 1.5e-3], ['1.50 × 10¹¹', 1.5e11], ['2×10⁻³', 2e-3], ['10^4', 1e4], ['3/4', 0.75], ['1,5', 1.5], ['.5', 0.5], ['+7', 7], ['1.5·10^3', 1500]]) assert.ok(Math.abs(parseNum(s) - v) < Math.abs(v) * 1e-9, `${s} → ${parseNum(s)}`);
  for (const s of ['', '모름', 'abc', '-']) assert.equal(parseNum(s), null);
});
const num = { k: '1', t: 'num', v: -4.2, lo: -4.3, hi: -4.1, w: [[8.4, '두 배로 계산했다']] };
test('맞음, 부호, 흔한 실수, 자릿수를 가른다', () => {
  assert.equal(grade(num, '-4.2').r, 'ok'); assert.equal(grade(num, '-4.35').r, 'no');
  assert.match(grade(num, '4.2').msg, /부호/); assert.match(grade(num, '-8.4').msg, /두 배/); assert.match(grade(num, '-4200').msg, /자릿수/); assert.equal(grade(num, '모름').r, null);
  assert.equal(grade({ ...num, any: 1 }, '4.2').r, 'ok');
});
test('객관식', () => { const q = { t: 'mcq', a: 'C', why: { A: '왜' } }; assert.equal(grade(q, 'C').r, 'ok'); assert.deepEqual(grade(q, 'A'), { r: 'no', msg: '왜' }); });
test('틀리면 1일 뒤, 세 번 이어서 맞히면 복습에서 빠진다', () => {
  let p = review({}, false, '2026-12-27'); assert.equal(p.due, '2026-12-28'); assert.ok(inReview(p)); assert.ok(!isDue(p, '2026-12-27')); assert.ok(isDue(p, '2026-12-28'));
  p = review(p, true, '2026-12-28'); assert.equal(p.due, '2026-12-31'); p = review(p, true, '2026-12-31'); assert.equal(p.due, '2027-01-07'); assert.ok(inReview(p)); p = review(p, true, '2027-01-07'); assert.ok(!inReview(p));
  assert.ok(!inReview(review({}, true, '2026-12-27')));
});
test('같은 날 다시 맞혀도 복습 날짜가 밀리지 않는다', () => { const p = review(review({}, false, '2026-12-27'), true, '2026-12-27'); assert.equal(p.due, '2026-12-28'); assert.equal(p.box, 1); assert.equal(p.right, 1); });
test('날짜는 달과 해를 넘긴다', () => { assert.equal(addDays('2026-12-31', 1), '2027-01-01'); assert.equal(addDays('2028-02-28', 1), '2028-02-29'); });
test('문항 결과와 회독 수', () => { const I = { p: [{ k: 'a' }, { k: 'b' }] }; assert.equal(outcome(I, { a: { a: { r: 'ok' } } }), null); assert.equal(outcome(I, { a: { a: { r: 'ok' }, b: { r: 'stuck' } } }), false); assert.equal(outcome(I, { a: { a: { r: 'ok' }, b: { r: 'ok' } } }), true); assert.equal(passes({ m: 0b10101 }), 3); assert.equal(passes(), 0); });
test('기록은 문항마다 나중 것이 남는다', () => assert.deepEqual(merge({ x: { u: '2', n: 1 }, y: { u: '1' } }, { x: { u: '1', n: 9 }, z: { u: '5' } }), { x: { u: '2', n: 1 }, y: { u: '1' }, z: { u: '5' } }));
test('아주 작은 수도 크기를 가려 채점한다', () => { const q = { t: 'num', v: 2.99e-26, lo: 2.95e-26, hi: 3.03e-26, w: [[2.99e-23, 'g 단위다']] }; assert.equal(grade(q, '2.99e-26').r, 'ok'); assert.equal(grade(q, '1e-20').r, 'no'); assert.equal(grade(q, '5e-26').r, 'no'); assert.match(grade(q, '2.99e-23').msg, /g 단위/); });
