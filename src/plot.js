// 답안 그래프와 시뮬레이션에 쓰는 SVG 그래프
import { esc } from './text.js';
export const nice = (a, b, n = 5) => { const r = (b - a) / n, p = 10 ** Math.floor(Math.log10(r)), s = [1, 2, 2.5, 5, 10].find((k) => k * p >= r) * p, o = []; for (let v = Math.ceil(a / s - 1e-9) * s; v <= b + 1e-9; v += s) o.push(Math.abs(v) < 1e-9 ? 0 : +v.toPrecision(6)); return o; };
const num = (v) => String(v).replace('-', '−');

export function frame({ xr, yr, xl, yl, w = 420, h = 270, label = '' }, body) {
  const L = 52, R = 14, T = 12, B = 42, X = (v) => L + ((v - xr[0]) / (xr[1] - xr[0])) * (w - L - R), Y = (v) => h - B - ((v - yr[0]) / (yr[1] - yr[0])) * (h - T - B);
  const xs = nice(xr[0], xr[1], w < 360 ? 4 : 5), ys = nice(yr[0], yr[1], 5), y0 = yr[0] < 0 && yr[1] > 0 ? Y(0) : h - B;
  return `<svg class="plot" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label || `${xl}에 대한 ${yl} 그래프`)}">
  <g class="gr">${xs.map((v) => `<path d="M${X(v)} ${T}V${h - B}"/>`).join('')}${ys.map((v) => `<path d="M${L} ${Y(v)}H${w - R}"/>`).join('')}</g>
  <g class="ax"><path d="M${L} ${T}V${h - B}M${L} ${y0}H${w - R}"/></g>
  <g class="tx">${xs.map((v) => `<text x="${X(v)}" y="${h - B + 16}" text-anchor="middle">${num(v)}</text>`).join('')}${ys.map((v) => `<text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${num(v)}</text>`).join('')}
  <text x="${(L + w - R) / 2}" y="${h - 6}" text-anchor="middle">${esc(xl)}</text><text transform="translate(13 ${(T + h - B) / 2}) rotate(-90)" text-anchor="middle">${esc(yl)}</text></g>${body(X, Y)}</svg>`;
}
export const path = (pts, X, Y) => pts.map(([a, b], i) => `${i ? 'L' : 'M'}${X(a).toFixed(1)} ${Y(b).toFixed(1)}`).join('');
/** 자유 물체도. fb는 [이름, 각(°, 오른쪽이 0, 위가 90), 길이, 점선이면 1] */
export function fbd({ fb, b = '물체' }) {
  const w = 400, h = 270, cx = w / 2, cy = h / 2, k = 92 / Math.max(...fb.map((f) => f[2]));
  const one = ([n, a, l, d]) => { const r = (a * Math.PI) / 180, u = Math.cos(r), v = -Math.sin(r), x = cx + u * l * k, y = cy + v * l * k, H = (t) => `${(x - 9 * Math.cos(r + t)).toFixed(1)} ${(y + 9 * Math.sin(r + t)).toFixed(1)}`, side = Math.abs(u) > 0.08; return `<path class="fa${d ? ' da' : ''}" d="M${cx} ${cy}L${x.toFixed(1)} ${y.toFixed(1)}"/><path class="fa" d="M${H(0.45)}L${x.toFixed(1)} ${y.toFixed(1)}L${H(-0.45)}"/><text class="tx" x="${(x + (side ? Math.sign(u) * 8 : 0)).toFixed(1)}" y="${(y + (side ? 4 + v * 10 : v > 0 ? 18 : -9)).toFixed(1)}" text-anchor="${side ? (u > 0 ? 'start' : 'end') : 'middle'}">${esc(n)}</text>`; };
  return `<svg class="plot fbd" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(`${b}의 자유 물체도: ${fb.map((f) => f[0]).join(', ')}`)}">${fb.map(one).join('')}<circle class="dt" cx="${cx}" cy="${cy}" r="6"/></svg>`;
}
export const answerPlot = (p) => p.fb ? `<figure>${fbd(p)}${p.note ? `<figcaption>${esc(p.note)}</figcaption>` : ''}</figure>` : `<figure>${frame(p, (X, Y) => p.c.map((c) => `<path class="cv" d="${path(c, X, Y)}"/>`).join('') + (p.tk?.pts || []).map(([a, b], i) => `<path class="eb" d="M${X(a)} ${Y(b - p.tk.err[i])}V${Y(b + p.tk.err[i])}"/><circle class="pt" cx="${X(a)}" cy="${Y(b)}" r="3.4"/>`).join(''))}${p.note ? `<figcaption>${esc(p.note)}</figcaption>` : ''}</figure>`;
