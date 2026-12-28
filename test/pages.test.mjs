import test from 'node:test';
import assert from 'node:assert/strict';
import { pages, PAGED } from '../src/pages.js';
import { UNITS } from '../src/topics.js';
test('쪽수: 24개 소단원과 도구 단원이 모두 있고 형식이 맞다', () => { for (const [c] of UNITS.flatMap((u) => u.t)) if (/\.\d$/.test(c)) { assert.ok(PAGED[c], c); for (let i = 1; i <= PAGED[c]; i++) assert.match(pages(c, 's' + i), /^교과서 \d+(–\d+)?(, \d+(–\d+)?)*쪽$/); } assert.equal(pages('A.E', 's1'), ''); });
