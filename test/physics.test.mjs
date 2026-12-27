import test from 'node:test';
import assert from 'node:assert/strict';
import { suvat, areas, shoot, G, mix, iceMix, ICE, planck, balance, gasStep, maxwell, vrms, RG } from '../src/physics.js';
const near = (a, b, e) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('등가속도 운동: v² = u² + 2as', () => { for (const [u, a, t] of [[5, -2, 4], [-8, 1.5, 6], [0, 3, 2]]) { const r = suvat(u, a, t); near(r.v ** 2, u * u + 2 * a * r.s, 1e-9); } assert.equal(suvat(5, -2, 2).turn, null); near(suvat(5, -2, 4).turn, 2.5, 1e-12); assert.equal(suvat(5, 0, 4).turn, null); });
test('속도 그래프 넓이: 축을 지나는 구간을 나눈다', () => { const r = areas([[0, 4], [4, -4]]); near(r.disp, 0, 1e-12); near(r.dist, 8, 1e-12); const q = areas([[0, 2], [3, 2], [5, -2]]); near(q.disp, 6, 1e-12); near(q.dist, 8, 1e-12); });
test('저항이 없는 포물선은 해석해와 같다', () => { for (const [u, d, h] of [[20, 45, 0], [12, 30, 25], [15, 0, 40]]) { const r = shoot(u, d, h), uy = u * Math.sin((d * Math.PI) / 180), T = (uy + Math.sqrt(uy * uy + 2 * G * h)) / G; near(r.T, T, 1e-3); near(r.R, u * Math.cos((d * Math.PI) / 180) * T, 2e-2); near(r.H, h + (uy * uy) / (2 * G), 1e-3); near(r.v ** 2, u * u + 2 * G * h, 2e-2); } });
test('저항이 있으면 도달 거리와 착지 속력이 준다. 간격을 줄여도 값이 같다', () => { const a = shoot(20, 45, 10), b = shoot(20, 45, 10, 0.02), c = shoot(20, 45, 10, 0.02, 0.0005); assert.ok(b.R < a.R && b.v < a.v && b.H < a.H); near(b.R, c.R, 1e-2); near(b.T, c.T, 1e-3); });
test('오래 떨어지면 종단 속력 √(g/k)에 가까워진다', () => near(shoot(0.001, 0, 400, 0.1).v, Math.sqrt(G / 0.1), 1e-2));
test('섞은 온도: 잃은 에너지 = 얻은 에너지', () => { const T = mix(60, 200, 900, 20); near(60 * (200 - T), 900 * (T - 20), 1e-9); });
test('얼음: 모든 경우에 에너지가 보존된다', () => { const H = (m, T, ice) => (ice ? m * (ICE.ci * T - ICE.L) : m * ICE.cw * T); for (const [mw, Tw, mi, Ti] of [[0.3, 25, 0.03, -5], [0.2, 15, 0.15, -20], [0.1, 5, 0.25, -30], [0.02, 1, 0.5, -30]]) { const r = iceMix(mw, Tw, mi, Ti), E0 = H(mw, Tw) + H(mi, Ti, true), E1 = H(r.left, Math.min(r.T, 0), true) + H(mw + mi - r.left, Math.max(r.T, 0)); near(E0, E1, 1e-6); } });
test('흑체: 봉우리는 빈의 법칙, 넓이는 T⁴', () => { const peak = (T) => { let b = 0, L = 0; for (let l = 100; l < 6000; l++) { const v = planck(l, T); if (v > b) { b = v; L = l; } } return L; }, area = (T) => { let s = 0; for (let l = 20; l < 200000; l += l < 5000 ? 2 : 50) s += planck(l, T) * (l < 5000 ? 2 : 50); return s; }; near(peak(3000) * 3000, 2.898e6, 3000); near(area(6000) / area(3000), 16, 0.1); });
test('에너지 균형: 지구의 값', () => { near(balance(0.3, 0.39), 288, 0.6); near(balance(0.3, 0), 254.5, 0.6); near(balance(0.3, 0, 2) / balance(0.3, 0), Math.SQRT1_2, 1e-9); });
test('기체의 상태 변화는 PV = nRT를 지킨다', () => { for (const m of ['0', '1', '2']) { const r = gasStep(1.5, 0.03, 300, 1.75, m); near(r.P2 * r.V2, 1.5 * RG * r.T2, 1e-6); if (m === '1') near(r.P, r.P2, 1e-6); } });
test('맥스웰 분포: 넓이 1, 제곱 평균이 rms²', () => { let a = 0, b = 0; for (let v = 0.5; v < 6000; v++) { const p = maxwell(v, 400, 0.02); a += p; b += p * v * v; } near(a, 1, 1e-4); near(Math.sqrt(b), vrms(400, 0.02), 0.1); });
