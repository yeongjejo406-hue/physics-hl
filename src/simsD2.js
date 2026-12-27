// D.2(전기장과 자기장)의 예측 모드 시뮬레이션
import { frame, path } from './plot.js';
import { pick, rng, f, vec, svg, txt } from './simkit.js';
import { eField, zeroPoint, wireB } from './physics.js';
const n1 = (v) => v.toFixed(1), K = 8.99e9, sg = (v, n = 1) => (v > 0 ? '+' : '') + f(v, n), tex = (v, n = 1) => f(v, n).replace('−', '-');
const line = (a, b, c, d, k = 'axl') => `<path class="${k}" d="M${n1(a)} ${n1(b)}L${n1(c)} ${n1(d)}"/>`;
const dot = (x, y, r = 6, c = 'dt') => `<circle class="${c}" cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}"/>`;
const chg = (x, y, q, r = 13) => dot(x, y, r, q > 0 ? 'neg' : q < 0 ? 'pos' : 'res') + `<path class="axl" d="M${n1(x - 5)} ${n1(y)}H${n1(x + 5)}${q > 0 ? `M${n1(x)} ${n1(y - 5)}V${n1(y + 5)}` : ''}"/>`;
const nz = (a, b, s) => { let v = 0; while (!v) v = rng(a, b, s); return v; };
const DIR = ['오른쪽', '왼쪽', '위', '아래', '비스듬한 방향', '없다(0이다)'], dirOf = (B, m = 1e-9) => (B.m < m ? DIR[5] : Math.abs(B.y) < m ? (B.x > 0 ? DIR[0] : DIR[1]) : Math.abs(B.x) < m ? (B.y > 0 ? DIR[2] : DIR[3]) : DIR[4]);
const QUAD = ['오른쪽 위', '왼쪽 위', '왼쪽 아래', '오른쪽 아래'];

export const D2_SIMS = {
  coul: {
    t: '두 점전하 사이의 힘', d: '두 점전하 사이의 힘을 예측한다. 거리를 바꾸면 힘이 어떻게 변하는지 그래프로 본다.',
    p: { a: ['왼쪽 전하', 'nC', -50, 50, 5], b: ['오른쪽 전하', 'nC', -50, 50, 5], r: ['거리', 'mm', 20, 200, 10] },
    fresh: () => ({ a: nz(-50, 50, 5), b: nz(-50, 50, 5), r: rng(30, 120, 10) }),
    ask(q) { const F = (K * q.a * q.b * 1e-18) / (q.r / 1000) ** 2, [u, c] = coulU(q), O = ['인력', '척력', '힘이 없다']; return [{ l: '힘의 크기', u, n: Math.abs(F) * c < 10 ? 2 : Math.abs(F) * c < 100 ? 1 : 0, v: Math.abs(F) * c, tol: Math.abs(F) * c * 0.04, s: `$8.99\\times10^9\\times\\dfrac{${Math.abs(q.a)}\\times10^{-9}\\times${Math.abs(q.b)}\\times10^{-9}}{(${q.r}\\times10^{-3})^2}$` }, { l: '힘의 종류', o: O, v: O[F < 0 ? 0 : F > 0 ? 1 : 2], s: '부호가 같으면 척력, 다르면 인력이다.' }, { l: '왼쪽 전하가 받는 힘과 오른쪽 전하가 받는 힘은', o: ['크기가 같다', '전하가 큰 쪽이 더 크다', '전하가 작은 쪽이 더 크다'], v: '크기가 같다', s: '힘의 식은 두 전하의 곱이다. 뉴턴의 제3법칙이기도 하다.' }]; },
    before: (q, W, w) => coulFig(q, 0, w, false), dur: () => 5, draw: (q, t, W, T, m, w) => coulFig(q, t / T, w, true),
    see: '거리가 2배가 되면 힘은 $\\frac14$배, 절반이 되면 4배다. 곡선은 가로축에 닿지 않는다. 아무리 멀어도 힘이 0이 되지는 않는다.',
  },
  ezero: {
    t: '전기장이 0인 점 찾기', d: '두 점전하를 잇는 선(양쪽 바깥 포함)에서 전기장이 0인 점의 자리를 예측한다.',
    p: { a: ['왼쪽 전하', 'μC', -9, 9, 1], b: ['오른쪽 전하', 'μC', -9, 9, 1], d: ['간격', 'cm', 10, 60, 5] },
    fresh: () => { const [a, b] = pick([[1, 4], [4, 1], [1, 9], [9, 1], [4, 9], [2, 8], [8, 2], [3, 6], [2, 5]]), s = pick([1, -1]), o = pick([1, -1]); return { a: a * s, b: b * s * o, d: rng(10, 60, 5) }; },
    ask(q) { const O = ['왼쪽 전하의 바깥', '두 전하 사이', '오른쪽 전하의 바깥', '없다'], x = q.a && q.b ? zeroPoint(q.a, q.b, q.d) : null, i = x === null ? 3 : x < 0 ? 0 : x < q.d ? 1 : 2; return [{ l: '전기장이 0인 점의 자리', o: O, v: O[i], s: x === null ? '크기가 같고 부호가 다르거나 한 전하가 0이면 상쇄되는 점이 없다.' : i === 1 ? '부호가 같으면 두 전하 사이에서 방향이 반대다.' : '부호가 다르면 사이에서는 방향이 같다. 바깥쪽, 작은 전하의 옆에서 상쇄된다.' }, ...(x === null ? [] : [{ l: '그 점에서 왼쪽 전하까지의 거리', u: 'cm', v: Math.abs(x), tol: Math.max(0.5, Math.abs(x) * 0.04), s: `$\\dfrac{r_2}{r_1}=\\sqrt{\\dfrac{${Math.abs(q.b)}}{${Math.abs(q.a)}}}=${f(Math.sqrt(Math.abs(q.b / q.a)), 2)}$이고 두 거리의 ${i === 1 ? '합이' : '차가'} ${q.d} cm다.` }])]; },
    before: (q, W, w) => ezeroFig(q, 0, w, false), dur: () => 5, draw: (q, t, W, T, m, w) => ezeroFig(q, t / T, w, true),
    see: '곡선은 오른쪽을 양으로 하는 전기장이다. 가로축을 지나는 점이 답이다. 전하의 바로 옆에서는 그 전하의 장이 훨씬 세다.',
  },
  evec: {
    t: '전기장의 벡터 합', d: '두 전하가 가로로 놓여 있고 점 P가 그 위에 있다. P의 합성 전기장을 예측한다. 전하 1이 원점이다.',
    p: { a: ['전하 1', 'nC', -40, 40, 5], b: ['전하 2', 'nC', -40, 40, 5], d: ['두 전하의 간격', 'cm', 20, 60, 10], x: ['P의 가로 위치', 'cm', 0, 60, 5], y: ['P의 높이', 'cm', 10, 40, 5] },
    fresh: () => ({ a: nz(-40, 40, 5), b: nz(-40, 40, 5), d: pick([30, 40, 50, 60]), x: pick([0, 10, 15, 20, 30]), y: pick([15, 20, 30, 40]) }),
    ask(q) { const [A, B, S] = evecE(q), i = S.x >= 0 ? (S.y >= 0 ? 0 : 3) : S.y >= 0 ? 1 : 2, r = Math.hypot(q.x, q.y); return [{ l: '전하 1만의 전기장', u: 'N C⁻¹', n: 0, v: A.m, tol: A.m * 0.04, s: `$\\dfrac{kq_1}{r^2}$, $r=\\sqrt{${q.x}^2+${q.y}^2}=${f(r)}\\,\\mathrm{cm}$` }, { l: '합성 전기장의 크기', u: 'N C⁻¹', n: 0, v: S.m, tol: S.m * 0.05, s: `가로 성분 $${tex(A.x, 0)}+(${tex(B.x, 0)})=${tex(S.x, 0)}$, 세로 성분 $${tex(A.y, 0)}+(${tex(B.y, 0)})=${tex(S.y, 0)}$` }, { l: '합성 전기장의 방향', o: QUAD, v: QUAD[i], s: '두 성분의 부호로 정한다. 0에 가까우면 어느 쪽이든 거의 축과 나란하다.' }]; },
    before: (q, W, w) => evecFig(q, 0, w, false), dur: () => 4, draw: (q, t, W, T, m, w) => evecFig(q, t / T, w, true),
    see: '양전하의 장은 전하에서 멀어지고 음전하의 장은 전하를 향한다. 둘째 화살표를 첫째의 끝에 옮겨 붙이면 합성 전기장이 된다.',
  },
  plates: {
    t: '평행판 사이의 균일한 전기장', d: '왼쪽이 양극판, 오른쪽이 음극판이다. 판 사이에 놓은 입자가 받는 힘을 예측한다. 중력은 무시한다.',
    p: { V: ['전위차', 'V', 100, 5000, 100], d: ['판의 간격', 'mm', 10, 100, 5], n: ['입자의 전하', 'e', -4, 4, 1], x: ['양극판에서의 거리', '%', 10, 90, 10] },
    fresh: () => ({ V: rng(500, 5000, 100), d: rng(10, 100, 5), n: nz(-4, 4, 1), x: rng(20, 80, 10) }),
    ask(q) { const E = q.V / (q.d / 1000), O = ['양극판 쪽', '음극판 쪽', '힘이 없다']; return [{ l: '전기장의 세기', u: 'kV m⁻¹', v: E / 1000, tol: 0.5, s: `$E=\\dfrac Vd=\\dfrac{${q.V}}{${f(q.d / 1000, 3)}}$. 입자의 자리와 관계없다.` }, { l: '힘의 크기', u: '×10⁻¹⁵ N', n: 2, v: Math.abs(q.n) * 1.6e-4 * E, tol: 0.05, s: `$F=qE=${Math.abs(q.n)}\\times1.6\\times10^{-19}\\times${f(E / 1000)}\\times10^3$` }, { l: '힘의 방향', o: O, v: O[q.n < 0 ? 0 : q.n > 0 ? 1 : 2], s: '양전하는 전기장의 방향(음극판 쪽)으로, 음전하는 반대로 힘을 받는다.' }, { l: '입자를 음극판 바로 옆으로 옮기면 힘의 크기는', o: ['커진다', '그대로다', '작아진다'], v: '그대로다', s: '판 사이의 전기장은 균일하다.' }]; },
    before: (q, W, w) => platesFig(q, 0, w, false), dur: () => 3, draw: (q, t, W, T, m, w) => platesFig(q, t / T, w, true),
    see: '점선은 같은 전위차로 그린 등전위선이다. 간격이 모두 같다는 것이 전기장이 균일하다는 뜻이다.',
  },
  milli: {
    t: '기름방울 멈추기', d: '음으로 대전된 기름방울을 전압으로 멈춘다. 부력은 무시한다.',
    modes: [['0', '필요한 전압'], ['1', '전자의 개수']], byMode: true,
    p: { m: ['방울의 질량', '×10⁻¹⁴ kg', 0.5, 5, 0.1], n: ['남는 전자', '개', 1, 12, 1], d: ['판의 간격', 'mm', 4, 16, 1] }, pm: { 1: { m: ['방울의 질량', '×10⁻¹⁴ kg', 0.5, 5, 0.1], V: ['멈춘 전압', 'V', 100, 5000, 1], d: ['판의 간격', 'mm', 4, 16, 1] } },
    fresh: (m) => { const M = rng(1, 5, 0.1), n = rng(2, 10, 1), d = rng(5, 14, 1); return m === '1' ? { m: M, V: Math.round(milliV(M, n, d)), d } : { m: M, n, d }; },
    ask(q, m) { const O = ['양극', '음극'], pl = { l: '위쪽 판은', o: O, v: O[0], s: '음전하인 방울을 위로 당겨야 하므로 위쪽 판이 양극이다. 전기장은 아래로 향한다.' }; if (m === '1') { const n = (q.m * 1e-14 * 9.8 * q.d * 1e-3) / q.V / 1.6e-19; return [{ l: '방울의 전하', u: '×10⁻¹⁹ C', n: 2, v: n * 1.6, tol: 0.1, s: `$q=\\dfrac{mgd}V=\\dfrac{${f(q.m)}\\times10^{-14}\\times9.8\\times${q.d}\\times10^{-3}}{${q.V}}$` }, { l: '남는 전자의 개수', u: '개', v: Math.round(n), tol: 0.4, s: `$\\dfrac{${f(n * 1.6, 2)}}{1.60}=${f(n, 2)}$. ${Math.abs(n - Math.round(n)) > 0.12 ? '정수가 아니므로 실제로는 이 전압에서 멈추지 않는다. 가장 가까운 정수를 답으로 했다.' : '전하는 $e$의 정수배다.'}` }, pl]; } const V = milliV(q.m, q.n, q.d); return [{ l: '방울의 무게', u: '×10⁻¹³ N', n: 2, v: q.m * 0.98, tol: 0.04, s: `$mg=${f(q.m)}\\times10^{-14}\\times9.8$` }, { l: '멈추는 데 필요한 전압', u: 'V', n: 0, v: V, tol: V * 0.03, s: `$\\dfrac{qV}d=mg$에서 $V=\\dfrac{mgd}{${q.n}\\times1.6\\times10^{-19}}$` }, pl]; },
    before: (q, W, w, m) => milliFig(q, 0, w, m, false), dur: () => 5, draw: (q, t, W, T, m, w) => milliFig(q, t / T, w, m, true),
    see: '전압이 없을 때는 무게와 점성 저항력이 평형을 이루어 일정한 속력으로 떨어진다. 전압을 맞추면 전기력이 무게와 같아져 멈춘다.',
  },
  esph: {
    t: '대전된 도체구의 전기장과 전위', d: '대전된 도체구의 중심에서 거리가 다른 점의 전기장과 전위를 예측한다. 구의 안쪽 점도 고를 수 있다.',
    p: { Q: ['구의 전하', 'nC', -40, 40, 5], R: ['구의 반지름', 'cm', 4, 12, 1], r: ['중심에서의 거리', 'cm', 1, 40, 1] },
    fresh: () => { const R = rng(4, 12, 1); return { Q: nz(-40, 40, 5), R, r: pick([rng(1, R - 1, 1), rng(R + 2, 40, 1), rng(R + 2, 40, 1)]) }; },
    ask(q) { const o = q.r >= q.R, E = o ? (K * Math.abs(q.Q) * 1e-9) / (q.r / 100) ** 2 : 0, V = (K * q.Q * 1e-9) / (Math.max(q.r, q.R) / 100); return [{ l: '전기장의 세기', u: 'kV m⁻¹', n: 2, v: E / 1000, tol: 0.05, s: o ? `바깥에서는 점전하와 같다. $\\dfrac{k|Q|}{(${f(q.r / 100, 2)})^2}$` : '도체의 안에서는 0이다.' }, { l: '전위', u: 'V', n: 0, v: V, tol: 20, s: o ? `$\\dfrac{kQ}{${f(q.r / 100, 2)}}$. 부호를 그대로 넣는다.` : `안쪽의 전위는 표면과 같다. $\\dfrac{kQ}{${f(q.R / 100, 2)}}$` }]; },
    before: (q, W) => esphFig(q, 0, W, false), dur: () => 4, draw: (q, t, W, T) => esphFig(q, t / T, W, true),
    see: '전기장은 표면에서 갑자기 0으로 떨어지지만 전위는 이어진다. 안에서 전기장이 0이므로 전위의 기울기도 0이다.',
  },
  wires: {
    t: '여러 직선 전류의 자기장', d: '정사각형의 꼭짓점에 면과 수직인 도선이 있다. 전류는 나오는 방향(⊙)을 양으로 한다. 가운데 점의 자기장을 예측한다.',
    p: { a: ['왼쪽 위', 'A', -2, 2, 1], b: ['오른쪽 위', 'A', -2, 2, 1], c: ['왼쪽 아래', 'A', -2, 2, 1], d: ['오른쪽 아래', 'A', -2, 2, 1] },
    fresh: () => { const i = pick([1, 2]), [a, b, c, d] = pick([[1, 1, 0, 0], [0, 0, 1, 1], [-1, 1, 0, 0], [0, 0, -1, 1], [1, 0, 1, 0], [0, 1, 0, 1], [1, 0, -1, 0], [1, 1, 1, 1], [1, 1, -1, -1], [1, -1, 1, -1], [1, 0, 0, 1], [1, 0, 0, 0], [-1, -1, 0, 0], [1, 1, 0, 1], [-1, 1, 1, -1]]), s = pick([1, -1]) * i; return { a: a * s, b: b * s, c: c * s, d: d * s }; },
    ask(q) { const B = wireB(wiresOf(q), 0, 0), O = DIR, one = wireB([[1, -1, 1]], 0, 0).m; return [{ l: '가운데 점에서 자기장의 방향', o: O, v: dirOf(B), s: '도선마다 가운데 점과 잇는 선에 수직인 화살표를 오른손 규칙으로 그린 뒤 더한다.' }, { l: '자기장의 크기 (1 A 도선 하나가 만드는 값의 몇 배)', u: '배', n: 2, v: B.m / one, tol: 0.06, s: '대각선으로 마주 보는 두 도선의 장은 같은 직선 위에 있고, 두 대각선의 장은 서로 수직이다.' }]; },
    before: (q, W, w) => wiresFig(q, 0, w, false), dur: () => 3, draw: (q, t, W, T, m, w) => wiresFig(q, t / T, w, true),
    see: '작은 화살표는 자리마다의 자기장의 방향이다. 도선 가까이에서는 도선을 감싸는 원이 보인다. 가운데의 굵은 화살표가 합이고 얇은 화살표가 도선마다의 몫이다.',
  },
};

const milliV = (m, n, d) => (m * 1e-14 * 9.8 * d * 1e-3) / (n * 1.6e-19), wiresOf = (q) => [[q.a, -1, 1], [q.b, 1, 1], [q.c, -1, -1], [q.d, 1, -1]].filter((z) => z[0]);
function evecE(q) { const a = [[q.a * 1e-9, 0, 0]], b = [[q.b * 1e-9, q.d / 100, 0]], x = q.x / 100, y = q.y / 100; return [eField(a, x, y), eField(b, x, y), eField([...a, ...b], x, y)]; }
/** 힘의 크기에 맞는 단위와 곱할 수 */
const coulU = (q) => ((K * Math.abs(q.a * q.b) * 1e-18) / (q.r / 1000) ** 2 >= 1e-3 ? ['mN', 1e3] : ['μN', 1e6]);
function coulFig(q, k, w, show) {
  const [u, c] = coulU(q), F = (r) => (K * Math.abs(q.a * q.b) * 1e-18 * c) / (r / 1000) ** 2, x = show ? q.r * (0.5 * 4 ** k) : q.r, top = F(q.r * 0.5) || 1, P = Array.from({ length: 80 }, (_, i) => q.r * (0.5 + (1.6 * i) / 79)).map((r) => [r, F(r)]), at = q.a * q.b < 0 ? 1 : q.a * q.b > 0 ? -1 : 0;
  return frame({ xr: [0, q.r * 2.1], yr: [0, top * 1.35], xl: '거리 / mm', yl: `힘 / ${u}`, w, h: 330, label: '거리에 따른 전기력' }, (X, Y) => { const y0 = Y(top * 1.35) + 22, L = 10 + 24 * Math.sqrt(F(x) / top), z = Math.min(x, q.r * 2.05); return (show ? `<path class="cv" d="${path(P, X, Y)}"/>` + dot(X(z), Y(F(z))) + txt(X(q.r * 2.05), Y(top * 0.9), `${f(x, 0)} mm, ${f(F(x), F(x) < 10 ? 2 : 1)} ${u}`, 'end') : '') + line(X(0), y0, X(z), y0, 'gh') + (at && show ? vec(X(0) + (at < 0 ? -14 : 14), y0, at * L, 0, '', 'fa') + vec(X(z) - (at < 0 ? -14 : 14), y0, -at * L, 0, '', 'fa') : '') + chg(X(0), y0, q.a) + chg(X(z), y0, q.b); });
}
function ezeroFig(q, k, w, show) {
  const x0 = q.a && q.b ? zeroPoint(q.a, q.b, q.d) : null, L = Math.max(-6 * q.d, Math.min(-q.d, x0 === null ? 0 : x0 - q.d * 0.4)), R = Math.min(7 * q.d, Math.max(2 * q.d, x0 === null ? 0 : x0 + q.d * 0.4)), Q = [[q.a, 0, 0], [q.b, q.d, 0]], E = (x) => eField(Q, x, 0).x, lim = Math.max(Math.abs(E(q.d / 2)), Math.abs(E(R)), Math.abs(E(L)), 1) * (x0 !== null && x0 > 0 && x0 < q.d ? 30 : 1.6), top = x0 !== null && x0 > 0 && x0 < q.d ? Math.abs(E(q.d * 0.2)) + Math.abs(E(q.d * 0.8)) : lim, seg = [[L, 0], [0, q.d], [q.d, R]].map(([a, b]) => Array.from({ length: 121 }, (_, i) => a + (b - a) * (0.01 + (0.98 * i) / 120)).map((x) => [x, E(x) / top]).filter((p) => Math.abs(p[1]) <= 1)), x = L + (R - L) * (0.02 + 0.96 * k), e = E(x), a = Math.sign(e) * Math.min(56, 10 + 30 * Math.sqrt(Math.abs(e) / top));
  return frame({ xr: [L, R], yr: [-1, 1], xl: '왼쪽 전하에서의 거리 / cm', yl: '전기장 (오른쪽 +, 상대값)', w, h: 330, label: '두 전하를 잇는 선 위의 전기장' }, (X, Y) => (show ? seg.filter((s) => s.length > 1).map((s) => `<path class="cv" d="${path(s, X, Y)}"/>`).join('') : '') + chg(X(0), Y(0), q.a) + chg(X(q.d), Y(0), q.b) + (show ? vec(X(x), Y(-1) - 22, Math.max(X(L) - X(x), Math.min(X(R) - X(x), a)), 0, '', 'ar') + dot(X(x), Y(-1) - 22, 4) + (k > 0.98 && x0 !== null && x0 > L && x0 < R ? dot(X(x0), Y(0), 5) + txt(X(x0), Y(0) - 12, '0') : '') : ''));
}
function evecFig(q, k, w, show) {
  const mx = Math.max(q.d, q.x), S = Math.min((w - 110) / (mx + 5), 190 / (q.y + 5)), h = q.y * S + 165, o = [Math.max(60, (w - mx * S) / 2), h - 50], P = [o[0] + q.x * S, o[1] - q.y * S], C = [o[0] + q.d * S, o[1]], [A, B, T] = evecE(q), s = 86 / Math.max(A.m, B.m, T.m, 1), ph = (a, b) => Math.max(0, Math.min(1, (k - a) / (b - a))), g = ph(0.35, 0.65), t = ph(0.7, 1);
  return svg(w, h, '두 전하와 점 P의 전기장', line(o[0], o[1], P[0], P[1], 'gh') + line(C[0], C[1], P[0], P[1], 'gh') + chg(o[0], o[1], q.a) + chg(C[0], C[1], q.b) + txt(o[0], o[1] + 32, `전하 1 (${sg(q.a, 0)} nC)`) + txt(C[0], C[1] + 32, `전하 2 (${sg(q.b, 0)} nC)`) + dot(P[0], P[1], 4) + (show ? vec(P[0], P[1], A.x * s * ph(0, 0.3), -A.y * s * ph(0, 0.3), '', 'c2a') + vec(P[0] + A.x * s * g, P[1] - A.y * s * g, B.x * s * ph(0, 0.3), -B.y * s * ph(0, 0.3), '', 'ar') + (t > 0 ? vec(P[0], P[1], T.x * s * t, -T.y * s * t, '', 'fa') : '') : '') + txt(P[0] - 10, P[1] + 18, 'P', 'end') + (show ? txt(14, 20, '파랑: 전하 1, 초록: 전하 2, 빨강: 합', 'start') : ''));
}
function platesFig(q, k, w, show) {
  const h = 300, L = 46, R = w - 46, t = 34, b = h - 52, X = (u) => L + (R - L) * u, N = 6, y = (t + b) / 2, s = Math.sign(q.n), u0 = q.x / 100, u = show ? u0 + s * ((s > 0 ? 1 - u0 : u0) - 0.03) * k * k * (s ? 1 : 0) : u0, V = q.V * (1 - u);
  return svg(w, h, '평행판 사이의 대전 입자', `<rect class="neg" x="${L - 12}" y="${t - 8}" width="12" height="${b - t + 16}"/><rect class="pos" x="${R}" y="${t - 8}" width="12" height="${b - t + 16}"/>` + Array.from({ length: N }, (_, i) => t + ((b - t) * (i + 0.5)) / N).map((v) => `<path class="gh solid" d="M${L} ${n1(v)}H${n1(R)}"/><path class="gh solid" d="M${n1(X(0.52) - 6)} ${n1(v - 4)}L${n1(X(0.52))} ${n1(v)}L${n1(X(0.52) - 6)} ${n1(v + 4)}"/>`).join('') + (show ? [1, 2, 3, 4].map((i) => line(X(i / 5), t - 4, X(i / 5), b + 4, 'c2') + txt(X(i / 5), b + 22, `${f((q.V * (5 - i)) / 5, 0)} V`)).join('') : '') + txt(L, t - 16, `+${q.V} V`) + txt(R, t - 16, '0 V') + (show && s && k < 0.98 ? vec(X(u), y, s * 44, 0, '', 'fa') : '') + chg(X(u), y, q.n) + txt(w / 2, h - 8, show ? `입자가 있는 곳의 전위 ${f(V, 0)} V` : `간격 ${q.d} mm`));
}
function milliFig(q, k, w, m, show) {
  const h = 320, L = Math.max(20, w / 2 - 200), R = Math.min(w - 20, w / 2 + 200), t = 42, b = h - 56, V = m === '1' ? q.V : milliV(q.m, q.n, q.d), on = show && k > 0.45, y = t + (b - t) * (show ? 0.15 + 0.55 * Math.min(1, k / 0.45) : 0.15), x = (L + R) / 2, A = 58;
  return svg(w, h, '두 수평판 사이의 기름방울', `<rect class="${on ? 'neg' : 'res'}" x="${n1(L)}" y="${t - 10}" width="${n1(R - L)}" height="10"/><rect class="${on ? 'pos' : 'res'}" x="${n1(L)}" y="${b}" width="${n1(R - L)}" height="10"/>` + (on ? Array.from({ length: 7 }, (_, i) => L + ((R - L) * (i + 0.5)) / 7).filter((v) => Math.abs(v - x) > 20).map((v) => vec(v, t + 6, 0, b - t - 14, '', 'gha')).join('') : '') + (show ? vec(x, y, 0, A, '', 'fa') + vec(x, y, 0, -A, '', on ? 'c2a' : 'ar') : '') + dot(x, y, 9, 'med') + (show ? txt(x + 14, y + A - 4, '무게', 'start') + txt(x + 14, y - A + 10, on ? '전기력' : '저항력', 'start') : '') + txt(L, t - 18, on ? `+${f(V, 0)} V` : '전압 0', 'start') + txt(L, b + 28, on ? '0 V' : '', 'start') + txt(R, b + 28, `간격 ${q.d} mm`, 'end'));
}
function esphFig(q, k, W, show) {
  const E = (r) => (r < q.R ? 0 : (K * q.Q * 1e-9) / (r / 100) ** 2 / 1000), V = (r) => (K * q.Q * 1e-9) / (Math.max(r, q.R) / 100), s = Math.sign(q.Q) || 1, r = show ? 40 * k : 0, em = Math.abs(E(q.R)) || 1, vm = Math.abs(V(q.R)) || 1, yr = (m) => (s > 0 ? [0, m * 1.15] : [-m * 1.15, 0]), out = Array.from({ length: 90 }, (_, i) => q.R + ((40 - q.R) * i) / 89);
  const one = (yl, m, fn, P, u, n) => frame({ xr: [0, 40], yr: yr(m), xl: '중심에서의 거리 / cm', yl, w: W, h: 280, label: yl }, (X, Y) => `<path class="pos" d="M${n1(X(0))} ${n1(Y(0))}H${n1(X(q.R))}V${n1(Y(s * m * 1.15))}H${n1(X(0))}Z"/>` + (show ? P.map((p) => `<path class="cv" d="${path(p, X, Y)}"/>`).join('') + (r >= q.r ? line(X(q.r), Y(0), X(q.r), Y(fn(q.r)), 'gh') + dot(X(q.r), Y(fn(q.r)), 4) : '') + dot(X(r), Y(fn(r)), 6) + txt(X(39), Y(s * m * (s > 0 ? 1.02 : 1.08)), `${f(r, 0)} cm: ${f(fn(r), n)} ${u}`, 'end') : ''));
  return `<div class="two">${one('전기장 / kV m⁻¹', em, E, [[[0, 0], [q.R, 0]], out.map((x) => [x, E(x)])], 'kV m⁻¹', 1)}${one('전위 / V', vm, V, [[[0, V(0)], [q.R, V(0)]], out.map((x) => [x, V(x)])], 'V', 0)}</div>`;
}
function wiresFig(q, k, w, show) {
  const h = 340, S = 84, c = [w / 2, h / 2], W4 = wiresOf(q), nx = Math.min(9, Math.floor((w / 2 - 10) / 34)), g = [], B = wireB(W4, 0, 0), one = wireB([[1, -1, 1]], 0, 0).m, u = 30;
  if (show) for (let i = -nx; i <= nx; i++) for (let j = -4; j <= 4; j++) { const x = (i * 34) / S, y = (j * 34) / S, b = wireB(W4, x, y); if (b.m < 1e-6 || W4.some((z) => Math.hypot(x - z[1], y - z[2]) < 0.24) || [-1, 1].some((a) => [-1, 1].some((b2) => Math.hypot(x - a * 1.38, y - b2 * 1.2) < 0.3)) || (Math.abs(i) < 3 && Math.abs(j) < 3 && Math.hypot(i, j) < 2.3)) continue; const l = Math.min(12, 5 + 9 * b.m) * Math.min(1, k * 2), dx = (b.x / b.m) * l, dy = (-b.y / b.m) * l, X = c[0] + i * 34, Y = c[1] - j * 34; g.push(`<path class="gh solid" d="M${n1(X - dx)} ${n1(Y - dy)}L${n1(X + dx)} ${n1(Y + dy)}M${n1(X + dx - dx * 0.5 - dy * 0.35)} ${n1(Y + dy - dy * 0.5 + dx * 0.35)}L${n1(X + dx)} ${n1(Y + dy)}L${n1(X + dx - dx * 0.5 + dy * 0.35)} ${n1(Y + dy - dy * 0.5 - dx * 0.35)}"/>`); }
  const each = show ? W4.map((z) => { const b = wireB([z], 0, 0); return vec(c[0], c[1], (b.x / one) * u, (-b.y / one) * u, '', 'ar'); }).join('') : '', t = Math.max(0, (k - 0.5) * 2);
  return svg(w, h, '정사각형 꼭짓점의 네 도선', g.join('') + [[q.a, -1, 1], [q.b, 1, 1], [q.c, -1, -1], [q.d, 1, -1]].map(([i, x, y]) => { const X = c[0] + x * S, Y = c[1] - y * S; return dot(X, Y, 14, 'wire') + (i > 0 ? dot(X, Y, 4) : i < 0 ? `<path class="axl" d="M${n1(X - 7)} ${n1(Y - 7)}l14 14m0-14l-14 14"/>` : '') + txt(X + x * 22, Y + (y > 0 ? -14 : 24), `${f(Math.abs(i), 0)} A`, x > 0 ? 'start' : 'end'); }).join('') + each + (show && t > 0 && B.m > 1e-9 ? vec(c[0], c[1], (B.x / one) * u * t, (-B.y / one) * u * t, '', 'fa') : '') + dot(c[0], c[1], 4));
}
