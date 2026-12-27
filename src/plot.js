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
/** 샌키 도표. sk는 [이름, 양] 목록이고 첫째가 쓸모 있는 출력, 나머지는 왼쪽부터 빠져나가는 손실 */
export function sankey({ sk, i: name = '공급', u = '' }) {
  const S = sk.reduce((a, b) => a + b[1], 0), H = 116, x0 = 14, y0 = 34, w = 476, X = 336, k = H / S, U = sk[0][1] * k, yd = y0 + H + 26, L = sk.slice(1), n = L.length, x = (i) => 96 + ((X - 110) * i) / Math.max(1, n - (n > 1 ? 0 : 0.4)), a = (z) => Math.max(5, z * 0.3);
  let d = `M${x0} ${y0}H${X}V${y0 - a(U)}L${X + 14 + U * 0.32} ${y0 + U / 2}L${X} ${y0 + U + a(U)}V${y0 + U}`, b = y0 + U, t = '';
  for (let i = n - 1; i >= 0; i--) { const z = L[i][1] * k, l = x(i), e = a(z); d += `H${l + z}V${yd}H${l + z + e}L${l + z / 2} ${yd + 10 + z * 0.3}L${l - e} ${yd}H${l}V${b + z}`; b += z; const ty = yd + 30 + z * 0.3; t += `<text class="tx" x="${l + z / 2}" y="${ty}" text-anchor="middle">${esc(L[i][0])}</text><text class="tx" x="${l + z / 2}" y="${ty + 17}" text-anchor="middle">${num(L[i][1])}${esc(u)}</text>`; }
  return `<svg class="plot" viewBox="0 0 ${w} ${Math.ceil(yd + 56 + Math.max(0, ...L.map((q) => q[1])) * k * 0.3)}" role="img" aria-label="${esc(`샌키 도표: ${name} ${num(+S.toPrecision(6))}${u}, ${sk.map((q) => `${q[0]} ${num(q[1])}${u}`).join(', ')}`)}"><path class="pos sk" d="${d}H${x0}Z"/><text class="tx" x="${x0 + 6}" y="${y0 + H / 2 - 3}">${esc(name)}</text><text class="tx" x="${x0 + 6}" y="${y0 + H / 2 + 14}">${num(+S.toPrecision(6))}${esc(u)}</text><text class="tx" x="${X + 20 + U * 0.32}" y="${y0 + U / 2 - 3}">${esc(sk[0][0])}</text><text class="tx" x="${X + 20 + U * 0.32}" y="${y0 + U / 2 + 14}">${num(sk[0][1])}${esc(u)}</text>${t}</svg>`;
}
/** 크기가 있는 물체의 힘 그림. dr는 { w, h, l: [[x1,y1,x2,y2,점선]], c: [[x,y,r]], a: [[x,y,dx,dy,이름,점선]], t: [[x,y,글]] } (화면 좌표) */
export function drawing({ dr, b = '물체' }) {
  const ar = ([x, y, dx, dy, n, d, p]) => { const l = Math.hypot(dx, dy), t = Math.atan2(dy, dx), X = x + dx, Y = y + dy, h = Math.min(10, l / 2), q = (s) => `${(X - h * Math.cos(t + s)).toFixed(1)} ${(Y - h * Math.sin(t + s)).toFixed(1)}`, e = Math.abs(dx / l) > 0.25 ? Math.sign(dx) : 0; return `<path class="fa${d ? ' da' : ''}" d="M${x} ${y}L${X.toFixed(1)} ${Y.toFixed(1)}"/><path class="fa" d="M${q(0.45)}L${X.toFixed(1)} ${Y.toFixed(1)}L${q(-0.45)}"/><text class="tx" x="${p ? p[0] : (X + e * 7).toFixed(1)}" y="${p ? p[1] : (Y + (e ? 5 : dy > 0 ? 17 : -8)).toFixed(1)}" text-anchor="${p ? p[2] : e > 0 ? 'start' : e < 0 ? 'end' : 'middle'}">${esc(n)}</text>`; };
  return `<svg class="plot fbd" viewBox="0 0 ${dr.w} ${dr.h}" role="img" aria-label="${esc(`${b}에 작용하는 힘: ${dr.a.map((v) => v[4]).join(', ')}`)}">${dr.l.map(([a, c, d, e, g]) => `<path class="${g ? 'gh' : 'axl'}" d="M${a} ${c}L${d} ${e}"/>`).join('')}${(dr.c || []).map(([x, y, r]) => `<circle class="res" cx="${x}" cy="${y}" r="${r}"/>`).join('')}${dr.a.map(ar).join('')}${(dr.t || []).map(([x, y, t]) => `<text class="tx" x="${x}" y="${y}">${esc(t)}</text>`).join('')}</svg>`;
}
/** 원그래프. pie는 [이름, 양] 목록. 5%보다 작은 조각은 하나로 묶어 준다 */
export function pie({ pie: P }) {
  const S = P.reduce((a, b) => a + b[1], 0), w = 440, h = 270, cx = w / 2, cy = h / 2, r = 88, at = (t, k) => `${(cx + k * Math.cos(t)).toFixed(1)} ${(cy + k * Math.sin(t)).toFixed(1)}`; let a = -Math.PI / 2;
  const L = P.map(([n, v]) => { const b = a + (2 * Math.PI * v) / S, m = (a + b) / 2, z = { n, v, a, b, m, s: Math.cos(m) >= 0 ? 1 : -1, y: cy + (r + 18) * Math.sin(m) }; a = b; return z; });
  // 이름표가 겹치면 위쪽 것을 위로 민다
  for (const s of [1, -1]) L.filter((z) => z.s === s).sort((p, q) => q.y - p.y).forEach((z, i, A) => { if (i) z.y = Math.min(z.y, A[i - 1].y - 20); });
  return `<svg class="plot" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(`원그래프: ${P.map((q) => `${q[0]} ${((q[1] / S) * 100).toFixed(1)}%`).join(', ')}`)}">${L.map((z, i) => { const x = cx + (r + 18) * Math.cos(z.m); return `<path class="sl" style="--k:${i % 5}" d="M${cx} ${cy}L${at(z.a, r)}A${r} ${r} 0 ${z.b - z.a > Math.PI ? 1 : 0} 1 ${at(z.b, r)}Z"/><path class="gh" d="M${at(z.m, r)}L${(x - z.s * 3).toFixed(1)} ${z.y.toFixed(1)}"/><text class="tx" x="${x.toFixed(1)}" y="${(z.y + 4).toFixed(1)}" text-anchor="${z.s > 0 ? 'start' : 'end'}">${esc(z.n)} ${((z.v / S) * 100).toFixed(1)}%</text>`; }).join('')}</svg>`;
}
const special = (p) => (p.sk ? sankey(p) : p.dr ? drawing(p) : p.pie ? pie(p) : p.fb ? fbd(p) : '');
export const isFigure = (p) => !!(p.sk || p.dr || p.pie || p.fb);
export const answerPlot = (p) => isFigure(p) ? `<figure>${special(p)}${p.note ? `<figcaption>${esc(p.note)}</figcaption>` : ''}</figure>` : `<figure>${frame(p, (X, Y) => p.c.map((c) => `<path class="cv" d="${path(c, X, Y)}"/>`).join('') + (p.tk?.pts || []).map(([a, b], i) => `<path class="eb" d="M${X(a)} ${Y(b - p.tk.err[i])}V${Y(b + p.tk.err[i])}"/><circle class="pt" cx="${X(a)}" cy="${Y(b)}" r="3.4"/>`).join(''))}${p.note ? `<figcaption>${esc(p.note)}</figcaption>` : ''}</figure>`;
