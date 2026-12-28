import { PI, TAU, DEG, sin, cos, sqrt, abs, min, max, range, fx, mod, ceil } from '../core/util.js';
const R = String.raw, CL = 299792458, MP = 938.272, ME_ = 0.511;
// 사이클로트론: 반 바퀴마다 틈에서 가속. K(MeV), 반지름(m)
export function cyclo({ B, V, m, q, Rm, f, rel }) { const E0 = m, w0 = (q * B * CL * CL) / (E0 * 1e6), P = []; let K = 0.02, t = 0, s = 1, x = 0, ph = 0; for (let n = 0; n < 900; n++) { const g = rel ? 1 + K / E0 : 1, pc = rel ? sqrt(K * K + 2 * K * E0) : sqrt(2 * K * E0), r = (pc * 1e6) / (q * B * CL), T = (PI * g) / w0; P.push({ K, r, x, s, t, T, ph }); if (r > Rm || K <= 0) break; t += T; x += s * 2 * r * -1; ph = w0 * f * t - PI * (n + 1); const nr = K + q * V * 1e-3 * cos(ph); const g2 = max(1e-4, nr); K = g2; s = -s; } return P; }
// 자기 거울: Bz = 1 + (Rm−1) z², Br = −(Rm−1) z r (보리스 방법)
export const mirB = (x, y, z, k) => [-k * z * x, -k * z * y, 1 + k * z * z];
export function boris(r, v, k, h) { const x = [r[0] + (v[0] * h) / 2, r[1] + (v[1] * h) / 2, r[2] + (v[2] * h) / 2], B = mirB(...x, k), t = B.map((b) => (b * h) / 2), q = 2 / (1 + t[0] ** 2 + t[1] ** 2 + t[2] ** 2), cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], a = cr(v, t), w = v.map((u, i) => u + a[i]), c = cr(w, t.map((u) => u * q)), V = v.map((u, i) => u + c[i]); return [[x[0] + (V[0] * h) / 2, x[1] + (V[1] * h) / 2, x[2] + (V[2] * h) / 2], V]; }
export default [
{ id: 'motor', t: '전동기의 원리', en: 'electric motor', lv: 1, ib: ['D.3'],
  s: '자석 사이의 코일이 받는 힘으로 돌림힘이 생기는 과정을 보고, 정류자가 없으면 왜 계속 돌지 못하는지 확인한다.',
  sim: { ar: [1.12, 0.52], p: { I: ['전류', 'A', -3, 3, 0.1, 1.5], B: ['자석의 세기', 'T', 0.1, 1, 0.05, 0.5], c: ['정류자 사용', true] }, pre: [['정류자 있음', { I: 1.5, c: true }], ['정류자 없음', { I: 1.5, c: false }], ['전류의 방향 바꾸기', { I: -1.5, c: true }]], init: () => ({ th: 0.5, w: 0, ph: 0 }), step(s, p, dt) { const n = 4, h = dt / n; for (let i = 0; i < n; i++) { const c = cos(s.th), i0 = p.I * (p.c ? Math.sign(c) || 1 : 1), t = i0 * p.B * c; s.w += (t * 7 - 0.9 * s.w) * h; s.th += s.w * h; } s.ph += dt * abs(p.I); },
    draw(g, s, p) {
      const [A, B] = g.nar ? g.rows(g.R, [0.6, 0.4], 16) : g.cols(g.R, [0.54, 0.46], 28), X = A.x + A.w / 2, Y = A.y + A.h / 2, rr = min(A.w * 0.24, A.h * 0.36), mw = A.w * 0.13, mh = rr * 2.1, c = cos(s.th), n = sin(s.th), i0 = p.I * (p.c ? Math.sign(c) || 1 : 1); g.re(A.x + 4, Y - mh / 2, mw, mh, 's8/70', 'ink', 1.6, 4); g.tx('N', A.x + 4 + mw / 2, Y, 'ink', 20, 'center', 'middle', 700); g.re(A.x + A.w - 4 - mw, Y - mh / 2, mw, mh, 's1/70', 'ink', 1.6, 4); g.tx('S', A.x + A.w - 4 - mw / 2, Y, 'ink', 20, 'center', 'middle', 700); for (let i = -2; i <= 2; i++) g.ar(A.x + mw + 10, Y + i * mh * 0.2, A.x + A.w - mw - 10, Y + i * mh * 0.2, 'sub/45', 1 + p.B * 1.2);
      const a = [X + rr * c, Y - rr * n], b = [X - rr * c, Y + rr * n]; g.ln(...a, ...b, 's4', 5); const F = i0 * p.B * 46; const end = (q, d, col) => { g.ci(...q, 13, 'stage', col, 3); if (d > 0) g.ci(...q, 4, col); else if (d < 0) { g.ln(q[0] - 6, q[1] - 6, q[0] + 6, q[1] + 6, col, 2.6); g.ln(q[0] - 6, q[1] + 6, q[0] + 6, q[1] - 6, col, 2.6); } }; g.ar(a[0], a[1], a[0], a[1] - F, 's2', 5); g.ar(b[0], b[1], b[0], b[1] + F, 's2', 5); end(a, i0, 's4'); end(b, -i0, 's4'); g.ci(X, Y, 15, 'grid', 'sub', 1.4); if (p.c) { g.arc(X, Y, 15, -s.th - PI / 2 + 0.2, -s.th + PI / 2 - 0.2, 's4', 5); g.arc(X, Y, 15, -s.th + PI / 2 + 0.2, -s.th + 1.5 * PI - 0.2, 'sub', 5); g.re(X - 6, Y - 30, 12, 11, 'ink'); g.re(X - 6, Y + 19, 12, 11, 'ink'); g.tx('정류자', X + 24, Y + 28, 'sub', 11.5); } const yk = A.y + A.h - 6, sm = (x, d) => { g.ci(x, yk, 7, null, 'sub', 1.5); if (d > 0) g.ci(x, yk, 2.2, 'sub'); else { g.ln(x - 3.4, yk - 3.4, x + 3.4, yk + 3.4, 'sub', 1.5); g.ln(x - 3.4, yk + 3.4, x + 3.4, yk - 3.4, 'sub', 1.5); } }; sm(A.x + 12, 1); g.tx('화면에서 나오는 전류', A.x + 24, yk, 'sub', 11.5); sm(A.x + A.w - 122, -1); g.tx('들어가는 전류', A.x + A.w - 110, yk, 'sub', 11.5); g.tx('회전축에서 바라본 모습', A.x + 4, A.y + 6, 'sub', 11.5);
      const V = g.plot(B, { x: [0, 360], y: [-3.3 * p.B - 0.1, 3.3 * p.B + 0.1], xl: '코일이 회전한 각도 (°)', yl: '돌림힘(비례하는 값)', xt: [[0], [90], [180], [270], [360]] }), T = (d) => { const k = cos(d * DEG); return p.I * p.B * (p.c ? abs(k) : k); }; V.area(T, 's2/25'); V.fn(T, 's2', 2.6); const d = mod(s.th / DEG, 360); V.dot(d, T(d), 's4', 6);
    },
    read(s, p) { const c = cos(s.th), i0 = p.I * (p.c ? Math.sign(c) || 1 : 1), t = i0 * p.B * c; return [['지금의 돌림힘', abs(t) < 0.02 ? '거의 0' : t > 0 ? '반시계 방향' : '시계 방향'], ['회전', fx(abs(s.w) / TAU * 60, 0) + ' 회/분'], ['회전 방향', abs(s.w) < 0.1 ? '멈춤' : s.w > 0 ? '반시계 방향' : '시계 방향'], ['코일 속 전류', p.c ? '반 바퀴마다 뒤집힘' : '항상 같은 방향']]; } },
  q: [['정류자가 없으면 코일은 어떻게 움직이는가?', '반 바퀴쯤 돌다가 되돌아와 흔들리다 멈춘다. 코일이 자기장에 수직으로 선 위치를 지나면 돌림힘의 방향이 반대로 바뀌기 때문이다.'], ['전류의 방향과 자석의 극을 동시에 바꾸면 회전 방향은 바뀌는가?', '바뀌지 않는다. 힘의 방향은 전류와 자기장의 방향으로 함께 정해지므로 둘을 모두 뒤집으면 원래대로가 된다.']],
  x: R`## 직관
전류가 흐르는 도선은 자석처럼 주위에 자기장을 만든다. 그래서 자석 사이에 놓으면 밀리는 힘을 받는다. 코일의 양쪽은 전류의 방향이 서로 반대라서 한쪽은 위로, 다른 쪽은 아래로 밀린다. 두 힘이 코일을 돌린다.
## 힘의 방향
오른손을 펴서 네 손가락을 자기장(N극에서 S극)의 방향, 엄지를 전류의 방향으로 하면 손바닥이 향하는 쪽이 힘의 방향이다. 전류나 자기장의 방향 가운데 하나만 바꾸면 힘의 방향도 반대가 된다.
## 힘의 크기
- 전류가 셀수록 크다.
- 자기장이 셀수록 크다.
- 도선이 자기장에 수직일 때 가장 크고, 나란하면 0이다.

## 돌림힘의 변화
힘은 항상 위아래 방향이다. 코일이 자기장과 나란할 때 돌림힘이 가장 크고, 수직으로 서면 0이 된다. 그 위치를 지나면 같은 전류로는 거꾸로 돌리는 힘이 된다.
## 정류자
정류자는 코일과 함께 도는 갈라진 고리다. 고정된 브러시와 닿는 쪽이 반 바퀴마다 바뀌어 코일 속 전류의 방향을 뒤집는다. 그래서 돌림힘이 항상 같은 방향을 유지한다. 돌림힘이 0이 되는 순간에는 회전하던 관성으로 지나간다.
## 쓰임새
선풍기, 세탁기, 전기 자동차가 모두 전동기로 움직인다. 거꾸로 코일을 손으로 돌리면 전기가 생기는데, 이것이 발전기다.`,
  lim: '코일이 하나인 가장 단순한 전동기다. 실제 전동기는 여러 코일을 방향을 달리해 감아 돌림힘을 고르게 한다. 빨리 돌수록 코일에 반대 방향의 전압이 유도되어 전류가 줄어드는 효과는 넣지 않았다.', next: ['lorentz-force', 'induction'],
  terms: [['전동기', 'electric motor', '전류가 자기장에서 받는 힘으로 회전하는 장치.'], ['정류자', 'commutator', '반 바퀴마다 코일의 전류 방향을 바꾸어 주는 갈라진 고리.'], ['자기력', 'magnetic force', '자기장 속에서 전류나 움직이는 전하가 받는 힘.']],
  how: '돌림힘이 전류, 자기장, 각도의 코사인에 비례한다고 두고 마찰을 넣어 회전 운동을 계산한다. 회전 속력은 실제 전동기보다 훨씬 느리게 조절했다.' },
{ id: 'cyclotron', t: '사이클로트론', en: 'cyclotron', lv: 2, ib: ['D.3'],
  s: '자기장으로 원을 그리게 하고 틈을 지날 때마다 가속하는 장치에서, 반지름이 커져도 주기가 같은 이유와 그 한계를 확인한다.',
  sim: { ar: [1.22, 0.54], re: true, p: { q: ['입자', { p: '양성자', a: '알파 입자' }, 'p'], B: ['자기장', 'T', 0.5, 2, 0.05, 1.5], V: ['틈의 전압', 'MV', 0.2, 3, 0.1, 1.5], f: ['교류의 진동수(맞는 값 = 1)', '', 0.95, 1.05, 0.002, 1, { d: 3 }], r: ['상대론 효과 포함', false] }, pre: [['박자가 맞음', { f: 1, r: false }], ['3% 어긋난 진동수', { f: 1.03, r: false }], ['상대론 효과', { B: 2, V: 0.6, f: 1, r: true }]],
    init(p) { const m = p.q === 'p' ? MP : 3727.38, q = p.q === 'p' ? 1 : 2; return { P: cyclo({ B: p.B, V: p.V * 1000, m, q, Rm: 0.5, f: p.f, rel: p.r }), i: 0, a: 0, m, q, w: 0 }; }, step(s, p, dt, api) { let D = dt * (3 + min(16, s.i * 0.5)); while (D > 0) { const left = PI - s.a; if (D < left) { s.a += D; D = 0; } else { D -= left; s.a = 0; s.i++; if (s.i >= s.P.length - 1) { s.i = s.P.length - 1; s.out = true; api.stop(); return; } } } },
    draw(g, s, p) {
      const [A, B] = g.nar ? g.rows(g.R, [0.6, 0.4], 14) : g.cols(g.R, [0.54, 0.46], 28), V = g.view(A, [-0.62, 0.62], [-0.6, 0.6]), X = V.X(0), Y = V.Y(0), S = V.sx, gp = 0.014 * S; g.c.save(); g.pl([...range(61, (i) => [X - gp + 0.55 * S * cos(PI / 2 + (PI * i) / 60), Y - 0.55 * S * sin(PI / 2 + (PI * i) / 60)])], 'sub', 2, { close: true, fill: 'grid' }); g.pl([...range(61, (i) => [X + gp + 0.55 * S * cos(-PI / 2 + (PI * i) / 60), Y - 0.55 * S * sin(-PI / 2 + (PI * i) / 60)])], 'sub', 2, { close: true, fill: 'grid' }); g.c.restore();
      const Q = s.P[s.i], arc = (q, a1) => { const c = q.yc; return range(ceil(a1 / 0.08) + 1, (i) => { const a = min(a1, i * 0.08), t = (q.s > 0 ? PI / 2 : -PI / 2) - a; return [X + (q.s > 0 ? 1 : 1) * q.r * S * cos(t) + (q.s > 0 ? gp : -gp), Y - (c + q.r * sin(t)) * S]; }); }; let yc = 0, y = 0; const L = []; for (let i = 0; i <= s.i; i++) { const q = s.P[i]; if (i === 0) y = q.r; q.yc = q.s > 0 ? y - q.r : y + q.r; const a1 = i === s.i ? s.a : PI; const pts = arc(q, a1); if (i > s.i - 46) L.push(...pts); y = q.s > 0 ? q.yc - q.r : q.yc + q.r; } if (L.length > 1) { g.pl(L, 's2', 1.9); g.ci(...L[L.length - 1], 6, 's2', 'stage', 2); } const e = cos(Q.ph); g.tx('위에서 본 모습(자기장은 화면에 수직)', A.x, A.y + 6, 'sub', 11.5); g.tx('틈', X, Y + 0.55 * S + 13, 'sub', 11.5, 'center');
      const U = g.plot(B, { x: [0, max(6, s.P.length - 1)], y: [0, max(...s.P.map((q) => q.K)) * 1.15], xl: '틈을 지난 횟수', yl: '운동 에너지 (MeV)' }); U.cv(s.P.map((q, i) => [i, q.K]), 'sub/60', 1.4, [4, 4]); U.cv(s.P.slice(0, s.i + 1).map((q, i) => [i, q.K]), 's2', 2.8); const Km = this.max(p, s); if (Km < max(...s.P.map((q) => q.K)) * 1.14) U.hl(Km, 's3', '반지름 0.5 m의 한계', [5, 4], 'left'); U.dot(s.i, Q.K, 's2', 6);
    }, max: (p, s) => { const pc = (s.q * p.B * CL * 0.5) / 1e6; return p.r ? sqrt(pc * pc + s.m * s.m) - s.m : (pc * pc) / (2 * s.m); },
    read(s, p) { const Q = s.P[s.i], w = (s.q * p.B * CL * CL) / (s.m * 1e6); return [['운동 에너지', fx(Q.K, 2) + ' MeV'], ['회전 반지름', fx(Q.r * 100, 1) + ' cm'], ['회전 진동수 qB/2πm', fx(w / TAU / 1e6 / (p.r ? 1 + Q.K / s.m : 1), 2) + ' MHz'], ['틈에서의 위상 어긋남', fx(abs(Q.ph) / DEG, 0) + '°', abs(Q.ph) > PI / 2 ? 'warn' : null]]; } },
  q: [['입자가 빨라져 반지름이 2배가 되면 한 바퀴 도는 시간도 2배가 되는가?', '같다. 반지름이 속력에 비례해 커지므로 길이와 속력이 함께 2배가 된다. 그래서 일정한 진동수의 교류로 계속 가속할 수 있다.'], ['자기장이 입자를 가속하는가?', '빠르게 만들지는 않는다. 자기력은 항상 속도에 수직이라 일을 하지 않고 방향만 바꾼다. 에너지는 틈의 전기장에서 얻는다.']],
  x: R`## 직관
그네를 밀 때마다 조금씩 세게 흔들리게 하듯, 입자가 같은 틈을 지날 때마다 전기장으로 한 번씩 민다. 자기장이 입자를 매번 틈으로 되돌려 주므로 긴 가속 장치가 필요 없다.
## 반지름과 주기
자기력이 구심력이 되므로
$$qvB=\frac{mv^2}r\quad\Rightarrow\quad r=\frac{mv}{qB}$$
이고, 한 바퀴 도는 시간은
$$T=\frac{2\pi r}v=\frac{2\pi m}{qB}$$
이다. 속력이 사라진다. 교류의 진동수를 $f=\dfrac{qB}{2\pi m}$로 맞추면 입자는 틈을 지날 때마다 가속된다.
## 최대 에너지
자석의 반지름 $R$까지 커지면 꺼낸다.
$$E_k=\frac{(qBR)^2}{2m}$$
틈의 전압은 최종 에너지와 관계없다. 전압이 낮으면 더 여러 번 돌 뿐이다.
## 상대론적 한계
빨라지면 운동량이 $\gamma mv$이므로 주기가 $T=2\pi\gamma m/qB$로 길어진다. 입자가 점점 늦게 도착해, 어긋남이 90도를 넘으면 오히려 감속된다. 양성자에서는 20 MeV 근처부터 문제가 된다. 가속하는 동안 진동수를 낮추거나(싱크로사이클로트론), 바깥으로 갈수록 자기장을 세게 하거나, 반지름을 고정하고 자기장을 키우는(싱크로트론) 방법으로 넘어선다.
## 쓰임새
1932년 로런스가 지름 약 28 cm인 장치로 양성자를 1 MeV 넘게 가속했다. 지금은 병원에서 PET 검사에 쓰는 방사성 물질을 만드는 데 널리 쓰인다.`,
  lim: '틈을 지나는 시간이 매우 짧고 자기장이 고르다고 보았다. 실제 장치에서는 입자를 가운데 면으로 되돌리는 집속이 필요해 자기장을 바깥으로 갈수록 조금 약하게 한다. 화면의 궤적을 구별할 수 있도록 틈의 전압을 실제(수십 kV)보다 훨씬 높게 했다.', next: ['lorentz-force', 'relativistic-dynamics', 'magnetic-mirror'],
  terms: [['사이클로트론', 'cyclotron', '일정한 자기장과 일정한 진동수의 전기장으로 입자를 나선형으로 가속하는 장치.'], ['사이클로트론 진동수', 'cyclotron frequency', '자기장 속 입자의 회전 진동수 qB/2πm. 느린 입자에서는 속력과 무관하다.'], ['싱크로트론', 'synchrotron', '반지름을 고정하고 자기장과 진동수를 함께 키우며 가속하는 장치.']],
  how: '반 바퀴마다 회전 시간과 교류의 위상을 계산해 틈에서 얻는 에너지를 더한다. 자석의 반지름은 0.5 m다. 화면에는 최근 반 바퀴 46개의 궤적만 남긴다.' },
];
