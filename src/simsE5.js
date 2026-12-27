// E.5(핵융합과 별)의 예측 모드 시뮬레이션
import { pick, rng, f, vec, svg, txt, seg, dot, graph, curve, texSci } from './simkit.js';
import { planck, binding, SUN, lumin, mainSeq, msTemp, starType, survey, fuse } from './physics.js';
const n1 = (v) => v.toFixed(1), near = (v, r = 0.03) => Math.abs(v) * r, dg = (v) => (v < 10 ? 2 : v < 100 ? 1 : 0), clamp = (v) => Math.min(1, Math.max(0, v));
const NU = { 'H-1': [1, 1, 1.007825], 'H-2': [1, 2, 2.014102], 'H-3': [1, 3, 3.016049], 'He-3': [2, 3, 3.016029], 'He-4': [2, 4, 4.002603], n: [0, 1, 1.008665] };
const RF = [['H-2', 'H-3', 'He-4', 'n'], ['H-2', 'H-2', 'He-3', 'n'], ['H-2', 'H-2', 'H-3', 'H-1'], ['H-2', 'He-3', 'He-4', 'H-1']], PM = (r) => r.map((n) => NU[n][2]);
const KIND = ['주계열성', '적색 거성', '초거성', '백색 왜성', '어느 무리도 아님'], END = ['백색 왜성', '중성자별', '블랙홀'], fate = (M) => (M < 8 ? 0 : M < 20 ? 1 : 2);
const STAR = [[0.4, 9600], [-0.7, 3100], [0.8, 22000], [-0.2, 4200], [1.4, 4300], [1.7, 3900], [2, 3800], [2.8, 3500], [1.9, 11000], [-2, 15000], [-1.9, 9000]];

export const E5_SIMS = {
  pp: {
    t: '핵융합의 에너지', d: '태양에서는 양성자들이 세 단계로 융합해 헬륨이 된다. 들어가고 나오는 양성자의 수와 에너지를 예측한다. 둘째 조건에서는 두 핵이 바로 융합할 때의 에너지를 질량으로 구한다.',
    modes: [['0', '양성자–양성자 연쇄'], ['1', '두 핵의 융합']], byMode: true, p: {}, pm: { 0: { m: ['융합한 수소', 'kg', 1, 20, 1] } },
    fresh: (m) => (m === '1' ? { i: rng(0, RF.length - 1) } : { m: rng(2, 20) }),
    ask(q, m) {
      if (m === '1') { const [a, b, c, d] = RF[q.i], r = fuse(PM([a, b]), PM([c, d])); return [{ l: `잃은 질량 (${a} ${NU[a][2]}, ${b} ${NU[b][2]}, ${c} ${NU[c][2]}, ${d === 'n' ? '중성자' : d} ${NU[d][2]} u)`, u: 'u', n: 5, v: r.d, tol: 0.00004, s: `$${NU[a][2]}+${NU[b][2]}-${NU[c][2]}-${NU[d][2]}$` }, { l: '나오는 에너지', u: 'MeV', n: 2, v: r.Q, tol: 0.05, s: `$${f(r.d, 5)}\\times931.5$` }, { l: '운동 에너지를 더 많이 가져가는 것은', o: ['가벼운 생성물', '무거운 생성물', '똑같이 나눈다'], v: '가벼운 생성물', s: '두 생성물의 운동량은 크기가 같고 $E_k=\\dfrac{p^2}{2m}$이다.' }, { l: '온도가 높아야 하는 까닭은', o: ['전기적으로 밀어도 가까이 다가가야 해서', '중성자를 늦추어야 해서', '중력을 이겨야 해서'], v: '전기적으로 밀어도 가까이 다가가야 해서', s: '강한 핵력은 약 $10^{-15}\\,\\mathrm m$ 안에서만 작용한다.' }]; }
      const E = q.m * 6.4e14; return [{ l: '연쇄가 한 번 끝날 때까지 들어가는 양성자', u: '개', n: 0, v: 6, tol: 0.1, s: '1단계에 2개씩 두 번, 2단계에 1개씩 두 번이다.' }, { l: '되돌아 나온 것을 뺀 양성자', u: '개', n: 0, v: 4, tol: 0.1, s: '3단계에서 2개가 되돌아 나온다. $6-2=4$' }, { l: '헬륨 핵 하나마다 나오는 에너지 (1단계 1.4, 2단계 5.5, 3단계 12.9 MeV)', u: 'MeV', n: 1, v: 26.7, tol: 0.11, s: '$2\\times1.4+2\\times5.5+12.9$' }, { l: '가장 느린 단계는', o: ['1단계', '2단계', '3단계'], v: '1단계', s: '두 양성자가 붙어 있는 짧은 동안 하나가 중성자로 바뀌어야 한다. 양성자 하나가 평균 수십억 년을 기다린다.' }, { l: `수소 ${q.m} kg에서 나오는 에너지`, u: '×10¹⁵ J', n: 1, v: E / 1e15, tol: Math.max(0.06, E / 1e15 * 0.03), s: `질량의 0.71%가 에너지로 바뀐다. $${q.m}\\times7.1\\times10^{-3}\\times(3\\times10^8)^2$` }];
    },
    before: (q, W, w, m) => (m === '1' ? fuFig(q.i, 0, w, false) : ppFig(0, w)), dur: (q, m) => (m === '1' ? 4 : 6), draw: (q, t, W, T, m, w) => (m === '1' ? fuFig(q.i, t / T, w, true) : ppFig(t / T, w)),
    see: '빨강이 양성자, 회색이 중성자다. 생성물이 반응물보다 단단히 묶여 있어 그 차이만큼 에너지가 나온다. 양성자–양성자 연쇄에서는 양성자 여섯 개가 들어가 헬륨 핵 하나와 양성자 두 개가 나온다.',
  },
  hrd: {
    t: 'HR도에서 별의 자리', d: '별의 반지름과 표면 온도를 보고 광도와 별의 종류를 예측한다. 반지름은 태양 반지름을 1로 놓은 상용로그 값이다(0이면 태양과 같고 1이면 10배).',
    p: { r: ['반지름의 로그 log(R / R☉)', '', -2.2, 3, 0.1], T: ['표면 온도', 'K', 2600, 30000, 100] },
    fresh: () => { const [r, T] = pick(STAR); return { r, T }; },
    ask({ r, T }) { const R = 10 ** r, y = Math.log10(lumin(R, T)), k = starType(R, T), g = (T / SUN.T) ** 4; return [{ l: '광도의 로그 log(L / L☉)', u: '', n: 1, v: y, tol: 0.09, s: `$2\\times(${f(r, 1)})+4\\log\\dfrac{${T}}{5800}$` }, { l: '이 별은', o: KIND, v: KIND[k], s: ['주계열 띠 위에 있다.', '온도가 낮은데 밝다. 주계열의 오른쪽 위다.', '맨 위에 있다. 아주 크고 밝다.', '뜨거운데 어둡다. 왼쪽 아래에 있고 아주 작다.', '별이 거의 없는 자리다.'][k] }, { l: '표면 1 m²가 내보내는 일률은 태양의', u: '배', n: dg(g), v: g, tol: Math.max(0.006, near(g)), s: `$\\left(\\dfrac{${T}}{5800}\\right)^4$. 반지름과 관계없다.` }, { l: '온도는 그대로이고 반지름이 2배이면 광도는', o: ['2배', '4배', '16배'], v: '4배', s: '$L\\propto R^2T^4$' }]; },
    before: (q, W, w) => hrFig(q, 0, w, false), dur: () => 4, draw: (q, t, W, T, m, w) => hrFig(q, t / T, w, true),
    see: '점은 태양에서 출발해 먼저 반지름을 그대로 두고 온도만 바꾼다. 이때 반지름이 같은 직선을 따라간다. 그다음 온도를 그대로 두고 반지름을 바꾸면 위아래로 움직인다. 점선은 반지름이 같은 별들의 선이다.',
  },
  evolve: {
    t: '질량이 정하는 별의 일생', d: '처음 질량만 보고 주계열에서의 광도와 수명, 마지막에 남는 천체를 예측한다. 질량–광도 관계는 모든 질량에서 M의 3.5제곱으로 놓는다.',
    p: { M: ['처음 질량', 'M☉', 0.5, 40, 0.5] }, fresh: () => ({ M: pick([0.5, 1.5, 2, 2.5, 3, 10, 12, 14, 25, 30, 40]) }),
    ask({ M }) { const L = M ** 3.5, t = 1e4 * M ** -2.5, k = fate(M), P = ['전자 축퇴압', '중성자 축퇴압', '견디는 것이 없다']; return [{ l: '주계열에서의 광도 (태양 = 1)', u: '', n: dg(L), v: L, tol: Math.max(0.006, near(L)), s: `$${M}^{3.5}$` }, { l: '주계열에 머무는 시간 (태양 = 10 000)', u: '백만 년', n: t < 10 ? 1 : 0, v: t, tol: Math.max(0.06, near(t)), s: `$10\\,000\\times${M}^{-2.5}$. 연료는 M에, 쓰는 빠르기는 $M^{3.5}$에 비례한다.` }, { l: '주계열을 떠나면', o: ['적색 거성', '적색 초거성'], v: M < 8 ? '적색 거성' : '적색 초거성', s: M < 8 ? '바깥층이 부풀고 식는다.' : '광도가 이미 커서 초거성의 자리로 간다.' }, { l: '마지막에 남는 것은', o: END, v: END[k], s: ['남은 중심핵이 1.4 M☉(찬드라세카르 한계)보다 작다.', '중심핵이 1.4 M☉를 넘지만 오펜하이머–볼코프 한계(2~3 M☉)보다는 작다.', '남은 중심핵이 오펜하이머–볼코프 한계(2~3 M☉)를 넘는다.'][k] }, { l: '남은 천체에서 중력을 견디는 것은', o: P, v: P[k], s: ['두 전자가 같은 양자 상태에 있을 수 없다.', '두 중성자가 같은 양자 상태에 있을 수 없다.', '끝까지 수축한다.'][k] }]; },
    before: (q, W, w) => evFig(q.M, 0, w, false), dur: () => 6, draw: (q, t, W, T, m, w) => evFig(q.M, t / T, w, true),
    see: '여기서는 처음 질량 8 M☉와 20 M☉를 경계로 놓았다. 실제 경계는 이론마다 조금씩 다르고, 교과서는 4 M☉를 기준으로 진화의 길을 나눈다. HR도의 길은 모양만 보인 것이다.',
  },
  plx: {
    t: '별의 시차', d: '지구가 공전하는 동안 가까운 별이 먼 별들 사이에서 움직여 보인다. 시차 각으로 거리를 예측한다. 그림의 거리와 각은 크게 과장했다.',
    p: { p: ['시차 각', '초각', 0.02, 0.8, 0.01] }, fresh: () => ({ p: pick([0.05, 0.08, 0.1, 0.13, 0.2, 0.25, 0.29, 0.38, 0.5, 0.75]) }),
    ask({ p }) { const d = 1 / p; return [{ l: '별까지의 거리', u: 'pc', n: 1, v: d, tol: Math.max(0.06, near(d, 0.02)), s: `$\\dfrac1{${f(p, 2)}}$` }, { l: '별까지의 거리', u: '광년', n: 1, v: d * 3.26, tol: Math.max(0.1, near(d * 3.26, 0.02)), s: `$${f(d, 2)}\\times3.26$` }, { l: '여섯 달 사이에 별이 움직인 전체 각', u: '초각', n: 2, v: 2 * p, tol: 0.006, s: '시차 각은 전체 각의 절반이다.' }, { l: '거리가 2배인 별의 시차 각', u: '초각', n: 3, v: p / 2, tol: 0.0051, s: '시차 각은 거리에 반비례한다.' }, { l: '광도가 같고 거리가 2배인 별의 겉보기 밝기는', o: ['4분의 1', '절반', '같다'], v: '4분의 1', s: '$b=\\dfrac L{4\\pi d^2}$' }]; },
    before: (q, W, w) => pxFig(q.p, 0, w, false), dur: () => 5, draw: (q, t, W, T, m, w) => pxFig(q.p, t / T, w, true),
    see: '별이 멀수록 두 시선이 나란해져 움직임이 작아진다. 땅에서는 약 0.01초각까지, 가이아 위성은 약 10만 분의 1초각까지 잴 수 있다.',
  },
  starsize: {
    t: '별빛으로 반지름 구하기', d: '시차 각, 겉보기 밝기, 세기가 최대인 파장만으로 별의 거리, 광도, 온도, 반지름을 차례로 구한다.',
    p: { p: ['시차 각', '초각', 0.02, 0.5, 0.01], b: ['겉보기 밝기', '×10⁻⁹ W m⁻²', 0.1, 250, 0.1], l: ['세기가 최대인 파장', 'nm', 280, 900, 10] },
    fresh: () => { for (;;) { const R = pick([0.6, 0.8, 1.2, 1.7, 2.5, 10, 16, 25]), l = R > 5 ? rng(600, 800, 10) : rng(300, 700, 10), p = rng(0.02, 0.5, 0.01), b = +((lumin(R, 2.9e6 / l) * SUN.L) / (4 * Math.PI * (SUN.PC / p) ** 2) * 1e9).toFixed(1); if (b >= 0.8 && b <= 250) return { p, b, l }; } },
    ask(q) { const s = survey(q.p, q.b * 1e-9, q.l); return [{ l: '거리', u: 'pc', n: 1, v: s.d, tol: Math.max(0.06, near(s.d, 0.02)), s: `$\\dfrac1{${f(q.p, 2)}}$` }, { l: '광도 (태양 = 1)', u: '', n: dg(s.L), v: s.L, tol: Math.max(0.006, near(s.L, 0.04)), s: `$d=${texSci(s.d * SUN.PC, 2)}\\,\\mathrm m$, $L=4\\pi d^2b=${texSci(s.W, 2)}\\,\\mathrm W$` }, { l: '표면 온도', u: 'K', n: 0, v: s.T, tol: s.T * 0.012, s: `$\\dfrac{2.9\\times10^{-3}}{${q.l}\\times10^{-9}}$` }, { l: '반지름 (태양 = 1)', u: '', n: dg(s.R), v: s.R, tol: Math.max(0.011, near(s.R, 0.04)), s: `$\\left(\\dfrac{5800}{${f(s.T, 0)}}\\right)^2\\sqrt{${f(s.L, dg(s.L))}}$` }]; },
    before: (q, W, w) => szFig(q, 0, w, false), dur: () => 4, draw: (q, t, W, T, m, w) => szFig(q, t / T, w, true),
    see: '아래 두 원은 태양과 이 별을 같은 축척으로 그린 것이다. 거리나 밝기를 바꾸면 광도가, 파장을 바꾸면 온도가 달라져 반지름이 바뀐다.',
  },
};

function nuc(x, y, [Z, A], r = 7) { const P = A === 1 ? [[0, 0]] : A === 2 ? [[-0.8, 0], [0.8, 0]] : A === 3 ? [[-0.85, 0.5], [0.85, 0.5], [0, -0.95]] : [[-0.85, 0], [0.85, 0], [0, -1.15], [0, 1.15]], o = A === 4 ? [1, 1, 0, 0] : P.map((_, i) => (i < Z ? 1 : 0)); return P.map(([a, b], i) => dot(x + a * r, y + b * r, r, o[i] ? 'tk' : 'nu')).join(''); }
function ppFig(k, w) {
  const h = 340, X = [0.07, 0.31, 0.57, 0.8].map((v) => v * w), Y = [82, 212], M = 147, a = clamp(k / 0.3), b = clamp((k - 0.32) / 0.28), c = clamp((k - 0.62) / 0.33), g = [], E = 2.8 * a + 11 * b + 12.9 * c, ar = (x1, y1, x2, y2, s) => vec(x1, y1, (x2 - x1) * s, (y2 - y1) * s, '', 'ar');
  Y.forEach((y, i) => { const o = i ? 1 : -1; g.push(dot(X[0], y - 12, 7, 'tk'), dot(X[0], y + 12, 7, 'tk'), dot(X[1], y + o * 32, 7, 'tk'), ar(X[0] + 14, y, X[1] - 20, y, a)); if (a > 0.6) g.push(txt((X[0] + X[1]) / 2, y - 9, 'e⁺, ν')); if (a >= 1) g.push(nuc(X[1], y, [1, 2]), txt(X[1] + 13, y + o * 32 + 4, 'H-1', 'start'), ar(X[1] + 20, y, X[2] - 20, y, b)); if (a >= 1 && b > 0.6) g.push(txt((X[1] + X[2]) / 2, y - 9, 'γ')); if (a >= 1) g.push(txt(X[1], y - o * 24 + 4, 'H-2')); if (b >= 1) g.push(nuc(X[2], y, [2, 3]), txt(X[2], y + (i ? 30 : -22), 'He-3'), ar(X[2] + 15, y - o * 10, X[3] - 20, M + o * 12, c)); });
  if (c >= 1) g.push(nuc(X[3], M, [2, 4]), txt(X[3], M + 36, 'He-4'), vec(X[3] + 14, M - 12, 16, -22, '', 'ar'), vec(X[3] + 14, M + 12, 16, 22, '', 'ar'), dot(X[3] + 38, M - 44, 7, 'tk'), dot(X[3] + 38, M + 44, 7, 'tk'));
  const B = w - 32; return svg(w, h, '양성자–양성자 연쇄', [['1단계', (X[0] + X[1]) / 2], ['2단계', (X[1] + X[2]) / 2], ['3단계', (X[2] + X[3]) / 2]].map(([t, x]) => txt(x, 18, t)).join('') + g.join('') + `<rect class="bx" x="16" y="296" width="${n1(B)}" height="20"/>` + (E > 0 ? `<rect class="pos" x="16" y="296" width="${n1((B * E) / 26.7)}" height="20"/>` : '') + txt(16, 286, k > 0 ? `나온 에너지 ${f(E, 1)} MeV` : '나온 에너지', 'start'));
}
function fuFig(i, k, w, show) {
  const h = 330, r = RF[i], N = r.map((n) => NU[n]), c = [w / 2, 74], a = clamp(k / 0.4), b = clamp((k - 0.5) / 0.5), D = Math.min(150, w / 2 - 36), g = [], x = 14 + (1 - a) * (D - 14), nm = (n) => (n === 'n' ? '중성자' : n);
  if (!show || b === 0) { g.push(nuc(c[0] - x, c[1], N[0], 10), nuc(c[0] + x, c[1], N[1], 10)); if (a < 0.8) g.push(vec(c[0] - x + 26, c[1], 34 * Math.min(1, (x - 14) / 60), 0, '', 'ar'), vec(c[0] + x - 26, c[1], -34 * Math.min(1, (x - 14) / 60), 0, '', 'ar'), txt(c[0] - x, c[1] + 42, r[0]), txt(c[0] + x, c[1] + 42, r[1])); }
  else { const v = b * D, m = N[3][1] / N[2][1]; g.push(nuc(c[0] - v * m, c[1], N[2], 10), nuc(c[0] + v, c[1], N[3], 10), txt(c[0] - v * m, c[1] + 42, r[2]), b > 0.3 ? txt(c[0] + v, c[1] + 42, nm(r[3])) : ''); }
  const B = (w - 160) / 7.5, bars = r.filter((n, j) => n !== 'n' && r.indexOf(n) === j).map((n) => [n, binding(NU[n][0], NU[n][1], NU[n][2]).e, r.indexOf(n) > 1]);
  return svg(w, h, '두 핵의 융합', g.join('') + (show ? bars.map(([n, v, p], j) => { const y = 172 + j * 32, W = Math.max(0, v) * B * (p ? clamp(b * 1.5) : 1); return txt(66, y + 15, n, 'end') + (W > 0.5 ? `<rect class="${p ? 'pos' : 'neg'}" x="74" y="${y}" width="${n1(W)}" height="20"/>` : '') + (!p || b > 0.7 ? txt(80 + W, y + 15, `${f(Math.max(0, v), 2)} MeV`, 'start') : ''); }).join('') + txt(74, 172 + bars.length * 32 + 14, '핵자당 결합 에너지', 'start') : txt(w / 2, 200, `${r[0]} + ${r[1]} → ${r[2]} + ${nm(r[3])}`)));
}
/** HR도의 축과 무리. y는 log L에 5를 더한 값이라 0에서 시작한다 */
function hr(w, h, top = 14) {
  const lab = (n) => [Math.log10(n), n >= 1e4 ? `${n / 1000} 000` : String(n)], g = graph([44, top, w - 14, h - 44], [4.65, 3.38], [0, 11.6], '표면 온도 / K', '', [40000, 20000, 10000, 5000, 2500].map(lab), [[1, '10⁻⁴'], [3, '10⁻²'], [5, '1'], [7, '10²'], [9, '10⁴'], [11, '10⁶']]), u = (g.X(3.38) - g.X(4.65)) / 1.27, v = (g.Y(0) - g.Y(11.6)) / 11.6;
  const el = (x, y, a, b, t, r = 0, dy = 4) => `<ellipse class="gh" cx="${n1(g.X(x))}" cy="${n1(g.Y(y + 5))}" rx="${n1(a * u)}" ry="${n1(b * v)}" transform="rotate(${r} ${n1(g.X(x))} ${n1(g.Y(y + 5))})"/>` + txt(g.X(x), g.Y(y + 5) + dy, t);
  const rad = [-2, -1, 0, 1, 2, 3].map((r) => { const y = (x) => 2 * r + 4 * (x - 3.7634) + 5, lo = Math.max(3.38, 3.7634 + (-5 - 2 * r) / 4), hi = Math.min(4.65, 3.7634 + (6.6 - 2 * r) / 4); return g.c([[lo, y(lo)], [hi, y(hi)]], 'gha') + txt(g.X(lo) - (lo > 3.38 ? -4 : 3), g.Y(y(lo)) - (lo > 3.38 ? 8 : 7), r === 0 ? '1 R☉' : r > 0 ? `${10 ** r} R☉` : `${10 ** r}`, lo > 3.38 ? 'start' : 'end'); }).join('');
  return { ...g, s: g.s + rad + g.c(curve((x) => mainSeq(x) + 5, 3.38, 4.6, 60), 'cv').replace('<path', '<path style="stroke-width:15;opacity:.26;stroke-linecap:round"') + el(3.63, 2.1, 0.075, 1.25, '적색 거성', 0, -1.25 * v - 7) + el(3.93, 5.35, 0.42, 0.95, '초거성', 0, -8) + el(4.12, -2.75, 0.2, 0.7, '백색 왜성', 14) + txt(g.X(4.28), g.Y(mainSeq(4.28) + 5) + 34, '주계열', 'end'), t: txt(48, top + 2, 'L / L☉', 'start') };
}
function hrFig(q, k, w, show) {
  const h = 420, g = hr(w, h), x = Math.log10(q.T), R = 10 ** q.r, y = Math.log10(lumin(R, q.T)), x0 = Math.log10(SUN.T), a = clamp(k / 0.45), b = clamp((k - 0.5) / 0.4), x1 = x0 + (x - x0) * a, y1 = 4 * (x1 - x0), y2 = y1 + 2 * q.r * b;
  return svg(w, h, 'HR도', g.s + g.t + dot(g.X(x0), g.Y(5), 5, 'pt') + txt(g.X(x0) + 9, g.Y(5) + 14, '태양', 'start') + (show ? g.c([[x0, 5], [x1, y1 + 5]], 'c3') + (b > 0 ? g.c([[x1, y1 + 5], [x1, y2 + 5]], 'c3') : '') + dot(g.X(x1), g.Y(y2 + 5), 7, 'dt') : ''));
}
function evFig(M, k, w, show) {
  const h = 480, g = hr(w, 420), y0 = 3.5 * Math.log10(M), x0 = Math.min(4.6, msTemp(y0)), z = fate(M), yS = Math.max(y0 + 0.2, 4.9), S = z ? ['주계열성', '적색 초거성', '초신성', END[z]] : ['주계열성', '적색 거성', '행성상 성운', '백색 왜성'];
  const P = z ? [[x0, y0], [3.55, yS]] : [[x0, y0], [3.7, Math.max(y0, 0.4)], [3.57, 3], [3.68, 1.9], [3.54, 3.5], [4, 3.8], [4.5, 3.4], [4.56, 1.5], [4.3, -1.6], [3.95, -3.1]], cut = z ? [0, 1] : [0, 2, 6, 9];
  const kk = clamp((k - 0.18) / 0.72), st = k < 0.18 ? 0 : z ? (kk < 0.55 ? 1 : kk < 0.8 ? 2 : 3) : kk * 3 < 1.2 ? 1 : kk * 3 < 2 ? 2 : 3, u = z ? clamp(kk / 0.5) : (kk < 0.4 ? (kk / 0.4) * 4 : kk < 0.667 ? 4 + ((kk - 0.4) / 0.267) * 2 : 6 + ((kk - 0.667) / 0.333) * 3), i = Math.min(P.length - 2, Math.floor(u)), t = u - i, now = [P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t], tr = [...P.slice(0, i + 1), now].map(([a, b]) => [a, b + 5]), X = g.X(now[0]), Y = g.Y(now[1] + 5), bw = (w - 32) / 4;
  const boom = z && st >= 2 ? Array.from({ length: 12 }, (_, j) => { const a = (j * Math.PI) / 6, r = 10 + 26 * clamp((kk - 0.55) / 0.25); return seg(X + 8 * Math.cos(a), Y + 8 * Math.sin(a), X + r * Math.cos(a), Y + r * Math.sin(a), 'fr'); }).join('') : '';
  return svg(w, h, '별의 일생', g.s + g.t + (show ? g.c(tr, 'c3') + (z && st === 3 ? dot(X, Y, 5, z === 2 ? 'dark' : 'pt') : dot(X, Y, 7, 'dt')) + boom : dot(g.X(3.7634), g.Y(5), 5, 'pt') + txt(g.X(3.7634) + 9, g.Y(5) + 14, '태양', 'start')) + (show ? S.map((s, j) => `<rect class="${j === st ? 'neg' : 'bx'}" x="${n1(16 + j * bw)}" y="438" width="${n1(bw - 4)}" height="30" rx="4"/>` + (j <= st ? txt(16 + j * bw + (bw - 4) / 2, 458, s) : '')).join('') : ''));
}
function pxFig(p, k, w, show) {
  const h = 370, cx = w / 2, cy = 310, rx = 48, ry = 13, D = 74 + ((Math.log10(1 / p) - 0.1) / 1.6) * 130, ys = cy - D, yb = 26, a = Math.PI * (show ? clamp(k / 0.85) : 0), E = (a) => [cx + rx * Math.cos(a), cy + ry * Math.sin(a)], im = ([x, y]) => x + ((cx - x) * (y - yb)) / (y - ys), e = E(a), I = im(e), e0 = E(0), I0 = im(e0), done = show && k > 0.86;
  const bg = [0.05, 0.14, 0.27, 0.36, 0.63, 0.71, 0.86, 0.95].map((v, i) => dot(v * w, yb - 9 + ((i * 7) % 5) * 4, 2.6, 'nu')).join('');
  return svg(w, h, '별의 시차', bg + `<ellipse class="axl" cx="${n1(cx)}" cy="${cy}" rx="${rx}" ry="${ry}"/>` + dot(cx, cy, 8, 'tk') + txt(cx, cy + 34, '태양') + dot(cx, ys, 6, 'fd') + `<circle class="tk" cx="${n1(cx)}" cy="${n1(ys)}" r="6"/>` + txt(cx + 12, ys + 5, '가까운 별', 'start') + dot(e[0], e[1], 6, 'med') + txt(e0[0] + 12, cy + 5, '1월', 'start') + (done ? txt(cx - rx - 12, cy + 5, '7월', 'end') + dot(e0[0], e0[1], 6, 'med') : '') + (show ? seg(e0[0], e0[1], I0, yb, 'gh') + dot(I0, yb, 4.5, 'pt') + seg(e[0], e[1], I, yb, 'c3') + dot(I, yb, 5.5, 'pt') : '') + (done ? seg(cx, cy - 8, cx, ys + 6, 'gha') + txt(cx - 9 - D * 0.02, ys + Math.min(64, D * 0.5), 'p', 'end') + seg(I0, yb + 14, I, yb + 14, 'ar') + txt(cx, 366, `움직인 전체 각 ${f(2 * p, 2)}초각`) : ''));
}
function szFig(q, k, w, show) {
  const h = 370, s = survey(q.p, q.b * 1e-9, q.l), a = clamp(k / 0.45), b = clamp((k - 0.5) / 0.4), pk = planck(q.l, s.T), g = graph([30, 18, w - 14, 156], [0, 2000], [0, 1.12], '파장 / nm', '', [500, 1000, 1500, 2000], []), c = 278, max = Math.max(1, s.R), U = Math.min(70, w * 0.19) / max, x1 = w * 0.24, x2 = w * 0.66;
  return svg(w, h, '별빛으로 구하는 반지름', g.s + txt(38, 22, '세기', 'start') + (show ? g.c(curve((l) => planck(Math.max(60, l), s.T) / pk, 60, 60 + 1940 * Math.max(0.01, a), 160)) : '') + g.c([[q.l, 0], [q.l, 1.06]], 'c2') + txt(g.X(q.l) + 6, 32, `${q.l} nm`, 'start') + (show ? dot(x1, c, Math.max(1.5, U), 'pol2') + txt(x1, 366, '태양') + (b > 0 ? dot(x2, c, Math.max(1.5, U * s.R * b), 'tk') + txt(x2, 366, b >= 1 ? `이 별: ${f(s.R, dg(s.R))}배, ${f(s.T, 0)} K` : '이 별') : '') : ''));
}
