import { DEG, sin, cos, sqrt, abs, hypot, min, max, clamp, rk4, lin, fx } from '../core/util.js';
const R = String.raw;
export default [
{ id: 'motion-graph', t: '운동과 그래프', en: 'motion graphs', lv: 1, ib: ['A.1'],
  s: '수레의 움직임을 위치–시간, 속도–시간 그래프와 나란히 놓고, 기울기와 넓이가 무엇을 뜻하는지 확인한다.',
  sim: { ar: [1.12, 0.62], re: true, p: { v0: ['처음 속도', 'm s⁻¹', -4, 6, 0.5, 4], a: ['가속도', 'm s⁻²', -2, 2, 0.1, -1.2] },
    pre: [['등속도', { v0: 3, a: 0 }], ['점점 빠르게', { v0: 0, a: 1 }], ['되돌아오기', { v0: 5, a: -1.6 }]],
    init: () => ({ T: 6 }), step(s, p, dt, api) { if (s.t + dt >= s.T) { s.t = s.T - dt; api.stop(); } },
    draw(g, s, p) {
      const x = (t) => p.v0 * t + (p.a * t * t) / 2, v = (t) => p.v0 + p.a * t, T = s.T, t = min(s.t, T), xs = lin(0, T, 60).map(x), vs = [p.v0, v(T), 0], lo = min(...xs, -1), hi = max(...xs, 1), pd = (hi - lo) * 0.08;
      const [A, B] = g.rows(g.R, [0.2, 0.8]), V = g.view(A, [lo - pd, hi + pd], [0, 1], false), y = A.y + A.h - 18;
      g.ln(A.x, y, A.x + A.w, y, 'line', 2); g.ln(V.X(0), y - 5, V.X(0), y + 5, 'ink', 2); g.tx('0', V.X(0), y + 12, 'sub', 11, 'center');
      const X = V.X(x(t)); g.re(X - 17, y - 21, 34, 14, 's1', null, 0, 3); g.ci(X - 9, y - 5, 5, 'ink'); g.ci(X + 9, y - 5, 5, 'ink'); g.ar(X, y - 30, X + v(t) * 13, y - 30, 's1', 3, abs(v(t)) > 0.3 ? 'v' : ''); 
      const [P, Q] = g.nar ? g.rows(B, [1, 1]) : g.cols(B, [1, 1]);
      const a = g.plot(P, { x: [0, T], y: [lo - pd, hi + pd], xl: '시간 (s)', yl: '위치 (m)' }); a.fn(x, 's1/30', 1.5, null, 0, T); a.fn(x, 's1', 2.5, null, 0, max(0.01, t)); const k = 0.8; a.cv([[t - k, x(t) - k * v(t)], [t + k, x(t) + k * v(t)]], 's2', 2); a.dot(t, x(t), 's1', 5);
      const b = g.plot(Q, { x: [0, T], y: [min(...vs) - 1, max(...vs) + 1], xl: '시간 (s)', yl: '속도 (m s⁻¹)' }); b.area(v, 's3/28', 0, max(0.01, t)); b.fn(v, 's1', 2.5, null, 0, T); b.dot(t, v(t), 's1', 5);
    },
    read: (s, p) => [['시간', fx(s.t, 1) + ' s'], ['위치', fx(p.v0 * s.t + (p.a * s.t ** 2) / 2, 1) + ' m'], ['속도', fx(p.v0 + p.a * s.t, 1) + ' m s⁻¹']] },
  q: [['‘되돌아오기’에서 수레가 가장 멀리 간 순간, 속도–시간 그래프는 어디를 지나는가?', '속도가 0인 시간축을 지난다. 위치 그래프의 접선(주황색)이 수평이 되는 순간과 같다.'], ['속도–시간 그래프에서 초록색 넓이의 값은 화면의 어떤 값과 항상 같은가?', '출발점으로부터의 변위(위치 값)와 같다. 시간축 아래의 넓이는 음의 변위로 센다.']],
  x: R`## 직관
속도는 위치가 얼마나 빨리 변하는지, 가속도는 속도가 얼마나 빨리 변하는지를 나타낸다. 위치 그래프가 가파를수록 빠르다.
## 원리
위치 그래프의 기울기가 속도이고, 속도 그래프의 기울기가 가속도다. 거꾸로 속도 그래프 아래의 넓이는 변위다.
$$v=\frac{\Delta x}{\Delta t},\qquad a=\frac{\Delta v}{\Delta t}$$
가속도가 일정하면 속도 그래프는 직선이고, 그 아래 사다리꼴의 넓이가 변위가 된다.
$$x=\tfrac12\,(v_0+v)\,t=v_0t+\tfrac12at^2$$`,
  lim: '운동이 한 직선 위에서만 일어나고 가속도가 일정하다고 가정했다. 방향이 바뀌거나 저항처럼 속력에 따라 변하는 힘이 있으면 성분을 나누거나 미분방정식을 풀어야 한다.',
  terms: [['변위', 'displacement', '처음 위치에서 나중 위치까지의 변화량. 방향을 포함하며 이동 거리와 다르다.'], ['속도', 'velocity', '단위 시간당 변위. 크기인 속력과 달리 방향이 있다.'], ['가속도', 'acceleration', '단위 시간당 속도의 변화량. 속력이 줄어드는 운동도 가속도 운동이다.']],
  how: '등가속도 공식의 값을 그대로 그린다. 근사가 없다.' },
{ id: 'projectile', t: '포물선 운동과 공기저항', en: 'projectile motion', lv: 2, ib: ['A.1'],
  s: '수평 등속도와 수직 등가속도가 합쳐져 포물선이 만들어지는 과정, 그리고 공기저항이 그 대칭을 깨는 방식을 비교한다.',
  sim: { ar: [0.92, 0.55], re: true, p: { v0: ['처음 속력', 'm s⁻¹', 5, 50, 1, 30], ang: ['발사각', '°', 5, 85, 1, 45], k: ['저항 계수 b/m', 'm^{−1}', 0, 0.05, 0.002, 0.01], w: ['천체', { e: '지구', m: '달', r: '화성' }, 'e'] },
    pre: [['30°와 60°', { ang: 60, k: 0 }], ['강한 저항', { v0: 45, ang: 45, k: 0.04 }]],
    init(p) {
      const G = { e: 9.8, m: 1.62, r: 3.71 }[p.w], a = p.ang * DEG, run = (k) => { let y = [0, 0, p.v0 * cos(a), p.v0 * sin(a)]; const P = [[0, 0, y[2], y[3]]], h = G < 2 ? 0.02 : 0.005; let n = 0, H = 0; while (n++ < 40000) { const z = rk4(y, (u) => { const V = hypot(u[2], u[3]); return [u[2], u[3], -k * V * u[2], -G - k * V * u[3]]; }, h); H = max(H, z[1]); if (z[1] < 0) { const f = y[1] / (y[1] - z[1]); P.push([y[0] + f * (z[0] - y[0]), 0, z[2], z[3]]); return { P, h, T: (n - 1 + f) * h, H, R: P[P.length - 1][0] }; } y = z; P.push(z); } return { P, h, T: n * h, H, R: y[0] }; };
      const A = run(0), B = run(p.k); return { A, B, G, rate: max(1, A.T / 6) };
    },
    step(s, p, dt, api) { s.u = (s.u || 0) + dt * s.rate; if (s.u > s.A.T) api.stop(); },
    draw(g, s, p) {
      const V = g.plot(g.R, { x: [0, s.A.R * 1.04 + 1], y: [0, max(s.A.H * 1.15, 2)], eq: true, base: true, left: true, xl: '수평 거리 (m)', yl: '높이 (m)' });
      const D = (o, c, dash, nm) => { const n = min(o.P.length - 1, Math.floor((s.u || 0) / o.h)); V.cv(o.P.filter((_, i) => i % 4 === 0 || i === o.P.length - 1), c + '/35', 1.5, dash); V.cv(o.P.slice(0, n + 1).filter((_, i) => i % 3 === 0 || i === n), c, 2.5, dash); const q = o.P[n], X = V.X(q[0]), Y = V.Y(q[1]), f = 34 / p.v0; g.ar(X, Y, X + q[2] * f, Y, 's3', 2); g.ar(X, Y, X, Y - q[3] * f, 's3', 2); V.dot(q[0], q[1], c, 6); };
      D(s.A, 's1', [6, 5]); if (p.k > 0) D(s.B, 's2'); g.leg(p.k > 0 ? [['진공', 's1', 1], ['공기저항', 's2'], ['속도 성분', 's3']] : [['진공', 's1', 1], ['속도 성분', 's3']], V.b.x + V.b.w - 4, V.b.y + 8, 'right');
    },
    read: (s, p) => [['도달거리(진공)', fx(s.A.R) + ' m'], ['도달거리(저항)', fx(s.B.R) + ' m'], ['최고 높이(저항)', fx(s.B.H) + ' m'], ['비행시간(저항)', fx(s.B.T, 2) + ' s'], ...(p.k ? [['종단속력', fx(sqrt(s.G / p.k)) + ' m s⁻¹']] : [])] },
  q: [['저항이 없을 때 30°와 60°의 도달거리는 어떤 관계인가?', '같다. $\\sin2\\theta$가 $\\theta$와 $90^\\circ-\\theta$에서 같은 값을 갖기 때문이다. 다만 60°가 더 높이, 더 오래 난다.'], ['저항이 있으면 도달거리가 최대인 각도는 45°보다 클까, 작을까?', '지면에서 쏘아 지면에 떨어지는 경우 45°보다 작아진다. 오래 떠 있을수록 저항으로 잃는 속력이 커지기 때문이다. 각도를 바꿔 가며 확인할 수 있다.']],
  x: R`## 직관
공은 옆으로 가는 운동과 위아래 운동을 동시에 한다. 두 운동은 저항이 없는 한 서로에게 영향을 주지 않는다.
## 원리
수평 방향에는 힘이 없으므로 등속도, 수직 방향에는 중력만 있으므로 등가속도 운동이다.
$$x=v_0\cos\theta\,t,\qquad y=v_0\sin\theta\,t-\tfrac12gt^2$$
## 유도
$t=x/(v_0\cos\theta)$를 $y$에 대입하면 $x$의 이차식, 즉 포물선이 된다. $y=0$이 되는 $x$를 구하면 도달거리다.
$$R=\frac{v_0^2\sin2\theta}{g}$$
## 저항이 있을 때
빠른 공에 작용하는 저항은 대략 속력의 제곱에 비례한다. 이때 가속도는 $-g\hat y-\frac{b}{m}|\vec v|\vec v$이고, 두 성분이 $|\vec v|$를 통해 얽히므로 따로 풀 수 없다. 오르막보다 내리막이 가파른 비대칭 곡선이 된다.`,
  lim: '회전하는 공의 양력(마그누스 효과), 바람, 높이에 따른 공기 밀도와 중력의 변화는 넣지 않았다. 사거리가 수백 km가 되면 지면이 평평하다는 가정이 깨지고 경로는 타원의 일부가 된다.',
  terms: [['도달거리', 'range', '발사 지점과 같은 높이로 돌아올 때까지의 수평 이동 거리.'], ['항력', 'drag', '유체가 물체의 상대 운동을 방해하는 힘. 빠를 때는 대략 속력의 제곱에 비례한다.'], ['종단속력', 'terminal speed', '저항력과 중력이 평형을 이루어 더 빨라지지 않는 속력.']],
  how: '4차 룽게–쿠타법으로 적분한다. 저항은 속력의 제곱에 비례하는 모형만 사용했다.' },
{ id: 'collision', t: '충돌과 운동량', en: 'collisions and momentum', lv: 2, ib: ['A.2'],
  s: '두 수레가 충돌할 때 무엇이 항상 보존되고 무엇이 그렇지 않은지, 질량중심 기준으로 보면 왜 단순해지는지 확인한다.',
  sim: { ar: [0.95, 0.52], re: true, p: { m1: ['수레 1 질량', 'kg', 0.5, 5, 0.5, 2], m2: ['수레 2 질량', 'kg', 0.5, 5, 0.5, 1], u1: ['수레 1 속도', 'm s⁻¹', -3, 5, 0.5, 3], u2: ['수레 2 속도', 'm s⁻¹', -5, 3, 0.5, -1], e: ['반발계수', '', 0, 1, 0.05, 1], f: ['기준계', { lab: '실험실', cm: '질량중심' }, 'lab'] },
    pre: [['탄성, 같은 질량', { m1: 1, m2: 1, u1: 3, u2: 0, e: 1 }], ['완전 비탄성', { m1: 2, m2: 1, u1: 3, u2: 0, e: 0 }], ['벽처럼 무거운 상대', { m1: 0.5, m2: 5, u1: 3, u2: 0, e: 1 }]],
    init(p) { const M = p.m1 + p.m2, vc = (p.m1 * p.u1 + p.m2 * p.u2) / M; return { x1: -3, x2: 2.4, v1: p.u1, v2: p.u2, w1: vc - (p.e * p.m2 * (p.u1 - p.u2)) / M, w2: vc + (p.e * p.m1 * (p.u1 - p.u2)) / M, vc, hit: false, r1: 0.35 + 0.09 * p.m1, r2: 0.35 + 0.09 * p.m2 }; },
    step(s, p, dt, api) { s.x1 += s.v1 * dt; s.x2 += s.v2 * dt; const g = s.x2 - s.r2 - (s.x1 + s.r1); if (!s.hit && g <= 0 && s.v1 > s.v2) { const back = -g / (s.v1 - s.v2); s.x1 -= s.v1 * back; s.x2 -= s.v2 * back; s.hit = true; s.v1 = s.w1; s.v2 = s.w2; s.x1 += s.v1 * back; s.x2 += s.v2 * back; s.th = 0; } if (s.hit) s.th += dt; if (s.th > 1.5 || s.t > 7) api.stop(); },
    draw(g, s, p) {
      const [A, B0] = g.rows(g.R, [0.36, 0.64]), B = { x: B0.x, y: B0.y + 20, w: B0.w, h: B0.h - 20 }, F = p.f === 'cm' ? s.vc : 0, t = s.t, V = g.view(A, [-5, 5], [0, 1], false), y = A.y + A.h - 14; g.ln(A.x, y, A.x + A.w, y, 'line', 2);
      const o = p.f === 'cm' ? (p.m1 * s.x1 + p.m2 * s.x2) / (p.m1 + p.m2) : 0;
      const K = (x, r, v, c, m) => { const X = V.X(x - o), w = r * V.sx * 2, h = 18 + m * 4; g.clip({ x: A.x, y: A.y, w: A.w, h: A.h + 4 }, () => { g.re(X - w / 2, y - h - 5, w, h, c, null, 0, 4); g.tx(`${m} kg`, X, y - h / 2 - 5, 'stage', 11.5, 'center', 'middle', 700); g.ar(X, y - h - 16, X + (v - F) * 13, y - h - 16, c, 3); g.tx(`${fx(v - F, 2)} m s⁻¹`, X, y - h - 30, 'ink', 11.5, 'center', 'middle', 600); }); };
      K(s.x1, s.r1, s.v1, 's1', p.m1); K(s.x2, s.r2, s.v2, 's2', p.m2); if (p.f === 'cm') { g.ln(V.X(0), A.y, V.X(0), y, 'sub', 1, [4, 4]); g.tx('질량중심', V.X(0), y + 10, 'sub', 11, 'center'); }
      const [P, Q] = g.cols(B, [1, 1]), q = (m, v) => m * (v - F), e = (m, v) => (m * (v - F) ** 2) / 2;
      const bars = (r, tt, f, neg) => { const b = [f(p.m1, p.u1), f(p.m2, p.u2)], a = [f(p.m1, s.w1), f(p.m2, s.w2)], M = max(...[...b, ...a, b[0] + b[1], a[0] + a[1]].map(abs), 1) * 1.15; const v = g.plot(r, { x: [0, 7], y: [neg ? -M : 0, M], xt: [[1.75, '충돌 전'], [5.25, '충돌 후']], yl: tt }); const D = (x0, u, on) => { g.al(on ? 1 : 0.28, () => { [[u[0], 's1'], [u[1], 's2'], [u[0] + u[1], 's3']].forEach(([z, c], i) => { const X = v.X(x0 + i * 0.85), w = 0.7 * v.sx; g.re(X, v.Y(0), w, v.Y(z) - v.Y(0), c); }); }); }; D(0.5, b, !s.hit); D(4, a, s.hit); };
      bars(P, '운동량 (kg m s⁻¹)', q, true); bars(Q, '운동 에너지 (J)', e, false); g.leg([['수레 1', 's1'], ['수레 2', 's2'], ['합', 's3']], B.x + B.w, B0.y + 6, 'right');
    },
    read(s, p) { const P = p.m1 * p.u1 + p.m2 * p.u2, E = (p.m1 * p.u1 ** 2 + p.m2 * p.u2 ** 2) / 2, Ef = (p.m1 * s.w1 ** 2 + p.m2 * s.w2 ** 2) / 2; return [['총운동량', fx(P, 2) + ' kg m s⁻¹'], ['충돌 후 속도', `${fx(s.w1, 2)}, ${fx(s.w2, 2)} m s⁻¹`], ['잃은 운동 에너지', E > 0 ? fx((1 - Ef / E) * 100, 0) + '%' : '0%'], ['질량중심 속도', fx(s.vc, 2) + ' m s⁻¹']]; } },
  q: [['반발계수를 1에서 0으로 낮추면 초록색(합) 막대는 두 그래프에서 각각 어떻게 변하는가?', '운동량의 합은 그대로다. 운동 에너지의 합만 줄어든다. 줄어든 만큼은 열, 소리, 변형으로 바뀐다.'], ['기준계를 질량중심으로 바꾸면 충돌 전후의 운동량 합은 얼마인가?', '항상 0이다. 그래서 각 수레는 되튀면서 속도의 방향이 뒤집히고 크기가 반발계수 배가 될 뿐이다.']],
  x: R`## 직관
두 수레가 서로 주고받는 힘은 크기가 같고 방향이 반대다. 한쪽이 얻은 운동량은 다른 쪽이 잃은 운동량이다.
## 원리
외력이 없으면 전체 운동량이 보존된다. 운동 에너지는 탄성 충돌일 때만 보존된다.
$$m_1u_1+m_2u_2=m_1v_1+m_2v_2$$
## 유도
뉴턴 제3법칙 $\vec F_{12}=-\vec F_{21}$을 접촉 시간 동안 적분하면 두 충격량의 합이 0이므로 운동량의 합은 변하지 않는다. 반발계수 $e=\dfrac{v_2-v_1}{u_1-u_2}$와 연립하면
$$v_{1,2}=v_\text{cm}\mp e\,\frac{m_{2,1}}{m_1+m_2}(u_1-u_2)$$
이고, 잃은 운동 에너지는 $\frac12\frac{m_1m_2}{m_1+m_2}(1-e^2)(u_1-u_2)^2$이다. 질량중심의 운동 에너지는 어떤 충돌로도 잃을 수 없다.`,
  lim: '일직선 위의 충돌만 다루고 수레의 회전과 바닥 마찰을 무시했다. 속력이 빛의 속력에 가까워지면 $p=mv$ 대신 $p=\\gamma mv$를 써야 보존 법칙이 유지된다.', next: ['least-action', 'relativistic-dynamics'],
  terms: [['운동량', 'momentum', '질량과 속도의 곱. 외력이 없는 계에서 보존된다.'], ['충격량', 'impulse', '힘을 시간에 대해 적분한 값. 운동량의 변화량과 같다.'], ['반발계수', 'coefficient of restitution', '충돌 후 멀어지는 상대 속력과 충돌 전 가까워지는 상대 속력의 비.'], ['질량중심계', 'centre-of-mass frame', '전체 운동량이 0이 되는 기준계.']],
  how: '충돌 순간을 선형 보간으로 찾고 위 공식으로 속도를 바꾼다. 접촉 시간은 0으로 둔다.' },
{ id: 'energy-track', t: '역학적 에너지와 퍼텐셜 우물', en: 'mechanical energy', lv: 2, ib: ['A.3'],
  s: '트랙 위의 공을 에너지 준위선과 겹쳐 보면서, 힘을 계산하지 않고도 갈 수 있는 곳과 없는 곳을 판단한다.',
  sim: { ar: [0.95, 0.55], re: ['h0', 'hm', 'm'], hint: '공을 끌어 출발 위치를 바꿀 수 있다.', p: { hm: ['가운데 언덕 높이', 'm', 0, 4, 0.1, 2], b: ['저항 계수', 'kg s⁻¹', 0, 1, 0.02, 0], m: ['질량', 'kg', 0.5, 5, 0.5, 1] },
    pre: [['언덕을 넘는다', { hm: 2, b: 0 }], ['저항으로 갇힌다', { hm: 2, b: 0.3 }]],
    init(p) { const s = { x: -3.55, v: 0, q: 0, L: [] }; s.y = (x) => p.hm * (1 - (x / 2.4) ** 2) ** 2 * (abs(x) < 2.4 ? 1 : 0) + (abs(x) >= 2.4 ? 2.4 * (abs(x) - 2.4) ** 2 : 0); s.dy = (x) => (s.y(x + 1e-4) - s.y(x - 1e-4)) / 2e-4; return s; },
    step(s, p, dt) { if (s.hold) return; const G = 9.8, n = 8, h = dt / n; for (let i = 0; i < n; i++) { const d = (u) => { const k = s.dy(u[0]), w = sqrt(1 + k * k); return [u[1] / w, (-G * k) / w - (p.b / p.m) * u[1]]; }; const u = rk4([s.x, s.v], d, h); s.q += p.b * ((s.v + u[1]) / 2) ** 2 * h; s.x = u[0]; s.v = u[1]; } },
    drag(s, p, x, y, ph, g) { const V = s.V; if (!V) return false; if (ph === 0 && hypot(x - V.X(s.x), y - V.Y(s.y(s.x))) > 34) return false; s.x = clamp(V.ix(x), -4, 4); s.v = 0; s.q = 0; s.hold = ph !== 2; },
    draw(g, s, p) {
      const G = 9.8, [A, B] = g.split(g.nar ? 0.62 : 0.68), V = (s.V = g.plot(A, { x: [-4.1, 4.1], y: [0, 6.6], xl: '수평 위치 (m)', yl: '높이 (m)' })), E = s.y(s.x) + (s.v * s.v) / 2 / G;
      const pts = lin(-4.1, 4.1, 120).map((x) => [x, s.y(x)]); V.cl(() => g.pl([...pts.map((q) => [V.X(q[0]), V.Y(q[1])]), [V.b.x + V.b.w, V.b.y + V.b.h], [V.b.x, V.b.y + V.b.h]], null, 0, { fill: 'grid', close: true })); V.cv(pts, 'ink', 2.5);
      V.hl(E, 's3', '역학적 에너지 / mg', [7, 4], 'left'); const X = V.X(s.x), Y = V.Y(s.y(s.x)), k = s.dy(s.x), w = sqrt(1 + k * k); g.ln(X, Y - 8, X, V.Y(E), 's1', 3); g.ci(X + (k / w) * 9, Y - 9 / w, 9, 's2', 'stage', 2); g.ar(X, Y - 9, X + (s.v / w) * 9, Y - 9 - ((s.v * k) / w) * 9, 's1', 2.5);
      const U = p.m * G * s.y(s.x), T = (p.m * s.v ** 2) / 2, M = max((U + T + s.q) * 1.12, 1), v = g.plot(B, { x: [0, 3.4], y: [0, M], xt: [[0.6, '위치'], [1.7, '운동'], [2.8, '열']], yl: '에너지 (J)' }); [[U, 's2'], [T, 's1'], [s.q, 's8']].forEach(([e, c], i) => g.re(v.X(0.2 + i * 1.1), v.Y(0), 0.8 * v.sx, v.Y(e) - v.Y(0), c));
    },
    read(s, p) { const G = 9.8, U = p.m * G * s.y(s.x), T = (p.m * s.v ** 2) / 2; return [['속력', fx(abs(s.v), 2) + ' m s⁻¹'], ['역학적 에너지', fx(U + T, 1) + ' J'], ['발생한 열', fx(s.q, 1) + ' J'], ['합계', fx(U + T + s.q, 1) + ' J']]; } },
  q: [['저항이 0일 때 질량을 5배로 바꾸면 공이 언덕을 넘는지 여부가 달라지는가?', '달라지지 않는다. 운동 에너지와 위치 에너지가 모두 질량에 비례하므로 질량이 약분된다.'], ['초록색 선이 트랙보다 낮아지는 구간에는 공이 왜 들어갈 수 없는가?', '그 구간에서는 운동 에너지가 음수여야 하기 때문이다. 고전역학에서는 불가능하지만, 양자역학에서는 [[tunneling|터널링]]으로 파동함수가 스며든다.']],
  x: R`## 직관
높은 곳의 공은 위치 에너지를, 빠른 공은 운동 에너지를 갖는다. 트랙이 어떤 모양이든 둘의 교환 비율은 높이 차이만으로 정해진다.
## 원리
$$E=\tfrac12mv^2+mgy$$
중력처럼 한 일이 경로와 무관한 힘을 **보존력**이라 하고, 이때 $F=-\dfrac{dU}{dx}$인 위치 에너지를 정의할 수 있다.
## 유도
뉴턴 제2법칙의 접선 성분에 속력을 곱하면 $mv\dfrac{dv}{dt}=-mg\dfrac{dy}{dt}$이고, 정리하면 $\dfrac{d}{dt}\left(\frac12mv^2+mgy\right)=0$이다. 트랙의 수직항력은 속도와 수직이라 일을 하지 않으므로 식에 나타나지 않는다.
저항이 있으면 역학적 에너지는 줄지만 발생한 열까지 더한 합계는 일정하다.`,
  lim: '공의 회전 에너지를 무시한 점입자 모형이다. 굴러가는 공은 에너지의 일부가 회전에 쓰여 더 느리다. 저항은 속력에 비례한다고 단순화했다.', next: ['rolling', 'least-action'],
  terms: [['보존력', 'conservative force', '한 일이 경로와 무관하고 처음과 나중 위치만으로 정해지는 힘.'], ['퍼텐셜 우물', 'potential well', '위치 에너지의 극솟값 주변. 에너지가 부족하면 그 안에 갇힌다.'], ['전환점', 'turning point', '운동 에너지가 0이 되어 방향이 바뀌는 위치.'], ['일률', 'power', '단위 시간당 전달되는 에너지. $P=Fv$로도 쓴다.']],
  how: '트랙을 따른 속력을 변수로 4차 룽게–쿠타법으로 적분하고, 열은 저항력이 한 일을 누적해 구한다.' },
];
