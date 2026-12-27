// E.4(핵분열)의 예측 모드 시뮬레이션
import { pick, rng, f, vec, svg, txt, seg, dot, graph, curve, sci, texSci } from './simkit.js';
import { headOn, hits, station } from './physics.js';
const n1 = (v) => v.toFixed(1), MN = 1.008665;
const RX = [['U-235', 235, 92, 235.04393, ['Ba-141', 141, 56, 140.914411], ['Kr-92', 92, 36, 91.926156]], ['U-235', 235, 92, 235.04393, ['Xe-140', 140, 54, 139.921646], ['Sr-94', 94, 38, 93.915361]], ['U-235', 235, 92, 235.04393, ['Ba-144', 144, 56, 143.922953], ['Kr-89', 89, 36, 88.917631]], ['U-235', 235, 92, 235.04393, ['Ba-144', 144, 56, 143.922953], ['Kr-90', 90, 36, 89.919517]], ['U-235', 235, 92, 235.04393, ['Sn-132', 132, 50, 131.917816], ['Mo-101', 101, 42, 100.910347]], ['Pu-239', 239, 94, 239.052163, ['Xe-134', 134, 54, 133.905395], ['Zr-103', 103, 40, 102.9272]]];
const rx = (i) => { const [s, A, Z, M, a, b] = RX[i], x = A + 1 - a[1] - b[1], d = M - a[3] - b[3] - (x - 1) * MN; return { s, A, Z, M, a, b, x, d, Q: d * 931.5 }; };
const MOD = [['보통 수소', 1], ['중수소', 2], ['베릴륨', 9], ['탄소(흑연)', 12], ['납', 207]], NU = 2.4;

export const E4_SIMS = {
  fiss: {
    t: '유도 핵분열의 에너지', d: '중성자를 흡수한 핵이 둘로 나뉜다. 나오는 중성자의 수와 에너지를 예측한다. 새 값을 누르면 생성물이 바뀐다.', p: {},
    fresh: () => ({ i: rng(0, RX.length - 1, 1) }),
    ask({ i }) { const r = rx(i); return [{ l: `${r.s} + n → ${r.a[0]} + ${r.b[0]}에서 나오는 중성자`, u: '개', n: 0, v: r.x, tol: 0.1, s: `$${r.A}+1-${r.a[1]}-${r.b[1]}$` }, { l: `잃은 질량 (${r.M}, ${r.a[3]}, ${r.b[3]} u, 중성자 ${MN} u)`, u: 'u', n: 4, v: r.d, tol: 0.0006, s: `중성자는 하나를 흡수하므로 알짜 ${r.x - 1}개다. $${r.M}-${r.a[3]}-${r.b[3]}-${r.x - 1}\\times${MN}$` }, { l: '나오는 에너지', u: 'MeV', n: 0, v: r.Q, tol: 1, s: `$${f(r.d, 4)}\\times931.5$` }, { l: '이 에너지를 가장 많이 가져가는 것은', o: ['중성자', '두 생성물의 운동 에너지', '감마 광자'], v: '두 생성물의 운동 에너지', s: '양전하를 띤 두 핵이 서로 세게 민다. 전체의 약 80%다.' }, { l: '두 생성물은 이어서', o: ['알파 붕괴를 한다', '음의 베타 붕괴를 한다', '안정하다'], v: '음의 베타 붕괴를 한다', s: '같은 양성자수의 안정한 핵보다 중성자가 많다.' }]; },
    before: ({ i }, W, w) => fiFig(i, 0, w, false), dur: () => 4, draw: ({ i }, t, W, T, m, w) => fiFig(i, t / T, w, true),
    see: '아래 막대는 핵자당 결합 에너지다. 두 생성물이 우라늄보다 더 단단히 묶여 있어 그 차만큼 에너지가 나온다. 자유 중성자는 결합 에너지가 0이다.',
  },
  chain: {
    t: '연쇄 반응과 제어봉', d: '핵분열 하나에서 중성자가 평균 2.4개 나온다. 제어봉을 움직이면 다음 핵분열을 일으키는 비율이 바뀐다. 세대가 지나며 핵분열의 수가 어떻게 변하는지 예측한다.',
    p: { a: ['다음 핵분열을 일으키는 중성자의 비율', '%', 30, 55, 0.5], n: ['지난 세대', '세대', 1, 20, 1] },
    fresh: () => ({ a: pick([36, 38, 40, 41, 41.5, 42, 43, 44, 46, 50]), n: pick([4, 5, 6, 8, 10]) }),
    ask(q) { const k = NU * q.a / 100, N = 1000 * k ** q.n, O = ['꺼진다', '일정하다', '커진다'], i = Math.abs(k - 1) < 0.006 ? 1 : k > 1 ? 2 : 0; return [{ l: '핵분열 하나가 일으키는 다음 핵분열의 평균 수', u: '', n: 3, v: k, tol: 0.006, s: `$2.4\\times${f(q.a / 100, 3)}$` }, { l: '원자로의 출력은', o: O, v: O[i], s: `이 수가 ${i === 1 ? '1이다' : i === 2 ? '1보다 크다' : '1보다 작다'}.` }, { l: `처음 세대의 핵분열이 1000번이면 ${q.n}세대 뒤에는`, u: '번', n: 0, v: N, tol: Math.max(1, N * 0.03), s: `$1000\\times${f(k, 3)}^{${q.n}}$` }, { l: '제어봉을 더 깊이 넣으면 이 비율은', o: ['커진다', '작아진다'], v: '작아진다', s: '제어봉이 중성자를 흡수한다.' }, { l: '출력을 일정하게 유지하려면 이 비율은 약', o: ['42%', '50%', '100%'], v: '42%', s: '$\\dfrac1{2.4}=0.417$' }]; },
    before: (q, W, w) => chFig(q, 0, w, false), dur: () => 5, draw: (q, t, W, T, m, w) => chFig(q, t / T, w, true),
    see: '1보다 조금만 커도 몇 세대 만에 출력이 크게 변한다. 실제 원자로에서는 늦게 나오는 중성자가 조금 있어 제어봉을 움직일 시간을 벌어 준다.',
  },
  moder: {
    t: '감속재 고르기', d: '1 MeV의 빠른 중성자가 감속재의 핵과 정면으로 탄성 충돌한다. 한 번에 잃는 에너지와, 0.025 eV까지 줄이는 데 필요한 횟수를 예측한다.',
    modes: MOD.map((m, i) => [String(i), m[0]]), byMode: true, p: {}, fresh: () => ({}),
    ask(q, m) { const [n, M] = MOD[+m], a = headOn(M), h = hits(M, 1e6, 0.025), O = MOD.map((x) => x[0]); return [{ l: '한 번에 잃는 에너지', u: '%', n: 0, v: a * 100, tol: 1.2, s: `$\\dfrac{4mM}{(m+M)^2}=\\dfrac{4\\times${M}}{(1+${M})^2}$` }, { l: '필요한 충돌 횟수', u: '번', n: 0, v: h, tol: Math.max(1.1, h * 0.05), s: M === 1 ? '질량이 거의 같으면 한 번에 멈춘다.' : `$${f(1 - a, 3)}^n=\\dfrac{0.025}{10^6}$, $n=\\dfrac{\\ln(2.5\\times10^{-8})}{\\ln${f(1 - a, 3)}}$` }, { l: '한 번에 에너지를 가장 많이 가져가는 핵은', o: O, v: O[0], s: '질량이 중성자와 가장 비슷하다. 다만 보통 수소는 중성자를 조금 흡수한다.' }, { l: '감속재가 하는 일은', o: ['중성자를 흡수한다', '중성자를 늦춘다', '중성자를 만든다'], v: '중성자를 늦춘다', s: '흡수하는 것은 제어봉이다.' }]; },
    before: (q, W, w, m) => moFig(m, 0, w, false), dur: () => 5, draw: (q, t, W, T, m, w) => moFig(m, t / T, w, true),
    see: '실제 충돌은 대부분 비스듬해서 횟수가 더 많다. 탄소는 약 115번, 물속의 수소는 약 18번이다. 납은 무거워 중성자를 거의 늦추지 못한다.',
  },
  plant: {
    t: '원자력 발전소의 연료', d: 'U-235의 핵분열로 전기를 만든다. 1초의 핵분열 수와 하루에 쓰는 U-235의 질량을 예측한다. 핵분열 하나의 에너지는 200 MeV로 놓는다.',
    p: { P: ['전기 출력', 'MW', 100, 1500, 50], e: ['전체 효율', '%', 20, 45, 1] },
    fresh: () => ({ P: rng(300, 1400, 50), e: rng(28, 40, 1) }),
    ask(q) { const s = station(q.P * 1e6, q.e / 100, 200); return [{ l: '필요한 핵에너지의 일률', u: 'MW', n: 0, v: s.heat / 1e6, tol: s.heat / 1e8, s: `$\\dfrac{${q.P}}{${f(q.e / 100, 2)}}$. 효율로 나눈다.` }, { l: '1초의 핵분열 수', u: '×10¹⁹', n: 1, v: s.n / 1e19, tol: Math.max(0.1, s.n / 1e19 * 0.02), s: `$200\\,\\mathrm{MeV}=3.2\\times10^{-11}\\,\\mathrm J$이므로 $\\dfrac{${texSci(s.heat, 2)}}{3.2\\times10^{-11}}$` }, { l: '하루에 핵분열하는 U-235', u: 'kg', n: 2, v: s.m, tol: Math.max(0.02, s.m * 0.025), s: `$\\dfrac{${texSci(s.n, 2)}\\times86400}{6.02\\times10^{23}}\\times0.235$` }, { l: '나머지 에너지는', o: ['전기로 저장된다', '식히는 물과 공기로 나간다'], v: '식히는 물과 공기로 나간다', s: '열기관이므로 모두 전기로 바꿀 수 없다(열역학 제2법칙).' }]; },
    before: (q, W, w) => plFig(q, 0, w, false), dur: () => 4, draw: (q, t, W, T, m, w) => plFig(q, t / T, w, true),
    see: '화살표의 폭이 에너지의 양이다. 석탄으로 같은 전기를 만들려면 하루에 우라늄의 약 300만 배 질량이 필요하다(석탄 1 kg을 약 27 MJ로 놓았다).',
  },
};

function cluster(x, y, n, r, seed = 0) { const g = [], s = r / Math.sqrt(n); for (let i = 0; i < n; i++) { const a = i * 2.399963 + seed, d = s * Math.sqrt(i + 0.3) * 0.98; g.push(`<circle class="${i % 5 < 2 ? 'tk' : 'nu'}" cx="${n1(x + d * Math.cos(a))}" cy="${n1(y + d * Math.sin(a))}" r="${n1(s * 0.95)}"/>`); } return g.join(''); }
function fiFig(i, k, w, show) {
  const h = 340, r = rx(i), c = [w * 0.46, 100], k1 = Math.min(1, k / 0.25), k2 = Math.max(0, (k - 0.35) / 0.65), sp = k2 * Math.min(120, w * 0.26), wob = k > 0.25 && k <= 0.35 ? 1 + 0.12 * Math.sin((k - 0.25) * 200) : 1, g = [];
  if (!show || k2 === 0) { g.push(cluster(c[0], c[1], 60, 34 * wob), k1 < 1 || !show ? dot(12 + (c[0] - 60) * (show ? k1 : 0), c[1], 4.5, 'nu') + vec(20 + (c[0] - 60) * (show ? k1 : 0), c[1], 28, 0, '', 'ar') : '', txt(c[0], c[1] + 58, show && k1 >= 1 ? `${r.s.split('-')[0]}-${r.A + 1}*` : r.s)); }
  else { const y1 = c[1] - 18 * k2, y2 = c[1] + 18 * k2; g.push(cluster(c[0] - sp, y1, 36, 27), cluster(c[0] + sp, y2, 24, 22, 1), txt(c[0] - sp, y1 + 46, r.a[0]), txt(c[0] + sp, y2 + 42, r.b[0])); for (let j = 0; j < r.x; j++) { const a = -1.9 + j * 1.25 + (j > 1 ? 1.1 : 0), d = 30 + k2 * 70; g.push(dot(c[0] + d * Math.cos(a), c[1] + d * 0.8 * Math.sin(a), 4.5, 'nu')); } }
  const e = (M, Z, A) => ((Z * 1.007825 + (A - Z) * MN - M) * 931.5) / A, bars = [[r.s, e(r.M, r.Z, r.A)], [r.a[0], e(r.a[3], r.a[2], r.a[1])], [r.b[0], e(r.b[3], r.b[2], r.b[1])]], B = (w - 170) / 2.2;
  return svg(w, h, '핵분열', g.join('') + (show ? bars.map(([n, v], j) => { const y = 216 + j * 30, W = (v - 7) * B * Math.min(1, j ? k2 * 1.5 : 1); return txt(70, y + 14, n, 'end') + (W > 0 ? `<rect class="${j ? 'pos' : 'neg'}" x="78" y="${y}" width="${n1(W)}" height="19"/>` : '') + (W > 0 && (k2 > 0.7 || !j) ? txt(84 + W, y + 14, `${f(v, 2)} MeV`, 'start') : ''); }).join('') + txt(78, 322, '핵자당 결합 에너지 (막대는 7 MeV부터)', 'start') : ''));
}
function chFig(q, k, w, show) {
  const h = 370, K = NU * q.a / 100, n = q.n, top = Math.max(1000, 1000 * K ** n) * 1.1, g = graph([58, 160, w - 16, 318], [0, n], [0, top], '세대', '핵분열의 수', Array.from({ length: n + 1 }, (_, i) => i).filter((i) => n <= 10 || i % 2 === 0), [[1000, '1000'], ...(Math.abs(K ** n - 1) > 0.2 ? [[1000 * K ** n, f(1000 * K ** n, 0)]] : [])]), depth = 20 + ((55 - q.a) / 25) * 78, x0 = Math.max(16, w / 2 - 130), u = n * k, G = [];
  for (let i = 0; i < 4; i++) G.push(`<rect class="neg" x="${n1(x0 + 20 + i * 66)}" y="30" width="20" height="104"/>`); for (let i = 0; i < 3; i++) G.push(`<rect x="${n1(x0 + 54 + i * 66)}" y="14" width="18" height="${n1(depth + 10)}" fill="var(--ink)" opacity=".65"/>`);
  const b = Array.from({ length: Math.floor(u) + 1 }, (_, i) => i).map((i) => `<rect class="pos" x="${n1(g.X(i) - 5)}" y="${n1(g.Y(1000 * K ** i))}" width="10" height="${n1(318 - g.Y(1000 * K ** i))}"/>`).join('');
  return svg(w, h, '연쇄 반응', `<rect class="res" x="${n1(x0)}" y="24" width="260" height="116" rx="6"/>` + G.join('') + txt(x0 + 268, 60, w > 520 ? '빨강: 연료봉' : '', 'start') + txt(x0 + 268, 80, w > 520 ? '검정: 제어봉' : '', 'start') + (show ? g.s + b + g.c(curve((v) => 1000 * K ** v, 0, Math.max(0.02, u), 80)) : ''));
}
function moFig(m, k, w, show) {
  const h = 340, [name, M] = MOD[+m || 0], a = headOn(M), H = Math.min(80, hits(M, 1e6, 0.025)), c = [w / 2, 58], v = (1 - M) / (1 + M), V = 2 / (1 + M), p = Math.min(1, k / 0.35), q = Math.max(0, (p - 0.5) / 0.5), xn = p < 0.5 ? c[0] - 14 - (0.5 - p) * 2 * (w / 2 - 40) : c[0] - 14 + v * q * (w / 2 - 40), R = 9 + 5 * Math.cbrt(M), xt = c[0] + R - 5 + V * q * (w / 2 - 40), g = graph([50, 140, w - 16, 290], [0, Math.max(4, H)], [-2.4, 6.4], '충돌 횟수', 'log(E / eV)', Math.max(4, H) <= 10 ? Array.from({ length: Math.max(4, H) + 1 }, (_, i) => i) : [0, 10, 20, 30, 40, 50, 60, 70, 80].filter((x) => x <= H), [-2, 0, 2, 4, 6]), n = Math.round(H * Math.max(0, (k - 0.35) / 0.65)), P = Array.from({ length: n + 1 }, (_, i) => [i, M === 1 ? (i ? -2.4 : 6) : Math.max(-2.4, 6 + i * Math.log10(1 - a))]);
  return svg(w, h, '감속재', seg(10, c[1], w - 10, c[1], 'gh') + dot(show ? xt : c[0] + R, c[1], R, 'nu') + txt(show ? xt : c[0] + R, c[1] + R + 16, name) + dot(show ? xn : 40, c[1], 7, 'tk') + (show ? '' : vec(50, c[1], 44, 0, '', 'ar') + txt(40, c[1] - 14, '중성자')) + (show && k > 0.3 ? g.s + g.c([[0, Math.log10(0.025)], [Math.max(4, H), Math.log10(0.025)]], 'c2') + (P.length > 1 ? g.c(P) : '') + dot(g.X(P.at(-1)[0]), g.Y(P.at(-1)[1]), 5, 'pt') + txt(58, g.Y(-1.6) - 6, '열중성자 0.025 eV', 'start') : ''));
}
function plFig(q, k, w, show) {
  const h = 280, s = station(q.P * 1e6, q.e / 100, 200), x0 = 16, x1 = w * 0.42, x2 = w - 96, T = 120, a = T * (q.e / 100), y = 60, kk = show ? k : 0.0001, X = x0 + (x2 - x0) * kk;
  const up = `M${x0} ${y}H${n1(Math.min(X, x2))}V${n1(y + a)}H${x0}Z`, dn = X > x1 ? `M${x1} ${n1(y + a)}V${n1(y + T)}` : '', bend = Math.min(1, Math.max(0, (X - x1) / (x2 - x1)));
  return svg(w, h, '발전소의 에너지 흐름', show ? `<path class="neg" d="${up}"/><path class="pos" d="M${x0} ${n1(y + a)}H${n1(Math.min(X, x1))}V${n1(y + T)}H${x0}Z"/>` + (bend > 0 ? `<path class="pos" d="M${n1(x1 - 1)} ${n1(y + a)}V${n1(y + T)}L${n1(x1 + (x2 - x1) * 0.55 * bend)} ${n1(y + T + 62 * bend)}L${n1(x1 + (x2 - x1) * 0.55 * bend + 26 * bend)} ${n1(y + a + 62 * bend * 0.72)}Z"/>` : '') + txt(x0 + 6, y - 12, `핵에너지 ${f(s.heat / 1e6, 0)} MW`, 'start') + (k > 0.95 ? txt(x2 + 6, y + a / 2 + 4, `전기 ${q.P}`, 'start') + txt(x2 + 6, y + a / 2 + 20, 'MW', 'start') + txt(x1 + (x2 - x1) * 0.55 + 34, y + T + 44, `버리는 열 ${f(s.heat / 1e6 - q.P, 0)} MW`, w < 420 ? 'middle' : 'start') : '') : txt(w / 2, h / 2, `전기 ${q.P} MW, 효율 ${q.e}%`) );
}
