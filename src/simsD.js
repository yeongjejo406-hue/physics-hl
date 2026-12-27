// 단원 D(장)의 예측 모드 시뮬레이션
import { frame, path } from './plot.js';
import { pick, rng, f, vec, svg, line, txt } from './simkit.js';
import { GME, REA, kepler, orbit, rise, conic } from './physics.js';
const n1 = (v) => v.toFixed(1), dot = (x, y, r = 6, c = 'dt') => `<circle class="${c}" cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}"/>`, gc = (v, n = 2) => f(v, n).replace('−', '-');
const bar = (x, y, w, n, v, top, u, c, d = 1) => txt(x, y, n, 'start') + `<rect class="${c}" x="${n1(x)}" y="${y + 6}" width="${n1((Math.abs(v) / top) * w)}" height="13"/>` + txt(x + w, y, `${f(v, d)} ${u}`, 'end');

export const D_SIMS = {
  gzero: {
    t: '두 천체 사이의 장', d: '두 천체를 잇는 선 위에서 중력장의 세기가 0인 점을 예측한다. 질량은 지구 질량의 배수다.',
    p: { a: ['왼쪽 천체의 질량', '배', 1, 50, 1], b: ['오른쪽 천체의 질량', '배', 1, 50, 1], d: ['중심 사이의 거리', '만 km', 20, 100, 5] },
    fresh: () => ({ a: pick([1, 4, 9, 16, 25, 36, 2, 10]), b: pick([1, 4, 9, 3, 20]), d: rng(20, 100, 5) }),
    ask(q) { const k = Math.sqrt(q.b / q.a), x = q.d / (1 + k); return [{ l: '왼쪽 천체에서 그 점까지의 거리', u: '만 km', v: x, tol: 0.8, s: `$\\dfrac{${q.a}}{x^2}=\\dfrac{${q.b}}{(${q.d}-x)^2}$에서 $\\dfrac{${q.d}-x}x=\\sqrt{\\dfrac{${q.b}}{${q.a}}}=${f(k, 2)}$이다.` }, { l: '그 점의 중력 퍼텐셜은', o: ['0이다', '음수이고 선 위에서 최대다', '음수이고 선 위에서 최소다'], v: '음수이고 선 위에서 최대다', s: '퍼텐셜 그래프의 기울기가 0인 꼭대기다. 두 천체의 퍼텐셜은 모두 음수라서 더해도 0이 되지 않는다.' }]; },
    before: (q, W, w) => gzeroFig(q, 0, w, false), dur: () => 4, draw: (q, t, W, T, m, w) => gzeroFig(q, t / T, w, true),
    see: '화살표가 장의 방향과 세기다. 꼭대기의 왼쪽에서는 왼쪽 천체로, 오른쪽에서는 오른쪽 천체로 당겨진다. 0인 점은 질량이 작은 천체에 더 가깝다.',
  },
  kepler: {
    t: '타원 궤도와 케플러 법칙', d: '행성이 태양을 한 초점으로 하는 타원을 돈다. 주기와, 가장 가까운 점과 가장 먼 점의 속력의 비를 예측한다.',
    p: { a: ['긴반지름', 'AU', 0.4, 10, 0.2], e: ['이심률', '', 0, 0.8, 0.05] },
    fresh: () => ({ a: pick([0.4, 1.6, 2, 3, 4, 5.2, 9]), e: rng(0.1, 0.7, 0.05) }),
    ask(q) { return [{ l: '공전 주기', u: '년', v: q.a ** 1.5, tol: 0.1, s: `$T^2\\propto a^3$. 지구($1\\,\\mathrm{AU}$, 1년)와 견주면 $T=${f(q.a)}^{3/2}$이다.` }, { l: '가장 빠른 속력 ÷ 가장 느린 속력', u: '', n: 2, v: (1 + q.e) / (1 - q.e), tol: 0.06, s: `두 점에서 $r_1v_1=r_2v_2$이고 거리의 비가 $\\dfrac{1+${f(q.e, 2)}}{1-${f(q.e, 2)}}$이다.` }, { l: '같은 시간 동안 쓸고 지나가는 넓이는', o: ['가까울 때 더 크다', '언제나 같다', '멀 때 더 크다'], v: '언제나 같다', s: '케플러의 제2법칙이다. 각운동량이 보존되기 때문이다.' }]; },
    before: (q, W, w) => keplerFig(q, 0, w, false), dur: () => 7, draw: (q, t, W, T, m, w) => keplerFig(q, t / T, w, true),
    see: '색칠한 부채꼴은 주기의 12분의 1 동안 쓸고 간 넓이다. 모양은 다르지만 넓이가 모두 같다. 가까울 때는 짧고 넓게, 멀 때는 길고 좁게 쓴다.',
  },
  orbit: {
    t: '원 궤도의 속력과 에너지', d: '지구 둘레의 원 궤도다. 높이를 보고 속력과 주기를 예측한다. 에너지는 위성 1 kg의 값이다.',
    p: { h: ['높이', 'km', 200, 36000, 200] },
    fresh: () => ({ h: pick([400, 800, 2000, 6400, 12000, 20200, 35800]) }),
    ask(q) { const o = orbit(q.h * 1000); return [{ l: '궤도 속력', u: 'km s⁻¹', n: 2, v: o.v / 1000, tol: 0.05, s: `$v=\\sqrt{\\dfrac{GM}r}$, $r=(6370+${q.h})\\,\\mathrm{km}$` }, { l: '공전 주기', u: '시간', n: 2, v: o.T / 3600, tol: 0.05, s: `$T=\\dfrac{2\\pi r}v=\\dfrac{2\\pi\\times${f(o.r / 1000, 0)}}{${f(o.v / 1000, 2)}}\\,\\mathrm s$` }, { l: '더 높은 원 궤도로 옮기면', o: ['속력과 전체 에너지가 모두 커진다', '속력은 줄고 전체 에너지는 커진다', '속력은 커지고 전체 에너지는 준다'], v: '속력은 줄고 전체 에너지는 커진다', s: '$E=-\\dfrac{GMm}{2r}$이라서 $r$이 커지면 0에 가까워진다(커진다). 운동 에너지는 $\\dfrac{GMm}{2r}$이라 작아진다.' }]; },
    before: (q, W, w) => orbitFig(q, 0, w, false), dur: () => 5, draw: (q, t, W, T, m, w) => orbitFig(q, t / T, w, true),
    see: '세 막대의 비는 언제나 $E_k:|E_p|:|E|=1:2:1$이다. 전체 에너지가 음수라는 것은 지구에 묶여 있다는 뜻이다.',
  },
  launch: {
    t: '퍼텐셜 우물에서 쏘아 올리기', d: '지구 표면에서 연직 위로 물체를 쏜다. 공기 저항은 없다. 물체가 어디까지 가는지 예측한다.',
    p: { v: ['발사 속력', 'km s⁻¹', 1, 14, 0.2] },
    fresh: () => ({ v: pick([rng(3, 11, 0.2), rng(3, 11, 0.2), rng(11.4, 14, 0.2)]) }),
    ask(q) { const s = rise(q.v * 1000), k = (q.v * q.v) / 2, O = ['다시 떨어진다', '지구를 벗어난다']; return [{ l: '1 kg의 처음 운동 에너지', u: 'MJ', v: k, tol: 0.4, s: `$\\tfrac12v^2=\\tfrac12(${f(q.v)}\\times10^3)^2$` }, { l: '물체는', o: O, v: O[s.h === undefined ? 1 : 0], s: `표면의 퍼텐셜은 $-62.5\\,\\mathrm{MJ\\,kg^{-1}}$이다. 더하면 $${gc(s.E / 1e6, 1)}\\,\\mathrm{MJ\\,kg^{-1}}$이다. 음수이면 되돌아온다.` }, s.h === undefined ? { l: '아주 먼 곳에서 남은 속력', u: 'km s⁻¹', n: 1, v: s.u / 1000, tol: 0.2, s: `$\\tfrac12u^2=${f(s.E / 1e6)}\\,\\mathrm{MJ}$` } : { l: '최고 높이', u: '천 km', n: 2, v: s.h / 1e6, tol: 0.08, s: `최고점에서 $-\\dfrac{GM}r=${gc(s.E / 1e6, 1)}\\,\\mathrm{MJ\\,kg^{-1}}$이다. $r=${f((s.h + REA) / 1e6, 2)}\\times10^6\\,\\mathrm m$에서 지구의 반지름을 뺀다.` }]; },
    before: (q, W, w) => launchFig(q, 0, w, false), dur: () => 4, draw: (q, t, W, T, m, w) => launchFig(q, t / T, w, true),
    see: '점선이 전체 에너지다. 곡선과 점선 사이의 간격이 운동 에너지이고, 둘이 만나는 곳에서 멈춘다. 전체 에너지가 0 이상이면 만나지 않는다.',
  },
  cannon: {
    t: '수평으로 쏜 포탄의 길', d: '높은 곳에서 수평으로 물체를 쏜다. 공기 저항은 없다. 속력에 따라 어떤 길을 가는지 예측한다.',
    p: { h: ['발사 높이', 'km', 200, 5000, 200], v: ['발사 속력', 'km s⁻¹', 2, 12, 0.1] },
    fresh: () => { const h = rng(200, 3000, 200), c = Math.sqrt(GME / (REA + h * 1000)) / 1000; return { h, v: +(c * pick([0.5, 0.7, 0.85, 1.1, 1.25, 1.45])).toFixed(1) }; },
    ask(q) { const r = REA + q.h * 1000, c = Math.sqrt(GME / r) / 1000, k = conic(r, q.v * 1000), O = ['땅에 떨어진다', '원 궤도를 돈다', '타원 궤도를 돈다', '지구를 벗어난다']; return [{ l: '이 높이의 원 궤도 속력', u: 'km s⁻¹', n: 2, v: c, tol: 0.06, s: `$\\sqrt{\\dfrac{GM}r}$, $r=(6370+${q.h})\\,\\mathrm{km}$` }, { l: '이 높이의 탈출 속력', u: 'km s⁻¹', n: 2, v: c * Math.SQRT2, tol: 0.08, s: `$\\sqrt{\\dfrac{2GM}r}=\\sqrt2\\times${f(c, 2)}$` }, { l: `${f(q.v)} km s⁻¹로 쏜 물체는`, o: O, v: O[k.kind], s: k.kind === 0 ? '원 궤도 속력보다 느려 지구 쪽으로 휘고, 가장 가까운 점이 땅속이다.' : k.kind === 1 ? '원 궤도 속력과 같다.' : k.kind === 3 ? '탈출 속력 이상이다. 되돌아오지 않는다.' : q.v < c ? '원 궤도 속력보다 조금 느리다. 지구에 가까워지지만 땅에 닿지는 않는다.' : '원 궤도 속력보다 빠르고 탈출 속력보다 느리다. 멀어졌다가 되돌아온다.' }]; },
    before: (q, W, w) => cannonFig(q, 0, w, false), dur: () => 6, draw: (q, t, W, T, m, w) => cannonFig(q, t / T, w, true),
    see: '탈출 속력은 원 궤도 속력의 $\\sqrt2$배이고 물체의 질량과 관계없다. 원 궤도를 도는 물체는 끊임없이 떨어지고 있지만 땅이 같은 만큼 휘어 있어 닿지 않는다.',
  },
  drag2: {
    t: '대기 저항과 낮아지는 궤도', d: '저항으로 위성의 궤도가 천천히 낮아진다. 처음과 나중의 속력과 에너지의 변화를 예측한다. 에너지는 1 kg의 값이다.',
    p: { a: ['처음 높이', 'km', 300, 1500, 50], b: ['나중 높이', 'km', 150, 1000, 50] },
    fresh: () => { const b = rng(150, 500, 50); return { a: b + rng(100, 900, 50), b }; },
    ask(q) { const a = orbit(Math.max(q.a, q.b) * 1000), b = orbit(Math.min(q.a, q.b) * 1000); return [{ l: '처음 속력', u: 'km s⁻¹', n: 2, v: a.v / 1000, tol: 0.04, s: `$\\sqrt{\\dfrac{GM}{(6370+${Math.max(q.a, q.b)})\\,\\mathrm{km}}}$` }, { l: '나중 속력', u: 'km s⁻¹', n: 2, v: b.v / 1000, tol: 0.04, s: `$\\sqrt{\\dfrac{GM}{(6370+${Math.min(q.a, q.b)})\\,\\mathrm{km}}}$. 더 빨라졌다.` }, { l: '1 kg이 잃은 역학적 에너지', u: 'MJ', n: 2, v: (a.e - b.e) / 1e6, tol: 0.08, s: `$\\dfrac{GM}2\\left(\\dfrac1{r_2}-\\dfrac1{r_1}\\right)$. 퍼텐셜 에너지는 $${f((a.p - b.p) / 1e6, 2)}$ 줄고 운동 에너지는 $${f((b.k - a.k) / 1e6, 2)}$ 늘었다(MJ).` }]; },
    before: (q, W, w) => drag2Fig(q, 0, w, false), dur: () => 5, draw: (q, t, W, T, m, w) => drag2Fig(q, t / T, w, true),
    see: '저항은 움직임을 막는데 위성은 빨라진다. 낮아지며 줄어든 퍼텐셜 에너지의 절반은 열이 되고 나머지 절반이 운동 에너지가 되기 때문이다. 그림의 높이는 크게 과장했다.',
  },
};

function gzeroFig(q, k, w, show) {
  const V = (x) => -q.a / x - q.b / (q.d - x), x0 = q.d / (1 + Math.sqrt(q.b / q.a)), top = V(x0), lo = top * 3.2, N = 240, P = Array.from({ length: N + 1 }, (_, i) => q.d * (0.004 + (0.992 * i) / N)).map((x) => [x, V(x)]).filter((p) => p[1] >= lo), a = P[0][0], b = P.at(-1)[0], x = a + (b - a) * (0.03 + 0.94 * k), F = -q.a / (x * x) + q.b / (q.d - x) ** 2, F0 = q.a / (x0 * x0) + q.b / (q.d - x0) ** 2, L = Math.sign(F) * Math.min(70, 34 * Math.sqrt(Math.abs(F) / F0) + (Math.abs(F) / F0 > 0.004 ? 6 : 0));
  return frame({ xr: [0, q.d], yr: [lo, 0], xl: '왼쪽 천체에서의 거리 / 만 km', yl: '퍼텐셜 (상대값)', w, h: 330, label: '두 천체 사이의 중력 퍼텐셜' }, (X, Y) => dot(X(0), Y(lo) - 2, 5 + 2.2 * Math.sqrt(q.a), 'med') + dot(X(q.d), Y(lo) - 2, 5 + 2.2 * Math.sqrt(q.b), 'med') + (show ? `<path class="cv" d="${path(P, X, Y)}"/><path class="gh" d="M${n1(X(x0))} ${n1(Y(lo))}V${n1(Y(top))}"/>` + dot(X(x), Y(Math.max(lo, V(x))), 6) + vec(X(x), Y(lo) - 26, L > 0 ? Math.min(L, X(q.d) - X(x) - 4) : Math.max(L, X(0) - X(x) + 4), 0, '', 'ar') + dot(X(x), Y(lo) - 26, 4) + (k > 0.98 ? txt(X(x0), Y(top) - 9, `장의 세기 0, ${f(x0)}만 km`) : '') : ''));
}
function keplerFig(q, k, w, show) {
  const h = 330, A = Math.min((w - 40) / 2, 260), S = Math.min(A, (h / 2 - 22) / Math.sqrt(1 - q.e ** 2)), c = [w / 2 + q.e * S, h / 2], P = (M) => { const p = kepler(M, q.e); return [c[0] + p.x * S, c[1] - p.y * S]; }, p = P(2 * Math.PI * k), B = S * Math.sqrt(1 - q.e ** 2), sec = [];
  if (show) for (let i = 0; i < 12; i += 1) { const a = i / 12, b = Math.min(k, (i + 1) / 12); if (b <= a) break; if (i % 2) continue; const pts = Array.from({ length: 13 }, (_, j) => P(2 * Math.PI * (a + ((b - a) * j) / 12))); sec.push(`<path class="pos" d="M${n1(c[0])} ${n1(c[1])}L${pts.map((z) => z.map(n1).join(' ')).join('L')}Z"/>`); }
  return svg(w, h, '타원 궤도를 도는 행성', sec.join('') + `<ellipse class="axl" cx="${n1(w / 2)}" cy="${h / 2}" rx="${n1(S)}" ry="${n1(B)}"/><path class="gh" d="M${n1(w / 2 - S)} ${h / 2}H${n1(w / 2 + S)}"/>` + dot(c[0], c[1], 10, 'tg2') + txt(c[0], c[1] + 26, '태양') + dot(p[0], p[1], 6, 'med') + txt(12, 18, `긴반지름 ${f(q.a)} AU`, 'start') + (show ? txt(w - 12, 18, `${f(k * q.a ** 1.5, 2)}년`, 'end') : ''));
}
function orbitFig(q, k, w, show) {
  const o = orbit(q.h * 1000), h = 320, wide = w > 520, D = wide ? Math.min(290, w * 0.5) : Math.min(210, w * 0.62), c = [wide ? D / 2 + 14 : w / 2, wide ? h / 2 : D / 2 + 8], S = (D / 2 - 8) / o.r, R = o.r * S, a = Math.PI / 2 - 2 * Math.PI * k * 1.25, H = wide ? h : D + 172, bx = wide ? D + 50 : 14, bw = w - bx - 14, y = wide ? 80 : D + 44, top = Math.abs(o.p) / 1e6;
  return svg(w, H, '지구를 도는 위성', dot(c[0], c[1], REA * S, 'pos') + txt(c[0], c[1] + 4, '지구') + `<circle class="gh" cx="${n1(c[0])}" cy="${n1(c[1])}" r="${n1(R)}"/>` + dot(c[0] + R * Math.cos(a), c[1] - R * Math.sin(a), 6) + (show ? vec(c[0] + R * Math.cos(a), c[1] - R * Math.sin(a), 34 * Math.sin(a), 34 * Math.cos(a), '', 'ar') + bar(bx, y, bw, '운동 에너지', o.k / 1e6, top, 'MJ', 'med') + bar(bx, y + 44, bw, '퍼텐셜 에너지', o.p / 1e6, top, 'MJ', 'neg') + bar(bx, y + 88, bw, '전체 에너지', o.e / 1e6, top, 'MJ', 'pos') : txt(bx, y, `높이 ${q.h} km`, 'start')));
}
function launchFig(q, k, w, show) {
  const s = rise(q.v * 1000), E = s.E / 1e6, end = s.h === undefined ? 60 : Math.max(16, Math.min(60, ((s.h + REA) / 1e6) * 1.25)), R = REA / 1e6, G = GME / 1e12, P = Array.from({ length: 160 }, (_, i) => R + ((end - R) * i) / 159).map((r) => [r, -G / r]), rm = s.h === undefined ? end : (s.h + REA) / 1e6, r = R + (Math.min(rm, end) - R) * (1 - (1 - k) ** 2);
  return frame({ xr: [0, end], yr: [-70, show && E > 0 ? Math.max(10, E * 1.3) : 10], xl: '지구 중심에서의 거리 / 천 km', yl: '1 kg의 에너지 / MJ', w, h: 320, label: '지구의 퍼텐셜 우물' }, (X, Y) => `<path class="pos" d="M${n1(X(0))} ${n1(Y(0))}H${n1(X(R))}V${n1(Y(-70))}H${n1(X(0))}Z"/>` + `<path class="cv" d="${path(P, X, Y)}"/>` + (show ? `<path class="c2" d="${path([[R, E], [rm > end ? end : rm, E]], X, Y)}"/><path class="gh" d="${path([[r, -G / r], [r, E]], X, Y)}"/>` : '') + dot(X(show ? r : R), Y(-G / (show ? r : R)), 6) + (show ? txt(X(end) - 4, Y(-70) - 30, `높이 ${f(r - R, 1)}천 km`, 'end') + txt(X(end) - 4, Y(-70) - 12, `속력 ${f(Math.sqrt(Math.max(0, 2 * (E + G / r))), 1)} km s⁻¹`, 'end') : ''));
}
function cannonFig(q, k, w, show) {
  const r0 = REA + q.h * 1000, c = conic(r0, q.v * 1000), h = 360, far = c.kind === 3 ? r0 * 5 : c.kind === 0 ? r0 : Math.max(r0, c.far), W = Math.min(w, 560), S = Math.min((W / 2 - 14) / Math.max(r0 * 1.05, c.kind === 3 ? r0 * 3 : (r0 + far) / 2), (h - 40) / (c.kind === 0 ? 2.1 * r0 : c.kind === 3 ? r0 * 5 : r0 * 1.12 + far)), cx = w / 2, cy = 22 + r0 * S * 1.06, r = (t) => c.p / (1 + c.s * Math.cos(t)), P = [[0, r0]];
  let t = 0; const tm = c.kind === 3 ? Math.acos(-1 / Math.max(1.0001, c.s)) - 0.02 : 2 * Math.PI, N = 900; let tau = 0; const pts = [[0, 0]];
  for (let i = 1; i <= N; i++) { const a = (tm * i) / N, R = r(a); if (R < REA || R > r0 * 9) break; tau += (tm / N) * R * R; pts.push([a, tau]); }
  const now = pts.at(-1)[1] * k, cut = show ? pts.filter((z) => z[1] <= now) : [pts[0]]; t = cut.at(-1)[0]; P.length = 0; for (const [a] of cut) P.push([cx + r(a) * S * Math.sin(a), cy - r(a) * S * Math.cos(a)]);
  return svg(w, h, '수평으로 쏜 물체의 길', dot(cx, cy, REA * S, 'pos') + txt(cx, cy + 4, '지구') + `<circle class="gh" cx="${n1(cx)}" cy="${n1(cy)}" r="${n1(r0 * S)}"/>` + (P.length > 1 ? `<path class="cv" d="M${P.map((z) => z.map(n1).join(' ')).join('L')}"/>` : '') + dot(P.at(-1)[0], P.at(-1)[1], 6) + (show ? '' : vec(cx, cy - r0 * S, 44, 0, '', 'ar')) + txt(12, h - 10, show ? `지구 중심에서 ${f(r(t) / 1e6, 1)}천 km, 속력 ${f(c.L / r(t) / 1000 / Math.max(1e-9, Math.sin(Math.atan2(1 + c.s * Math.cos(t), c.s * Math.sin(t)))), 1)} km s⁻¹` : `점선은 높이 ${q.h} km의 원 궤도`, 'start'));
}
function drag2Fig(q, k, w, show) {
  const A = Math.max(q.a, q.b), B = Math.min(q.a, q.b), z = A + (B - A) * k, o = orbit(z * 1000), h = 330, wide = w > 520, D = wide ? 290 : Math.min(230, w * 0.7), c = [wide ? D / 2 + 14 : w / 2, wide ? h / 2 : D / 2 + 6], Re = D * 0.26, R = (H) => Re + ((D / 2 - 10 - Re) * (0.25 + 0.75 * (H / 1500))), n = 5, a = (u) => Math.PI / 2 - 2 * Math.PI * n * u, Np = Math.max(2, Math.round(400 * k)), P = Array.from({ length: Np }, (_, i) => (k * i) / (Np - 1)).map((u) => { const g = R(A + (B - A) * u); return [c[0] + g * Math.cos(a(u)), c[1] - g * Math.sin(a(u))]; }), H = wide ? h : D + 178, bx = wide ? D + 50 : 14, bw = w - bx - 14, y = wide ? 80 : D + 48, top = Math.abs(orbit(B * 1000).p) / 1e6;
  return svg(w, H, '낮아지는 궤도', dot(c[0], c[1], Re, 'pos') + txt(c[0], c[1] + 4, '지구') + `<circle class="gh" cx="${n1(c[0])}" cy="${n1(c[1])}" r="${n1(R(A))}"/>` + (show && k > 0 ? `<path class="cv thin" d="M${P.map((p) => p.map(n1).join(' ')).join('L')}"/>` + dot(P.at(-1)[0], P.at(-1)[1], 6) : dot(c[0], c[1] - R(A), 6)) + (show ? txt(bx, y - 26, `높이 ${f(z, 0)} km, 속력 ${f(o.v / 1000, 3)} km s⁻¹`, 'start') + bar(bx, y, bw, '운동 에너지', o.k / 1e6, top, 'MJ', 'med', 2) + bar(bx, y + 44, bw, '퍼텐셜 에너지', o.p / 1e6, top, 'MJ', 'neg', 2) + bar(bx, y + 88, bw, '전체 에너지', o.e / 1e6, top, 'MJ', 'pos', 2) : txt(bx, y, `높이 ${A} km에서 ${B} km로`, 'start')));
}
