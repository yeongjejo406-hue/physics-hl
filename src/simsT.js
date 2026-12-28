// 도구 단원(벡터, 불확도, 그래프, 모형)의 예측 모드 시뮬레이션
import { pick, rng, f, vec, svg, txt, seg, dot, graph, curve } from './simkit.js';
import { slopes, fitLine, stepFall } from './physics.js';
const RAD = Math.PI / 180, clamp = (v) => Math.min(1, Math.max(0, v)), sum = (a) => a.reduce((x, y) => x + y, 0);
const noise = (n, s) => Array.from({ length: n }, () => (Math.random() + Math.random() + Math.random() - 1.5) * s);

export const T_SIMS = {
  vecs: {
    t: '벡터의 합과 차', d: '벡터 A는 오른쪽을 향한다. B는 A에서 반시계 방향으로 잰 각만큼 돌아가 있다. 성분과 결과를 예측한다.',
    modes: [['0', '더하기 A + B'], ['1', '빼기 A − B']], p: { a: ['A의 크기', 'N', 2, 10, 1], b: ['B의 크기', 'N', 2, 10, 1], d: ['B의 방향', '°', 10, 170, 5] },
    fresh: () => ({ a: rng(3, 9), b: rng(3, 9), d: rng(20, 160, 5) }),
    ask({ a, b, d }, m) { const s = m === '1' ? -1 : 1, bx = b * Math.cos(d * RAD), by = b * Math.sin(d * RAD), x = a + s * bx, y = s * by, R = Math.hypot(x, y); return [{ l: 'B의 가로 성분 (왼쪽이면 음수)', u: 'N', n: 1, v: bx, tol: 0.11, s: `$${b}\\cos${d}^\\circ$` }, { l: 'B의 세로 성분', u: 'N', n: 1, v: by, tol: 0.11, s: `$${b}\\sin${d}^\\circ$` }, { l: '결과의 크기', u: 'N', n: 1, v: R, tol: 0.15, s: `$\\sqrt{(${f(x)})^2+(${f(y)})^2}$. 크기끼리 ${s > 0 ? '더하지' : '빼지'} 않는다.` }, { l: '결과가 향하는 쪽은', o: ['A보다 위쪽', 'A보다 아래쪽'], v: s > 0 ? 'A보다 위쪽' : 'A보다 아래쪽', s: s > 0 ? '세로 성분은 B에만 있고 위쪽이다.' : 'B를 뒤집어 더하므로 세로 성분이 아래쪽이다.' }]; },
    before: (q, W, w, m) => vFig(q, 0, w, false, m), dur: () => 4, draw: (q, t, W, T, m, w) => vFig(q, t / T, w, true, m),
    see: (m) => (m === '1' ? 'B를 반대 방향으로 뒤집은 −B를 A의 끝에 잇는다. A의 시작에서 −B의 끝까지가 A − B다. 두 벡터의 끝을 바로 이은 화살표(B의 끝에서 A의 끝)와 크기와 방향이 같다.' : 'B를 A의 끝으로 옮겨 잇는다. A의 시작에서 옮긴 B의 끝까지가 합이다. 각을 바꾸면 합의 크기는 두 크기의 차와 합 사이에서 달라진다.'),
  },
  uncp: {
    t: '불확도의 전파', d: '두 측정값 a와 b를 계산에 넣을 때 결과의 불확도를 예측한다. 그런 다음 불확도 범위 안에서 a와 b를 마음대로 고른 1000번의 결과와 견준다.',
    modes: [['0', '차 a − b'], ['1', '곱 a × b'], ['2', '제곱근 √a']], byMode: true, p: {},
    pm: { 0: { a: ['a', 'cm', 20, 60, 1], da: ['a의 불확도', 'cm', 0.1, 2, 0.1], b: ['b', 'cm', 5, 18, 1], db: ['b의 불확도', 'cm', 0.1, 2, 0.1] }, 1: { a: ['a', 'cm', 20, 60, 1], da: ['a의 불확도', 'cm', 0.1, 2, 0.1], b: ['b', 'cm', 5, 18, 1], db: ['b의 불확도', 'cm', 0.1, 2, 0.1] }, 2: { a: ['a', '', 20, 60, 1], da: ['a의 불확도', '', 0.1, 6, 0.1] } },
    fresh: (m) => ({ a: rng(20, 60), da: m === '2' ? rng(1, 6, 0.5) : rng(0.2, 2, 0.1), b: rng(6, 18), db: rng(0.2, 1.5, 0.1), r: Array.from({ length: 1000 }, () => [2 * Math.random() - 1, 2 * Math.random() - 1]) }),
    ask(q, m) {
      const { a, da, b, db } = q, u = spread(q, m), F = u.d / u.y;
      if (m === '2') return [{ l: 'a의 백분율 불확도', u: '%', n: 1, v: (da / a) * 100, tol: 0.06, s: `$\\dfrac{${f(da, 1)}}{${a}}\\times100$` }, { l: '√a의 백분율 불확도', u: '%', n: 1, v: F * 100, tol: 0.06, s: '제곱근은 지수 ½이므로 절반이다.' }, { l: '√a의 절대 불확도', u: '', n: 2, v: u.d, tol: 0.006, s: `$\\sqrt{${a}}\\times${f(F, 4)}$` }];
      if (m === '1') return [{ l: '결과의 상대 불확도', u: '', n: 3, v: F, tol: 0.0011, s: `$\\dfrac{${f(da, 1)}}{${a}}+\\dfrac{${f(db, 1)}}{${b}}$` }, { l: '결과의 절대 불확도', u: 'cm²', n: 0, v: u.d, tol: Math.max(0.6, u.d * 0.03), s: `$${f(F, 4)}\\times${a * b}$` }, { l: 'a ÷ b의 상대 불확도는', o: ['곱의 것과 같다', '곱의 것보다 작다', '곱의 것보다 크다'], v: '곱의 것과 같다', s: '나눗셈에서도 상대 불확도를 더한다.' }];
      return [{ l: '차의 절대 불확도', u: 'cm', n: 1, v: u.d, tol: 0.051, s: `$${f(da, 1)}+${f(db, 1)}$. 뺄셈에서도 더한다.` }, { l: '차의 백분율 불확도', u: '%', n: 1, v: F * 100, tol: 0.11, s: `$\\dfrac{${f(u.d, 1)}}{${a - b}}\\times100$` }, { l: 'a와 b가 서로 가까워지면 차의 백분율 불확도는', o: ['커진다', '작아진다', '그대로다'], v: '커진다', s: '절대 불확도는 그대로인데 차가 작아진다.' }];
    },
    before: (q, W, w, m) => uFig(q, 0, w, false, m), dur: () => 5, draw: (q, t, W, T, m, w) => uFig(q, t / T, w, true, m),
    see: (m) => (m === '2' ? '점선은 규칙으로 구한 범위다. 측정값이 하나뿐이라 결과가 범위 안에 고르게 퍼진다. 제곱근을 구하면 백분율 불확도가 절반이 된다.' : '점선은 규칙으로 구한 범위다. 결과는 모두 그 안에 들거나 아주 조금 벗어나고, 대부분은 가운데에 모인다. a와 b가 함께 한쪽 끝으로 치우치는 일이 드물기 때문이다. 그래서 불확도를 더하는 규칙은 가장 나쁜 경우의 어림이다.'),
  },
  grads: {
    t: '오차 막대와 기울기의 불확도', d: '막대의 길이를 바꾸며 모든 오차 막대를 지나는 가장 가파른 선과 가장 완만한 선을 찾는다. 기울기를 예측한 뒤 선을 본다.',
    p: { e: ['세로의 절대 불확도', 'N', 0.4, 1.6, 0.1] },
    fresh: () => { for (;;) { const m = rng(1, 3, 0.1), P = [1, 2, 3, 4, 5, 6].map((x, i, _, z = noise(1, 0.45)[0]) => [x, +(m * x + z).toFixed(1)]); if (slopes(P, 0.4)) return { e: rng(0.5, 1.2, 0.1), P }; } },
    ask({ e, P }) { const [m] = fitLine(P), s = slopes(P, e), D = (s.hi - s.lo) / 2; return [{ l: '최적선의 기울기', u: 'N cm⁻¹', n: 2, v: m, tol: 0.12, s: '선 위의 멀리 떨어진 두 점으로 구한다.' }, { l: '최대 기울기', u: 'N cm⁻¹', n: 2, v: s.hi, tol: 0.12, s: '왼쪽은 막대의 아래, 오른쪽은 막대의 위를 지난다.' }, { l: '최소 기울기', u: 'N cm⁻¹', n: 2, v: s.lo, tol: 0.12, s: '왼쪽은 막대의 위, 오른쪽은 막대의 아래를 지난다.' }, { l: '기울기의 절대 불확도', u: 'N cm⁻¹', n: 2, v: D, tol: 0.08, s: `$\\dfrac{${f(s.hi, 2)}-${f(s.lo, 2)}}2$` }]; },
    before: (q, W, w) => gFig(q, 0, w, false), dur: () => 4, draw: (q, t, W, T, m, w) => gFig(q, t / T, w, true),
    see: '빨강이 최적선, 파랑이 최대 기울기선, 초록이 최소 기울기선이다. 양 끝의 막대만 잇지 않는다. 가운데 막대가 선을 막으면 기울기의 범위가 더 좁아진다.',
  },
  loglog: {
    t: '로그 그래프로 지수 찾기', d: '두 양 사이에 y = kxⁿ의 관계가 있다. 로그 그래프의 직선에서 지수 n과 상수 k를 읽는다. 로그는 상용로그다.',
    p: {}, fresh: () => ({ n: pick([0.5, 1, 1.5, 2, 3, -1, -2]), c: rng(0.4, 1.6, 0.2) }),
    ask({ n, c }) { const k = 10 ** c, y = (x) => c + n * x; return [{ l: '직선의 기울기 = 지수 n', u: '', n: 1, v: n, tol: 0.11, s: `$\\dfrac{${f(y(1), 1)}-(${f(y(0), 1)})}{1.0-0}$` }, { l: '상수 k', u: '', n: 1, v: k, tol: Math.max(0.3, k * 0.13), s: `절편이 $\\log k=${f(c, 1)}$이므로 $k=10^{${f(c, 1)}}$` }, { l: 'x가 2배이면 y는', u: '배', n: 2, v: 2 ** n, tol: 0.021, s: `$2^{${n}}$` }, { l: '세로축을 y, 가로축을 무엇으로 바꾸면 원점을 지나는 직선이 되는가', o: ['x의 n제곱', 'x의 로그', 'x'], v: n === 1 ? 'x' : 'x의 n제곱', s: n === 1 ? '$n=1$이면 y는 x에 정비례한다. $x^n$과 같은 말이다.' : '$y=kx^n$이므로 $x^n$에 정비례한다.' }].filter((a) => !(n === 1 && a.o)); },
    before: (q, W, w) => lFig(q, 0, w, false), dur: () => 4, draw: (q, t, W, T, m, w) => lFig(q, t / T, w, true),
    see: '로그를 취하면 log y = log k + n log x가 된다. 곱셈이 덧셈으로, 지수가 기울기로 바뀐다. 지수를 몰라도 직선의 기울기로 찾을 수 있다.',
  },
  euler: {
    t: '스프레드시트로 푸는 낙하', d: '정지한 공을 떨어뜨린다. 한 줄마다 속도에 9.8 × 간격을 더하고, 그 새 속도로 높이를 줄인다. 공기 저항은 없다. 바닥에 닿는 때는 마지막 두 줄 사이를 직선으로 이어 읽는다.',
    p: { h: ['처음 높이', 'm', 2, 40, 1], d: ['시간 간격', 's', 0.05, 0.5, 0.05] }, fresh: () => ({ h: rng(5, 40), d: pick([0.1, 0.2, 0.25, 0.4, 0.5]) }),
    ask({ h, d }) { const r = stepFall(h, d), v1 = 9.8 * d; return [{ l: '첫 줄의 속도', u: 'm s⁻¹', n: 2, v: v1, tol: 0.03, s: `$9.8\\times${f(d, 2)}$` }, { l: '둘째 줄까지 떨어진 거리', u: 'm', n: 2, v: 3 * v1 * d, tol: Math.max(0.011, 0.03 * 3 * v1 * d), s: `$(${f(v1, 2)}+${f(2 * v1, 2)})\\times${f(d, 2)}$` }, { l: '등가속도 식으로 구한 낙하 시간', u: 's', n: 2, v: r.exact, tol: 0.03, s: `$\\sqrt{\\dfrac{2\\times${h}}{9.8}}$` }, { l: '모형의 낙하 시간은 식의 값보다', o: ['짧다', '같다', '길다'], v: '짧다', s: '간격마다 끝의 속도를 썼으므로 실제보다 빨리 떨어진다.' }, { l: '간격을 절반으로 줄이면 두 값의 차이는', o: ['절반쯤 된다', '4분의 1쯤 된다', '그대로다'], v: '절반쯤 된다', s: `차이는 간격의 절반쯤이다. 지금은 $${f(r.exact, 2)}-${f(r.t, 2)}=${f(r.exact - r.t, 2)}\\,\\mathrm s$` }]; },
    before: (q, W, w) => eFig(q, 0, w, false), dur: () => 4, draw: (q, t, W, T, m, w) => eFig(q, t / T, w, true),
    see: '빨강이 스프레드시트 모형, 파랑 점선이 등가속도 식이다. 점 하나가 스프레드시트의 한 줄이다. 간격을 줄이면 두 선이 가까워지지만 계산할 줄이 늘어난다.',
  },
};

function vFig({ a, b, d }, k, w, show, m) {
  const h = 330, s = m === '1' ? -1 : 1, bx = b * Math.cos(d * RAD), by = b * Math.sin(d * RAD), x = a + s * bx, y = s * by, L = Math.min(0, bx, show ? x : 0), R = Math.max(a, bx, show ? x : 0), U = Math.max(by, show ? y : 0), B = Math.min(0, show ? y : 0), z = Math.min((w - 90) / Math.max(R - L, 6), (h - 80) / Math.max(U - B, 6)), ox = w / 2 - ((L + R) / 2) * z, oy = h / 2 + ((U + B) / 2) * z, V = (x0, y0, dx, dy, n, c, e) => vec(ox + x0 * z, oy - y0 * z, dx * z, -dy * z, n, c, e);
  const t = clamp(k / 0.5), g = clamp((k - 0.55) / 0.4), r = Math.min(26, a * z * 0.4), arc = Array.from({ length: 21 }, (_, i) => (d * RAD * i) / 20).map((p, i) => `${i ? 'L' : 'M'}${(ox + r * Math.cos(p)).toFixed(1)} ${(oy - r * Math.sin(p)).toFixed(1)}`).join('');
  return svg(w, h, '벡터의 합과 차', `<path class="gha" d="${arc}"/>` + (show && s > 0 ? '' : txt(ox + (r + 16) * Math.cos((d * RAD) / 2), oy - (r + 12) * Math.sin((d * RAD) / 2) + 4, `${d}°`)) + V(0, 0, a, 0, 'A', 'c2a') + V(0, 0, bx, by, 'B', 'c3') + (show ? V(a * t, 0, s * bx, s * by, '', 'c3') + (g > 0 ? V(0, 0, x * g, y * g, g > 0.95 ? (s > 0 ? 'A + B' : 'A − B') : '', 'cv') : '') : ''));
}

function spread({ a, da, b, db }, m) { return m === '2' ? { y: Math.sqrt(a), d: (Math.sqrt(a) * da) / a / 2 } : m === '1' ? { y: a * b, d: a * b * (da / a + db / b) } : { y: a - b, d: da + db }; }
function uFig(q, k, w, show, m) {
  const h = 300, { a, da, b, db } = q, u = spread(q, m), fn = (x, y) => (m === '2' ? Math.sqrt(a + x * da) : m === '1' ? (a + x * da) * (b + y * db) : a + x * da - b - y * db), N = Math.round(q.r.length * clamp(k / 0.85)), B = 24, xr = [u.y - 1.5 * u.d, u.y + 1.5 * u.d], bin = Array(B).fill(0);
  if (show) for (const [x, y] of q.r.slice(0, N)) { const i = Math.floor(((fn(x, y) - xr[0]) / (xr[1] - xr[0])) * B); if (i >= 0 && i < B) bin[i]++; }
  const top = m === '2' ? 110 : 130, n = m === '1' ? 0 : m === '2' ? 2 : 1, g = graph([44, 34, w - 14, h - 40], xr, [0, top], m === '2' ? '√a' : m === '1' ? 'a × b / cm²' : 'a − b / cm', '횟수', show ? [[u.y - u.d, f(u.y - u.d, n)], [u.y, f(u.y, n)], [u.y + u.d, f(u.y + u.d, n)]] : [[u.y, f(u.y, n)]], [0, 50, 100]);
  const wd = (w - 58) / B, bars = bin.map((c, i) => (c ? `<rect class="med" x="${(44 + i * wd + 1).toFixed(1)}" y="${Math.max(34, g.Y(c)).toFixed(1)}" width="${(wd - 2).toFixed(1)}" height="${(h - 40 - Math.max(34, g.Y(c))).toFixed(1)}"/>` : '')).join('');
  return svg(w, h, '결과의 분포', g.s + bars + (show ? seg(g.X(u.y - u.d), 34, g.X(u.y - u.d), h - 40, 'c2') + seg(g.X(u.y + u.d), 34, g.X(u.y + u.d), h - 40, 'c2') + txt(w - 14, 24, `${N}번`, 'end') : txt(w / 2, h / 2, `${m === '2' ? `a = ${a} ± ${f(da, 1)}` : `a = ${a} ± ${f(da, 1)},  b = ${b} ± ${f(db, 1)}`}`)));
}

function gFig({ e, P }, k, w, show) {
  const h = 330, s = slopes(P, e), l = fitLine(P), top = Math.ceil((Math.max(...P.map((p) => p[1])) + 2) / 5) * 5, g = graph([40, 24, w - 14, h - 42], [0, 7], [Math.min(0, Math.floor(P[0][1] - 2)), top], '늘어난 길이 / cm', '힘 / N', [0, 1, 2, 3, 4, 5, 6, 7], Array.from({ length: top / (top > 12 ? 5 : 2) + 1 }, (_, i) => i * (top > 12 ? 5 : 2)).filter((v) => v <= top));
  const L = ([m, c], z, cls) => (z > 0 ? seg(g.X(0.7), g.Y(m * 0.7 + c), g.X(0.7 + 5.8 * z), g.Y(m * (0.7 + 5.8 * z) + c), cls) : '');
  return svg(w, h, '오차 막대와 기울기선', g.s + P.map(([x, y]) => seg(g.X(x), g.Y(y - e), g.X(x), g.Y(y + e)) + seg(g.X(x) - 5, g.Y(y - e), g.X(x) + 5, g.Y(y - e)) + seg(g.X(x) - 5, g.Y(y + e), g.X(x) + 5, g.Y(y + e)) + dot(g.X(x), g.Y(y), 3.5)).join('') + (show ? L(l, clamp(k / 0.33), 'cv') + L(s.a, clamp((k - 0.33) / 0.33), 'c2a') + L(s.b, clamp((k - 0.66) / 0.33), 'c3') : ''));
}

function lFig({ n, c }, k, w, show) {
  const h = 330, y = (x) => c + n * x, lo = Math.min(0, Math.floor(Math.min(y(0), y(1.2)))), hi = Math.ceil(Math.max(y(0), y(1.2))) + (Math.max(y(0), y(1.2)) % 1 > 0.8 ? 1 : 0), st = hi - lo > 4 ? 1 : 0.5, g = graph([44, 24, w - 14, h - 42], [0, 1.2], [lo, hi], 'log x', 'log y', [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2], Array.from({ length: Math.round((hi - lo) / st) + 1 }, (_, i) => +(lo + i * st).toFixed(1))), t = clamp(k / 0.5), v = clamp((k - 0.5) / 0.4);
  return svg(w, h, '로그 그래프', g.s + g.c([[0, y(0)], [1.2, y(1.2)]], 'cv') + [0.2, 0.4, 0.6, 0.8, 1].map((x) => dot(g.X(x), g.Y(y(x)), 3.5)).join('') + (show ? seg(g.X(0), g.Y(y(0)), g.X(t), g.Y(y(0)), 'c2a') + (v > 0 ? seg(g.X(1), g.Y(y(0)), g.X(1), g.Y(y(0) + n * v), 'c3') : '') + (v > 0.95 ? txt(g.X(0.5), g.Y(y(0)) + (n > 0 ? 18 : -9), '1.0') + txt(g.X(1) + 6, (g.Y(y(0)) + g.Y(y(1))) / 2 + 4, f(n, 1), 'start') : '') + dot(g.X(0), g.Y(y(0)), 5, 'tk') : ''));
}

function eFig({ h: H, d }, k, w, show) {
  const h = 330, r = stepFall(H, d), T = r.exact, M = Math.max(T, r.R.at(-1)[0]) * 1.08, sx = M > 2 ? 0.5 : M > 1 ? 0.2 : 0.1, sy = H > 20 ? 10 : H > 8 ? 5 : H > 3 ? 2 : 1, g = graph([44, 24, w - 14, h - 42], [0, M], [0, H * 1.08], '시간 / s', '높이 / m', Array.from({ length: Math.floor(M / sx) + 1 }, (_, i) => +(i * sx).toFixed(1)), Array.from({ length: Math.floor((H * 1.08) / sy) + 1 }, (_, i) => i * sy)), z = M * k, P = r.R.slice(0, -1).concat([[r.t, 0, 0]]).map((p) => [p[0], p[2]]);
  const cut = []; for (let i = 0; i < P.length; i++) { if (P[i][0] <= z) cut.push(P[i]); else { const [a, b] = [P[i - 1], P[i]]; cut.push([z, a[1] + ((b[1] - a[1]) * (z - a[0])) / (b[0] - a[0])]); break; } }
  return svg(w, h, '낙하하는 공의 높이', g.s + (show ? g.c(curve((t) => H - 4.9 * t * t, 0, Math.min(T, Math.max(z, 1e-3)), 60), 'c2') + g.c(cut, 'cv') + P.slice(0, -1).filter((p) => p[0] <= z).map((p) => dot(g.X(p[0]), g.Y(p[1]), P.length > 25 ? 2.2 : 3.4)).join('') : dot(g.X(0), g.Y(H), 5)));
}
