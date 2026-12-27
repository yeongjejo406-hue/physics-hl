import test from 'node:test';
import assert from 'node:assert/strict';
import { suvat, areas, shoot, G } from '../src/physics.js';
const near = (a, b, e) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('등가속도 운동: v² = u² + 2as', () => { for (const [u, a, t] of [[5, -2, 4], [-8, 1.5, 6], [0, 3, 2]]) { const r = suvat(u, a, t); near(r.v ** 2, u * u + 2 * a * r.s, 1e-9); } assert.equal(suvat(5, -2, 2).turn, null); near(suvat(5, -2, 4).turn, 2.5, 1e-12); assert.equal(suvat(5, 0, 4).turn, null); });
test('속도 그래프 넓이: 축을 지나는 구간을 나눈다', () => { const r = areas([[0, 4], [4, -4]]); near(r.disp, 0, 1e-12); near(r.dist, 8, 1e-12); const q = areas([[0, 2], [3, 2], [5, -2]]); near(q.disp, 6, 1e-12); near(q.dist, 8, 1e-12); });
test('저항이 없는 포물선은 해석해와 같다', () => { for (const [u, d, h] of [[20, 45, 0], [12, 30, 25], [15, 0, 40]]) { const r = shoot(u, d, h), uy = u * Math.sin((d * Math.PI) / 180), T = (uy + Math.sqrt(uy * uy + 2 * G * h)) / G; near(r.T, T, 1e-3); near(r.R, u * Math.cos((d * Math.PI) / 180) * T, 2e-2); near(r.H, h + (uy * uy) / (2 * G), 1e-3); near(r.v ** 2, u * u + 2 * G * h, 2e-2); } });
test('저항이 있으면 도달 거리와 착지 속력이 준다. 간격을 줄여도 값이 같다', () => { const a = shoot(20, 45, 10), b = shoot(20, 45, 10, 0.02), c = shoot(20, 45, 10, 0.02, 0.0005); assert.ok(b.R < a.R && b.v < a.v && b.H < a.H); near(b.R, c.R, 1e-2); near(b.T, c.T, 1e-3); });
test('오래 떨어지면 종단 속력 √(g/k)에 가까워진다', () => near(shoot(0.001, 0, 400, 0.1).v, Math.sqrt(G / 0.1), 1e-2));
