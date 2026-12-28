// 물리 사다리에서 옮긴 묶음의 짜임을 지킨다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BY, CON, IB, inTopic, codes } from '../src/lab/all.js';
import { IDS } from '../src/lab/ids.js';
import { UNITS } from '../src/topics.js';
const all = IB.flatMap((u) => u.t.map((t) => t.c));
test('ids.js와 실제 묶음이 같다', () => assert.deepEqual([...IDS].sort(), Object.keys(BY).sort()));
test('24개 소단원이 앱의 소단원과 같고 저마다 시뮬레이션이 있다', () => { assert.deepEqual(all, UNITS.flatMap((u) => u.t.map((t) => t[0])).filter((c) => /^[A-E]\.\d$/.test(c))); for (const c of all) assert.ok(inTopic(c).length, c); });
test('모든 시뮬레이션이 소단원에 속하고 화면에 쓰는 글이 있다', () => { assert.equal(CON.length, IDS.size); for (const c of CON) { assert.ok(codes(c).length, c.id); for (const k of ['t', 'en', 's', 'x', 'lim', 'how']) assert.ok(c[k], `${c.id} ${k}`); assert.ok(c.q.length && c.terms.length && c.sim.draw, c.id); } });
test('중력 가속도는 9.8, 단위는 m s⁻¹ 꼴', async () => { const { readFileSync, readdirSync } = await import('node:fs'); for (const f of readdirSync('src/lab/sims')) assert.doesNotMatch(readFileSync(`src/lab/sims/${f}`, 'utf8'), /9\.81|[^A-Za-z]m\/s/, f); });
