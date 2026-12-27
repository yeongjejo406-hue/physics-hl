// 예측 모드 시뮬레이션: 값을 먼저 적거나 '막힘'을 눌러야 결과가 보인다.
import { suvat, areas, shoot as calc } from './physics.js';
import { frame, path } from './plot.js';
import { inl } from './text.js';
import { parseNum } from './grade.js';

const memo = new Map(), shoot = (...a) => { const k = a.join(); if (!memo.has(k)) { if (memo.size > 40) memo.clear(); memo.set(k, calc(...a)); } return memo.get(k); };
const pick = (a) => a[Math.floor(Math.random() * a.length)], rng = (a, b, s = 1) => pick(Array.from({ length: Math.round((b - a) / s) + 1 }, (_, i) => +(a + i * s).toFixed(3)));
const f = (v, n = 1) => (Math.abs(v) < 10 ** -n / 2 ? 0 : v).toFixed(n).replace('-', '−');
const pad = (a, b) => { const d = (b - a || 1) * 0.08; return [a - d, b + d]; };
const at = (P, t) => { let i = Math.min(P.length - 1, Math.max(0, Math.round((t / P[P.length - 1][0]) * (P.length - 1)))); return P[i]; };

export const SIMS = {
  suvat: {
    t: '등가속도 운동', d: '처음 속도와 가속도만 보고 나중 속도, 변위, 방향이 바뀌는지를 예측한다.',
    p: { u: ['처음 속도 u', 'm s⁻¹', -10, 10, 1], a: ['가속도 a', 'm s⁻²', -4, 4, 0.5], T: ['시간 t', 's', 2, 8, 1] },
    fresh: () => { let q; do q = { u: rng(-10, 10), a: rng(-4, 4, 0.5), T: rng(2, 8) }; while (!q.a || !q.u); return q; },
    ask: (q) => { const r = suvat(q.u, q.a, q.T); return [{ l: '나중 속도 v', u: 'm s⁻¹', v: r.v, tol: 0.15, s: `$v=u+at=${f(q.u, 0)}+(${f(q.a)})(${q.T})$` }, { l: '변위 s', u: 'm', v: r.s, tol: 0.3, s: `$s=ut+\\tfrac12at^2=(${f(q.u, 0)})(${q.T})+\\tfrac12(${f(q.a)})(${q.T})^2$` }, { l: '도중에 방향이 바뀌는가?', o: ['바뀐다', '바뀌지 않는다'], v: r.turn ? '바뀐다' : '바뀌지 않는다', s: r.turn ? `$v=0$이 되는 시각 $t=-u/a=${f(r.turn, 2)}\\us$가 $0$과 $${q.T}\\us$ 사이에 있다.` : '이 시간 안에 $v=0$이 되지 않는다.' }]; },
    before: (q) => { const e = Math.max(2, Math.abs(q.u) * 1.4); return track([-1, 1], 0, q.u, e); },
    dur: (q) => q.T,
    draw(q, t, W) {
      const X = (z) => q.u * z + (q.a * z * z) / 2, V = (z) => q.u + q.a * z, N = 60, g = Array.from({ length: N + 1 }, (_, i) => (i / N) * q.T), xs = g.map(X), xr = pad(Math.min(0, ...xs), Math.max(0, ...xs)), vr = pad(Math.min(0, V(0), V(q.T)), Math.max(0, V(0), V(q.T)));
      const now = g.filter((z) => z <= t + 1e-9).concat(t), k = 0.09 * q.T;
      return track(xr, X(t), V(t), Math.max(Math.abs(V(0)), Math.abs(V(q.T)))) + `<div class="two">${frame({ xr: [0, q.T], yr: xr, xl: '시간 / s', yl: '변위 / m', w: W, h: 230 }, (x, y) => `<path class="gh" d="${path(g.map((z) => [z, X(z)]), x, y)}"/><path class="cv" d="${path(now.map((z) => [z, X(z)]), x, y)}"/><path class="tg" d="${path([[t - k, X(t) - k * V(t)], [t + k, X(t) + k * V(t)]], x, y)}"/><circle class="dt" cx="${x(t)}" cy="${y(X(t))}" r="5"/>`)}${frame({ xr: [0, q.T], yr: vr, xl: '시간 / s', yl: '속도 / m s⁻¹', w: W, h: 230 }, (x, y) => { const a = areas(now.length > 1 ? [[0, V(0)], [t, V(t)]] : [[0, V(0)], [1e-6, V(0)]]); return a.parts.map((p, i) => `<path class="${a.A[i] < 0 ? 'neg' : 'pos'}" d="${path([[p[0], 0], [p[0], p[1]], [p[2], p[3]], [p[2], 0]], x, y)}Z"/>`).join('') + `<path class="cv" d="${path([[0, V(0)], [q.T, V(q.T)]], x, y)}"/><circle class="dt" cx="${x(t)}" cy="${y(V(t))}" r="5"/>`; })}</div>`;
    },
    see: '주황색 선은 변위 그래프의 접선이다. 그 기울기가 오른쪽 속도 그래프의 높이와 같고, 색칠한 넓이(축 아래는 붉은색이고 음수)가 변위와 같다.',
  },
  vt: {
    t: '속도–시간 그래프 읽기', d: '매번 새로 만들어지는 속도–시간 그래프에서 변위, 이동 거리, 가속도를 읽는다.', p: null,
    fresh: () => { for (;;) { const n = pick([3, 4]), pts = [[0, rng(-4, 8, 2)]]; for (let i = 0; i < n; i++) { const [t, v] = pts[i]; pts.push([t + rng(2, 6, 2), pick([v, rng(-8, 8, 2)])]); } const r = areas(pts), S = pts.slice(1).map((p, i) => (p[1] - pts[i][1]) / (p[0] - pts[i][0])), j = S.findIndex((x) => x); if (r.dist > r.disp + 3 && r.disp !== 0 && j >= 0 && pts.at(-1)[0] <= 18) return { pts, j: pick(S.map((x, i) => (x ? i : -1)).filter((i) => i >= 0)) }; } },
    ask: (q) => { const r = areas(q.pts), [a, b] = [q.pts[q.j], q.pts[q.j + 1]], T = q.pts.at(-1)[0], sum = (z) => z.map((v, i) => (v < 0 ? '-' : i ? '+' : '') + f(Math.abs(v)).replace('.0', '')).join(''); return [{ l: `${T} s까지의 변위`, u: 'm', v: r.disp, tol: 0.6, s: `부호를 살려 더한다: $${sum(r.A.filter((v) => v))}$` }, { l: `${T} s까지의 이동 거리`, u: 'm', v: r.dist, tol: 0.6, s: `크기를 모두 더한다: $${sum(r.A.filter((v) => v).map(Math.abs))}$` }, { l: `${a[0]}~${b[0]} s의 가속도`, u: 'm s⁻²', v: (b[1] - a[1]) / (b[0] - a[0]), tol: 0.06, s: `기울기: $\\dfrac{${b[1]}-(${a[1]})}{${b[0]}-${a[0]}}$` }]; },
    before: (q, W, F) => vtPlot(q, 0, F, false), dur: () => 4,
    draw(q, t, W, T) {
      const r = areas(q.pts), end = q.pts.at(-1)[0], z = (t / T) * end; let c = 0; const s = [[0, 0]];
      r.parts.forEach(([a, x, b, y]) => { for (let i = 1; i <= 12; i++) { const h = ((b - a) * i) / 12; s.push([a + h, c + x * h + ((y - x) / (b - a)) * h * h / 2]); } c += ((x + y) / 2) * (b - a); });
      const yr = pad(Math.min(0, ...s.map((p) => p[1])), Math.max(0, ...s.map((p) => p[1])));
      return `<div class="two">${vtPlot(q, z, W, true)}${frame({ xr: [0, end], yr, xl: '시간 / s', yl: '변위 / m', w: W, h: 270 }, (x, y) => `<path class="gh" d="${path(s, x, y)}"/><path class="cv" d="${path(s.filter((p) => p[0] <= z + 1e-9), x, y)}"/>`)}</div>`;
    },
    see: '속도가 시간축을 지나는 순간 변위 그래프는 봉우리나 골이 된다. 변위는 부호를 살린 넓이의 합, 이동 거리는 넓이 크기의 합이다.',
  },
  proj: {
    t: '포물선 운동', d: '처음 속력, 각도, 높이를 보고 비행 시간, 최고 높이, 도달 거리를 예측한다. 공기 저항을 넣으면 무엇이 어떻게 달라지는지도 고른다.',
    p: { u: ['처음 속력', 'm s⁻¹', 5, 30, 1], a: ['수평면 위로 잰 각', '°', 0, 80, 5], h: ['출발 높이', 'm', 0, 40, 5] }, modes: [['0', '공기 저항 없음'], ['1', '공기 저항 있음']],
    fresh: () => { let q; do q = { u: rng(8, 28), a: rng(0, 75, 5), h: rng(0, 40, 5) }; while (!q.h && q.a < 15); return q; },
    ask(q, m) {
      const A = shoot(q.u, q.a, q.h), r = Math.PI / 180;
      if (m === '1') { const B = shoot(q.u, q.a, q.h, 0.02), O = ['줄어든다', '거의 같다(1% 안)', '늘어난다'], c = (x, y) => (y < x * 0.99 ? O[0] : y > x * 1.01 ? O[2] : O[1]); return [{ l: '도달 거리', o: O, v: c(A.R, B.R), s: `${f(A.R)} m에서 ${f(B.R)} m로 바뀐다. 저항이 수평 속도를 계속 줄인다.` }, { l: '최고 높이(지면에서)', o: O, v: c(A.H, B.H), s: `${f(A.H)} m에서 ${f(B.H)} m로 바뀐다.${q.a ? ' 올라가는 동안 저항의 연직 성분이 중력과 같은 방향이라 더 일찍 멈춘다.' : ' 수평으로 던지면 출발점이 가장 높다.'}` }, { l: '비행 시간', o: O, v: c(A.T, B.T), s: `${f(A.T, 2)} s에서 ${f(B.T, 2)} s로 바뀐다. 올라가는 높이가 줄면 짧아지고, 떨어지는 동안의 저항은 시간을 늘린다. 어느 쪽이 큰지는 각도와 높이에 달려 있다.` }]; }
      return [{ l: '비행 시간', u: 's', v: A.T, tol: 0.06, s: `$${f(q.h, 0)}+${f(q.u, 0)}\\sin${q.a}^\\circ\\,t-4.9t^2=0$의 양의 근` }, { l: '최고 높이(지면에서)', u: 'm', v: A.H, tol: 0.25, s: `$${f(q.h, 0)}+\\dfrac{(${f(q.u, 0)}\\sin${q.a}^\\circ)^2}{2\\times9.8}$` }, { l: '도달 거리', u: 'm', v: A.R, tol: 0.6, s: `$${f(q.u, 0)}\\cos${q.a}^\\circ\\times${f(A.T, 2)}$` }];
    },
    before: (q, W, w) => { const e = Math.max(10, q.h * 1.3); return frame({ xr: [0, e * 1.8], yr: [0, e], xl: '수평 거리 / m', yl: '높이 / m', w, h: 250 }, (x, y) => { const k = e * 0.35, r = (q.a * Math.PI) / 180; return `<path class="wl" d="M${x(0)} ${y(q.h)}V${y(0)}"/>${arrow(x(0), y(q.h), x(k * Math.cos(r)), y(q.h) + (x(0) - x(k)) * Math.sin(r))}<circle class="dt" cx="${x(0)}" cy="${y(q.h)}" r="6"/>`; }); },
    dur: (q, m) => Math.min(6, Math.max(2.4, shoot(q.u, q.a, q.h).T)),
    draw(q, t, W, T, m, w) {
      const A = shoot(q.u, q.a, q.h), B = m === '1' ? shoot(q.u, q.a, q.h, 0.02) : null, real = (t / T) * Math.max(A.T, B?.T || 0), thin = (P) => P.filter((_, i) => i % 12 === 0 || i === P.length - 1).map((p) => [p[1], p[2]]), upto = (o) => o.P.filter((p) => p[0] <= real + 1e-9), a = at(A.P, Math.min(real, A.T));
      return frame({ xr: [0, Math.max(A.R, 1) * 1.06], yr: [0, A.H * 1.12], xl: '수평 거리 / m', yl: '높이 / m', w, h: 320 }, (x, y) => { const k = 26 / q.u; return `<path class="wl" d="M${x(0)} ${y(q.h)}V${y(0)}"/><path class="gh" d="${path(thin(A.P), x, y)}"/><path class="${B ? 'c2' : 'cv'}" d="${path(thin(upto(A)), x, y)}"/>${B ? `<path class="cv" d="${path(thin(upto(B)), x, y)}"/>` : ''}${B ? '' : arrow(x(a[1]), y(a[2]), x(a[1]) + a[3] * k, y(a[2])) + arrow(x(a[1]), y(a[2]), x(a[1]), y(a[2]) - a[4] * k)}<circle class="dt" cx="${x(a[1])}" cy="${y(a[2])}" r="5"/>${B ? (() => { const b = at(B.P, Math.min(real, B.T)); return `<circle class="dt" cx="${x(b[1])}" cy="${y(b[2])}" r="5"/>`; })() : ''}`; });
    },
    see: (m) => (m === '1' ? '빨간 선이 공기 저항이 있을 때, 파란 점선이 없을 때다. 저항은 속력의 제곱에 비례한다고 놓았다(계수 0.02 m⁻¹).' : '수평 화살표의 길이는 변하지 않고 연직 화살표만 일정하게 변한다.'),
  },
};
const arrow = (x1, y1, x2, y2) => { const d = Math.hypot(x2 - x1, y2 - y1); if (d < 4) return ''; const a = Math.atan2(y2 - y1, x2 - x1), h = 8, q = (s) => `${x2 - h * Math.cos(a + s)} ${y2 - h * Math.sin(a + s)}`; return `<path class="ar" d="M${x1} ${y1}L${x2} ${y2}M${q(0.45)}L${x2} ${y2}L${q(-0.45)}"/>`; };
function track(xr, x, v, vmax) { const w = 640, X = (z) => 104 + ((z - xr[0]) / (xr[1] - xr[0])) * (w - 208), px = X(x), L = (v / vmax) * 90; return `<svg class="plot trk" viewBox="0 0 ${w} 64" role="img" aria-label="직선 위의 물체"><path class="axl" d="M12 46H${w - 12}M${X(0)} 40V52"/><circle class="dt" cx="${px}" cy="37" r="8"/>${arrow(px, 18, px + L, 18)}</svg>`; }
function vtPlot(q, z, W, show) {
  const v = q.pts.map((p) => p[1]), end = q.pts.at(-1)[0], yr = [Math.min(-2, ...v) - 1, Math.max(2, ...v) + 1];
  return frame({ xr: [0, end], yr, xl: '시간 / s', yl: '속도 / m s⁻¹', w: W, h: 270 }, (x, y) => { const cut = []; for (let i = 0; i < q.pts.length; i++) { const p = q.pts[i]; if (p[0] <= z) cut.push(p); else { const o = q.pts[i - 1]; cut.push([z, o[1] + ((p[1] - o[1]) * (z - o[0])) / (p[0] - o[0])]); break; } } const r = show && cut.length > 1 ? areas(cut) : { parts: [], A: [] }; return r.parts.map((p, i) => `<path class="${r.A[i] < 0 ? 'neg' : 'pos'}" d="${path([[p[0], 0], [p[0], p[1]], [p[2], p[3]], [p[2], 0]], x, y)}Z"/>`).join('') + `<path class="cv" d="${path(q.pts, x, y)}"/>` + q.pts.map((p) => `<circle class="pt" cx="${x(p[0])}" cy="${y(p[1])}" r="3.2"/>`).join(''); });
}

/** 시뮬레이션 하나를 box 안에 띄운다. 돌려주는 함수는 정리용이다. */
export function mount(box, id) {
  const D = SIMS[id]; let mode = '0', q = D.fresh(), shown = false, raf = 0, t = 0, playing = false; const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  box.innerHTML = `<p class="lead">${D.d}</p>${D.modes ? `<div class="seg" role="group" aria-label="조건">${D.modes.map(([k, n]) => `<button type="button" data-m="${k}">${n}</button>`).join('')}</div>` : ''}<div class="simset"></div><div class="stage"></div><form class="pred" novalidate></form><div class="simout" aria-live="polite"></div>`;
  const $ = (s) => box.querySelector(s), F = () => Math.min(720, Math.max(280, $('.stage').clientWidth || 320)), W = () => { const w = $('.stage').clientWidth || 320; return w >= 616 ? (w - 16) / 2 : Math.max(280, w); };
  const set = () => { $('.simset').innerHTML = D.p ? Object.entries(D.p).map(([k, [n, u, a, b, s]]) => `<label class="rng"><span>${n}</span><output>${f(q[k], s < 1 ? 1 : 0)} ${u}</output><input type="range" data-k="${k}" min="${a}" max="${b}" step="${s}" value="${q[k]}"></label>`).join('') : ''; box.querySelectorAll('.seg button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === mode)); };
  const paint = () => { $('.stage').innerHTML = shown ? D.draw(q, t, W(), D.dur(q, mode), mode, F()) : D.before(q, W(), F()); };
  const form = () => { const Q = D.ask(q, mode); $('.pred').innerHTML = `<h3>먼저 예측한다</h3>${Q.map((a, i) => (a.o ? `<fieldset><legend>${a.l}</legend><div class="opts">${a.o.map((o) => `<label><input type="radio" name="p${i}" value="${o}"><span>${o}</span></label>`).join('')}</div></fieldset>` : `<label class="fld"><span>${a.l}</span><span class="box"><input name="p${i}" inputmode="text" autocomplete="off"><em>${a.u}</em></span></label>`)).join('')}<div class="row"><button class="btn pri">예측 확인</button><button type="button" class="btn" data-x="stuck">막힘</button><button type="button" class="btn" data-x="new">새 값</button></div><p class="msg" role="status"></p>`; $('.simout').innerHTML = ''; };
  const reset = (nq) => { cancelAnimationFrame(raf); if (nq) q = nq; shown = false; t = 0; playing = false; set(); form(); paint(); };
  const play = () => { const T = D.dur(q, mode); cancelAnimationFrame(raf); if (still) { t = T; paint(); return; } t = 0; playing = true; let last = 0; const k = Math.max(1, T / 5); const go = (n) => { if (last) t = Math.min(T, t + ((n - last) / 1000) * k); last = n; paint(); if (t < T) raf = requestAnimationFrame(go); else playing = false; }; raf = requestAnimationFrame(go); };
  const reveal = (ans) => {
    shown = true; const Q = D.ask(q, mode); let ok = 0;
    const rows = Q.map((a, i) => { const g = ans?.[i], r = !ans ? null : a.o ? g === a.v : Math.abs(g - a.v) <= Math.max(a.tol, Math.abs(a.v) * 0.03); if (r) ok++; const n = Math.abs(a.v) < 1 || a.u === 's' ? 2 : 1; return `<tr><th scope="row">${a.l}</th><td>${ans ? (a.o ? g : f(g, n)) : '—'}</td><td><b>${a.o ? a.v : `${f(a.v, n)} ${a.u}`}</b></td><td class="${r === null ? '' : r ? 'ok' : 'no'}">${r === null ? '' : r ? '맞음' : '다름'}</td></tr><tr class="why"><td colspan="4">${inl(a.s)}</td></tr>`; }).join('');
    $('.pred').innerHTML = ''; $('.simout').innerHTML = `<div class="tw"><table><thead><tr><th scope="col">양</th><th scope="col">예측</th><th scope="col">계산</th><th scope="col"></th></tr></thead><tbody>${rows}</tbody></table></div><p class="see">${inl(typeof D.see === 'function' ? D.see(mode) : D.see)}</p><div class="row"><button type="button" class="btn pri" data-x="new">새 값으로 다시</button><button type="button" class="btn" data-x="play">움직임 다시 보기</button></div>`; play();
  };
  box.onsubmit = (e) => { e.preventDefault(); const fd = new FormData(e.target), Q = D.ask(q, mode), a = Q.map((x, i) => { const v = fd.get('p' + i); return x.o ? v : v?.trim() ? parseNum(v) : null; }); if (a.some((v) => v === null || v === undefined)) { box.querySelector('.msg').textContent = '모든 칸에 예측을 적거나 막힘을 누른다.'; return; } reveal(a); };
  box.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.m) { mode = b.dataset.m; reset(); } else if (b.dataset.x === 'new') { reset(D.fresh()); } else if (b.dataset.x === 'stuck') reveal(null); else if (b.dataset.x === 'play') play(); };
  box.oninput = (e) => { const k = e.target.dataset?.k; if (!k) return; q = { ...q, [k]: +e.target.value }; const [, u, , , s] = D.p[k]; e.target.closest('.rng').querySelector('output').textContent = `${f(q[k], s < 1 ? 1 : 0)} ${u}`; if (shown) { cancelAnimationFrame(raf); shown = false; form(); } t = 0; paint(); };
  const ro = new ResizeObserver(() => { if (!playing) paint(); }); ro.observe(box); reset();
  return () => { cancelAnimationFrame(raf); ro.disconnect(); box.onsubmit = box.onclick = box.oninput = null; };
}
