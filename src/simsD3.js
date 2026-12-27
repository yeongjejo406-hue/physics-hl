// D.3(전자기장 속의 운동)의 예측 모드 시뮬레이션
import { pick, rng, f, vec, svg, txt, seg, dot, texSci } from './simkit.js';
import { crossed, cross3 } from './physics.js';
const n1 = (v) => v.toFixed(1), MU = 2e-7, Q = 1.6e-19;
const AX = [['오른쪽', [1, 0, 0]], ['왼쪽', [-1, 0, 0]], ['위', [0, 1, 0]], ['아래', [0, -1, 0]], ['종이에서 나옴 ⊙', [0, 0, 1]], ['종이로 들어감 ⊗', [0, 0, -1]]], NM = AX.map((a) => a[0]), nameOf = (v) => NM[AX.findIndex(([, a]) => a.every((x, i) => x === (v[i] || 0)))];
/** 면에 수직인 방향의 기호 */
const sym = (x, y, z, r = 6, c = 'gha') => (z > 0 ? `<circle class="${c}" cx="${n1(x)}" cy="${n1(y)}" r="${r}"/><circle class="fade" cx="${n1(x)}" cy="${n1(y)}" r="1.8"/>` : `<path class="${c}" d="M${n1(x - r * 0.7)} ${n1(y - r * 0.7)}l${n1(r * 1.4)} ${n1(r * 1.4)}m0-${n1(r * 1.4)}l-${n1(r * 1.4)} ${n1(r * 1.4)}"/>`);
const PT = { 0: ['전자', 9.11e-31, -1], 1: ['양성자', 1.67e-27, 1], 2: ['알파 입자', 6.64e-27, 2] };

export const D3_SIMS = {
  lrule: {
    t: '왼손 규칙과 자기력의 크기', d: '균일한 자기장 속의 물체가 받는 힘의 방향과 크기를 예측한다. 새 값을 누르면 방향이 바뀐다.',
    modes: [['0', '전류가 흐르는 도선'], ['1', '움직이는 전자']], byMode: true,
    p: { I: ['전류', 'A', 0.5, 10, 0.5], B: ['자기장', 'T', 0.05, 1, 0.05], L: ['자기장 안의 길이', 'cm', 2, 20, 1], a: ['전류와 자기장 사이의 각', '°', 0, 90, 5] }, pm: { 1: { v: ['속력', '×10⁶ m s⁻¹', 0.5, 10, 0.5], B: ['자기장', 'T', 0.05, 1, 0.05], a: ['속도와 자기장 사이의 각', '°', 0, 90, 5] } },
    fresh: () => { let i, b; do { i = pick(AX)[1]; b = pick(AX)[1]; } while (cross3(i, b).every((v) => !v)); return { I: rng(0.5, 10, 0.5), v: rng(0.5, 10, 0.5), B: rng(0.05, 1, 0.05), L: rng(2, 20, 1), a: pick([90, 90, 90, 30, 60]), i, b }; },
    ask(q, m) { const s = Math.sin((q.a * Math.PI) / 180), F = m === '1' ? Q * q.v * 1e6 * q.B * s : q.B * q.I * (q.L / 100) * s, d = cross3(q.i, q.b).map((v) => (m === '1' ? -v : v)); return [{ l: '힘의 크기', u: m === '1' ? '×10⁻¹³ N' : 'N', n: 3, v: m === '1' ? F * 1e13 : F, tol: 0.004, s: m === '1' ? `$F=qvB\\sin\\theta=1.6\\times10^{-19}\\times${f(q.v)}\\times10^6\\times${f(q.B, 2)}\\times\\sin${q.a}^\\circ$` : `$F=BIL\\sin\\theta=${f(q.B, 2)}\\times${f(q.I)}\\times${f(q.L / 100, 2)}\\times\\sin${q.a}^\\circ$` }, { l: '힘의 방향', o: NM, v: nameOf(d), s: `집게손가락을 자기장(${nameOf(q.b)}), 가운뎃손가락을 전류(${nameOf(m === '1' ? q.i.map((v) => -v) : q.i)})에 맞추면 엄지가 힘이다.${m === '1' ? ' 전자는 전류의 방향이 움직이는 방향과 반대다.' : ''}` }]; },
    before: (q, W, w, m) => lruleFig(q, 0, w, m, false), dur: () => 2, draw: (q, t, W, T, m, w) => lruleFig(q, t / T, w, m, true),
    see: '힘은 자기장과 전류를 모두 포함하는 면에 수직이다. 그림은 두 방향이 수직일 때다. 각이 작아지면 힘의 방향은 그대로이고 크기만 줄어 0°에서 0이 된다.',
  },
  twire: {
    t: '나란한 두 도선 사이의 힘', d: '전류가 흐르는 두 도선이 나란히 있다. 위쪽 방향을 양으로 한다. 서로 주는 힘을 예측한다.',
    p: { a: ['왼쪽 전류', 'A', -20, 20, 1], b: ['오른쪽 전류', 'A', -20, 20, 1], r: ['거리', 'cm', 1, 20, 0.5] },
    fresh: () => { const s = () => rng(2, 20, 1) * pick([1, -1]); return { a: s(), b: s(), r: rng(1, 15, 0.5) }; },
    ask(q) { const F = (MU * q.a * q.b) / (q.r / 100), O = ['서로 당긴다', '서로 민다', '힘이 없다']; return [{ l: '왼쪽 도선이 오른쪽 도선의 자리에 만드는 자기장', u: 'μT', n: 1, v: Math.abs((MU * q.a) / (q.r / 100)) * 1e6, tol: 1, s: `$\\dfrac{\\mu_0I}{2\\pi r}=2\\times10^{-7}\\times\\dfrac{${Math.abs(q.a)}}{${f(q.r / 100, 3)}}$` }, { l: '1 m가 받는 힘', u: 'mN', n: 3, v: Math.abs(F) * 1000, tol: 0.005, s: `$BI_2=2\\times10^{-7}\\times\\dfrac{${Math.abs(q.a)}\\times${Math.abs(q.b)}}{${f(q.r / 100, 3)}}$` }, { l: '두 도선은', o: O, v: O[F > 0 ? 0 : F < 0 ? 1 : 2], s: '전류의 방향이 같으면 당기고 반대면 민다.' }, { l: '두 도선이 받는 힘의 크기는', o: ['전류가 큰 쪽이 크다', '같다', '전류가 작은 쪽이 크다'], v: '같다', s: '뉴턴의 제3법칙이다. 식도 두 전류의 곱이다.' }]; },
    before: (q, W, w) => twireFig(q, 0, w, false), dur: () => 3, draw: (q, t, W, T, m, w) => twireFig(q, t / T, w, true),
    see: '기호는 왼쪽 도선만의 자기장이다. 오른쪽 도선의 자리에서 이 자기장의 방향을 보고 왼손 규칙을 쓰면 힘의 방향이 나온다.',
  },
  edef: {
    t: '평행판 사이에서 휘는 전자', d: '전자가 두 평행판의 가운데로 수평으로 들어간다. 위쪽 판이 양극이다. 판을 벗어날 때 얼마나 휘었는지 예측한다.',
    p: { V: ['전위차', 'V', 5, 200, 5], d: ['판의 간격', 'cm', 1, 6, 0.5], X: ['판의 길이', 'cm', 2, 12, 1], u: ['처음 속력', '×10⁶ m s⁻¹', 2, 20, 0.5] },
    fresh: () => { let q; do q = { V: rng(5, 200, 5), d: rng(1, 6, 0.5), X: rng(3, 12, 1), u: rng(3, 20, 0.5) }; while (edefS(q).s > (q.d / 200) * 0.95 || edefS(q).s < 0.0008); return q; },
    ask(q) { const e = edefS(q), hit = e.s > q.d / 200, O = ['위로 휜다', '아래로 휜다']; return [{ l: '전자의 가속도', u: '×10¹⁴ m s⁻²', n: 2, v: e.a / 1e14, tol: 0.04, s: `$a=\\dfrac{eV}{m_ed}=\\dfrac{1.6\\times10^{-19}\\times${q.V}}{9.11\\times10^{-31}\\times${f(q.d / 100, 3)}}$` }, { l: '판을 지나는 시간', u: 'ns', n: 2, v: e.t * 1e9, tol: 0.1, s: `$\\dfrac Xu=\\dfrac{${f(q.X / 100, 2)}}{${f(q.u)}\\times10^6}$. 수평 속도는 변하지 않는다.` }, { l: hit ? '휜 거리(판이 막지 않는다면)' : '휜 거리', u: 'mm', n: 1, v: e.s * 1000, tol: 0.3, s: `$s=\\frac12at^2$${hit ? `. 간격의 절반(${f(q.d * 5)} mm)보다 크므로 실제로는 판에 부딪힌다.` : ''}` }, { l: '전자는', o: O, v: O[0], s: '음전하는 전기장과 반대쪽, 곧 양극판 쪽으로 힘을 받는다.' }]; },
    before: (q, W, w) => edefFig(q, 0, w, false), dur: () => 4, draw: (q, t, W, T, m, w) => edefFig(q, t / T, w, true),
    see: '판 사이에서는 포물선, 벗어난 뒤에는 직선이다. 속력을 두 배로 하면 지나는 시간이 절반이 되어 휜 거리는 $\\frac14$이 된다.',
  },
  mcirc: {
    t: '자기장에서 도는 입자', d: '자기장이 종이 면으로 들어간다. 입자가 위로 움직이기 시작한다. 원의 반지름과 주기, 도는 방향을 예측한다.',
    modes: [['0', '전자'], ['1', '양성자'], ['2', '알파 입자']], byMode: true,
    p: { v: ['속력', '×10⁶ m s⁻¹', 1, 30, 1], B: ['자기장', 'mT', 0.5, 10, 0.5] }, pm: { 1: { v: ['속력', '×10⁵ m s⁻¹', 1, 30, 1], B: ['자기장', 'mT', 50, 1000, 50] }, 2: { v: ['속력', '×10⁵ m s⁻¹', 1, 30, 1], B: ['자기장', 'mT', 50, 1000, 50] } },
    fresh: (m) => (m === '0' || !m ? { v: rng(2, 25, 1), B: rng(1, 8, 0.5) } : { v: rng(2, 25, 1), B: rng(100, 900, 50) }),
    ask(q, m) { const c = circR(q, m), O = ['시계 방향', '시계 반대 방향'], [, M, z] = PT[m]; return [{ l: '원의 반지름', u: 'cm', n: 2, v: c.r * 100, tol: Math.max(0.03, c.r * 3), s: `$r=\\dfrac{mv}{qB}=\\dfrac{${texSci(M)}\\times${texSci(c.v, 1)}}{${Math.abs(z)}\\times1.6\\times10^{-19}\\times${f(q.B / 1000, 4)}}$` }, { l: '주기', u: m === '0' ? 'ns' : 'μs', n: m === '0' ? 1 : 2, v: c.T * (m === '0' ? 1e9 : 1e6), tol: c.T * (m === '0' ? 3e7 : 3e4), s: '$T=\\dfrac{2\\pi r}v=\\dfrac{2\\pi m}{qB}$' }, { l: '도는 방향', o: O, v: O[z > 0 ? 1 : 0], s: z > 0 ? '위로 움직이는 양전하는 왼쪽으로 힘을 받는다.' : '위로 움직이는 전자는 전류가 아래쪽이므로 오른쪽으로 힘을 받는다.' }, { l: '속력을 두 배로 하면 주기는', o: ['절반이 된다', '그대로다', '두 배가 된다'], v: '그대로다', s: '반지름도 두 배가 되어 상쇄된다. 주기의 식에 속력이 없다.' }]; },
    before: (q, W, w, m) => circFig(q, 0, w, m, false), dur: () => 4, draw: (q, t, W, T, m, w) => circFig(q, t / T, w, m, true),
    see: '빨간 화살표가 자기력, 초록 화살표가 속도다. 둘은 언제나 수직이라 속력이 변하지 않는다.',
  },
  helix: {
    t: '비스듬히 들어간 전자의 나선', d: '전자가 자기장과 비스듬한 방향으로 들어간다. 나선의 반지름과, 한 바퀴 도는 동안 나아가는 거리를 예측한다.',
    p: { v: ['속력', '×10⁶ m s⁻¹', 1, 30, 1], a: ['속도와 자기장 사이의 각', '°', 10, 90, 5], B: ['자기장', 'mT', 0.5, 10, 0.5] },
    fresh: () => ({ v: rng(3, 25, 1), a: pick([30, 40, 45, 50, 60, 70, 80]), B: rng(1, 8, 0.5) }),
    ask(q) { const h = helixOf(q); return [{ l: '나선의 반지름', u: 'cm', n: 2, v: h.r * 100, tol: Math.max(0.03, h.r * 3), s: `$r=\\dfrac{mv\\sin\\theta}{eB}$, 수직 성분은 $${f(q.v)}\\sin${q.a}^\\circ=${f(h.p / 1e6, 2)}\\times10^6\\,\\mathrm{m\\,s^{-1}}$` }, { l: '한 바퀴에 나아가는 거리', u: 'cm', n: 2, v: h.step * 100, tol: Math.max(0.05, h.step * 3), s: `$v\\cos\\theta\\times\\dfrac{2\\pi m}{eB}$, 나란한 성분은 $${f(q.v)}\\cos${q.a}^\\circ=${f(h.l / 1e6, 2)}\\times10^6\\,\\mathrm{m\\,s^{-1}}$` }, { l: '각을 줄이면 한 바퀴 도는 시간은', o: ['길어진다', '그대로다', '짧아진다'], v: '그대로다', s: '주기 $\\dfrac{2\\pi m}{eB}$은 속도의 방향과 관계없다.' }]; },
    before: (q, W, w) => helixFig(q, 0, w, false), dur: () => 5, draw: (q, t, W, T, m, w) => helixFig(q, t / T, w, true),
    see: '자기장과 나란한 성분은 힘을 받지 않아 그대로 나아가고, 수직인 성분만 원을 돈다. 각이 90°이면 나아가지 않고 원만 돈다.',
  },
  vsel: {
    t: '속도 선택기', d: '위쪽 판이 양극이라 전기장은 아래로 향하고, 자기장은 종이 면으로 들어간다. 이온이 오른쪽으로 들어온다. 어느 쪽으로 휘는지 예측한다.',
    p: { E: ['전기장', 'kV m⁻¹', 5, 50, 1], B: ['자기장', 'T', 0.05, 0.5, 0.05], v: ['이온의 속력', '×10⁵ m s⁻¹', 0.4, 4, 0.1], s: ['이온의 전하', 'e', -1, 1, 2] },
    fresh: () => { const v0 = rng(0.8, 2.5, 0.1), B = rng(0.1, 0.3, 0.05); return { E: Math.round(v0 * 100 * B), B, v: +(pick([v0, v0 * 1.4, v0 * 0.6, v0 * 1.25])).toFixed(1), s: pick([1, 1, -1]) }; },
    ask(q) { const v0 = (q.E * 1000) / q.B, r = (q.v * 1e5) / v0, O = ['위로 휜다', '곧게 나아간다', '아래로 휜다'], i = Math.abs(r - 1) < 0.02 ? 1 : (r > 1) === q.s > 0 ? 0 : 2; return [{ l: '곧게 지나가는 속력', u: '×10⁵ m s⁻¹', n: 2, v: v0 / 1e5, tol: 0.04, s: `$v=\\dfrac EB=\\dfrac{${q.E}\\times10^3}{${f(q.B, 2)}}$` }, { l: '이 이온은', o: O, v: O[i], s: i === 1 ? '전기력과 자기력의 크기가 같다.' : `${r > 1 ? '빠르므로 자기력이 더 크다' : '느리므로 전기력이 더 크다'}. ${q.s > 0 ? '양이온의 자기력은 위, 전기력은 아래다.' : '음이온의 자기력은 아래, 전기력은 위다.'}` }, { l: '전하의 부호를 바꾸면 곧게 지나가는 속력은', o: ['커진다', '그대로다', '작아진다'], v: '그대로다', s: '두 힘의 방향이 함께 뒤집힌다. $v=\\dfrac EB$에는 전하가 없다.' }]; },
    before: (q, W, w) => vselFig(q, 0, w, false), dur: () => 3, draw: (q, t, W, T, m, w) => vselFig(q, t / T, w, true),
    see: '자기력은 속력에 비례하고 전기력은 속력과 관계없다. 그래서 두 힘이 같아지는 속력은 하나뿐이다. 이온의 질량은 네온(20 u)으로 놓았다.',
  },
};

const edefS = (q) => { const a = (Q * q.V) / (9.11e-31 * (q.d / 100)), t = q.X / 100 / (q.u * 1e6); return { a, t, s: (a * t * t) / 2 }; };
const circR = (q, m) => { const [, M, z] = PT[m || '0'], v = q.v * (m === '0' || !m ? 1e6 : 1e5), w = (Math.abs(z) * Q * (q.B / 1000)) / M; return { v, r: v / w, T: (2 * Math.PI) / w }; };
const helixOf = (q) => { const a = (q.a * Math.PI) / 180, v = q.v * 1e6, w = (Q * q.B * 1e-3) / 9.11e-31, p = v * Math.sin(a), l = v * Math.cos(a); return { p, l, r: p / w, step: (l * 2 * Math.PI) / w }; };
function lruleFig(q, k, w, m, show) {
  const h = 296, c = [w / 2, h / 2 + 12], b = q.b, i = q.i, d = cross3(i, b).map((v) => (m === '1' ? -v : v)), g = [], nx = Math.floor((w / 2 - 20) / 46), z = (v, c1, r, s = 1) => (v[2] ? `<circle class="wire" cx="${c[0]}" cy="${c[1]}" r="${r}"/>` + sym(c[0], c[1], v[2], r * 0.55, c1) : vec(c[0], c[1], v[0] * 92 * s, -v[1] * 92 * s, '', c1));
  for (let x = -nx; x <= nx; x++) for (let y = -2; y <= 2; y++) { const X = c[0] + x * 46, Y = c[1] + y * 52; g.push(b[2] ? sym(X, Y, b[2], 6) : vec(X - b[0] * 15, Y + b[1] * 15, b[0] * 30, -b[1] * 30, '', 'gha')); }
  const wire = m === '1' ? dot(c[0], c[1], 9, 'pos') : i[2] ? '' : seg(c[0] - i[0] * 130, c[1] + i[1] * 118, c[0] + i[0] * 130, c[1] - i[1] * 118, 'axl');
  return svg(w, h, '자기장과 전류', g.join('') + wire + z(i, 'c2a', 17) + (show && q.a > 0 ? (d[2] ? `<circle class="wire" cx="${c[0] + 34}" cy="${c[1] - 34}" r="${n1(15 * k + 1)}"/>` + sym(c[0] + 34, c[1] - 34, d[2], 9 * k + 1, 'fa') : vec(c[0], c[1], d[0] * 84 * k, -d[1] * 84 * k, '', 'fa')) : '') + txt(12, 18, `회색: 자기장, 파랑: ${m === '1' ? '전자의 속도' : '전류'}${show ? ', 빨강: 힘' : ''}`, 'start'));
}
function twireFig(q, k, w, show) {
  const h = 300, S = Math.min((w * 0.5) / 20, 15), c = w / 2, xa = c - (q.r * S) / 2, xb = c + (q.r * S) / 2, s = Math.sign(q.a * q.b), L = Math.min(60, 16 + 12 * Math.sqrt(Math.abs(q.a * q.b) / q.r)) * k, g = [];
  if (show && q.a) for (let x = 24; x < w - 10; x += 36) { if (Math.abs(x - xa) < 14 || Math.abs(x - xb) < 14) continue; for (let y = 40; y < h - 30; y += 44) g.push(sym(x, y, (x < xa ? 1 : -1) * Math.sign(q.a), 2.5 + Math.min(5, 26 / (Math.abs(x - xa) / S + 1.5)))); }
  const wire = (x, i) => seg(x, 16, x, h - 34, 'cv') + (i ? vec(x, i > 0 ? 100 : 60, 0, i > 0 ? -34 : 34, '', 'c2a') : '') + txt(x, h - 14, `${f(Math.abs(i), 0)} A`);
  return svg(w, h, '나란한 두 도선', g.join('') + wire(xa, q.a) + wire(xb, q.b) + (show && s ? vec(xa, 190, s * L, 0, '', 'fa') + vec(xb, 190, -s * L, 0, '', 'fa') : ''));
}
function edefFig(q, k, w, show) {
  const h = 280, e = edefS(q), D = q.d / 100, X = q.X / 100, S = Math.min((w - 150) / X, 170 / D), x0 = (w - X * S) / 2, y0 = h / 2, hit = e.s > D / 2, tH = hit ? Math.sqrt(D / e.a) : e.t, T = hit ? tH : e.t * 1.35, t = T * k, vy = e.a * e.t, P = [], n = 60, at = (z) => (z <= e.t ? [q.u * 1e6 * z, (e.a * z * z) / 2] : [q.u * 1e6 * z, e.s + vy * (z - e.t)]);
  for (let i = 0; i <= n; i++) { const [a, b] = at((t * i) / n); P.push(`${n1(x0 + a * S)} ${n1(y0 - b * S)}`); }
  const [a, b] = at(t), H = (D / 2) * S;
  return svg(w, h, '평행판 사이의 전자', `<rect class="neg" x="${n1(x0)}" y="${n1(y0 - H - 9)}" width="${n1(X * S)}" height="9"/><rect class="pos" x="${n1(x0)}" y="${n1(y0 + H)}" width="${n1(X * S)}" height="9"/>` + Array.from({ length: 5 }, (_, i) => vec(x0 + ((i + 0.5) / 5) * X * S, y0 - H + 3, 0, 2 * H - 6, '', 'gha')).join('') + seg(12, y0, w - 12, y0, 'gh') + (show ? `<path class="cv" d="M12 ${n1(y0)}L${P.join('L')}"/>` : vec(12, y0, 40, 0, '', 'ar')) + dot(show ? x0 + a * S : 12, show ? y0 - b * S : y0, 6, 'med') + (show && !hit && k > 0.98 ? seg(x0 + X * S + 6, y0, x0 + X * S + 6, y0 - e.s * S, 'c2') + txt(x0 + X * S + 12, y0 + 18, `s = ${f(e.s * 1000)} mm`, 'start') : '') + txt(x0 - 8, y0 - H - 1, `+${q.V} V`, 'end') + txt(x0 - 8, y0 + H + 10, '0 V', 'end'));
}
function circFig(q, k, w, m, show) {
  const h = 330, c = circR(q, m), z = Math.sign(PT[m || '0'][2]), R = 30 + 96 * Math.min(1, Math.sqrt(c.r / (m === '0' ? 0.12 : 0.3))), o = [w / 2, h / 2 - 14], a = (z > 0 ? 0 : Math.PI) + z * 2 * Math.PI * k, p = [o[0] + R * Math.cos(a), o[1] - R * Math.sin(a)], g = [], t = [-Math.sin(a) * z, Math.cos(a) * z];
  for (let x = 26; x < w; x += 46) for (let y = 26; y < h - 34; y += 46) g.push(sym(x, y, -1, 5));
  return svg(w, h, '자기장 속의 원운동', g.join('') + (show ? `<circle class="gh" cx="${n1(o[0])}" cy="${n1(o[1])}" r="${n1(R)}"/>` : '') + vec(p[0], p[1], t[0] * 46, -t[1] * 46, '', 'ar') + (show ? vec(p[0], p[1], -Math.cos(a) * 40, Math.sin(a) * 40, '', 'fa') : '') + dot(p[0], p[1], 7, z > 0 ? 'neg' : 'med') + (show ? txt(o[0], h - 6, `반지름 ${f(c.r * 100, 2)} cm (크기는 비례하지 않는다)`) : ''));
}
function helixFig(q, k, w, show) {
  const h = 260, H = helixOf(q), nT = 4, len = Math.max(H.step * nT, H.r * 2), S = Math.min((w - 70) / (len + H.r), 82 / H.r), x0 = 40 + H.r * S * 0.35, y0 = h / 2, R = H.r * S, P = (u) => { const a = 2 * Math.PI * u; return [x0 + H.step * u * S + R * 0.35 * Math.sin(a), y0 - R * Math.cos(a)]; }, n = Math.max(2, Math.round(nT * 60 * k)), pts = Array.from({ length: n }, (_, i) => P((nT * k * i) / (n - 1))), e = show ? pts.at(-1) : P(0);
  return svg(w, h, '나선 운동', [-1.25, -0.42, 0.42, 1.25].map((v) => vec(14, y0 + v * 78, w - 28, 0, '', 'gha')).join('') + (show ? `<path class="cv" d="M${pts.map((p) => p.map(n1).join(' ')).join('L')}"/>` : '') + dot(e[0], e[1], 6, 'med') + (show && k > 0.98 && H.step * S > 30 ? seg(P(1)[0], h - 16, P(2)[0], h - 16, 'axl') + seg(P(1)[0], P(1)[1], P(1)[0], h - 12, 'gh') + seg(P(2)[0], P(2)[1], P(2)[0], h - 12, 'gh') + txt((P(1)[0] + P(2)[0]) / 2, h - 22, `${f(H.step * 100, 2)} cm`) : '') + txt(w - 14, 16, '자기장', 'end'));
}
function vselFig(q, k, w, show) {
  const h = 260, L = 0.1, G = 0.04, S = Math.min((w - 90) / L, 170 / G), x0 = (w - L * S) / 2, y0 = h / 2, P = crossed(q.E * 1000, q.B, q.v * 1e5, (q.s * Q) / 3.32e-26, L, G / 2), n = Math.max(1, Math.round(P.length * k)), pts = P.slice(0, n), e = pts.at(-1), H = (G / 2) * S, g = [], r = (q.v * 1e5 * q.B) / (q.E * 1000);
  for (let i = 0; i < 6; i++) for (const y of [-0.55, 0.55]) g.push(sym(x0 + ((i + 0.5) / 6) * L * S, y0 + y * H, -1, 5));
  return svg(w, h, '속도 선택기', `<rect class="neg" x="${n1(x0)}" y="${n1(y0 - H - 9)}" width="${n1(L * S)}" height="9"/><rect class="pos" x="${n1(x0)}" y="${n1(y0 + H)}" width="${n1(L * S)}" height="9"/>` + g.join('') + seg(10, y0, w - 10, y0, 'gh') + (show ? `<path class="cv" d="M10 ${n1(y0)}L${pts.map((p) => `${n1(x0 + p[0] * S)} ${n1(y0 - p[1] * S)}`).join('L')}"/>` : '') + vec(x0 - 4, y0, 0, 30 * q.s, '', show ? 'c2a' : 'gha') + vec(x0 - 4, y0, 0, -30 * q.s * Math.min(2, r), '', show ? 'fa' : 'gha').replace(/^.*$/, (z) => (show ? z : '')) + dot(show ? x0 + e[0] * S : 10, show ? y0 - e[1] * S : y0, 6, q.s > 0 ? 'neg' : 'med') + (show ? txt(12, 18, '파랑: 전기력, 빨강: 자기력 (들어오는 순간)', 'start') : ''));
}
