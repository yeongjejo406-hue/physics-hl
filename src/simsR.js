// 상대성(A.5)의 예측 모드 시뮬레이션
import { mink } from './plot.js';
import { pick, rng, f, svg, line, txt, ease } from './simkit.js';
import { gam, boost, addv } from './physics.js';
const n1 = (v) => v.toFixed(1), dot = (x, y, r = 6, c = 'dt') => `<circle class="${c}" cx="${n1(x)}" cy="${n1(y)}" r="${r}"/>`, ship = (x, y, l, c = 'med') => `<path class="${c}" d="M${n1(x - l / 2)} ${n1(y - 7)}H${n1(x + l * 0.2)}L${n1(x + l / 2)} ${n1(y)}L${n1(x + l * 0.2)} ${n1(y + 7)}H${n1(x - l / 2)}Z"/>`;
const sg = (v, n = 2) => (v < 0 ? `(${f(v, n).replace('−', '-')})` : f(v, n)), C = 299.792458; // m/μs
const PERM = ['A→B→C', 'A→C→B', 'B→A→C', 'B→C→A', 'C→A→B', 'C→B→A'], order = (E, t) => ['A', 'B', 'C'].map((n, i) => [n, t(E[i])]).sort((a, b) => a[1] - b[1]).map((v) => v[0]).join('→');

export const R_SIMS = {
  ladd: {
    t: '속도 더하기', d: '땅에 대해 달리는 우주선 안에서 물체를 쏜다. 땅에서 잰 물체의 속도를 갈릴레이 방식과 로런츠 방식으로 예측한다. 오른쪽이 양이다.',
    p: { v: ['땅에서 잰 우주선의 속도', 'c', 0, 0.95, 0.05], u: ['우주선에서 잰 물체의 속도', 'c', -0.95, 0.95, 0.05] },
    fresh: () => ({ v: rng(0.2, 0.9, 0.05), u: pick([-1, 1, 1]) * rng(0.2, 0.9, 0.05) }),
    ask(q) { return [{ l: '갈릴레이 변환의 값', u: 'c', n: 2, v: q.v + q.u, tol: 0.006, s: `$${f(q.v, 2)}+${sg(q.u)}$` }, { l: '로런츠 변환의 값(실제)', u: 'c', n: 3, v: addv(q.u, q.v), tol: 0.006, s: `$u=\\dfrac{u'+v}{1+\\frac{u'v}{c^2}}=\\dfrac{${f(q.v + q.u, 2).replace('−', '-')}}{1+${sg(q.u)}\\times${f(q.v, 2)}}\\,c$` }, { l: '실제 속력과 빛의 속력을 견주면', o: ['c보다 작다', 'c와 같다', 'c보다 크다'], v: 'c보다 작다', s: '두 속력이 모두 $c$보다 작으면 합쳐도 $c$보다 작다. 한쪽이 $c$이면 합쳐도 $c$다.' }]; },
    before: (q, W, w) => laddFig(q, 0, w, false), dur: () => 4, draw: (q, t, W, T, m, w) => laddFig(q, t / T, w, true),
    see: '빈 원은 단순히 더한 값, 채운 원은 실제 값이다. 두 속력이 작으면 거의 겹치고 $c$에 가까울수록 벌어진다. 실제 물체는 빛을 앞지르지 못한다.',
  },
  lclock: {
    t: '빛시계와 시간 지연', d: '두 거울 사이를 빛이 오가는 똑같은 시계 두 개가 있다. 하나는 땅에 멈춰 있고 하나는 오른쪽으로 움직인다. 땅에서 잰 시간을 예측한다.',
    p: { b: ['움직이는 시계의 속력', 'c', 0.1, 0.95, 0.05], T: ['멈춘 시계의 한 번 왕복 시간', 'ns', 5, 40, 5] },
    fresh: () => ({ b: rng(0.3, 0.9, 0.05), T: rng(5, 40, 5) }),
    ask(q) { const g = gam(q.b); return [{ l: '로런츠 인자 γ', u: '', n: 2, v: g, tol: 0.03, s: `$\\gamma=\\dfrac1{\\sqrt{1-${f(q.b, 2)}^2}}$` }, { l: '땅에서 잰 움직이는 시계의 왕복 시간', u: 'ns', v: g * q.T, tol: 0.4, s: `$\\Delta t=\\gamma\\Delta t_0=${f(g, 2)}\\times${q.T}$. 빛이 비스듬히 더 긴 길을 같은 속력 $c$로 간다.` }, { l: '움직이는 시계와 함께 가는 사람이 잰 자기 시계의 왕복 시간은', o: ['더 짧다', '같다', '더 길다'], v: '같다', s: `그 사람에게는 시계가 멈춰 있으므로 $${q.T}\\,\\mathrm{ns}$다. 이것이 고유 시간이다.` }]; },
    before: (q, W, w) => lclockFig(q, 0, w, false), dur: () => 5, draw: (q, t, W, T, m, w) => lclockFig(q, t / T, w, true),
    see: '움직이는 시계의 빛은 더 긴 길을 간다. 빛의 속력이 두 기준틀에서 같으므로 걸린 시간이 길다. 움직이는 사람이 땅의 시계를 재면 거꾸로 땅의 시계가 느리다.',
  },
  lent: {
    t: '사건의 좌표 바꾸기', d: '기준틀 S에서 잰 사건 P의 좌표를, S에 대해 움직이는 기준틀 S′의 좌표로 바꾼다. 속도가 음수이면 S′은 −x 방향으로 움직인다.',
    p: { x: ['x', 'm', -6, 8, 1], ct: ['ct', 'm', 0, 9, 1], b: ['S′의 속도', 'c', -0.8, 0.8, 0.05] },
    fresh: () => ({ x: rng(-5, 8), ct: rng(1, 9), b: pick([-1, 1, 1]) * rng(0.2, 0.8, 0.05) }),
    ask(q) { const r = boost(q.x, q.ct, q.b); return [{ l: '로런츠 인자 γ', u: '', n: 2, v: r.g, tol: 0.03, s: `$\\dfrac1{\\sqrt{1-${f(Math.abs(q.b), 2)}^2}}$` }, { l: 'x′', u: 'm', v: r.x, tol: 0.15, s: `$x'=\\gamma\\left(x-\\frac vc\\,ct\\right)=${f(r.g, 2)}\\,(${q.x}-${sg(q.b)}\\times${q.ct})$` }, { l: 'ct′', u: 'm', v: r.ct, tol: 0.15, s: `$ct'=\\gamma\\left(ct-\\frac vc\\,x\\right)=${f(r.g, 2)}\\,(${q.ct}-${sg(q.b)}\\times${sg(q.x, 0)})$` }]; },
    before: (q, W, w) => lentFig(q, 0, w, false), dur: () => 3, draw: (q, t, W, T, m, w) => lentFig(q, ease(t / T), w, true),
    see: '$x\'$은 P에서 $ct\'$축과 나란한 선을 그어 $x\'$축에서 읽고, $ct\'$은 $x\'$축과 나란한 선을 그어 $ct\'$축에서 읽는다. 기울어진 축의 한 칸은 종이 위에서 더 길다.',
  },
  trip: {
    t: '별까지의 여행', d: '지구에서 잰 거리가 정해진 별까지 우주선이 일정한 속력으로 간다. 우주선에서 잰 거리와 두 시계의 시간을 예측한다.',
    p: { d: ['지구에서 잰 거리', 'ly', 1, 20, 0.5], b: ['우주선의 속력', 'c', 0.1, 0.99, 0.01] },
    fresh: () => ({ d: rng(2, 20, 0.5), b: rng(0.3, 0.95, 0.05) }),
    ask(q) { const g = gam(q.b), t = q.d / q.b; return [{ l: '우주선에서 잰 거리', u: 'ly', n: 2, v: q.d / g, tol: 0.06, s: `$L=\\dfrac{L_0}\\gamma=\\dfrac{${f(q.d)}}{${f(g, 2)}}$. 고유 길이는 지구와 별이 멈춰 있는 기준틀의 거리다.` }, { l: '지구 시계로 걸린 시간', u: '년', n: 1, v: t, tol: 0.15, s: `$\\dfrac{${f(q.d)}\\,\\mathrm{ly}}{${f(q.b, 2)}\\,c}$` }, { l: '우주선 시계로 걸린 시간', u: '년', n: 1, v: t / g, tol: 0.15, s: `$\\dfrac{${f(q.d / g, 2)}\\,\\mathrm{ly}}{${f(q.b, 2)}\\,c}$ 또는 $\\dfrac{${f(t)}}{${f(g, 2)}}$. 두 방법의 값이 같다.` }]; },
    before: (q, W, w) => tripFig(q, 0, w, false), dur: () => 4, draw: (q, t, W, T, m, w) => tripFig(q, t / T, w, true),
    see: '위는 지구의 기준틀이고 우주선이 짧아진다. 아래는 우주선의 기준틀이고 지구와 별 사이의 거리가 짧아진다. 출발과 도착이 우주선에서는 같은 장소이므로 우주선 시계가 고유 시간을 잰다.',
  },
  muon: {
    t: '대기를 뚫고 오는 뮤온', d: '높은 곳에서 생긴 뮤온이 땅까지 온다. 뮤온의 고유 평균 수명은 2.2 μs다. 땅에 닿는 비율을 예측한다.',
    p: { h: ['높이', 'km', 1, 15, 0.5], b: ['뮤온의 속력', 'c', 0.9, 0.99, 0.01] },
    fresh: () => ({ h: rng(2, 12, 0.5), b: rng(0.95, 0.99, 0.01) }),
    ask(q) { const g = gam(q.b), t = (q.h * 1000) / (q.b * C); return [{ l: '땅에서 잰 시간', u: 'μs', v: t, tol: 0.4, s: `$\\dfrac{${f(q.h)}\\times10^3}{${f(q.b, 2)}\\times3.00\\times10^8}$` }, { l: '뮤온과 함께 가는 시계로 잰 시간', u: 'μs', n: 2, v: t / g, tol: 0.1, s: `$\\dfrac{\\Delta t}\\gamma=\\dfrac{${f(t)}}{${f(g, 2)}}$` }, { l: '땅에 닿는 비율', u: '%', v: 100 * Math.exp(-t / g / 2.2), tol: 1.5, s: `$e^{-${f(t / g, 2)}/2.2}$. 시간 지연이 없다면 $${f(100 * Math.exp(-t / 2.2), 2)}\\%$만 남는다.` }]; },
    before: (q, W, w) => muonFig(q, 0, w, false), dur: () => 5, draw: (q, t, W, T, m, w) => muonFig(q, t / T, w, true),
    see: '땅에서 보면 뮤온의 시계가 느리게 가서 오래 산다. 뮤온에서 보면 수명은 $2.2\\,\\mathrm{\\mu s}$ 그대로이고 대기의 두께가 $\\frac1\\gamma$로 짧다. 두 설명이 같은 비율을 준다.',
  },
  intv: {
    t: '시공간 간격', d: '첫 사건은 원점에서, 둘째 사건 P는 정해진 좌표에서 일어난다. 두 사건의 시공간 간격과 종류를 예측한다.',
    p: { x: ['Δx', 'm', 0, 9, 1], ct: ['cΔt', 'm', 0, 9, 1] },
    fresh: () => { const x = rng(1, 8), t = Math.random() < 0.15 ? x : rng(1, 8); return { x, ct: t }; },
    ask(q) { const s = q.ct ** 2 - q.x ** 2, K = ['시간꼴', '빛꼴', '공간꼴'], O = ['같은 장소에서 일어난다', '동시에 일어난다', '둘 다 될 수 없다'], z = q.x === 0 && q.ct === 0; return [{ l: 'Δs²', u: 'm²', n: 0, v: s, tol: 0.5, s: `$(c\\Delta t)^2-\\Delta x^2=${q.ct}^2-${q.x}^2$` }, { l: '간격의 종류', o: K, v: K[s > 0 ? 0 : s < 0 ? 2 : 1], s: '양수이면 시간꼴, 0이면 빛꼴, 음수이면 공간꼴이다.' }, { l: '알맞은 기준틀을 고르면 두 사건이', o: O, v: O[s > 0 ? 0 : s < 0 ? 1 : 2], s: s > 0 ? `$\\dfrac vc=\\dfrac{\\Delta x}{c\\Delta t}=\\dfrac{${q.x}}{${q.ct}}$인 기준틀의 $ct'$축이 P를 지난다.` : s < 0 ? `$\\dfrac vc=\\dfrac{c\\Delta t}{\\Delta x}=\\dfrac{${q.ct}}{${q.x}}$인 기준틀의 $x'$축이 P를 지난다.` : z ? '두 사건이 같은 사건이다.' : '빛 신호로 이어진 두 사건이다. 필요한 속력이 $c$라서 그런 기준틀이 없다.' }]; },
    before: (q, W, w) => intvFig(q, 0, w, false), dur: () => 3, draw: (q, t, W, T, m, w) => intvFig(q, ease(t / T), w, true),
    see: '초록 곡선은 간격이 같은 사건을 모은 불변 쌍곡선이다. 빛의 선을 넘지 않으므로 시간꼴 간격은 어느 기준틀에서도 시간꼴이다. 시간꼴일 때만 원인과 결과가 될 수 있다.',
  },
  simul: {
    t: '사건의 순서', d: '매번 새로 만들어지는 세 사건의 순서를 두 기준틀에서 예측한다. 붉은 축은 S에 대해 움직이는 S′의 축이다.', p: null,
    fresh: () => { for (;;) { const b = rng(0.3, 0.6, 0.1), E = [0, 0, 0].map(() => [rng(-4, 6), rng(1, 8)]), gap = (t) => { const v = E.map(t).sort((p, r) => p - r); return Math.min(v[1] - v[0], v[2] - v[1]); }, s = (e) => e[1], z = (e) => boost(e[0], e[1], b).ct; if (gap(s) >= 1 && gap(z) >= 0.8 && order(E, s) !== order(E, z) && Math.min(...E.map(z)) > -4) return { b, E }; } },
    ask(q) { const z = (e) => boost(e[0], e[1], q.b).ct; return [{ l: 'S에서 일어난 순서', o: PERM, v: order(q.E, (e) => e[1]), s: '$ct$ 좌표가 작은 것부터 늘어놓는다.' }, { l: 'S′에서 일어난 순서', o: PERM, v: order(q.E, z), s: `파란 동시선이 쓸고 지나가는 차례다. $ct'$은 A $${f(z(q.E[0]))}$, B $${f(z(q.E[1]))}$, C $${f(z(q.E[2]))}$이다.` }, { l: '순서가 뒤바뀐 두 사건 사이의 간격은', o: ['시간꼴', '공간꼴'], v: '공간꼴', s: '시간꼴이면 모든 기준틀에서 순서가 같다. 순서가 바뀌려면 빛으로도 이어지지 않는 공간꼴이어야 한다.' }]; },
    before: (q, W, w) => simulFig(q, 0, w, false), dur: () => 5, draw: (q, t, W, T, m, w) => simulFig(q, t / T, w, true),
    see: '파란 선이 S′의 "지금"이다. 순서가 다르다는 것은 빛이 눈에 닿는 데 걸리는 시간 때문이 아니다. 그 시간을 모두 고친 뒤에도 순서가 다르다.',
  },
};

function laddFig(q, k, w, show) {
  const h = 236, x0 = 14, X = (b) => x0 + ((b * k + 1) / 3) * (w - 2 * x0), g = q.v + q.u, r = addv(q.u, q.v), Y = [44, 92, 140, 188];
  const row = (y, n, b, m) => txt(x0, y - 16, n, 'start') + `<path class="gh" d="M${x0} ${y}H${w - x0}"/>` + line([X(0), y - 9], [X(0), y + 9]) + m(X(b), y) + (show && k > 0.98 ? txt(w - x0, y - 16, `${f(b, n === '빛' ? 0 : 3)} c`, 'end') : '');
  return svg(w, h, '우주선, 물체, 빛의 경주', row(Y[0], '우주선', q.v, (x, y) => ship(x, y, 28)) + row(Y[1], '물체: 단순히 더한 값', g, (x, y) => dot(x, y, 7, 'axc')) + row(Y[2], '물체: 실제', r, (x, y) => dot(x, y, 7)) + row(Y[3], '빛', 1, (x, y) => dot(x, y, 4, 'med')) + txt(X(0), 226, '출발점'));
}
function lclockFig(q, k, w0, show) {
  const w = Math.min(w0, 520), g = gam(q.b), x0 = 34, x1 = 96, H = Math.min(110, (w - x1 - 34) / (2 * q.b * g)), h = H + 118, y1 = H + 58, y0 = 58, t = k * g * q.T, tri = (z) => { const m = z % 1; return 1 - Math.abs(1 - 2 * m); }, c = (2 * H) / q.T, mir = (x) => line([x - 15, y0], [x + 15, y0]) + line([x - 15, y1], [x + 15, y1]), xm = x1 + q.b * c * t, za = show && k >= 1 ? g : t / q.T, zb = Math.min(1, t / (g * q.T));
  const P = zb <= 0.5 ? [[x1, y1], [xm, y1 - H * tri(zb)]] : [[x1, y1], [x1 + (q.b * c * g * q.T) / 2, y0], [xm, y1 - H * (zb >= 1 ? 0 : tri(zb))]];
  return svg(w, h, '멈춘 빛시계와 움직이는 빛시계', mir(x0) + mir(xm) + (show ? `<path class="cv" d="${P.map((p, i) => `${i ? 'L' : 'M'}${n1(p[0])} ${n1(p[1])}`).join('')}"/>` : '') + `<path class="cv thin" d="M${x0} ${y1}V${n1(y1 - H * (za >= 0.5 ? 1 : tri(za)))}"/>` + dot(x0, y1 - H * tri(za), 5) + dot(xm, y1 - H * (zb >= 1 ? 0 : tri(zb)), 5) + txt(8, 20, `멈춘 시계 ${f(t, 1)} ns`, 'start') + txt(w - 8, 20, `움직이는 시계 ${f(t / g, 1)} ns`, 'end') + txt(8, 40, `왕복 ${f(q.T, 0)} ns`, 'start') + (show && k > 0.98 ? txt(w - 8, 40, `땅에서 잰 왕복 ${f(g * q.T)} ns`, 'end') : '') + txt(w / 2, h - 14, `거울이 오른쪽으로 ${f(q.b, 2)} c`));
}
function lentFig(q, k, w, show) {
  const W = Math.min(w, 560), b = show ? q.b * k : 0, r = boost(q.x, q.ct, b), g = r.g, xr = [Math.min(-2, q.x - 1), Math.max(7, q.x + 1)], yr = [-2, 10];
  return mink({ xr, yr, w: W, u: 'm', b: show ? b : null, s: show && k >= 1 ? 9 : 0, p: [[q.x, q.ct, show ? `P (${f(r.x)}, ${f(r.ct)})` : `P (${q.x}, ${q.ct})`, q.x > (xr[0] + xr[1]) / 2 ? -8 : 8, -9]], l: show ? [[q.x, q.ct, g * r.x, g * b * r.x, 'c2'], [q.x, q.ct, g * b * r.ct, g * r.ct, 'c2']] : [[q.x, q.ct, q.x, 0], [q.x, q.ct, 0, q.ct]] });
}
function tripFig(q, k, w, show) {
  const g = gam(q.b), h = 268, S = w * 0.44, x0 = 34, m = w * 0.5, D = S / g, t = (k * q.d) / q.b, a = 76, b = 200, L = 40, me = (n, y) => txt(12, y, n, 'start');
  const A = line([x0, a], [x0 + S, a]) + dot(x0, a, 9, 'med') + dot(x0 + S, a, 7) + txt(x0, a + 28, '지구') + txt(x0 + S, a + 28, '별') + ship(x0 + S * k, a - 17, show ? L / g : L) + txt(x0 + S / 2, a + 28, `${f(q.d)} ly`) + (show ? txt(w - 12, a - 8, `지구 시계 ${f(t)}년`, 'end') + txt(w - 12, a + 12, `우주선 시계 ${f(t / g)}년`, 'end') : '');
  const e = m - D * k, z = m + D * (1 - k), B = show ? line([e, b], [z, b]) + dot(e, b, 9, 'med') + dot(z, b, 7) + txt(e, b + 28, '지구') + (Math.abs(z - e) > 60 ? txt(z, b + 28, '별') : '') + ship(m, b - 17, L) + txt(w - 12, b + 54, `우주선에서 잰 거리 ${f(q.d / g, 2)} ly`, 'end') : txt(12, b, '예측을 확인하면 나타난다', 'start');
  return svg(w, h, '두 기준틀에서 본 여행', me('지구의 기준틀', 24) + A + `<path class="gh" d="M12 130H${w - 12}"/>` + me('우주선의 기준틀', 152) + B);
}
function muonFig(q, k, w, show) {
  const N = 80, g = gam(q.b), t = ((q.h * 1000) / (q.b * C)) * k, rnd = (i) => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); }, top = 62, bot = 272, h = 316, W = w / 2;
  const col = (x, name, tau) => { let n = 0; const D = Array.from({ length: N }, (_, i) => { const th = (((i * 37) % N) + 0.5) / N, life = -tau * Math.log(th), al = life >= t, z = show ? (al ? k : (life * k) / t) : 0, X = x + 16 + rnd(i) * (W - 32), Y = top + (bot - top) * z; if (al) n++; return al ? dot(X, Y - rnd(i + 200) * 14, 2.8, 'dt') : dot(X, Y, 1.6, 'fade'); }).join(''); return txt(x + W / 2, 20, name) + D + (show ? txt(x + W / 2, h - 12, `남은 뮤온 ${n} / ${N}`) : ''); };
  return svg(w, h, '땅으로 내려오는 뮤온', col(0, '시간 지연이 없다면', 2.2) + col(W, '실제', 2.2 * g) + line([8, bot + 6], [w - 8, bot + 6]) + `<path class="gh" d="M${n1(W)} 8V${bot}"/>` + txt(12, bot + 22, '땅', 'start') + txt(12, top - 20, `${f(q.h)} km`, 'start'));
}
function intvFig(q, k, w, show) {
  const W = Math.min(w, 500), s = q.ct ** 2 - q.x ** 2, b = s > 0 ? q.x / q.ct : s < 0 ? q.ct / q.x : 0, a = Math.sqrt(Math.abs(s)), H = Array.from({ length: 90 }, (_, i) => (i / 89) * 10).map((v) => (s > 0 ? [v, Math.hypot(v, a)] : [Math.hypot(v, a), v]));
  return mink({ xr: [-1, 10], yr: [-1, 10], w: W, u: 'm', b: show && s !== 0 ? b * k : null, c: show && s !== 0 ? [[H, 'gn']] : [], l: [[0, 0, 10, 10, 'gh', '빛', -22, 14]], p: [[0, 0, ''], [q.x, q.ct, 'P', 9, q.ct > 8 ? 14 : -7]] });
}
function simulFig(q, k, w, show) {
  const W = Math.min(w, 520), v = q.E.map((e) => boost(e[0], e[1], q.b).ct), lo = Math.min(...v) - 1, hi = Math.max(...v) + 0.6, now = lo + (hi - lo) * k, g = gam(q.b), y0 = now / g, rk = v.map((a) => v.filter((z) => z <= a).length);
  return mink({ xr: [-5, 7], yr: [-1, 9], w: W, b: q.b, u: 'm', l: show ? [[-20, y0 - 20 * q.b, 20, y0 + 20 * q.b, 'c2']] : [], p: q.E.map((e, i) => [e[0], e[1], show && now >= v[i] ? `${'ABC'[i]} (${['첫', '둘', '셋'][rk[i] - 1]}째)` : 'ABC'[i], e[0] > 4 ? -8 : 8, -8, show && now >= v[i] ? 'dt' : 'pt']) });
}
