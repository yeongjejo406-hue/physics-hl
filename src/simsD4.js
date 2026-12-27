// D.4(유도)의 예측 모드 시뮬레이션
import { pick, rng, f, vec, svg, txt, seg, dot, graph, curve } from './simkit.js';
import { passing, dynamo } from './physics.js';
const n1 = (v) => v.toFixed(1), R2 = Math.SQRT2, CW = ['시계 방향', '시계 반대 방향', '흐르지 않는다'];
const field = (x0, y0, x1, y1, z, s = 40) => { const g = []; for (let x = x0; x <= x1; x += s) for (let y = y0; y <= y1; y += s) g.push(z > 0 ? `<circle class="gha" cx="${n1(x)}" cy="${n1(y)}" r="5"/><circle class="fade" cx="${n1(x)}" cy="${n1(y)}" r="1.6"/>` : `<path class="gha" d="M${n1(x - 4)} ${n1(y - 4)}l8 8m0-8l-8 8"/>`); return g.join(''); };
const DIR = [['0', '나오는 자기장 ⊙'], ['1', '들어가는 자기장 ⊗']];

export const D4_SIMS = {
  emrod: {
    t: '레일 위를 구르는 막대', d: '막대가 오른쪽으로 일정한 속력으로 구른다. 기전력, 전류와 그 방향, 속력을 유지하는 데 드는 외력을 예측한다.',
    modes: DIR, byMode: true,
    p: { B: ['자기장', 'T', 0.05, 1, 0.05], L: ['막대의 길이', 'm', 0.1, 1, 0.05], v: ['속력', 'm s⁻¹', 0.5, 8, 0.5], R: ['회로의 저항', 'Ω', 0.5, 10, 0.5] },
    fresh: () => ({ B: rng(0.1, 1, 0.05), L: rng(0.2, 1, 0.05), v: rng(1, 8, 0.5), R: rng(0.5, 10, 0.5) }),
    ask(q, m) { const e = q.B * q.v * q.L, I = e / q.R, O = ['위쪽', '아래쪽'], up = m === '1'; return [{ l: '유도 기전력', u: 'V', n: 2, v: e, tol: 0.01, s: `$BvL=${f(q.B, 2)}\\times${f(q.v)}\\times${f(q.L, 2)}$` }, { l: '전류', u: 'mA', n: 0, v: I * 1000, tol: Math.max(1, I * 12), s: `$I=\\dfrac\\varepsilon R=\\dfrac{${f(e, 3)}}{${f(q.R)}}$` }, { l: '막대에 흐르는 전류의 방향', o: O, v: O[up ? 0 : 1], s: `막대 속의 전자가 ${up ? '아래로' : '위로'} 밀린다. 전류는 그 반대다. 고리를 지나는 자속이 늘어나므로 ${up ? '나오는' : '들어가는'} 자기장을 만드는 방향이라고 해도 같다.` }, { l: '필요한 외력', u: 'mN', n: 1, v: q.B * I * q.L * 1000, tol: Math.max(0.2, q.B * I * q.L * 12), s: `$F=BIL$. 자기력은 왼쪽이므로 외력은 오른쪽이다.` }, { l: '속력을 두 배로 하면 외력의 일률은', o: ['그대로다', '2배가 된다', '4배가 된다'], v: '4배가 된다', s: '기전력이 2배이므로 $\\dfrac{\\varepsilon^2}R$은 4배다. 외력도 2배, 속력도 2배다.' }]; },
    before: (q, W, w, m) => rodFig(q, 0, w, m, false), dur: () => 3, draw: (q, t, W, T, m, w) => rodFig(q, t / T, w, m, true),
    see: '파랑은 전류, 빨강은 막대가 받는 자기력이다. 자기력은 언제나 움직임의 반대쪽이라, 손을 놓으면 막대는 느려진다.',
  },
  farad: {
    t: '자기장 영역을 지나는 코일', d: '정사각형 코일이 자기장 영역을 일정한 속력으로 지나간다. 자속 쇄교와 기전력, 전류의 방향을 예측한다.',
    modes: DIR, byMode: true,
    p: { N: ['감은 수', '번', 10, 300, 10], a: ['코일의 한 변', 'cm', 2, 10, 1], B: ['자기장', 'T', 0.1, 1.5, 0.1], v: ['속력', 'm s⁻¹', 0.1, 2, 0.1] },
    fresh: () => ({ N: rng(20, 300, 10), a: rng(3, 10, 1), B: rng(0.2, 1.5, 0.1), v: rng(0.2, 2, 0.1) }),
    ask(q, m) { const a = q.a / 100, L = q.N * q.B * a * a, e = q.N * q.B * a * q.v, s = m === '1' ? 1 : 0; return [{ l: '다 들어갔을 때의 자속 쇄교', u: 'Wb', n: 3, v: L, tol: Math.max(0.002, L * 0.012), s: `$NBA=${q.N}\\times${f(q.B)}\\times${f(a, 2)}^2$` }, { l: '들어가는 동안 기전력의 크기', u: 'V', n: 2, v: e, tol: Math.max(0.01, e * 0.012), s: `한 변만큼 가는 시간은 $\\dfrac{${f(a, 2)}}{${f(q.v)}}$ s다. $\\varepsilon=\\dfrac{N\\Delta\\Phi}{\\Delta t}=NBav$` }, { l: '들어가는 동안의 전류', o: CW, v: CW[s], s: `자속이 늘어나므로 반대 방향, 곧 ${m === '1' ? '나오는' : '들어가는'} 자기장을 만든다.` }, { l: '완전히 들어간 동안의 전류', o: CW, v: CW[2], s: '움직이고 있어도 자속이 변하지 않는다. 앞뒤 두 변의 기전력이 상쇄된다.' }, { l: '나가는 동안의 전류', o: CW, v: CW[1 - s], s: '자속이 줄어들므로 원래와 같은 방향의 자기장을 만든다.' }]; },
    before: (q, W, w, m) => farFig(q, 0, w, m, false), dur: () => 6, draw: (q, t, W, T, m, w) => farFig(q, t / T, w, m, true),
    see: '기전력(빨강)은 자속 쇄교(파랑 점선)의 기울기에 음의 부호를 붙인 값이다. 자속이 최대로 일정한 동안 기전력은 0이다. 두 자기장 모두 자속이 늘어나는 쪽을 양으로 그렸다.',
  },
  lenz: {
    t: '자석과 코일', d: '막대자석이 코일의 왼쪽에서 움직인다. 코일의 왼쪽 면에 생기는 극, 힘, 전류의 방향(왼쪽에서 볼 때)을 예측한다.',
    modes: [['0', '다가온다'], ['1', '멀어진다']], byMode: true,
    p: { P: ['코일을 향한 극 (1: N극, −1: S극)', '', -1, 1, 2], N: ['감은 수', '번', 10, 500, 10], d: ['고리 하나의 자속의 변화', 'mWb', 0.1, 2, 0.1], t: ['걸린 시간', 's', 0.05, 1, 0.05] },
    fresh: () => ({ P: pick([1, -1]), N: rng(50, 500, 10), d: rng(0.2, 2, 0.1), t: rng(0.05, 0.6, 0.05) }),
    ask(q, m) { const near = (m === '0') === q.P > 0 ? 'N극' : 'S극', e = (q.N * q.d * 1e-3) / q.t, O = ['N극', 'S극'], F = ['척력', '인력']; return [{ l: '코일의 왼쪽 면은', o: O, v: near, s: m === '0' ? '다가오는 것을 막으려면 같은 극이어야 한다.' : '멀어지는 것을 막으려면 다른 극이어야 한다.' }, { l: '자석과 코일 사이의 힘', o: F, v: F[+m], s: '자석의 움직임을 언제나 방해한다.' }, { l: '왼쪽에서 본 전류', o: CW.slice(0, 2), v: CW[near === 'N극' ? 1 : 0], s: `${near}인 면을 마주 보면 전류는 ${near === 'N극' ? '시계 반대 방향' : '시계 방향'}이다.` }, { l: '평균 유도 기전력', u: 'V', n: 2, v: e, tol: Math.max(0.01, e * 0.012), s: `$\\varepsilon=\\dfrac{N\\Delta\\Phi}{\\Delta t}=\\dfrac{${q.N}\\times${f(q.d)}\\times10^{-3}}{${f(q.t, 2)}}$` }, { l: '더 빨리 움직이면', o: ['전류의 방향이 바뀐다', '기전력이 커진다', '변화가 없다'], v: '기전력이 커진다', s: '같은 변화가 더 짧은 시간에 일어난다.' }]; },
    before: (q, W, w, m) => lenzFig(q, 0, w, m, false), dur: () => 3, draw: (q, t, W, T, m, w) => lenzFig(q, t / T, w, m, true),
    see: '코일은 왼쪽 면이 보이게 그렸다. 다가오면 밀고 멀어지면 당긴다. 자석을 움직이는 손이 이 힘을 이기며 한 일이 코일의 전기 에너지가 된다.',
  },
  acgen: {
    t: '교류 발전기', d: '코일이 자기장에 수직인 위치에서 돌기 시작한다. 기전력의 최댓값과, 그 순간 코일의 위치를 예측한다.',
    p: { N: ['감은 수', '번', 50, 500, 50], B: ['자기장', 'mT', 10, 200, 10], A: ['코일의 넓이', 'cm²', 20, 600, 20], h: ['회전수', 'Hz', 5, 60, 5] },
    fresh: () => ({ N: rng(50, 500, 50), B: rng(20, 200, 10), A: rng(60, 600, 20), h: rng(5, 60, 5) }),
    ask(q) { const g = dynamo(q.N, q.B / 1000, q.A / 1e4, q.h, 0), T = 1000 / q.h, O = ['자기장에 수직', '자기장과 나란함']; return [{ l: '주기', u: 'ms', n: 1, v: T, tol: 0.1, s: `$T=\\dfrac1f=\\dfrac1{${q.h}}$ s` }, { l: '기전력의 최댓값', u: 'V', n: 1, v: g.e0, tol: Math.max(0.1, g.e0 * 0.01), s: `$NBA\\omega=${q.N}\\times${f(q.B / 1000, 2)}\\times${f(q.A / 1e4, 4)}\\times2\\pi\\times${q.h}$` }, { l: '기전력이 최대일 때 코일의 면은', o: O, v: O[1], s: '그때 자속은 0이지만 가장 빠르게 변한다.' }, { l: '반 바퀴 동안의 평균 기전력', u: 'V', n: 1, v: (2 * g.e0) / Math.PI, tol: Math.max(0.1, g.e0 * 0.008), s: '$\\dfrac{2NBA}{T/2}=4NBAf$. 최댓값의 $\\dfrac2\\pi$배(약 0.64배)다.' }, { l: '회전수를 두 배로 하면 기전력의 최댓값은', o: ['그대로다', '2배가 된다', '4배가 된다'], v: '2배가 된다', s: '최댓값은 $\\omega$에 비례한다. 진동수도 함께 2배가 된다.' }]; },
    before: (q, W, w) => genFig(q, 0, w, false), dur: () => 6, draw: (q, t, W, T, m, w) => genFig(q, t / T, w, true),
    see: '위 그림은 코일을 회전축 쪽에서 본 모습이다. 코일이 자기장에 수직일 때 자속(파랑 점선)은 최대, 기전력(빨강)은 0이다.',
  },
  rmsv: {
    t: '교류의 실효값과 일률', d: '저항에 사인 모양 교류를 건다. 실효값과 평균 일률을 예측한다.',
    p: { V: ['전압의 최댓값', 'V', 5, 400, 5], R: ['저항', 'Ω', 5, 200, 5] },
    fresh: () => ({ V: rng(10, 400, 5), R: rng(5, 200, 5) }),
    ask(q) { const P = (q.V * q.V) / q.R; return [{ l: '전압의 실효값', u: 'V', n: 1, v: q.V / R2, tol: Math.max(0.1, q.V * 0.004), s: `$\\dfrac{${q.V}}{\\sqrt2}$` }, { l: '전류의 실효값', u: 'A', n: 3, v: q.V / R2 / q.R, tol: Math.max(0.002, (q.V / q.R) * 0.008), s: '$I_{\\mathrm{rms}}=\\dfrac{V_{\\mathrm{rms}}}R$' }, { l: '평균 일률', u: 'W', n: 1, v: P / 2, tol: Math.max(0.1, P * 0.006), s: `$\\dfrac{V_0^2}{2R}=\\dfrac{${q.V}^2}{2\\times${q.R}}$` }, { l: '최대 일률은 평균의', o: ['1배', '√2배', '2배'], v: '2배', s: '$V_0I_0=2V_{\\mathrm{rms}}I_{\\mathrm{rms}}$' }, { l: '같은 평균 일률을 내는 직류 전압은', o: ['최댓값', '실효값', '0 V'], v: '실효값', s: '실효값의 정의다.' }]; },
    before: (q, W, w) => rmsFig(q, 0, w, false), dur: () => 4, draw: (q, t, W, T, m, w) => rmsFig(q, t / T, w, true),
    see: '일률은 0과 최댓값 사이를 전압의 두 배의 진동수로 오간다. 평균선 위의 산이 아래의 골을 꼭 채우므로 평균은 최댓값의 절반이다.',
  },
  xform: {
    t: '이상적인 변압기', d: '1차 코일에 교류 전압을 건다. 2차 코일의 전압과 두 코일의 전류를 예측한다.',
    modes: [['0', '교류'], ['1', '직류']], byMode: true,
    p: { a: ['1차 코일의 감은 수', '번', 100, 2000, 50], b: ['2차 코일의 감은 수', '번', 100, 2000, 50], V: ['1차 전압(실효값)', 'V', 10, 240, 10], R: ['2차에 이은 저항', 'Ω', 5, 200, 5] },
    fresh: () => ({ a: rng(200, 2000, 50), b: rng(100, 2000, 50), V: rng(20, 240, 10), R: rng(5, 200, 5) }),
    ask(q, m) { const dc = m === '1', V = dc ? 0 : (q.V * q.b) / q.a, I = V / q.R, J = q.V ? (V * I) / q.V : 0, O = ['1차가 크다', '같다', '2차가 크다']; return [{ l: '2차 전압', u: 'V', n: 1, v: V, tol: Math.max(0.1, V * 0.01), s: dc ? '직류가 일정하게 흐르면 자속이 변하지 않아 기전력이 0이다. 스위치를 켜고 끄는 순간에만 잠깐 생긴다.' : `$V_s=V_p\\dfrac{N_s}{N_p}=${q.V}\\times\\dfrac{${q.b}}{${q.a}}$` }, { l: '2차 전류', u: 'A', n: 2, v: I, tol: Math.max(0.01, I * 0.012), s: `$I_s=\\dfrac{V_s}R$` }, ...(dc ? [] : [{ l: '1차 전류', u: 'A', n: 2, v: J, tol: Math.max(0.01, J * 0.015), s: '$V_pI_p=V_sI_s$' }, { l: '두 코일의 일률은', o: O, v: O[1], s: '이상적인 변압기는 에너지를 잃지 않는다.' }]), { l: '같은 일률을 보낼 때 전압을 10배로 하면 송전선의 손실은', o: ['10분의 1이 된다', '100분의 1이 된다', '10배가 된다'], v: '100분의 1이 된다', s: '전류가 $\\frac1{10}$이 되고 손실은 $I^2R$이다.' }]; },
    before: (q, W, w, m) => xfFig(q, 0, w, m, false), dur: () => 5, draw: (q, t, W, T, m, w) => xfFig(q, t / T, w, m, true),
    see: '두 코일은 도선으로 이어져 있지 않다. 철심 속에서 변하는 자속이 에너지를 옮긴다. 그래서 전류가 변하지 않는 직류에서는 작동하지 않는다.',
  },
};

function rodFig(q, k, w, m, show) {
  const h = 270, L = 60 + 90 * q.L, y0 = 28, y1 = y0 + L, x = w * 0.28 + (w * 0.5) * k * Math.min(1, 0.45 + q.v / 14), I = (q.B * q.v * q.L) / q.R, s = m === '1' ? -1 : 1, F = Math.min(70, 26 + 90 * q.B * I * q.L), yc = (y0 + y1) / 2;
  return svg(w, h, '레일 위의 막대', field(34, 20, w - 12, 210, s) + seg(24, y0, w - 16, y0, 'cv') + seg(24, y1, w - 16, y1, 'cv') + seg(24, y0, 24, y1, 'cv') + `<rect class="wire" x="${n1(x - 5)}" y="${y0 - 8}" width="10" height="${n1(L + 16)}"/>` + vec(x + 6, yc, 46, 0, '', 'ar') + (show ? vec(x - 6, yc, -F, 0, '', 'fa') + vec(x, yc - s * 26, 0, s * 52, '', 'c2a') + vec(24, yc + s * 24, 0, -s * 48, '', 'c2a') : '') + txt(14, h - 14, show ? `초록: 속도, 파랑: 전류 ${f(I * 1000, 0)} mA, 빨강: 자기력` : '초록: 속도', 'start'));
}
function farFig(q, k, w, m, show) {
  const h = 412, W = 2.2, S = Math.min(64, w / 6.4), x0 = w / 2 - (W * S) / 2, X = -0.5 + (W + 2) * k, p = passing(X, 1, W), s = m === '1' ? -1 : 1, y = 92, a = q.a / 100, L = q.N * q.B * a * a, e = q.N * q.B * a * q.v, T = a / q.v, G = graph([58, 214, w - 16, 348], [-0.5, W + 1.5], [-1.25, 1.25], '시간 / s', '', [0, 1, W, W + 1].map((v) => [v, f((v + 0.5) * T, T < 0.1 ? 3 : 2)]), [[1, `${f(e, 2)} V`], [-1, `−${f(e, 2)} V`]]), cw = p.d * -s * -1, n = Math.max(2, Math.round(240 * k)), P = (fn) => Array.from({ length: n }, (_, i) => { const u = -0.5 + ((W + 2) * k * i) / (n - 1); return [u, fn(passing(u, 1, W))]; }), cx = x0 + (X - 0.5) * S, r = S * 0.5;
  return svg(w, h, '코일과 자기장', `<rect class="res" x="${n1(x0)}" y="${y - 66}" width="${n1(W * S)}" height="132" rx="4"/>` + field(x0 + 14, y - 50, x0 + W * S - 8, y + 56, s, 33) + `<rect class="cv" x="${n1(cx - r)}" y="${n1(y - r)}" width="${n1(S)}" height="${n1(S)}"/>` + vec(cx + r, y, 34, 0, '', 'ar') + (show && p.d ? vec(cx - 15 * cw, y - r, 30 * cw, 0, '', 'c2a') + vec(cx + 15 * cw, y + r, -30 * cw, 0, '', 'c2a') : '') + txt(12, 16, show ? (p.d ? `전류: ${CW[cw > 0 ? 0 : 1]}` : '전류 없음') : '', 'start') + (show ? G.s + G.c(P((o) => o.o), 'c2') + G.c(P((o) => -o.d)) + txt(w - 16, h - 8, '빨강: 기전력, 파랑 점선: 자속 쇄교(최댓값이 1)', 'end') : '')) + (show ? '' : '');
}
function lenzFig(q, k, w, m, show) {
  const h = 230, cx = w * 0.72, cy = 100, go = m === '0' ? 1 : -1, x = m === '0' ? w * 0.14 + w * 0.2 * k : w * 0.34 - w * 0.2 * k, near = (m === '0') === q.P > 0, M = 88, col = (n) => (n ? 'neg' : 'pos'), xr = x + M + 6, lab = (n) => (n ? 'N' : 'S'), up = near ? 1 : -1;
  return svg(w, h, '자석과 코일', seg(10, cy, w - 10, cy, 'gh') + `<rect class="${col(q.P < 0)}" x="${n1(x)}" y="${cy - 17}" width="${M / 2}" height="34"/><rect class="${col(q.P > 0)}" x="${n1(x + M / 2)}" y="${cy - 17}" width="${M / 2}" height="34"/>` + `<text class="tx mg" x="${n1(x + M / 4)}" y="${cy + 5}" text-anchor="middle">${lab(q.P < 0)}</text><text class="tx mg" x="${n1(x + (3 * M) / 4)}" y="${cy + 5}" text-anchor="middle">${lab(q.P > 0)}</text>` + vec(x + M / 2, cy - 34, 48 * go, 0, '', 'ar') + [0, 12, 24].map((d) => `<ellipse class="cv" cx="${n1(cx + d)}" cy="${cy}" rx="17" ry="58"/>`).join('') + (show && k > 0.15 ? vec(cx - 17, cy - up * 18, 0, up * 36, '', 'c2a') + vec(cx + 41, cy + up * 18, 0, -up * 36, '', 'c2a') + txt(cx - 34, cy - 60, near ? 'N' : 'S') + vec(xr - 6, cy + 34, (m === '0' ? -1 : 1) * 40, 0, '', 'fa') : '') + txt(12, h - 12, show ? '초록: 자석의 속도, 빨강: 자석이 받는 힘, 파랑: 전류' : '초록: 자석의 속도', 'start'));
}
function genFig(q, k, w, show) {
  const h = 392, T = 1000 / q.h, u = 1.5 * k, a = 2 * Math.PI * u, g = dynamo(q.N, q.B / 1000, q.A / 1e4, q.h, 0), c = [w / 2, 84], r = 56, dx = Math.sin(a) * r, dy = Math.cos(a) * r, G = graph([58, 190, w - 16, 330], [0, 1.5 * T], [-1.2, 1.2], '시간 / ms', '', [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5].map((v) => [v * T, f(v * T, T < 40 ? 1 : 0)]), [[1, `${f(g.e0, 0)} V`], [-1, `−${f(g.e0, 0)} V`]]);
  return svg(w, h, '교류 발전기', [-1.6, -0.8, 0, 0.8, 1.6].map((v) => vec(c[0] - 130, c[1] + v * 40, 260, 0, '', 'gha')).join('') + `<circle class="gh" cx="${c[0]}" cy="${c[1]}" r="${r}"/>` + `<path class="cv" style="stroke-width:5" d="M${n1(c[0] - dx)} ${n1(c[1] - dy)}L${n1(c[0] + dx)} ${n1(c[1] + dy)}"/>` + dot(c[0], c[1], 4) + dot(c[0] + dx, c[1] + dy, 6, 'med') + (show ? G.s + G.c(curve((v) => Math.cos((2 * Math.PI * v) / T), 0, 1.5 * T * k + 1e-6), 'c2') + G.c(curve((v) => Math.sin((2 * Math.PI * v) / T), 0, 1.5 * T * k + 1e-6)) + txt(w - 16, h - 6, '빨강: 기전력, 파랑 점선: 자속(최댓값이 1)', 'end') : txt(c[0] + 138, c[1] + 4, '자기장', 'start')));
}
function rmsFig(q, k, w, show) {
  const h = 330, P = (q.V * q.V) / q.R, a = graph([58, 20, w - 16, 128], [0, 2], [-1.15, 1.15], '', '전압', [], [[1, `${q.V} V`], [1 / R2, ''], [-1, `−${q.V} V`]]), b = graph([58, 176, w - 16, 290], [0, 2], [0, 1.1], '시간 (주기의 배수)', '일률', [0, 0.5, 1, 1.5, 2], [[1, `${f(P, P < 10 ? 2 : 0)} W`], [0.5, `${f(P / 2, P < 10 ? 2 : 0)} W`]]), s = (v) => Math.sin(2 * Math.PI * v), z = show ? Math.max(0.01, 2 * k) : 2;
  return svg(w, h, '교류 전압과 일률', a.s + a.c(curve(s, 0, z, 160), 'c3') + (show ? a.c([[0, 1 / R2], [2, 1 / R2]], 'c2') + txt(w - 18, a.Y(1 / R2) - 5, `실효값 ${f(q.V / R2)} V`, 'end') + b.s + b.c(curve((v) => s(v) ** 2, 0, z, 200)) + (k > 0.5 ? b.c([[0, 0.5], [2, 0.5]], 'c2') : '') : ''));
}
function xfFig(q, k, w, m, show) {
  const h = 350, c = w / 2, H = 150, y = 24, W = Math.min(210, w * 0.5), t = 30, xa = c - W / 2, xb = c + W / 2 - t, na = Math.round(3 + (q.a / 2000) * 9), nb = Math.round(3 + (q.b / 2000) * 9), dc = m === '1', r = q.b / q.a, M = Math.max(1, r), coil = (x, n, cl) => Array.from({ length: n }, (_, i) => `<path class="${cl}" d="M${n1(x - 6)} ${n1(y + 36 + ((i + 0.3) / n) * (H - 72))}l${t + 12} ${n1(Math.min(6, 40 / n))}"/>`).join(''), ph = 2 * Math.PI * 2 * k, fl = dc ? 1 : Math.cos(ph), G = graph([58, 208, w - 16, 296], [0, 2], [-1.15 * M, 1.15 * M], '시간 (주기의 배수)', '', [0, 1, 2], [[1, `${q.V} V`], ...(!dc && Math.abs(r - 1) > 0.25 ? [[r, `${f(q.V * r, 0)} V`]] : [])]), s = (v) => (dc ? 1 : Math.sin(2 * Math.PI * v));
  return svg(w, h, '변압기', `<path class="res" fill-rule="evenodd" d="M${n1(xa)} ${y}h${n1(W)}v${H}h${n1(-W)}zM${n1(xa + t)} ${y + t}v${H - 2 * t}h${n1(W - 2 * t)}v${n1(-(H - 2 * t))}z"/>` + coil(xa, na, 'c3') + coil(xb, nb, 'cv') + txt(xa - 14, y + H / 2, `${q.a}번`, 'end') + txt(xb + t + 14, y + H / 2, `${q.b}번`, 'start') + (show ? vec(c - 34 * fl, y + t / 2, 68 * fl, 0, '', 'c2a') + vec(c + 34 * fl, y + H - t / 2, -68 * fl, 0, '', 'c2a') + G.s + G.c(curve(s, 0, Math.max(0.01, 2 * k), 160), 'c3') + G.c(curve((v) => (dc ? 0 : r * s(v)), 0, Math.max(0.01, 2 * k), 160)) + txt(w - 16, h - 2, '초록: 1차, 빨강: 2차, 파랑 화살표: 자속', 'end') : ''));
}
