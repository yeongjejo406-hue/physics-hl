import { sqrt, hypot, min, max, clamp, fx, floor, RNG } from '../core/util.js';
const R = String.raw;
export class LJ { constructor(n, L, T) { const g = new RNG(8), a = 1.12, w = 10; this.n = n; this.L = L; this.x = new Float64Array(n); this.y = new Float64Array(n); this.u = new Float64Array(n); this.v = new Float64Array(n); this.fx = new Float64Array(n); this.fy = new Float64Array(n); this.nb = new Int16Array(n); for (let i = 0; i < n; i++) { const r = floor(i / w); this.x[i] = L / 2 + ((i % w) - (w - 1) / 2 + (r % 2 ? 0.25 : -0.25)) * a; this.y[i] = 0.62 + r * a * 0.866; this.u[i] = g.n() * sqrt(T); this.v[i] = g.n() * sqrt(T); } this.g = g; this.force(); } force() { const { n, x, y, fx: X, fy: Y, nb, L } = this; X.fill(0); Y.fill(-0.045); nb.fill(0); let U = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const dx = x[i] - x[j]; if (dx > 2.5 || dx < -2.5) continue; const dy = y[i] - y[j], q = dx * dx + dy * dy; if (q > 6.25) continue; const s = 1 / max(q, 0.6), s3 = s * s * s, f = 24 * s * s3 * (2 * s3 - 1); X[i] += f * dx; Y[i] += f * dy; X[j] -= f * dx; Y[j] -= f * dy; U += 4 * s3 * (s3 - 1); if (q < 2.1) { nb[i]++; nb[j]++; } } for (let i = 0; i < n; i++) { const w = (d) => { if (d > 1.1) return 0; const s = 1 / max(d, 0.5), z = s ** 6; return 24 * s * z * (2 * z - 1) * (d < 1.1225 ? 1 : 0); }; X[i] += w(x[i] + 0.4) - w(L - x[i] + 0.4); Y[i] += w(y[i] + 0.4) - w(L - y[i] + 0.4); } this.U = U; } step(h, T) { const { n, x, y, u, v, fx: X, fy: Y } = this; for (let i = 0; i < n; i++) { u[i] += (h / 2) * X[i]; v[i] += (h / 2) * Y[i]; x[i] += h * u[i]; y[i] += h * v[i]; } this.force(); let K = 0; for (let i = 0; i < n; i++) { u[i] += (h / 2) * X[i]; v[i] += (h / 2) * Y[i]; K += u[i] * u[i] + v[i] * v[i]; } this.T = K / 2 / n; const c = sqrt(1 + (h / 0.35) * (T / max(this.T, 1e-3) - 1)); const k = clamp(c, 0.96, 1.04); for (let i = 0; i < n; i++) { u[i] *= k; v[i] *= k; } } }
export default [
{ id: 'md-states', t: '물질의 세 상태', en: 'states of matter', lv: 1, ib: ['B.1'],
  s: '서로 끌어당기는 입자 100개를 데우고 식히며, 고체·액체·기체의 차이가 배열과 움직임의 차이임을 확인한다.',
  sim: { ar: [0.96, 0.58], p: { T: ['온도(환산 단위)', '', 0.05, 1.6, 0.01, 0.2, { d: 2 }], c: ['색으로 표시', { n: '이웃한 입자의 수', v: '빠르기' }, 'n'] }, pre: [['고체', { T: 0.15 }], ['액체', { T: 0.42 }], ['기체', { T: 1.4 }]],
    init: (p) => ({ m: new LJ(100, 22, p.T), av: 5 }), step(s, p, dt) { for (let i = 0; i < 9; i++) s.m.step(0.0045, p.T); const a = Array.from(s.m.nb).reduce((x, y) => x + y, 0) / 100; s.av += (a - s.av) * 0.03; },
    draw(g, s, p) { const m = s.m, S = min(g.R.w, g.R.h), x0 = g.R.x + (g.R.w - S) / 2, y0 = g.R.y + (g.R.h - S) / 2, k = S / m.L; g.re(x0, y0, S, S, null, 'ink', 2.5, 4); for (let i = 0; i < m.n; i++) { const n = m.nb[i], v = hypot(m.u[i], m.v[i]), c = p.c === 'n' ? (n >= 5 ? 's1' : n >= 2 ? 's3' : 's2') : v < 0.45 ? 's1' : v < 1 ? 's3' : 's2'; g.ci(x0 + m.x[i] * k, y0 + S - m.y[i] * k, 0.5 * k, c, 'stage', 1); } g.leg(p.c === 'n' ? [['이웃 5개 이상', 's1'], ['2~4개', 's3'], ['0~1개', 's2']] : [['느림', 's1'], ['중간', 's3'], ['빠름', 's2']], x0 + 8, y0 + 13); },
    read(s, p) { const a = s.av; return [['현재 온도', fx(s.m.T, 2)], ['평균 이웃 수', fx(a, 1) + '개'], ['상태(어림)', a > 4.6 && p.T < 0.4 ? '고체에 가까움' : a > 3.6 ? '액체에 가까움' : a > 1.8 ? '액체와 기체가 섞임' : '기체에 가까움'], ['상호 작용 에너지', fx(s.m.U / 100, 2)]]; } },
  q: [['고체의 입자는 멈춰 있는가?', '멈춰 있지 않다. 제자리에서 진동한다. 온도를 낮출수록 진동이 작아진다.'], ['액체에서 기체로 바뀔 때 입자의 크기나 개수가 변하는가?', '변하지 않는다. 입자 사이의 거리와 움직임만 달라진다. 그래서 상태가 변해도 질량은 그대로이고 부피만 달라진다.']],
  x: R`## 직관
입자들은 서로 끌어당기면서 동시에 쉬지 않고 움직인다. 온도가 낮으면 끌어당기는 힘이 이겨 규칙적으로 모이고, 온도가 높으면 움직임이 이겨 흩어진다.
## 세 상태의 비교
- 고체: 규칙적으로 배열되어 제자리에서 진동한다. 모양과 부피가 일정하다.
- 액체: 가까이 붙어 있지만 자리를 바꾼다. 부피는 일정하고 모양은 그릇을 따른다.
- 기체: 멀리 떨어져 자유롭게 움직인다. 모양도 부피도 일정하지 않다.
## 상태 변화
열을 주면 융해, 기화, 승화(고체→기체)가 일어나고, 열을 빼면 응고, 액화가 일어난다. 상태가 변하는 동안 공급한 열은 입자 사이를 떼어 놓는 데 쓰여 온도가 변하지 않는다.
## 입자 사이의 힘
너무 가까우면 밀어내고 조금 멀면 끌어당긴다. 가장 편안한 거리가 있어 고체에서는 그 거리를 유지하며 육각형으로 쌓인다.`,
  lim: '평면 위에 있는 둥근 입자 100개의 모형이다. 실제 물질은 3차원이고, 물처럼 분자에 방향성이 있으면 얼 때 부피가 늘기도 한다. 고체가 전기를 통하는지 여부는 입자의 배열만으로 설명되지 않고 전자의 상태를 알아야 한다.', next: ['pn-junction', 'gas-law'],
  terms: [['융해', 'melting', '고체가 액체로 변하는 현상.'], ['기화', 'vaporization', '액체가 기체로 변하는 현상. 표면에서 일어나는 증발과 내부에서도 일어나는 끓음이 있다.'], ['입자 모형', 'particle model', '물질의 성질을 작은 입자의 배열과 운동으로 설명하는 모형.']],
  how: '레너드–존스 퍼텐셜로 상호 작용하는 입자의 운동을 속도 베를레 방법으로 적분하고 온도를 조절한다. 약한 중력을 넣어 고체와 액체가 바닥에 모이게 했다. 상태 판정은 이웃 수를 기준으로 한 어림이다.' },
];
