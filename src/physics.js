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
