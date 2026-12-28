import { PI, TAU, sin, cos, sqrt, abs, min, max, clamp, range, fx, sig, mod, exp, floor, round, fft2, RNG } from '../core/util.js';
const R = String.raw, G0 = 9.8;
// 자유 미끄럼 경계의 레일리–베나르 대류 (의사스펙트럼, 시간 단위 H²/κ)
export class Convect {
  constructor(Ra, Pr, n = 64, seed = 5) {
    const N = n * n, F = () => new Float64Array(N); Object.assign(this, { n, Ra, Pr, L: 4 * Math.SQRT2, t: 0, h0: 0, zr: F(), zi: F(), tr: F(), ti: F(), pr: F(), pi: F(), qr: F(), qi: F(), a: [F(), F()], b: [F(), F()], c: [F(), F()], f: [F(), F()], kx: F(), kz: F(), k2: F(), mk: new Uint8Array(N) });
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const p = j * n + i, a = i < n / 2 ? i : i - n, b = j < n / 2 ? j : j - n; this.kx[p] = (TAU / this.L) * a; this.kz[p] = PI * b; this.k2[p] = this.kx[p] ** 2 + this.kz[p] ** 2; this.mk[p] = abs(a) < n / 3 && abs(b) < n / 3 ? 1 : 0; }
    const r = new RNG(seed), A = range(6, (m) => [r.n() * 0.01, r.u() * TAU, r.n() * 0.004]); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i / n, z = (2 * j) / n; this.f[0][j * n + i] = A.reduce((s, [a, f, b], m) => s + a * cos(TAU * (m + 1) * x + f) * sin(PI * z) + b * cos(TAU * (m + 1) * x) * sin(TAU * z), 0); this.f[1][j * n + i] = 0; } fft2(this.f[0], this.f[1], n); this.tr.set(this.f[0]); this.ti.set(this.f[1]); this.um = 1;
  }
  step(hmax = 3e-3) {
    const { n, kx, kz, k2, mk, zr, zi, tr, ti, a, b, c, f, pr, pi, qr, qi, Ra, Pr } = this, N = n * n, S = n * n;
    for (let p = 0; p < N; p++) { const q = k2[p] ? -1 / k2[p] : 0, sr = zr[p] * q, si = zi[p] * q, X = kx[p], Z = kz[p]; a[0][p] = -Z * si + X * sr; a[1][p] = Z * sr + X * si; b[0][p] = -X * zi[p] - Z * zr[p]; b[1][p] = X * zr[p] - Z * zi[p]; c[0][p] = -X * ti[p] - Z * tr[p]; c[1][p] = X * tr[p] - Z * ti[p]; }
    fft2(a[0], a[1], n, true); fft2(b[0], b[1], n, true); fft2(c[0], c[1], n, true); let um = 1e-6; for (let p = 0; p < N; p++) { const u = a[0][p], w = a[1][p]; um = max(um, abs(u) * 0.35 + abs(w)); f[0][p] = -(u * b[0][p] + w * b[1][p]); f[1][p] = -(u * c[0][p] + w * c[1][p]); } this.um = um; const h = min(hmax, 0.35 / (um * n)); fft2(f[0], f[1], n);
    const r = this.h0 ? h / this.h0 / 2 : 0, A = 1 + r; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const p = j * n + i, m = ((n - j) % n) * n + ((n - i) % n), X = kx[p], q = k2[p] ? -1 / k2[p] : 0; let Nr = 0, Ni = 0, Mr = 0, Mi = 0; if (mk[p] && k2[p]) { Nr = (f[0][p] + f[0][m]) / 2 + Pr * Ra * X * ti[p]; Ni = (f[1][p] - f[1][m]) / 2 - Pr * Ra * X * tr[p]; const wr = X * zi[p] * q, wi = -X * zr[p] * q; Mr = (f[1][p] + f[1][m]) / 2 + wr; Mi = (f[0][m] - f[0][p]) / 2 + wi; }
      a[0][p] = Nr; a[1][p] = Ni; b[0][p] = Mr; b[1][p] = Mi; }
    for (let p = 0; p < N; p++) { const E = exp(-Pr * k2[p] * h), D = exp(-k2[p] * h); zr[p] = E * (zr[p] + h * (A * a[0][p] - r * E * pr[p])); zi[p] = E * (zi[p] + h * (A * a[1][p] - r * E * pi[p])); tr[p] = D * (tr[p] + h * (A * b[0][p] - r * D * qr[p])); ti[p] = D * (ti[p] + h * (A * b[1][p] - r * D * qi[p])); pr[p] = a[0][p]; pi[p] = a[1][p]; qr[p] = b[0][p]; qi[p] = b[1][p]; }
    // 장이 실수이고 z에 대해 홀함수라는 성질을 매 단계 지킨다: 반올림 오차로 생긴 다른 성분은 포화되지 않고 자란다
    [[zr, -1], [zi, 1], [tr, -1], [ti, 1]].forEach(([F, g]) => { for (let j = 0; j <= n / 2; j++) { const J = ((n - j) % n) * n, I = j * n; for (let i = 0; i <= n / 2; i++) { const m = (n - i) % n, v = (F[I + i] - F[J + i] + g * (F[I + m] - F[J + m])) / 4; F[I + i] = v; F[I + m] = g * v; F[J + i] = -v; F[J + m] = -g * v; } } });
    this.h0 = h; this.t += h; return h;
  }
  // 화면용 온도장과 속도, 누셀 수
  snap() { const { n, kx, kz, k2, zr, zi, tr, ti, a, b } = this, N = n * n; for (let p = 0; p < N; p++) { const q = k2[p] ? -1 / k2[p] : 0, X = kx[p], Z = kz[p], wr = X * zi[p] * q, wi = -X * zr[p] * q; a[0][p] = tr[p] - wi; a[1][p] = ti[p] + wr; b[0][p] = -Z * zi[p] * q; b[1][p] = Z * zr[p] * q; } fft2(a[0], a[1], n, true); fft2(b[0], b[1], n, true); let s = 0; for (let p = 0; p < N; p++) s += a[0][p] * a[1][p]; this.Nu = 1 + s / N; return { th: a[0], w: a[1], u: b[0] }; }
}
export default [
{ id: 'pressure', t: '압력과 파스칼의 원리', en: 'pressure and Pascal principle', lv: 1, ib: ['B.3'],
  s: '깊은 물속의 압력을 재고, 작은 힘으로 자동차를 들어 올리는 유압 장치가 힘과 거리를 어떻게 맞바꾸는지 확인한다.',
  sim: { ar: [1.02, 0.52], p: { k: ['상황', { h: '유압 장치', d: '물속의 압력' }, 'h'], F: ['작은 피스톤을 누르는 힘', 'N', 10, 500, 10, 200, { if: (p) => p.k === 'h' }], a: ['작은 피스톤의 넓이', 'cm²', 2, 20, 1, 5, { if: (p) => p.k === 'h' }], b: ['큰 피스톤의 넓이', 'cm²', 20, 400, 10, 100, { if: (p) => p.k === 'h' }], h: ['깊이', 'm', 0, 10, 0.1, 4, { if: (p) => p.k === 'd' }], r: ['액체', { w: '물', s: '바닷물', o: '기름' }, 'w', { if: (p) => p.k === 'd' }], A: ['대기압 포함', false, { if: (p) => p.k === 'd' }] }, pre: [['자동차 들기', { k: 'h', F: 300, a: 5, b: 250 }], ['수심 10 m', { k: 'd', h: 10, r: 'w' }]],
    rho: { w: 1000, s: 1025, o: 850 }, init: () => ({ u: 0 }), step(s, p, dt) { s.u += dt * 0.35; },
    draw(g, s, p) {
      if (p.k === 'h') {
        const A = g.R, w1 = 16 + 7 * sqrt(p.a), w2 = 16 + 7 * sqrt(p.b), gap = max(30, A.w * 0.16), T = w1 + w2 + gap, x1 = A.x + (A.w - T) / 2 - (g.nar ? 0 : 20), x2 = x1 + w1 + gap, yb = A.y + A.h - 34, yt = A.y + A.h * 0.42, st = A.h * 0.18, f = (1 - cos(s.u * TAU * 0.5)) / 2, y1 = yt + 14 + st * f, y2 = yt + 14 - st * f * (p.a / p.b), H = 30; g.pl([[x1, y1], [x1, yb], [x2 + w2, yb], [x2 + w2, y2], [x2, y2], [x2, yb - H], [x1 + w1, yb - H], [x1 + w1, y1]], null, 0, { fill: 's1/35', close: true }); g.pl([[x1, yt - 24], [x1, yb], [x2 + w2, yb], [x2 + w2, yt - 24]], 'ink', 2.4); g.pl([[x1 + w1, yt - 24], [x1 + w1, yb - H], [x2, yb - H], [x2, yt - 24]], 'ink', 2.4); g.re(x1 + 1.5, y1 - 11, w1 - 3, 11, 'sub'); g.re(x2 + 1.5, y2 - 11, w2 - 3, 11, 'sub'); const P = p.F / (p.a * 1e-4), F2 = P * p.b * 1e-4, L1 = 14 + p.F * 0.04, L2 = 18 + min(60, F2 * 0.01), rt = y1 - 11 - st - 26; g.re(x1 + w1 / 2 - 3, rt, 6, y1 - 11 - rt, 'sub'); g.ar(x1 + w1 / 2, rt - L1, x1 + w1 / 2, rt, 's2', 4.5); g.tx(`${fx(p.F, 0)} N`, x1 + w1 / 2, rt - L1 - 10, 'ink', 13, 'center', 'middle', 600); g.ar(x2 + w2 / 2, y2 - 14, x2 + w2 / 2, y2 - 14 - L2, 's3', 6); g.tx(`${sig(F2, 3)} N`, x2 + w2 / 2, y2 - 28 - L2, 'ink', 14, 'center', 'middle', 700);
        for (const [x, y] of [[x1 + w1 / 2, yb - H - 16], [(x1 + x2 + w2) / 2, yb - H / 2], [x2 + w2 / 2, yb - H - 16]]) for (let i = 0; i < 4; i++) { const a = (i * PI) / 2 + PI / 4; g.ar(x + 3 * cos(a), y + 3 * sin(a), x + 12 * cos(a), y + 12 * sin(a), 's1', 1.6); } g.tx(`액체의 압력은 어디서나 ${sig(P / 1000, 3)} kPa`, A.x + A.w / 2, yb + 18, 'ink', 12.5, 'center', 'middle', 600); g.tx(`넓이 ${p.a} cm²`, x1 - 6, yt + 40, 'sub', 11.5, 'right'); g.tx(`넓이 ${p.b} cm²`, min(x2 + w2 + 6, A.x + A.w - 66), yt + 40, 'sub', 11.5); return;
      }
      const [A, B] = g.cols(g.R, [0.5, 0.5], g.nar ? 14 : 30), rho = this.rho[p.r], y0 = A.y + 22, S = (A.h - 40) / 10.6, Y = (h) => y0 + h * S; for (let i = 0; i < 20; i++) g.re(A.x, Y((i * 10.6) / 20), A.w, (10.6 / 20) * S + 0.7, `s1/${14 + i * 3}`); g.ln(A.x, y0, A.x + A.w, y0, 's1', 2); const pr = (rho * G0 * p.h) / 1000 + (p.A ? 101.3 : 0), X = A.x + A.w * 0.5, y = Y(p.h), L = pr * 0.24; g.ci(X, y, 11, 'grid', 'ink', 2); for (let i = 0; i < 8; i++) { const a = (i * PI) / 4; g.ar(X + (13 + L) * cos(a), y + (13 + L) * sin(a), X + 13 * cos(a), y + 13 * sin(a), 's2', 2.6); } g.ln(A.x + 12, y0, A.x + 12, y, 'ink', 1.6); g.tx(`${fx(p.h, 1)} m`, A.x + 17, (y0 + y) / 2, 'ink', 12.5, 'left', 'middle', 600, true); s.g = [A, y0, S];
      const m = p.A ? 220 : 110, V = g.plot(B, { x: [0, m], y: [-10, 0], xl: '압력 (kPa)', yl: '깊이 (m)', yt: [[0, '0'], [-2, '2'], [-4, '4'], [-6, '6'], [-8, '8'], [-10, '10']], nx: 3 }); V.cv([[p.A ? 101.3 : 0, 0], [(p.A ? 101.3 : 0) + rho * G0 * 0.01, -10]], 's2', 2.4); V.dot(pr, -p.h, 's2', 6);
    },
    drag(s, p, x, y, ph, g, api) { if (p.k !== 'd' || !s.g) return false; const [A, y0, S] = s.g; if (ph === 0 && (x > A.x + A.w || abs(y - y0 - p.h * S) > 34)) return false; api.set('h', clamp(round(((y - y0) / S) * 10) / 10, 0, 10)); },
    read(s, p) { if (p.k === 'h') { const P = p.F / (p.a * 1e-4), F2 = P * p.b * 1e-4; return [['액체의 압력', sig(P / 1000, 3) + ' kPa'], ['들어 올리는 힘', sig(F2, 3) + ' N'], ['들 수 있는 질량', sig(F2 / G0, 3) + ' kg'], ['작은 피스톤을 10 cm 누르면', sig((10 * p.a) / p.b, 2) + ' cm 올라감']]; } const P = (this.rho[p.r] * G0 * p.h) / 1000; return [['액체가 만드는 압력', fx(P, 1) + ' kPa'], ['손톱(1 cm²)이 받는 힘', fx((P + (p.A ? 101.3 : 0)) * 0.1, 1) + ' N'], ['대기압과 비교', fx(P / 101.3, 2) + '배']]; } },
  q: [['넓이가 20배인 큰 피스톤은 20배의 힘을 낸다. 일도 20배로 늘어나는가?', '늘어나지 않는다. 작은 피스톤을 20 cm 누를 때 큰 피스톤은 1 cm만 올라간다. 힘과 거리의 곱은 같다.'], ['같은 깊이라면 넓은 호수와 좁은 우물의 바닥 압력은 다른가?', '같다. 액체의 압력은 깊이와 밀도로 정해지며 물의 전체 양과는 관계가 없다.']],
  x: R`## 직관
눈 위에서 구두를 신으면 발이 빠지지만 스키를 신으면 빠지지 않는다. 같은 무게라도 넓은 면에 나누어 누르면 눈이 견딜 수 있다.
## 압력
단위 넓이에 수직으로 작용하는 힘의 크기를 압력이라 한다. 단위는 파스칼(Pa)이며 $1\text{ Pa}=1\,\mathrm{N\,m^{-2}}$이다.
$$\text{압력}=\frac{\text{힘}}{\text{넓이}}$$
## 파스칼의 원리
갇힌 액체의 한 곳에 압력을 더하면 그 압력이 모든 곳에 똑같이 전달된다. 두 피스톤 아래의 압력이 같으므로
$$\frac{F_1}{A_1}=\frac{F_2}{A_2}$$
이다. 넓이가 $n$배이면 힘도 $n$배가 된다. 대신 액체의 부피가 보존되므로 움직이는 거리는 $1/n$이 된다. 자동차의 브레이크와 정비소의 리프트가 이 원리를 쓴다.
## 깊이에 따른 압력
깊이 $h$에 있는 면 위에는 넓이 $A$, 높이 $h$인 물기둥이 얹혀 있다. 물기둥의 무게 $\rho Ahg$를 넓이로 나누면
$$P=\rho gh$$
이다. 물속에서 약 10 m 내려갈 때마다 대기압만큼 압력이 커진다. 액체의 압력은 모든 방향으로 작용한다.`,
  lim: '액체가 압축되지 않고 멈춰 있으며 두 피스톤의 높이 차이에 따른 압력 차이는 무시할 수 있다고 보았다. 흐르는 액체에서는 속력에 따라서도 압력이 달라진다.', next: ['buoyancy', 'bernoulli'],
  terms: [['압력', 'pressure', '단위 넓이에 수직으로 작용하는 힘.'], ['파스칼의 원리', 'Pascal principle', '갇힌 유체에 가한 압력이 유체의 모든 부분에 똑같이 전달된다는 원리.'], ['대기압', 'atmospheric pressure', '공기의 무게가 만드는 압력. 해수면에서 약 101 kPa다.']],
  how: '피스톤의 폭은 넓이의 제곱근에 따라 그렸다. 피스톤의 무게와 마찰은 무시했다. 큰 피스톤이 움직이는 거리는 실제 비율대로라 넓이 차이가 크면 거의 보이지 않는다.' },
{ id: 'convection', t: '대류의 시작과 레일리 수', en: 'Rayleigh–Bénard convection', lv: 3, ib: ['B.1'],
  s: '아래를 데운 유체층에서 온도 차이가 어느 값을 넘어야 순환이 시작되는지 찾고, 대류가 열을 얼마나 더 옮기는지 측정한다.',
  sim: { ar: [1.0, 0.54], p: { r: ['레일리 수(임계값 = 1)', '', -0.3, 1.9, 0.02, 1, { fmt: (v) => sig(10 ** v, 3) }], q: ['프란틀 수', '', -1, 1, 0.1, 0, { fmt: (v) => sig(10 ** v, 2) }] }, acts: { '흔들어 주기': (s) => { s.C = new Convect(s.C.Ra, s.C.Pr, 64, floor(Math.random() * 1e6)); s.H = []; } }, pre: [['임계값 아래', { r: -0.1, q: 0 }], ['막 시작된 대류', { r: 0.2, q: 0 }], ['강한 대류', { r: 1.7, q: 0 }]],
    init: (p) => { const C = new Convect(657.511 * 10 ** p.r, 10 ** p.q), r = new RNG(8); C.snap(); return { C, H: [], P: range(150, () => [r.u(), r.u()]), F: new Float32Array(64 * 33) }; }, on(s, p, k) { s.C.Ra = 657.511 * 10 ** p.r; s.C.Pr = 10 ** p.q; s.C.h0 = 0; },
    step(s, p, dt) { const C = s.C, n = C.n, t0 = C.t; for (let i = 0; i < 6; i++) C.step(4e-3); const f = C.snap(), h = C.t - t0, at = (a, x, z) => { const u = mod(x, 1) * n, w = clamp(z, 0, 1) * (n / 2), i = floor(u) % n, j = min(n / 2 - 1, floor(w)), a0 = u - floor(u), b = w - j, k = (i + 1) % n; return (a[j * n + i] * (1 - a0) + a[j * n + k] * a0) * (1 - b) + (a[(j + 1) * n + i] * (1 - a0) + a[(j + 1) * n + k] * a0) * b; }; for (const q of s.P) { q[0] = mod(q[0] + (h * at(f.u, q[0], q[1])) / C.L, 1); q[1] = clamp(q[1] + h * at(f.w, q[0], q[1]), 0.01, 0.99); } for (let j = 0; j <= 32; j++) for (let i = 0; i < 64; i++) s.F[j * 64 + i] = 1 - j / 32 + (j % 32 ? f.th[j * 64 + i] : 0); s.H.push([C.t, C.Nu]); if (s.H.length > 1200) s.H.shift(); },
    draw(g, s, p) {
      const [A, B] = g.rows(g.R, g.nar ? [0.36, 0.64] : [0.46, 0.54], 20), w = min(A.w, (A.h - 20) * 4 * Math.SQRT2), r = { x: A.x + (A.w - w) / 2, y: A.y + 12, w, h: min(A.h - 20, w / (4 * Math.SQRT2)) }; if (!s.H.length) for (let j = 0; j <= 32; j++) for (let i = 0; i < 64; i++) s.F[j * 64 + i] = 1 - j / 32; g.field(s.F, 64, 33, r, { map: 'div', lo: 0, hi: 1 }); g.re(r.x, r.y, r.w, r.h, null, 'line', 1); for (const [x, z] of s.P) g.ci(r.x + x * r.w, r.y + (1 - z) * r.h, 1.6, 'ink'); g.tx('차가운 판', r.x + r.w / 2, r.y - 7, 'sub', 11.5, 'center'); g.tx('뜨거운 판', r.x + r.w / 2, r.y + r.h + 9, 'sub', 11.5, 'center');
      const [C, D] = g.nar ? g.rows(B, [1, 1], 16) : g.cols(B, [0.6, 0.4], 26), H = s.H, t1 = H.length ? H[H.length - 1][0] : 1, t0 = H.length ? H[0][0] : 0, V = g.plot(C, { x: [t0, max(t1, t0 + 0.2)], y: [0, max(2.2, ...H.map((q) => q[1])) * 1.1], xl: '시간 (H²/κ)', yl: '누셀 수(전도만 있을 때 = 1)' }); V.hl(1, 'sub', '전도', [4, 4]); V.cv(H, 's2', 2.4); const M = range(33, (j) => { let a = 0; for (let i = 0; i < 64; i++) a += s.F[j * 64 + i] / 64; return [a, j / 32]; }), U = g.plot(D, { x: [0, 1], y: [0, 1], xl: '평균 온도', yl: '높이' }); U.cv([[1, 0], [0, 1]], 'sub', 1.4, [4, 4]); U.cv(M, 's1', 2.4);
    },
    read(s, p) { const q = 10 ** p.r; return [['레일리 수', sig(657.511 * q, 3)], ['누셀 수', fx(s.C.Nu ?? 1, 3)], ['약한 대류의 이론 3 − 2Ra_c/Ra', q > 1 ? fx(3 - 2 / q, 2) : '1 (대류 없음)'], ['가장 빠른 흐름', fx(s.C.um, 1) + ' κ/H']]; } },
  q: [['아래가 더 뜨거우면 언제나 대류가 일어나는가?', '일어나지 않는다. 온도 차이가 작으면 올라가던 덩어리가 열을 잃고 점성에 붙잡혀 멈춘다. 레일리 수가 임계값을 넘어야 부력이 이긴다.'], ['강한 대류에서 평균 온도는 높이에 따라 어떻게 변하는가?', '가운데는 거의 고르게 섞이고, 온도 변화는 위아래 판 근처의 얇은 경계층에 몰린다. 열은 결국 이 얇은 층을 전도로 통과해야 한다.']],
  x: R`## 직관
냄비의 물을 데우면 처음에는 조용하다가 어느 순간 뜨거운 물이 올라오고 찬 물이 내려가는 순환이 생긴다. 아무 방향도 정해 주지 않았는데 일정한 크기의 무늬가 저절로 나타난다.
## 무엇과 무엇의 경쟁인가
높이 $H$, 온도 차이 $\Delta T$인 층에서 부력은 순환을 일으키고 점성 $\nu$와 열 확산 $\kappa$는 막는다. 둘의 비가 레일리 수다.
$$Ra=\frac{g\alpha\,\Delta T\,H^3}{\nu\kappa}$$
프란틀 수 $Pr=\nu/\kappa$는 유체의 종류로 정해진다(공기 약 0.7, 물 약 7).
## 부시네스크 방정식
길이를 $H$, 시간을 $H^2/\kappa$로 나누면
$$\frac1{Pr}\left(\frac{\partial\mathbf u}{\partial t}+\mathbf u\cdot\nabla\mathbf u\right)=-\nabla p+Ra\,\theta\,\hat{\mathbf z}+\nabla^2\mathbf u$$
$$\frac{\partial\theta}{\partial t}+\mathbf u\cdot\nabla\theta=w+\nabla^2\theta$$
이다. $\theta$는 온도가 전도만 있을 때의 분포에서 벗어난 정도다.
## 선형 안정성
$\theta,w\propto\sin(\pi z)\,e^{ikx+\sigma t}$를 넣고 $\sigma=0$을 요구하면 경계가 미끄러운 경우
$$Ra(k)=\frac{(\pi^2+k^2)^3}{k^2}$$
이다. 가장 작은 값은 $k=\pi/\sqrt2$에서 $Ra_c=\dfrac{27\pi^4}4\approx657.5$다. 이것이 무늬의 크기를 정한다. 유체가 판에 붙어 있으면 $Ra_c\approx1708$이다.
## 열 수송
누셀 수 $Nu$는 전체 열 흐름을 전도만 있을 때의 값으로 나눈 것이다. 임계값 바로 위에서는
$$Nu\approx1+2\left(1-\frac{Ra_c}{Ra}\right)$$
이다. 온도와 흐름을 세 개의 모드로 줄이면 [[lorenz|로렌츠 방정식]]이 된다.
## 볼 수 있는 곳
지구의 맨틀, 별의 바깥층, 대기의 구름 줄에서 대류 무늬가 나타난다.`,
  lim: '2차원이며 위아래 경계에서 유체가 미끄러진다고 두었다. 실제 3차원 층에서는 육각형 무늬도 나타나고, 얇은 층에서 윗면이 공기와 닿아 있으면 부력보다 표면 장력의 차이(마랑고니 효과)가 무늬를 만들 수 있다. 레일리 수가 매우 크면 난류가 되어 이 격자로는 계산할 수 없다.', next: ['lorenz', 'turbulence'],
  terms: [['레일리 수', 'Rayleigh number', '부력이 점성과 열 확산을 이기는 정도를 나타내는 무차원 수.'], ['프란틀 수', 'Prandtl number', '운동량 확산과 열 확산의 비.'], ['누셀 수', 'Nusselt number', '전체 열 흐름과 전도에 의한 열 흐름의 비.'], ['선형 안정성 분석', 'linear stability analysis', '작은 교란이 자라는지 줄어드는지를 선형화한 방정식으로 판단하는 방법.']],
  how: '가로 4√2, 세로 1인 영역에서 부시네스크 방정식을 64×32 격자의 의사스펙트럼법으로 푼다. 좌우는 이어져 있다. 누셀 수는 매 순간의 부피 평균이라 처음에는 출렁일 수 있다.' },
];
