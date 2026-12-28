import { PI, abs, min, max, clamp, fx, sig, mod, floor } from '../core/util.js';
const R = String.raw;
const dragF = (r, eta, rho, v, corr) => { const Re = (2 * r * rho * abs(v)) / eta; if (!corr) return 6 * PI * eta * r * v; const Cd = Re < 1e-9 ? 0 : Re < 1000 ? (24 / Re) * (1 + 0.15 * Re ** 0.687) : 0.44; return Re < 1e-9 ? 6 * PI * eta * r * v : 0.5 * rho * Cd * PI * r * r * v * abs(v); };
export const FL = { g: ['글리세린', 1.41, 1260], o: ['식용유', 0.065, 920], w: ['물', 1.0e-3, 998], a: ['공기', 1.82e-5, 1.2] }, BL = { s: ['강철', 7850], l: ['유리', 2500], n: ['나일론', 1140] };
export const vterm = (r, eta, rf, rs, corr) => { const W = (4 / 3) * PI * r ** 3 * (rs - rf) * 9.8; if (!corr) return W / (6 * PI * eta * r); const sg = Math.sign(W); let lo = 0, hi = 2000; for (let i = 0; i < 90; i++) { const m = (lo + hi) / 2; if (dragF(r, eta, rf, m, true) > abs(W)) hi = m; else lo = m; } return (sg * (lo + hi)) / 2; };
export default [
{ id: 'buoyancy', t: '압력과 부력', en: 'pressure and buoyancy', lv: 1, ib: ['A.2'],
  s: '물체의 윗면과 아랫면이 받는 압력의 차이가 부력이 되고, 밀도의 비가 잠기는 비율을 정하는 것을 확인한다.',
  sim: { ar: [0.98, 0.56], re: ['f'], p: { r: ['물체의 밀도', 'kg m⁻³', 100, 3000, 20, 600], f: ['액체', { w: '물 1000', o: '식용유 920', s: '포화 소금물 1200', m: '수은 13600' }, 'w'], h: ['한 변의 길이', 'cm', 5, 15, 1, 10] }, pre: [['얼음', { r: 920, f: 'w' }], ['알루미늄', { r: 2700, f: 'w' }], ['수은 위의 돌', { r: 2700, f: 'm' }]],
    rho: { w: 1000, o: 920, s: 1200, m: 13600 }, init: () => ({ d: -4, v: 0 }), step(s, p, dt) { const f = this.rho[p.f], n = 10, h = dt / n; for (let i = 0; i < n; i++) { const w = clamp(s.d, 0, p.h) / p.h, a = 9.8 * (1 - (f / p.r) * w); s.v += (a * 100 * p.r) / (p.r + 0.5 * f * w) * h * 0.35 - s.v * (w > 0 ? 3.2 : 0.1) * h; s.d += s.v * h; if (s.d > 27) { s.d = 27; s.v = 0; } } },
    draw(g, s, p) {
      const V = g.view(g.R, [-21, 21], [-29, 13]), c = { w: 's1/28', o: 's4/28', s: 's3/28', m: 'sub/50' }[p.f], X = V.X, Y = V.Y, h = p.h, f = this.rho[p.f]; g.re(X(-17), Y(0), 34 * V.sx, 27 * V.sy, c); g.pl([[X(-17), Y(6)], [X(-17), Y(-27)], [X(17), Y(-27)], [X(17), Y(6)]], 'ink', 3); g.ln(X(-17), Y(0), X(17), Y(0), 's1', 1.5); const b = -s.d, t = b + h; g.re(X(-h / 2), Y(t), h * V.sx, h * V.sy, 's2/85', 'stage', 1.5, 3);
      const k = 9.8e-2, pb = max(0, s.d) * f * k, pt = max(0, s.d - h) * f * k, M = max(f * 27 * k, 1), L = (q) => (q / M) * V.sy * 26 * (p.f === 'm' ? 1 : 1); for (let i = -1; i <= 1; i++) { const x = X((i * h) / 3); if (pb > 0) g.ar(x, Y(b) + L(pb) + 2, x, Y(b) + 2, 's3', 2.2); if (pt > 0) g.ar(x, Y(t) - L(pt) - 2, x, Y(t) - 2, 's3', 2.2); }
      const vol = (h / 100) ** 3, W = p.r * vol * 9.8, B = f * vol * 9.8 * (clamp(s.d, 0, h) / h), z = 62 / max(W, B, 1e-6), xc = X(h / 2) + 22, ym = Y((b + t) / 2); g.ar(xc, ym, xc, ym + W * z, 's8', 3.5, '무게'); g.ar(xc + 26, ym, xc + 26, ym - B * z, 's1', 3.5, '부력'); g.tx('초록 화살표: 압력', X(-17) + 6, Y(6) - 6, 'sub', 11.5);
    },
    read(s, p) { const f = this.rho[p.f], v = (p.h / 100) ** 3, w = clamp(s.d, 0, p.h) / p.h; return [['무게', fx(p.r * v * 9.8, 2) + ' N'], ['부력', fx(f * v * 9.8 * w, 2) + ' N'], ['잠긴 비율', fx(w * 100, 0) + '%'], ['최종 상태', p.r < f ? `떠 있음(${fx((p.r / f) * 100, 0)}% 잠김)` : p.r === f ? '중립' : '가라앉음']]; } },
  q: [['같은 물체를 물에서 포화 소금물로 옮기면 떠 있을 때 부력은 커지는가?', '커지지 않는다. 떠 있으면 부력은 언제나 무게와 같다. 대신 덜 잠긴다.'], ['완전히 가라앉은 물체는 깊이 내려갈수록 부력이 커지는가?', '거의 변하지 않는다. 윗면과 아랫면의 압력이 함께 커져 차이는 그대로다.']],
  x: R`## 직관
액체 속에서는 깊을수록 위에 쌓인 액체가 많아 압력이 크다. 물체의 아랫면은 윗면보다 깊으므로 더 세게 밀려 위로 향하는 힘이 남는다.
## 원리
깊이 $h$에서의 압력은 $P=\rho gh$만큼 커진다. 한 변이 $L$인 정육면체의 아랫면과 윗면이 받는 힘의 차이는
$$F_\text{부력}=\rho_\text{액체}\,g\,(h_\text{아래}-h_\text{위})\,L^2=\rho_\text{액체}\,V_\text{잠긴}\,g$$
이다. 부력의 크기는 물체가 밀어낸 액체의 무게와 같다(아르키메데스 원리).
## 뜨고 가라앉는 조건
물체의 밀도가 액체보다 작으면 일부만 잠긴 채 평형을 이룬다. 이때 부력과 무게가 같으므로
$$\frac{V_\text{잠긴}}{V}=\frac{\rho_\text{물체}}{\rho_\text{액체}}$$
이다. 얼음은 물의 약 92%이므로 92%가 잠긴다.`,
  lim: '액체가 정지해 있고 밀도가 깊이에 따라 변하지 않는다고 가정했다. 물체가 움직이면 점성에 의한 저항이 함께 작용한다.', next: ['terminal-velocity'],
  terms: [['압력', 'pressure', '단위 넓이에 수직으로 작용하는 힘. 단위는 Pa이다.'], ['부력', 'buoyancy', '유체가 물체를 위로 미는 힘. 밀어낸 유체의 무게와 같다.'], ['밀도', 'density', '단위 부피의 질량.']],
  how: '위아래로 흔들리는 움직임은 감쇠를 크게 넣어 빨리 멈추게 했다. 최종 위치와 힘의 값은 위 식과 같다.' },
{ id: 'terminal-velocity', t: '종단속도와 스토크스 법칙', en: 'terminal velocity and Stokes’ law', lv: 2, ib: ['A.2'],
  s: '유체 속에서 떨어지는 구의 속력이 일정해지는 과정을 보고, 스토크스 법칙이 언제부터 틀리는지 레이놀즈수로 판단한다.',
  sim: { ar: [1.02, 0.58], re: true, p: { r: ['구의 반지름', 'mm', 0.1, 5, 0.1, 2], b: ['구의 재질', { s: '강철', l: '유리', n: '나일론' }, 's'], f: ['유체', { g: '글리세린', o: '식용유', w: '물', a: '공기' }, 'g'] }, pre: [['스토크스 영역', { r: 1, b: 's', f: 'g' }], ['깨지는 경우', { r: 1, b: 's', f: 'w' }]],
    init(p) { const r = p.r / 1000, [, eta, rf] = FL[p.f], [, rs] = BL[p.b], vs = vterm(r, eta, rf, rs, false), vc = vterm(r, eta, rf, rs, true), tau = abs(vc) / (9.8 * abs(1 - rf / rs)), T = 6 * tau, n = 300, m = (4 / 3) * PI * r ** 3, go = (c) => { let v = 0; const P = [[0, 0]], h = T / n / 40; for (let i = 1; i <= n; i++) { for (let j = 0; j < 40; j++) { const a = (u) => ((rs - rf) * m * 9.8 - dragF(r, eta, rf, u, c)) / (rs * m), k = a(v); v += h * a(v + (h / 2) * k); } P.push([(i * T) / n, v]); } return P; }; return { vs, vc, T, tau, A: go(false), B: go(true), Re: (2 * r * rf * abs(vc)) / eta, y: 0 }; },
    step(s, p, dt, api) { const u = min(1, s.t / 6); s.i = floor(u * 300); s.y += (s.B[s.i][1] / (abs(s.vc) || 1)) * dt; if (s.t > 9) api.stop(); },
    draw(g, s, p) {
      const [A, B] = g.cols(g.R, [0.3, 0.7], 12), i = s.i || 0, v = s.B[i][1], cx0 = A.x + A.w / 2, w = min(A.w * 0.62, 90), H = A.h - 8; g.re(cx0 - w / 2, A.y, w, H, { g: 's4/16', o: 's4/28', w: 's1/18', a: 'grid/60' }[p.f], 'line', 1.5, 6); for (let k = 0; k < 7; k++) { const y = A.y + mod(k / 7 - s.y * 0.42, 1) * H; g.ln(cx0 - w / 2, y, cx0 - w / 2 + 12, y, 'sub', 1.5); } const R0 = 8 + p.r * 2.4, yc = A.y + H * 0.45; g.ci(cx0, yc, R0, 'sub', 'ink', 1.5); const r = p.r / 1000, [, eta, rf] = FL[p.f], [, rs] = BL[p.b], vol = (4 / 3) * PI * r ** 3, W = rs * vol * 9.8, U = rf * vol * 9.8, D = dragF(r, eta, rf, v, true), z = min(H * 0.34, 110) / W; g.ar(cx0, yc, cx0, yc + W * z, 's8', 3, 'W'); g.ar(cx0 - 9, yc, cx0 - 9, yc - U * z, 's1', 3, U * z > 12 ? 'B' : ''); g.ar(cx0 + 9, yc, cx0 + 9, yc - D * z, 's2', 3, D * z > 12 ? 'F_d' : '');
      const ms = s.T < 1 ? 1000 : 1, vk = abs(s.vc) < 0.1 ? 1000 : 1, top = max(abs(s.vc) * 1.3, min(abs(s.vs) * 1.12, abs(s.vc) * 2.6)), V = g.plot(B, { x: [0, s.T * ms], y: [0, top * vk], xl: `시간 (${ms > 1 ? 'ms' : 's'})`, yl: `낙하 속력 (${vk > 1 ? 'mm s⁻¹' : 'm s⁻¹'})` }); V.cv(s.A.map((q) => [q[0] * ms, abs(q[1]) * vk]), 's1', 2, [6, 4]); V.cv(s.B.slice(0, i + 1).map((q) => [q[0] * ms, abs(q[1]) * vk]), 's2', 3); V.cv(s.B.map((q) => [q[0] * ms, abs(q[1]) * vk]), 's2/35', 1.5); V.dot(s.B[i][0] * ms, abs(v) * vk, 's2', 5); g.leg([['스토크스 법칙', 's1', 1], ['Re 보정 항력', 's2']], V.b.x + V.b.w, V.b.y + V.b.h - 30, 'right', true);
    },
    read(s, p) { const f = (v) => (abs(v) < 0.1 ? fx(abs(v) * 1000, abs(v) < 0.01 ? 2 : 1) + ' mm s⁻¹' : fx(abs(v), 2) + ' m s⁻¹'); return [['스토크스 종단속력', f(s.vs)], ['보정한 종단속력', f(s.vc)], ['레이놀즈수', sig(s.Re, 2), s.Re > 1 ? 'warn' : ''], ['스토크스 법칙의 오차', '+' + fx((s.vs / s.vc - 1) * 100, s.vs / s.vc < 1.1 ? 1 : 0) + '%']]; } },
  q: [['스토크스 영역에서 반지름을 2배로 하면 종단속도는 몇 배가 되는가?', '4배다. 무게는 $r^3$, 저항은 $r$에 비례하므로 $v_t\\propto r^2$이다.'], ['같은 강철 구를 글리세린에서 물로 옮기면 스토크스 법칙이 크게 틀리는 이유는 무엇인가?', '레이놀즈수가 1보다 훨씬 커져 관성력이 점성력을 압도하고, 뒤쪽에 소용돌이가 생겨 저항이 속력의 제곱에 가까워지기 때문이다.']],
  x: R`## 직관
처음에는 무게가 저항보다 커서 빨라진다. 빨라질수록 저항도 커져 결국 힘이 평형을 이루고, 그 뒤로는 속력이 변하지 않는다.
## 힘의 평형
$$\underbrace{\tfrac43\pi r^3\rho_sg}_{\text{무게}}=\underbrace{\tfrac43\pi r^3\rho_fg}_{\text{부력}}+\underbrace{6\pi\eta rv_t}_{\text{점성 저항}}\;\Rightarrow\; v_t=\frac{2r^2(\rho_s-\rho_f)g}{9\eta}$$
## 도달하는 과정
$m\dot v=F_\text{알짜}-6\pi\eta rv$의 해는 $v=v_t(1-e^{-t/\tau})$이고 $\tau=\dfrac{2\rho_sr^2}{9\eta}$이다. 글리세린 속의 작은 구는 수 밀리초 만에 종단속도에 이른다.
## 적용 조건
스토크스 법칙은 관성항을 무시한 점성 흐름의 해다. 기준은 레이놀즈수다.
$$Re=\frac{2r\rho_fv}{\eta}$$
$Re\lesssim0.1$이면 오차가 수 % 이내이고, 1을 넘으면 눈에 띄게 커진다. 측정으로 $\eta$를 구할 때는 이 값을 먼저 확인해야 한다.`,
  lim: '끝없이 넓은 유체에 구 하나만 있다고 가정했다. 관 속에서 떨어뜨리면 벽 때문에 저항이 커지며(파센 보정 등), 온도가 변하면 점성이 크게 달라진다. 가속 중의 부가 질량과 이력 힘은 넣지 않았다.', next: ['vortex-street'],
  terms: [['점성', 'viscosity', '유체가 층끼리 미끄러지는 데 저항하는 성질. 단위는 Pa s이다.'], ['스토크스 법칙', 'Stokes’ law', '느린 흐름에서 구가 받는 저항이 $6\\pi\\eta rv$라는 법칙.'], ['레이놀즈수', 'Reynolds number', '관성력과 점성력의 비를 나타내는 차원 없는 수.'], ['종단속도', 'terminal velocity', '무게, 부력, 저항이 평형을 이루었을 때의 일정한 속도.']],
  how: '보정 항력은 $Re<1000$에서 실러–나우만 경험식, 그 이상에서 $C_d=0.44$를 쓴다. 점성은 약 20 °C의 대표값이며 글리세린은 순도와 온도에 매우 민감하다. 화면의 시간은 조절된 것이고 축의 값이 실제 시간이다.' },
];
