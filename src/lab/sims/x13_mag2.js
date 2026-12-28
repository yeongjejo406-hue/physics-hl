import { PI, DEG, sin, cos, sqrt, abs, hypot, max, range, fx, ceil, asin } from '../core/util.js';
import { C as TH } from '../core/gfx.js';
import { mirB, boris } from './x12_mag.js';
const R = String.raw, RGB = (k) => TH.rgb[k] || [128, 128, 128], CC = 29.9792458;
export default [
{ id: 'magnetic-mirror', t: '자기 거울과 플라스마 가둠', en: 'magnetic mirror', lv: 3, ib: ['D.3'],
  s: '자기장이 센 곳에서 입자가 튕겨 돌아오는 이유를 보존되는 자기 모멘트로 설명하고, 어떤 입자가 새어 나가는지 예측한다.',
  sim: { ar: [1.14, 0.54], re: true, p: { a: ['가운데에서 속도와 자기장의 각', '°', 5, 88, 1, 60], R: ['거울비 B_{끝}/B_{가운데}', '', 1.5, 6, 0.1, 3] }, pre: [['갇힌 입자', { a: 60, R: 3 }], ['새어 나가는 입자', { a: 28, R: 3 }], ['경계 바로 위', { a: 37, R: 3 }]],
    init(p) { const v = 0.055, a = p.a * DEG; return { r: [0.24, (v * sin(a)) * 1, 0], v: [v * sin(a), 0, v * cos(a)], v0: v, tr: [], M: [], T: 0, k: p.R - 1 }; }, step(s, p, dt, api) { const D = dt * 26, n = ceil(D / 0.06); for (let i = 0; i < n; i++) { [s.r, s.v] = boris(s.r, s.v, s.k, D / n); if (i % 2 === 0) s.tr.push([s.r[2], s.r[0]]); } s.T += D; const B = mirB(...s.r, s.k), b = hypot(...B), vp = (s.v[0] * B[0] + s.v[1] * B[1] + s.v[2] * B[2]) / b, v2 = s.v[0] ** 2 + s.v[1] ** 2 + s.v[2] ** 2; s.vp = vp; s.vt = sqrt(max(0, v2 - vp * vp)); s.M.push([s.t, (v2 - vp * vp) / b / (s.v0 * sin(p.a * DEG)) ** 2, vp / s.v0]); while (s.tr.length > 2600) s.tr.shift(); if (s.M.length > 1500) s.M.shift(); if (abs(s.r[2]) > 1.3) { s.lost = true; api.stop(); } },
    draw(g, s, p) {
      const [A, B] = g.rows(g.R, [0.52, 0.48], 18), V = g.view(A, [-1.32, 1.32], [-0.52, 0.52], false), k = p.R - 1; g.clip(A, () => { for (const r0 of [0.1, 0.24, 0.38, 0.52]) for (const q of [1, -1]) g.pl(range(81, (i) => { const z = -1.35 + (2.7 * i) / 80; return [V.X(z), V.Y((q * r0) / sqrt(1 + k * z * z))]; }), 'sub/65', 1.4); g.ln(V.X(-1.32), V.Y(0), V.X(1.32), V.Y(0), 'line', 1, [3, 4]); for (const z of [-1, 1]) { g.re(V.X(z) - 7, V.Y(0.5), 14, V.Y(0.36) - V.Y(0.5), 's4'); g.re(V.X(z) - 7, V.Y(-0.36), 14, V.Y(-0.5) - V.Y(-0.36), 's4'); } g.pl(s.tr.map((q) => [V.X(q[0]), V.Y(q[1])]), 's1', 1.4); g.ci(V.X(s.r[2]), V.Y(s.r[0]), 6, 's2', 'stage', 2); }); g.tx('코일', V.X(1), V.Y(0.5) - 2, 'sub', 11.5, 'center', 'middle', 400, true); g.tx('옆에서 본 모습(자기력선과 입자의 궤적)', A.x, A.y + 6, 'sub', 11.5, 'left', 'middle', 400, true); if (s.lost) g.tx('새어 나갔다', V.X(0), V.Y(-0.4), 's8', 15, 'center', 'middle', 700, true);
      const [C, D] = g.cols(B, g.nar ? [1, 1] : [0.42, 0.58], g.nar ? 14 : 28), W = g.plot(C, { x: [-1.1, 1.1], y: [0, 1.1], xl: '나란한 속도 v∥/v', yl: '수직인 속도 v⊥/v', nx: 3 }), ac = asin(1 / sqrt(p.R)); W.cl(() => { for (const q of [1, -1]) g.pl([[W.X(0), W.Y(0)], [W.X(q * 1.5 * cos(0)), W.Y(0)], [W.X(q * 1.5 * cos(ac)), W.Y(1.5 * sin(ac))]], null, 0, { fill: 's8/28', close: true }); }); W.cv(range(61, (i) => [cos((i * PI) / 60), sin((i * PI) / 60)]), 'sub', 1.4); const a = p.a * DEG; W.dot(cos(a), sin(a), 's4', 5, '가운데', cos(a) > 0.5 ? 'right' : 'left'); W.dot((s.vp ?? s.v0 * cos(a)) / s.v0, (s.vt ?? s.v0 * sin(a)) / s.v0, 's2', 5.5); W.tx('새는 영역', 0.62, 0.12, 's8', 11.5, 'center', 'middle', 600);
      const t1 = max(12, s.t), U = g.plot(D, { x: [t1 - 12, t1], y: [-1.1, 1.35], xl: '시간 (s)', yl: '처음 값에 대한 비' }); U.cv(s.M.map((q) => [q[0], q[2]]), 's2', 1.8); U.cv(s.M.map((q) => [q[0], q[1]]), 's7', 2.6); g.leg([['μ', 's7'], ['v∥', 's2']], U.b.x + U.b.w, U.b.y - 11, 'right');
    },
    read(s, p) { const ac = asin(1 / sqrt(p.R)) / DEG, z = p.a > ac ? sqrt((1 / sin(p.a * DEG) ** 2 - 1) / (p.R - 1)) : NaN, m = s.M.length ? s.M[s.M.length - 1][1] : 1; return [['새지 않는 최소 각', fx(ac, 1) + '°'], ['예측', p.a > ac ? '갇힌다' : '새어 나간다', p.a > ac ? null : 'warn'], ['튕기는 위치(이론)', isFinite(z) ? fx(z, 2) + ' (끝 = 1)' : '–'], ['자기 모멘트의 비', fx(m, 3)]]; } },
  q: [['자기력은 일을 하지 않는다. 그런데 무엇이 입자를 되돌려 보내는가?', '자기력선이 모이는 곳에서는 자기장에 비스듬한 성분이 생겨, 자기력이 약한 쪽을 향하는 성분을 갖는다. 속력은 그대로이고 나란한 운동이 회전 운동으로 바뀔 뿐이다.'], ['입자의 속력을 2배로 높이면 더 쉽게 새어 나가는가?', '그렇지 않다. 새는지는 가운데에서의 각도와 거울비로만 정해지고 속력과는 관계없다. 다만 너무 빨라 회전 반지름이 커지면 자기 모멘트가 보존되지 않게 된다.']],
  x: R`## 직관
팔을 모으면 빨리 도는 피겨 선수처럼, 입자는 자기장이 센 곳으로 갈수록 빨리 회전한다. 전체 속력은 일정하므로 회전에 쓴 만큼 앞으로 가는 속도가 줄고, 다 쓰면 멈췄다가 돌아온다.
## 자기 모멘트의 보존
회전하는 입자는 작은 고리 전류와 같고, 그 자기 모멘트는
$$\mu=\frac{mv_\perp^2}{2B}$$
이다. 한 번 회전하는 동안 자기장이 조금만 변하면 $\mu$는 거의 일정하다. 이는 회전 운동의 작용 변수 $\oint p\,dq$에 비례하는 [[adiabatic-invariant|단열 불변량]]이다.
## 튕기는 조건
에너지 보존 $v^2=v_\parallel^2+v_\perp^2$과 $v_\perp^2\propto B$를 함께 쓰면
$$v_\parallel^2=v^2\left(1-\frac{B}{B_0}\sin^2\alpha_0\right)$$
이다. $B=B_0/\sin^2\alpha_0$인 곳에서 $v_\parallel=0$이 되어 되돌아온다. 끝의 자기장이 $B_m$이면
$$\sin^2\alpha_0>\frac{B_0}{B_m}=\frac1{R_m}$$
인 입자만 갇힌다. 나머지는 손실 원뿔로 빠져나간다.
## 힘으로 보기
평균하면 입자는 자기장의 기울기를 따라 힘을 받는다.
$$F_\parallel=-\mu\frac{\partial B}{\partial z}$$
전하의 부호와 관계없이 센 곳에서 밀려난다.
## 자연과 실험실
- 밴앨런대: 지구 자기장의 두 극이 거울 역할을 해 전자와 양성자를 가둔다. 새어 나온 입자가 대기와 부딪히면 오로라가 된다.
- 핵융합: 거울 장치는 끝으로 새는 입자를 막기 어려워, 자기력선을 고리로 이은 토카막이 주류가 되었다.
- 우주선의 가속: 움직이는 자기 거울 사이를 오가며 에너지를 얻는다(페르미 가속).`,
  lim: '입자 하나만 다루고 입자끼리의 충돌을 무시했다. 실제 플라스마에서는 충돌로 각도가 바뀌어 갇힌 입자도 조금씩 손실 원뿔로 들어간다. 자기장은 축 근처에서만 정확한 모양이다. 회전 반지름이 자기장이 변하는 길이에 비해 충분히 작아야 자기 모멘트가 보존된다.', next: ['adiabatic-invariant', 'two-stream'],
  terms: [['자기 거울', 'magnetic mirror', '자기장이 센 곳에서 대전 입자가 되돌아오는 구조.'], ['자기 모멘트', 'magnetic moment', '회전하는 입자의 고리 전류와 넓이의 곱. 천천히 변하는 자기장에서 보존된다.'], ['손실 원뿔', 'loss cone', '갇히지 않고 빠져나가는 속도 방향의 영역.'], ['거울비', 'mirror ratio', '끝과 가운데의 자기장 세기의 비.']],
  how: '운동 방정식을 에너지를 정확히 보존하는 보리스 방법으로 적분한다. 세로 방향은 조금 늘려 그렸다. 붉은 부분이 새어 나가는 속도 방향이다.' },
];
