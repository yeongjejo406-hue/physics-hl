// E.2(양자물리)의 예측 모드 시뮬레이션
import { pick, rng, f, vec, svg, txt, seg, dot, graph, curve, sci } from './simkit.js';
import { compton, deBroglie, slits } from './physics.js';
const n1 = (v) => v.toFixed(1), rad = (a) => (a * Math.PI) / 180;
const METAL = [['세슘', 2.1], ['나트륨', 2.3], ['칼슘', 2.9], ['마그네슘', 3.7], ['아연', 4.3], ['구리', 4.7]];
const pe = (q) => { const E = 1240 / q.L, K = E - q.W; return { E, K, on: K > 1e-9, f: 3000 / q.L }; };
/** (x, y)에서 각 a로 나아가는 물결. 길이 len, 파장 wl(화면 단위) */
const wavy = (x, y, a, len, wl, cls = 'ar', amp = 5) => { let s = ''; const n = Math.ceil(len / 1.5), c = Math.cos(a), d = Math.sin(a); for (let i = 0; i <= n; i++) { const u = (len * i) / n, v = amp * Math.sin((2 * Math.PI * u) / wl) * Math.min(1, u / 6, (len - u) / 6); s += `${i ? 'L' : 'M'}${n1(x + u * c - v * d)} ${n1(y + u * d + v * c)}`; } return `<path class="${cls}" style="stroke-width:1.8" d="${s}"/>`; };

export const E2_SIMS = {
  photo: {
    t: '광전효과', d: '단색광을 금속에 비춘다. 전자가 나오는지, 나온다면 최대 운동 에너지가 얼마인지 예측한다.',
    p: { L: ['빛의 파장', 'nm', 150, 700, 10], W: ['금속의 일함수', 'eV', 2, 6.4, 0.1] },
    fresh: () => ({ L: rng(180, 600, 10), W: pick(METAL)[1] }),
    ask(q) { const p = pe(q), O = ['나온다', '나오지 않는다']; return [{ l: '광자의 에너지', u: 'eV', n: 2, v: p.E, tol: 0.02, s: `$\\dfrac{hc}\\lambda=\\dfrac{1.24\\times10^{-6}}{${q.L}\\times10^{-9}}$` }, { l: '전자는', o: O, v: O[p.on ? 0 : 1], s: `광자의 에너지 ${f(p.E, 2)} eV가 일함수 ${f(q.W)} eV보다 ${p.on ? '크다' : '작다'}.` }, { l: '최대 운동 에너지(나오지 않으면 0)', u: 'eV', n: 2, v: p.on ? p.K : 0, tol: 0.02, s: p.on ? `$E_{\\max}=hf-\\Phi=${f(p.E, 2)}-${f(q.W)}$` : '나오는 전자가 없다.' }, { l: '빛의 세기를 두 배로 하면', o: p.on ? ['전자가 더 빨라진다', '전자가 더 많이 나온다', '아무것도 바뀌지 않는다'] : ['전자가 나오기 시작한다', '여전히 나오지 않는다'], v: p.on ? '전자가 더 많이 나온다' : '여전히 나오지 않는다', s: '세기는 광자의 수를 바꾼다. 광자 하나의 에너지는 그대로다.' }, { l: '금속만 바꾸면 그래프의 직선은', o: ['기울기가 바뀐다', '나란히 옮겨진다'], v: '나란히 옮겨진다', s: '기울기는 언제나 $h$다. 절편만 $-\\Phi$로 바뀐다.' }]; },
    before: (q, W, w) => photoFig(q, 0, w, false), dur: () => 4, draw: (q, t, W, T, m, w) => photoFig(q, t / T, w, true),
    see: '전자의 화살표는 가장 빠른 전자의 속력이다. 표면보다 깊은 곳의 전자는 더 느리게 나온다. 그래서 최대라는 말이 붙는다.',
  },
  pcurr: {
    t: '광전류와 저지 전압', d: '광전관에 빛을 비추고 전압을 바꾸며 전류를 잰다. 광자 1000개마다 전자 하나가 나온다고 놓는다.',
    p: { L: ['빛의 파장', 'nm', 200, 500, 10], W: ['음극의 일함수', 'eV', 2, 4.5, 0.1], P: ['빛의 일률', 'mW', 0.1, 2, 0.1] },
    fresh: () => { const W = pick([2.1, 2.3, 2.3, 2.9]); return { W, L: rng(200, Math.min(500, Math.floor(1240 / (W + 0.3) / 10) * 10), 10), P: rng(0.2, 2, 0.1) }; },
    ask(q) { const p = pe(q), n = (q.P * 1e-3) / (p.E * 1.6e-19), I = p.on ? (n / 1000) * 1.6e-19 : 0; return [{ l: '저지 전압(전자가 나오지 않으면 0)', u: 'V', n: 2, v: p.on ? p.K : 0, tol: 0.02, s: `$eV_s=hf-\\Phi=${f(p.E, 2)}-${f(q.W)}$ (eV)` }, { l: '1초에 닿는 광자', u: '×10¹⁵개', n: 2, v: n / 1e15, tol: Math.max(0.01, n / 1e15 * 0.012), s: `$\\dfrac{${f(q.P)}\\times10^{-3}}{${f(p.E, 2)}\\times1.6\\times10^{-19}}$` }, { l: '최대 전류', u: 'μA', n: 3, v: I * 1e6, tol: Math.max(0.002, I * 1e6 * 0.02), s: '1초에 나오는 전자의 수에 $e$를 곱한다.' }, { l: '일률만 두 배로 하면 저지 전압은', o: ['두 배가 된다', '그대로다'], v: '그대로다', s: '광자의 수만 늘어난다. 최대 전류는 두 배가 된다.' }, { l: '일률은 그대로 두고 파장을 줄이면 최대 전류는', o: ['커진다', '그대로다', '작아진다'], v: '작아진다', s: '광자 하나의 에너지가 커져 같은 일률에 든 광자의 수가 준다. 저지 전압은 커진다.' }]; },
    before: (q, W, w) => pcFig(q, 0, w, false), dur: () => 4, draw: (q, t, W, T, m, w) => pcFig(q, t / T, w, true),
    see: '회색 점선은 일률이 두 배일 때, 파랑 점선은 같은 일률에서 파장이 $\\frac45$배일 때다. 곡선이 완만하게 줄어드는 것은 나온 전자의 속력과 방향이 여러 가지이기 때문이다. 휘어진 모양은 어림이다.',
  },
  compton: {
    t: '콤프턴 산란', d: 'X선 광자가 멈춰 있는 자유 전자와 충돌한다. 산란된 광자의 파장과 전자가 얻은 에너지를 예측한다.',
    p: { E: ['광자의 에너지', 'keV', 10, 200, 5], a: ['산란 각', '°', 0, 180, 5] },
    fresh: () => ({ E: rng(15, 100, 5), a: pick([30, 45, 60, 90, 90, 120, 135, 150, 180]) }),
    ask(q) { const c = compton(q.E, q.a); return [{ l: '파장의 변화', u: 'pm', n: 2, v: c.dl, tol: 0.03, s: `$\\dfrac h{m_ec}(1-\\cos\\theta)=2.43\\times(1-\\cos${q.a}^\\circ)$ pm` }, { l: '산란된 광자의 파장', u: 'pm', n: 1, v: c.lf, tol: Math.max(0.1, c.lf * 0.004), s: `처음 파장은 $\\dfrac{1.24\\times10^{-6}}{${q.E}\\times10^3}=${f(c.li)}$ pm다.` }, { l: '전자가 얻은 에너지', u: 'keV', n: 2, v: c.K, tol: Math.max(0.03, c.K * 0.03), s: `${q.E} keV − ${f(c.Ef, 2)} keV` }, { l: '광자의 에너지를 두 배로 하면 파장의 변화는', o: ['두 배가 된다', '그대로다', '절반이 된다'], v: '그대로다', s: '파장의 변화는 각에만 달려 있다. 다만 변화의 **비율**은 커진다.' }, { l: '파장의 변화가 가장 큰 산란 각은', o: ['90°', '180°'], v: '180°', s: '$1-\\cos180^\\circ=2$로 가장 크다.' }]; },
    before: (q, W, w) => compFig(q, 0, w, false), dur: () => 4, draw: (q, t, W, T, m, w) => compFig(q, t / T, w, true),
    see: '산란된 광자의 물결이 더 길다. 왼쪽 봉우리는 원자 전체에 산란되어 파장이 거의 변하지 않은 X선이다. 가시광선에서도 변화의 크기는 같지만 비율이 너무 작아 보이지 않는다.',
  },
  broglie: {
    t: '전자 회절', d: '정지한 전자를 전압으로 가속해 얇은 흑연에 쏜다. 흑연의 원자면 간격은 0.213 nm, 스크린까지의 거리는 14 cm다.',
    p: { V: ['가속 전압', 'V', 1000, 8000, 100] }, fresh: () => ({ V: rng(1500, 7000, 100) }),
    ask(q) { const L = deBroglie(q.V), r = 14 * Math.tan(Math.asin(L / 2.13e-10)); return [{ l: '전자의 드브로이 파장', u: 'pm', n: 1, v: L * 1e12, tol: 0.2, s: `$\\dfrac h{\\sqrt{2m_eeV}}=\\dfrac{6.63\\times10^{-34}}{\\sqrt{2\\times9.11\\times10^{-31}\\times1.6\\times10^{-19}\\times${q.V}}}$` }, { l: '첫째 고리의 반지름', u: 'cm', n: 2, v: r, tol: 0.03, s: '$\\lambda=d\\sin\\theta$로 각을 구하고 $14\\tan\\theta$를 계산한다.' }, { l: '전압을 올리면 고리는', o: ['커진다', '그대로다', '작아진다'], v: '작아진다', s: '전자가 빨라져 파장이 짧아진다. 휘는 각도 작아진다.' }, { l: '전압을 4배로 하면 파장은', o: ['$\\frac14$배', '절반', '2배'].map((v) => v.replace('$\\frac14$배', '4분의 1')), v: '절반', s: '파장은 $\\dfrac1{\\sqrt V}$에 비례한다.' }, { l: '같은 전압으로 가속한 양성자의 파장은', o: ['더 길다', '같다', '더 짧다'], v: '더 짧다', s: '운동 에너지가 같으면 질량이 클수록 운동량이 크다.' }]; },
    before: (q, W, w) => brFig(q, 0, w, false), dur: () => 4, draw: (q, t, W, T, m, w) => brFig(q, t / T, w, true),
    see: '바깥 고리는 간격이 0.123 nm인 다른 원자면이 만든다. 전자가 입자로만 행동한다면 가운데 점 하나만 보일 것이다.',
  },
  onebyone: {
    t: '전자를 하나씩 보내는 이중 슬릿', d: '전자를 한 번에 하나씩 두 슬릿에 보낸다. 점이 쌓이면 어떤 모습이 되는지 예측한다.',
    p: { V: ['가속 전압', 'kV', 10, 100, 5], d: ['슬릿 사이의 거리', 'μm', 0.2, 1, 0.1], D: ['스크린까지의 거리', 'm', 0.5, 2, 0.1] },
    fresh: () => ({ V: rng(10, 80, 5), d: rng(0.3, 0.9, 0.1), D: rng(0.8, 2, 0.1) }),
    ask(q) { const L = deBroglie(q.V * 1000), s = (L * q.D) / (q.d * 1e-6), O = ['슬릿 모양의 두 줄', '여러 줄의 간섭무늬', '고르게 퍼진 점']; return [{ l: '전자의 드브로이 파장', u: 'pm', n: 2, v: L * 1e12, tol: 0.06, s: `$\\dfrac h{\\sqrt{2m_eeV}}$, $V=${q.V}\\times10^3$ V` }, { l: '밝은 줄 사이의 간격', u: 'μm', n: 1, v: s * 1e6, tol: Math.max(0.2, s * 1e6 * 0.015), s: `$s=\\dfrac{\\lambda D}d=\\dfrac{${f(L * 1e12, 2)}\\times10^{-12}\\times${f(q.D)}}{${f(q.d)}\\times10^{-6}}$` }, { l: '한 번에 하나씩 보내 점이 많이 쌓이면', o: O, v: O[1], s: '닿을 확률이 파동의 간섭으로 정해진다.' }, { l: '전자 하나가 닿을 곳은', o: ['미리 알 수 있다', '확률만 알 수 있다'], v: '확률만 알 수 있다', s: '하나하나는 점으로 닿고 순서에는 규칙이 없다.' }, { l: '어느 슬릿을 지났는지 재면', o: ['무늬가 더 뚜렷해진다', '무늬가 사라진다'], v: '무늬가 사라진다', s: '재는 일이 전자를 바꾼다.' }]; },
    before: (q, W, w) => obFig(q, 0, w, false), dur: () => 7, draw: (q, t, W, T, m, w) => obFig(q, t / T, w, true),
    see: '전자가 서로 부딪혀 무늬가 생긴 것이 아니다. 한 번에 하나씩만 지나갔다. 처음 몇십 개로는 무늬를 알아볼 수 없다. 상대론 효과는 넣지 않았다.',
  },
};

function photoFig(q, k, w, show) {
  const h = 430, p = pe(q), x0 = w * 0.16, x1 = Math.min(w * 0.84, x0 + 360), y = 150, cx = (x0 + x1) / 2, wl = 8 + (q.L / 700) * 22, hitX = cx - 30, len = 110, ph = Math.min(1, k / 0.45), a = rad(55), ex = Math.max(0, (k - 0.45) / 0.55), sp = p.on ? 34 + 46 * Math.sqrt(p.K / 4) : 0, g = graph([52, 214, w - 16, 372], [0, 20], [-7, 8], 'f / 10¹⁴ Hz', 'E_max / eV', [0, 5, 10, 15, 20], [-6, -4, -2, 0, 2, 4, 6]), hh = 1240 / 3000, f0 = q.W / hh;
  const tip = [hitX - (1 - ph) * 90 * Math.cos(a), y - (1 - ph) * 90 * Math.sin(a)], metal = METAL.find((m) => m[1] === q.W);
  return svg(w, h, '광전효과', `<rect class="res" x="${n1(x0)}" y="${y}" width="${n1(x1 - x0)}" height="22"/>` + txt(cx, y + 40, `${metal ? metal[0] : '금속'} (일함수 ${f(q.W)} eV)`) + (ph < 1 || !show ? wavy(tip[0] - len * Math.cos(a), tip[1] - len * Math.sin(a), a, len, wl) : '') + [-0.34, -0.12, 0.14, 0.36].map((d) => dot(cx + d * (x1 - x0), y + 11, 4, 'chg')).join('') + (show && p.on && ex > 0 ? dot(hitX + 8 + ex * sp * 1.6, y - 4 - ex * sp * 1.1, 5, 'chg') + vec(hitX + 8 + ex * sp * 1.6, y - 4 - ex * sp * 1.1, sp * 0.8, -sp * 0.55, '', 'c2a') : '') + (show && !p.on && ex > 0 ? txt(cx, y - 30, '전자가 나오지 않는다') : '') + (show ? g.s + g.c([[0, -q.W], [f0, 0]], 'c2') + g.c([[f0, 0], [20, 20 * hh - q.W]]) + (p.f <= 20 ? seg(g.X(p.f), g.Y(8), g.X(p.f), g.Y(-7), 'gh') + (p.on ? dot(g.X(p.f), g.Y(p.K), 5, 'pt') : dot(g.X(p.f), g.Y(0), 5, 'pt')) : '') + txt(w - 16, h - 8, `문턱 진동수 ${f(f0)} × 10¹⁴ Hz, 비춘 빛 ${f(p.f)} × 10¹⁴ Hz`, 'end') : ''));
}
function pcFig(q, k, w, show) {
  const h = 330, p = pe(q), cur = (L, P) => { const r = pe({ L, W: q.W }), I = r.on ? (P * 1e-3 / (r.E * 1.6e-19)) / 1000 * 1.6e-19 * 1e6 : 0; return { I, Vs: r.K, fn: (V) => (!r.on ? 0 : V <= -r.K ? 0 : V >= 0.8 ? I : I * (1 - ((0.8 - V) / (0.8 + r.K)) ** 2.4)) }; }, a = cur(q.L, q.P), b = cur(q.L, q.P * 2), c = cur(q.L * 0.8, q.P), top = Math.max(b.I, 0.02) * 1.15, lo = -Math.max(2, Math.ceil((pe({ L: q.L * 0.8, W: q.W }).K + 0.4) * 2) / 2), g = graph([w < 420 ? 54 : 62, 22, w - 16, 268], [lo, 3], [0, top], '음극에 대한 양극의 전압 / V', '전류 / μA', Array.from({ length: Math.floor(3 - lo) + 1 }, (_, i) => Math.ceil(lo) + i).filter((v) => v <= 3), [[a.I, f(a.I, 2)], [b.I, f(b.I, 2)]].filter(([v]) => v > 0)), v = lo + (3 - lo) * k;
  return svg(w, h, '전류와 전압', g.s + seg(g.X(0), 22, g.X(0), 268, 'axl') + (show ? (k > 0.98 ? g.c(curve(b.fn, lo, 3, 160), 'gh') + g.c(curve(c.fn, lo, 3, 160), 'c2') : '') + g.c(curve(a.fn, lo, Math.max(lo + 0.02, v), 160)) + dot(g.X(v), g.Y(a.fn(v)), 5, 'pt') + (p.on && v > -p.K ? txt(g.X(-p.K), 322, `−${f(p.K, 2)} V에서 0`) + seg(g.X(-p.K), 268, g.X(-p.K), 308, 'gh') : '') : ''));
}
function compFig(q, k, w, show) {
  const h = 420, c = compton(q.E, q.a), o = [w * 0.42, 150], a = rad(q.a), ph = rad(c.phi), k1 = Math.min(1, k / 0.4), k2 = Math.max(0, (k - 0.4) / 0.6), W = (l) => 9 + 11 * (l / c.li - 1) * 3 + 3, R = Math.min(110, w * 0.3), lo = c.li - 1.5, hi = c.li + 7, g = graph([24, 300, w - 16, 384], [lo, hi], [0, 1.15], '파장 / pm', '산란된 X선의 세기', [[c.li, f(c.li)], ...(c.dl > 0.9 ? [[c.lf, f(c.lf)]] : [])], []), gs = (x, m, s) => Math.exp(-(((x - m) / s) ** 2));
  const L = R * 0.7, d1 = o[0] - 8 - (1 - k1) * (o[0] - 8 - L), d2 = 10 + k2 * (R - 10);
  return svg(w, h, '콤프턴 산란', seg(10, o[1], w - 10, o[1], 'gh') + (k2 === 0 ? wavy(Math.max(4, d1 - L), o[1], 0, Math.min(L, d1 - 4), W(c.li)) : '') + (show && k2 > 0 ? wavy(o[0] + d2 * Math.cos(a), o[1] - d2 * Math.sin(a), -a, L, W(c.lf)) + (c.K > 0.001 ? vec(o[0], o[1], k2 * Math.min(80, 30 + c.K * 6) * Math.cos(ph), k2 * Math.min(80, 30 + c.K * 6) * Math.sin(ph), '', 'fa') + dot(o[0] + k2 * Math.min(80, 30 + c.K * 6) * Math.cos(ph), o[1] + k2 * Math.min(80, 30 + c.K * 6) * Math.sin(ph), 6, 'chg') : dot(o[0], o[1], 6, 'chg')) : dot(o[0], o[1], 6, 'chg')) + (show && k2 > 0.9 ? txt(12, 20, `광자 ${q.a}°${c.K > 0.001 ? `, 전자 ${f(c.phi, 0)}°(반대쪽)` : ''}`, 'start') : '') + (show ? g.s + g.c(curve((x) => (c.dl < 0.25 ? gs(x, c.li, 0.45) : 0.6 * gs(x, c.li, 0.38) + gs(x, c.lf, 0.55)), lo, hi, 200)) : ''));
}
function brFig(q, k, w, show) {
  const h = 330, L = deBroglie(q.V), S = Math.min(48, (w / 2 - 14) / 3.6, (h / 2 - 14) / 3.6), c = [w / 2, h / 2], R = (d) => 14 * Math.tan(Math.asin(Math.min(0.9, L / d))), r1 = R(2.13e-10), r2 = R(1.23e-10), op = show ? k : 0, ring = (r, a) => [0.16, 0.11, 0.06].map((v, i) => `<circle class="cv" style="stroke:var(--green);stroke-width:${4 + i * 5};opacity:${(op * a * v * 4).toFixed(2)}" cx="${c[0]}" cy="${c[1]}" r="${n1(r * S)}"/>`).join('');
  return svg(w, h, '전자 회절 무늬', `<circle class="res" cx="${c[0]}" cy="${c[1]}" r="${n1(3.55 * S)}"/>` + (r2 < 3.4 ? ring(r2, 0.6) : '') + (r1 < 3.4 ? ring(r1, 1) : '') + dot(c[0], c[1], show ? 7 : 4, 'pol2') + (show && k > 0.9 ? seg(c[0], c[1], c[0] + r1 * S, c[1], 'axl') + txt(c[0] + (r1 * S) / 2, c[1] - 7, `${f(r1, 2)} cm`) : '') + (show ? '' : txt(c[0], h - 8, '형광 스크린')));
}
let cache = { key: '' };
function hits(q) { const key = [q.V, q.d, q.D].join(); if (cache.key === key) return cache.P; let s = 7919 + q.V * 31 + Math.round(q.d * 100) * 17 + Math.round(q.D * 10); const r = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }, L = deBroglie(q.V * 1000) * 1e12, P = []; while (P.length < 2600) { const x = (r() * 2 - 1) * 3.4, y = r(); if (r() < slits(x, 0.22, 1, 2, 1)) P.push([x, y]); } cache = { key, P, L }; return P; }
function obFig(q, k, w, show) {
  const h = 300, P = show ? hits(q) : [], n = Math.round(P.length * k ** 2.6), X = (x) => w / 2 + (x / 3.6) * (w / 2 - 12), y0 = 20, H = 210, s = (deBroglie(q.V * 1000) * q.D) / (q.d * 1e-6) * 1e6, path = P.slice(0, n).map(([x, y]) => `M${n1(X(x))} ${n1(y0 + 6 + y * (H - 12))}h1.6`).join('');
  return svg(w, h, '이중 슬릿에 쌓이는 전자', `<rect class="res" x="10" y="${y0}" width="${w - 20}" height="${H}"/>` + (path ? `<path class="c2a" style="stroke-width:1.8" d="${path}"/>` : '') + (show ? txt(12, 254, `전자 ${n}개`, 'start') + (k > 0.98 ? seg(X(0), 246, X(1), 246, 'axl') + seg(X(0), 240, X(0), 252, 'axl') + seg(X(1), 240, X(1), 252, 'axl') + txt(X(0.5), 268, `${f(s)} μm`) : '') : ''));
}
