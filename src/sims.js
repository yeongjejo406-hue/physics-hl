// 예측 모드 시뮬레이션: 값을 먼저 적거나 '막힘'을 눌러야 결과가 보인다.
import { suvat, areas, shoot as calc, mix, iceMix, ICE, planck, balance, SB, SOLAR, gasStep, maxwell, vrms, process, carnot, pair, cell, shm, shmE, wave, snell, slits, orders, harmonic, forced, damped, doppler } from './physics.js';
import { frame, path } from './plot.js';
import { inl } from './text.js';
import { parseNum } from './grade.js';
import { pick, rng, f, pad, arrow } from './simkit.js';
import { A_SIMS } from './simsA.js';
import { R_SIMS } from './simsR.js';
import { D_SIMS } from './simsD.js';
import { D2_SIMS } from './simsD2.js';
import { D3_SIMS } from './simsD3.js';
import { D4_SIMS } from './simsD4.js';
import { E1_SIMS } from './simsE1.js';
import { E2_SIMS } from './simsE2.js';
import { E3_SIMS } from './simsE3.js';
import { E4_SIMS } from './simsE4.js';
import { E5_SIMS } from './simsE5.js';
import { T_SIMS } from './simsT.js';

const memo = new Map(), shoot = (...a) => { const k = a.join(); if (!memo.has(k)) { if (memo.size > 40) memo.clear(); memo.set(k, calc(...a)); } return memo.get(k); };
const at = (P, t) => { let i = Math.min(P.length - 1, Math.max(0, Math.round((t / P[P.length - 1][0]) * (P.length - 1)))); return P[i]; };

export const SIMS = {
  ...A_SIMS, ...R_SIMS, ...D_SIMS, ...D2_SIMS, ...D3_SIMS, ...D4_SIMS, ...E1_SIMS, ...E2_SIMS, ...E3_SIMS, ...E4_SIMS, ...E5_SIMS, ...T_SIMS,
  suvat: {
    t: '등가속도 운동', d: '처음 속도와 가속도만 보고 나중 속도, 변위, 방향이 바뀌는지를 예측한다.',
    p: { u: ['처음 속도 u', 'm s⁻¹', -10, 10, 1], a: ['가속도 a', 'm s⁻²', -4, 4, 0.5], T: ['시간 t', 's', 2, 8, 1] },
    fresh: () => { let q; do q = { u: rng(-10, 10), a: rng(-4, 4, 0.5), T: rng(2, 8) }; while (!q.a || !q.u); return q; },
    ask: (q) => { const r = suvat(q.u, q.a, q.T); return [{ l: '나중 속도 v', u: 'm s⁻¹', v: r.v, tol: 0.15, s: `$v=u+at=${f(q.u, 0)}+(${f(q.a)})(${q.T})$` }, { l: '변위 s', u: 'm', v: r.s, tol: 0.3, s: `$s=ut+\\tfrac12at^2=(${f(q.u, 0)})(${q.T})+\\tfrac12(${f(q.a)})(${q.T})^2$` }, { l: '도중에 방향이 바뀌는가?', o: ['바뀐다', '바뀌지 않는다'], v: r.turn ? '바뀐다' : '바뀌지 않는다', s: r.turn ? `$v=0$이 되는 시각 $t=-u/a=${f(r.turn, 2)}\\us$가 $0$과 $${q.T}\\us$ 사이에 있다.` : '이 시간 안에 $v=0$이 되지 않는다.' }]; },
    before: (q) => { const e = Math.max(2, Math.abs(q.u) * 1.4); return track([-1, 1], 0, q.u, e); },
    dur: (q) => q.T,
    draw(q, t, W) {
      const X = (z) => q.u * z + (q.a * z * z) / 2, V = (z) => q.u + q.a * z, N = 60, g = Array.from({ length: N + 1 }, (_, i) => (i / N) * q.T), xs = g.map(X), xr = pad(Math.min(0, ...xs), Math.max(0, ...xs)), vr = pad(Math.min(0, V(0), V(q.T)), Math.max(0, V(0), V(q.T)));
      const now = g.filter((z) => z <= t + 1e-9).concat(t), k = 0.09 * q.T;
      return track(xr, X(t), V(t), Math.max(Math.abs(V(0)), Math.abs(V(q.T)))) + `<div class="two">${frame({ xr: [0, q.T], yr: xr, xl: '시간 / s', yl: '변위 / m', w: W, h: 230 }, (x, y) => `<path class="gh" d="${path(g.map((z) => [z, X(z)]), x, y)}"/><path class="cv" d="${path(now.map((z) => [z, X(z)]), x, y)}"/><path class="tg" d="${path([[t - k, X(t) - k * V(t)], [t + k, X(t) + k * V(t)]], x, y)}"/><circle class="dt" cx="${x(t)}" cy="${y(X(t))}" r="5"/>`)}${frame({ xr: [0, q.T], yr: vr, xl: '시간 / s', yl: '속도 / m s⁻¹', w: W, h: 230 }, (x, y) => { const a = areas(now.length > 1 ? [[0, V(0)], [t, V(t)]] : [[0, V(0)], [1e-6, V(0)]]); return a.parts.map((p, i) => `<path class="${a.A[i] < 0 ? 'neg' : 'pos'}" d="${path([[p[0], 0], [p[0], p[1]], [p[2], p[3]], [p[2], 0]], x, y)}Z"/>`).join('') + `<path class="cv" d="${path([[0, V(0)], [q.T, V(q.T)]], x, y)}"/><circle class="dt" cx="${x(t)}" cy="${y(V(t))}" r="5"/>`; })}</div>`;
    },
    see: '주황색 선은 변위 그래프의 접선이다. 그 기울기가 오른쪽 속도 그래프의 높이와 같고, 색칠한 넓이(축 아래는 붉은색이고 음수)가 변위와 같다.',
  },
  vt: {
    t: '속도–시간 그래프 읽기', d: '매번 새로 만들어지는 속도–시간 그래프에서 변위, 이동 거리, 가속도를 읽는다.', p: null,
    fresh: () => { for (;;) { const n = pick([3, 4]), pts = [[0, rng(-4, 8, 2)]]; for (let i = 0; i < n; i++) { const [t, v] = pts[i]; pts.push([t + rng(2, 6, 2), pick([v, rng(-8, 8, 2)])]); } const r = areas(pts), S = pts.slice(1).map((p, i) => (p[1] - pts[i][1]) / (p[0] - pts[i][0])), j = S.findIndex((x) => x); if (r.dist > r.disp + 3 && r.disp !== 0 && j >= 0 && pts.at(-1)[0] <= 18) return { pts, j: pick(S.map((x, i) => (x ? i : -1)).filter((i) => i >= 0)) }; } },
    ask: (q) => { const r = areas(q.pts), [a, b] = [q.pts[q.j], q.pts[q.j + 1]], T = q.pts.at(-1)[0], sum = (z) => z.map((v, i) => (v < 0 ? '-' : i ? '+' : '') + f(Math.abs(v)).replace('.0', '')).join(''); return [{ l: `${T} s까지의 변위`, u: 'm', v: r.disp, tol: 0.6, s: `부호를 살려 더한다: $${sum(r.A.filter((v) => v))}$` }, { l: `${T} s까지의 이동 거리`, u: 'm', v: r.dist, tol: 0.6, s: `크기를 모두 더한다: $${sum(r.A.filter((v) => v).map(Math.abs))}$` }, { l: `${a[0]}~${b[0]} s의 가속도`, u: 'm s⁻²', v: (b[1] - a[1]) / (b[0] - a[0]), tol: 0.06, s: `기울기: $\\dfrac{${b[1]}-(${a[1]})}{${b[0]}-${a[0]}}$` }]; },
    before: (q, W, F) => vtPlot(q, 0, F, false), dur: () => 4,
    draw(q, t, W, T) {
      const r = areas(q.pts), end = q.pts.at(-1)[0], z = (t / T) * end; let c = 0; const s = [[0, 0]];
      r.parts.forEach(([a, x, b, y]) => { for (let i = 1; i <= 12; i++) { const h = ((b - a) * i) / 12; s.push([a + h, c + x * h + ((y - x) / (b - a)) * h * h / 2]); } c += ((x + y) / 2) * (b - a); });
      const yr = pad(Math.min(0, ...s.map((p) => p[1])), Math.max(0, ...s.map((p) => p[1])));
      return `<div class="two">${vtPlot(q, z, W, true)}${frame({ xr: [0, end], yr, xl: '시간 / s', yl: '변위 / m', w: W, h: 270 }, (x, y) => `<path class="gh" d="${path(s, x, y)}"/><path class="cv" d="${path(s.filter((p) => p[0] <= z + 1e-9), x, y)}"/>`)}</div>`;
    },
    see: '속도가 시간축을 지나는 순간 변위 그래프는 봉우리나 골이 된다. 변위는 부호를 살린 넓이의 합, 이동 거리는 넓이 크기의 합이다.',
  },
  proj: {
    t: '포물선 운동', d: '처음 속력, 각도, 높이를 보고 비행 시간, 최고 높이, 도달 거리를 예측한다. 공기 저항을 넣으면 무엇이 어떻게 달라지는지도 고른다.',
    p: { u: ['처음 속력', 'm s⁻¹', 5, 30, 1], a: ['수평면 위로 잰 각', '°', 0, 80, 5], h: ['출발 높이', 'm', 0, 40, 5] }, modes: [['0', '공기 저항 없음'], ['1', '공기 저항 있음']],
    fresh: () => { let q; do q = { u: rng(8, 28), a: rng(0, 75, 5), h: rng(0, 40, 5) }; while (!q.h && q.a < 15); return q; },
    ask(q, m) {
      const A = shoot(q.u, q.a, q.h), r = Math.PI / 180;
      if (m === '1') { const B = shoot(q.u, q.a, q.h, 0.02), O = ['줄어든다', '거의 같다(1% 안)', '늘어난다'], c = (x, y) => (y < x * 0.99 ? O[0] : y > x * 1.01 ? O[2] : O[1]); return [{ l: '도달 거리', o: O, v: c(A.R, B.R), s: `${f(A.R)} m에서 ${f(B.R)} m로 바뀐다. 저항이 수평 속도를 계속 줄인다.` }, { l: '최고 높이(지면에서)', o: O, v: c(A.H, B.H), s: `${f(A.H)} m에서 ${f(B.H)} m로 바뀐다.${q.a ? ' 올라가는 동안 저항의 연직 성분이 중력과 같은 방향이라 더 일찍 멈춘다.' : ' 수평으로 던지면 출발점이 가장 높다.'}` }, { l: '비행 시간', o: O, v: c(A.T, B.T), s: `${f(A.T, 2)} s에서 ${f(B.T, 2)} s로 바뀐다. 올라가는 높이가 줄면 짧아지고, 떨어지는 동안의 저항은 시간을 늘린다. 어느 쪽이 큰지는 각도와 높이에 달려 있다.` }]; }
      return [{ l: '비행 시간', u: 's', v: A.T, tol: 0.06, s: `$${f(q.h, 0)}+${f(q.u, 0)}\\sin${q.a}^\\circ\\,t-4.9t^2=0$의 양의 근` }, { l: '최고 높이(지면에서)', u: 'm', v: A.H, tol: 0.25, s: `$${f(q.h, 0)}+\\dfrac{(${f(q.u, 0)}\\sin${q.a}^\\circ)^2}{2\\times9.8}$` }, { l: '도달 거리', u: 'm', v: A.R, tol: 0.6, s: `$${f(q.u, 0)}\\cos${q.a}^\\circ\\times${f(A.T, 2)}$` }];
    },
    before: (q, W, w) => { const e = Math.max(10, q.h * 1.3); return frame({ xr: [0, e * 1.8], yr: [0, e], xl: '수평 거리 / m', yl: '높이 / m', w, h: 250 }, (x, y) => { const k = e * 0.35, r = (q.a * Math.PI) / 180; return `<path class="wl" d="M${x(0)} ${y(q.h)}V${y(0)}"/>${arrow(x(0), y(q.h), x(k * Math.cos(r)), y(q.h) + (x(0) - x(k)) * Math.sin(r))}<circle class="dt" cx="${x(0)}" cy="${y(q.h)}" r="6"/>`; }); },
    dur: (q, m) => Math.min(6, Math.max(2.4, shoot(q.u, q.a, q.h).T)),
    draw(q, t, W, T, m, w) {
      const A = shoot(q.u, q.a, q.h), B = m === '1' ? shoot(q.u, q.a, q.h, 0.02) : null, real = (t / T) * Math.max(A.T, B?.T || 0), thin = (P) => P.filter((_, i) => i % 12 === 0 || i === P.length - 1).map((p) => [p[1], p[2]]), upto = (o) => o.P.filter((p) => p[0] <= real + 1e-9), a = at(A.P, Math.min(real, A.T));
      return frame({ xr: [0, Math.max(A.R, 1) * 1.06], yr: [0, A.H * 1.12], xl: '수평 거리 / m', yl: '높이 / m', w, h: 320 }, (x, y) => { const k = 26 / q.u; return `<path class="wl" d="M${x(0)} ${y(q.h)}V${y(0)}"/><path class="gh" d="${path(thin(A.P), x, y)}"/><path class="${B ? 'c2' : 'cv'}" d="${path(thin(upto(A)), x, y)}"/>${B ? `<path class="cv" d="${path(thin(upto(B)), x, y)}"/>` : ''}${B ? '' : arrow(x(a[1]), y(a[2]), x(a[1]) + a[3] * k, y(a[2])) + arrow(x(a[1]), y(a[2]), x(a[1]), y(a[2]) - a[4] * k)}<circle class="dt" cx="${x(a[1])}" cy="${y(a[2])}" r="5"/>${B ? (() => { const b = at(B.P, Math.min(real, B.T)); return `<circle class="dt" cx="${x(b[1])}" cy="${y(b[2])}" r="5"/>`; })() : ''}`; });
    },
    see: (m) => (m === '1' ? '빨간 선이 공기 저항이 있을 때, 파란 점선이 없을 때다. 저항은 속력의 제곱에 비례한다고 놓았다(계수 0.02 m⁻¹).' : '수평 화살표의 길이는 변하지 않고 연직 화살표만 일정하게 변한다.'),
  },
  mix: {
    t: '섞은 뒤의 온도', d: '뜨거운 금속을 찬물에 넣는다. 질량과 비열을 보고 최종 온도와 어느 쪽의 온도가 더 많이 변하는지를 예측한다. 물의 비열은 4200 J kg⁻¹ K⁻¹이다.',
    p: { m: ['금속의 질량', 'g', 50, 500, 50], c: ['금속의 비열', 'J kg⁻¹ K⁻¹', 100, 1000, 50], T: ['금속의 처음 온도', '°C', 50, 300, 10], w: ['물의 질량', 'g', 100, 500, 50], u: ['물의 처음 온도', '°C', 5, 40, 5] },
    fresh: () => ({ m: rng(100, 500, 50), c: rng(150, 1000, 50), T: rng(80, 300, 10), w: rng(100, 400, 50), u: rng(5, 30, 5) }),
    ask: (q) => { const A = (q.m / 1000) * q.c, B = (q.w / 1000) * 4200, T = mix(A, q.T, B, q.u); return [{ l: '최종 온도', u: '°C', v: T, tol: 0.6, s: `$${f(A, 1)}\\,(${q.T}-T)=${f(B, 0)}\\,(T-${q.u})$. 양쪽의 수는 $mc$다.` }, { l: '온도가 더 많이 변하는 쪽', o: ['금속', '물', '같다'], v: Math.abs(A - B) < 1e-9 ? '같다' : A < B ? '금속' : '물', s: `$mc$가 작은 쪽이 더 많이 변한다. 금속 $${f(A, 0)}$, 물 $${f(B, 0)}\\,\\mathrm{J\\,K^{-1}}$` }, { l: '물이 얻은 에너지', u: 'kJ', v: (B * (T - q.u)) / 1000, tol: 0.2, s: `$Q=mc\\Delta T=${f(B, 0)}\\times(${f(T)}-${q.u})$. 금속이 잃은 에너지와 같다.` }]; },
    before: (q, W, F) => mixPlot(q, 0, F, false), dur: () => 4, draw: (q, t, W, T, m, F) => mixPlot(q, t / T, F, true),
    see: '빨간 선이 금속, 파란 점선이 물이다. 두 선은 가운데가 아니라 $mc$가 큰 쪽의 처음 온도에 가까운 곳에서 만난다. 시간축은 모양만 나타내며 실제 속도는 접촉 상태에 따라 다르다.',
  },
  ice: {
    t: '물에 얼음 넣기', d: '얼음이 모두 녹는지와 최종 온도를 예측한다. 얼음의 비열 2100, 물의 비열 4200 J kg⁻¹ K⁻¹, 융해 비잠열 334 kJ kg⁻¹이다.',
    p: { w: ['물의 질량', 'g', 100, 500, 50], u: ['물의 온도', '°C', 5, 60, 5], m: ['얼음의 질량', 'g', 10, 250, 10], i: ['얼음의 온도', '°C', -30, 0, 5] },
    fresh: () => ({ w: rng(150, 400, 50), u: rng(10, 40, 5), m: rng(20, 200, 10), i: rng(-20, 0, 5) }),
    ask: (q) => { const r = iceMix(q.w / 1000, q.u, q.m / 1000, q.i), a = ((q.m / 1000) * ICE.ci * -q.i) / 1000, b = ((q.m / 1000) * ICE.L) / 1000, h = ((q.w / 1000) * ICE.cw * q.u) / 1000; return [{ l: '얼음이 모두 녹는가?', o: ['모두 녹는다', '남는다'], v: r.left > 1e-9 ? '남는다' : '모두 녹는다', s: `물이 $0\\,^\\circ\\mathrm C$까지 식으며 줄 수 있는 에너지 $${f(h)}\\,\\mathrm{kJ}$, 얼음을 데우고 녹이는 데 드는 에너지 $${f(a)}+${f(b)}=${f(a + b)}\\,\\mathrm{kJ}$` }, { l: '최종 온도', u: '°C', v: r.T, tol: 0.4, s: r.left > 1e-9 ? '얼음과 물이 함께 있으므로 $0\\,^\\circ\\mathrm C$이다.' : `$T=\\dfrac{(${f(h)}-${f(a + b)})\\times10^3}{${f((q.w + q.m) / 1000, 2)}\\times4200}$` }, { l: '남은 얼음의 질량', u: 'g', v: r.left * 1000, tol: 3, s: r.left > 1e-9 ? `$${q.m}\\,\\mathrm g$에서 녹은 $\\dfrac{(${f(h)}-${f(a)})\\times10^3}{334\\,000}\\,\\mathrm{kg}$을 뺀다.` : '모두 녹아 남지 않는다.' }]; },
    before: (q, W, F) => icePlot(q, 0, F, false), dur: () => 4.5, draw: (q, t, W, T, m, F) => icePlot(q, t / T, F, true),
    see: '파란 점선이 물, 빨간 선이 얼음이다. 얼음이 녹는 동안 빨간 선은 $0\\,^\\circ\\mathrm C$에 머문다. 가로축은 옮겨 간 에너지의 비율이다.',
  },
  bb: {
    t: '흑체의 스펙트럼', d: '흑체의 온도를 올리면 봉우리의 파장과 전체 일률이 어떻게 바뀌는지 예측한다.',
    p: { a: ['처음 온도', 'K', 2000, 8000, 250], b: ['나중 온도', 'K', 2000, 8000, 250] },
    fresh: () => { let q; do q = { a: rng(2500, 5500, 250), b: rng(3000, 8000, 250) }; while (q.b < q.a + 500 || q.b > 1.7 * q.a); return q; },
    ask: (q) => { const l = 2.9e6 / q.b; return [{ l: '나중 온도에서 봉우리의 파장', u: 'nm', v: l, tol: 12, s: `$\\lambda_\\text{max}=\\dfrac{2.9\\times10^{-3}}{${q.b}}$` }, { l: '그 봉우리가 있는 영역', o: ['자외선', '가시광선', '적외선'], v: l < 400 ? '자외선' : l > 700 ? '적외선' : '가시광선', s: '가시광선은 약 400~700 nm다.' }, { l: '1 m²가 내는 일률은 처음의 몇 배인가?', u: '배', v: (q.b / q.a) ** 4, tol: 0.1, s: `$\\left(\\dfrac{${q.b}}{${q.a}}\\right)^4$` }]; },
    before: (q, W, F) => bbPlot(q, 0, F, false), dur: () => 4, draw: (q, t, W, T, m, F) => bbPlot(q, t / T, F, true),
    see: '파란 점선이 처음 온도, 빨간 선이 나중 온도의 스펙트럼이다. 빨간 선은 모든 파장에서 처음과 달라지고, 봉우리는 온도가 높을수록 왼쪽으로 간다. 세로축은 두 온도에 같은 눈금을 쓴다. 색띠는 가시광선이다.',
  },
  clim: {
    t: '행성의 에너지 균형', d: '알베도, 온실 기체가 지표로 돌려보내는 비율 k, 태양까지의 거리를 바꾼다. 행성은 a = 0.30, k = 0.39, 1 AU의 평형 온도에서 출발한다. 새 평형 온도를 예측한다.',
    p: { a: ['알베도 a', '', 0.05, 0.8, 0.05], k: ['돌아오는 비율 k', '', 0, 0.7, 0.05], d: ['태양까지의 거리', 'AU', 0.7, 1.6, 0.1] },
    fresh: () => { let q; do q = { a: rng(0.1, 0.6, 0.05), k: rng(0.1, 0.6, 0.05), d: rng(0.8, 1.4, 0.1) }; while (Math.abs(balance(q.a, q.k, q.d) - 288.2) < 6); return q; },
    ask: (q) => { const T = balance(q.a, q.k, q.d), I = ((1 - q.a) * SOLAR) / 4 / q.d ** 2, T0 = balance(0.3, 0.39); return [{ l: '온도는 어떻게 되는가?', o: ['올라간다', '내려간다'], v: T > T0 ? '올라간다' : '내려간다', s: `처음 온도 $${f(T0, 0)}\\,\\mathrm K$에서 새 평형 온도 $${f(T, 0)}\\,\\mathrm K$로 바뀐다.` }, { l: '새 평형에서 흡수하는 평균 세기', u: 'W m⁻²', v: I, tol: 3, s: `$(1-a)\\dfrac{S}{4d^2}=(1-${f(q.a, 2)})\\times\\dfrac{1360}{4\\times${f(q.d, 1)}^2}$` }, { l: '새 평형 온도', u: 'K', v: T, tol: 2, s: `$T=\\left(\\dfrac{${f(I, 0)}}{(1-${f(q.k, 2)})\\times5.67\\times10^{-8}}\\right)^{1/4}$` }]; },
    before: (q, W, F) => climPlot(q, 0, F, false), dur: () => 5,
    draw: (q, t, W, T, m) => `<div class="two">${climPlot(q, t / T, W, true)}${climPlot(q, t / T, W, true, true)}</div>`,
    see: '오른쪽 그래프에서 빨간 선은 우주로 나가는 세기, 파란 점선은 흡수하는 세기다. 두 선이 만나면 온도가 더 변하지 않는다. $k$만 바꾸면 평형에서 나가는 세기는 그대로이고 온도만 달라진다. 시간축은 모양만 나타낸다.',
  },
  gas: {
    t: '이상기체의 상태 변화', d: '기체의 양은 일정하다. 배율만큼 부피(등온, 등압) 또는 압력(등적)을 바꾼 뒤의 상태를 예측한다. 등압은 압력이 일정한 변화다.',
    p: { n: ['기체의 양', 'mol', 0.5, 3, 0.5], V: ['처음 부피', 'L', 10, 60, 5], T: ['처음 온도', '°C', 0, 200, 10], x: ['배율', '배', 0.5, 2.5, 0.25] }, modes: [['0', '등온'], ['1', '등압'], ['2', '등적']],
    fresh: () => ({ n: rng(0.5, 3, 0.5), V: rng(15, 50, 5), T: rng(0, 120, 10), x: pick([0.5, 0.75, 1.25, 1.5, 2, 2.5]) }),
    ask: (q, m) => { const K = q.T + 273, r = gasStep(q.n, q.V / 1000, K, q.x, m); return [{ l: '처음 압력', u: 'kPa', v: r.P / 1000, tol: 1, s: `$P=\\dfrac{nRT}{V}=\\dfrac{${f(q.n)}\\times8.31\\times${K}}{${q.V}\\times10^{-3}}$` }, { l: '나중 압력', u: 'kPa', v: r.P2 / 1000, tol: 1, s: m === '0' ? `$P_2=P_1\\dfrac{V_1}{V_2}=\\dfrac{${f(r.P / 1000)}}{${f(q.x, 2)}}$` : m === '1' ? '압력이 일정하다.' : `압력이 $${f(q.x, 2)}$배가 된다.` }, { l: '나중 온도', u: '°C', v: r.T2 - 273, tol: 2, s: m === '0' ? '온도가 일정하다.' : `$T_2=${f(q.x, 2)}\\times${K}=${f(r.T2, 0)}\\,\\mathrm K$에서 $273$을 뺀다.` }]; },
    before: (q, W, F, m) => pvPlot(q, 0, F, false, m), dur: () => 4, draw: (q, t, W, T, m, F) => pvPlot(q, t / T, F, true, m),
    see: (m) => (m === '0' ? '점이 처음 온도의 등온선(회색 점선)을 따라 움직인다.' : m === '1' ? '점이 수평으로 움직이며 다른 등온선으로 건너간다. 부피와 절대온도가 같은 배율로 변한다.' : '점이 연직으로 움직이며 다른 등온선으로 건너간다. 압력과 절대온도가 같은 배율로 변한다.'),
  },
  mb: {
    t: '분자의 속력 분포', d: '온도와 몰 질량으로 rms 속력을 예측한다. 파란 점선은 300 K의 질소(28 g mol⁻¹)다.',
    p: { T: ['온도', 'K', 100, 1000, 50], M: ['몰 질량', 'g mol⁻¹', 2, 132, 2] },
    fresh: () => ({ T: rng(150, 900, 50), M: pick([4, 18, 20, 28, 32, 40, 44, 84]) }),
    ask: (q) => { const v = vrms(q.T, q.M / 1000), w = vrms(300, 0.028); return [{ l: 'rms 속력', u: 'm s⁻¹', v, tol: 5, s: `$v=\\sqrt{\\dfrac{3RT}{M}}=\\sqrt{\\dfrac{3\\times8.31\\times${q.T}}{${f(q.M / 1000, 3)}}}$. 몰 질량은 kg으로 바꾼다.` }, { l: '기준 질소와 비교한 평균 운동 에너지', o: ['더 크다', '같다', '더 작다'], v: q.T > 300 ? '더 크다' : q.T < 300 ? '더 작다' : '같다', s: '평균 운동 에너지는 온도만으로 정해진다. 몰 질량과 관계없다.' }, { l: '절대온도를 4배로 하면 rms 속력은?', o: ['2배', '4배', '16배'], v: '2배', s: `$v\\propto\\sqrt T$이므로 $\\sqrt4=2$배다. 기준 질소의 rms 속력은 $${f(w, 0)}\\,\\mathrm{m\\,s^{-1}}$다.` }]; },
    before: (q, W, F) => mbPlot(q, 0, F, false), dur: () => 3.5, draw: (q, t, W, T, m, F) => mbPlot(q, t / T, F, true),
    see: '빨간 선 아래의 넓이는 언제나 1이다. 분포가 넓어지면 봉우리는 낮아진다. 세로 점선이 rms 속력이고, 봉우리보다 오른쪽에 있다.',
  },
  proc: {
    t: '제1법칙과 네 과정', d: '단원자 이상기체다. 부피(등적은 압력)를 배율만큼 바꿀 때 온도, 일, 열의 부호와 크기를 예측한다. W는 기체가 한 일이다.',
    p: { n: ['기체의 양', 'mol', 0.1, 1, 0.1], V: ['처음 부피', 'L', 2, 20, 1], T: ['처음 온도', 'K', 200, 600, 20], x: ['배율', '배', 0.5, 2.5, 0.25] }, modes: [['0', '등온'], ['1', '단열'], ['2', '등압'], ['3', '등적']],
    fresh: () => ({ n: rng(0.1, 0.8, 0.1), V: rng(4, 16), T: rng(260, 500, 20), x: pick([0.5, 0.75, 1.5, 2, 2.5]) }),
    ask: (q, m) => {
      const r = process(q.n, q.V / 1000, q.T, q.x, m), x = f(q.x, 2), sg = (v) => (Math.abs(v) < 1e-9 ? '0이다' : v > 0 ? '들어온다' : '나간다');
      return [{ l: '나중 온도', u: 'K', v: r.T2, tol: 4, s: m === '0' ? '온도가 일정하다.' : m === '1' ? `$TV^{2/3}$이 일정하다. $T_2=${q.T}\\times${x}^{-2/3}$` : `$T_2=${x}\\times${q.T}$` },
        { l: '내부 에너지 변화 ΔU', u: 'J', v: r.U, tol: Math.max(2, Math.abs(r.U) * 0.03), s: `$\\Delta U=\\tfrac32nR\\Delta T=1.5\\times${f(q.n)}\\times8.31\\times(${f(r.T2 - q.T, 0)})$` },
        { l: '기체가 한 일 W', u: 'J', v: r.W, tol: Math.max(2, Math.abs(r.W) * (m === '0' ? 0.12 : 0.03)), s: m === '0' ? '색칠한 넓이다. 곡선이므로 칸을 세어 어림한다. (교과서 범위 밖의 식 $nRT\\ln\\frac{V_2}{V_1}$로 계산했다)' : m === '1' ? '$Q=0$이므로 $W=-\\Delta U$다.' : m === '2' ? `$W=P\\Delta V=${f(r.P / 1000)}\\times10^3\\times(${f(q.V * (q.x - 1))})\\times10^{-3}$` : '부피가 일정하므로 $0$이다.' },
        { l: '열의 방향', o: ['들어온다', '0이다', '나간다'], v: sg(r.Q), s: `$Q=\\Delta U+W=${f(r.Q, 0)}\\,\\mathrm J$` }];
    },
    before: (q, W, F, m) => procPlot(q, 0, F, false, m), dur: () => 4, draw: (q, t, W, T, m, F) => procPlot(q, t / T, F, true, m),
    see: (m) => ({ 0: '점이 등온선(회색 점선)을 따라간다. 내부 에너지가 변하지 않으므로 받은 열이 모두 일이 된다.', 1: '점이 등온선보다 가파르게 움직이며 다른 등온선으로 건너간다. 열이 없으므로 일한 만큼 내부 에너지가 변한다.', 2: '넓이가 직사각형이다. 받은 열의 5분의 3이 내부 에너지, 5분의 2가 일이 된다.', 3: '연직으로 움직이므로 넓이가 없다. 받은 열이 모두 내부 에너지가 된다.' })[m],
  },
  carnot: {
    t: '카르노 순환', d: '두 열원의 온도와 한 순환의 열로 효율과 일을 예측한다. 온도는 섭씨로 주어진다.',
    p: { h: ['뜨거운 열원', '°C', 100, 500, 20], c: ['차가운 열원', '°C', -20, 80, 5], Q: ['한 순환의 열', 'J', 100, 2000, 100] }, modes: [['0', '열기관'], ['1', '냉장고']],
    fresh: () => ({ h: rng(120, 420, 20), c: rng(-10, 60, 5), Q: rng(200, 1500, 100) }),
    ask: (q, m) => {
      const h = q.h + 273, c = q.c + 273, e = 1 - c / h;
      return m === '0' ? [{ l: '효율', u: '', v: e, tol: 0.01, s: `$\\eta=1-\\dfrac{${c}}{${h}}$` }, { l: '한 순환의 일 (받은 열은 위의 값)', u: 'J', v: q.Q * e, tol: q.Q * 0.015, s: `$W=\\eta Q_h=${f(e, 3)}\\times${q.Q}$` }, { l: '버리는 열', u: 'J', v: q.Q * (1 - e), tol: q.Q * 0.015, s: '$Q_c=Q_h-W$' }]
        : [{ l: '뜨거운 쪽에 주는 열 (차가운 쪽에서 빼낸 열은 위의 값)', u: 'J', v: (q.Q * h) / c, tol: q.Q * 0.02, s: `$Q_h=Q_c\\dfrac{T_h}{T_c}=${q.Q}\\times\\dfrac{${h}}{${c}}$` }, { l: '필요한 일', u: 'J', v: q.Q * (h / c - 1), tol: q.Q * 0.02, s: '$W=Q_h-Q_c$' }, { l: '순환의 방향', o: ['시계 방향', '시계 반대 방향'], v: '시계 반대 방향', s: '낮은 온도에서 팽창하고 높은 온도에서 압축하므로 알짜일이 음수다.' }];
    },
    before: (q, W, F, m) => carnotPlot(q, 0, F, false, m), dur: () => 6, draw: (q, t, W, T, m, F) => carnotPlot(q, t / T, F, true, m),
    see: '붉은 선은 뜨거운 쪽 등온 과정, 파란 선은 차가운 쪽 등온 과정이다. 열은 이 두 구간에서만 드나든다. 회색 선은 단열 과정이다. 온도 차가 클수록 고리의 넓이가 커진다.',
  },
  circ: {
    t: '직렬과 병렬', d: '저항 둘과 이상적인 전지로 된 회로다. 전체 저항, 전류, 전위차, 일률을 예측한다. 점의 빠르기는 그 도선의 전류에 비례한다.',
    p: { V: ['전지', 'V', 2, 12, 1], a: ['저항 A', 'Ω', 1, 20, 1], b: ['저항 B', 'Ω', 1, 20, 1] }, modes: [['0', '직렬'], ['1', '병렬']],
    fresh: () => { let q; do q = { V: rng(3, 12), a: rng(2, 20), b: rng(2, 20) }; while (q.a === q.b); return q; },
    ask: (q, m) => {
      const r = pair(q.V, q.a, q.b, m), S = m === '0', A = r.p1 > r.p2 ? 'A' : r.p1 < r.p2 ? 'B' : '같다';
      return [{ l: '전체 저항', u: 'Ω', v: r.R, tol: 0.1, s: S ? `$R=${q.a}+${q.b}$` : `$R=\\dfrac{${q.a}\\times${q.b}}{${q.a}+${q.b}}$` }, { l: '전지의 전류', u: 'A', v: r.I, tol: Math.max(0.02, r.I * 0.03), s: `$I=\\dfrac{${q.V}}{${f(r.R, 2)}}$` },
        S ? { l: 'A 양단의 전위차', u: 'V', v: r.v1, tol: Math.max(0.05, r.v1 * 0.03), s: `$V_A=${q.V}\\times\\dfrac{${q.a}}{${q.a + q.b}}$` } : { l: 'A의 전류', u: 'A', v: r.i1, tol: Math.max(0.02, r.i1 * 0.03), s: `$I_A=\\dfrac{${q.V}}{${q.a}}$` },
        { l: '일률이 더 큰 저항', o: ['A', 'B', '같다'], v: A, s: S ? '전류가 같으므로 $P=I^2R$에서 저항이 큰 쪽이다.' : '전위차가 같으므로 $P=V^2/R$에서 저항이 작은 쪽이다.' }];
    },
    before: (q, W, F, m) => circPlot(q, 0, false, m), dur: () => 6, draw: (q, t, W, T, m) => circPlot(q, t, true, m),
    see: (m) => (m === '0' ? '모든 곳에서 점의 빠르기가 같다. 전류가 같고 전위차가 저항의 비로 나뉜다.' : '갈림길에서 점이 나뉜다. 저항이 작은 쪽의 점이 더 빠르다. 두 저항의 전위차는 전지의 전압과 같다.'),
  },
  cell: {
    t: '내부 저항이 있는 전지', d: '기전력과 내부 저항이 정해진 전지에 외부 저항 R을 연결한다. 전류, 단자 전위차, 외부로 전달되는 일률을 예측한다.',
    p: { e: ['기전력', 'V', 1.5, 12, 0.5], r: ['내부 저항', 'Ω', 0.5, 6, 0.5], R: ['외부 저항 R', 'Ω', 0.5, 20, 0.5] },
    fresh: () => { let q; do q = { e: rng(3, 12, 0.5), r: rng(0.5, 5, 0.5), R: rng(1, 15, 0.5) }; while (q.r === q.R); return q; },
    ask: (q) => { const c = cell(q.e, q.r, q.R); return [{ l: '전류', u: 'A', v: c.I, tol: Math.max(0.02, c.I * 0.03), s: `$I=\\dfrac{${f(q.e)}}{${f(q.R)}+${f(q.r)}}$` }, { l: '단자 전위차', u: 'V', v: c.V, tol: Math.max(0.05, c.V * 0.03), s: `$V=\\varepsilon-Ir=${f(q.e)}-${f(c.I, 2)}\\times${f(q.r)}$` }, { l: '외부 일률', u: 'W', v: c.P, tol: Math.max(0.05, c.P * 0.04), s: `$P=I^2R=${f(c.I, 2)}^2\\times${f(q.R)}$` }, { l: 'R을 지금보다 조금 키우면 외부 일률은?', o: ['커진다', '작아진다'], v: q.R < q.r ? '커진다' : '작아진다', s: `외부 일률은 $R=r=${f(q.r)}\\,\\Omega$일 때 최대다. 지금 $R=${f(q.R)}\\,\\Omega$이다.` }]; },
    before: (q, W) => cellPlot(q, 0, W, false), dur: () => 4, draw: (q, t, W, T) => cellPlot(q, t / T, W, true),
    see: '왼쪽: 세로축 절편이 기전력, 기울기가 −r이다. 오른쪽: 외부 저항이 0부터 커질 때 외부 일률은 R = r(점선)에서 최대가 된다.',
  },
  shm: {
    t: '단순조화운동', d: '평형 위치에서 양의 방향(용수철은 위쪽)으로 출발한다. 주기, 최대 속력, 최대 가속도를 예측한다.',
    p: { m: ['질량', 'kg', 0.1, 2, 0.1], k: ['용수철 상수', 'N m⁻¹', 5, 50, 5], l: ['줄의 길이 (단진자)', 'm', 0.2, 2, 0.1], x: ['진폭', 'cm', 2, 15, 1] }, modes: [['0', '용수철'], ['1', '단진자']],
    fresh: () => ({ m: rng(0.2, 2, 0.1), k: rng(5, 40, 5), l: rng(0.5, 2, 0.1), x: rng(3, 14) }),
    ask: (q, m) => { const w = shmW(q, m), T = (2 * Math.PI) / w, W = f(w, 2); return [{ l: '주기', u: 's', v: T, tol: T * 0.03, s: m === '0' ? `$T=2\\pi\\sqrt{\\dfrac{${f(q.m)}}{${q.k}}}$` : `$T=2\\pi\\sqrt{\\dfrac{l}{g}}=2\\pi\\sqrt{\\dfrac{${f(q.l)}}{9.8}}$` }, { l: '최대 속력', u: 'cm s⁻¹', v: w * q.x, tol: w * q.x * 0.03, s: `$v=\\omega x_0=${W}\\times${q.x}$` }, { l: '최대 가속도', u: 'm s⁻²', v: (w * w * q.x) / 100, tol: (w * w * q.x) / 100 * 0.04, s: `$a=\\omega^2x_0=${W}^2\\times${f(q.x / 100, 2)}$` }, { l: '진폭을 두 배로 하면 주기는?', o: ['길어진다', '그대로다', '짧아진다'], v: '그대로다', s: '주기의 식에 진폭이 없다. (단진자는 진폭이 작을 때만)' }]; },
    before: (q, W, F, m) => shmPlot(q, 0, F, false, m), dur: (q, m) => Math.min(9, Math.max(3, (4 * Math.PI) / shmW(q, m))), draw: (q, t, W, T, m, F) => shmPlot(q, t, F, true, m),
    see: '붉은 선은 변위, 파란 점선은 속도다(크기는 각각의 최댓값에 맞췄다). 변위가 0일 때 속도가 최대이고, 변위가 최대일 때 속도가 0이다.',
  },
  shme: {
    t: '단순조화운동의 에너지', d: '용수철에 매인 물체다. 주어진 변위에서 퍼텐셜 에너지, 운동 에너지, 속력을 예측한다.',
    p: { m: ['질량', 'kg', 0.1, 2, 0.1], k: ['용수철 상수', 'N m⁻¹', 20, 400, 20], x: ['진폭', 'cm', 5, 20, 1], r: ['변위 ÷ 진폭', '배', 0, 0.9, 0.1] },
    fresh: () => ({ m: rng(0.2, 2, 0.1), k: rng(40, 400, 20), x: rng(6, 20), r: rng(0.2, 0.8, 0.1) }),
    ask: (q) => { const E = shmE(q.m, Math.sqrt(q.k / q.m), q.x / 100, (q.x * q.r) / 100), X = f((q.x * q.r) / 100, 3); return [{ l: '전체 에너지', u: 'J', v: E.T, tol: E.T * 0.03, s: `$E_T=\\tfrac12kx_0^2=\\tfrac12\\times${q.k}\\times${f(q.x / 100, 2)}^2$` }, { l: '이 변위의 퍼텐셜 에너지', u: 'J', v: E.p, tol: E.T * 0.03, s: `$E_p=\\tfrac12kx^2=\\tfrac12\\times${q.k}\\times${X}^2$` }, { l: '이 변위의 운동 에너지', u: 'J', v: E.k, tol: E.T * 0.03, s: '$E_k=E_T-E_p$' }, { l: '이 변위의 속력', u: 'm s⁻¹', v: Math.sqrt((2 * E.k) / q.m), tol: Math.sqrt((2 * E.k) / q.m) * 0.03, s: `$v=\\sqrt{\\dfrac{2E_k}{m}}=\\sqrt{\\dfrac{2\\times${f(E.k, 3)}}{${f(q.m)}}}$` }]; },
    before: (q, W) => shmePlot(q, 0, W, false), dur: () => 5, draw: (q, t, W, T) => shmePlot(q, t / T, W, true),
    see: '왼쪽: 변위에 대한 에너지. 붉은 선이 운동 에너지, 파란 점선이 퍼텐셜 에너지다. 두 선은 진폭의 0.71배에서 만난다. 오른쪽: 진동 한 번 동안 두 에너지는 두 번씩 최대가 된다.',
  },
  wave: {
    t: '나아가는 파동', d: '파동이 왼쪽에서 오른쪽으로 나아간다. 속력, 두 입자의 위상차, 처음에 P가 움직이는 방향을 예측한다. Q는 P보다 오른쪽에 있다.',
    p: { L: ['파장', 'cm', 10, 40, 2], f: ['진동수', 'Hz', 1, 20, 1], A: ['진폭', 'mm', 2, 10, 1], d: ['P와 Q 사이의 거리', 'cm', 2, 30, 1] }, modes: [['0', '횡파'], ['1', '종파']],
    fresh: () => { const L = pick([12, 16, 20, 24, 32]); return { L, f: rng(2, 15), A: rng(3, 9), d: pick([L / 4, L / 2, (3 * L) / 4]), ph: pick([0, Math.PI, 0.8, -0.8, 2.3, -2.3]) }; },
    ask: (q, m) => { const r = q.d / q.L, w = r - Math.floor(r), up = Math.cos(q.ph) < 0, D = m === '0' ? ['위', '아래'] : ['오른쪽', '왼쪽']; return [{ l: '파동의 속력', u: 'm s⁻¹', v: (q.f * q.L) / 100, tol: (q.f * q.L) / 100 * 0.03, s: `$v=f\\lambda=${q.f}\\times${f(q.L / 100, 2)}$` }, { l: 'P와 Q의 위상차 (0~360°)', u: '°', v: w * 360, tol: 5, s: `$\\Delta\\phi=360°\\times\\dfrac{${f(q.d, 0)}}{${q.L}}$. Q가 이만큼 늦다.` }, { l: '처음에 P가 움직이는 방향', o: D, v: up ? D[0] : D[1], s: `P는 바로 왼쪽 점의 지금 변위를 곧 갖는다. 왼쪽 점의 변위가 더 ${up ? '크므로' : '작으므로'} P의 변위는 ${up ? '커진다' : '작아진다'}.` }]; },
    before: (q, W, F, m) => wavePlot(q, 0, W, F, false, m), dur: () => 6, draw: (q, t, W, T, m, F) => wavePlot(q, (2 * t) / T, W, F, true, m),
    see: (m) => (m === '0' ? '파동의 모양은 오른쪽으로 가지만 P와 Q는 제자리에서 위아래로만 움직인다. 오른쪽 그래프에서 Q(파란 점선)는 P의 움직임을 늦게 되풀이한다.' : '입자는 제자리에서 좌우로 움직인다. 변위가 0인 곳 가운데 선이 모인 곳이 밀, 성긴 곳이 소의 중심이다. 그래프의 세로축은 오른쪽으로 옮겨진 거리다.'),
  },
  snell: {
    byMode: true, t: '굴절과 전반사', d: '빛이 아래 매질에서 위 매질로 나아간다. 굴절각이나 임계각, 그리고 빛이 어떻게 되는지를 예측한다.',
    p: { n: ['아래 매질의 굴절률', '', 1, 2.5, 0.05], m: ['위 매질의 굴절률', '', 1, 2.5, 0.05], a: ['입사각', '°', 5, 85, 1] }, modes: [['0', '굴절각'], ['1', '임계각']],
    fresh: (m) => { for (;;) { const q = { n: rng(1, 2.4, 0.05), m: rng(1, 2.4, 0.05), a: rng(15, 80) }, r = snell(q.n, q.m, q.a); if (Math.abs(q.n - q.m) < 0.12) continue; if (m === '1' ? r.c && Math.abs(q.a - r.c) > 3 : r.r && r.r < 85) return q; } },
    ask(q, m) {
      const r = snell(q.n, q.m, q.a), O = ['굴절해 나간다', '전반사한다'], g = r.r === null ? O[1] : O[0];
      if (m === '1' && r.c) return [{ l: '임계각', u: '°', v: r.c, tol: 1, s: `$\\sin\\theta_c=\\dfrac{n_2}{n_1}=\\dfrac{${f(q.m, 2)}}{${f(q.n, 2)}}$` }, { l: '빛이 어떻게 되는가', o: O, v: g, s: `입사각 ${q.a}°가 임계각 ${f(r.c)}°보다 ${r.r === null ? '크다' : '크지 않다'}.` }];
      const D = ['법선 쪽', '법선에서 멀어지는 쪽', '꺾이지 않는다'];
      return [...(r.r === null ? [] : [{ l: '굴절각', u: '°', v: r.r, tol: 1, s: `$\\sin\\theta_2=\\dfrac{${f(q.n, 2)}\\times\\sin${q.a}^\\circ}{${f(q.m, 2)}}$` }, { l: '빛이 꺾이는 쪽', o: D, v: q.n < q.m ? D[0] : q.n > q.m ? D[1] : D[2], s: `위 매질에서 빛이 ${q.n < q.m ? '느려진다' : q.n > q.m ? '빨라진다' : '같은 속력으로 나아간다'}.` }]), { l: '빛이 어떻게 되는가', o: O, v: g, s: r.c ? `임계각은 ${f(r.c)}°다.` : '굴절률이 작은 쪽에서 큰 쪽으로 가므로 전반사가 일어날 수 없다.' }];
    },
    before: (q) => rayBox(q, 0, false), dur: () => 4, draw: (q, t, W, T) => rayBox(q, t / T, true),
    see: '광선을 가로지르는 짧은 선이 파면이고, 그 간격이 파장이다. 굴절률이 큰 쪽에서 간격이 좁고 각이 작다. 점선은 경계면에서 반사된 빛이다. 전반사가 아니어도 일부는 반사된다.',
  },
  slit: {
    t: '단일 슬릿과 이중 슬릿', d: '스크린의 세기 무늬를 예측한다. 슬릿 폭과 슬릿 간격이 저마다 무엇을 정하는지 본다.',
    p: { L: ['파장', 'nm', 400, 700, 10], b: ['슬릿 폭', 'mm', 0.04, 0.2, 0.01], d: ['슬릿 간격', 'mm', 0.2, 0.8, 0.02], D: ['스크린까지의 거리', 'm', 1, 4, 0.5] }, modes: [['0', '단일 슬릿'], ['1', '이중 슬릿']],
    fresh: () => { for (;;) { const b = rng(0.05, 0.16, 0.01), k = rng(3, 6), d = +(b * k).toFixed(2); if (d >= 0.2 && d <= 0.8 && Math.abs(Math.round(d / 0.02) * 0.02 - d) < 1e-9) return { L: rng(420, 680, 10), b, d, D: rng(1, 3, 0.5) }; } },
    ask(q, m) {
      const z = (q.L * 1e-6 * q.D * 1e3) / q.b, s = (q.L * 1e-6 * q.D * 1e3) / q.d, k = Math.ceil(q.d / q.b - 1e-6) - 1;
      if (m === '0') return [{ l: '중앙에서 첫 극소까지', u: 'mm', v: z, tol: z * 0.03, s: `$\\dfrac{\\lambda D}{b}=\\dfrac{${q.L}\\times10^{-6}\\times${f(q.D * 1000, 0)}}{${f(q.b, 2)}}$ (모두 mm)` }, { l: '중앙 극대의 폭', u: 'mm', v: 2 * z, tol: z * 0.06, s: '첫 극소까지 거리의 2배다.' }];
      return [{ l: '밝은 무늬의 간격', u: 'mm', v: s, tol: s * 0.03, s: `$s=\\dfrac{\\lambda D}{d}=\\dfrac{${q.L}\\times10^{-6}\\times${f(q.D * 1000, 0)}}{${f(q.d, 2)}}$ (모두 mm)` }, { l: '중앙 회절 극대 안의 밝은 무늬 수', u: '개', v: 2 * k + 1, tol: 0.1, s: `$\\dfrac db=${f(q.d / q.b, 1)}$이므로 ${k}번째까지 보인다. 중앙을 더해 $2\\times${k}+1$개다.` }];
    },
    before: (q, W, F, m) => slitPlot(q, 0, F, m), dur: () => 4, draw: (q, t, W, T, m, F) => slitPlot(q, t / T, F, m),
    see: (m) => (m === '0' ? '중앙 극대는 옆 극대보다 두 배 넓고 훨씬 밝다. 슬릿을 좁히면 무늬가 넓어진다.' : '점선이 슬릿 하나의 회절 무늬(포락선)다. 점선이 0이 되는 자리의 밝은 무늬는 사라진다. 슬릿 간격은 촘촘함을, 슬릿 폭은 점선의 너비를 정한다.'),
  },
  grat: {
    t: '회절 격자', d: '파장과 1 mm당 선의 수를 보고 첫 극대의 각과 극대의 개수를 예측한다.',
    p: { L: ['파장', 'nm', 400, 700, 10], N: ['1 mm당 선의 수', 'mm⁻¹', 100, 1200, 50] },
    fresh: () => ({ L: rng(410, 690, 10), N: rng(250, 1000, 50) }),
    ask: (q) => { const x = 1e6 / q.N / q.L, n = orders(q.N, q.L), a = (Math.asin(1 / x) * 180) / Math.PI; return [{ l: '1차 극대의 각', u: '°', v: a, tol: 0.5, s: `$\\sin\\theta=\\dfrac\\lambda d=\\dfrac{${q.L}}{${f(1e6 / q.N, 0)}}$ (모두 nm)` }, { l: '극대의 총 개수', u: '개', v: 2 * n + 1, tol: 0.1, s: `$\\dfrac d\\lambda=${f(x, 2)}$이므로 가장 큰 차수는 ${n}이다. $2\\times${n}+1$` }]; },
    before: (q) => gratBox(q, 0, false), dur: () => 4, draw: (q, t, W, T) => gratBox(q, t / T, true),
    see: '차수가 커질수록 이웃한 극대 사이의 각이 벌어진다. $\\sin\\theta$가 차수에 비례하고 각은 비례하지 않기 때문이다. $\\sin\\theta$가 1을 넘는 차수는 없다.',
  },
  stand: {
    t: '정상파', d: '끝의 조건과 몇 번째로 낮은 진동수인지를 보고 파장, 진동수, 두 점의 위상차를 예측한다.',
    p: { L: ['길이', 'm', 0.3, 2, 0.1], v: ['파동의 속력', 'm s⁻¹', 100, 600, 10], k: ['낮은 쪽에서 몇 번째', '번째', 1, 4, 1], P: ['점 P의 위치', '% 지점', 5, 95, 5], Q: ['점 Q의 위치', '% 지점', 5, 95, 5] }, modes: [['0', '양 끝 고정'], ['1', '한쪽만 고정'], ['2', '양 끝 자유']],
    fresh: () => { const P = rng(10, 45, 5); return { L: rng(0.4, 1.6, 0.1), v: rng(120, 480, 20), k: rng(1, 4), P, Q: rng(P + 20, 95, 5) }; },
    ask(q, m) {
      const h = harmonic(m, q.L, q.v, q.k), y = (x) => modeY(m, h.n, x / 100), a = y(q.P), b = y(q.Q), c = m === '1' ? 4 : 2, O = ['0', 'π', '마디라서 진동하지 않는다'], nod = Math.abs(a) < 1e-6 || Math.abs(b) < 1e-6;
      return [{ l: '파장', u: 'm', v: h.lam, tol: 0.02, s: `${h.n}차 조화다. $L=\\dfrac{${h.n}}{${c}}\\lambda$이므로 $\\lambda=\\dfrac{${c}\\times${f(q.L)}}{${h.n}}$` }, { l: '진동수', u: 'Hz', v: h.f, tol: 1, s: `$f=\\dfrac{v}{\\lambda}=\\dfrac{${q.v}}{${f(h.lam, 2)}}$` }, { l: 'P와 Q의 위상차', o: O, v: nod ? O[2] : a * b > 0 ? O[0] : O[1], s: nod ? '한 점이 마디에 있다.' : `두 점 사이의 마디 수가 ${a * b > 0 ? '짝수(0 포함)' : '홀수'}다.` }];
    },
    before: (q, W, F, m) => standPlot(q, null, F, m), dur: () => 6, draw: (q, t, W, T, m, F) => standPlot(q, (2.9 * t) / T, F, m),
    see: '빨간 선이 정상파, 회색 점선이 움직이는 범위다. 파란 점선과 초록 선은 서로 반대로 나아가는 두 진행파이고, 둘을 더하면 빨간 선이 된다. 마디는 움직이지 않는다.',
  },
  res: {
    t: '감쇠와 공명', d: '고유 진동수가 1.0 Hz인 진동자다. 감쇠의 세기와 구동 진동수를 보고 진동의 모습을 예측한다. 감쇠의 세기 1이 임계 감쇠다.',
    p: { z: ['감쇠의 세기', '', 0.05, 2, 0.05], r: ['구동 진동수', 'Hz', 0.2, 2.5, 0.1] }, modes: [['0', '강제 진동'], ['1', '놓아 두기']], byMode: true,
    fresh: (m) => (m === '1' ? { z: pick([0.05, 0.1, 0.2, 1, 1.6, 2]), r: 1 } : { z: pick([0.05, 0.1, 0.2, 0.3]), r: pick([0.2, 0.3, 0.4, 1, 1.9, 2.2, 2.5]) }),
    ask(q, m) {
      if (m === '1') { const O = ['진동하며 줄어든다', '진동하지 않고 가장 빨리 돌아온다', '진동하지 않고 천천히 돌아온다'], c = Math.abs(q.z - 1) < 0.01; return [{ l: '놓은 뒤의 움직임', o: O, v: c ? O[1] : q.z < 1 ? O[0] : O[2], s: c ? '임계 감쇠다.' : q.z < 1 ? '임계 감쇠보다 약한 감쇠다.' : '임계 감쇠보다 강한 무거운 감쇠다.' }]; }
      const p = forced(q.z, q.r), O = ['거의 같은 위상', '약 4분의 1 주기 늦다', '거의 반대 위상'], g = p.ph < Math.PI / 4 ? O[0] : p.ph > (3 * Math.PI) / 4 ? O[2] : O[1];
      return [{ l: '정상 상태에서 진동자의 진동수', u: 'Hz', v: q.r, tol: 0.03, s: '정상 상태에서는 고유 진동수가 아니라 구동 진동수로 진동한다.' }, { l: '구동력과 견준 진동자의 위상', o: O, v: g, s: `구동 진동수가 고유 진동수${Math.abs(q.r - 1) < 0.01 ? '와 같다' : q.r < 1 ? '보다 낮다' : '보다 높다'}. 계산하면 $${f(p.ph / Math.PI, 2)}\\pi$만큼 늦다.` }, { l: '감쇠를 더 키우면 진폭은', o: ['커진다', '작아진다'], v: '작아진다', s: '모든 진동수에서 작아지고, 공명 가까이에서 가장 많이 작아진다.' }];
    },
    before: (q, W, F, m) => resPlot(q, 0, m === '1' ? F : W, m, false), dur: () => 6, draw: (q, t, W, T, m, F) => resPlot(q, t / T, m === '1' ? F : W, m, true),
    see: (m) => (m === '1' ? '빨간 선이 지금의 감쇠, 파란 점선이 임계 감쇠다. 가벼운 감쇠의 회색 점선은 진폭이 줄어드는 모양이다.' : '왼쪽은 정상 상태의 움직임이다. 파란 점선이 구동력, 빨간 선이 진동자다. 오른쪽 공명 곡선에서 검은 점이 지금의 상태이고, 회색 점선은 감쇠가 두 배일 때다. 감쇠가 크면 봉우리가 낮아지고 왼쪽으로 옮겨진다.'),
  },
  dop: {
    t: '파면으로 보는 도플러 효과', d: '소리의 파면을 위에서 내려다본 모습이다. 관측자가 듣는 진동수와 매질 속 파장을 예측한다. 속력이 양수면 가까워지고 음수면 멀어진다.',
    p: { f: ['파원의 진동수', 'Hz', 200, 1200, 20], u: ['움직이는 속력', 'm s⁻¹', -150, 150, 5], v: ['소리의 속력', 'm s⁻¹', 300, 360, 5] }, modes: [['0', '파원이 움직임'], ['1', '관측자가 움직임']],
    fresh: () => ({ f: rng(300, 1000, 50), u: pick([-1, 1]) * rng(40, 130, 10), v: 340 }),
    ask(q, m) {
      const r = doppler(q.f, q.v, q.u, m), O = ['짧아진다', '길어진다', '그대로다'], a = Math.abs(q.u), sg = q.u >= 0;
      return [{ l: '관측자가 듣는 진동수', u: 'Hz', v: r.f, tol: r.f * 0.01, s: m === '0' ? `$f'=f\\dfrac{v}{v${sg ? '-' : '+'}u_s}=${q.f}\\times\\dfrac{${q.v}}{${q.v}${sg ? '-' : '+'}${a}}$` : `$f'=f\\dfrac{v${sg ? '+' : '-'}u_o}{v}=${q.f}\\times\\dfrac{${q.v}${sg ? '+' : '-'}${a}}{${q.v}}$` }, { l: '관측자 쪽 매질 속의 파장은', o: O, v: m === '1' || !q.u ? O[2] : q.u > 0 ? O[0] : O[1], s: m === '1' ? `파원이 정지해 있으므로 파면의 간격은 $${f(r.lam, 3)}$ m 그대로다. 관측자가 파면을 만나는 속력이 바뀐다.` : `파원이 정지해 있으면 $${f(q.v / q.f, 3)}$ m, 지금은 $${f(r.lam, 3)}$ m다.` }];
    },
    before: (q, W, F, m) => dopPlot(q, null, F, m), dur: () => 7, draw: (q, t, W, T, m, F) => dopPlot(q, (8 * t) / T, F, m),
    see: (m) => (m === '0' ? '파원이 나아가는 쪽의 파면이 촘촘해진다. 아래의 막대는 관측자가 파면을 받은 때이고, 아래쪽 눈금은 파원이 파면을 내는 간격이다.' : '파면은 고르게 퍼진다. 관측자가 마주 가면 파면을 더 자주 만난다. 아래의 막대는 관측자가 파면을 받은 때이고, 아래쪽 눈금은 파원이 파면을 내는 간격이다.'),
  },
  red: {
    t: '스펙트럼선의 편이', d: '정지한 광원에서 나오는 선의 파장과 상대 속력을 보고 관측되는 파장을 예측한다. 속력이 양수면 멀어지고 음수면 가까워진다.',
    p: { L: ['정지한 광원의 파장', 'nm', 420, 640, 5], b: ['상대 속력', '% (빛의 속력의)', -8, 8, 0.5] },
    fresh: () => ({ L: rng(440, 620, 5), b: pick([-1, 1]) * rng(1, 7, 0.5) }),
    ask: (q) => [{ l: '파장 변화의 크기', u: 'nm', v: Math.abs(q.L * q.b) / 100, tol: 0.3, s: `$\\Delta\\lambda\\approx\\lambda\\dfrac vc=${q.L}\\times${f(Math.abs(q.b) / 100, 3)}$` }, { l: '관측되는 파장', u: 'nm', v: q.L * (1 + q.b / 100), tol: 1, s: `${q.b >= 0 ? '멀어지므로 더한다' : '가까워지므로 뺀다'}. $${q.L}${q.b >= 0 ? '+' : '-'}${f(Math.abs(q.L * q.b) / 100)}$` }, { l: '편이의 종류', o: ['적색 편이', '청색 편이', '편이 없음'], v: q.b > 0 ? '적색 편이' : q.b < 0 ? '청색 편이' : '편이 없음', s: q.b > 0 ? '파장이 길어진다.' : q.b < 0 ? '파장이 짧아진다.' : '상대 속력이 0이다.' }],
    before: (q, W, F) => redPlot(q, 0, F, false), dur: () => 3, draw: (q, t, W, T, m, F) => redPlot(q, t / T, F, true),
    see: '위는 정지한 광원, 아래는 관측된 스펙트럼이다. 검은 선이 흡수선이다. 세 선이 모두 같은 비율로 옮겨지므로 파장이 긴 선일수록 더 많이 옮겨진다.',
  },
};
function dopPlot(q, now, w, m) {
  const H = 250, L0 = Math.min(34, w / 16), r = q.u / q.v, t = now ?? 0, mid = H / 2, s0 = w * (m === '1' ? 0.28 : q.u >= 0 ? 0.3 : 0.65), o0 = w * (m === '0' ? 0.85 : q.u >= 0 ? 0.92 : 0.5), S = (k) => (m === '0' ? s0 + r * L0 * k : s0), ob = (k) => (m === '1' ? o0 - r * L0 * k : o0), hit = [];
  // 파원은 오래전부터 파면을 내고 있었다고 본다. k번째 파면은 k주기에 나온다
  let c = ''; if (now !== null) for (let k = -60; k <= t + 1e-9; k++) { const R = (t - k) * L0, g = m === '0' ? k + (o0 - S(k)) / L0 : (k + (o0 - s0) / L0) / (1 + r); if (R < w * 1.3) c += `<circle class="fr" cx="${S(k).toFixed(1)}" cy="${mid}" r="${R.toFixed(1)}"/>`; if (g >= 0 && g <= t + 1e-9) hit.push(g); }
  const x = (k) => 56 + ((w - 72) * k) / 8.2, arr = q.u ? (m === '0' ? [S(t), Math.sign(q.u)] : [ob(t), -Math.sign(q.u)]) : null, b0 = hit[0] ?? 0;
  return `<svg class="plot" viewBox="0 0 ${w} ${H}" role="img" aria-label="파원에서 퍼지는 파면"><rect class="bx" x="0.7" y="0.7" width="${w - 1.4}" height="${H - 1.4}"/>${c}${arr ? `<path class="ar" d="M${arr[0]} ${mid + 24}h${26 * arr[1]}m${-7 * arr[1]} -5l${7 * arr[1]} 5l${-7 * arr[1]} 5"/>` : ''}<circle class="dt" cx="${S(t)}" cy="${mid}" r="6"/><text class="tx" x="${S(t)}" y="${mid - 12}" text-anchor="middle">파원</text><circle class="pt" cx="${ob(t)}" cy="${mid}" r="6"/><text class="tx" x="${ob(t)}" y="${mid - 12}" text-anchor="middle">관측자</text></svg><svg class="plot" viewBox="0 0 ${w} 62" role="img" aria-label="관측자가 파면을 받은 때"><path class="axl" d="M${x(0)} 40H${x(8.2)}"/>${Array.from({ length: 10 }, (_, i) => (hit.length && b0 + i <= t ? `<path class="axl" d="M${x(b0 + i)} 40V54"/>` : '')).join('')}${hit.map((g) => `<path class="cv" d="M${x(g)} 40V12"/>`).join('')}<text class="tx" x="2" y="30">받음</text><text class="tx" x="2" y="56">낸 간격</text></svg>`;
}
function redPlot(q, k, w, show) {
  const x = (l) => 10 + ((w - 20) * (l - 380)) / 320, N = 80, bar = (y) => Array.from({ length: N }, (_, i) => { const l = 380 + (320 * (i + 0.5)) / N; return `<rect x="${(10 + ((w - 20) * i) / N).toFixed(1)}" y="${y}" width="${((w - 20) / N + 0.5).toFixed(2)}" height="42" fill="${hue(Math.max(400, l))}"/>`; }).join(''), LS = [q.L * 0.93, q.L, q.L * 1.06], ln = (y, s) => LS.map((l) => l * s).filter((l) => l > 380 && l < 700).map((l) => `<path class="ln" d="M${x(l).toFixed(1)} ${y}v42"/>`).join(''), s = 1 + (q.b / 100) * k;
  return `<svg class="plot" viewBox="0 0 ${w} 176" role="img" aria-label="정지한 광원과 관측된 스펙트럼"><text class="tx" x="10" y="16">정지한 광원 (가운데 선 ${q.L} nm)</text>${bar(24)}${ln(24, 1)}<text class="tx" x="10" y="94">관측된 스펙트럼</text>${show ? bar(102) + ln(102, s) : `<rect class="bx" x="10" y="102" width="${w - 20}" height="42"/>`}${[400, 500, 600, 700].map((l) => `<text class="tx" x="${x(l)}" y="164" text-anchor="${l === 700 ? 'end' : 'middle'}">${l}${l === 700 ? ' nm' : ''}</text>`).join('')}</svg>`;
}
const modeY = (m, n, x) => (m === '0' ? Math.sin(n * Math.PI * x) : m === '1' ? Math.sin((n * Math.PI * x) / 2) : Math.cos(n * Math.PI * x));
function standPlot(q, z, w, m) {
  const h = harmonic(m, q.L, q.v, q.k), G = Array.from({ length: 121 }, (_, i) => i / 120), c = Math.cos(2 * Math.PI * (z || 0)), k = 2 * Math.PI / h.lam, ph = 2 * Math.PI * (z || 0), go = (s) => G.map((x) => [x * q.L, m === '2' ? Math.cos(k * x * q.L + s * ph) / 2 : Math.sin(k * x * q.L + s * ph) / 2]);
  return frame({ xr: [-0.02 * q.L, 1.02 * q.L], yr: [-1.25, 1.25], xl: '왼쪽 끝에서 잰 거리 / m', yl: '변위 (배의 진폭 = 1)', w, h: 290 }, (x, y) => {
    let s = m === '2' ? '' : `<path class="wl" d="M${x(0)} ${y(-0.5)}V${y(0.5)}"/>`; if (m === '0') s += `<path class="wl" d="M${x(q.L)} ${y(-0.5)}V${y(0.5)}"/>`;
    if (z !== null) s += `<path class="gh" d="${path(G.map((u) => [u * q.L, modeY(m, h.n, u)]), x, y)}"/><path class="gh" d="${path(G.map((u) => [u * q.L, -modeY(m, h.n, u)]), x, y)}"/><path class="c2" d="${path(go(-1), x, y)}"/><path class="gn" d="${path(go(1), x, y)}"/><path class="cv" d="${path(G.map((u) => [u * q.L, modeY(m, h.n, u) * c]), x, y)}"/>`;
    return s + [['P', q.P, 'dt'], ['Q', q.Q, 'pt']].map(([t, p, k2]) => { const Y = z === null ? 0 : modeY(m, h.n, p / 100) * c; return `<circle class="${k2}" cx="${x((p / 100) * q.L)}" cy="${y(Y)}" r="6"/><text class="tx" x="${x((p / 100) * q.L)}" y="${y(Y) - 11}" text-anchor="middle">${t}</text>`; }).join('');
  });
}
function resPlot(q, k, w, m, show) {
  if (m === '1') { const T = 6, N = 240, C = (z) => Array.from({ length: N + 1 }, (_, i) => [(i / N) * T, damped(z, 2 * Math.PI * (i / N) * T)]), now = (P) => P.filter((p) => p[0] <= k * T + 1e-9); return frame({ xr: [0, T], yr: [-1.1, 1.1], xl: '시간 / s', yl: '변위 (놓은 자리 = 1)', w, h: 280 }, (x, y) => (show ? (q.z < 0.95 ? `<path class="gh" d="${path(now(Array.from({ length: 61 }, (_, i) => [i / 10, Math.exp(-q.z * 2 * Math.PI * (i / 10))])), x, y)}"/>` : '') + `<path class="c2" d="${path(now(C(1)), x, y)}"/><path class="cv" d="${path(now(C(q.z)), x, y)}"/>` : '') + `<circle class="dt" cx="${x(k * T)}" cy="${y(damped(q.z, 2 * Math.PI * k * T))}" r="6"/>`); }
  const p = forced(q.z, q.r), T = 3 / q.r, Y = Math.max(1.2, p.A * 1.15), G = Array.from({ length: 181 }, (_, i) => (i / 180) * T), now = G.filter((t) => t <= k * T + 1e-9), R = Array.from({ length: 251 }, (_, i) => i / 100), top = Math.min(11, Math.max(1.6, ...R.map((r) => forced(q.z, r).A)) * 1.1);
  return `<div class="two">${frame({ xr: [0, T], yr: [-Y, Y], xl: '시간 / s', yl: '변위 (상대값)', w, h: 270 }, (x, y) => (show ? `<path class="c2" d="${path(now.map((t) => [t, Math.cos(2 * Math.PI * q.r * t)]), x, y)}"/><path class="cv" d="${path(now.map((t) => [t, p.A * Math.cos(2 * Math.PI * q.r * t - p.ph)]), x, y)}"/>` : ''))}${frame({ xr: [0, 2.5], yr: [0, top], xl: '구동 진동수 / Hz', yl: '진폭 (상대값)', w, h: 270 }, (x, y) => (show ? `<path class="gh" d="${path(R.map((r) => [r, Math.min(top, forced(q.z * 2, r).A)]), x, y)}"/><path class="cv" d="${path(R.map((r) => [r, Math.min(top, forced(q.z, r).A)]), x, y)}"/><circle class="dt" cx="${x(q.r)}" cy="${y(Math.min(top, p.A))}" r="6"/>` : ''))}</div>`;
}
function rayBox(q, z, show) {
  const R = snell(q.n, q.m, q.a), D = Math.PI / 180, cx = 210, cy = 150, L = 135, dir = (a, up) => [Math.sin(a * D), (up ? -1 : 1) * Math.cos(a * D)], ln = (c, x1, y1, x2, y2) => `<path class="${c}" d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}"/>`;
  // 파면: 광선을 따라 간격 lam마다 짧은 수직선. o는 앞으로 밀린 거리
  const fr = (x0, y0, [u, v], lam, o, max) => { let s = ''; for (let r = o % lam; r <= max; r += lam) if (r >= 0) { const x = x0 + u * r, y = y0 + v * r; s += ln('axl', x - v * 9, y + u * 9, x + v * 9, y - u * 9); } return s; };
  const inn = dir(q.a, true), sx = cx - inn[0] * L, sy = cy - inn[1] * L, l1 = 30 / q.n, l2 = 30 / q.m, p = Math.min(1, z * 3), g = Math.max(0, Math.min(1, z * 3 - 1)), o = z * 240;
  const lb = (a) => (a < 45 ? a + 24 : a / 2) * D, arc = (a, r, up, left) => { const x = (left ? -1 : 1) * Math.sin(a * D) * r, y = (up ? -1 : 1) * Math.cos(a * D) * r; return `<path class="axl" d="M${cx} ${cy + (up ? -r : r)}A${r} ${r} 0 0 ${up === !left ? 1 : 0} ${(cx + x).toFixed(1)} ${(cy + y).toFixed(1)}"/>`; };
  let s = `<rect x="0" y="${cy}" width="420" height="150" class="med" opacity="${((q.n - 1) * 0.22 + 0.04).toFixed(2)}"/><rect x="0" y="0" width="420" height="${cy}" class="med" opacity="${((q.m - 1) * 0.22 + 0.04).toFixed(2)}"/><path class="axl" d="M0 ${cy}H420"/><path class="gh" d="M${cx} 8V292"/>`;
  s += ln('cv', sx, sy, sx + inn[0] * L * (show ? p : 1), sy + inn[1] * L * (show ? p : 1)) + arc(q.a, 34, false, true) + `<text class="tx" x="${cx - Math.sin(lb(q.a)) * 60}" y="${cy + 6 + Math.cos(lb(q.a)) * 60}" text-anchor="middle">${q.a}°</text>`;
  if (show) {
    s += fr(sx, sy, inn, l1, o * (l1 / 30), L * p - 2);
    if (g > 0) { const b = dir(q.a, false); s += ln(R.r === null ? 'cv' : 'c2', cx, cy, cx + b[0] * L * g, cy + b[1] * L * g); if (R.r === null) s += fr(cx, cy, b, l1, o * (l1 / 30), L * g - 2); }
    if (g > 0 && R.r !== null) { const b = dir(R.r, true); s += ln('cv', cx, cy, cx + b[0] * L * g, cy + b[1] * L * g) + fr(cx, cy, b, l2, o * (l2 / 30), L * g - 2) + arc(R.r, 34, true, false) + `<text class="tx" x="${cx + Math.sin(lb(R.r)) * 66}" y="${cy + 6 - Math.cos(lb(R.r)) * 66}" text-anchor="middle">${f(R.r)}°</text>`; }
  }
  return `<svg class="plot cir ray" viewBox="0 0 420 300" role="img" aria-label="경계면을 지나는 광선">${s}<text class="tx" x="8" y="20">위 n = ${f(q.m, 2)}</text><text class="tx" x="8" y="291">아래 n = ${f(q.n, 2)}</text></svg>`;
}
const HUE = [[400, 275], [450, 235], [490, 190], [520, 130], [570, 75], [590, 50], [620, 15], [650, 0], [701, 0]], hue = (L) => { const i = HUE.findIndex((h) => h[0] > L), [a, x] = HUE[i - 1], [b, y] = HUE[i]; return `hsl(${Math.round(x + ((y - x) * (L - a)) / (b - a))} 90% 50%)`; };
function slitPlot(q, z, w, m) {
  const L = q.L * 1e-6, D = q.D * 1e3, e = (L * D) / q.b, X = e * 2.6, N = m === '0' ? 1 : 2, I = (x, k = N) => slits(x / D, q.b, q.d, k, L), n = 520, G = Array.from({ length: n + 1 }, (_, i) => -X + (2 * X * i) / n), on = G.filter((x) => z > 0 && Math.abs(x) <= X * z + 1e-9);
  const M = 150, strip = `<svg class="plot" viewBox="0 0 ${w} 44" role="img" aria-label="스크린의 무늬"><rect class="dark" x="50" y="4" width="${w - 66}" height="36"/>${z > 0 ? Array.from({ length: M }, (_, i) => { const x = -X + (2 * X * (i + 0.5)) / M; return Math.abs(x) <= X * z ? `<rect x="${(50 + ((w - 66) * i) / M).toFixed(1)}" y="4" width="${((w - 66) / M + 0.4).toFixed(2)}" height="36" fill="${hue(q.L)}" opacity="${Math.min(1, I(x) ** 0.45).toFixed(3)}"/>` : ''; }).join('') : ''}</svg>`;
  return frame({ xr: [-X, X], yr: [0, 1.05], xl: '중앙에서 잰 거리 / mm', yl: '상대 세기', w, h: 270 }, (x, y) => (on.length > 1 ? (N > 1 ? `<path class="c2" d="${path(on.map((v) => [v, I(v, 1)]), x, y)}"/>` : '') + `<path class="cv thin" d="${path(on.map((v) => [v, I(v)]), x, y)}"/>` : '')) + strip;
}
function gratBox(q, z, show) {
  const n = orders(q.N, q.L), cx = 60, cy = 160, R = 300, k = show ? z * (n + 1) : -1; let s = `<path class="gh" d="M${cx} ${cy - 150}V${cy + 150}"/><path class="res" stroke-dasharray="3 3" d="M${cx} ${cy - 40}V${cy + 40}"/><path class="axl" d="M8 ${cy}H${cx}"/><text class="tx" x="8" y="${cy - 8}">빛</text>`;
  for (let i = 0; i <= n; i++) { const g = Math.max(0, Math.min(1, k - i + 0.3)); if (g <= 0) break; const a = Math.asin((i * q.L * q.N) / 1e6), r = R * g; for (const d of i ? [1, -1] : [1]) { const c = Math.cos(a), y = Math.sin(a) * d, lim = Math.min(r, y ? 146 / Math.abs(y) : r); s += `<path fill="none" stroke="${hue(q.L)}" stroke-width="3" d="M${cx} ${cy}L${(cx + c * lim).toFixed(1)} ${(cy - y * lim).toFixed(1)}"/>`; if (g === 1 && (d === 1)) s += `<text class="tx" x="${(cx + c * (lim + 8)).toFixed(1)}" y="${(cy - y * (lim - 4) + (i ? 2 : 5)).toFixed(1)}">${i ? `${i}차 ${f((a * 180) / Math.PI)}°` : '중앙'}</text>`; } }
  return `<svg class="plot cir" viewBox="0 0 460 320" role="img" aria-label="격자에서 나오는 극대의 방향">${s}</svg>`;
}
function wavePlot(q, z, w, full, show, m) {
  const a = -q.L * 0.6, X = [a, Math.max(q.d + q.L * 0.4, a + q.L * 2)], y = (x) => wave(q.A, q.L, x, z, q.ph), g = Array.from({ length: 161 }, (_, i) => X[0] + ((X[1] - X[0]) * i) / 160), pq = [['P', 0, 'dt'], ['Q', q.d, 'pt']];
  const med = (() => { const n = full < 500 ? 40 : 60, W0 = full, S = (W0 - 40) / (X[1] - X[0]), px = (x) => 20 + (x - X[0]) * S, h = (q.L * S) / 9 / q.A; if (m === '0') return ''; return `<svg class="plot" viewBox="0 0 ${W0} 70" role="img" aria-label="종파가 지나는 매질">${Array.from({ length: n + 1 }, (_, i) => X[0] + ((X[1] - X[0]) * i) / n).map((x) => `<path class="axl" d="M${px(x) + y(x) * h} 12V52"/>`).join('')}${pq.map(([t, x]) => `<circle class="${t === 'P' ? 'dt' : 'pt'}" cx="${px(x) + y(x) * h}" cy="32" r="6"/><text class="tx" x="${px(x)}" y="67" text-anchor="middle">${t}</text>`).join('')}</svg>`; })();
  const T = 1000 / q.f, now = Array.from({ length: 121 }, (_, i) => (i / 120) * 2).filter((k) => k <= z + 1e-9), at = (x, k) => wave(q.A, q.L, x, k, q.ph), R = [-q.A * 1.25, q.A * 1.25];
  return med + `<div class="two">${frame({ xr: X.map((v) => v), yr: R, xl: 'P에서 잰 거리 / cm', yl: '변위 / mm', w, h: 260 }, (x, Y) => `<path class="cv" d="${path(g.map((v) => [v, y(v)]), x, Y)}"/>` + pq.map(([t, v, c]) => `<circle class="${c}" cx="${x(v)}" cy="${Y(y(v))}" r="5.5"/><text class="tx" x="${x(v) + 9}" y="${Y(y(v)) - 7}">${t}</text>`).join(''))}${frame({ xr: [0, 2 * T], yr: R, xl: '시간 / ms', yl: '변위 / mm', w, h: 260 }, (x, Y) => (show && now.length > 1 ? `<path class="cv" d="${path(now.map((k) => [k * T, at(0, k)]), x, Y)}"/><path class="c2" d="${path(now.map((k) => [k * T, at(q.d, k)]), x, Y)}"/>` : ''))}</div>`;
}
function shmW(q, m) { return m === '0' ? Math.sqrt(q.k / q.m) : Math.sqrt(9.8 / q.l); }
function shmPlot(q, t, w, show, m) {
  const o = shmW(q, m), T = (2 * Math.PI) / o, end = Math.min(9, Math.max(3, 2 * T)), g = Array.from({ length: 241 }, (_, i) => (i / 240) * end), now = g.filter((z) => z <= t).concat(show ? t : []), s = show ? shm(1, o, t).x : 0;
  let pic;
  if (m === '0') { const y = 120 - s * 46, n = 9, z = Array.from({ length: n * 2 + 1 }, (_, i) => [100 + (i === 0 || i === n * 2 ? 0 : i % 2 ? 14 : -14), 14 + ((y - 32) * i) / (n * 2)]); pic = `<path class="axl" d="M50 14H150"/><path class="gh" d="M40 120H160"/><path class="axl" d="${path(z, (a) => a, (a) => a)}"/><rect class="res" x="76" y="${y - 18}" width="48" height="36"/><text class="tx" x="100" y="${y + 5}" text-anchor="middle">${f(q.m)} kg</text>`; }
  else { const a = s * 0.3, x = 100 + 170 * Math.sin(a), y = 16 + 170 * Math.cos(a); pic = `<path class="axl" d="M60 16H140M100 16L${x} ${y}"/><path class="gh" d="M100 16V206"/><circle class="dt" cx="${x}" cy="${y}" r="12"/><text class="tx" x="150" y="100">${f(q.l)} m</text>`; }
  return `<div class="two osc"><svg class="plot cir" viewBox="0 0 200 220" role="img" aria-label="${m === '0' ? '용수철에 매달린 물체' : '단진자'}">${pic}</svg>${frame({ xr: [0, end], yr: [-1.15, 1.15], xl: '시간 / s', yl: '최댓값에 대한 비', w: Math.max(280, w - 220), h: 260 }, (x, y) => (show ? `<path class="c2" d="${path(now.map((z) => [z, shm(1, o, z).v / o]), x, y)}"/><path class="cv" d="${path(now.map((z) => [z, shm(1, o, z).x]), x, y)}"/><circle class="dt" cx="${x(t)}" cy="${y(s)}" r="5"/>` : `<circle class="dt" cx="${x(0)}" cy="${y(0)}" r="5"/>`))}</div>`;
}
function shmePlot(q, k, w, show) {
  const o = Math.sqrt(q.k / q.m), T = (2 * Math.PI) / o, E = (x) => shmE(q.m, o, q.x / 100, x / 100), top = E(0).T, g = Array.from({ length: 81 }, (_, i) => -q.x + (i / 80) * 2 * q.x), X = (z) => q.x * Math.sin((2 * Math.PI * z) / T), h = Array.from({ length: 121 }, (_, i) => (i / 120) * T).filter((z) => z <= k * T + 1e-9), n = X(k * T), d = q.x * q.r;
  return `<div class="two">${frame({ xr: [-q.x * 1.1, q.x * 1.1], yr: [0, top * 1.12], xl: '변위 / cm', yl: '에너지 / J', w, h: 270 }, (x, y) => `<path class="gh" d="${path([[d, 0], [d, top]], x, y)}"/>` + (show ? `<path class="gh" d="${path([[-q.x, top], [q.x, top]], x, y)}"/><path class="c2" d="${path(g.map((z) => [z, E(z).p]), x, y)}"/><path class="cv" d="${path(g.map((z) => [z, E(z).k]), x, y)}"/><circle class="dt" cx="${x(n)}" cy="${y(E(n).k)}" r="5"/><circle class="pt" cx="${x(n)}" cy="${y(E(n).p)}" r="5"/>` : ''))}${frame({ xr: [0, T], yr: [0, top * 1.12], xl: '시간 / s', yl: '에너지 / J', w, h: 270 }, (x, y) => (show && h.length > 1 ? `<path class="c2" d="${path(h.map((z) => [z, E(X(z)).p]), x, y)}"/><path class="cv" d="${path(h.map((z) => [z, E(X(z)).k]), x, y)}"/>` : ''))}</div>`;
}
/** 꺾은선 P 위에서 처음부터 거리 s인 점 */
function along(P, s) { for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s <= d) return [a[0] + ((b[0] - a[0]) * s) / d, a[1] + ((b[1] - a[1]) * s) / d]; s -= d; } return P.at(-1); }
const plen = (P) => P.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - P[i][0], p[1] - P[i][1]), 0);
function circPlot(q, t, show, m) {
  const r = pair(q.V, q.a, q.b, m), line = (P) => `<path class="axl" d="${path(P, (x) => x, (y) => y)}"/>`, big = Math.max(r.i1, r.i2, r.I), sp = (i) => (i / big) * 70, res = (x, y, n, v, i, u) => `<rect class="res" x="${x - 42}" y="${y - 14}" width="84" height="28"/><text class="tx" x="${x}" y="${y + 5}" text-anchor="middle">${n} ${v} Ω</text>${show ? `<text class="tx" x="${x}" y="${y - 22}" text-anchor="middle">${f(i, 2)} A, ${f(u, 2)} V</text>` : ''}`;
  const dots = (P, i, gap) => { if (!show) return ''; const L = plen(P), n = Math.max(1, Math.round(L / gap)), g = L / n, o = (sp(i) * t) % g; return Array.from({ length: n }, (_, k) => along(P, o + k * g)).map(([x, y]) => `<circle class="chg" cx="${x}" cy="${y}" r="4.5"/>`).join(''); };
  const bat = `<path class="bg" d="M60 118H60V142"/><path class="axl" d="M40 122H80M50 138H70"/><text class="tx" x="26" y="112">+</text><text class="tx" x="88" y="135">${q.V} V</text>`;
  let w, dt, rs;
  if (m === '0') { const P = [[60, 122], [60, 50], [440, 50], [440, 220], [60, 220], [60, 138]]; w = line(P); dt = dots(P, r.I, 42); rs = res(180, 50, 'A', q.a, r.i1, r.v1) + res(330, 50, 'B', q.b, r.i2, r.v2); }
  else { const top = [[60, 122], [60, 30], [160, 30]], A = [[160, 30], [160, 62], [400, 62], [400, 220]], B = [[160, 62], [160, 142], [400, 142]], bot = [[400, 220], [60, 220], [60, 138]]; w = line(top) + line(A) + line(B) + line(bot) + '<circle class="dt" cx="160" cy="62" r="4"/><circle class="dt" cx="400" cy="142" r="4"/>'; dt = dots(top, r.I, 30) + dots([[160, 62], [400, 62], [400, 142]], r.i1, 40) + dots(B, r.i2, 40) + dots([[400, 142], [400, 220], [60, 220], [60, 138]], r.I, 30); rs = res(280, 62, 'A', q.a, r.i1, r.v1) + res(280, 142, 'B', q.b, r.i2, r.v2); }
  return `<svg class="plot cir" viewBox="0 0 500 250" role="img" aria-label="${m === '0' ? '직렬' : '병렬'} 회로">${w}${bat}${dt}${rs}</svg>`;
}
function cellPlot(q, k, w, show) {
  const c = cell(q.e, q.r, q.R), Im = q.e / q.r, Rm = Math.max(q.r * 4, q.R * 1.3), Pm = (q.e * q.e) / (4 * q.r), n = 80, g = Array.from({ length: n + 1 }, (_, i) => (i / n) * Rm), z = q.R * k, d = cell(q.e, q.r, z || 1e-6), i0 = c.I * k;
  return `<div class="two">${frame({ xr: [0, Im * 1.05], yr: [0, q.e * 1.15], xl: '전류 / A', yl: '단자 전위차 / V', w, h: 270 }, (x, y) => (show ? `<path class="cv" d="${path([[0, q.e], [Im, 0]], x, y)}"/>` : '') + `<circle class="dt" cx="${x(show ? i0 : 0)}" cy="${y(show ? q.e - i0 * q.r : q.e)}" r="5"/>`)}${frame({ xr: [0, Rm], yr: [0, Pm * 1.15], xl: '외부 저항 / Ω', yl: '외부 일률 / W', w, h: 270 }, (x, y) => (show ? `<path class="gh" d="${path([[q.r, 0], [q.r, Pm]], x, y)}"/><path class="cv" d="${path(g.map((R) => [R, cell(q.e, q.r, R).P]), x, y)}"/><circle class="dt" cx="${x(z)}" cy="${y(d.P)}" r="5"/>` : ''))}</div>`;
}
function procPlot(q, k, w, show, m) {
  const V = q.V, r = process(q.n, V / 1000, q.T, q.x, m), P1 = r.P / 1000, P = (v, T) => (q.n * 8.31 * T) / v, Vm = Math.max(V, show ? r.V2 * 1000 : V * 1.6) * 1.25, Pm = Math.max(P1, show ? r.P2 / 1000 : P1 * 1.4) * 1.25, pt = (y) => (m === '3' ? [V, P1 * y] : [V * y, P1 * (m === '0' ? 1 / y : m === '1' ? y ** (-5 / 3) : 1)]);
  const iso = (T) => Array.from({ length: 80 }, (_, i) => Vm * (0.05 + (0.95 * i) / 79)).map((v) => [v, P(v, T)]).filter((p) => p[1] <= Pm), way = Array.from({ length: 41 }, (_, i) => pt(1 + ((q.x - 1) * k * i) / 40)), e = way.at(-1);
  return frame({ xr: [0, Vm], yr: [0, Pm], xl: '부피 / L', yl: '압력 / kPa', w, h: 310 }, (x, y) => (show && m !== '3' && k > 0 ? `<path class="${q.x > 1 ? 'pos' : 'neg'}" d="${path([[V, 0], ...way, [e[0], 0]], x, y)}Z"/>` : '') + `<path class="gh" d="${path(iso(q.T), x, y)}"/>` + (show && m !== '0' ? `<path class="gh" d="${path(iso(r.T2), x, y)}"/>` : '') + (show ? `<path class="cv" d="${path(way, x, y)}"/>` : '') + `<circle class="pt" cx="${x(V)}" cy="${y(P1)}" r="4"/><circle class="dt" cx="${x(e[0])}" cy="${y(e[1])}" r="5"/>`);
}
function carnotPlot(q, k, w, show, m) {
  const [A, B, C, D] = carnot(q.h + 273, q.c + 273, 2), seg = ([v, p], [u], g) => Array.from({ length: 31 }, (_, i) => v + ((u - v) * i) / 30).map((z) => [z, p * (v / z) ** g]), S = [seg(A, B, 1), seg(B, C, 5 / 3), seg(C, D, 1), seg(D, A, 5 / 3)], all = S.flat(), lp = m === '0' ? all : all.slice().reverse(), e = lp[Math.min(lp.length - 1, Math.round(k * (lp.length - 1)))];
  return frame({ xr: [0, C[0] * 1.1], yr: [0, 1.15], xl: '부피 (상대값)', yl: '압력 (상대값)', w, h: 310 }, (x, y) => (show ? `<path class="${m === '0' ? 'pos' : 'neg'}" d="${path(all, x, y)}Z"/>` : '') + `<path class="gh" d="${path(S[1], x, y)}"/><path class="gh" d="${path(S[3], x, y)}"/><path class="cv" d="${path(S[0], x, y)}"/><path class="c2" d="${path(S[2], x, y)}"/>` + [A, B, C, D].map((p, i) => `<text class="tx" x="${x(p[0]) + 7}" y="${y(p[1]) - 7}">${'ABCD'[i]}</text>`).join('') + (show ? `<circle class="dt" cx="${x(e[0])}" cy="${y(e[1])}" r="5"/>` : ''));
}
function mixPlot(q, k, w, show) { const A = (q.m / 1000) * q.c, B = (q.w / 1000) * 4200, T = mix(A, q.T, B, q.u), g = Array.from({ length: 61 }, (_, i) => i / 60).filter((z) => z <= k + 1e-9), e = (z) => Math.exp(-5 * z); return frame({ xr: [0, 1], yr: pad(Math.min(0, q.u), q.T), xl: '시간 (상대값)', yl: '온도 / °C', w, h: 290 }, (x, y) => (show ? `<path class="cv" d="${path(g.map((z) => [z, T + (q.T - T) * e(z)]), x, y)}"/><path class="c2" d="${path(g.map((z) => [z, T + (q.u - T) * e(z)]), x, y)}"/>` : '') + `<circle class="dt" cx="${x(0)}" cy="${y(q.T)}" r="5"/><circle class="dt" cx="${x(0)}" cy="${y(q.u)}" r="5"/>`); }
function icePlot(q, k, w, show) {
  const mw = q.w / 1000, mi = q.m / 1000, r = iceMix(mw, q.u, mi, q.i), E = mw * ICE.cw * (q.u - r.T), warm = mi * ICE.ci * -q.i, melt = (mi - r.left) * ICE.L;
  const ice = (e) => (e < warm ? q.i + e / (mi * ICE.ci) : e < warm + melt || r.left > 1e-9 ? 0 : (e - warm - melt) / (mi * ICE.cw)), g = Array.from({ length: 121 }, (_, i) => i / 120).filter((z) => z <= k + 1e-9);
  return frame({ xr: [0, 1], yr: pad(Math.min(q.i, 0), q.u), xl: '옮겨 간 에너지의 비율', yl: '온도 / °C', w, h: 290 }, (x, y) => (show ? `<path class="cv" d="${path(g.map((z) => [z, ice(z * E)]), x, y)}"/><path class="c2" d="${path(g.map((z) => [z, q.u - (z * E) / (mw * ICE.cw)]), x, y)}"/>` : '') + `<circle class="dt" cx="${x(0)}" cy="${y(q.u)}" r="5"/><circle class="dt" cx="${x(0)}" cy="${y(q.i)}" r="5"/>`);
}
function bbPlot(q, k, w, show) {
  const N = 150, g = Array.from({ length: N + 1 }, (_, i) => 60 + (i / N) * 2440), S = (T) => g.map((l) => [l, planck(l, T)]), now = q.a + (q.b - q.a) * k, m = Math.max(planck(2.9e6 / q.a, q.a), show ? planck(2.9e6 / q.b, q.b) : 0) * 1.08, C = [['400', '450', '#6a3fd1'], ['450', '500', '#2368e0'], ['500', '570', '#1f9d55'], ['570', '590', '#e2c21c'], ['590', '620', '#e8871e'], ['620', '700', '#d23b2a']];
  return frame({ xr: [0, 2500], yr: [0, 1], xl: '파장 / nm', yl: '세기 (상대값)', w, h: 300 }, (x, y) => C.map(([a, b, c]) => `<rect x="${x(+a)}" y="${y(1)}" width="${x(+b) - x(+a)}" height="${y(0) - y(1)}" fill="${c}" opacity=".16"/>`).join('') + `<path class="c2" d="${path(S(q.a).map(([l, v]) => [l, v / m]), x, y)}"/>` + (show ? `<path class="cv" d="${path(S(now).map(([l, v]) => [l, v / m]), x, y)}"/><circle class="dt" cx="${x(2.9e6 / now)}" cy="${y(planck(2.9e6 / now, now) / m)}" r="5"/>` : ''));
}
function track(xr, x, v, vmax) { const w = 640, X = (z) => 104 + ((z - xr[0]) / (xr[1] - xr[0])) * (w - 208), px = X(x), L = (v / vmax) * 90; return `<svg class="plot trk" viewBox="0 0 ${w} 64" role="img" aria-label="직선 위의 물체"><path class="axl" d="M12 46H${w - 12}M${X(0)} 40V52"/><circle class="dt" cx="${px}" cy="37" r="8"/>${arrow(px, 18, px + L, 18)}</svg>`; }
function vtPlot(q, z, W, show) {
  const v = q.pts.map((p) => p[1]), end = q.pts.at(-1)[0], yr = [Math.min(-2, ...v) - 1, Math.max(2, ...v) + 1];
  return frame({ xr: [0, end], yr, xl: '시간 / s', yl: '속도 / m s⁻¹', w: W, h: 270 }, (x, y) => { const cut = []; for (let i = 0; i < q.pts.length; i++) { const p = q.pts[i]; if (p[0] <= z) cut.push(p); else { const o = q.pts[i - 1]; cut.push([z, o[1] + ((p[1] - o[1]) * (z - o[0])) / (p[0] - o[0])]); break; } } const r = show && cut.length > 1 ? areas(cut) : { parts: [], A: [] }; return r.parts.map((p, i) => `<path class="${r.A[i] < 0 ? 'neg' : 'pos'}" d="${path([[p[0], 0], [p[0], p[1]], [p[2], p[3]], [p[2], 0]], x, y)}Z"/>`).join('') + `<path class="cv" d="${path(q.pts, x, y)}"/>` + q.pts.map((p) => `<circle class="pt" cx="${x(p[0])}" cy="${y(p[1])}" r="3.2"/>`).join(''); });
}

/** 시뮬레이션 하나를 box 안에 띄운다. 돌려주는 함수는 정리용이다. */
export function mount(box, id) {
  const D = SIMS[id]; let mode = '0', q = D.fresh('0'), shown = false, raf = 0, t = 0, playing = false; const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  box.innerHTML = `<p class="lead">${D.d}</p>${D.modes ? `<div class="seg" role="group" aria-label="조건">${D.modes.map(([k, n]) => `<button type="button" data-m="${k}">${n}</button>`).join('')}</div>` : ''}<div class="simset"></div><div class="stage"></div><form class="pred" novalidate></form><div class="simout" aria-live="polite"></div>`;
  const $ = (s) => box.querySelector(s), F = () => Math.min(720, Math.max(280, $('.stage').clientWidth || 320)), W = () => { const w = $('.stage').clientWidth || 320; return w >= 616 ? (w - 16) / 2 : Math.max(280, w); };
  const ps = () => D.pm?.[mode] || D.p; // 조건마다 슬라이더가 다르면 pm에 적는다
  const set = () => { const P = ps(); $('.simset').innerHTML = P ? Object.entries(P).map(([k, [n, u, a, b, s]]) => `<label class="rng"><span>${n}</span><output>${f(q[k], s < 0.1 ? 2 : s < 1 ? 1 : 0)} ${u}</output><input type="range" data-k="${k}" min="${a}" max="${b}" step="${s}" value="${q[k]}"></label>`).join('') : ''; box.querySelectorAll('.seg button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === mode)); };
  const paint = () => { $('.stage').innerHTML = shown ? D.draw(q, t, W(), D.dur(q, mode), mode, F()) : D.before(q, W(), F(), mode); };
  const form = () => { const Q = D.ask(q, mode); $('.pred').innerHTML = `<h3>먼저 예측한다</h3>${Q.map((a, i) => (a.o ? `<fieldset><legend>${a.l}</legend><div class="opts">${a.o.map((o) => `<label><input type="radio" name="p${i}" value="${o}"><span>${o}</span></label>`).join('')}</div></fieldset>` : `<label class="fld"><span>${a.l}</span><span class="box"><input name="p${i}" inputmode="text" autocomplete="off"><em>${a.u}</em></span></label>`)).join('')}<div class="row"><button class="btn pri">예측 확인</button><button type="button" class="btn" data-x="stuck">막힘</button><button type="button" class="btn" data-x="new">새 값</button></div><p class="msg" role="status"></p>`; $('.simout').innerHTML = ''; };
  const reset = (nq) => { cancelAnimationFrame(raf); if (nq) q = nq; shown = false; t = 0; playing = false; set(); form(); paint(); };
  const play = () => { const T = D.dur(q, mode); cancelAnimationFrame(raf); if (still) { t = T; paint(); return; } t = 0; playing = true; let last = 0; const k = Math.max(1, T / 5); const go = (n) => { if (last) t = Math.min(T, t + ((n - last) / 1000) * k); last = n; paint(); if (t < T) raf = requestAnimationFrame(go); else playing = false; }; raf = requestAnimationFrame(go); };
  const reveal = (ans) => {
    shown = true; const Q = D.ask(q, mode); let ok = 0;
    const rows = Q.map((a, i) => { const g = ans?.[i], r = !ans ? null : a.o ? g === a.v : Math.abs(g - a.v) <= Math.max(a.tol, Math.abs(a.v) * 0.03); if (r) ok++; const n = a.n ?? (a.u === '개' ? 0 : a.v && Math.abs(a.v) < 0.1 ? 3 : Math.abs(a.v) < 1 || a.u === 's' ? 2 : 1); return `<tr><th scope="row">${a.l}</th><td>${ans ? (a.o ? g : f(g, n)) : '—'}</td><td><b>${a.o ? a.v : `${f(a.v, n)} ${a.u}`}</b></td><td class="${r === null ? '' : r ? 'ok' : 'no'}">${r === null ? '' : r ? '맞음' : '다름'}</td></tr><tr class="why"><td colspan="4">${inl(a.s)}</td></tr>`; }).join('');
    $('.pred').innerHTML = ''; $('.simout').innerHTML = `<div class="tw"><table><thead><tr><th scope="col">양</th><th scope="col">예측</th><th scope="col">계산</th><th scope="col"></th></tr></thead><tbody>${rows}</tbody></table></div><p class="see">${inl(typeof D.see === 'function' ? D.see(mode) : D.see)}</p><div class="row"><button type="button" class="btn pri" data-x="new">새 값으로 다시</button><button type="button" class="btn" data-x="play">움직임 다시 보기</button></div>`; play();
  };
  box.onsubmit = (e) => { e.preventDefault(); const fd = new FormData(e.target), Q = D.ask(q, mode), a = Q.map((x, i) => { const v = fd.get('p' + i); return x.o ? v : v?.trim() ? parseNum(v) : null; }); if (a.some((v) => v === null || v === undefined)) { box.querySelector('.msg').textContent = '모든 칸에 예측을 적거나 막힘을 누른다.'; return; } reveal(a); };
  box.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.m) { mode = b.dataset.m; reset(D.byMode ? D.fresh(mode) : undefined); } else if (b.dataset.x === 'new') { reset(D.fresh(mode)); } else if (b.dataset.x === 'stuck') reveal(null); else if (b.dataset.x === 'play') play(); };
  box.oninput = (e) => { const k = e.target.dataset?.k; if (!k) return; q = { ...q, [k]: +e.target.value }; const [, u, , , s] = ps()[k]; e.target.closest('.rng').querySelector('output').textContent = `${f(q[k], s < 0.1 ? 2 : s < 1 ? 1 : 0)} ${u}`; if (shown) { cancelAnimationFrame(raf); shown = false; form(); } t = 0; paint(); };
  const ro = new ResizeObserver(() => { if (!playing) paint(); }); ro.observe(box); reset();
  return () => { cancelAnimationFrame(raf); ro.disconnect(); box.onsubmit = box.onclick = box.oninput = null; };
}

function climPlot(q, k, w, show, flux) {
  const I = ((1 - q.a) * SOLAR) / 4 / q.d ** 2, out = (T) => (1 - q.k) * SB * T ** 4, T0 = balance(0.3, 0.39), T1 = balance(q.a, q.k, q.d), P = [[0, T0]]; let T = T0; const c = (4 * SB * (1 - q.k) * T1 ** 3) / 6;
  for (let i = 1; i <= 200; i++) { T += ((I - out(T)) / c) * (1 / 200); P.push([i / 200, T]); }
  const now = P.filter((p) => p[0] <= k + 1e-9), g = (p) => (flux ? [p[0], out(p[1])] : p), all = P.map(g).map((p) => p[1]), yr = show ? pad(Math.min(...all, flux ? I : T0) - (flux ? 5 : 3), Math.max(...all, flux ? I : T0) + (flux ? 5 : 3)) : [200, 380];
  return frame({ xr: [0, 1], yr, xl: '시간 (상대값)', yl: flux ? '세기 / W m⁻²' : '온도 / K', w, h: 270 }, (x, y) => (flux ? `<path class="c2" d="${path([[0, I], [1, I]], x, y)}"/>` : '') + (show ? `<path class="cv" d="${path(now.map(g), x, y)}"/>` : '') + `<circle class="dt" cx="${x(now.at(-1)[0])}" cy="${y(g(now.at(-1))[1])}" r="5"/>`);
}

function pvPlot(q, k, w, show, m) {
  const K = q.T + 273, V = q.V, r = gasStep(q.n, V / 1000, K, q.x, m), P = (v, T) => (q.n * 8.31 * T) / v, Vm = Math.max(V, r.V2 * 1000, V * (show ? 1 : 2)) * 1.25, Pm = (Math.max(r.P, show ? r.P2 : r.P * 1.4) / 1000) * 1.3, z = 1 + (q.x - 1) * k;
  const iso = (T) => Array.from({ length: 80 }, (_, i) => Vm * (0.05 + (0.95 * i) / 79)).map((v) => [v, P(v, T)]).filter((p) => p[1] <= Pm), pt = (y) => (m === '2' ? [V, (r.P / 1000) * y] : [V * y, m === '0' ? r.P / 1000 / y : r.P / 1000]), way = Array.from({ length: 41 }, (_, i) => pt(1 + ((z - 1) * i) / 40)), e = pt(z);
  return frame({ xr: [0, Vm], yr: [0, Pm], xl: '부피 / L', yl: '압력 / kPa', w, h: 310 }, (x, y) => `<path class="gh" d="${path(iso(K), x, y)}"/>` + (show && m !== '0' ? `<path class="gh" d="${path(iso(r.T2), x, y)}"/>` : '') + (show ? `<path class="cv" d="${path(way, x, y)}"/>` : '') + `<circle class="pt" cx="${x(V)}" cy="${y(r.P / 1000)}" r="4"/><circle class="dt" cx="${x(e[0])}" cy="${y(e[1])}" r="5"/>`);
}
function mbPlot(q, k, w, show) {
  const T = 300 + (q.T - 300) * k, M = (28 + (q.M - 28) * k) / 1000, v = vrms(q.T, q.M / 1000), X = Math.max(1500, show ? v * 2.4 : 0), g = Array.from({ length: 161 }, (_, i) => (i / 160) * X), top = Math.max(...g.map((a) => maxwell(a, 300, 0.028)), ...(show ? g.map((a) => maxwell(a, q.T, q.M / 1000)) : [0])) * 1100, L = (t, m) => g.map((a) => [a, 1000 * maxwell(a, t, m)]), c = vrms(T, M);
  return frame({ xr: [0, X], yr: [0, top], xl: '속력 / m s⁻¹', yl: '확률 밀도 / 10⁻³ s m⁻¹', w, h: 300 }, (x, y) => `<path class="c2" d="${path(L(300, 0.028), x, y)}"/>` + (show ? `<path class="cv" d="${path(L(T, M), x, y)}"/><path class="gh" d="${path([[c, 0], [c, 1000 * maxwell(c, T, M)]], x, y)}"/>` : ''));
}
