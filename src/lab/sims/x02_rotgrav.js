import { PI, TAU, sin, cos, sqrt, abs, hypot, min, max, clamp, rk4, range, fx, atan2, round } from '../core/util.js';
const R = String.raw, MU = 398600.4, C0 = () => '#000', self = (id) => L0.find((c) => c.id === id).sim;
const L0 = [
{ id: 'angular-momentum', t: '각운동량 보존', en: 'conservation of angular momentum', lv: 2, ib: ['A.4'], tr: 'rot',
  s: '회전의자에 앉은 사람이 추를 끌어당길 때 회전이 빨라지는 정도를 측정하고, 늘어난 운동 에너지가 어디서 왔는지 찾는다.',
  sim: { ar: [1.02, 0.5], re: ['m', 'w'], p: { r: ['추에서 회전축까지의 거리', 'm', 0.15, 1, 0.01, 0.9], m: ['추 하나의 질량', 'kg', 0.5, 5, 0.5, 2], w: ['처음 각속도', 'rad s⁻¹', 0.5, 4, 0.1, 1.5] }, hint: '추를 끌어 안쪽이나 바깥쪽으로 옮긴다.', acts: { '팔 당기기': (s) => { s.go = 0.18; }, '팔 벌리기': (s) => { s.go = 0.95; } },
    I: (p, r) => 0.9 + 2 * p.m * r * r, init(p) { return { r: p.r, th: 0.4, L: this.I(p, p.r) * p.w, r0: p.r, w0: p.w, go: null }; }, on(s, p, k) { if (k === 'r') s.go = p.r; },
    step(s, p, dt, api) { if (s.go != null) { const d = s.go - s.r, v = 0.9 * dt; if (abs(d) <= v) { s.r = s.go; s.go = null; api.set('r', round(s.r * 100) / 100); s.go = null; } else s.r += Math.sign(d) * v; } s.th += (s.L / this.I(p, s.r)) * dt; },
    draw(g, s, p) {
      const [A, B] = g.nar ? g.rows(g.R, [0.56, 0.44], 14) : g.cols(g.R, [0.46, 0.54], 26), V = g.view(A, [-1.25, 1.25], [-1.2, 1.2]), X = V.X(0), Y = V.Y(0), S = V.sx, c = cos(s.th), n = sin(s.th), w = s.L / this.I(p, s.r); g.ci(X, Y, 1.02 * S, null, 'line', 1.2); g.ci(X, Y, 0.34 * S, 'grid', 'sub', 1.6); const P = (a, b) => [X + (a * c - b * n) * S, Y - (a * n + b * c) * S];
      g.pl([P(-s.r, 0), P(s.r, 0)], 'sub', 9); g.el(X, Y, 0.27 * S, 0.14 * S, -s.th, 'sub', 'ink', 1.5); g.ci(X, Y, 0.1 * S, 's4', 'ink', 1.5); g.pl([P(0.03, 0.09), P(0, 0.145), P(-0.03, 0.09)], 'ink', 2); s.h = [P(s.r, 0), P(-s.r, 0)]; for (const q of s.h) { g.ci(...q, 8 + 2.4 * p.m, 's1', 'stage', 2); g.tx(`${p.m}`, q[0], q[1], 'stage', 11, 'center', 'middle', 700); } const u = min(2.4, w * 0.22); g.arc(X, Y, 1.1 * S, -s.th - u, -s.th, 's2', 4); const e = -s.th - u, ex = X + 1.1 * S * cos(e), ey = Y + 1.1 * S * sin(e); g.ar(ex + 8 * sin(-e), ey + 8 * cos(e) * 1, ex - 6 * sin(-e), ey - 6 * cos(e), 's2', 4); g.view_ = [X, Y, S];
      const [C, D] = g.nar ? g.cols(B, [1, 1], 14) : g.rows(B, [1, 1], 18), wf = (r) => s.L / this.I(p, r), U = g.plot(C, { x: [0, 1], y: [0, wf(0.15) * 1.12], xl: '추의 거리 (m)', yl: '각속도 (rad s⁻¹)' }); U.fn(wf, 's2', 2.2, null, 0.15, 1); U.dot(s.r, w, 's2', 5.5); U.dot(s.r0, s.w0, 'sub', 3.5); const K = (r) => (s.L * s.L) / (2 * this.I(p, r)), Q = g.plot(D, { x: [0, 1], y: [0, K(0.15) * 1.12], xl: '추의 거리 (m)', yl: '운동 에너지 (J)' }); Q.fn(K, 's1', 2.2, null, 0.15, 1); Q.dot(s.r, K(s.r), 's1', 5.5); Q.hl(K(s.r0), 'sub', null, [3, 4]);
    },
    drag(s, p, x, y, ph, g, api) { if (ph === 0 && !s.h?.some((q) => hypot(q[0] - x, q[1] - y) < 30)) return false; const [X, Y, S] = g.view_; s.r = clamp(hypot(x - X, y - Y) / S, 0.15, 1); api.set('r', round(s.r * 100) / 100); s.go = null; },
    read(s, p) { const I = this.I(p, s.r), w = s.L / I, K = (s.L * w) / 2, K0 = (s.L * s.w0) / 2; return [['관성모멘트 I', fx(I, 2) + ' kg m²'], ['각속도 ω', fx(w, 2) + ' rad s⁻¹'], ['각운동량 Iω', fx(I * w, 2) + ' kg m² s⁻¹'], ['팔이 한 일', fx(K - K0, 2) + ' J']]; } },
  q: [['추를 끌어당기면 각운동량, 각속도, 운동 에너지 가운데 무엇이 커지는가?', '각속도와 운동 에너지가 커지고 각운동량은 그대로다. 외부 돌림힘이 없기 때문이다.'], ['운동 에너지가 늘어난 만큼의 에너지는 어디서 왔는가?', '추를 안쪽으로 당기는 힘이 한 일에서 왔다. 회전하는 추를 안으로 옮기려면 구심력보다 큰 힘으로 당기며 이동시켜야 한다.']],
  x: R`## 직관
피겨 선수가 팔을 모으면 저절로 빨리 돈다. 밖에서 회전시키는 힘이 없어도, 질량이 축 가까이 모이면 같은 각운동량으로 더 빨리 회전해야 하기 때문이다.
## 원리
직선 운동에서 $F=\dfrac{dp}{dt}$이듯, 회전에서는
$$\tau=\frac{dL}{dt},\qquad L=I\omega$$
이다. 외부 돌림힘이 0이면 $L$이 일정하므로
$$I_1\omega_1=I_2\omega_2$$
이다. 여기서는 사람과 의자의 관성모멘트를 $I_0$, 추를 질점으로 보아 $I=I_0+2mr^2$으로 계산한다.
## 운동 에너지
$$E_k=\tfrac12I\omega^2=\frac{L^2}{2I}$$
$L$이 일정할 때 $I$가 작아지면 $E_k$는 커진다. 에너지가 저절로 생긴 것이 아니라 팔이 추를 안으로 당기며 일을 했다.
## 각운동량 충격량
돌림힘이 짧은 시간 작용하면 $\Delta L=\tau\Delta t$이다. 돌림힘–시간 그래프 아래의 넓이가 각운동량의 변화다.
## 나타나는 곳
- 행성은 태양에 가까울수록 빠르다(케플러 제2법칙).
- 큰 별의 중심부가 지름 약 20 km의 중성자별로 수축하면 1초에 수십 번 이상 자전할 수 있다.`,
  lim: '의자 축의 마찰을 무시했고 추를 크기가 없는 질점으로 보았다. 팔의 질량이 옮겨지는 효과도 사람의 관성모멘트에 넣지 않았다. 회전축의 방향이 변할 수 있는 물체에서는 각운동량을 벡터로 다루어야 한다.', next: ['gyroscope', 'inertia-tensor'],
  terms: [['각운동량', 'angular momentum', '회전 운동의 양. 고정축 회전에서는 관성모멘트와 각속도의 곱이다.'], ['각운동량 보존', 'conservation of angular momentum', '외부 돌림힘의 합이 0이면 각운동량이 변하지 않는다는 법칙.'], ['각운동량 충격량', 'angular impulse', '돌림힘과 작용한 시간의 곱. 각운동량의 변화와 같다.']],
  how: '사람과 의자의 관성모멘트는 0.9 kg m²로 두었다. 추를 움직이는 동안에도 매 순간 각운동량이 일정하도록 각속도를 계산한다.' },
{ id: 'hohmann', t: '궤도 옮기기와 호만 전이', en: 'orbital manoeuvres', lv: 2, ib: ['D.1'], tr: 'grav',
  s: '낮은 원 궤도에서 높은 원 궤도로 옮길 때 언제, 얼마나 가속해야 하는지 계산하고, 직접 분사하며 궤도가 어떻게 변하는지 시험한다.',
  sim: { ar: [1.16, 0.54], re: ['a', 'b'], p: { a: ['처음 궤도의 반지름', '×10³ km', 6.7, 20, 0.1, 10], b: ['목표 궤도의 반지름', '×10³ km', 8, 45, 0.1, 26] }, pre: [['저궤도에서 정지궤도로', { a: 6.7, b: 42.2 }], ['조금만 높이기', { a: 10, b: 13 }], ['낮은 궤도로 내려오기', { a: 20, b: 9 }]], acts: { '앞으로 분사': (s, p) => self('hohmann').fire(s, p, 0.1), '뒤로 분사': (s, p) => self('hohmann').fire(s, p, -0.1) }, hint: '분사 단추를 누르면 자동 전이를 멈추고, 한 번에 0.1 km s⁻¹씩 직접 조종한다.',
    plan(p) { const a = p.a * 1e3, b = p.b * 1e3, m = (a + b) / 2, v = (r, A) => sqrt(MU * (2 / r - 1 / A)); return { d1: v(a, m) - sqrt(MU / a), d2: sqrt(MU / b) - v(b, m), T: PI * sqrt(m ** 3 / MU), v1: sqrt(MU / a), v2: sqrt(MU / b), va: v(a, m), vb: v(b, m) }; },
    init(p) { const c = this.plan(p), a = p.a * 1e3; return { c, y: [a, 0, 0, c.v1], t0: min(0.45 * TAU * sqrt(a ** 3 / MU), 0.6 * c.T), k: 0, T: 0, H: [], tr: [], man: false, dv: 0 }; }, fire(s, p, d) { s.man = true; const v = hypot(s.y[2], s.y[3]); s.y[2] *= 1 + d / v; s.y[3] *= 1 + d / v; s.dv += abs(d); s.fl = 0.25; },
    step(s, p, dt, api) { const acc = (y) => { const r3 = hypot(y[0], y[1]) ** 3; return [y[2], y[3], (-MU * y[0]) / r3, (-MU * y[1]) / r3]; }, c = s.c; let D = (dt * (s.man ? min(c.T, 1.2e4) : c.T)) / 5.5; while (D > 1e-6) { const r = hypot(s.y[0], s.y[1]); let h = min(D, 0.012 * sqrt(r ** 3 / MU)); const next = s.man ? Infinity : s.k === 0 ? s.t0 : s.k === 1 ? s.t0 + c.T : Infinity; if (s.T + h > next) h = max(0, next - s.T); s.y = rk4(s.y, (q) => acc(q), h); s.T += h; D -= h || 1; if (!s.man && s.k < 2 && s.T >= next - 1e-6) { const v = hypot(s.y[2], s.y[3]), d = s.k === 0 ? c.d1 : c.d2; s.y[2] *= 1 + d / v; s.y[3] *= 1 + d / v; s.dv += abs(d); s.k++; s.fl = 0.3; s.H.push([hypot(s.y[0], s.y[1]), v]); } if (hypot(s.y[0], s.y[1]) < 6371) { s.crash = true; api.stop(); break; } if (hypot(s.y[0], s.y[1]) > 4e5) { api.stop(); break; } } s.fl = max(0, (s.fl || 0) - dt); s.tr.push([s.y[0], s.y[1]]); s.H.push([hypot(s.y[0], s.y[1]), hypot(s.y[2], s.y[3])]); if (s.tr.length > 700) { s.tr.shift(); } if (s.H.length > 900) s.H.shift(); if (!s.man && s.k === 2 && s.T > s.t0 + c.T + 0.75 * TAU * sqrt((p.b * 1e3) ** 3 / MU)) api.stop(); },
    draw(g, s, p) {
      const [A, B] = g.nar ? g.rows(g.R, [0.62, 0.38], 14) : g.cols(g.R, [0.56, 0.44], 26), [x, y, u, w] = s.y, r = hypot(x, y), v = hypot(u, w), E = (v * v) / 2 - MU / r, sa = -MU / 2 / E, h = x * w - y * u, ex = (w * h) / MU - x / r, ey = (-u * h) / MU - y / r, e = hypot(ex, ey), M = max(p.a * 1e3, p.b * 1e3, s.man && e < 1 ? min(sa * (1 + e), 1.2e5) : 0) * 1.12, V = g.view(A, [-M, M], [-M, M]), O = [V.X(0), V.Y(0)]; g.ci(...O, p.a * 1e3 * V.sx, null, 'sub', 1.4, [4, 4]); g.ci(...O, p.b * 1e3 * V.sx, null, 's3', 1.6); if (e < 1) { const b = sa * sqrt(1 - e * e), f = atan2(ey, ex); g.pl(range(181, (i) => { const t = (i * TAU) / 180, X = sa * (cos(t) - e), Y = b * sin(t); return [V.X(X * cos(f) - Y * sin(f)), V.Y(X * sin(f) + Y * cos(f))]; }), 's1/55', 1.4, { dash: [3, 4] }); }
      g.ci(...O, 6371 * V.sx, 's1/50', 's1', 1.6); g.tx('지구', O[0], O[1], 'ink', 11.5, 'center'); g.clip(A, () => { g.pl(s.tr.map((q) => [V.X(q[0]), V.Y(q[1])]), 's2', 2.4); const X = V.X(x), Y = V.Y(y); g.ar(X, Y, X + (u / v) * (14 + 5 * v), Y - (w / v) * (14 + 5 * v), 's1', 3); if (s.fl > 0) g.ci(X, Y, 14 * (s.fl * 3 + 0.3), 's2/45'); g.ci(X, Y, 6, 's2', 'stage', 2); }); g.leg([['목표 궤도', 's3'], ['지나온 길', 's2']], A.x, A.y + 8);
      const rm = max(p.a, p.b, ...s.H.map((q) => q[0] / 1e3)) * 1.05, U = g.plot(B, { x: [5, min(rm, 200)], y: [0, max(s.c.v1, s.c.va, v) * 1.12], xl: '지구 중심까지의 거리 (×10³ km)', yl: '속력 (km s⁻¹)' }); U.fn((q) => sqrt(MU / (q * 1e3)), 'sub', 1.4, [4, 4]); U.cv(s.H.map((q) => [q[0] / 1e3, q[1]]), 's2', 2.2); U.dot(r / 1e3, v, 's2', 5.5); g.leg([['원 궤도의 속력', 'sub', true]], U.b.x + U.b.w, U.b.y + 7, 'right');
    },
    read(s, p) { const c = s.c, q = (d) => (d >= 0 ? '+' : '') + fx(d, 3) + ' km s⁻¹'; return [['첫 번째 분사', q(c.d1)], ['두 번째 분사', q(c.d2)], ['전이에 걸리는 시간', fx(c.T / 3600, 2) + ' h'], ['지금까지 쓴 Δv', fx(s.dv, 3) + ' km s⁻¹', s.crash ? 'warn' : null], ...(s.crash ? [['결과', '지표에 충돌', 'warn']] : [])]; } },
  q: [['높은 궤도로 옮기기 위해 두 번 모두 앞으로 가속했다. 도착한 궤도에서의 속력은 처음보다 빠른가?', '느리다. 멀어지는 동안 운동 에너지가 위치 에너지로 바뀌어 속력이 크게 줄기 때문이다. 원 궤도의 속력은 $\\sqrt{GM/r}$로 멀수록 느리다.'], ['같은 궤도에서 앞서 가는 위성을 따라잡으려고 앞으로 분사하면 어떻게 되는가?', '궤도가 커지고 주기가 길어져 오히려 뒤처진다. 따라잡으려면 뒤로 분사해 낮은 궤도로 내려가 주기를 줄여야 한다.']],
  x: R`## 직관
원 궤도에서 앞으로 가속하면 그 자리에서 높아지는 것이 아니라 반대편이 높아진다. 그래서 반대편에 도착했을 때 한 번 더 가속해야 그 높이의 원 궤도가 된다.
## 궤도의 에너지
질량 $m$인 위성의 총 에너지는 궤도의 긴반지름 $a$만으로 정해진다.
$$E=\frac12mv^2-\frac{GMm}{r}=-\frac{GMm}{2a}$$
속력에 대해 정리하면 다음과 같다.
$$v=\sqrt{GM\left(\frac2r-\frac1a\right)}$$
원 궤도($a=r$)에서는 $v=\sqrt{GM/r}$, 탈출($a\to\infty$)에서는 $v=\sqrt{2GM/r}$이 된다.
## 호만 전이
반지름 $r_1$과 $r_2$인 두 원에 모두 접하는 타원의 긴반지름은 $a=\tfrac12(r_1+r_2)$이다. 두 번의 속도 변화는
$$\Delta v_1=\sqrt{\frac{GM}{r_1}}\left(\sqrt{\frac{2r_2}{r_1+r_2}}-1\right)$$
$$\Delta v_2=\sqrt{\frac{GM}{r_2}}\left(1-\sqrt{\frac{2r_1}{r_1+r_2}}\right)$$
이다. 걸리는 시간은 타원 주기의 절반이다.
$$t=\pi\sqrt{\frac{a^3}{GM}}$$
## 총 에너지와 속력
$E=-GMm/2r$이므로 궤도가 높을수록 총 에너지는 크지만 운동 에너지는 작다. 대기 저항으로 에너지를 잃는 위성이 오히려 빨라지는 것도 같은 이유다.`,
  lim: '분사가 순간적으로 일어나고 모든 궤도가 한 평면 위에 있다고 보았다. 지구가 완전한 구가 아닌 효과와 대기, 달과 태양의 중력은 무시했다. 반지름의 비가 약 11.94보다 크면 세 번 분사하는 이중 타원 전이가 연료를 덜 쓸 수 있다.', next: ['three-body', 'rocket'],
  terms: [['호만 전이', 'Hohmann transfer', '두 원 궤도에 접하는 타원을 이용해 두 번의 분사로 궤도를 옮기는 방법.'], ['긴반지름', 'semi-major axis', '타원의 긴 지름의 절반. 궤도의 에너지와 주기를 결정한다.'], ['정지궤도', 'geostationary orbit', '공전 주기가 지구의 자전 주기와 같은 적도 위의 원 궤도. 반지름은 약 42 200 km다.']],
  how: '지구의 중력 상수 GM = 398 600 km³ s⁻²를 써서 운동 방정식을 적분하고, 계산된 시각에 진행 방향으로 속도를 바꾼다. 점선 타원은 지금 분사를 멈추면 따라갈 궤도다.' },
];
export default L0;
