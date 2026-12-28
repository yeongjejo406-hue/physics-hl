import { PI, DEG, sin, cos, tan, sqrt, abs, min, max, clamp, fx } from '../core/util.js';
const R = String.raw;
export default [
{ id: 'lever', t: '지레와 돌림힘', en: 'lever and torque', lv: 1, ib: ['A.4'],
  s: '막대가 어느 쪽으로 기우는지는 힘의 크기만이 아니라 받침점까지의 거리에도 달려 있음을 확인한다.',
  sim: { ar: [0.82, 0.5], p: { m1: ['왼쪽 추', 'kg', 0.5, 6, 0.5, 4], d1: ['왼쪽 거리', 'm', 0.2, 2, 0.1, 1], m2: ['오른쪽 추', 'kg', 0.5, 6, 0.5, 2], d2: ['오른쪽 거리', 'm', 0.2, 2, 0.1, 1.5] }, pre: [['평형', { m1: 4, d1: 1, m2: 2, d2: 2 }], ['작은 추로 들기', { m1: 6, d1: 0.5, m2: 2, d2: 1.8 }]],
    init: () => ({ a: 0, w: 0 }), step(s, p, dt) { const G = 9.8, I = p.m1 * p.d1 ** 2 + p.m2 * p.d2 ** 2 + 2, n = 4, L = 15 * DEG; for (let i = 0; i < n; i++) { const t = (p.m2 * p.d2 - p.m1 * p.d1) * G * cos(s.a) * 0.35; s.w += ((t - 5 * s.w) / I) * (dt / n); s.a += s.w * (dt / n); if (abs(s.a) > L) { s.a = clamp(s.a, -L, L); s.w = 0; } } if (abs(p.m2 * p.d2 - p.m1 * p.d1) < 1e-9) { s.a *= 0.96; } },
    draw(g, s, p) {
      const V = g.view(g.R, [-2.5, 2.5], [-1.3, 1.6]), X0 = V.X(0), Y0 = V.Y(0), S = V.sx, P = (d, h = 0) => [X0 + (d * cos(s.a) + h * sin(s.a)) * S, Y0 + (d * sin(s.a) - h * cos(s.a)) * S], gy = V.Y(-0.75); g.ln(g.R.x, gy, g.R.x + g.R.w, gy, 'line', 2); g.pl([[X0, Y0], [X0 - 0.35 * S, gy], [X0 + 0.35 * S, gy]], 'sub', 2, { close: true, fill: 'grid' });
      g.pl([P(-2.2), P(2.2)], 'ink', 6); for (let d = -2; d <= 2; d += 0.5) { const a = P(d, 0.0), b = P(d, -0.09); g.ln(...a, ...b, 'sub', 1.5); }
      const D = (d, m, c) => { const z = 0.16 + 0.055 * m, q = P(d, 0.03 + z), w = z * S * 2; g.c.save(); g.c.translate(...q); g.c.rotate(s.a); g.re(-w / 2, -w / 2, w, w, c, null, 0, 4); g.tx(fx(m, 1), 0, 0, 'stage', 12, 'center', 'middle', 700); g.c.restore(); const f = P(d); g.ar(f[0], f[1] + 8, f[0], f[1] + 8 + m * 13, c, 3, `${fx(m * 9.8, 0)} N`); }; D(-p.d1, p.m1, 's1'); D(p.d2, p.m2, 's2');
      const t1 = p.m1 * p.d1 * 9.8, t2 = p.m2 * p.d2 * 9.8, k = 0.9 / max(t1, t2); g.arc(X0, Y0, 0.62 * S, PI + 0.25, PI + 0.25 + t1 * k * 1.2, 's1', 5); g.arc(X0, Y0, 0.62 * S, -0.25 - t2 * k * 1.2, -0.25, 's2', 5);
      for (const [a, b, c] of [[-p.d1, 0, 's1'], [0, p.d2, 's2']]) { const y = min(gy + 58, g.H - 26); g.ln(V.X(a), y, V.X(b), y, c, 2); g.ln(V.X(a), y - 5, V.X(a), y + 5, c, 2); g.ln(V.X(b), y - 5, V.X(b), y + 5, c, 2); g.tx(`${fx(b - a, 1)} m`, V.X((a + b) / 2), y + 13, 'ink', 12, 'center'); }
    },
    read(s, p) { const a = p.m1 * p.d1 * 9.8, b = p.m2 * p.d2 * 9.8; return [['왼쪽 돌림힘', fx(a, 1) + ' N m'], ['오른쪽 돌림힘', fx(b, 1) + ' N m'], ['상태', abs(a - b) < 0.05 ? '평형' : a > b ? '왼쪽으로 기움' : '오른쪽으로 기움']]; } },
  q: [['추의 무게가 왼쪽이 2배라면, 오른쪽 거리는 왼쪽의 몇 배여야 평형인가?', '2배다. 힘과 거리의 곱이 같아야 하므로 서로 반비례한다.'], ['긴 쪽을 작은 힘으로 눌러 무거운 물체를 들면 일도 줄어드는가?', '줄지 않는다. 힘이 작아진 만큼 더 긴 거리를 눌러야 하므로 한 일은 같다.']],
  x: R`## 직관
문을 밀 때 경첩에서 먼 손잡이를 미는 것이 쉽다. 같은 힘이라도 회전축에서 멀수록 회전시키는 효과가 크다.
## 원리
회전시키는 효과를 돌림힘이라 하고, 힘의 크기와 받침점에서 힘까지의 수직 거리를 곱해 나타낸다.
$$\text{돌림힘}=\text{힘}\times\text{거리}$$
양쪽 돌림힘이 같으면 막대는 회전하지 않는다. 이를 지레의 원리라 한다.
$$F_1d_1=F_2d_2$$
## 일의 원리
지레는 힘을 줄여 주지만 일을 줄여 주지는 않는다. 양쪽 끝이 움직인 거리의 비가 팔 길이의 비와 같기 때문이다.`,
  lim: '평형인지 아닌지만 다루었다. 평형이 아닐 때 얼마나 빨리 회전하는지 알려면 질량이 축에서 얼마나 떨어져 있는지, 곧 관성모멘트가 필요하다.', next: ['rolling'],
  terms: [['돌림힘', 'torque', '물체를 회전시키는 효과. 힘과 회전축까지의 수직 거리의 곱이며 토크라고도 한다.'], ['받침점', 'fulcrum', '지레가 회전하는 중심점.'], ['일의 원리', 'principle of work', '이상적인 도구를 써도 필요한 일의 양은 변하지 않는다는 원리.']],
  how: '막대의 질량을 무시하고, 기울어지는 속도는 보기 쉽도록 느리게 조절했다. 돌림힘 값은 막대가 수평일 때의 값이다.' },
{ id: 'rolling', t: '관성모멘트와 굴림운동', en: 'rolling and moment of inertia', lv: 2, ib: ['A.4'],
  s: '질량과 반지름이 같아도 질량이 어디에 분포하는지에 따라 경사면을 내려오는 순서가 달라진다.',
  sim: { ar: [1.02, 0.58], re: true, p: { a: ['경사각', '°', 5, 35, 1, 18], mu: ['마찰계수', '', 0.05, 1, 0.05, 0.6], L: ['경사면 길이', 'm', 1, 5, 0.5, 3] }, pre: [['미끄러지는 경우', { a: 35, mu: 0.1 }]],
    init(p) { const G = 9.8, t = p.a * DEG, S = [['상자(무마찰)', 0, 's5'], ['속이 찬 구', 0.4, 's1'], ['원판', 0.5, 's3'], ['속 빈 구', 2 / 3, 's4'], ['고리', 1, 's2']]; return { S: S.map(([n, c, k], i) => { const roll = i === 0 || tan(t) <= (p.mu * (1 + c)) / c, a = i === 0 ? G * sin(t) : roll ? (G * sin(t)) / (1 + c) : G * (sin(t) - p.mu * cos(t)), al = i === 0 ? 0 : roll ? a : (p.mu * G * cos(t)) / c; return { n, c, k, a, al, roll, T: sqrt((2 * p.L) / a) }; }) }; },
    step(s, p, dt, api) { if (s.t > s.S[4].T + 0.3) api.stop(); },
    draw(g, s, p) {
      const r = g.R, th = p.a * DEG, gap = g.nar ? 36 : 40, n = 5, w = r.w - 12, Lp = min((w - 20) / cos(th), (r.h - gap * n - 14) / max(sin(th), 0.05)), x0 = r.x + 18 + (w - 20 - Lp * cos(th)) / 2, y0 = r.y + (r.h - Lp * sin(th) - gap * (n - 1)) / 2 + 6, R0 = g.nar ? 11 : 13;
      s.S.forEach((o, i) => { const ya = y0 + i * gap, xb = x0 + Lp * cos(th), yb = ya + Lp * sin(th); g.ln(x0, ya, xb, yb, 'line', 2); const tt = min(s.t, o.T), d = 0.5 * o.a * tt * tt, u = d / p.L, X = x0 + u * Lp * cos(th) + R0 * sin(th), Y = ya + u * Lp * sin(th) - R0 * cos(th), phi = (0.5 * o.al * tt * tt) / 0.09; if (i === 0) { g.c.save(); g.c.translate(X, Y); g.c.rotate(th); g.re(-R0, -R0, 2 * R0, 2 * R0, o.k, null, 0, 2); g.c.restore(); } else { const hollow = i >= 3; g.ci(X, Y, R0 - (hollow ? 2 : 0), hollow ? 'stage' : o.k, hollow ? o.k : null, 4); if (i === 3) g.ci(X, Y, R0 - 2, o.k + '/30'); g.ln(X, Y, X + (R0 - 2) * cos(phi), Y + (R0 - 2) * sin(phi), hollow ? o.k : 'stage', 2.5); }
        g.tx(`${o.n}${i && !o.roll ? ' (미끄러짐)' : ''}`, x0 + Lp * cos(th) - 20, yb + 9, 'ink', 11.5, 'right', 'middle', 500, true); if (s.t >= o.T) g.tx(`${fx(o.T, 2)} s`, x0 + 4, ya + 13, 'ink', 12, 'left', 'middle', 700, true); });
    },
    read: (s) => s.S.slice(1).map((o) => [o.n, fx(o.a, 2) + ' m s⁻²']) },
  q: [['구의 질량을 10배로 늘리면 도착 시간은 달라지는가?', '달라지지 않는다. 가속도 식에서 질량과 반지름이 모두 약분되고 모양을 나타내는 계수 $c$만 남는다.'], ['경사가 가파르고 마찰이 작을 때 고리와 구 중 어느 쪽이 먼저 미끄러지기 시작하는가?', '고리다. 관성모멘트가 클수록 구르게 하는 데 더 큰 마찰력이 필요하다. 조건은 $\\tan\\theta\\le\\mu_s\\frac{1+c}{c}$이다.']],
  x: R`## 직관
내려오면서 잃은 위치 에너지는 앞으로 가는 운동과 도는 운동으로 나뉜다. 질량이 바깥에 있을수록 도는 데 에너지를 많이 써서 느리다.
## 정의
$$I=\sum_i m_ir_i^2=c\,mR^2,\qquad \tau=I\alpha,\qquad L=I\omega$$
$c$는 모양이 정한다. 속이 찬 구 2/5, 원판 1/2, 속 빈 구 2/3, 고리 1이다.
## 유도
미끄러지지 않는 조건은 $v=\omega R$이다. 두 식
$$mg\sin\theta-f=ma,\qquad fR=I\alpha=c\,mR^2\cdot\frac{a}{R}$$
에서 마찰력 $f=c\,ma$를 소거하면
$$a=\frac{g\sin\theta}{1+c}$$
를 얻는다. 필요한 마찰력 $f=\dfrac{c}{1+c}mg\sin\theta$가 최대 정지 마찰력 $\mu_s mg\cos\theta$를 넘으면 미끄러진다.
## 에너지로 확인
$mgh=\frac12mv^2(1+c)$이므로 $v^2=\dfrac{2gh}{1+c}$이고, 위의 가속도와 일치한다. 구를 때의 정지 마찰력은 접촉점이 순간적으로 멈춰 있어 일을 하지 않는다.`,
  lim: '회전축의 방향이 변하지 않는 경우만 다루었다. 팽이처럼 축이 움직이면 각운동량을 벡터로 다뤄야 한다. 정지·운동 마찰계수를 같은 값으로 두고 구름 저항을 무시했다.', next: ['gyroscope', 'intermediate-axis'],
  terms: [['관성모멘트', 'moment of inertia', '회전 운동의 변화에 저항하는 정도. 질량과 축까지 거리 제곱의 곱을 모두 더한 값이다.'], ['각운동량', 'angular momentum', '외부 돌림힘이 없으면 보존되는 회전 운동의 양. 고정축에서는 $L=I\\omega$다.'], ['각충격량', 'angular impulse', '돌림힘을 시간에 대해 적분한 값. 각운동량의 변화량과 같다.'], ['미끄러짐 없는 굴림', 'rolling without slipping', '접촉점의 속도가 0이어서 $v=\\omega R$이 성립하는 굴림.']],
  how: '각 물체의 가속도를 위 식으로 구해 등가속도 공식으로 움직인다. 회전 각도는 보기 쉽게 확대한 반지름 기준이다.' },
];
