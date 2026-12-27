// 시뮬레이션이 함께 쓰는 도구
import { esc } from './text.js';
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const rng = (a, b, s = 1) => pick(Array.from({ length: Math.round((b - a) / s) + 1 }, (_, i) => +(a + i * s).toFixed(3)));
export const f = (v, n = 1) => (Math.abs(v) < 10 ** -n / 2 ? 0 : v).toFixed(n).replace('-', '−');
export const pad = (a, b) => { const d = (b - a || 1) * 0.08; return [a - d, b + d]; };
export const arrow = (x1, y1, x2, y2) => { const d = Math.hypot(x2 - x1, y2 - y1); if (d < 4) return ''; const a = Math.atan2(y2 - y1, x2 - x1), h = 8, q = (s) => `${x2 - h * Math.cos(a + s)} ${y2 - h * Math.sin(a + s)}`; return `<path class="ar" d="M${x1} ${y1}L${x2} ${y2}M${q(0.45)}L${x2} ${y2}L${q(-0.45)}"/>`; };
/** 이름표가 붙은 화살표. 화면 좌표이고 위쪽이 음수다. c는 선의 클래스 */
export function vec(x, y, dx, dy, name = '', c = 'fa', side = 0) {
  const l = Math.hypot(dx, dy); if (l < 3) return '';
  const u = dx / l, v = dy / l, a = Math.atan2(dy, dx), X = x + dx, Y = y + dy, h = Math.min(10, l * 0.5), q = (s) => `${(X - h * Math.cos(a + s)).toFixed(1)} ${(Y - h * Math.sin(a + s)).toFixed(1)}`, flat = Math.abs(u) > 0.5, e = side || (flat ? Math.sign(u) : 0);
  return `<path class="${c}" d="M${x.toFixed(1)} ${y.toFixed(1)}L${X.toFixed(1)} ${Y.toFixed(1)}M${q(0.42)}L${X.toFixed(1)} ${Y.toFixed(1)}L${q(-0.42)}"/>${name ? `<text class="tx" x="${(X + e * 7).toFixed(1)}" y="${(Y + (e ? 4 : v > 0 ? 17 : -8)).toFixed(1)}" text-anchor="${e > 0 ? 'start' : e < 0 ? 'end' : 'middle'}">${esc(name)}</text>` : ''}`;
}
export const svg = (w, h, name, body) => `<svg class="plot" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(name)}">${body}</svg>`;
export const line = (...p) => `<path class="axl" d="${p.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')}"/>`;
export const txt = (x, y, t, a = 'middle') => `<text class="tx" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${a}">${esc(t)}</text>`;
/** 처음과 끝이 부드러운 0~1 */
export const ease = (k) => k * k * (3 - 2 * k);
/** 두 점을 잇는 선(클래스 지정)과 점 */
export const seg = (a, b, c, d, k = 'axl') => `<path class="${k}" d="M${a.toFixed(1)} ${b.toFixed(1)}L${c.toFixed(1)} ${d.toFixed(1)}"/>`;
export const dot = (x, y, r = 6, c = 'dt') => `<circle class="${c}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}"/>`;
/** 지수를 위 첨자로 적은 수. 1.2×10⁻⁵ */
export const sci = (v, n = 2) => { if (!v) return '0'; const [m, e] = v.toExponential(n).split('e'); return `${m.replace('-', '−')} × 10${String(+e).replace(/[-\d]/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹⁻'['0123456789-'.indexOf(c)])}`; };
export const texSci = (v, n = 2) => { const [m, e] = v.toExponential(n).split('e'); return `${m}\\times10^{${+e}}`; };
/** 좌표축. 화면 상자 [왼쪽, 위, 오른쪽, 아래]에 xr, yr 범위를 그린다. 눈금은 값 또는 [값, 글] */
export function graph([l, t, r, b], xr, yr, xl = '', yl = '', xt = [], yt = []) {
  const X = (v) => l + ((v - xr[0]) / (xr[1] - xr[0])) * (r - l), Y = (v) => b - ((v - yr[0]) / (yr[1] - yr[0])) * (b - t), o = yr[0] < 0 && yr[1] > 0 ? Y(0) : b, p = (v) => (Array.isArray(v) ? v : [v, String(v).replace('-', '−')]);
  return { X, Y, s: seg(l, t - 4, l, b, 'axl') + seg(l, o, r, o, 'axl') + xt.map(p).map(([v, s]) => seg(X(v), t, X(v), b, 'fade0') + txt(X(v), b + 15, s)).join('') + yt.map(p).map(([v, s]) => seg(l, Y(v), r, Y(v), 'fade0') + txt(l - 6, Y(v) + 4, s, 'end')).join('') + (xl ? txt(r, b + (xt.length ? 32 : 17), xl, 'end') : '') + (yl ? txt(l + 7, t + 4, yl, 'start') : ''), c: (P, k = 'cv') => (P.length > 1 ? `<path class="${k}" d="M${P.map(([a, c]) => `${X(a).toFixed(1)} ${Y(c).toFixed(1)}`).join('L')}"/>` : '') };
}
/** 함수의 그래프 점들 */
export const curve = (fn, a, b, n = 120) => Array.from({ length: n + 1 }, (_, i) => { const x = a + ((b - a) * i) / n; return [x, fn(x)]; });
