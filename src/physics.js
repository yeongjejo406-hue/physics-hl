// 시뮬레이션 계산. test/physics.test.mjs가 해석해와 비교한다.
export const G = 9.8;
export const suvat = (u, a, t) => ({ v: u + a * t, s: u * t + (a * t * t) / 2, turn: a && -u / a > 0 && -u / a < t ? -u / a : null });

/** 꺾은선 속도–시간 그래프의 변위와 이동 거리. pts: [[t, v], ...] */
export function areas(pts) {
  const parts = [];
  for (let i = 1; i < pts.length; i++) {
    const [t0, v0] = pts[i - 1], [t1, v1] = pts[i];
    if (v0 * v1 < 0) { const tz = t0 + ((t1 - t0) * v0) / (v0 - v1); parts.push([t0, v0, tz, 0], [tz, 0, t1, v1]); } else parts.push([t0, v0, t1, v1]);
  }
  const A = parts.map(([a, x, b, y]) => ((x + y) / 2) * (b - a));
  return { parts, A, disp: A.reduce((p, c) => p + c, 0), dist: A.reduce((p, c) => p + Math.abs(c), 0) };
}

/** 포물선 운동. k는 속력 제곱에 비례하는 저항의 계수(b/m, 단위 m⁻¹) */
export function shoot(u, deg, h0, k = 0, dt = 0.002) {
  const th = (deg * Math.PI) / 180, f = ([, , x, y]) => { const v = Math.hypot(x, y); return [x, y, -k * v * x, -G - k * v * y]; };
  let y = [0, h0, u * Math.cos(th), u * Math.sin(th)], t = 0, H = h0; const P = [[0, ...y]];
  while (t < 60) {
    const add = (a, b, c) => a.map((v, i) => v + b[i] * c), k1 = f(y), k2 = f(add(y, k1, dt / 2)), k3 = f(add(y, k2, dt / 2)), k4 = f(add(y, k3, dt)), z = y.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
    if (z[1] <= 0) { const q = y[1] / (y[1] - z[1]), e = y.map((v, i) => v + q * (z[i] - v)); t += q * dt; P.push([t, e[0], 0, e[2], e[3]]); return { P, T: t, H, R: e[0], v: Math.hypot(e[2], e[3]) }; }
    y = z; t += dt; H = Math.max(H, y[1]); P.push([t, ...y]);
  }
  return { P, T: t, H, R: y[0], v: Math.hypot(y[2], y[3]) };
}

/** 단열된 두 물체가 이르는 온도. C1, C2는 질량×비열 */
export const mix = (C1, T1, C2, T2) => (C1 * T1 + C2 * T2) / (C1 + C2);
export const ICE = { ci: 2100, cw: 4200, L: 334000 };
/** 물(mw kg, Tw °C)에 얼음(mi kg, Ti ≤ 0 °C)을 넣었을 때의 최종 온도와 남은 얼음의 질량 */
export function iceMix(mw, Tw, mi, Ti) {
  const { ci, cw, L } = ICE, have = mw * cw * Tw, warm = mi * ci * -Ti;
  if (have >= warm + mi * L) return { T: (have - warm - mi * L) / ((mw + mi) * cw), left: 0 };
  if (have >= warm) return { T: 0, left: mi - (have - warm) / L };
  const need = warm - have; // 물이 얼기 시작한다
  return need <= mw * L ? { T: 0, left: mi + need / L } : { T: -(need - mw * L) / ((mw + mi) * ci), left: mw + mi };
}
/** 흑체 스펙트럼(파장 nm, 온도 K). 비교용이라 상수 배는 뺐다 */
export const planck = (nm, T) => { const x = 1.438777e7 / (nm * T); return x > 600 ? 0 : 1 / ((nm / 1000) ** 5 * Math.expm1(x)); };

/** 에너지 균형 모형의 평형 온도. a 알베도, k 지표로 돌아오는 비율, d 태양까지의 거리(AU) */
export const SB = 5.67e-8, SOLAR = 1360;
export const balance = (a, k, d = 1) => (((1 - a) * SOLAR) / (4 * d * d) / (SB * (1 - k))) ** 0.25;

/** 이상기체의 한 과정. m: '0' 등온, '1' 등압, '2' 등적. x는 바뀌는 양(등온·등압은 부피, 등적은 압력)의 배율 */
export const RG = 8.31;
export function gasStep(n, V, T, x, m) { const P = (n * RG * T) / V, V2 = m === '2' ? V : V * x, T2 = m === '0' ? T : T * x; return { P, V2, T2, P2: (n * RG * T2) / V2 }; }
/** 맥스웰 속력 분포(확률 밀도, s m⁻¹). M은 kg mol⁻¹ */
export const maxwell = (v, T, M) => { const a = M / (2 * RG * T); return 4 * Math.PI * (a / Math.PI) ** 1.5 * v * v * Math.exp(-a * v * v); };
export const vrms = (T, M) => Math.sqrt((3 * RG * T) / M);

/** 단원자 이상기체의 한 과정. m: '0' 등온, '1' 단열, '2' 등압, '3' 등적. x는 부피(등적은 압력)의 배율. W는 기체가 한 일 */
export function process(n, V, T, x, m) {
  const T2 = m === '0' ? T : m === '1' ? T * x ** (-2 / 3) : T * x, V2 = m === '3' ? V : V * x, U = 1.5 * n * RG * (T2 - T), W = m === '0' ? n * RG * T * Math.log(x) : m === '1' ? -U : m === '2' ? n * RG * (T2 - T) : 0;
  return { P: (n * RG * T) / V, P2: (n * RG * T2) / V2, V2, T2, U, W, Q: m === '1' ? 0 : U + W };
}
/** 카르노 순환의 꼭짓점 [부피, 압력, 온도] (A의 부피와 압력이 1). 등온 팽창 비 r */
export function carnot(Th, Tc, r = 2) { const k = (Th / Tc) ** 1.5, c = Tc / Th; return [[1, 1, Th], [r, 1 / r, Th], [r * k, c / (r * k), Tc], [k, c / k, Tc]]; }

/** 저항 둘을 이은 회로. m: '0' 직렬, '1' 병렬 */
export function pair(V, a, b, m) { const R = m === '0' ? a + b : (a * b) / (a + b), I = V / R, i1 = m === '0' ? I : V / a, i2 = m === '0' ? I : V / b; return { R, I, i1, i2, v1: i1 * a, v2: i2 * b, p1: i1 * i1 * a, p2: i2 * i2 * b }; }
/** 내부 저항 r인 전지에 외부 저항 R */
export function cell(e, r, R) { const I = e / (R + r); return { I, V: I * R, P: I * I * R, eff: R / (R + r) }; }

/** 단순조화운동. x = x0 sin(wt + ph) */
export const shm = (x0, w, t, ph = 0) => ({ x: x0 * Math.sin(w * t + ph), v: w * x0 * Math.cos(w * t + ph), a: -w * w * x0 * Math.sin(w * t + ph) });
export const shmE = (m, w, x0, x) => { const T = 0.5 * m * w * w * x0 * x0, p = 0.5 * m * w * w * x * x; return { T, p, k: T - p }; };

/** 오른쪽으로 나아가는 파동의 변위. x와 파장은 같은 단위, z = t/T, ph는 처음 위상 */
export const wave = (A, L, x, z, ph = 0) => A * Math.sin((2 * Math.PI * x) / L - 2 * Math.PI * z + ph);

/** 스넬의 법칙. 각은 °. 전반사하면 r은 null, 임계각이 없으면 c는 null */
export function snell(n1, n2, a) {
  const D = 180 / Math.PI, k = (n1 * Math.sin(a / D)) / n2;
  return { r: k <= 1 ? Math.asin(k) * D : null, c: n1 > n2 ? Math.asin(n2 / n1) * D : null };
}
/** 슬릿 N개의 상대 세기(가운데 1). s = sin θ, 길이는 모두 같은 단위 */
export function slits(s, b, d, N, L) {
  const B = (Math.PI * b * s) / L, G = (Math.PI * d * s) / L, one = Math.abs(B) < 1e-9 ? 1 : Math.sin(B) / B, k = Math.sin(G);
  return (one * (N < 2 || Math.abs(k) < 1e-9 ? 1 : Math.sin(N * G) / (N * k))) ** 2;
}
/** 격자의 가장 큰 차수. lines는 1 mm당 선의 수, L은 nm */
export const orders = (lines, L) => Math.floor(1e6 / lines / L + 1e-9);

/** 정상파의 조화. 끝이 같으면 k번째가 k차, 다르면 2k-1차. n은 조화 번호 */
export function harmonic(ends, L, v, k) {
  const odd = ends === '1', n = odd ? 2 * k - 1 : k, lam = ((odd ? 4 : 2) * L) / n;
  return { n, lam, f: v / lam, next: ((odd ? n + 2 : n + 1) * v) / ((odd ? 4 : 2) * L) };
}
/** 강제 진동의 정상 상태. z는 감쇠비, r은 구동/고유 진동수. 진폭은 천천히 밀 때를 1로 둔 값 */
export const forced = (z, r) => ({ A: 1 / Math.hypot(1 - r * r, 2 * z * r), ph: Math.atan2(2 * z * r, 1 - r * r) });
/** x=1에서 가만히 놓은 감쇠 진동. a = w0·t */
export function damped(z, a) {
  if (Math.abs(z - 1) < 1e-6) return (1 + a) * Math.exp(-a);
  if (z < 1) { const k = Math.sqrt(1 - z * z); return Math.exp(-z * a) * (Math.cos(k * a) + (z / k) * Math.sin(k * a)); }
  const k = Math.sqrt(z * z - 1), p = -z + k, q = -z - k; return (p * Math.exp(q * a) - q * Math.exp(p * a)) / (p - q);
}

/** 도플러 효과. u는 가까워지면 양수, who '0' 파원이 움직임, '1' 관측자가 움직임. lam은 매질 속 파장 */
export function doppler(f, v, u, who) {
  return who === '0' ? { f: (f * v) / (v - u), lam: (v - u) / f } : { f: (f * (v + u)) / v, lam: v / f };
}

/** 도르래로 이은 두 물체. a는 m1이 내려가는 쪽이 양 */
export const atwood = (m1, m2, g = 9.8) => ({ a: ((m1 - m2) * g) / (m1 + m2), T: (2 * m1 * m2 * g) / (m1 + m2) });
/** 빗면에 가만히 놓은 물체. 각은 ° */
export function ramp(m, deg, ms, md, g = 9.8) {
  const q = (deg * Math.PI) / 180, N = m * g * Math.cos(q), P = m * g * Math.sin(q), go = Math.tan(q) > ms;
  return { N, P, go, F: go ? md * N : P, a: go ? g * (Math.sin(q) - md * Math.cos(q)) : 0 };
}
/** 수평면에서 힘 P로 당기는 물체의 마찰 */
export function pull(m, P, ms, md, g = 9.8) { const max = ms * m * g, go = P > max, F = go ? md * m * g : P; return { max, go, F, a: (P - F) / m }; }
/** 점성 유체 속의 공. 스토크스 항력만 넣은 종단 속도(아래가 양)와 시간 상수 */
export const settle = (r, rs, rf, eta, g = 9.8) => ({ v: (2 * r * r * (rs - rf) * g) / (9 * eta), tau: (2 * r * r * rs) / (9 * eta) });
/** 일직선 충돌. e = 0이면 붙고 1이면 탄성 */
export function hit(m1, m2, u1, u2, e) {
  const V = (m1 * u1 + m2 * u2) / (m1 + m2), d = (e * (u1 - u2)) / (m1 + m2), v1 = V - m2 * d, v2 = V + m1 * d, k = (a, b) => (m1 * a * a + m2 * b * b) / 2;
  return { v1, v2, V, K0: k(u1, u2), K1: k(v1, v2) };
}
/** 정지한 표적과의 2차원 탄성 충돌. 표적이 튀어 나가는 각 deg는 처음 방향에서 잰다 */
export function glance(m1, m2, u, deg) {
  const q = (deg * Math.PI) / 180, v2 = (2 * m1 * u * Math.cos(q)) / (m1 + m2), x = u - (m2 / m1) * v2 * Math.cos(q), y = (m2 / m1) * v2 * Math.sin(q);
  return { v2, x, y, v1: Math.hypot(x, y), a: (Math.atan2(y, x) * 180) / Math.PI };
}

/** 움직이던 물체가 용수철을 누르는 최대 길이. g가 0이면 수평, 아니면 위에서 아래로 */
export const squash = (m, v, k, g = 0) => (m * g + Math.sqrt((m * g) ** 2 + k * m * v * v)) / k;
/** 일정한 일률 P, 일정한 저항 F로 달리는 물체의 속력. [시각, 속력] 목록 */
export function drive(m, P, F, T, u = 0, n = 2000) {
  const h = T / n, o = [[0, u]]; let K = 0.5 * m * u * u; // 운동 에너지로 적분하면 v = 0에서도 발산하지 않는다
  const d = (k) => P - F * Math.sqrt((2 * Math.max(k, 0)) / m);
  for (let i = 1; i <= n; i++) { const a = d(K), b = d(K + (a * h) / 2), c = d(K + (b * h) / 2), e = d(K + c * h); K = Math.max(0, K + (h * (a + 2 * b + 2 * c + e)) / 6); o.push([i * h, Math.sqrt((2 * K) / m)]); }
  return o;
}

/** 관성모멘트의 계수 I = k m R². 막대는 길이를 R로 넣는다 */
export const SHAPES = [['고리', 1], ['원판(원통)', 0.5], ['속이 찬 공', 0.4], ['속이 빈 공', 2 / 3], ['막대, 가운데 축', 1 / 12], ['막대, 끝 축', 1 / 3]];
/** 미끄러지지 않고 빗면을 구르는 물체. k = I/(mR²), 각은 °, 길이 L */
export function rollDown(k, deg, L, g = 9.8) { const s = Math.sin((deg * Math.PI) / 180), a = (g * s) / (1 + k); return { a, v: Math.sqrt(2 * a * L), t: Math.sqrt((2 * L) / a), rot: k / (1 + k), mu: (k / (1 + k)) * Math.tan((deg * Math.PI) / 180) }; }
/** 원통에 감은 실에 매달린 물체 M. 원통은 질량 m인 속이 찬 원통 */
export function unwind(M, m, R, h, g = 9.8) { const I = 0.5 * m * R * R, a = g / (1 + I / (M * R * R)), v = Math.sqrt(2 * a * h); return { I, a, T: M * (g - a), v, w: v / R, Er: 0.5 * I * (v / R) ** 2, Et: 0.5 * M * v * v }; }
/** 외부 토크가 없을 때 관성모멘트가 바뀌는 회전 */
export const spin = (I1, w1, I2) => { const w2 = (I1 * w1) / I2; return { L: I1 * w1, w2, K1: 0.5 * I1 * w1 * w1, K2: 0.5 * I2 * w2 * w2 }; };

/** 로런츠 인자. b는 v/c */
export const gam = (b) => 1 / Math.sqrt(1 - b * b);
/** S에서 잰 사건 (x, ct)를 +x 방향으로 b = v/c로 움직이는 S′의 좌표로 바꾼다 */
export const boost = (x, ct, b) => { const g = gam(b); return { x: g * (x - b * ct), ct: g * (ct - b * x), g }; };
/** S′에서 잰 속도 u와 S′의 속도 v를 합쳐 S에서 잰 속도. 모두 c의 배수 */
export const addv = (u, v) => (u + v) / (1 + u * v);

/** 지구의 GM과 반지름(교과서에 흔히 쓰는 세 자리 값) */
export const GME = 6.67e-11 * 5.97e24, REA = 6.37e6;
/** 케플러 방정식 M = E − e sin E를 풀어 타원 위의 위치(긴반지름 1, 초점이 원점, 근일점이 +x)를 구한다 */
export function kepler(M, e) { let E = M + e * Math.sin(M); for (let i = 0; i < 30; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); return { x: Math.cos(E) - e, y: Math.sqrt(1 - e * e) * Math.sin(E), r: 1 - e * Math.cos(E) }; }
/** 지구 둘레의 원 궤도. h는 높이(m). 에너지는 1 kg의 값 */
export function orbit(h) { const r = REA + h, v = Math.sqrt(GME / r); return { r, v, T: (2 * Math.PI * r) / v, k: (v * v) / 2, p: -GME / r, e: -GME / (2 * r) }; }
/** 표면에서 연직으로 쏜 물체. 되돌아오면 최고 높이, 벗어나면 무한히 먼 곳의 속력 */
export function rise(v) { const E = (v * v) / 2 - GME / REA; return E < 0 ? { E, h: -GME / E - REA } : { E, u: Math.sqrt(2 * E) }; }
/** 거리 r에서 수평으로 쏜 물체의 원뿔 곡선 r(θ) = p / (1 + s cos θ). s > 0이면 쏜 곳이 가장 가까운 점 */
export function conic(r, v) { const s = (r * v * v) / GME - 1, p = (r * v) ** 2 / GME; return { s, p, L: r * v, far: p / (1 - s), kind: s >= 1 ? 3 : Math.abs(s) < 0.004 ? 1 : s < 0 && p / (1 - s) < REA ? 0 : 2 }; }

/** 점전하들의 전기장(N/C)과 전위(V). 전하는 [C, x, y], 길이는 m */
export function eField(Q, x, y) { let ex = 0, ey = 0, v = 0; for (const [q, a, b] of Q) { const dx = x - a, dy = y - b, r = Math.hypot(dx, dy) || 1e-9; ex += (8.99e9 * q * dx) / r ** 3; ey += (8.99e9 * q * dy) / r ** 3; v += (8.99e9 * q) / r; } return { x: ex, y: ey, m: Math.hypot(ex, ey), v }; }
/** 두 점전하(왼쪽 q1이 x = 0, 오른쪽 q2가 x = d)를 잇는 선에서 전기장이 0인 점. 없으면 null */
export function zeroPoint(q1, q2, d) { const k = Math.sqrt(Math.abs(q2 / q1)); return q1 * q2 > 0 ? d / (1 + k) : k === 1 ? null : d / (1 - k); }
/** 면에 수직인 긴 직선 도선들의 자기장. 도선은 [전류(나오는 방향이 양), x, y], 상대값 */
export function wireB(W, x, y) { let bx = 0, by = 0; for (const [i, a, b] of W) { const dx = x - a, dy = y - b, r2 = dx * dx + dy * dy || 1e-9; bx += (-i * dy) / r2; by += (i * dx) / r2; } return { x: bx, y: by, m: Math.hypot(bx, by) }; }

/** 아래로 향하는 전기장 E(V/m)와 면으로 들어가는 자기장 B(T)에 오른쪽으로 v로 들어온 입자의 길. qm은 비전하(부호 포함). x가 L을 넘거나 |y|가 H를 넘으면 멈춘다 */
export function crossed(E, B, v, qm, L, H, n = 600) {
  const T = (3 * L) / v, h = T / n, a = (u, w) => [-qm * B * w, qm * (B * u - E)], P = [[0, 0, 0]]; let x = 0, y = 0, u = v, w = 0;
  for (let i = 1; i <= n; i++) { const [a1, b1] = a(u, w), [a2, b2] = a(u + (h / 2) * a1, w + (h / 2) * b1), [a3, b3] = a(u + (h / 2) * a2, w + (h / 2) * b2), [a4, b4] = a(u + h * a3, w + h * b3), un = u + (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4), wn = w + (h / 6) * (b1 + 2 * b2 + 2 * b3 + b4); x += (h * (u + un)) / 2; y += (h * (w + wn)) / 2; u = un; w = wn; P.push([x, y, i * h, u, w]); if (x > L || x < 0 || Math.abs(y) > H) break; }
  return P;
}
/** 벡터곱. 축은 x 오른쪽, y 위, z 종이에서 나오는 쪽 */
export const cross3 = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];

/** 폭 W인 자기장 영역(x = 0~W)을 지나는 길이 a의 정사각형 코일. x는 앞쪽 변의 위치. 겹친 길이와 그 변화율(앞쪽 변이 단위 거리를 갈 때) */
export function passing(x, a, W) { const o = Math.max(0, Math.min(x, W) - Math.max(x - a, 0)); return { o, d: x <= 0 || x >= W + a ? 0 : (x < W ? 1 : 0) - (x > a ? 1 : 0) }; }
/** 자기장에 수직인 위치에서 돌기 시작한 코일의 자속 쇄교와 기전력 */
export const dynamo = (N, B, A, f, t) => { const w = 2 * Math.PI * f; return { l: N * B * A * Math.cos(w * t), e: N * B * A * w * Math.sin(w * t), e0: N * B * A * w }; };

/** 정지한 핵(전하 Ze)에 산란되는 알파 입자. E는 MeV, b(빗겨 난 거리)는 fm. 길이는 모두 fm */
export function scatter(E, Z, b) {
  const d = (8.99e9 * 2 * Z * 1.6e-19) / (E * 1e6) * 1e15, ec = Math.sqrt(1 + (4 * b * b) / (d * d)), th = Math.acos(1 / ec), p = (2 * b * b) / d;
  return { d, phi: Math.PI - 2 * th, rmin: d / 2 + Math.hypot(d / 2, b), ec, th, r: (a) => p / (ec * Math.cos(a) - 1) };
}
/** 수소 원자의 준위(eV)와 두 준위 사이의 전이. 파장은 nm */
export const hyd = (n) => -13.6 / (n * n);
export const jump = (a, b) => { const E = Math.abs(a - b); return { E, lam: 1240 / E }; };

/** 멈춘 자유 전자에 산란된 광자. E는 keV, 각은 도. 파장은 pm, 되튄 전자의 운동 에너지는 keV, 되튀는 각은 도 */
export function compton(E, deg) { const a = (deg * Math.PI) / 180, c = 1240 / 0.511, li = 1240 / E, dl = (c / 1000) * (1 - Math.cos(a)), lf = li + dl, Ef = 1240 / lf; return { li, lf, dl, Ef, K: E - Ef, phi: deg === 0 ? 90 : (Math.atan2(Ef * Math.sin(a), E - Ef * Math.cos(a)) * 180) / Math.PI }; }
/** 전위차 V로 가속한 입자의 드브로이 파장(m) */
export const deBroglie = (V, m = 9.11e-31, q = 1.6e-19) => 6.63e-34 / Math.sqrt(2 * m * q * V);

/** 핵종의 결합 에너지. M은 원자 질량(u). 수소 원자의 질량을 쓰면 전자가 상쇄된다 */
export function binding(Z, A, M) { const d = Z * 1.007825 + (A - Z) * 1.008665 - M; return { d, E: d * 931.5, e: (d * 931.5) / A }; }
/** 알파 붕괴. 원자 질량으로 나오는 에너지와 두 입자의 몫(MeV) */
export function alphaQ(A, M, m) { const d = M - m - 4.002603, Q = d * 931.5; return { d, Q, a: (Q * (A - 4)) / A, r: (Q * 4) / A }; }
/** 붕괴 법칙. 반감기 T(s), 질량 m(g), 핵자수 A */
export function decayLaw(T, m, A) { const l = Math.LN2 / T, N = (m / A) * 6.02e23; return { l, N, A0: l * N, at: (t) => l * N * Math.exp(-l * t) }; }

/** 중성자(1 u)가 질량 M(u)인 멈춘 핵과 정면으로 탄성 충돌할 때 잃는 에너지의 비율 */
export const headOn = (M) => (4 * M) / (1 + M) ** 2;
/** 에너지를 E0에서 E로 줄이는 데 필요한 정면 충돌 횟수 */
export const hits = (M, E0, E) => { const r = 1 - headOn(M); return r < 1e-6 ? 1 : Math.ceil(Math.log(E / E0) / Math.log(r) - 1e-9); };
/** 발전소. P 전기 출력(W), eff 효율, Q 핵분열 하나의 에너지(MeV), A 핵자수. 1초의 핵분열 수와 하루에 쓰는 질량(kg) */
export function station(P, eff, Q, A = 235) { const heat = P / eff, n = heat / (Q * 1.6e-13); return { heat, n, m: (n * 86400 * A) / 6.02e23 / 1000 }; }

/** 태양의 광도(W), 표면 온도(K), 반지름(m), 1파섹(m). 교과서가 쓰는 값 */
export const SUN = { L: 3.83e26, T: 5800, R: Math.sqrt(3.83e26 / (4 * Math.PI * 5.67e-8 * 5800 ** 4)), PC: 3.26 * 9.46e15 };
/** 광도(태양 = 1). R은 태양 반지름, T는 K */
export const lumin = (R, T) => R * R * (T / SUN.T) ** 4;
/** 주계열의 log T에 대한 log(L/L☉) */
const MSQ = [[3.38, -3.4], [3.48, -2.5], [3.58, -1.2], [3.68, -0.6], [3.763, 0], [3.9, 1.15], [4, 1.75], [4.2, 3], [4.4, 4.2], [4.6, 5.3]];
export const mainSeq = (x) => { const i = Math.max(1, MSQ.findIndex((p) => p[0] >= x) === -1 ? MSQ.length - 1 : MSQ.findIndex((p) => p[0] >= x)), [a, b] = [MSQ[i - 1], MSQ[i]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); };
/** 광도로 주계열의 자리(log T)를 찾는다 */
export const msTemp = (y) => { let a = 3.38, b = 4.6; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (mainSeq(m) < y) a = m; else b = m; } return (a + b) / 2; };
/** 별의 종류. 0 주계열성, 1 적색 거성, 2 초거성, 3 백색 왜성, 4 어느 무리도 아님 */
export function starType(R, T) { const y = Math.log10(lumin(R, T)), x = Math.log10(T), r = Math.log10(R); if (Math.abs(y - mainSeq(x)) < 0.75) return 0; if (r < -1.5 && T > 5000) return 3; if (y >= 4.4 && r > 1.3) return 2; if (r > 0.8 && y > 1 && T < 5600) return 1; return 4; }
/** 시차 각(초각), 겉보기 밝기(W m⁻²), 최대 파장(nm)으로 별의 거리(pc), 광도와 반지름(태양 = 1), 온도(K) */
export function survey(p, b, l) { const d = 1 / p, m = d * SUN.PC, L = 4 * Math.PI * m * m * b, T = 2.9e6 / l; return { d, L: L / SUN.L, W: L, T, R: (SUN.T / T) ** 2 * Math.sqrt(L / SUN.L) }; }
/** 핵융합. 반응물과 생성물의 원자 질량(u)으로 나오는 에너지(MeV) */
export const fuse = (a, b) => { const s = (x) => x.reduce((p, q) => p + q, 0), d = s(a) - s(b); return { d, Q: d * 931.5 }; };
/** 모든 오차 막대(±d)를 지나는 직선의 최대·최소 기울기. 지나는 직선이 없으면 null */
export function slopes(P, d) {
  let lo = Infinity, hi = -Infinity, a = null, b = null; const ok = (m, c) => P.every(([x, y]) => Math.abs(m * x + c - y) <= d + 1e-9);
  for (const [x1, y1] of P) for (const [x2, y2] of P) if (x2 > x1) for (const s of [-1, 1]) for (const t of [-1, 1]) { const m = (y2 + t * d - y1 - s * d) / (x2 - x1), c = y1 + s * d - m * x1; if (!ok(m, c)) continue; if (m > hi) { hi = m; a = [m, c]; } if (m < lo) { lo = m; b = [m, c]; } }
  return a ? { hi, lo, a, b } : null;
}
/** 최소제곱 직선 [기울기, 절편] */
export function fitLine(P) { const n = P.length, s = (g) => P.reduce((v, p) => v + g(p), 0), X = s((p) => p[0]) / n, Y = s((p) => p[1]) / n, m = s((p) => (p[0] - X) * (p[1] - Y)) / s((p) => (p[0] - X) ** 2); return [m, Y - m * X]; }
/** 스프레드시트 낙하 모형. 줄마다 v를 먼저 늘리고 그 v로 h를 줄인다. 바닥에 닿는 때는 마지막 줄 사이를 직선으로 읽는다 */
export function stepFall(h, dt, g = 9.8) { const R = [[0, 0, h]]; let t = 0, v = 0, y = h; while (y > 0) { v += g * dt; y -= v * dt; t += dt; R.push([t, v, y]); } const [a, b] = R.slice(-2); return { R, n: R.length - 1, t: a[0] + (dt * a[2]) / (a[2] - b[2]), exact: Math.sqrt((2 * h) / g) }; }
