// E.1(원자의 구조)의 예측 모드 시뮬레이션
import { pick, rng, f, vec, svg, txt, seg, dot, sci } from './simkit.js';
import { scatter, hyd, jump } from './physics.js';
const n1 = (v) => v.toFixed(1);
const NUC = [['H', 1, 1], ['H', 1, 3], ['He', 2, 4], ['Li', 3, 7], ['C', 6, 12], ['C', 6, 14], ['O', 8, 17], ['Na', 11, 23], ['Mg', 12, 25], ['Al', 13, 27], ['S', 16, 34], ['Cl', 17, 37], ['K', 19, 40], ['Ca', 20, 44]], ION = { H: [0, 1], He: [0, 2], Li: [0, 1], C: [0], O: [0, -2], Na: [0, 1], Mg: [0, 2], Al: [0, 3], S: [0, -2], Cl: [0, -1], K: [0, 1], Ca: [0, 2] };
const color = (l) => (l < 380 ? '자외선' : l > 750 ? '적외선' : l < 450 ? '보라' : l < 495 ? '파랑' : l < 570 ? '초록' : l < 590 ? '노랑' : l < 620 ? '주황' : '빨강');

export const E1_SIMS = {
  nuclide: {
    t: '원자핵의 표기 읽기', d: '기호를 보고 양성자, 중성자, 전자의 수를 예측한다. 새 값을 누르면 다른 핵이 나온다.', p: {},
    fresh: () => { const [s, z, a] = pick(NUC); return { s, z, a, c: pick(ION[s]) }; },
    ask(q) { const O = ['원소가 바뀐다', '동위 원소가 된다', '이온이 된다']; return [{ l: '양성자', u: '개', n: 0, v: q.z, tol: 0.1, s: `아래쪽 수 $Z=${q.z}$` }, { l: '중성자', u: '개', n: 0, v: q.a - q.z, tol: 0.1, s: `$N=A-Z=${q.a}-${q.z}$` }, { l: '전자', u: '개', n: 0, v: q.z - q.c, tol: 0.1, s: q.c ? `전하가 ${q.c > 0 ? '+' : '−'}${Math.abs(q.c)}이므로 전자가 양성자보다 ${Math.abs(q.c)}개 ${q.c > 0 ? '적다' : '많다'}.` : '중성 원자는 전자와 양성자의 수가 같다.' }, { l: '양성자를 하나 더하면', o: O, v: O[0], s: '원소는 양성자수가 정한다.' }, { l: '중성자를 하나 더하면', o: O, v: O[1], s: '양성자수가 같고 중성자수가 다르다.' }]; },
    before: (q, W, w) => nucFig(q, 0, w, false), dur: () => 2, draw: (q, t, W, T, m, w) => nucFig(q, t / T, w, true),
    see: '빨강이 양성자, 회색이 중성자다. 그림의 핵은 원자보다 훨씬 크게 그렸다. 실제 비율이라면 핵은 보이지 않는다.',
  },
  gmr: {
    t: '알파 입자의 산란', d: '알파 입자가 멈춰 있는 핵 쪽으로 날아간다. 정면으로 갈 때의 최근접 거리와, 빗겨 갈 때 휘는 각을 예측한다.',
    p: { E: ['알파 입자의 에너지', 'MeV', 2, 10, 0.5], Z: ['표적의 양성자수', '', 10, 92, 1], b: ['빗겨 난 거리', 'fm', 0, 100, 2] },
    fresh: () => ({ E: rng(3, 9, 0.5), Z: pick([13, 29, 47, 79, 79, 83]), b: rng(4, 60, 2) }),
    ask(q) { const s = scatter(q.E, q.Z, q.b); return [{ l: '정면으로 갈 때의 최근접 거리', u: 'fm', n: 1, v: s.d, tol: Math.max(0.3, s.d * 0.015), s: `$r_c=\\dfrac{2kZe^2}{E_\\alpha}=\\dfrac{2\\times8.99\\times10^9\\times${q.Z}\\times(1.6\\times10^{-19})^2}{${f(q.E)}\\times10^6\\times1.6\\times10^{-19}}$` }, { l: '빗겨 갈 때 휘는 각', u: '°', n: 0, v: (s.phi * 180) / Math.PI, tol: 12, s: `어림으로 충분하다. 자세한 식은 $\\tan\\dfrac\\varphi2=\\dfrac{r_c}{2b}$다(시험 범위 밖). 가장 가까울 때 ${f(s.rmin)} fm다.` }, { l: '에너지를 두 배로 하면 최근접 거리는', o: ['절반이 된다', '그대로다', '두 배가 된다'], v: '절반이 된다', s: '$r_c$는 에너지에 반비례한다.' }, { l: '빗겨 난 거리가 커지면 휘는 각은', o: ['커진다', '그대로다', '작아진다'], v: '작아진다', s: '핵에서 멀리 지나가면 전기력이 작다. 핵이 아주 작으므로 대부분은 멀리 지나간다.' }]; },
    before: (q, W, w) => gmrFig(q, 0, w, false), dur: () => 4, draw: (q, t, W, T, m, w) => gmrFig(q, t / T, w, true),
    see: '회색 길은 같은 에너지로 빗겨 난 거리만 다른 알파 입자들이다. 원자의 반지름은 이 그림의 폭보다 수백 배 크다. 그래서 거의 모든 입자가 휘지 않고 지나간다.',
  },
  nucr: {
    t: '핵의 반지름과 밀도', d: '핵자수로 핵의 반지름을 예측하고, 밀도가 어떻게 되는지 고른다.',
    p: { A: ['핵자수', '', 4, 240, 1] }, fresh: () => ({ A: rng(4, 240, 1) }),
    ask(q) { const R = 1.2 * q.A ** (1 / 3), r = (q.A * 1.661e-27) / ((4 / 3) * Math.PI * (R * 1e-15) ** 3), O = ['2배', '4배', '8배']; return [{ l: '핵의 반지름', u: 'fm', n: 1, v: R, tol: 0.1, s: `$R=R_0A^{1/3}=1.2\\times${q.A}^{1/3}$` }, { l: '핵의 밀도', u: '×10¹⁷ kg m⁻³', n: 1, v: r / 1e17, tol: 0.11, s: '$\\rho=\\dfrac{3u}{4\\pi R_0^3}$. 핵자수가 상쇄되어 모든 핵이 같다.' }, { l: '반지름이 두 배가 되려면 핵자수는', o: O, v: O[2], s: '핵자수는 부피, 곧 반지름의 세제곱에 비례한다.' }, { l: '핵자수가 늘면 밀도는', o: ['커진다', '그대로다', '작아진다'], v: '그대로다', s: '핵자가 언제나 같은 간격으로 쌓인다.' }]; },
    before: (q, W, w) => nrFig(q, 0, w, false), dur: () => 2, draw: (q, t, W, T, m, w) => nrFig(q, t / T, w, true),
    see: '곡선이 처음에는 가파르다가 완만해진다. 우라늄의 핵자수는 헬륨의 60배지만 반지름은 4배가 안 된다.',
  },
  levels: {
    t: '에너지 준위와 광자', d: '원자가 두 준위 사이를 옮겨 간다. 광자의 에너지와 파장, 스펙트럼의 영역을 예측한다.',
    modes: [['0', '방출'], ['1', '흡수']], byMode: true,
    p: { a: ['높은 준위의 에너지', 'eV', -4, -0.5, 0.05], b: ['낮은 준위의 에너지', 'eV', -14, -4.2, 0.1] },
    fresh: () => { const b = rng(-10, -4.2, 0.1); return { b, a: Math.max(-4, Math.min(-0.5, +(b + rng(1.7, 3.6, 0.05)).toFixed(2))) }; },
    ask(q, m) { const j = jump(q.a, q.b), O = ['자외선', '가시광선', '적외선'], k = j.lam < 380 ? 0 : j.lam > 750 ? 2 : 1; return [{ l: '광자의 에너지', u: 'eV', n: 2, v: j.E, tol: 0.011, s: `$${f(q.a, 2)}-(${f(q.b, 2)})$. 두 준위의 차다.`.replace(/−/g, '-') }, { l: '광자의 파장', u: 'nm', n: 0, v: j.lam, tol: Math.max(1, j.lam * 0.006), s: `$\\lambda=\\dfrac{hc}E=\\dfrac{1.24\\times10^{-6}}{${f(j.E, 2)}}$` }, { l: '스펙트럼의 영역', o: O, v: O[k], s: `가시광선은 대략 380~750 nm(3.3~1.7 eV)다.${k === 1 ? ` 이 광자는 ${color(j.lam)}이다.` : ''}` }, { l: '원자의 에너지는', o: ['늘어난다', '줄어든다'], v: m === '1' ? '늘어난다' : '줄어든다', s: m === '1' ? '광자의 에너지를 받는다. 화살표가 위로 향한다.' : '광자가 에너지를 가지고 나간다. 화살표가 아래로 향한다.' }, { l: '두 준위가 더 벌어지면 파장은', o: ['길어진다', '짧아진다'], v: '짧아진다', s: '파장은 에너지의 차에 반비례한다.' }]; },
    before: (q, W, w, m) => levFig(q, 0, w, m, false), dur: () => 3, draw: (q, t, W, T, m, w) => levFig(q, t / T, w, m, true),
    see: '아래 띠는 380~750 nm의 눈금이다. 흡수되는 광자의 에너지는 두 준위의 차와 **꼭** 같아야 한다. 조금만 달라도 그냥 지나간다.',
  },
  bohr: {
    t: '보어 모형의 수소 원자', d: '수소 원자가 높은 준위에서 낮은 준위로 옮겨 간다. 궤도 반지름과 광자의 에너지, 파장을 예측한다.',
    p: { b: ['나중 주양자수', '', 1, 3, 1], d: ['처음 주양자수는 이만큼 크다', '', 1, 4, 1] },
    fresh: () => { const b = pick([1, 1, 2, 2, 2, 3]); return { b, d: pick([1, 2, 3]) }; },
    ask(q0) { const q = up(q0), j = jump(hyd(q.a), hyd(q.b)), S = ['라이먼 계열', '발머 계열', '파셴 계열', '그 밖의 계열']; return [{ l: `n = ${q.a}의 궤도 반지름`, u: '×10⁻¹⁰ m', n: 2, v: 0.529 * q.a ** 2, tol: 0.02 * q.a, s: `$r=a_0n^2=5.29\\times10^{-11}\\times${q.a}^2$` }, { l: '광자의 에너지', u: 'eV', n: 2, v: j.E, tol: 0.011, s: `$13.6\\left(\\dfrac1{${q.b}^2}-\\dfrac1{${q.a}^2}\\right)$` }, { l: '광자의 파장', u: 'nm', n: 0, v: j.lam, tol: Math.max(1, j.lam * 0.012), s: `$\\dfrac{1.24\\times10^{-6}}{${f(j.E, 2)}}$` }, { l: '이 선은', o: S, v: S[Math.min(q.b, 4) - 1], s: `아래 준위가 $n=${q.b}$다.` }, { l: '낮은 준위로 가면 전자의 속력은', o: ['빨라진다', '그대로다', '느려진다'], v: '빨라진다', s: `속력은 $\\dfrac1n$에 비례한다. ${f(q.a / q.b, 2)}배가 된다. 전기력이 세지기 때문이다.` }]; },
    before: (q, W, w) => bohrFig(up(q), 0, w, false), dur: () => 4, draw: (q, t, W, T, m, w) => bohrFig(up(q), t / T, w, true),
    see: '궤도 위의 물결은 전자의 드브로이 파다. $n$번째 궤도에는 파장이 꼭 $n$번 들어간다. 반지름은 $n^2$에 비례하지만 그림에서는 간격을 줄여 그렸다.',
  },
};

const up = (q) => ({ b: q.b, a: q.b + q.d });
function nucFig(q, k, w, show) {
  const h = 300, nar = w < 420, c = [nar ? w - 126 : w / 2, h / 2 + 8], N = q.a - q.z, e = q.z - q.c, g = [], sh = []; let left = e; for (const m of [2, 8, 8, 2, 8]) { if (left <= 0) break; sh.push(Math.min(m, left)); left -= m; }
  const order = Array.from({ length: q.a }, (_, i) => i); let p = 0; const isP = order.map((i) => { const want = Math.round(((i + 1) * q.z) / q.a); if (want > p) { p++; return true; } return false; });
  order.forEach((i) => { const a = i * 2.399963, r = 7.2 * Math.sqrt(i + (q.a > 1 ? 0.4 : 0)); g.push(dot(c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), 6.6, show ? (isP[i] ? 'tk' : 'nu') : 'nu')); });
  sh.forEach((m, s) => { const R = nar ? 58 + s * 19 : 66 + s * 24; if (show) g.push(`<circle class="gh" cx="${c[0]}" cy="${c[1]}" r="${R}"/>`); if (show) for (let i = 0; i < m; i++) { const a = (2 * Math.PI * i) / m + s + k * 1.2; g.push(dot(c[0] + R * Math.cos(a), c[1] + R * Math.sin(a), 5, 'chg')); } });
  const ch = q.c ? (Math.abs(q.c) > 1 ? Math.abs(q.c) : '') + (q.c > 0 ? '+' : '−') : '';
  return svg(w, h, '원자핵의 표기', g.join('') + `<text class="tx nz" x="64" y="66" text-anchor="start">${q.s}</text><text class="tx na" x="60" y="44" text-anchor="end">${q.a}</text><text class="tx na" x="60" y="76" text-anchor="end">${q.z}</text><text class="tx na" x="${q.s.length > 1 ? 104 : 90}" y="44" text-anchor="start">${ch}</text>` + txt(12, h - 10, show ? '빨강: 양성자, 회색: 중성자, 파랑: 전자' : '', 'start'));
}
function gmrFig(q, k, w, show) {
  const h = 320, s = scatter(q.E, q.Z, q.b), span = Math.max(120, s.d * 2.6, q.b * 2.6), S = Math.min(w, h * 1.6) / (span * 2), c = [w * 0.58, h * 0.7], path = (b, kk, cls) => {
    const t = scatter(q.E, q.Z, Math.max(b, 0.01)), P = [], n = 160, far = span * 1.35; let a1 = t.th * 0.99999; const lim = (t.r(0) < far) ? Math.acos(Math.min(1, ((2 * Math.max(b, 0.01) ** 2) / t.d / far + 1) / t.ec)) : 0; a1 = Math.min(a1, lim);
    for (let i = 0; i <= n * kk; i++) { const a = -a1 + (2 * a1 * i) / n, r = t.r(a), rot = Math.PI - t.th; P.push([c[0] + r * Math.cos(rot - a) * S, c[1] - r * Math.sin(rot - a) * S]); }
    return { P, s: P.length > 1 ? `<path class="${cls}" d="M${P.map((p) => p.map(n1).join(' ')).join('L')}"/>` : '' };
  };
  const m = path(q.b, show ? Math.max(0.02, k) : 0.02, 'cv'), e = m.P.at(-1), ghosts = show && k > 0.98 ? [0.35, 0.7, 1.6, 2.6].map((v) => path(q.b * v + 1, 1, 'gha').s).join('') : '';
  return svg(w, h, '알파 입자의 산란', seg(8, c[1], w - 8, c[1], 'gh') + ghosts + m.s + `<circle class="gh" cx="${n1(c[0])}" cy="${c[1]}" r="${n1(s.d * S)}"/>` + dot(c[0], c[1], Math.max(4, 7 * S), 'neg') + dot(c[0], c[1], 3, 'tk') + dot(e[0], e[1], 6, 'med') + (q.b * S > 8 ? seg(20, c[1], 20, c[1] - q.b * S, 'c2') + txt(26, c[1] - (q.b * S) / 2 + 4, 'b', 'start') : '') + txt(c[0], Math.min(h - 6, c[1] + s.d * S + 16), show ? `정면일 때 ${f(s.d)} fm` : '') + (show && k > 0.98 ? txt(12, 18, `휘는 각 ${f((s.phi * 180) / Math.PI, 0)}°, 가장 가까울 때 ${f(s.rmin)} fm`, 'start') : ''));
}
function nrFig(q, k, w, show) {
  const h = 290, L = 46, r = w - 14, b = h - 42, X = (a) => L + (a / 250) * (r - L), Y = (v) => b - (v / 8) * (b - 20), fn = (a) => 1.2 * a ** (1 / 3), P = []; for (let i = 0; i <= 100 * (show ? 1 : 0); i++) P.push(`${n1(X(2.5 * i))} ${n1(Y(fn(2.5 * i)))}`);
  const R = fn(q.A * (show ? k : 1)), m = Math.min(q.A, 238), g = [], cx = w * 0.72, cy = b - 62; for (let i = 0; i < m; i++) { const a = i * 2.399963, d = 3.05 * Math.sqrt(i + 0.4); g.push(dot(cx + d * Math.cos(a), cy + d * Math.sin(a), 3.4, i % 5 < 2 ? 'tk' : 'nu')); }
  return svg(w, h, '핵의 반지름', [0, 50, 100, 150, 200, 250].map((a) => seg(X(a), 20, X(a), b, 'fade0') + txt(X(a), b + 16, String(a))).join('') + [2, 4, 6, 8].map((v) => seg(L, Y(v), r, Y(v), 'fade0') + txt(L - 6, Y(v) + 4, String(v), 'end')).join('') + seg(L, 14, L, b) + seg(L, b, r, b) + txt(L + 6, 24, 'R / fm', 'start') + txt(r, b + 34, '핵자수 A', 'end') + g.join('') + (show ? `<path class="cv" d="M${P.join('L')}"/>` + seg(X(q.A * k), b, X(q.A * k), Y(R), 'gh') + seg(L, Y(R), X(q.A * k), Y(R), 'gh') + dot(X(q.A * k), Y(R), 5, 'pt') : ''));
}
function levFig(q, k, w, m, show) {
  const h = 330, ab = m === '1', j = jump(q.a, q.b), lo = Math.min(q.b - 0.5, -5), Y = (e) => 24 + (e / lo) * 190, x0 = 78, x1 = w * 0.62, xm = (x0 + x1) / 2, ya = Y(q.a), yb = Y(q.b), y = ab ? yb + (ya - yb) * k : ya + (yb - ya) * k, L = (v) => 30 + ((v - 380) / 370) * (w - 60), wave = (x, yy, d) => { let s = `M${n1(x)} ${n1(yy)}`; for (let i = 1; i <= 40; i++) s += `L${n1(x + (d * i * 1.5))} ${n1(yy + 7 * Math.sin((i / 40) * 6 * Math.PI))}`; return `<path class="ar" d="${s}"/>`; };
  return svg(w, h, '에너지 준위', seg(x0, Y(0), x1, Y(0), 'gh') + txt(x0 - 8, Y(0) + 4, '0 eV', 'end') + seg(x0, ya, x1, ya, 'cv') + txt(x0 - 8, ya + 4, f(q.a, 2), 'end') + seg(x0, yb, x1, yb, 'cv') + txt(x0 - 8, yb + 4, f(q.b, 2), 'end') + (show ? vec(xm, ab ? yb : ya, 0, y - (ab ? yb : ya), '', 'c2a') : '') + dot(xm, show ? y : ab ? yb : ya, 6, 'chg') + (show ? (ab ? (k < 0.25 ? wave(x1 + 74 - 60 * k * 4, (ya + yb) / 2, -1) : '') : k > 0.75 ? wave(x1 + 8 + (k - 0.75) * 120, (ya + yb) / 2, 1) : '') : '') + ['#7a3fc4', '#2f5fd0', '#16a0a0', '#3fa548', '#c9b400', '#e08a1e', '#d0432f'].map((c, i, a) => `<rect x="${n1(30 + ((w - 60) * i) / a.length)}" y="250" width="${n1((w - 60) / a.length + 0.6)}" height="26" fill="${c}" opacity="${ab ? 0.75 : 0.16}"/>`).join('') + [400, 500, 600, 700].map((v) => txt(L(v), 292, `${v}`)).join('') + txt(w - 30, 310, '파장 / nm', 'end') + (show && k > 0.9 ? (j.lam >= 380 && j.lam <= 750 ? seg(L(j.lam), 246, L(j.lam), 280, 'axl') + txt(L(j.lam), 242, `${f(j.lam, 0)} nm`) : txt(j.lam < 380 ? 30 : w - 30, 242, `${j.lam < 380 ? '← ' : ''}${f(j.lam, 0)} nm${j.lam > 750 ? ' →' : ''}`, j.lam < 380 ? 'start' : 'end')) : ''));
}
function bohrFig(q, k, w, show) {
  const h = 350, c = [w / 2, h / 2], R = (n) => 24 + (n - 1) * Math.min(22, (h / 2 - 40) / 6), g = [], kk = Math.min(1, Math.max(0, (k - 0.35) / 0.3)), r = R(q.a) + (R(q.b) - R(q.a)) * kk, n = kk < 0.5 ? q.a : q.b, P = []; for (let i = 1; i <= 7; i++) g.push(`<circle class="gh" cx="${c[0]}" cy="${c[1]}" r="${n1(R(i))}"/>` + txt(c[0] + R(i) * 0.707 + 2, c[1] - R(i) * 0.707, i === q.a || i === q.b ? `n=${i}` : '', 'start'));
  const rr = kk === 0 ? R(q.a) : kk === 1 ? R(q.b) : r, a = 4 * Math.PI * k; if (kk === 0 || kk === 1) for (let i = 0; i <= 180; i++) { const u = (2 * Math.PI * i) / 180, d = rr + (show ? 4.5 : 0) * Math.sin(n * u + a * 2); P.push(`${n1(c[0] + d * Math.cos(u))} ${n1(c[1] - d * Math.sin(u))}`); }
  const ph = (k - 0.5) / 0.5, x = c[0] + R(q.b) + 14 + ph * (w / 2 - 30), wv = () => { let s = ''; for (let i = 0; i <= 40; i++) s += `${i ? 'L' : 'M'}${n1(x + i * 1.6 - 32)} ${n1(c[1] + 40 + 8 * Math.sin((i / 40) * 8 * Math.PI))}`; return `<path class="ar" d="${s}"/>`; };
  return svg(w, h, '보어 모형', g.join('') + dot(c[0], c[1], 5, 'tk') + (P.length ? `<path class="c2a" d="M${P.join('L')}"/>` : '') + dot(c[0] + rr * Math.cos(a), c[1] - rr * Math.sin(a), 6, 'chg') + (show && ph > 0 ? wv() : '') + (show && k > 0.9 ? txt(12, h - 10, `광자 ${f(jump(hyd(q.a), hyd(q.b)).E, 2)} eV, ${f(jump(hyd(q.a), hyd(q.b)).lam, 0)} nm`, 'start') : ''));
}
