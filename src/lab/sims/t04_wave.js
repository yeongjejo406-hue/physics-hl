import { PI, TAU, DEG, sin, cos, sinh, cosh, sqrt, abs, hypot, min, max, clamp, range, lin, fx, mod, exp, asin } from '../core/util.js';
import { playWave } from '../core/sound.js';
const R = String.raw;
export const damped = (A, m, k, b) => { const w0 = sqrt(k / m), g = b / (2 * m); if (abs(g - w0) < 1e-6) return { x: (t) => A * (1 + g * t) * exp(-g * t), v: (t) => -A * g * g * t * exp(-g * t), w0, g }; if (g < w0) { const w = sqrt(w0 * w0 - g * g); return { x: (t) => A * exp(-g * t) * (cos(w * t) + (g / w) * sin(w * t)), v: (t) => -A * exp(-g * t) * ((w0 * w0) / w) * sin(w * t), w0, g, w }; } const q = sqrt(g * g - w0 * w0), r1 = -g + q, r2 = -g - q, c1 = (-A * r2) / (r1 - r2), c2 = (A * r1) / (r1 - r2); return { x: (t) => c1 * exp(r1 * t) + c2 * exp(r2 * t), v: (t) => c1 * r1 * exp(r1 * t) + c2 * r2 * exp(r2 * t), w0, g }; };
export default [
{ id: 'wave-basics', t: '파동의 요소', en: 'wave properties', lv: 1, ib: ['C.2'],
  s: '파동이 지나갈 때 매질은 제자리에서 진동할 뿐임을 확인하고, 파장·진동수·속력의 관계를 찾는다.',
  sim: { ar: [1, 0.56], p: { m: ['파동의 종류', { t: '횡파', l: '종파' }, 't'], f: ['진동수', 'Hz', 0.4, 3, 0.1, 1], A: ['진폭', 'cm', 2, 20, 1, 12], v: ['파동의 속력', 'm s⁻¹', 0.5, 3, 0.1, 1.5] }, acts: { '소리로 듣기': (s, p) => playWave((t) => sin(TAU * p.f * 220 * t), 0.9, 0.02 + 0.012 * p.A) },
    init: () => ({ ph: 0 }), step(s, p, dt) { s.ph += dt * p.f; }, draw(g, s, p) {
      const L = 4, lam = p.v / p.f, [A, B] = g.rows(g.R, [0.5, 0.5]), y = (x, ph = s.ph) => p.A * sin(TAU * (x / lam - ph)), V = g.plot(A, { x: [0, L], y: [-24, 24], xl: '위치 (m)', yl: p.m === 't' ? '변위 (cm)' : '매질 입자의 배치' }), x0 = 1; if (p.m === 't') { V.fn((x) => y(x), 's1/45', 2); for (let x = 0; x <= L + 1e-9; x += L / 44) g.ci(V.X(x), V.Y(y(x)), 3.2, 's1'); V.dot(x0, y(x0), 's2', 7); } else { for (let r = -2; r <= 2; r++) for (let x = 0; x <= L + 1e-9; x += L / 50) { const X = V.X(x + y(x) / 100 / 1.6); if (X > V.b.x && X < V.b.x + V.b.w) g.ci(X, V.Y(r * 5.5), 2.7, abs(x - 1) < 0.02 ? 's2' : 's1'); } g.ar(V.X(x0), V.Y(-18), V.X(x0 + y(x0) / 160), V.Y(-18), 's2', 3); }
      const c0 = mod((s.ph + 0.25) * lam, lam), a = c0 + (c0 < 0.3 ? lam : 0); if (a + lam < L) { const Y = V.Y(20.5); g.ln(V.X(a), Y, V.X(a + lam), Y, 'ink', 1.5); for (const q of [a, a + lam]) g.ln(V.X(q), Y - 5, V.X(q), Y + 5, 'ink', 1.5); g.tx(`파장 ${fx(lam, 2)} m`, V.X(a + lam / 2), Y - 1, 'ink', 12, 'center', 'middle', 600, true); }
      const W = g.plot(B, { x: [0, 3], y: [-24, 24], xl: '지난 시간 (s)', yl: '주황색 입자의 변위 (cm)' }); W.fn((t) => y(x0, s.ph - (3 - t) * p.f), 's2', 2.5); W.dot(3, y(x0), 's2', 5); },
    read: (s, p) => [['파장', fx(p.v / p.f, 2) + ' m'], ['주기', fx(1 / p.f, 2) + ' s'], ['진동수 × 파장', fx(p.v, 2) + ' m s⁻¹']] },
  q: [['진동수를 2배로 하면 파장은 어떻게 되는가?', '절반이 된다. 속력은 매질이 정하므로 그대로이고, 진동수와 파장의 곱이 일정해야 한다.'], ['주황색 입자는 파동과 함께 오른쪽으로 이동하는가?', '이동하지 않는다. 제자리에서 진동한다. 이동하는 것은 매질이 아니라 진동의 모양과 에너지다.']],
  x: R`## 직관
경기장의 파도 응원에서 사람은 앉았다 일어날 뿐이고 파도만 옆으로 간다. 파동도 마찬가지다.
## 용어
- 진폭: 진동 중심에서 가장 멀리 간 거리. 소리에서는 크기와 관련된다.
- 파장: 마루에서 다음 마루까지의 거리.
- 진동수: 1초 동안 진동한 횟수. 소리에서는 높낮이를 정한다.
- 주기: 한 번 진동하는 데 걸린 시간. $T=1/f$이다.
## 원리
한 주기 동안 파동은 정확히 한 파장만큼 나아간다. 따라서
$$v=\frac{\lambda}{T}=f\lambda$$
## 횡파와 종파
진동 방향이 진행 방향과 수직이면 횡파(빛, 줄의 파동), 나란하면 종파(소리)다. 소리 같은 역학적 파동은 매질이 필요하지만 전자기파는 진공에서도 전달된다.`,
  lim: '파동이 모양을 유지하고 약해지지 않는다고 가정했다. 두 파동이 만나 겹치거나 경계에서 반사되면 새로운 현상이 생긴다.', next: ['standing-wave', 'shm'],
  terms: [['횡파', 'transverse wave', '매질의 진동 방향이 진행 방향과 수직인 파동.'], ['종파', 'longitudinal wave', '매질의 진동 방향이 진행 방향과 나란한 파동. 밀한 곳과 소한 곳이 번갈아 나타난다.'], ['파장', 'wavelength', '같은 위상인 이웃한 두 점 사이의 거리.'], ['진동수', 'frequency', '1초 동안의 진동 횟수. 단위는 Hz이다.']],
  how: '사인 함수를 그대로 그린다. 소리는 화면 진동수의 220배로 바꾸어 들려준다.' },
{ id: 'shm', t: '단진동과 감쇠', en: 'simple harmonic motion and damping', lv: 2, ib: ['C.1', 'C.4'],
  s: '용수철에 매달린 추의 변위, 속도, 가속도가 어떤 위상 차이로 움직이는지 보고, 저항이 커지면 진동이 어떻게 사라지는지 구분한다.',
  sim: { ar: [1.14, 0.6], re: true, p: { m: ['질량', 'kg', 0.2, 3, 0.1, 1], k: ['용수철 상수', 'N m⁻¹', 2, 40, 1, 10], A: ['처음 변위', 'cm', 2, 20, 1, 12], b: ['감쇠 계수', 'kg s⁻¹', 0, 15, 0.1, 0] }, pre: [['감쇠 없음', { b: 0 }], ['약한 감쇠', { m: 1, k: 10, b: 0.8 }], ['임계 감쇠', { m: 1.6, k: 10, b: 8 }], ['과다 감쇠', { m: 1, k: 10, b: 14 }]],
    init: (p) => ({ d: damped(p.A / 100, p.m, p.k, p.b), T: clamp((3 * TAU) / sqrt(p.k / p.m), 3, 12) }), step(s, p, dt, api) { if (p.b > 0 && s.t > s.T * 1.02) api.stop(); },
    draw(g, s, p) {
      const [A, B, D] = g.nar ? g.rows(g.R, [0.24, 0.46, 0.3]) : (() => { const [l, r] = g.cols(g.R, [0.62, 0.38]), [a, b] = g.rows(l, [0.3, 0.7]); return [a, b, r]; })(), d = s.d, t = s.t, x = d.x(t), v = d.v(t), a = -(p.k * x + p.b * v) / p.m, V = g.view(A, [-0.45, 0.32], [0, 1], false), y = A.y + A.h * 0.62, X = V.X(x), x0 = A.x + 6, n = 11;
      g.re(x0 - 6, y - 26, 6, 52, 'sub'); const sp = [[x0, y]]; for (let i = 0; i <= n * 2; i++) sp.push([x0 + 10 + ((X - 18 - x0 - 20) * i) / (n * 2), y + (i % 2 ? 9 : -9)]); sp.push([X - 18, y]); g.pl(sp, 'sub', 1.8); const z = 13 + p.m * 4; g.re(X - 18, y - z, 36, 2 * z, 's1', null, 0, 4); g.ln(V.X(0), A.y, V.X(0), A.y + A.h, 'sub', 1, [4, 4]); g.ar(X, y - z - 9, X + v * 90, y - z - 9, 's3', 2.5, abs(v) > 0.06 ? 'v' : ''); g.ar(X, y + z + 9, X + a * 26, y + z + 9, 's2', 2.5, abs(a) > 0.25 ? 'a' : '');
      const W = g.plot(B, { x: [0, s.T], y: [-1.15, 1.15], xl: '시간 (s)', yl: '각각의 최댓값에 대한 비', ny: 4 }), M = p.A / 100, vm = M * d.w0, am = M * d.w0 ** 2, tt = t % s.T; const acc = (q) => -(p.k * d.x(q) + p.b * d.v(q)) / p.m, off = p.b > 0 ? 0 : 0; W.fn((q) => acc(q) / am, 's2', 1.8); W.fn((q) => d.v(q) / vm, 's3', 1.8); W.fn((q) => d.x(q) / M, 's1', 2.8); W.vl(tt, 'sub'); W.dot(tt, x / M, 's1', 5); g.leg([['변위', 's1'], ['속도', 's3'], ['가속도', 's2']], W.b.x + W.b.w, W.b.y - 11, 'right');
      const E = (p.k * M * M) / 2, U = (p.k * x * x) / 2, K = (p.m * v * v) / 2, Z = g.plot(D, { x: [0, s.T], y: [0, 1.12], xl: '시간 (s)', yl: '에너지 / 처음 에너지' }); Z.area((q) => ((p.k * d.x(q) ** 2) / 2 + (p.m * d.v(q) ** 2) / 2) / E, 's3/35', 0, s.T); Z.area((q) => (p.k * d.x(q) ** 2) / 2 / E, 's1/50', 0, s.T); Z.vl(tt, 'sub'); g.leg([['탄성', 's1'], ['운동', 's3']], Z.b.x + Z.b.w, Z.b.y - 11, 'right');
    },
    read(s, p) { const c = 2 * sqrt(p.m * p.k), z = p.b / c; return [['고유 각진동수 ω_0', fx(s.d.w0, 2) + ' rad s⁻¹'], ['주기', s.d.w ? fx(TAU / s.d.w, 2) + ' s' : '진동하지 않음'], ['감쇠 구분', z === 0 ? '감쇠 없음' : abs(z - 1) < 0.01 ? '임계 감쇠' : z < 1 ? '부족 감쇠' : '과다 감쇠'], ['임계 감쇠 계수', fx(c, 2) + ' kg s⁻¹']]; } },
  q: [['진폭을 2배로 하면 주기는 달라지는가?', '달라지지 않는다. 더 멀리 가지만 복원력도 그만큼 커서 정확히 상쇄된다. 이 성질을 등시성이라 한다.'], ['속력이 최대인 순간 가속도는 얼마인가?', '0이다. 평형 위치를 지날 때이며 변위가 0이므로 복원력도 0이다(감쇠가 없는 경우).']],
  x: R`## 직관
평형에서 멀어질수록 더 세게 되돌리는 힘이 있으면 물체는 평형점을 지나쳤다가 돌아오기를 반복한다.
## 정의
가속도가 변위에 비례하고 방향이 반대인 운동을 단진동이라 한다.
$$a=-\omega^2x$$
## 유도
$F=-kx=ma$에서 $\omega=\sqrt{k/m}$이고, 해는 $x=x_0\cos(\omega t+\phi)$이다. 두 번 미분해 대입하면 확인된다.
$$T=2\pi\sqrt{\frac mk},\qquad T_\text{진자}=2\pi\sqrt{\frac lg}\ (\text{작은 진폭})$$
진자는 $\sin\theta\approx\theta$가 성립하는 작은 각도에서만 단진동이다.
## 에너지
$$E=\tfrac12m\omega^2x_0^2=\tfrac12mv^2+\tfrac12m\omega^2x^2\;\Rightarrow\; v=\pm\omega\sqrt{x_0^2-x^2}$$
## 감쇠
저항 $-bv$가 있으면 $m\ddot x+b\dot x+kx=0$이다. $b$가 $b_c=2\sqrt{mk}$보다 작으면 진폭이 $e^{-bt/2m}$로 줄며 진동하고, 같으면 진동 없이 가장 빨리 멈추며, 크면 천천히 되돌아온다.`,
  lim: '복원력이 변위에 정확히 비례한다고 가정했다. 진폭이 큰 진자나 많이 늘어난 용수철에서는 주기가 진폭에 따라 달라진다. 여러 진동자가 연결되면 파동이 된다.', next: ['rlc', 'fourier'],
  terms: [['단진동', 'simple harmonic motion', '가속도가 변위에 비례하고 방향이 반대인 주기 운동.'], ['위상', 'phase', '한 주기 중 어디에 있는지를 나타내는 각도. 속도는 변위보다 $\\pi/2$ 앞선다.'], ['임계 감쇠', 'critical damping', '진동하지 않으면서 가장 빨리 평형으로 돌아가는 감쇠.'], ['등시성', 'isochronism', '주기가 진폭과 무관한 성질.']],
  how: '감쇠 진동자의 정확한 해를 세 경우로 나누어 그린다.' },
{ id: 'standing-wave', t: '정상파와 공명', en: 'standing waves and resonance', lv: 2, ib: ['C.4'],
  s: '한쪽 끝을 작게 흔드는 줄의 진동수를 서서히 바꾸며, 특정 진동수에서만 진폭이 크게 자라는 이유를 두 진행파의 겹침으로 확인한다.',
  sim: { ar: [1.05, 0.58], p: { r: ['구동 진동수 f/f_1', '', 0.3, 5.5, 0.01, 2.94], e: ['먼 쪽 끝', { x: '고정(현)', o: '자유(한쪽 닫힌 관)' }, 'x'], d: ['감쇠', '', 0.005, 0.08, 0.005, 0.02], s: ['두 진행파 보기', false] }, pre: [['기본 진동', { r: 1, e: 'x' }], ['3배 진동', { r: 3, e: 'x' }], ['관의 기본 진동', { r: 0.5, e: 'o' }]],
    // S(κ(L−x))/S(κL), κL = πr(1+id)
    amp(p, r, u) { const a = PI * r * u, b = a * p.d, S = p.e === 'x' ? [sin(a) * cosh(b), cos(a) * sinh(b)] : [cos(a) * cosh(b), -sin(a) * sinh(b)]; return S; },
    H(p, r, x) { const [a, b] = this.amp(p, r, 1 - x), [c, d] = this.amp(p, r, 1), n = c * c + d * d; return [(a * c + b * d) / n, (b * c - a * d) / n]; }, peak(p, r) { let m = 0; for (let i = 0; i <= 60; i++) { const q = this.H(p, r, i / 60); m = max(m, hypot(...q)); } return m; }, init: () => ({ w: 0 }), step(s, p, dt) { s.w += dt * 5; },
    draw(g, s, p) {
      const [A, B] = g.rows(g.R, [0.55, 0.45]), y0 = 0.05, V = g.plot(A, { x: [0, 1], y: [-1.2, 1.2], xl: '줄의 위치 x/L', yl: '변위' }), c = cos(s.w), d = sin(s.w), k = min(1, 1.1 / (y0 * this.peak(p, p.r))), P = lin(0, 1, 160), f = (x) => { const [a, b] = this.H(p, p.r, x); return y0 * k * (a * c + b * d); }, en = (x) => y0 * k * hypot(...this.H(p, p.r, x)); V.cv(P.map((x) => [x, en(x)]), 's1/40', 1.3, [4, 4]); V.cv(P.map((x) => [x, -en(x)]), 's1/40', 1.3, [4, 4]);
      if (p.s) { const [m, n] = this.amp(p, p.r, 1), q = m * m + n * n, e = (x, sg) => { const a = PI * p.r * (1 - x) * sg, b = exp(-a * p.d), r = cos(a) * b, i = sin(a) * b, z = p.e === 'x' ? [(sg * i) / 2, (-sg * r) / 2] : [r / 2, i / 2], h = [(z[0] * m + z[1] * n) / q, (z[1] * m - z[0] * n) / q]; return y0 * k * (h[0] * c + h[1] * d); }; V.cv(P.map((x) => [x, e(x, 1)]), 's3', 1.6); V.cv(P.map((x) => [x, e(x, -1)]), 's2', 1.6); g.leg([['왼쪽으로', 's3'], ['오른쪽으로', 's2'], ['합', 's1']], V.b.x + V.b.w, V.b.y - 11, 'right'); }
      V.cv(P.map((x) => [x, f(x)]), 's1', 3); V.dot(0, f(0), 'ink', 5); if (p.e === 'x') g.re(V.X(1) - 3, V.Y(0.25), 6, V.Y(-0.25) - V.Y(0.25), 'ink'); else g.ci(V.X(1), V.Y(f(1)), 5, 'stage', 'ink', 2);
      const key = p.e + p.d; if (s.key !== key) { s.key = key; s.rc = lin(0.3, 5.5, 261).map((r) => [r, this.peak(p, r)]); } const M = max(...s.rc.map((q) => q[1])) * 1.1, W = g.plot(B, { x: [0.3, 5.5], y: [0, M], xt: range(p.e === 'x' ? 5 : 6, (i) => [p.e === 'x' ? i + 1 : i + 0.5]).filter((q) => q[0] < 5.6), xl: '구동 진동수 f/f_1  (f_1 = v/2L)', yl: '최대 진폭 / 구동 진폭' }); W.cv(s.rc, 's3', 2.2); W.vl(p.r, 's2'); W.dot(p.r, this.peak(p, p.r), 's2', 6);
    },
    read(s, p) { const n = p.e === 'x' ? Math.round(p.r) : Math.round(p.r + 0.5), t = p.e === 'x' ? n : n - 0.5; return [['진폭 확대율', fx(this.peak(p, p.r), 1) + '배'], ['가장 가까운 공명', fx(max(t, p.e === 'x' ? 1 : 0.5), 1) + ' f_1'], ['파장', fx(2 / p.r, 2) + ' L']]; } },
  q: [['끝을 고정에서 자유로 바꾸면 공명이 일어나는 진동수는 어떻게 달라지는가?', '$1,2,3,\\dots$에서 $0.5,1.5,2.5,\\dots$로 바뀐다. 가장 낮은 진동수가 절반이고 홀수 배만 남는다.'], ['감쇠를 크게 하면 봉우리의 높이와 폭은 어떻게 되는가?', '낮아지고 넓어진다. 에너지를 빨리 잃어 반사파가 여러 번 쌓이지 못하기 때문이다.']],
  x: R`## 직관
줄을 따라간 파동이 끝에서 반사해 돌아온다. 왕복 시간이 흔드는 주기와 맞으면 매번 같은 박자로 더해져 진폭이 커진다.
## 정상파
진폭이 같고 방향이 반대인 두 파동을 더하면
$$\begin{aligned}&A\sin(kx-\omega t)+A\sin(kx+\omega t)\\&=2A\sin kx\,\cos\omega t\end{aligned}$$
이다. 위치와 시간이 분리되어 마디($\sin kx=0$)는 항상 멈춰 있고, 이웃한 마디 사이는 모두 같은 위상으로 움직인다. 에너지는 평균적으로 이동하지 않는다.
## 경계 조건
- 양끝이 마디(현) 또는 양끝이 배(열린 관): $L=\dfrac{n\lambda}{2}$, $f_n=\dfrac{nv}{2L}$
- 한쪽 마디, 한쪽 배(한쪽 닫힌 관): $L=\dfrac{(2n-1)\lambda}{4}$, $f_n=\dfrac{(2n-1)v}{4L}$
## 공명
구동 진동수가 고유 진동수와 같을 때 진폭이 최대가 된다. 감쇠가 작을수록 봉우리가 높고 뾰족하다.`,
  lim: '줄이 완전히 유연하고 진폭이 작아 장력이 일정하다고 가정했다. 관의 경우 화면의 변위는 공기 입자의 변위이며, 실제 배는 관 끝보다 조금 바깥에 생긴다(끝 보정).', next: ['fourier', 'band-formation'],
  terms: [['마디', 'node', '정상파에서 항상 진폭이 0인 점.'], ['배', 'antinode', '정상파에서 진폭이 최대인 점. 이웃한 마디와 $\\lambda/4$ 떨어져 있다.'], ['공명', 'resonance', '구동 진동수가 고유 진동수와 가까울 때 진폭이 크게 커지는 현상.'], ['배진동', 'harmonic', '기본 진동수의 정수배로 진동하는 정상파의 모드.']],
  how: '감쇠가 있는 구동 파동방정식의 정상 상태 해를 복소수로 계산한다. 화면에 넘치지 않도록 진폭을 줄여 그리며, 실제 확대율은 아래 그래프와 수치에 표시한다.' },
{ id: 'doppler', t: '도플러 효과와 충격파', en: 'Doppler effect', lv: 2, ib: ['C.5'],
  s: '움직이는 음원이 만든 파면의 간격이 앞뒤에서 달라지는 모습과, 음원이 파동보다 빨라질 때 생기는 충격파를 관찰한다.',
  sim: { ar: [0.86, 0.5], re: ['m'], p: { m: ['움직이는 쪽', { s: '음원', o: '관측자' }, 's'], M: ['속력 / 파동의 속력', '', 0, 1.8, 0.05, 0.5] }, pre: [['정지', { M: 0 }], ['음속', { m: 's', M: 1 }], ['초음속', { m: 's', M: 1.5 }]],
    init: () => ({ w: [], x: -7, n: 0, k: 0 }), step(s, p, dt) { const c = 3; s.x += p.M * c * dt; if (s.x > 9) { s.x = -9; s.w = []; } s.n += dt; if (s.n > 0.3) { s.n -= 0.3; s.w.push({ x: p.m === 's' ? s.x : 0, t: s.t - s.n }); } s.w = s.w.filter((q) => (s.t - q.t) * c < 20); },
    draw(g, s, p) { const V = g.view(g.R, [-8, 8], [-5, 5]), c = 3, sx = p.m === 's' ? s.x : 0, S = V.sx; g.clip({ x: 0, y: 0, w: g.W, h: g.H }, () => { s.w.forEach((q) => g.ci(V.X(q.x), V.Y(0), (s.t - q.t) * c * S, null, 's1/70', 1.6)); if (p.m === 's' && p.M > 1.02) { const a = asin(1 / p.M), l = 22; for (const e of [1, -1]) g.ln(V.X(sx), V.Y(0), V.X(sx - l * cos(a)), V.Y(e * l * sin(a)), 's2', 3); g.tx(`마하각 ${fx(a / DEG, 0)}°`, V.X(sx) - 40, V.Y(0) - 30, 'ink', 12, 'right', 'middle', 600, true); } g.ci(V.X(sx), V.Y(0), 7, 's8', 'stage', 2); g.tx('음원', V.X(sx), V.Y(0) + 18, 'ink', 12, 'center', 'middle', 600, true); if (p.m === 's') { g.ar(V.X(sx), V.Y(0), V.X(sx + p.M * 1.6), V.Y(0), 's8', 3); for (const [x, n] of [[7, '앞쪽 관측자'], [-7, '뒤쪽 관측자']]) { g.ci(V.X(x), V.Y(-2.6), 6, 's3', 'stage', 2); g.tx(n, V.X(x), V.Y(-2.6) + 17, 'ink', 12, x > 0 ? 'right' : 'left', 'middle', 600, true); } } else { g.ci(V.X(s.x), V.Y(-1.2), 6, 's3', 'stage', 2); g.ar(V.X(s.x), V.Y(-1.2), V.X(s.x + p.M * 1.6), V.Y(-1.2), 's3', 3); g.tx('관측자', V.X(s.x), V.Y(-1.2) + 18, 'ink', 12, 'center', 'middle', 600, true); } }); },
    read(s, p) { const F = p.m === 's' ? (p.M < 1 ? 1 / (1 - p.M) : NaN) : 1 + p.M, B = p.m === 's' ? 1 / (1 + p.M) : 1 - p.M; return p.m === 's' ? [['앞쪽에서 들리는 진동수', isNaN(F) ? '충격파' : fx(F, 2) + ' f', isNaN(F) ? 'warn' : ''], ['뒤쪽에서 들리는 진동수', fx(B, 2) + ' f'], ['앞쪽 파장', p.M < 1 ? fx(1 - p.M, 2) + ' λ' : '–'], ['뒤쪽 파장', fx(1 + p.M, 2) + ' λ']] : [['다가갈 때 진동수', fx(F, 2) + ' f'], ['멀어질 때 진동수', B > 0 ? fx(B, 2) + ' f' : '따라잡지 못함'], ['파장(변하지 않음)', '1.00 λ']]; } },
  q: [['같은 속력이라면 음원이 다가올 때와 관측자가 다가갈 때 들리는 진동수는 같은가?', '다르다. 속력이 음속의 0.5배면 각각 2배와 1.5배다. 음원이 움직이면 파장이 변하고, 관측자가 움직이면 파면을 만나는 속도가 변한다. 매질이 기준이 되기 때문이다.'], ['음원의 속력이 정확히 음속이면 앞쪽 파면은 어떻게 되는가?', '모두 한 점에 겹친다. 음원보다 앞서 나갈 수 있는 파면이 없어 압력 변화가 한꺼번에 도달한다.']],
  x: R`## 직관
구급차가 다가올 때는 소리가 높고 지나간 뒤에는 낮다. 다가오는 동안 파면이 앞쪽에 눌려 촘촘해지기 때문이다.
## 음원이 움직일 때
한 주기 $T$ 동안 파면은 $vT$, 음원은 $u_sT$만큼 가므로 앞쪽의 파면 간격은 $\lambda'=(v-u_s)T$이다.
$$f'=\frac{v}{\lambda'}=f\,\frac{v}{v\mp u_s}$$
## 관측자가 움직일 때
파장은 그대로이고 관측자가 파면을 만나는 상대 속력이 $v\pm u_o$가 된다.
$$f'=f\,\frac{v\pm u_o}{v}$$
위쪽 부호가 서로 다가갈 때다.
## 빛의 경우
빛에는 매질이 없으므로 상대 속도만 의미가 있다. $u\ll c$이면 $\dfrac{\Delta f}{f}=-\dfrac{\Delta\lambda}{\lambda}\approx\dfrac uc$이고, 멀어지는 은하의 스펙트럼선은 긴 파장 쪽으로 이동한다(적색편이).
## 충격파
음원이 파동보다 빠르면 파면의 포락선이 원뿔을 이루며 $\sin\theta=\dfrac{v}{u_s}$이다.`,
  lim: '매질이 정지해 있고 일직선 위에서 움직이는 경우의 식이다. 빛의 속력에 가까우면 시간 지연까지 고려한 상대론적 도플러 식 $f\'=f\\sqrt{\\frac{1+\\beta}{1-\\beta}}$를 써야 한다.', next: ['wave-packet', 'spacetime'],
  terms: [['도플러 효과', 'Doppler effect', '파원과 관측자의 상대 운동 때문에 관측되는 진동수가 달라지는 현상.'], ['적색편이', 'redshift', '빛의 파장이 길어지는 쪽으로 이동하는 현상.'], ['마하수', 'Mach number', '물체의 속력과 음속의 비.'], ['충격파', 'shock wave', '파원이 파동보다 빠를 때 파면이 겹쳐 생기는 급격한 압력 변화의 면.']],
  how: '음원이 지나간 각 위치에서 퍼지는 원을 그대로 그린다.' },
];
