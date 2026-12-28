import { PI, TAU, DEG, sin, cos, asin, sqrt, abs, hypot, min, clamp, lin, fx, mod, floor, nm2rgb, css, atan2, round } from '../core/util.js';
const R = String.raw;
export const fresnel = (n1, n2, a) => { const s = (n1 / n2) * sin(a); if (s > 1) return { R: 1, b: NaN }; const b = asin(s), c1 = cos(a), c2 = cos(b), rs = (n1 * c1 - n2 * c2) / (n1 * c1 + n2 * c2), rp = (n2 * c1 - n1 * c2) / (n2 * c1 + n1 * c2); return { R: (rs * rs + rp * rp) / 2, Rs: rs * rs, Rp: rp * rp, b }; };
const sinc = (x) => (abs(x) < 1e-9 ? 1 : sin(x) / x);
export const slitI = (st, lam, d, b, N) => { const be = (PI * b * st) / lam, a = (PI * d * st) / lam, e = sinc(be) ** 2, g = abs(sin(a)) < 1e-9 ? 1 : (sin(N * a) / (N * sin(a))) ** 2; return [e * g, e]; };
export default [
{ id: 'refraction', t: '굴절과 전반사', en: 'refraction and total internal reflection', lv: 2, ib: ['C.3'],
  s: '경계면에서 빛이 나뉘는 비율까지 계산해, 입사각을 키울 때 굴절광이 사라지고 전반사로 넘어가는 과정을 본다.',
  sim: { ar: [0.95, 0.56], hint: '광원을 끌어 입사각을 바꿀 수 있다.', p: { a: ['입사각', '°', 0, 89, 0.5, 35], n1: ['위쪽 굴절률 n_1', '', 1, 2.5, 0.01, 1.5], n2: ['아래쪽 굴절률 n_2', '', 1, 2.5, 0.01, 1] }, pre: [['공기→물', { n1: 1, n2: 1.33 }], ['물→공기', { n1: 1.33, n2: 1 }], ['유리→공기', { n1: 1.5, n2: 1 }], ['다이아몬드→공기', { n1: 2.42, n2: 1 }]],
    init: () => ({ w: 0 }), step(s, p, dt) { s.w = (s.w + dt * 0.7) % 1; }, drag(s, p, x, y, ph, g, api) { const dx = x - g.W / 2, dy = g.H / 2 - y; if (dy < 5 || (ph === 0 && dx > 20)) return false; api.set('a', clamp(round((atan2(abs(min(dx, 0)), dy) / DEG) * 2) / 2, 0, 89)); },
    draw(g, s, p) {
      const X = g.W / 2, Y = g.H / 2, L = min(g.W * 0.5, g.H * 0.5) * 1.02, a = p.a * DEG, F = fresnel(p.n1, p.n2, a), sh = (n) => `s1/${round(4 + (n - 1) * 16)}`; g.re(0, 0, g.W, Y, sh(p.n1)); g.re(0, Y, g.W, Y, sh(p.n2)); g.ln(0, Y, g.W, Y, 'ink', 1.5); g.ln(X, 12, X, g.H - 12, 'sub', 1.2, [5, 5]);
      const beam = (x1, y1, x2, y2, I, c, n) => { if (I < 0.002) return; const l = hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / l, uy = (y2 - y1) / l; g.al(0.22 + 0.78 * sqrt(I), () => { g.ar(x1, y1, x2, y2, c, 1.5 + 4 * I); const lam = 42 / n; for (let q = (s.w * lam) % lam; q < l * 0.93; q += lam) { const z = 13, cx = x1 + ux * q, cy = y1 + uy * q; g.ln(cx - uy * z, cy + ux * z, cx + uy * z, cy - ux * z, c + '/60', 1.3); } }); };
      const sx = X - L * sin(a), sy = Y - L * cos(a); beam(sx, sy, X, Y, 1, 's1', p.n1); beam(X, Y, X + L * sin(a), Y - L * cos(a), F.R, 's2', p.n1); if (!isNaN(F.b)) { beam(X, Y, X + L * sin(F.b), Y + L * cos(F.b), 1 - F.R, 's3', p.n2); g.arc(X, Y, 44, PI / 2 - F.b, PI / 2, 's3', 2); g.tx(`θ_2 ${fx(F.b / DEG, 1)}°`, X + 10, Y + 62, 'ink', 13, 'left', 'middle', 600, true); }
      g.arc(X, Y, 44, -PI / 2 - a, -PI / 2, 's1', 2); g.tx(`θ_1 ${fx(p.a, 1)}°`, X - 10, Y - 62, 'ink', 13, 'right', 'middle', 600, true); g.ci(sx, sy, 9, 's1', 'stage', 2); if (p.n1 > p.n2) { const c = asin(p.n2 / p.n1); g.ln(X, Y, X - L * sin(c), Y - L * cos(c), 's8', 1.4, [3, 5]); g.tx('임계각', X - L * 0.8 * sin(c) - 6, Y - L * 0.8 * cos(c), 'ink', 11.5, 'right', 'middle', 500, true); }
      g.tx(`n_1 = ${fx(p.n1, 2)}`, 12, 18, 'ink', 13); g.tx(`n_2 = ${fx(p.n2, 2)}`, 12, g.H - 16, 'ink', 13);
    },
    read(s, p) { const F = fresnel(p.n1, p.n2, p.a * DEG); return [['굴절각', isNaN(F.b) ? '전반사' : fx(F.b / DEG, 1) + '°', isNaN(F.b) ? 'warn' : ''], ['임계각', p.n1 > p.n2 ? fx(asin(p.n2 / p.n1) / DEG, 1) + '°' : '없음'], ['반사되는 비율', fx(F.R * 100, 1) + '%'], ['투과되는 비율', fx((1 - F.R) * 100, 1) + '%']]; } },
  q: [['굴절률이 작은 쪽에서 큰 쪽으로 들어갈 때도 전반사가 일어날 수 있는가?', '일어나지 않는다. $\\sin\\theta_2=\\frac{n_1}{n_2}\\sin\\theta_1$이 항상 1보다 작아 굴절각이 존재한다.'], ['임계각에 가까워질 때 반사되는 비율은 갑자기 100%가 되는가?', '연속적으로 커지지만 임계각 바로 앞에서 매우 가파르게 100%로 올라간다. 굴절광이 어두워지며 경계면을 따라 눕는다.']],
  x: R`## 직관
빛은 굴절률이 큰 곳에서 느리다. 비스듬히 들어가면 파면의 한쪽이 먼저 느려져 진행 방향이 꺾인다. 포장도로에서 모래밭으로 비스듬히 들어가는 수레와 같다.
## 원리
$$n=\frac cv,\qquad n_1\sin\theta_1=n_2\sin\theta_2$$
진동수는 변하지 않고 파장이 $\lambda/n$으로 바뀐다.
## 유도
경계면 위의 한 구간 $l$을 두 파면이 같은 시간 $t$에 훑는다. $l\sin\theta_1=v_1t$, $l\sin\theta_2=v_2t$이므로 $\dfrac{\sin\theta_1}{\sin\theta_2}=\dfrac{v_1}{v_2}=\dfrac{n_2}{n_1}$이다.
## 전반사
$n_1>n_2$이면 $\theta_2=90^\circ$가 되는 입사각이 있다. 이를 임계각이라 한다.
$$\sin\theta_c=\frac{n_2}{n_1}$$
이보다 크게 입사하면 빛이 모두 반사된다. 광섬유는 이 성질로 빛을 가둔다.`,
  lim: '반사율은 편광되지 않은 빛에 대한 프레넬 식으로 계산했다. 전반사가 일어나도 파동은 경계 너머로 파장 정도의 깊이까지 스며들어 지수적으로 감쇠한다(소멸파). 굴절률은 파장에 따라서도 달라진다.', next: ['polarization', 'tunneling'],
  terms: [['굴절률', 'refractive index', '진공에서의 빛의 속력과 매질에서의 속력의 비.'], ['임계각', 'critical angle', '굴절각이 90°가 되는 입사각. 이보다 크면 전반사가 일어난다.'], ['전반사', 'total internal reflection', '굴절률이 큰 쪽에서 작은 쪽으로 갈 때 빛이 모두 반사되는 현상.'], ['파면', 'wavefront', '위상이 같은 점을 이은 면. 진행 방향과 수직이다.']],
  how: '스넬 법칙과 프레넬 식을 그대로 계산한다. 파면의 간격은 $1/n$에 비례하게 그렸으나 실제 파장보다 크게 확대한 것이다.' },
{ id: 'double-slit', t: '간섭과 회절격자', en: 'interference and gratings', lv: 2, ib: ['C.3'],
  s: '슬릿마다 온 파동을 화살표로 더해, 밝은 무늬가 생기는 조건과 슬릿이 많을수록 무늬가 날카로워지는 이유를 본다.',
  sim: { pan: 'pan-y', still: true, ar: [1.12, 0.62], hint: '무늬 위를 누르거나 옆으로 끌어 살펴볼 지점을 고른다.', p: { N: ['슬릿의 수', '', 1, 10, 1, 2], l: ['파장', 'nm', 400, 700, 5, 600], d: ['슬릿 간격 d', 'μm', 10, 60, 1, 25], b: ['슬릿 폭 b', 'μm', 1, 10, 0.5, 5] }, pre: [['이중 슬릿', { N: 2, d: 25, b: 5 }], ['단일 슬릿', { N: 1, b: 10 }], ['회절격자', { N: 10, d: 25, b: 3 }]],
    init: () => ({ y: 1.2 }), drag(s, p, x, y, ph) { if (!s.V) return false; s.y = clamp(s.V.ix(x), -8, 8); },
    draw(g, s, p) {
      const [A, B, C] = g.rows(g.R, [0.14, 0.5, 0.36], 10), l = p.l * 1e-9, d = p.d * 1e-6, b = p.b * 1e-6, st = (y) => { const q = y / 100; return q / hypot(1, q); }, I = (y) => slitI(st(y), l, d, b, p.N), V = (s.V = g.plot(B, { x: [-8, 8], y: [0, 1.08], xl: '스크린 위의 위치 (cm), 거리 1 m', yl: '상대적 세기' })), rgb = nm2rgb(p.l); g.re(V.b.x, A.y, V.b.w, A.h, '#000'); const n = floor(V.b.w); for (let i = 0; i < n; i++) { const v = I(V.ix(V.b.x + i + 0.5))[0]; if (v > 0.002) g.re(V.b.x + i, A.y, 1.2, A.h, css(rgb, min(1, v ** 0.6))); }
      V.fn((y) => I(y)[1], 'sub', 1.4, [5, 4]); V.fn((y) => I(y)[0], 's1', 2); V.vl(s.y, 's2'); V.dot(s.y, I(s.y)[0], 's2', 5); const Xc = V.X(s.y); g.ln(Xc, A.y, Xc, A.y + A.h, '#fff', 1.4, [3, 3]);
      const [P, Q] = g.cols(C, [0.52, 0.48], 14), del = (TAU * d * st(s.y)) / l, am = sinc((PI * b * st(s.y)) / l), S = P.h * 0.42, D = p.N > 1 ? 1 / p.N : 1; g.tx('각 슬릿에서 온 파동의 화살표 합', P.x, P.y + 6, 'sub', 11.5); let x = 0, y = 0; const pts = [[0, 0]]; for (let i = 0; i < p.N; i++) { x += am * D * cos(i * del); y += am * D * sin(i * del); pts.push([x, y]); } const cx = P.x + P.w * 0.4, cy = P.y + P.h * 0.6, z = S * 1.5; for (let i = 1; i <= p.N; i++) g.ar(cx + pts[i - 1][0] * z, cy - pts[i - 1][1] * z, cx + pts[i][0] * z, cy - pts[i][1] * z, 's3', 2); g.ar(cx, cy, cx + x * z, cy - y * z, 's2', 3.5);
      const pd = (d * st(s.y)) / l; g.tx(p.N > 1 ? `경로차 d sinθ = ${fx(pd, 2)} λ` : `가장자리 경로차 b sinθ = ${fx((b * st(s.y)) / l, 2)} λ`, Q.x, Q.y + Q.h * 0.32, 'ink', 13.5, 'left', 'middle', 600); g.tx(p.N > 1 ? `이웃한 화살표의 각도 ${fx(mod(pd * 360 + 180, 360) - 180, 0)}°` : '한 슬릿 안의 파동끼리 간섭', Q.x, Q.y + Q.h * 0.55, 'ink', 12.5); g.tx(`세기 ${fx(I(s.y)[0] * 100, 0)}%`, Q.x, Q.y + Q.h * 0.78, 'ink', 12.5);
    },
    read: (s, p) => [['무늬 간격 λD/d', p.N > 1 ? fx((p.l / p.d) * 0.1, 2) + ' cm' : '–'], ['첫 회절 극소 각 λ/b', fx((p.l * 1e-3) / p.b / DEG, 2) + '°'], ['사라지는 차수 d/b', p.N > 1 ? fx(p.d / p.b, 2) : '–']] },
  q: [['슬릿을 2개에서 10개로 늘리면 밝은 무늬의 위치와 폭은 각각 어떻게 되는가?', '위치는 그대로이고 폭이 좁아진다. 경로차가 파장의 정수배에서 조금만 벗어나도 10개의 화살표가 원을 그려 서로 지우기 때문이다.'], ['d가 b의 정확히 5배이면 5번째 밝은 무늬는 보이는가?', '보이지 않는다. 그 방향이 단일 슬릿 회절의 극소와 겹쳐, 각 슬릿에서 오는 빛 자체가 없다.']],
  x: R`## 직관
두 슬릿에서 온 파동이 한 지점에서 마루와 마루로 만나면 밝고, 마루와 골로 만나면 어둡다. 무엇이 만날지는 두 길의 길이 차이가 정한다.
## 이중 슬릿
$$\text{밝음: } d\sin\theta=n\lambda,\qquad \text{어두움: } d\sin\theta=(n+\tfrac12)\lambda$$
작은 각도에서 $\sin\theta\approx y/D$이므로 무늬 간격은
$$s=\frac{\lambda D}{d}$$
이다.
## 단일 슬릿
폭 $b$인 슬릿을 반으로 나누어 짝지으면 $b\sin\theta=\lambda$일 때 모든 짝이 상쇄된다. 첫 극소의 각은 $\theta\approx\lambda/b$다. 이중 슬릿의 세기는 이 회절 무늬(점선)를 포락선으로 갖는다.
## 여러 슬릿
화살표 $N$개를 위상차 $\delta=\dfrac{2\pi d\sin\theta}{\lambda}$씩 돌려 더하면
$$I=I_0\left(\frac{\sin\beta}{\beta}\right)^2\left(\frac{\sin(N\delta/2)}{N\sin(\delta/2)}\right)^2,\qquad \beta=\frac{\pi b\sin\theta}{\lambda}$$
이다. 주 극대의 폭은 $1/N$에 비례해 좁아지므로 격자로 가까운 두 파장을 구별할 수 있다.`,
  lim: '스크린이 충분히 멀고(프라운호퍼 조건) 빛이 단색이며 결맞다고 가정했다. 스크린이 가까우면 프레넬 회절이 되고, 광원이 넓거나 여러 파장이 섞이면 무늬가 흐려진다.', next: ['fraunhofer', 'matter-wave'],
  terms: [['경로차', 'path difference', '두 파동이 한 지점까지 온 거리의 차이.'], ['회절', 'diffraction', '파동이 틈이나 장애물의 가장자리를 지나 퍼지는 현상.'], ['회절격자', 'diffraction grating', '같은 간격의 많은 슬릿으로 파장을 분리하는 장치.'], ['결맞음', 'coherence', '두 파동의 위상차가 시간에 대해 일정하게 유지되는 성질.']],
  how: '위 식을 화소마다 계산한다. 색은 파장에 가까운 화면 색이며, 어두운 무늬가 보이도록 밝기를 압축했다.' },
{ id: 'polarization', t: '편광과 존스 벡터', en: 'polarization', lv: 3, ib: [],
  s: '전기장 벡터의 끝이 그리는 도형을 따라가며, 파장판이 직선 편광을 원 편광으로 바꾸고 편광자가 성분만 통과시키는 과정을 계산한다.',
  sim: { ar: [1, 0.56], p: { a: ['입사 편광 방향', '°', 0, 180, 1, 45], d: ['파장판의 위상차', '°', 0, 360, 5, 55], t: ['파장판의 빠른 축', '°', 0, 180, 1, 0], f: ['검광자의 축', '°', 0, 180, 1, 60] }, pre: [['말뤼스 법칙', { d: 0, a: 0, f: 60 }], ['1/4 파장판', { a: 45, t: 0, d: 90 }], ['반파장판', { a: 30, t: 0, d: 180 }]],
    J(p) { const a = p.a * DEG, t = p.t * DEG, d = (p.d * DEG) / 2, u = cos(a - t), v = sin(a - t), U = [u * cos(d), -u * sin(d)], W = [v * cos(d), v * sin(d)], c = cos(t), s = sin(t); return [[c * U[0] - s * W[0], c * U[1] - s * W[1]], [s * U[0] + c * W[0], s * U[1] + c * W[1]]]; }, out(p, f) { const [x, y] = this.J(p), c = cos(f), s = sin(f); return [x[0] * c + y[0] * s, x[1] * c + y[1] * s]; }, init: () => ({ w: 0 }), step(s, p, dt) { s.w += dt * 3; },
    draw(g, s, p) {
      const [A, B] = g.rows(g.R, [0.52, 0.48]), C = g.cols(A, [1, 1, 1], g.nar ? 8 : 20), J = this.J(p), f = p.f * DEG, o = this.out(p, f), In = [[cos(p.a * DEG), 0], [sin(p.a * DEG), 0]], Out = [[o[0] * cos(f), o[1] * cos(f)], [o[0] * sin(f), o[1] * sin(f)]], E = (q, w) => [q[0][0] * cos(w) + q[0][1] * sin(w), q[1][0] * cos(w) + q[1][1] * sin(w)]; const D = (r, q, n, ax, an, c) => { const cx = r.x + r.w / 2, cy = r.y + r.h * 0.56, S = min(r.w * 0.44, r.h * 0.4); g.tx(n, cx, r.y + 8, 'ink', 13, 'center', 'middle', 600); g.ci(cx, cy, S * 1.06, null, 'line', 1.2); if (ax != null) { g.ln(cx - S * 1.06 * cos(ax), cy + S * 1.06 * sin(ax), cx + S * 1.06 * cos(ax), cy - S * 1.06 * sin(ax), 'sub', 1.5, [4, 4]); g.tx(an, cx, r.y + r.h - 2, 'sub', 11.5, 'center'); } g.pl(lin(0, TAU, 70).map((w) => { const e = E(q, w); return [cx + e[0] * S, cy - e[1] * S]; }), c, 2.2); const e = E(q, s.w); g.ar(cx, cy, cx + e[0] * S, cy - e[1] * S, c, 3); };
      D(C[0], In, '입사광', null, '', 's1'); D(C[1], J, '파장판 뒤', p.t * DEG, '빠른 축', 's3'); D(C[2], Out, '검광자 뒤', f, '투과축', 's2'); const V = g.plot(B, { x: [0, 180], y: [0, 1.08], xt: [[0], [45], [90], [135], [180]], xl: '검광자의 축 (°)', yl: '투과한 세기 / 입사 세기' }); V.fn((x) => { const q = this.out(p, x * DEG); return q[0] ** 2 + q[1] ** 2; }, 's2', 2.5); V.vl(p.f, 'sub'); V.dot(p.f, o[0] ** 2 + o[1] ** 2, 's2', 6);
    },
    read(s, p) { const J = this.J(p), o = this.out(p, p.f * DEG), S3 = 2 * (J[0][0] * J[1][1] - J[0][1] * J[1][0]), S1 = J[0][0] ** 2 + J[0][1] ** 2 - J[1][0] ** 2 - J[1][1] ** 2; return [['투과한 세기', fx((o[0] ** 2 + o[1] ** 2) * 100, 1) + '%'], ['파장판 뒤의 편광', abs(S3) < 0.03 ? '직선 편광' : abs(S3) > 0.985 ? '원 편광' : '타원 편광'], ['스토크스 S_1, S_3', `${fx(S1, 2)}, ${fx(S3, 2)}`]]; } },
  q: [['서로 수직인 두 편광자 사이에 45° 편광자를 끼우면 빛은 통과하는가?', '통과한다. 각 단계에서 $\\cos^245^\\circ=1/2$이 투과되므로 첫 편광자를 지난 빛의 1/4이 남는다. 편광자는 거르기만 하는 것이 아니라 편광 방향을 바꾼다.'], ['원 편광이 된 빛은 검광자를 돌릴 때 세기가 어떻게 변하는가?', '변하지 않는다. 어느 방향으로 사영해도 진폭이 같으므로 항상 50%다. 그래서 원 편광과 비편광은 검광자 하나로 구별할 수 없다.']],
  x: R`## 직관
빛은 횡파여서 전기장이 진행 방향에 수직인 평면 안에서 진동한다. 그 평면에서 벡터의 끝이 직선, 원, 타원 중 무엇을 그리는지가 편광 상태다.
## 존스 벡터
$$\vec E=\mathrm{Re}\left[\begin{pmatrix}E_x\\E_y\end{pmatrix}e^{i(kz-\omega t)}\right]$$
두 복소 진폭의 비가 편광을 정한다. 직선 편광은 $(\cos\alpha,\sin\alpha)$, 원 편광은 $\frac{1}{\sqrt2}(1,\pm i)$다. 광학 소자는 2×2 행렬이다.
$$P(\phi)=\begin{pmatrix}\cos^2\phi&\sin\phi\cos\phi\\\sin\phi\cos\phi&\sin^2\phi\end{pmatrix},\quad W(\delta)=\begin{pmatrix}e^{-i\delta/2}&0\\0&e^{i\delta/2}\end{pmatrix}$$
## 말뤼스 법칙
직선 편광을 투과축에 사영하면 진폭이 $\cos\theta$배이므로 $I=I_0\cos^2\theta$다.
## 양자역학과의 관계
존스 벡터는 광자 하나의 편광 상태 벡터와 수학적으로 같다. $\cos^2\theta$는 광자가 통과할 확률이 되고, 편광자의 사영은 측정에 해당한다. 스핀 ½과 같은 2차원 복소 벡터 공간의 물리다.`,
  lim: '완전히 편광된 단색광만 존스 벡터로 쓸 수 있다. 부분 편광이나 비편광은 스토크스 벡터와 뮐러 행렬, 또는 밀도 행렬이 필요하다. IB 2025 실러버스에는 편광이 포함되지 않는다.', next: ['bell', 'wigner'],
  terms: [['편광자', 'polarizer', '특정 방향의 전기장 성분만 통과시키는 소자.'], ['파장판', 'wave plate', '두 축의 굴절률 차이로 성분 사이에 위상차를 만드는 소자.'], ['말뤼스 법칙', 'Malus’s law', '직선 편광이 편광자를 지난 세기가 $\\cos^2\\theta$에 비례한다는 법칙.'], ['스토크스 매개변수', 'Stokes parameters', '측정 가능한 세기로 편광 상태를 나타내는 네 값.']],
  how: '존스 행렬의 곱을 그대로 계산한다. 소자의 흡수와 반사 손실은 없다고 두었다.' },
];
