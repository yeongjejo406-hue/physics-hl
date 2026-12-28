import { PI, TAU, sqrt, abs, hypot, min, max, clamp, rk4, fx, floor } from '../core/util.js';
const R = String.raw;
export default [
{ id: 'weight-planets', t: '질량과 무게', en: 'mass and weight', lv: 1, ib: ['D.1'],
  s: '같은 공을 네 천체에서 동시에 떨어뜨려, 질량은 그대로인데 무게와 떨어지는 시간이 달라지는 것을 비교한다.',
  sim: { ar: [0.95, 0.5], re: true, p: { m: ['공의 질량', 'kg', 0.5, 10, 0.5, 2], h: ['떨어뜨리는 높이', 'm', 1, 20, 1, 10] },
    W: [['지구', 9.8, 's1'], ['달', 1.62, 's7'], ['화성', 3.71, 's2'], ['목성', 24.8, 's4']], init(p) { return { T: this.W.map((w) => sqrt((2 * p.h) / w[1])) }; }, step(s, p, dt, api) { if (s.t > s.T[1] + 0.2) api.stop(); },
    draw(g, s, p) { const C = g.cols(g.R, [1, 1, 1, 1], g.nar ? 6 : 16); this.W.forEach(([n, G, c], i) => { const r = C[i], y0 = r.y + 34, y1 = r.y + r.h - 58, d = min(0.5 * G * s.t * s.t, p.h), R0 = 6 + p.m * 0.8, cx = r.x + r.w / 2, y = y0 + ((y1 - y0 - R0) * d) / p.h; g.ln(cx, y0, cx, y1, 'grid', 2); g.re(r.x, y1, r.w, 5, c); g.tx(n, cx, r.y + 9, 'ink', 14, 'center', 'middle', 700); g.ci(cx, y, R0, c, 'stage', 1.5); g.ar(cx, y, cx, y + min(60, G * p.m * 0.28 + 6), 'ink', 2.5); g.tx(`${fx(p.m * G, 1)} N`, cx, y1 + 22, 'ink', 13.5, 'center', 'middle', 700); g.tx(s.t >= s.T[i] ? `${fx(s.T[i], 2)} s` : '낙하 중', cx, y1 + 42, 'sub', 12.5, 'center'); }); },
    read(s, p) { return [['질량(어디서나 같음)', fx(p.m, 1) + ' kg'], ['지구에서의 무게', fx(p.m * 9.8, 1) + ' N'], ['달에서의 무게', fx(p.m * 1.62, 1) + ' N'], ['경과 시간', fx(min(s.t, s.T[1]), 2) + ' s']]; } },
  q: [['공의 질량을 5배로 하면 지구에서 떨어지는 시간은 어떻게 되는가?', '변하지 않는다. 무게도 5배가 되지만 움직이기 어려운 정도(질량)도 5배가 되어 가속도가 같다.'], ['달에서 몸무게를 용수철저울과 양팔저울로 재면 각각 어떻게 나오는가?', '용수철저울은 무게를 재므로 약 6분의 1로 준다. 양팔저울은 질량을 비교하므로 지구와 같다.']],
  x: R`## 직관
질량은 물체에 들어 있는 양이라 어디서나 같고, 무게는 천체가 그 물체를 끌어당기는 힘이라 장소에 따라 다르다.
## 원리
$$\text{무게}=\text{질량}\times\text{중력 가속도}$$
지표 근처에서 1 kg에 작용하는 중력은 지구 약 9.8 N, 달 약 1.6 N, 화성 약 3.7 N이다.
## 떨어지는 시간
중력 가속도가 클수록 빨리 떨어진다. 높이 $h$에서 가만히 놓으면 $h=\frac12gt^2$이므로 $t=\sqrt{2h/g}$이다. 이 식에 질량은 없다.`,
  lim: '떨어지는 동안 중력이 일정하다고 보고 공기저항을 무시했다. 높이가 천체의 반지름과 비슷해지면 중력이 거리의 제곱에 반비례해 약해지는 것을 고려해야 한다.', next: ['kepler'],
  terms: [['질량', 'mass', '물체의 고유한 양이자 운동 상태를 바꾸기 어려운 정도. 단위는 kg이다.'], ['무게', 'weight', '물체에 작용하는 중력의 크기. 단위는 N이다.'], ['중력 가속도', 'gravitational acceleration', '중력만 받을 때의 가속도. 중력장의 세기와 같은 값이다.']],
  how: '지구 9.8, 달 1.62, 화성 3.71, 목성(1기압 고도) 24.8 m s⁻²를 사용했다. 목성에는 단단한 지면이 없으므로 바닥은 가상의 기준면이다.' },
{ id: 'kepler', t: '케플러 궤도와 중력 퍼텐셜', en: 'Kepler orbits', lv: 2, ib: ['D.1'],
  s: '같은 지점에서 속력만 바꿔 던졌을 때 원, 타원, 포물선, 쌍곡선이 나뉘는 기준이 역학적 에너지의 부호임을 확인한다.',
  sim: { ar: [1.14, 0.56], re: true, p: { k: ['처음 속력 / 원궤도 속력', '', 0.5, 1.6, 0.01, 1.2] }, pre: [['원', { k: 1 }], ['길쭉한 타원', { k: 0.6 }], ['탈출', { k: 1.42 }]],
    init(p) { const GM = 4 * PI * PI, a = 1 / (2 - p.k ** 2), b = p.k < 1.4142, T = b ? a ** 1.5 : 4, n = 720, F = (y) => { const r3 = hypot(y[0], y[1]) ** 3; return [y[2], y[3], (-GM * y[0]) / r3, (-GM * y[1]) / r3]; }; let y = [1, 0, 0, p.k * TAU]; const P = [y], ns = 30; for (let i = 0; i < n; i++) { for (let j = 0; j < ns; j++) y = rk4(y, F, T / n / ns); P.push(y); } return { P, T, a, b, e: abs(p.k ** 2 - 1), GM, n, E: (p.k * TAU) ** 2 / 2 - GM, rate: b ? T / 9 : 0.35, u: 0 }; },
    step(s, p, dt, api) { s.u += dt * s.rate; if (s.b) s.u %= s.T; else if (s.u >= s.T) { s.u = s.T; api.stop(); } },
    draw(g, s, p) {
      const [A, B] = g.split(0.62), xs = s.P.map((q) => q[0]), ys = s.P.map((q) => q[1]), i = min(s.n, floor((s.u / s.T) * s.n)), q = s.P[i], V = g.view(A, s.b ? [min(...xs) - 0.25, max(...xs) + 0.25] : [-2.5, 3], s.b ? [min(...ys) - 0.25, max(...ys) + 0.25] : [-1, 4]);
      const X = V.X(0), Y = V.Y(0); if (s.b) for (let k = 0; k < 12; k++) { const u = s.P.slice(k * 60, k * 60 + 61).map((w) => [V.X(w[0]), V.Y(w[1])]); g.pl([[X, Y], ...u], null, 0, { fill: k % 2 ? 's1/12' : 's1/28', close: true }); }
      V.cl(() => { V.cv(s.P, 's1', 2); g.ci(X, Y, 9, 's4'); const Q = [V.X(q[0]), V.Y(q[1])], f = V.sx * 0.05, r = hypot(q[0], q[1]), ag = s.GM / r / r; g.ar(Q[0], Q[1], Q[0] + q[2] * f, Q[1] - q[3] * f, 's3', 2.5, 'v'); const m = clamp(ag * V.sx * 0.0075, 12, 70); g.ar(Q[0], Q[1], Q[0] - (q[0] / r) * m, Q[1] + (q[1] / r) * m, 's8', 2.5, 'g'); g.ci(Q[0], Q[1], 6, 's1', 'stage', 2); });
      const K = (w) => (w[2] ** 2 + w[3] ** 2) / 2, U = (w) => -s.GM / hypot(w[0], w[1]), all = s.P.flatMap((w) => [K(w), U(w)]), W = g.plot(B, { x: [0, s.T], y: [min(...all) * 1.08, max(...all) * 1.08], xl: '시간 (년)', yl: '단위 질량당 에너지 (AU²/년²)' }), tt = (j) => (j * s.T) / s.n; W.cv(s.P.map((w, j) => [tt(j), K(w)]), 's3', 2); W.cv(s.P.map((w, j) => [tt(j), U(w)]), 's8', 2); W.hl(s.E, 'ink', '', null); W.vl(s.u, 'sub'); g.leg([['운동', 's3'], ['위치', 's8'], ['합', 'ink']], W.b.x + W.b.w, W.b.y - 11, 'right');
    },
    read: (s) => [['궤도', s.e < 0.005 ? '원' : s.b ? '타원' : abs(s.e - 1) < 0.01 ? '포물선' : '쌍곡선'], ['이심률', fx(s.e, 3)], ['공전 주기', s.b ? fx(s.T, 3) + ' 년' : '돌아오지 않음'], ['T²/a³', s.b ? fx(s.T ** 2 / s.a ** 3, 3) + ' 년²/AU³' : '–']] },
  q: [['처음 속력을 원궤도 속력의 몇 배로 해야 돌아오지 않는가?', '$\\sqrt2\\approx1.414$배다. 이때 전체 에너지가 0이 되고, 이 속력이 탈출 속력이다.'], ['파란 부채꼴의 넓이는 모두 같은가? 그 이유는 무엇인가?', '같다. 같은 시간 동안 쓸고 지나간 넓이이며, 중력이 항상 중심을 향해 돌림힘이 0이므로 각운동량이 보존되기 때문이다.']],
  x: R`## 직관
궤도 운동은 계속 떨어지는 운동이다. 옆으로 충분히 빨라서 떨어지는 만큼 지면이 휘어 달아날 뿐이다.
## 원리
$$F=\frac{GMm}{r^2},\qquad g=\frac{GM}{r^2},\qquad V_g=-\frac{GM}{r},\qquad g=-\frac{\Delta V_g}{\Delta r}$$
위치 에너지는 무한히 먼 곳을 0으로 잡으므로 항상 음수다.
## 케플러 제3법칙의 유도
원궤도에서 중력이 구심력이므로
$$\frac{GMm}{r^2}=\frac{mv^2}{r}\Rightarrow v=\sqrt{\frac{GM}{r}},\qquad T=\frac{2\pi r}{v}\Rightarrow T^2=\frac{4\pi^2}{GM}r^3$$
타원에서는 $r$ 대신 긴반지름 $a$를 쓴다.
## 에너지와 궤도의 모양
$E=\frac12mv^2-\dfrac{GMm}{r}$이 음수면 타원, 0이면 포물선, 양수면 쌍곡선이다. $E=0$에서 탈출 속력 $v_\text{esc}=\sqrt{2GM/r}$이 나온다. 원궤도에서는 $E=-\dfrac{GMm}{2r}$이므로, 대기 저항으로 에너지를 잃은 위성은 고도가 낮아지면서 오히려 빨라진다.`,
  lim: '한 천체가 훨씬 무겁고 두 천체만 있다고 가정했다. 세 번째 천체가 있으면 닫힌 식으로 된 일반해가 없고, 중력이 매우 강하면 타원 자체가 천천히 돈다.', next: ['three-body', 'geodesic'],
  terms: [['중력장의 세기', 'gravitational field strength', '단위 질량이 받는 중력. 단위는 N kg⁻¹이다.'], ['중력 퍼텐셜', 'gravitational potential', '무한원에서 그 점까지 단위 질량을 옮기는 데 드는 일. 항상 음수다.'], ['등퍼텐셜면', 'equipotential surface', '퍼텐셜이 같은 점들의 면. 장선과 항상 수직이다.'], ['탈출 속력', 'escape speed', '무한히 멀어질 수 있는 최소 속력. 전체 에너지가 0이 되는 조건이다.'], ['이심률', 'eccentricity', '원에서 벗어난 정도. 원은 0, 포물선은 1이다.']],
  how: '태양–행성 규모로 길이 1 AU, 시간 1년 단위를 쓰며 $GM=4\\pi^2$이다. 4차 룽게–쿠타법으로 한 주기를 21,600단계로 적분한다.' },
];
