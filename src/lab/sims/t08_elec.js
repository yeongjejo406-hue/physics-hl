import { TAU, sin, cos, abs, hypot, min, max, clamp, range, fx, sig, mod, floor, log, round } from '../core/util.js';
const R = String.raw;
const zig = (g, x1, y1, x2, y2, c = 'ink', lab) => { const L = hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, m = 27, a = (L - 2 * m) / 2, P = [[x1, y1], [x1 + ux * a, y1 + uy * a]]; for (let i = 0; i < 7; i++) { const q = a + (2 * m * (i + 0.5)) / 7, z = i % 2 ? 8 : -8; P.push([x1 + ux * q - uy * z, y1 + uy * q + ux * z]); } P.push([x1 + ux * (a + 2 * m), y1 + uy * (a + 2 * m)], [x2, y2]); g.pl(P, 'stage', 7); g.pl(P, c, 2.4); if (lab) g.tx(lab, (x1 + x2) / 2 + uy * 24, (y1 + y2) / 2 - ux * 22, 'ink', 13, 'center', 'middle', 600, true); };
const batt = (g, x, y1, y2, lab, lx = -16) => { const m = (y1 + y2) / 2; g.ln(x, y1, x, m - 6, 'ink', 2.4); g.ln(x, m + 6, x, y2, 'ink', 2.4); g.ln(x - 17, m - 6, x + 17, m - 6, 'ink', 3); g.ln(x - 9, m + 6, x + 9, m + 6, 'ink', 5); g.tx('+', x + 15, m - 18, 's8', 15, 'center', 'middle', 700); if (lab) g.tx(lab, x + lx, m, 'ink', 13, lx < 0 ? 'right' : 'left', 'middle', 600); };
const flow = (g, P, ph, c = 's1') => { let L = 0; const S = P.slice(1).map((q, i) => { const l = hypot(q[0] - P[i][0], q[1] - P[i][1]); const o = [L, l]; L += l; return o; }), n = max(4, round(L / 30)); for (let k = 0; k < n; k++) { const d = mod(ph + (k * L) / n, L); for (let i = 0; i < S.length; i++) if (d >= S[i][0] && d <= S[i][0] + S[i][1]) { const u = (d - S[i][0]) / S[i][1]; g.ci(P[i][0] + (P[i + 1][0] - P[i][0]) * u, P[i][1] + (P[i + 1][1] - P[i][1]) * u, 3.4, c); break; } } };
const KE = 8.98755;
// V·m/nC
export const pot = (Q, x, y) => Q.reduce((a, q) => a + (KE * q[2]) / max(0.03, hypot(x - q[0], y - q[1])), 0);
export const fld = (Q, x, y) => { let a = 0, b = 0; for (const q of Q) { const dx = x - q[0], dy = y - q[1], r = max(0.03, hypot(dx, dy)), k = (KE * q[2]) / r ** 3; a += k * dx; b += k * dy; } return [a, b]; };
const contour = (F, nx, ny, lv, put) => { for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = F[j * nx + i] - lv, b = F[j * nx + i + 1] - lv, c = F[(j + 1) * nx + i + 1] - lv, d = F[(j + 1) * nx + i] - lv, P = []; if (a * b < 0) P.push([i + a / (a - b), j]); if (b * c < 0) P.push([i + 1, j + b / (b - c)]); if (d * c < 0) P.push([i + d / (d - c), j + 1]); if (a * d < 0) P.push([i, j + a / (a - d)]); if (P.length >= 2) put(P[0], P[1]); if (P.length === 4) put(P[2], P[3]); } };
export default [
{ id: 'ohm', t: '전압, 전류, 저항', en: 'voltage, current, resistance', lv: 1, ib: ['B.5'],
  s: '전지의 전압과 저항을 바꾸며 전하가 흐르는 빠르기를 비교하고, 직렬과 병렬 연결의 차이를 확인한다.',
  sim: { ar: [0.78, 0.48], p: { k: ['연결 방법', { o: '저항 하나', s: '직렬', p: '병렬' }, 's'], V: ['전지의 전압', 'V', 1.5, 12, 0.5, 6], a: ['저항 R_1', 'Ω', 1, 20, 1, 4], b: ['저항 R_2', 'Ω', 1, 20, 1, 8, { if: (p) => p.k !== 'o' }] },
    C(p) { const { V, a, b, k } = p; if (k === 'o') return { R: a, I: V / a, i1: V / a, v1: V }; if (k === 's') { const I = V / (a + b); return { R: a + b, I, i1: I, i2: I, v1: I * a, v2: I * b }; } return { R: (a * b) / (a + b), I: V / a + V / b, i1: V / a, i2: V / b, v1: V, v2: V }; }, init: () => ({ a: 0, b: 0 }), step(s, p, dt) { const c = this.C(p); s.a += c.i1 * 34 * dt; s.b += (c.i2 || 0) * 34 * dt; },
    draw(g, s, p) { const r = g.R, c = this.C(p), x0 = r.x + r.w * 0.16, x1 = r.x + r.w * 0.86, y0 = r.y + r.h * 0.2, y1 = r.y + r.h * 0.84, xm = (x0 + x1) / 2 + (p.k === 'p' ? 8 : 0), ym = (y0 + y1) / 2; g.pl([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 'ink', 2.4); batt(g, x0, y0, y1, `${fx(p.V, 1)} V`, -20); const loop = (x) => [[x0, ym - 8], [x0, y0], [x, y0], [x, y1], [x0, y1], [x0, ym + 8]]; if (p.k === 'p') { g.ln(xm, y0, xm, y1, 'ink', 2.4); zig(g, xm, y0, xm, y1, 's2'); zig(g, x1, y0, x1, y1, 's7'); flow(g, loop(xm), s.a); flow(g, loop(x1), s.b, 's3'); g.tx(`R_1 ${p.a} Ω`, xm - 16, ym - 12, 'ink', 13, 'right', 'middle', 600, true); g.tx(`${fx(c.i1, 2)} A`, xm - 16, ym + 10, 'ink', 13, 'right', 'middle', 400, true); g.tx(`R_2 ${p.b} Ω`, x1 - 16, ym - 12, 'ink', 13, 'right', 'middle', 600, true); g.tx(`${fx(c.i2, 2)} A`, x1 - 16, ym + 10, 'ink', 13, 'right', 'middle', 400, true); } else { if (p.k === 'o') zig(g, x0 + 40, y0, x1 - 10, y0, 's2'); else { zig(g, x0 + 14, y0, xm, y0, 's2'); zig(g, xm, y0, x1 - 6, y0, 's7'); } flow(g, loop(x1), s.a); const a1 = p.k === 'o' ? (x0 + 30 + x1) / 2 : (x0 + 14 + xm) / 2; g.tx(`R_1 ${p.a} Ω`, a1, y0 - 24, 'ink', 13, 'center', 'middle', 600); g.tx(`${fx(c.v1, 2)} V`, a1, y0 + 24, 'ink', 13, 'center', 'middle', 400, true); if (p.k === 's') { const a2 = (xm + x1 - 6) / 2; g.tx(`R_2 ${p.b} Ω`, a2, y0 - 24, 'ink', 13, 'center', 'middle', 600); g.tx(`${fx(c.v2, 2)} V`, a2, y0 + 24, 'ink', 13, 'center', 'middle', 400, true); } } const ax = x0 + (xm - x0) * 0.55; g.ci(ax, y1, 15, 'stage', 'ink', 2.2); g.tx('A', ax, y1, 'ink', 14, 'center', 'middle', 700); g.tx(`${fx(c.I, 2)} A`, ax, y1 + 27, 'ink', 13.5, 'center', 'middle', 700); },
    read(s, p) { const c = this.C(p); return [['전체 저항', fx(c.R, 2) + ' Ω'], ['전체 전류', fx(c.I, 2) + ' A'], ['소비 전력', fx(p.V * c.I, 1) + ' W']]; } },
  q: [['저항을 병렬로 하나 더 연결하면 전체 전류는 늘어나는가, 줄어드는가?', '늘어난다. 전하가 지나갈 길이 하나 더 생겨 전체 저항이 가장 작은 저항보다도 작아진다.'], ['직렬 연결에서 저항이 큰 쪽과 작은 쪽 중 어디에 전압이 더 걸리는가?', '큰 쪽이다. 두 저항에 흐르는 전류가 같으므로 전압은 저항에 비례해 나뉜다.']],
  x: R`## 직관
전지는 전하를 밀어 올리는 펌프, 도선은 물길, 저항은 좁은 구간과 같다. 펌프가 셀수록, 구간이 넓을수록 많이 흐른다.
## 옴의 법칙
$$I=\frac{V}{R}$$
전류는 전압에 비례하고 저항에 반비례한다. 전류의 단위 A는 1초에 1 C의 전하가 지나가는 것을 뜻한다.
## 연결
- 직렬: 길이 하나이므로 전류가 같고 전압이 나뉜다. $R=R_1+R_2$
- 병렬: 양 끝이 같으므로 전압이 같고 전류가 나뉜다. $\dfrac1R=\dfrac1{R_1}+\dfrac1{R_2}$
가정의 전기 기구는 병렬로 연결되어 하나를 꺼도 다른 것은 그대로 작동한다.
## 전력
1초에 쓰는 전기 에너지는 $P=VI$이다.`,
  lim: '전지의 내부에는 저항이 없고, 저항값이 온도와 무관하다고 가정했다. 실제 전지는 전류가 커지면 단자의 전압이 떨어진다. 화면의 점은 양전하의 방향이며 실제로 움직이는 전자는 반대로 간다.', next: ['internal-resistance'],
  terms: [['전류', 'electric current', '단위 시간에 도선의 단면을 지나는 전하량. 단위는 A이다.'], ['전압', 'potential difference', '단위 전하가 두 지점 사이에서 주고받는 에너지. 단위는 V이다.'], ['저항', 'resistance', '전류의 흐름을 방해하는 정도. 단위는 Ω이다.']],
  how: '점의 속력은 전류에 비례하게 그렸다. 실제 전자의 평균 이동 속력은 초당 1 mm보다도 느린 경우가 많다.' },
{ id: 'internal-resistance', t: '내부저항과 단자전압', en: 'internal resistance', lv: 2, ib: ['B.5'],
  s: '전지의 전압–전류 직선과 외부 저항의 직선이 만나는 점으로 회로의 상태를 정하고, 전력이 최대가 되는 조건을 찾는다.',
  sim: { still: true, ar: [1.18, 0.6], p: { e: ['기전력 ε', 'V', 1, 12, 0.5, 6], r: ['내부저항 r', 'Ω', 0.2, 6, 0.1, 2], R: ['외부 저항 R', 'Ω', 0.1, 20, 0.1, 5] }, pre: [['최대 전력 R = r', { r: 2, R: 2 }], ['단락에 가까움', { r: 2, R: 0.1 }], ['가벼운 부하', { r: 2, R: 20 }]],
    init: () => ({}), draw(g, s, p) { const [A, B] = g.rows(g.R, [0.36, 0.64]), I = p.e / (p.R + p.r), V = I * p.R, x0 = A.x + A.w * 0.14, x1 = A.x + A.w * 0.86, y0 = A.y + 16, y1 = A.y + A.h - 14; g.pl([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 'ink', 2.4); g.re(x0 - 34, y0 + 6, 68, y1 - y0 - 12, 'grid', 'sub', 1.4, 6); batt(g, x0, y0, y0 + (y1 - y0) * 0.56, '', 0); zig(g, x0, y0 + (y1 - y0) * 0.44, x0, y1, 's8'); g.tx(`ε ${fx(p.e, 1)} V`, x0 + 40, y0 + (y1 - y0) * 0.3, 'ink', 13, 'left', 'middle', 600); g.tx(`r ${fx(p.r, 1)} Ω, 손실 ${fx(I * p.r, 2)} V`, x0 + 40, y0 + (y1 - y0) * 0.72, 'ink', 13, 'left', 'middle', 600); zig(g, x1, y0, x1, y1, 's2'); g.tx(`R ${fx(p.R, 1)} Ω`, x1 - 18, y0 + (y1 - y0) * 0.36, 'ink', 13, 'right', 'middle', 600); g.tx(`${fx(V, 2)} V`, x1 - 18, y0 + (y1 - y0) * 0.62, 'ink', 13, 'right'); 
      const [P, Q] = g.nar ? g.rows(B, [1, 1], 8) : g.cols(B, [1, 1]), Is = p.e / p.r, W = g.plot(P, { x: [0, Is * 1.08], y: [0, p.e * 1.12], xl: '전류 (A)', yl: '전압 (V)' }); W.cv([[0, p.e], [Is, 0]], 's1', 2.5); W.cv([[0, 0], [Is * 1.08, Is * 1.08 * p.R]], 's2', 2); W.dot(I, V, 'ink', 6); g.leg([['전지 V = ε − Ir', 's1'], ['저항 V = IR', 's2']], W.b.x + W.b.w, W.b.y - 11, 'right'); const Z = g.plot(Q, { x: [0, 20], y: [0, (p.e ** 2 / 4 / p.r) * 1.15], xl: '외부 저항 R (Ω)', yl: '외부에 전달되는 전력 (W)' }); Z.fn((q) => (p.e ** 2 * q) / (q + p.r) ** 2, 's3', 2.5); Z.vl(p.r, 'sub', 'R = r'); Z.dot(p.R, V * I, 'ink', 6); },
    read(s, p) { const I = p.e / (p.R + p.r); return [['전류', fx(I, 2) + ' A'], ['단자전압', fx(I * p.R, 2) + ' V'], ['외부 전력', fx(I * I * p.R, 2) + ' W'], ['효율', fx((p.R / (p.R + p.r)) * 100, 0) + '%']]; } },
  q: [['전압–전류 그래프에서 전지 직선의 기울기와 세로축 절편은 무엇을 뜻하는가?', '기울기의 크기가 내부저항 $r$, 절편이 기전력 $\\varepsilon$이다. 외부 저항을 바꾸며 여러 점을 측정해 직선을 맞추면 두 값을 함께 구할 수 있다.'], ['외부 전력이 최대일 때 효율은 몇 %인가?', '50%다. 나머지 절반은 전지 내부에서 열로 바뀐다. 전력을 최대로 하는 조건과 효율을 높이는 조건은 다르다.']],
  x: R`## 직관
전지 안의 물질도 전류를 방해한다. 전류를 많이 꺼낼수록 전지 내부에서 잃는 전압이 커져 바깥에서 쓸 수 있는 전압이 줄어든다.
## 원리
$$\varepsilon=I(R+r)\;\Rightarrow\;V=\varepsilon-Ir$$
기전력 $\varepsilon$은 단위 전하가 전지에서 받은 전체 에너지이고, $V$는 외부 회로에 전달된 몫이다. 이 식은 에너지 보존(키르히호프 전압 법칙)이다.
## 최대 전력 전달
외부 전력은 $P=I^2R=\dfrac{\varepsilon^2R}{(R+r)^2}$이다. $\dfrac{dP}{dR}=\varepsilon^2\dfrac{r-R}{(R+r)^3}=0$에서 $R=r$이고, 최댓값은 $\dfrac{\varepsilon^2}{4r}$이다.
## 저항과 비저항
도선의 저항은 $R=\rho\dfrac{L}{A}$이다. 금속은 온도가 오르면 저항이 커지고(전구의 전류–전압 곡선이 휜다), 반도체는 대체로 작아진다.
## 측정할 때
무부하 전압과 한 번의 부하 전압으로도 $r$을 구할 수 있지만, 부하를 여러 단계로 바꾸어 직선을 맞추면 영점 오차와 우연 오차를 더 잘 구분할 수 있다.`,
  lim: '내부저항이 전류, 온도, 방전 정도와 무관한 상수라고 가정했다. 실제 전지의 내부저항은 전해질의 이온 이동과 전극 반응이 합쳐진 값이라 직선에서 벗어난다. 시간에 따라 변하는 전류에서는 축전기와 유도기의 효과도 필요하다.', next: ['rlc'],
  terms: [['기전력', 'electromotive force', '전원이 단위 전하에 주는 에너지. 전류가 0일 때의 단자전압과 같다.'], ['내부저항', 'internal resistance', '전원 내부에서 전압을 잃게 하는 저항.'], ['단자전압', 'terminal voltage', '전류가 흐를 때 전원의 두 단자 사이 전압.'], ['비저항', 'resistivity', '모양과 무관한 물질 고유의 저항 정도. 단위는 Ω·m이다.'], ['전위 분배기', 'potential divider', '직렬 저항의 비로 원하는 전압을 얻는 회로.']],
  how: '회로 방정식의 정확한 해를 그린다.' },
{ id: 'electric-field', t: '전기장과 등전위선', en: 'electric field and potential', lv: 2, ib: ['D.2'],
  s: '전하를 끌어 옮기며 전기력선과 등전위선이 항상 수직으로 만나는 것을 보고, 두 그림이 같은 정보를 담고 있음을 확인한다.',
  sim: { still: true, ar: [0.95, 0.64], re: ['k', 'q'], hint: '전하나 측정점(십자)을 끌어 옮긴다. 빈 곳을 누르면 측정점이 그곳으로 간다.', p: { k: ['배치', { d: '부호가 다른 두 전하', s: '부호가 같은 두 전하', o: '전하 하나', p: '평행판' }, 'd'], q: ['왼쪽 전하의 크기', 'nC', 1, 5, 1, 2], l: ['전기력선', true], e: ['등전위선', true] },
    init(p) { const Q = { d: [[-0.8, 0, p.q], [0.8, 0, -2]], s: [[-0.8, 0, p.q], [0.8, 0, 2]], o: [[0, 0, p.q]], p: [...range(13, (i) => [-0.7, -1.2 + i * 0.2, p.q / 6]), ...range(13, (i) => [0.7, -1.2 + i * 0.2, -p.q / 6])] }[p.k].map((q) => [...q]); return { Q, m: [0.2, 0.9] }; },
    drag(s, p, x, y, ph) { const V = s.V; if (!V) return false; if (ph === 0) { let b = 30, k = null; s.Q.forEach((q, i) => { const d = hypot(V.X(q[0]) - x, V.Y(q[1]) - y); if (d < b && p.k !== 'p') { b = d; k = i; } }); if (hypot(V.X(s.m[0]) - x, V.Y(s.m[1]) - y) < b) k = 'm'; if (k == null) return false; s.g = k; } const X = clamp(V.ix(x), V.x0 + 0.1, V.x1 - 0.1), Y = clamp(V.iy(y), V.y0 + 0.1, V.y1 - 0.1); if (s.g === 'm') s.m = [X, Y]; else { s.Q[s.g][0] = X; s.Q[s.g][1] = Y; } }, click(s, p, x, y) { if (s.V) s.m = [clamp(s.V.ix(x), -1.9, 1.9), clamp(s.V.iy(y), -1.5, 1.5)]; },
    draw(g, s, p) {
      const V = (s.V = g.view(g.R, [-2, 2], [-1.6, 1.6])), nx = 100, ny = round((nx * V.b.h) / V.b.w), F = new Float32Array(nx * ny), Q = s.Q, r = { x: V.b.x, y: V.b.y, w: V.b.w, h: V.b.h }; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[j * nx + i] = pot(Q, V.x0 + ((V.x1 - V.x0) * (i + 0.5)) / nx, V.y0 + ((V.y1 - V.y0) * (j + 0.5)) / ny); g.al(0.5, () => g.field(F, nx, ny, r, { map: 'div', lo: -60, hi: 60 })); const px = (a) => [r.x + ((a[0] + 0.5) * r.w) / nx, r.y + r.h - ((a[1] + 0.5) * r.h) / ny]; if (p.e) { const c = g.c; for (const lv of [-80, -50, -35, -25, -18, -12, -7, -3, 0, 3, 7, 12, 18, 25, 35, 50, 80]) { c.beginPath(); contour(F, nx, ny, lv, (a, b) => { const A = px(a), B = px(b); c.moveTo(...A); c.lineTo(...B); }); c.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue(lv === 0 ? '--ink' : '--sub'); c.lineWidth = lv === 0 ? 1.6 : 1; c.stroke(); } }
      if (p.l) { const line = (x, y, d) => { const P = [[V.X(x), V.Y(y)]]; for (let i = 0; i < 900; i++) { const e = fld(Q, x, y), m = hypot(...e) || 1, h = 0.018 * d; const xm = x + (h / 2) * (e[0] / m), ym = y + (h / 2) * (e[1] / m), f = fld(Q, xm, ym), k = hypot(...f) || 1; x += (h * f[0]) / k; y += (h * f[1]) / k; P.push([V.X(x), V.Y(y)]); if (abs(x) > 3.2 || abs(y) > 2.8) break; if (Q.some((q) => q[2] * d < 0 && hypot(x - q[0], y - q[1]) < 0.05)) break; } g.pl(P, 's2', 1.6); const m = floor(P.length * 0.42); if (P.length > 12) { const a = P[m - 2], b = P[m + 2], t = d > 0 ? [a, b] : [b, a]; const L = hypot(t[1][0] - t[0][0], t[1][1] - t[0][1]) || 1, ux = (t[1][0] - t[0][0]) / L, uy = (t[1][1] - t[0][1]) / L; g.pl([[b[0] + ux * 6, b[1] + uy * 6], [b[0] - ux * 5 - uy * 5, b[1] - uy * 5 + ux * 5], [b[0] - ux * 5 + uy * 5, b[1] - uy * 5 - ux * 5]], null, 0, { fill: 's2', close: true }); } }; if (p.k === 'p') for (let i = 0; i < 13; i++) line(-0.64, -1.2 + i * 0.2, 1); else { const any = Q.some((q) => q[2] > 0); for (const q of Q) if (q[2] > 0 || !any) { const n = round(6 * abs(q[2])); for (let i = 0; i < n; i++) { const a = (TAU * (i + 0.5)) / n; line(q[0] + 0.06 * cos(a), q[1] + 0.06 * sin(a), q[2] > 0 ? 1 : -1); } } } }
      for (const q of Q) { const z = p.k === 'p' ? 6 : 8 + 2.2 * abs(q[2]); g.ci(V.X(q[0]), V.Y(q[1]), z, q[2] > 0 ? 's8' : 's1', 'stage', 1.5); if (p.k !== 'p') g.tx(q[2] > 0 ? '+' : '−', V.X(q[0]), V.Y(q[1]), '#fff', 16, 'center', 'middle', 700); } const E = fld(Q, ...s.m), e = hypot(...E), X = V.X(s.m[0]), Y = V.Y(s.m[1]), k = min(64, 10 + 16 * log(1 + e / 4)); g.ar(X, Y, X + (E[0] / e) * k, Y - (E[1] / e) * k, 's3', 3.5, 'E'); g.ln(X - 8, Y, X + 8, Y, 'ink', 2); g.ln(X, Y - 8, X, Y + 8, 'ink', 2);
    },
    read(s, p) { const E = fld(s.Q, ...s.m); return [['측정점의 전기장', sig(hypot(...E), 3) + ' N C⁻¹'], ['측정점의 전위', fx(pot(s.Q, ...s.m), 1) + ' V'], ['+1 nC가 받는 힘', sig(hypot(...E), 3) + ' nN']]; } },
  q: [['크기가 같고 부호가 다른 두 전하에서, 전위가 0인 곳은 전기장도 0인가?', '아니다. 두 전하의 가운데에서 전위는 0이지만 전기장은 오히려 크다. 전기장은 전위의 값이 아니라 기울기로 정해진다.'], ['등전위선이 촘촘한 곳에서 전기장이 센 이유는 무엇인가?', '$E=-\\Delta V/\\Delta r$이므로 같은 전위차가 짧은 거리에 있을수록 기울기가 크기 때문이다. 등고선이 촘촘한 산비탈이 가파른 것과 같다.']],
  x: R`## 직관
전하는 주위 공간의 성질을 바꾸고, 다른 전하는 그 자리의 장에 반응한다. 전위는 높이, 전기장은 경사에 비유할 수 있다. 양전하는 전위가 낮은 쪽으로 밀린다.
## 원리
$$F=\frac{kq_1q_2}{r^2},\qquad E=\frac Fq=\frac{kQ}{r^2},\qquad V_e=\frac{kQ}{r},\qquad E=-\frac{\Delta V_e}{\Delta r}$$
$k=\dfrac{1}{4\pi\varepsilon_0}=8.99\times10^9$ N m² C⁻²이다. 여러 전하의 장은 벡터로, 전위는 스칼라로 더한다.
## 등전위선과 전기력선이 수직인 이유
등전위선을 따라 전하를 옮기면 일이 0이다. $W=q\vec E\cdot\Delta\vec r=0$이 등전위선 위의 모든 이동에 대해 성립하려면 $\vec E$가 그 선에 수직이어야 한다.
## 평행판
판 사이의 장은 가장자리를 빼면 균일하고 $E=\dfrac Vd$이다. 밀리컨은 이런 장에서 기름방울의 무게와 전기력의 평형으로 전하가 $e=1.60\times10^{-19}$ C의 정수배임을 보였다.`,
  lim: '전하가 정지해 있고 진공 속에 있다고 가정했다. 화면은 3차원 점전하의 장을 한 평면에서 본 것이며, 평행판은 점전하 13개씩으로 흉내 내어 장이 완전히 균일하지 않다. 전하가 움직이면 자기장이, 가속하면 전자기파가 생긴다.', next: ['fdtd', 'lorentz-force'],
  terms: [['전기장', 'electric field', '단위 양전하가 받는 전기력. 단위는 N C⁻¹ 또는 V m⁻¹이다.'], ['전위', 'electric potential', '무한원에서 단위 양전하를 옮겨 오는 데 드는 일. 단위는 V이다.'], ['전기력선', 'field lines', '접선이 전기장의 방향인 곡선. 촘촘할수록 장이 세다.'], ['중첩 원리', 'superposition principle', '여러 근원의 장이 단순히 더해진다는 원리.']],
  how: '쿨롱 법칙을 모든 격자점에서 직접 더하고, 전기력선은 중점법으로 적분한다. 전기력선의 수는 전하량에 비례한다.' },
];
