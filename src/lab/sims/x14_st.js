import { PI, TAU, DEG, sin, cos, sqrt, min, max, clamp, range, fx, log, floor, round, atan2, acos, RNG, css } from '../core/util.js';
const R = String.raw, CL = 299792458, GM = 3.986004418e14, RE = 6.371e6;
export const aber = (c, b) => (c + b) / (1 + b * c), dopp = (c1, b) => 1 / (sqrt(1 / (1 - b * b)) * (1 - b * c1));
export default [
{ id: 'twin-paradox', t: '쌍둥이 역설', en: 'twin paradox', lv: 2, ib: ['A.5'],
  s: '우주선을 타고 다녀온 쌍둥이가 덜 늙는 이유를 시공간 도표에서 찾고, 서로 보낸 신호를 세어 두 사람의 관측이 모순되지 않음을 확인한다.',
  sim: { ar: [1.22, 0.58], re: true, p: { v: ['우주선의 속력', 'c', 0.1, 0.95, 0.01, 0.8], D: ['목적지까지의 거리', '광년', 1, 10, 0.5, 4], s: ['보내는 신호', { a: '지구 → 우주선', b: '우주선 → 지구' }, 'b'] }, pre: [['0.6c로 3광년', { v: 0.6, D: 3 }], ['0.8c로 4광년', { v: 0.8, D: 4 }], ['느린 여행', { v: 0.2, D: 2 }]],
    c: (p) => { const T = (2 * p.D) / p.v, g = 1 / sqrt(1 - p.v * p.v); return { T, g, tau: T / g }; }, init(p) { const c = this.c(p), E = [], n = p.s === 'a' ? floor(c.T + 1e-9) : floor(c.tau + 1e-9); for (let k = 1; k <= n; k++) { if (p.s === 'a') { const t = k, q = (t + 0) / (1 - p.v); let tr, x; if (q * p.v <= p.D) { tr = q; x = p.v * q; } else { tr = (2 * p.D + t) / (1 + p.v); x = 2 * p.D - p.v * tr; } if (tr <= c.T + 1e-9) E.push({ k, a: [0, t], b: [max(0, x), tr] }); } else { const t = k * c.g, x = t <= c.T / 2 ? p.v * t : 2 * p.D - p.v * t; E.push({ k, a: [max(0, x), t], b: [0, t + max(0, x)] }); } } return { u: 0, E, c }; },
    step(s, p, dt, api) { s.u = min(s.c.T, s.u + (dt * s.c.T) / 9); if (s.u >= s.c.T) api.stop(); },
    draw(g, s, p) {
      const [A, B] = g.nar ? g.cols(g.R, [0.56, 0.44], 14) : g.cols(g.R, [0.54, 0.46], 30), c = s.c, V = g.plot(A, { x: [-0.12 * p.D, p.D * 1.18], y: [0, c.T * 1.04], xl: '거리 (광년)', yl: '지구의 시간 (년)', nx: g.nar ? 3 : 5 }), ship = (t) => (t <= c.T / 2 ? p.v * t : 2 * p.D - p.v * t); for (const e of s.E) { if (e.a[1] > s.u) continue; const f = clamp((s.u - e.a[1]) / max(1e-9, e.b[1] - e.a[1]), 0, 1), q = [e.a[0] + (e.b[0] - e.a[0]) * f, e.a[1] + (e.b[1] - e.a[1]) * f]; V.cv([e.a, q], 's4', 1.3); } V.cv([[0, 0], [0, min(s.u, c.T)]], 's1', 3.4); const P = [[0, 0]]; if (s.u > c.T / 2) P.push([p.D, c.T / 2]); P.push([ship(s.u), s.u]); V.cv(P, 's2', 3.4); V.dot(0, s.u, 's1', 6); V.dot(ship(s.u), s.u, 's2', 6); for (let k = 1; k <= c.tau + 1e-9; k++) { const t = k * c.g; if (t <= s.u) V.dot(ship(t), t, 's2', 3); } if (!g.nar) g.leg([['지구', 's1'], ['우주선', 's2'], ['빛 신호', 's4']], V.b.x + V.b.w, V.b.y - 11, 'right');
      const C = B, w = C.w, mid = C.x + w / 2, face = (x, y, age, col, n) => { g.ci(x, y, 24, null, col, 3); g.ln(x, y, x + 15 * sin(age * TAU), y - 15 * cos(age * TAU), col, 3); g.tx(n, x, y - 36, 'ink', 12.5, 'center', 'middle', 600); g.tx(`${fx(age, 2)}년`, x, y + 38, 'ink', 14, 'center', 'middle', 700); }; const y1 = C.y + 58; face(C.x + w * 0.27, y1, s.u, 's1', g.nar ? '지구' : '지구에 남은 쪽'); face(C.x + w * 0.75, y1, s.u / c.g, 's2', g.nar ? '우주선' : '우주선을 탄 쪽'); const U = g.plot({ x: C.x, y: C.y + 122, w: C.w, h: C.h - 122 }, { x: [0, p.s === 'a' ? c.tau : c.T], y: [0, max(1, s.E.length) + 0.5], xl: p.s === 'a' ? '우주선의 시계 (년)' : '지구의 시계 (년)', yl: '받은 신호의 수', nx: 3 }), rec = s.E.filter((e) => e.b[1] <= s.u + 1e-9), tm = (e) => (p.s === 'a' ? e.b[1] / c.g : e.b[1]), S = [[0, 0]]; rec.forEach((e, i) => { S.push([tm(e), i], [tm(e), i + 1]); }); S.push([p.s === 'a' ? s.u / c.g : s.u, rec.length]); U.cv(S, 's4', 2.4);
    },
    read(s, p) { const c = s.c, k = sqrt((1 + p.v) / (1 - p.v)); return [['지구에서 지난 시간', fx(c.T, 2) + '년'], ['우주선에서 지난 시간', fx(c.tau, 2) + '년'], ['나이의 차이', fx(c.T - c.tau, 2) + '년'], ['멀어질 때, 다가올 때 신호 간격', `${fx(k, 2)}, ${fx(1 / k, 2)}년`]]; } },
  q: [['우주선에서 보면 지구가 멀어졌다가 돌아온다. 그렇다면 지구에 남은 쪽이 덜 늙어야 하지 않는가?', '두 상황은 대칭이 아니다. 우주선은 되돌아올 때 관성계를 바꾸지만 지구에 남은 쪽은 하나의 관성계에 머문다. 도표에서 지구의 길은 곧은 직선이고 우주선의 길은 꺾여 있다.'], ['공간에서는 꺾인 길이 직선보다 길다. 시공간에서 꺾인 길의 고유시간은 직선보다 긴가?', '짧다. 시공간의 간격은 $c^2\\Delta t^2-\\Delta x^2$로 공간 성분을 빼기 때문이다. 두 사건을 잇는 길 가운데 곧은 길의 고유시간이 가장 길다.']],
  x: R`## 직관
두 도시를 잇는 길이 여러 개이고 저마다 거리가 다르듯, 두 사건(출발과 재회)을 잇는 시공간의 길도 저마다 걸리는 시간이 다르다. 시계는 자기가 지나온 길의 길이를 잰다.
## 고유시간
속력 $v$로 움직이는 시계의 고유시간은
$$\Delta\tau=\sqrt{\Delta t^2-\frac{\Delta x^2}{c^2}}=\Delta t\sqrt{1-\frac{v^2}{c^2}}=\frac{\Delta t}\gamma$$
이다. 갈 때와 올 때를 더하면, 거리 $D$를 왕복하는 동안
$$T_{\text{지구}}=\frac{2D}v,\qquad T_{\text{우주선}}=\frac{2D}{\gamma v}$$
이다.
## 신호로 확인하기
1년마다 신호를 보내면, 멀어지는 동안에는 도플러 효과로 간격이
$$k=\sqrt{\frac{1+\beta}{1-\beta}}$$
년으로 늘어나고, 다가오는 동안에는 $1/k$년으로 줄어든다.
- 우주선은 되돌아서는 순간부터 지구의 신호를 자주 받는다. 자기 시간의 절반은 드물게, 절반은 자주 받는다.
- 지구는 우주선이 되돌아선 사실을 빛이 도착해야 안다. 드물게 받는 기간이 훨씬 길다.

어느 쪽에서 세어도 신호의 수가 상대의 나이와 정확히 일치한다.
## 우주선의 관점
갈 때의 관성계에서 돌아설 때 지구의 시각은 $\dfrac{D}{\gamma^2v}$, 올 때의 관성계에서는 $\dfrac{2D}v-\dfrac{D}{\gamma^2v}$이다. 관성계를 바꾸는 순간 '지금'에 해당하는 지구의 시각이 크게 건너뛴다. 이 차이가 빠진 시간이다.
## 실험
1971년 하펠레와 키팅은 원자시계를 비행기에 실어 지구를 돌게 해 예측과 맞는 차이를 측정했다. 가속기의 저장 고리에서 도는 뮤온은 정지한 뮤온보다 $\gamma$배 오래 산다.`,
  lim: '되돌아서는 시간을 0으로 두었다. 실제로는 천천히 가속해야 하지만, 시계의 차이는 가속도 자체가 아니라 매 순간의 속력으로 정해지므로 계산 방법은 같다. 지구의 중력에 의한 시간 차이는 무시했다.', next: ['equivalence', 'rindler'],
  terms: [['고유시간', 'proper time', '물체와 함께 움직이는 시계가 잰 시간. 시공간 길의 길이에 해당한다.'], ['관성계', 'inertial frame', '힘을 받지 않는 물체가 등속으로 움직이는 기준계.'], ['세계선', 'worldline', '물체가 시공간에서 지나는 길.']],
  how: '신호는 보내는 쪽의 시계로 1년마다 하나씩 보낸다. 도표는 지구의 관성계에서 그린 것이고, 우주선의 세계선에 찍힌 점은 우주선의 시계로 1년 간격이다.' },
{ id: 'aberration', t: '빛에 가까운 속력으로 본 별하늘', en: 'relativistic aberration', lv: 3, ib: [],
  s: '속력을 높이며 앞쪽 하늘에 별이 몰리고 색과 밝기가 변하는 모습을 보고, 광행차와 도플러 효과를 하나의 식에서 얻는다.',
  sim: { ar: [1.14, 0.54], p: { b: ['속력', 'c', 0, 0.99, 0.01, 0.6], v: ['보는 방향', { f: '앞쪽', b: '뒤쪽', w: '하늘 전체' }, 'f'], d: ['도플러 효과(색과 밝기)', true] }, pre: [['정지', { b: 0 }], ['0.5c', { b: 0.5 }], ['0.95c', { b: 0.95 }]], init: () => { const r = new RNG(21); return { S: range(1500, () => { const c = 2 * r.u() - 1; return [c, r.u() * TAU, 0.25 + 0.75 * r.u() ** 3, 3200 + 7000 * r.u() ** 2]; }) }; },
    still: true, bb: (T) => { const x = clamp(T, 900, 40000) / 100, a = x <= 66 ? 255 : 329.7 * (x - 60) ** -0.1332, b = x <= 66 ? 99.47 * log(x) - 161.1 : 288.1 * (x - 60) ** -0.0755, c = x >= 66 ? 255 : x <= 19 ? 0 : 138.5 * log(x - 10) - 305; return [a, b, c].map((v) => clamp(round(v), 0, 255)); },
    draw(g, s, p) {
      const [A, B] = g.nar ? g.rows(g.R, [0.66, 0.34], 14) : g.cols(g.R, [0.6, 0.4], 26), S = p.v === 'w' ? min(A.w / 2, A.h) * 0.98 : min(A.w, A.h), r = p.v === 'w' ? { x: A.x + (A.w - 2 * S) / 2, y: A.y + (A.h - S) / 2, w: 2 * S, h: S } : { x: A.x + (A.w - S) / 2, y: A.y + (A.h - S) / 2, w: S, h: S }, X = r.x + r.w / 2, Y = r.y + r.h / 2; g.c.save(); g.c.beginPath(); if (p.v === 'w') g.c.ellipse(X, Y, r.w / 2, r.h / 2, 0, 0, TAU); else g.c.arc(X, Y, S / 2, 0, TAU); g.c.clip(); g.re(r.x, r.y, r.w, r.h, '#05070b'); let n = 0; for (const [c, f, m, T] of s.S) { const c1 = aber(c, p.b), D = dopp(c1, p.b); if (c1 > cos(30 * DEG)) n++; const th = acos(clamp(c1, -1, 1)); let x, y; if (p.v === 'w') { const la = Math.asin(sin(th) * sin(f)), lo = atan2(sin(th) * cos(f), cos(th)); let q = la; for (let i = 0; i < 6; i++) q -= (2 * q + sin(2 * q) - PI * sin(la)) / (2 + 2 * cos(2 * q) || 1e-6); x = X + (r.w / 2) * (lo / PI) * cos(q); y = Y - (r.h / 2) * sin(q); } else { const t = p.v === 'f' ? th : PI - th; if (t > PI / 2) continue; const q = (S / 2) * (t / (PI / 2)); x = X + q * cos(f); y = Y - q * sin(f); } const B0 = p.d ? m * clamp(D, 0.05, 20) ** 2.4 : m, a = clamp(B0 * 1.1, 0.03, 1), rr = clamp(0.8 + 1.5 * sqrt(B0), 0.5, 5.5), col = this.bb(p.d ? T * D : T); g.ci(x, y, rr, css(col, a)); } s.n = n; g.c.restore(); if (p.v === 'w') g.el(X, Y, r.w / 2, r.h / 2, 0, null, 'line', 1.4); else { g.ci(X, Y, S / 2, null, 'line', 1.4); g.ci(X, Y, (S / 2) * (30 / 90), null, '#ffffff55', 1, [4, 4]); } g.tx({ f: '앞쪽 반구', b: '뒤쪽 반구', w: '하늘 전체(가운데가 앞)' }[p.v], A.x, A.y + 7, 'ink', 12, 'left', 'middle', 600);
      const V = g.plot(B, { x: [0, 180], y: [0, 180], xl: '정지했을 때 별의 방향 (°)', yl: '움직일 때 보이는 방향 (°)', xt: [[0], [45], [90], [135], [180]], yt: [[0], [45], [90], [135], [180]] }); V.cv([[0, 0], [180, 180]], 'sub', 1.4, [4, 4]); V.fn((d) => acos(clamp(aber(cos(d * DEG), p.b), -1, 1)) / DEG, 's1', 2.8); const m = acos(p.b) / DEG; V.dot(90, m, 's2', 6, `옆의 별은 ${fx(m, 0)}°에`);
    },
    read(s, p) { return [['로런츠 인자 γ', fx(1 / sqrt(1 - p.b * p.b), 3)], ['정면의 별빛 진동수', fx(sqrt((1 + p.b) / (1 - p.b)), 2) + '배'], ['뒤쪽의 별빛 진동수', fx(sqrt((1 - p.b) / (1 + p.b)), 2) + '배'], ['앞쪽 30° 안에 보이는 별(정지 때 6.7%)', fx(((1 - (cos(30 * DEG) - p.b) / (1 - p.b * cos(30 * DEG))) / 2) * 100, 0) + '%']]; } },
  q: [['빠르게 날아가면 영화처럼 별들이 길게 늘어난 선으로 보이는가?', '아니다. 별은 점으로 남고 앞쪽으로 모인다. 옆에 있던 별, 심지어 뒤에 있던 별의 일부도 앞쪽에 보이게 된다.'], ['앞쪽의 별이 밝아지는 이유는 도플러 효과로 광자 하나의 에너지가 커지는 것뿐인가?', '그것만이 아니다. 같은 시간에 도착하는 광자의 수도 늘고, 빛이 더 좁은 각도에 모인다. 세 효과가 겹쳐 세기가 도플러 인자의 네제곱에 비례해 커진다.']],
  x: R`## 직관
빗속을 달리면 비가 앞에서 비스듬히 내리는 것처럼 보인다. 빛도 마찬가지로, 움직이는 관찰자에게는 앞쪽에서 오는 것처럼 방향이 기운다. 다만 빛의 속력은 누구에게나 같으므로 속도를 단순히 더해서는 안 된다.
## 유도
빛의 4차원 파수 벡터 $k^\mu=\frac\omega c(1,\cos\theta,\sin\theta)$를 로런츠 변환한다. 별빛은 $\theta$ 방향의 별에서 오므로 진행 방향은 반대다. 부호를 정리하면
$$\cos\theta'=\frac{\cos\theta+\beta}{1+\beta\cos\theta}$$
$$\frac{\omega'}\omega=\gamma(1+\beta\cos\theta)=\frac1{\gamma(1-\beta\cos\theta')}$$
이다. 첫 식이 광행차, 둘째 식이 도플러 효과다. 하나의 벡터를 변환한 두 성분이라 서로 떼어 낼 수 없다.
## 앞쪽으로 모이는 정도
옆($\theta=90^\circ$)에 있던 별은 $\cos\theta'=\beta$로 옮겨 간다. $\gamma\gg1$이면 $\theta'\approx1/\gamma$이다. 하늘의 절반이 각도 $1/\gamma$ 안에 모인다. [[radiation|빠른 전하의 복사]]가 앞으로 몰리는 것과 같은 식이다.
## 밝기
단위 입체각, 단위 진동수당 세기를 진동수의 세제곱으로 나눈 $I_\nu/\nu^3$은 로런츠 불변량이다. 따라서 전체 세기는 $D^4$($D=\omega'/\omega$)에 비례한다. 흑체 복사는 온도가 $DT$인 흑체 복사로 보인다.
## 관측되는 예
- 지구의 공전($\beta=10^{-4}$)으로 별의 위치가 1년에 20.5각초만큼 타원을 그린다. 1720년대에 브래들리가 발견했고, 지구가 움직인다는 직접적인 증거가 되었다.
- 우주배경복사는 태양계의 운동(초속 약 370 km) 방향으로 0.12%만큼 뜨겁게 보인다.
- 활동성 은하의 제트는 우리를 향한 쪽만 밝게 보이는 경우가 많다.`,
  lim: '별을 무한히 멀리 있는 점으로 보고 하늘 전체에 고르게 뿌렸다. 가까운 물체는 빛이 도착하는 시간의 차이 때문에 모양도 돌아가거나 휘어 보인다. 밝기 변화는 화면에 나타낼 수 있도록 실제보다 완만하게 표시했다.', next: ['radiation', 'relativistic-dynamics'],
  terms: [['광행차', 'aberration', '관찰자의 운동 때문에 빛이 오는 방향이 달라져 보이는 현상.'], ['도플러 인자', 'Doppler factor', '관측한 진동수와 원래 진동수의 비.'], ['상대론적 빔 효과', 'relativistic beaming', '빠르게 움직이는 광원의 빛이 진행 방향으로 몰리고 밝아지는 현상.'], ['로런츠 불변량', 'Lorentz invariant', '모든 관성계에서 값이 같은 양.']],
  how: '하늘에 무작위로 뿌린 별 1500개의 방향을 광행차 식으로 옮긴다. 별의 색은 표면 온도(약 3200~10000 K)에 도플러 인자를 곱한 흑체의 색으로 어림한다. 실제 별자리가 아니다.' },
];
