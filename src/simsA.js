// 단원 A의 예측 모드 시뮬레이션
import { frame, path, sankey } from './plot.js';
import { pick, rng, f, pad, vec, svg, line, txt, ease } from './simkit.js';
import { atwood, ramp, pull, settle, hit, glance, squash, drive, SHAPES, rollDown, unwind, spin } from './physics.js';
const G = 9.8, R = Math.PI / 180, box = (x, y, w, h, c = 'res') => `<rect class="${c}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="3"/>`, dot = (x, y, r = 6) => `<circle class="dt" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}"/>`;
const span = (n, b = 1) => Array.from({ length: n + 1 }, (_, i) => (i / n) * b);

export const A_SIMS = {
  atw: {
    t: '도르래에 이은 두 물체', d: '가벼운 줄과 마찰 없는 도르래로 두 물체를 잇고 가만히 놓는다. 가속도와 줄의 장력을 예측한다.',
    p: { a: ['왼쪽 물체', 'kg', 0.2, 3, 0.2], b: ['오른쪽 물체', 'kg', 0.2, 3, 0.2] },
    fresh: () => { let q; do q = { a: rng(0.4, 3, 0.2), b: rng(0.4, 3, 0.2) }; while (q.a === q.b); return q; },
    ask(q) { const r = atwood(q.a, q.b); return [{ l: '가속도의 크기', u: 'm s⁻²', v: Math.abs(r.a), tol: 0.15, s: `알짜힘을 전체 질량으로 나눈다: $\\dfrac{|${f(q.a)}-${f(q.b)}|\\times9.8}{${f(q.a)}+${f(q.b)}}$` }, { l: '줄의 장력', u: 'N', v: r.T, tol: 0.4, s: `왼쪽 물체만 따로 본다: $T=m(g-a)=${f(q.a)}\\times(9.8-(${f(r.a, 2)}))$ (아래쪽을 양으로)` }, { l: '장력을 두 무게와 견주면', o: ['두 무게보다 작다', '두 무게 사이', '두 무게보다 크다'], v: q.a === q.b ? '두 무게보다 작다' : '두 무게 사이', s: q.a === q.b ? '질량이 같으면 움직이지 않고 장력은 무게와 같다.' : '가벼운 쪽은 위로 가속하므로 장력이 무게보다 크고, 무거운 쪽은 아래로 가속하므로 장력이 무게보다 작다.' }]; },
    before: (q, W, w) => atwFig(q, 0, w, false), dur: () => 3, draw: (q, t, W, T, m, w) => atwFig(q, t / T, w, true),
    see: '줄의 장력은 양쪽에서 같다. 두 물체의 가속도는 크기가 같고 방향이 반대다. 가속되는 질량은 두 물체의 질량의 합이다.',
  },
  lift: {
    t: '승강기 안의 저울', d: '승강기의 가속도(위가 양)를 보고 저울의 눈금을 예측한다. 저울은 수직항력을 잰다.',
    p: { m: ['사람의 질량', 'kg', 40, 100, 5], a: ['가속도', 'm s⁻²', -9.5, 6, 0.5] },
    fresh: () => ({ m: rng(45, 90, 5), a: pick([-4, -3, -2, -1.5, 0, 1, 1.5, 2, 3]) }),
    ask(q) { const O = ['무게보다 작다', '무게와 같다', '무게보다 크다']; return [{ l: '저울의 눈금', u: 'N', v: q.m * (G + q.a), tol: 8, s: `$F_N=m(g+a)=${q.m}\\times(9.8+(${f(q.a)}))$` }, { l: '눈금을 무게와 견주면', o: O, v: O[Math.sign(q.a) + 1], s: `무게는 $${f(q.m * G, 0)}\\,\\mathrm{N}$이고, 알짜힘 $F_N-mg=ma$의 방향이 가속도의 방향이다.` }]; },
    before: (q, W, w) => liftFig(q, 0, w, false), dur: () => 3, draw: (q, t, W, T, m, w) => liftFig(q, t / T, w, true),
    see: '무게 화살표의 길이는 늘 같고 수직항력만 바뀐다. 눈금은 승강기가 올라가는지 내려가는지가 아니라 가속도의 방향으로 정해진다.',
  },
  ramp: {
    t: '빗면 위의 물체', d: '물체를 빗면에 가만히 놓는다. 운동 마찰 계수는 정지 마찰 계수의 80%로 놓았다. 미끄러지는지, 힘과 가속도가 얼마인지 예측한다.',
    p: { m: ['질량', 'kg', 1, 10, 1], q: ['빗면의 각', '°', 5, 60, 5], s: ['정지 마찰 계수', '', 0, 1, 0.05] },
    fresh: () => ({ m: rng(1, 8), q: rng(10, 45, 5), s: rng(0.1, 0.8, 0.05) }),
    ask(q) { const r = ramp(q.m, q.q, q.s, q.s * 0.8), d = f(q.s * 0.8, 2); return [{ l: '물체는', o: ['미끄러진다', '멈춰 있다'], v: r.go ? '미끄러진다' : '멈춰 있다', s: `$\\tan${q.q}^\\circ=${f(Math.tan(q.q * R), 2)}$와 $\\mu_s=${f(q.s, 2)}$를 견준다.` }, { l: '수직항력', u: 'N', v: r.N, tol: 0.6, s: `$${q.m}\\times9.8\\cos${q.q}^\\circ$` }, { l: '마찰력', u: 'N', v: r.F, tol: 0.6, s: r.go ? `미끄러지면 $\\mu_dF_N=${d}\\times${f(r.N)}$` : `멈춰 있으면 마찰력은 무게의 빗면 성분 $${q.m}\\times9.8\\sin${q.q}^\\circ$와 같다. $\\mu_sF_N$이 아니다.` }, { l: '가속도', u: 'm s⁻²', v: r.a, tol: 0.15, s: r.go ? `$g(\\sin\\theta-\\mu_d\\cos\\theta)$. 질량은 지워진다.` : '멈춰 있으므로 0이다.' }]; },
    before: (q, W, w) => rampFig(q, 0, w, false), dur: () => 3, draw: (q, t, W, T, m, w) => rampFig(q, t / T, w, true),
    see: '수직항력은 빗면에 수직이고 무게보다 작다. 미끄러지는지는 질량과 관계없이 $\\tan\\theta$와 $\\mu_s$만으로 정해진다.',
  },
  fric: {
    t: '정지 마찰과 운동 마찰', d: '수평한 바닥에 놓인 물체를 당기는 힘을 0에서 천천히 늘린다. 운동 마찰 계수는 정지 마찰 계수의 75%로 놓았다.',
    p: { m: ['질량', 'kg', 1, 10, 0.5], s: ['정지 마찰 계수', '', 0.1, 0.9, 0.05], P: ['마지막에 당기는 힘', 'N', 2, 80, 2] },
    fresh: () => { const m = rng(1, 8, 0.5), s = rng(0.2, 0.8, 0.05); return { m, s, P: Math.min(80, Math.max(2, 2 * Math.round((m * s * G * pick([0.5, 0.75, 1.3, 1.6])) / 2))) }; },
    ask(q) { const r = pull(q.m, q.P, q.s, q.s * 0.75); return [{ l: '최대 정지 마찰력', u: 'N', v: r.max, tol: 0.6, s: `$\\mu_smg=${f(q.s, 2)}\\times${f(q.m)}\\times9.8$` }, { l: `${q.P} N으로 당길 때 마찰력`, u: 'N', v: r.F, tol: 0.6, s: r.go ? `움직이므로 $\\mu_dmg=0.75\\times${f(r.max)}$` : '움직이지 않으므로 당기는 힘과 같다.' }, { l: '그때의 가속도', u: 'm s⁻²', v: r.a, tol: 0.15, s: r.go ? `$\\dfrac{${q.P}-${f(r.F)}}{${f(q.m)}}$` : '알짜힘이 0이다.' }]; },
    before: (q, W, w) => fricFig(q, 0, w, false), dur: () => 4, draw: (q, t, W, T, m, w) => fricFig(q, t / T, w, true),
    see: '움직이기 전에는 마찰력이 당기는 힘을 그대로 따라 커진다(기울기 1). 최댓값을 넘는 순간 운동 마찰력으로 떨어지고, 그 뒤로는 당기는 힘과 관계없이 일정하다.',
  },
  drag: {
    t: '점성 유체 속의 공', d: '밀도 900 kg m⁻³인 기름 속에서 공을 가만히 놓는다. 종단 속력과 움직이는 방향을 예측한다. 항력은 스토크스 법칙을 따른다고 놓았다.',
    p: { r: ['공의 반지름', 'mm', 0.5, 5, 0.5], d: ['공의 밀도', 'kg m⁻³', 200, 8000, 100], e: ['점성 계수', 'Pa s', 0.1, 2, 0.1] },
    fresh: () => { let q, v; do { q = { r: rng(0.5, 5, 0.5), d: pick([300, 500, 1200, 2700, 4500, 7800]), e: rng(0.2, 2, 0.1) }; v = settle(q.r / 1000, q.d, 900, q.e).v; } while (Math.abs(v) < 0.005 || (2 * 900 * Math.abs(v) * q.r) / 1000 / q.e > 2); return q; },
    ask(q) { const v = settle(q.r / 1000, q.d, 900, q.e).v, W = q.d / 900; return [{ l: '움직이는 방향', o: ['위', '아래', '움직이지 않음'], v: v < -1e-9 ? '위' : v > 1e-9 ? '아래' : '움직이지 않음', s: '공의 밀도가 기름보다 크면 가라앉고 작으면 떠오른다.' }, { l: '종단 속력', u: 'cm s⁻¹', v: Math.abs(v) * 100, tol: 0.1, s: `$v=\\dfrac{2r^2|\\rho_s-\\rho_f|g}{9\\eta}=\\dfrac{2\\times(${f(q.r)}\\times10^{-3})^2\\times${Math.abs(q.d - 900)}\\times9.8}{9\\times${f(q.e)}}$` }, { l: '부력 ÷ 무게', u: '', v: 1 / W, tol: 0.03, s: `부피가 같으므로 밀도의 비와 같다: $\\dfrac{900}{${q.d}}$` }]; },
    before: (q, W, w) => dragFig(q, 0, W, false), dur: () => 4, draw: (q, t, W, T) => dragFig(q, t / T, W, true),
    see: '무게와 부력은 처음부터 일정하고 항력만 속력을 따라 커진다. 세 힘의 합이 0이 되면 속력이 더 변하지 않는다. 종단 속력은 반지름의 제곱에 비례한다.',
  },
  ftg: {
    t: '힘–시간 그래프와 운동량', d: '매번 새로 만들어지는 힘–시간 그래프에서 충격량과 나중 속도를 읽는다.', p: null,
    fresh: () => { const a = rng(1, 4), b = a + rng(0, 5), c = b + rng(1, 4); return { P: [[0, 0], [a, rng(4, 20, 2)], [b, 0], [c, 0]], m: rng(2, 10), u: rng(-4, 4) }; },
    ask(q) { const [, [a, F], [b], [c]] = q.P, J = (F * (c + b - a)) / 2; return [{ l: '충격량', u: 'N s', v: J, tol: 0.8, s: `그래프 아래의 넓이: $\\tfrac12\\times(${c}+${b - a})\\times${F}$` }, { l: `질량 ${q.m} kg, 처음 속도 ${f(q.u, 0)} m s⁻¹일 때 나중 속도`, u: 'm s⁻¹', v: q.u + J / q.m, tol: 0.2, s: `$v=u+\\dfrac Jm=${f(q.u, 0)}+\\dfrac{${f(J)}}{${q.m}}$` }]; },
    before: (q, W, w) => ftgFig(q, 0, W, false), dur: () => 4, draw: (q, t, W, T) => ftgFig(q, t / T, W, true),
    see: '색칠한 넓이가 늘어난 만큼 속도가 변한다. 힘이 가장 클 때 속도 그래프가 가장 가파르고, 힘이 0이 되면 속도가 일정하다.',
  },
  coll: {
    t: '일직선 위의 충돌', d: '두 수레가 마주 오거나 한쪽이 멈춰 있다. 오른쪽을 양으로 하여 충돌 뒤의 속도와 운동 에너지의 변화를 예측한다.',
    p: { a: ['왼쪽 수레의 질량', 'kg', 1, 6, 0.5], b: ['오른쪽 수레의 질량', 'kg', 1, 6, 0.5], u: ['왼쪽 수레의 속도', 'm s⁻¹', 1, 8, 0.5], w: ['오른쪽 수레의 속도', 'm s⁻¹', -8, 0, 0.5] }, modes: [['0', '붙는 충돌'], ['1', '탄성 충돌']],
    fresh: () => ({ a: rng(1, 6), b: rng(1, 6), u: rng(1, 8), w: pick([0, 0, rng(-6, -1)]) }),
    ask(q, m) { const r = hit(q.a, q.b, q.u, q.w, +m), p = q.a * q.u + q.b * q.w; return m === '0' ? [{ l: '충돌 뒤의 속도', u: 'm s⁻¹', v: r.V, tol: 0.12, s: `$\\dfrac{${f(q.a)}\\times${f(q.u)}+${f(q.b)}\\times(${f(q.w)})}{${f(q.a)}+${f(q.b)}}$` }, { l: '줄어든 운동 에너지', u: 'J', v: r.K0 - r.K1, tol: 0.8, s: `충돌 전 $${f(r.K0)}\\,\\mathrm{J}$, 충돌 뒤 $${f(r.K1)}\\,\\mathrm{J}$` }] : [{ l: '왼쪽 수레의 나중 속도', u: 'm s⁻¹', v: r.v1, tol: 0.15, s: `운동량 보존과 '가까워지는 속력 = 멀어지는 속력'을 함께 쓴다. 전체 운동량은 $${f(p)}\\,\\mathrm{kg\\,m\\,s^{-1}}$이고 $v_2-v_1=${f(q.u - q.w)}$다.` }, { l: '오른쪽 수레의 나중 속도', u: 'm s⁻¹', v: r.v2, tol: 0.15, s: `위의 두 식에서 $v_2=v_1+${f(q.u - q.w)}$` }]; },
    before: (q, W, w) => collFig(q, 0, w, '0', false), dur: () => 4, draw: (q, t, W, T, m, w) => collFig(q, t / T, w, m, true),
    see: (m) => (m === '0' ? '전체 운동량은 충돌 전후에 같지만 운동 에너지는 줄어든다. 붙는 충돌에서 운동 에너지가 가장 많이 줄어든다.' : '운동량과 운동 에너지가 모두 보존된다. 질량이 같으면 두 수레가 속도를 맞바꾼다.'),
  },
  twod: {
    t: '2차원 탄성 충돌', d: '움직이는 원판이 정지한 원판과 탄성 충돌한다. 정지해 있던 원판이 튀어 나간 속력과 각을 보고, 처음에 움직이던 원판의 속력과 각을 예측한다.',
    p: { a: ['움직이던 원판의 질량', 'kg', 1, 4, 0.5], b: ['정지해 있던 원판의 질량', 'kg', 1, 4, 0.5], u: ['처음 속력', 'm s⁻¹', 2, 10, 0.5], q: ['튀어 나간 각', '°', 10, 75, 5] },
    fresh: () => ({ a: rng(1, 4, 0.5), b: pick([1, 1.5, 2, 3, 4]), u: rng(3, 9), q: rng(20, 65, 5) }),
    ask(q) { const r = glance(q.a, q.b, q.u, q.q), s = r.a + q.q, O = ['90°보다 작다', '90°', '90°보다 크다'], e = Math.abs(q.a - q.b) < 1e-9 ? 1 : q.a > q.b ? 0 : 2; return [{ l: '움직이던 원판의 나중 속력', u: 'm s⁻¹', v: r.v1, tol: 0.15, s: `처음 방향 $${f(q.u)}-\\dfrac{${f(q.b)}}{${f(q.a)}}\\times${f(r.v2, 2)}\\cos${q.q}^\\circ=${f(r.x, 2)}$, 수직 방향 $${f(r.y, 2)}$ (단위 $\\,\\mathrm{m\\,s^{-1}}$)` }, { l: '그 방향이 처음 방향과 이루는 각', u: '°', v: r.a, tol: 2, s: `$\\tan\\theta_1=\\dfrac{${f(r.y, 2)}}{${f(r.x, 2)}}$ (정지해 있던 원판의 반대쪽)` }, { l: '두 경로 사이의 각', o: O, v: O[e], s: `두 각의 합은 $${f(s, 0)}^\\circ$다. 질량이 같은 탄성 충돌에서만 90°가 된다.` }]; },
    before: (q, W, w) => twodFig(q, 0, w, false), dur: () => 4, draw: (q, t, W, T, m, w) => twodFig(q, t / T, w, true),
    see: '처음 방향에 수직인 두 운동량은 크기가 같고 방향이 반대다. 처음 방향의 운동량을 더하면 충돌 전의 운동량이 된다.',
  },
  ucm: {
    t: '등속 원운동', d: '반지름과 주기를 보고 각속력, 선속력, 구심 가속도를 예측한다.',
    p: { r: ['반지름', 'm', 0.2, 5, 0.2], T: ['주기', 's', 0.5, 6, 0.5] },
    fresh: () => ({ r: rng(0.2, 5, 0.2), T: rng(0.5, 6, 0.5) }),
    ask(q) { const w = (2 * Math.PI) / q.T; return [{ l: '각속력', u: 'rad s⁻¹', v: w, tol: 0.06, s: `$\\dfrac{2\\pi}{${f(q.T)}}$` }, { l: '선속력', u: 'm s⁻¹', v: w * q.r, tol: 0.1, s: `$v=\\omega r=${f(w, 2)}\\times${f(q.r)}$` }, { l: '구심 가속도', u: 'm s⁻²', v: w * w * q.r, tol: 0.2, s: `$a=\\omega^2r=${f(w, 2)}^2\\times${f(q.r)}$` }]; },
    before: (q, W, w) => ucmFig(q, 0, w, false), dur: () => 5, draw: (q, t, W, T, m, w) => ucmFig(q, t / T, w, true),
    see: '속도(초록)는 원의 접선 방향이고 가속도(빨강)는 늘 중심을 향한다. 두 화살표의 길이는 변하지 않고 방향만 바뀐다. 그림의 도는 빠르기는 실제 주기와 다르다.',
  },
  bank: {
    t: '굽은 길을 도는 자동차', d: '반지름과 속력을 보고, 평평한 길에서는 필요한 정지 마찰 계수를, 기울인 길에서는 마찰 없이 돌 수 있는 각을 예측한다.',
    p: { r: ['굽은 길의 반지름', 'm', 20, 200, 10], v: ['속력', 'm s⁻¹', 4, 30, 1] }, modes: [['0', '평평한 길'], ['1', '기울인 길']],
    fresh: () => { let q; do q = { r: rng(20, 200, 10), v: rng(6, 28) }; while ((q.v * q.v) / q.r / G > 1.3); return q; },
    ask(q, m) { const a = (q.v * q.v) / q.r, k = a / G, A = { l: '구심 가속도', u: 'm s⁻²', v: a, tol: 0.15, s: `$\\dfrac{v^2}r=\\dfrac{${q.v}^2}{${q.r}}$` }; return m === '0' ? [A, { l: '필요한 최소 정지 마찰 계수', u: '', v: k, tol: 0.02, s: `$\\mu_smg=\\dfrac{mv^2}r$에서 $\\mu_s=\\dfrac{v^2}{gr}=\\dfrac{${f(a, 2)}}{9.8}$` }, { l: '마찰 계수가 0.70인 길에서는', o: ['돌 수 있다', '미끄러진다'], v: k <= 0.7 ? '돌 수 있다' : '미끄러진다', s: `$${f(k, 2)}$와 $0.70$을 견준다. 자동차의 질량은 관계없다.` }] : [A, { l: '마찰 없이 돌 수 있는 각', u: '°', v: Math.atan(k) / R, tol: 1, s: `$\\tan\\theta=\\dfrac{v^2}{gr}=${f(k, 2)}$` }, { l: '수직항력 ÷ 무게', u: '', v: Math.hypot(1, k), tol: 0.03, s: `연직 성분이 무게와 같다: $\\dfrac{F_N}{mg}=\\dfrac1{\\cos\\theta}$` }]; },
    before: (q, W, w, m) => bankFig(q, 0, w, m, false), dur: () => 3, draw: (q, t, W, T, m, w) => bankFig(q, t / T, w, m, true),
    see: (m) => (m === '0' ? '평평한 길에서는 마찰력이 구심력의 역할을 혼자 맡는다. 속력이 2배면 필요한 마찰 계수는 4배다.' : '점선은 무게와 수직항력의 합이고 원의 중심을 향한다. 속력이 커질수록 길을 더 기울여야 한다.'),
  },
  vert: {
    t: '연직 원을 도는 물체', d: '줄에 매단 물체가 일정한 속력으로 연직 원을 돈다. 줄의 장력이 어디에서 가장 큰지, 꼭대기에서 줄이 팽팽한지 예측한다.',
    p: { m: ['질량', 'kg', 0.1, 1, 0.05], r: ['반지름', 'm', 0.3, 2, 0.1], v: ['속력', 'm s⁻¹', 1.5, 9, 0.5] },
    fresh: () => ({ m: rng(0.1, 1, 0.05), r: rng(0.4, 2, 0.1), v: rng(2, 8, 0.5) }),
    ask(q) { const c = (q.m * q.v * q.v) / q.r, W = q.m * G, n = Math.sqrt(G * q.r); return [{ l: '가장 낮은 점의 장력', u: 'N', v: c + W, tol: 0.3, s: `$T=\\dfrac{mv^2}r+mg=${f(c, 2)}+${f(W, 2)}$` }, { l: '꼭대기에서 줄이 팽팽하려면 필요한 최소 속력', u: 'm s⁻¹', v: n, tol: 0.1, s: `장력이 0일 때 $mg=\\dfrac{mv^2}r$, $v=\\sqrt{gr}=\\sqrt{9.8\\times${f(q.r)}}$` }, { l: '이 속력이면 꼭대기에서 줄은', o: ['팽팽하다', '느슨해진다'], v: q.v >= n ? '팽팽하다' : '느슨해진다', s: `$${f(q.v)}$와 $${f(n, 2)}\\,\\mathrm{m\\,s^{-1}}$를 견준다.` }]; },
    before: (q, W) => vertFig(q, 0, W, false), dur: () => 5, draw: (q, t, W, T) => vertFig(q, t / T, W, true),
    see: '장력은 가장 낮은 점에서 최대, 꼭대기에서 최소이고 두 값의 차이는 $2mg$다. 그래프가 0 아래로 내려가는 구간은 줄이 낼 수 없는 힘이므로 실제로는 줄이 느슨해진다.',
  },
  work: {
    t: '비스듬한 힘이 하는 일', d: '물체가 오른쪽으로 움직이는 동안 일정한 힘이 작용한다. 힘과 변위 사이의 각을 보고 힘이 한 일을 예측한다.',
    p: { F: ['힘', 'N', 5, 60, 5], s: ['변위', 'm', 1, 10, 0.5], a: ['힘과 변위 사이의 각', '°', 0, 180, 5] },
    fresh: () => ({ F: rng(5, 60, 5), s: rng(1, 10, 0.5), a: pick([0, 30, 40, 60, 75, 90, 120, 135, 150, 180]) }),
    ask(q) { const W = q.F * q.s * Math.cos(q.a * R), O = ['음수', '0', '양수']; return [{ l: '한 일의 부호', o: O, v: Math.abs(W) < 1e-9 ? '0' : W < 0 ? '음수' : '양수', s: '각이 90°보다 작으면 양수, 90°면 0, 크면 음수다.' }, { l: '힘이 한 일', u: 'J', v: W, tol: 1, s: `$W=Fs\\cos\\theta=${q.F}\\times${f(q.s)}\\cos${q.a}^\\circ$` }]; },
    before: (q, W, w) => workFig(q, 0, w, false), dur: () => 3, draw: (q, t, W, T, m, w) => workFig(q, t / T, w, true),
    see: '힘을 변위 방향의 성분(주황)과 수직인 성분으로 나누면, 일을 하는 것은 주황색 성분뿐이다. 음의 일은 물체에서 에너지를 가져간다는 뜻이다.',
  },
  fxg: {
    t: '힘–거리 그래프와 운동 에너지', d: '매번 새로 만들어지는 힘–거리 그래프에서 힘이 한 일과 나중 속력을 읽는다. 다른 힘은 없다.', p: null,
    fresh: () => { const a = rng(2, 6), b = a + rng(2, 6), m = rng(1, 6), F = rng(6, 20, 2), G2 = pick([0, 0, -4, -6]), J = F * a + ((F + G2) / 2) * (b - a), u = rng(0, 4); return { P: [[0, F], [a, F], [b, G2]], m, u, J }; },
    ask(q) { const [[, F], [a], [b, g]] = q.P; return [{ l: `${b} m를 가는 동안 힘이 한 일`, u: 'J', v: q.J, tol: 1.5, s: `축 아래의 넓이는 음수로 더한다: $${F}\\times${a}+\\tfrac12\\times(${F}+(${g}))\\times${b - a}$` }, { l: `질량 ${q.m} kg, 처음 속력 ${q.u} m s⁻¹일 때 나중 속력`, u: 'm s⁻¹', v: Math.sqrt(q.u ** 2 + (2 * q.J) / q.m), tol: 0.2, s: `$v=\\sqrt{u^2+\\dfrac{2W}m}=\\sqrt{${q.u}^2+\\dfrac{2\\times${f(q.J)}}{${q.m}}}$` }]; },
    before: (q, W) => fxgFig(q, 0, W, false), dur: () => 4, draw: (q, t, W, T) => fxgFig(q, t / T, W, true),
    see: '색칠한 넓이가 늘어난 만큼 운동 에너지가 늘어난다. 힘이 0이 되는 곳에서 운동 에너지가 최대이고, 힘이 음수가 되면 줄어든다.',
  },
  drv: {
    t: '일정한 일률로 달리는 자동차', d: '정지해 있던 자동차가 일정한 일률로 달린다. 움직임을 방해하는 힘은 일정하다고 놓았다.',
    p: { P: ['일률', 'kW', 10, 100, 5], m: ['질량', 'kg', 800, 2000, 100], F: ['방해하는 힘', 'N', 500, 3000, 100] },
    fresh: () => ({ P: rng(20, 100, 5), m: rng(800, 2000, 100), F: rng(1000, 3000, 100) }),
    ask(q) { const V = (q.P * 1000) / q.F, D = (q.P * 1000) / (V / 2); return [{ l: '최대 속력', u: 'm s⁻¹', v: V, tol: 0.6, s: `구동력이 방해하는 힘과 같아진다: $v=\\dfrac PF=\\dfrac{${q.P}\\times10^3}{${q.F}}$` }, { l: '최대 속력의 절반일 때 가속도', u: 'm s⁻²', v: (D - q.F) / q.m, tol: 0.06, s: `구동력은 $\\dfrac P{v/2}=${f(D, 0)}\\,\\mathrm N$이고 $a=\\dfrac{${f(D, 0)}-${q.F}}{${q.m}}$` }, { l: '속력이 커질수록 가속도는', o: ['커진다', '일정하다', '작아진다'], v: '작아진다', s: '구동력 $P/v$가 줄어들어 저항력과의 차이가 좁아진다.' }]; },
    before: (q, W) => drvFig(q, 0, W, false), dur: () => 4, draw: (q, t, W, T) => drvFig(q, t / T, W, true),
    see: '두 힘이 만나는 순간 알짜힘이 0이 되어 속력이 더 커지지 않는다. 일률이 일정하면 가속도가 일정할 수 없다.',
  },
  roll: {
    t: '비탈을 내려오는 수레', d: '수레를 비탈 위에서 가만히 놓는다. 바닥에서의 속력과, 처음 퍼텐셜 에너지가 어디로 갔는지를 예측한다.',
    p: { m: ['질량', 'kg', 0.5, 10, 0.5], h: ['높이', 'm', 1, 30, 1], L: ['비탈의 길이', 'm', 30, 100, 5], F: ['저항력', 'N', 0, 20, 0.5] }, modes: [['0', '저항 없음'], ['1', '저항 있음']],
    fresh: () => { let q; do q = { m: rng(1, 10, 0.5), h: rng(4, 30), L: rng(30, 100, 5), F: rng(0.5, 10, 0.5) }; while (q.F * q.L > 0.7 * q.m * G * q.h); return q; },
    ask(q, m) { const E = q.m * G * q.h, W = m === '1' ? Math.min(E, q.F * q.L) : 0, v = Math.sqrt((2 * (E - W)) / q.m), A = [{ l: '바닥에서의 속력', u: 'm s⁻¹', v, tol: 0.3, s: m === '0' ? `$v=\\sqrt{2gh}=\\sqrt{2\\times9.8\\times${q.h}}$. 질량과 비탈의 길이는 관계없다.` : `$\\tfrac12mv^2=mgh-Fs=${f(E, 0)}-${f(W, 0)}$ (J)` }]; return m === '0' ? A.concat({ l: '질량을 2배로 하면 바닥에서의 속력은', o: ['커진다', '같다', '작아진다'], v: '같다', s: '$mgh=\\tfrac12mv^2$에서 질량이 지워진다.' }) : A.concat({ l: '운동 에너지로 바뀐 비율', u: '%', v: (100 * (E - W)) / E, tol: 2, s: `$\\dfrac{${f(E - W, 0)}}{${f(E, 0)}}$. 나머지는 저항력이 한 일만큼 열로 바뀐다.` }); },
    before: (q, W, w, m) => rollFig(q, 0, w, m, false), dur: () => 4, draw: (q, t, W, T, m, w) => rollFig(q, t / T, w, m, true),
    see: (m) => (m === '0' ? '막대의 전체 길이(역학적 에너지)는 변하지 않는다. 바닥에서의 속력은 비탈의 모양과 관계없이 높이만으로 정해진다.' : '저항력이 한 일은 움직인 거리에 비례하므로 비탈이 길수록 손실이 크다. 세 막대의 합은 늘 처음 퍼텐셜 에너지와 같다. 저항력이 너무 크면 바닥까지 가지 못한다.'),
  },
  sprg: {
    t: '용수철을 누르는 물체', d: '움직이던 물체가 용수철에 닿아 누르다가 순간적으로 멈춘다. 용수철이 줄어든 최대 길이와 그때 저장된 에너지를 예측한다.',
    p: { m: ['질량', 'kg', 0.2, 3, 0.1], v: ['닿기 직전의 속력', 'm s⁻¹', 0.5, 5, 0.5], k: ['용수철 상수', 'N m⁻¹', 100, 1500, 50] }, modes: [['0', '수평'], ['1', '연직 아래로']],
    fresh: () => ({ m: rng(0.3, 3, 0.1), v: rng(1, 4, 0.5), k: rng(150, 1200, 50) }),
    ask(q, m) { const x = squash(q.m, q.v, q.k, m === '1' ? G : 0), K = 0.5 * q.m * q.v ** 2, E = 0.5 * q.k * x * x; return [{ l: '줄어든 최대 길이', u: 'cm', v: x * 100, tol: 0.4, s: m === '0' ? `$\\tfrac12kx^2=\\tfrac12mv^2$에서 $x=v\\sqrt{\\dfrac mk}$` : `$\\tfrac12kx^2=\\tfrac12mv^2+mgx$를 $x$에 대해 푼다. 누르는 동안 중력도 일을 한다.` }, { l: '저장된 탄성 퍼텐셜 에너지', u: 'J', v: E, tol: 0.1, s: m === '0' ? `처음 운동 에너지 $${f(K, 2)}\\,\\mathrm J$와 같다.` : `운동 에너지 $${f(K, 2)}$에 중력이 한 일 $${f(E - K, 2)}$를 **더한** 값이다 (J).` }, { l: '멈춘 순간의 가속도는', o: ['0이다', '운동하던 방향과 반대다', '운동하던 방향과 같다'], v: '운동하던 방향과 반대다', s: '속도는 0이지만 용수철이 가장 많이 줄어 있으므로 알짜힘이 되미는 방향으로 가장 크다.' }]; },
    before: (q, W, w, m) => sprgFig(q, 0, w, m, false), dur: () => 4, draw: (q, t, W, T, m, w) => sprgFig(q, t / T, w, m, true),
    see: (m) => (m === '0' ? '운동 에너지와 탄성 퍼텐셜 에너지의 합이 일정하다. 줄어든 최대 길이는 속력에 비례한다.' : '용수철에 닿은 직후에는 무게가 탄성력보다 커서 물체가 조금 더 빨라진다. 멈춘 순간의 탄성 퍼텐셜 에너지는 처음 운동 에너지보다 크다.'),
  },
  flow: {
    t: '효율과 샌키 도표', d: '에너지가 두 단계를 거쳐 바뀐다. 단계마다의 효율을 보고 쓸모 있는 출력과 전체 효율을 예측한다.',
    p: { E: ['공급한 에너지', 'kJ', 20, 200, 10], a: ['첫 단계의 효율', '%', 10, 95, 5], b: ['둘째 단계의 효율', '%', 10, 95, 5] },
    fresh: () => ({ E: rng(40, 200, 10), a: rng(25, 90, 5), b: rng(25, 90, 5) }),
    ask(q) { const e = (q.a * q.b) / 100; return [{ l: '전체 효율', u: '%', v: e, tol: 1, s: `두 효율을 곱한다: $${f(q.a / 100, 2)}\\times${f(q.b / 100, 2)}$. 더하거나 평균을 내지 않는다.` }, { l: '쓸모 있는 출력', u: 'kJ', v: (q.E * e) / 100, tol: 1, s: `$${q.E}\\times${f(e / 100, 3)}$` }, { l: '둘째 단계에서 잃은 에너지', u: 'kJ', v: (q.E * q.a * (100 - q.b)) / 1e4, tol: 1, s: `첫 단계를 지난 에너지 $${f((q.E * q.a) / 100)}\\,\\mathrm{kJ}$의 ${100 - q.b}%다.` }]; },
    before: (q, W, w) => svg(w, 120, '두 단계의 에너지 전환', box(14, 40, 96, 44) + txt(62, 58, '공급') + txt(62, 76, `${q.E} kJ`) + vec(114, 62, w / 2 - 170, 0, '', 'ar') + box(w / 2 - 50, 40, 100, 44) + txt(w / 2, 58, '첫 단계') + txt(w / 2, 76, `${q.a}%`) + vec(w / 2 + 54, 62, w / 2 - 170, 0, '', 'ar') + box(w - 110, 40, 96, 44) + txt(w - 62, 58, '둘째 단계') + txt(w - 62, 76, `${q.b}%`)), dur: () => 0.1,
    draw: (q) => { const A = (q.E * (100 - q.a)) / 100, B = (q.E * q.a * (100 - q.b)) / 1e4; return sankey({ i: '공급', u: ' kJ', sk: [['쓸모 있는 출력', +(q.E - A - B).toFixed(1)], ['첫 단계의 손실', +A.toFixed(1)], ['둘째 단계의 손실', +B.toFixed(1)]] }); },
    see: '화살표의 너비가 에너지의 양에 비례한다. 단계가 늘어날수록 전체 효율은 가장 낮은 단계의 효율보다도 작아진다.',
  },
  rkin: {
    t: '일정하게 가속하는 회전', d: '바퀴의 처음 각속도와 각가속도를 보고 나중 각속도와 돈 바퀴 수를 예측한다. 반시계 방향이 양이다.',
    p: { w: ['처음 각속도', 'rad s⁻¹', 0, 40, 2], a: ['각가속도', 'rad s⁻²', -5, 5, 0.5], t: ['시간', 's', 2, 10, 1] },
    fresh: () => { let q; do q = { w: rng(0, 40, 2), a: rng(-5, 5, 0.5), t: rng(2, 10) }; while (!q.a || q.w + q.a * q.t < 0 || !(q.w || q.a > 0)); return q; },
    ask(q) { const e = q.w + q.a * q.t, th = q.w * q.t + 0.5 * q.a * q.t ** 2; return [{ l: '나중 각속도', u: 'rad s⁻¹', v: e, tol: 0.5, s: `$\\omega_f=\\omega_i+\\alpha t=${q.w}+(${f(q.a)})\\times${q.t}$` }, { l: '각변위', u: 'rad', v: th, tol: 3, s: `$\\theta=\\omega_it+\\tfrac12\\alpha t^2$. 각속도–시간 그래프의 넓이다.` }, { l: '돈 바퀴 수', u: '바퀴', v: th / (2 * Math.PI), tol: 0.5, s: `$\\dfrac{${f(th, 0)}}{2\\pi}$` }]; },
    before: (q, W) => rkinFig(q, 0, W, false), dur: (q) => q.t, draw: (q, t, W) => rkinFig(q, t / q.t, W, true),
    see: '등가속도 직선 운동의 식에서 s, u, v, a를 θ, ω, ω, α로 바꾼 것과 같다. 색칠한 넓이가 돈 각이다.',
  },
  inert: {
    t: '관성모멘트와 각가속도', d: '모양과 질량, 크기를 보고 관성모멘트와, 정해진 토크를 받을 때의 각가속도를 예측한다. 막대는 길이를 뜻한다.',
    p: { m: ['질량', 'kg', 0.5, 10, 0.5], R: ['반지름 또는 길이', 'm', 0.1, 1.2, 0.05], T: ['토크', 'N m', 0.5, 10, 0.5] }, modes: SHAPES.map((s, i) => [String(i), s[0]]),
    fresh: () => ({ m: rng(0.5, 10, 0.5), R: rng(0.2, 1.2, 0.05), T: rng(0.5, 10, 0.5) }),
    ask(q, m) { const k = SHAPES[+m][1], I = k * q.m * q.R ** 2, K = ['mR^2', '\\tfrac12mR^2', '\\tfrac25mR^2', '\\tfrac23mR^2', '\\tfrac1{12}mL^2', '\\tfrac13mL^2'][+m]; return [{ l: '관성모멘트', u: 'kg m²', v: I, tol: I * 0.03, s: `$I=${K}$에 $${f(q.m)}$, $${f(q.R, 2)}$를 넣는다. 결과는 $${f(I, 3)}$이다.` }, { l: '각가속도', u: 'rad s⁻²', v: q.T / I, tol: (q.T / I) * 0.03, s: `$\\alpha=\\dfrac\\tau I=\\dfrac{${f(q.T)}}{${f(I, 3)}}$` }, { l: '질량은 그대로 두고 크기를 2배로 하면 관성모멘트는', o: ['2배', '4배', '8배'], v: '4배', s: '$I$는 축에서 떨어진 거리의 제곱에 비례한다.' }]; },
    before: (q, W, w, m) => inertFig(q, 0, w, m, false), dur: () => 4, draw: (q, t, W, T, m, w) => inertFig(q, t / T, w, m, true),
    see: '질량이 같아도 축에서 멀리 있을수록 관성모멘트가 크고, 같은 토크에서 각가속도가 작다. 막대는 축을 끝으로 옮기면 4배가 된다.',
  },
  beam: {
    t: '토크의 평형', d: '받침점 양쪽에 물체를 매단 가벼운 막대가 수평으로 평형을 이룬다. 오른쪽 물체의 질량과 받침점이 받는 힘을 예측한다.',
    p: { a: ['왼쪽 물체의 질량', 'kg', 0.5, 5, 0.5], x: ['왼쪽 거리', 'cm', 10, 100, 5], y: ['오른쪽 거리', 'cm', 10, 100, 5] },
    fresh: () => ({ a: rng(0.5, 5, 0.5), x: rng(20, 100, 5), y: rng(20, 100, 5) }),
    ask(q) { const b = (q.a * q.x) / q.y; return [{ l: '오른쪽 물체의 질량', u: 'kg', v: b, tol: 0.06, s: `받침점에 대한 토크가 같다: $${f(q.a)}\\times${q.x}=m\\times${q.y}$` }, { l: '받침점이 막대를 미는 힘', u: 'N', v: (q.a + b) * G, tol: 1, s: `연직 방향의 평형: $(${f(q.a)}+${f(b, 2)})\\times9.8$` }, { l: '오른쪽 물체를 받침점에 조금 가까이 옮기면', o: ['왼쪽으로 기운다', '그대로다', '오른쪽으로 기운다'], v: '왼쪽으로 기운다', s: '오른쪽 토크가 줄어들어 왼쪽 토크가 더 커진다.' }]; },
    before: (q, W, w) => beamFig(q, 0, w, false), dur: () => 2, draw: (q, t, W, T, m, w) => beamFig(q, t / T, w, true),
    see: '화살표의 길이(힘)에 받침점까지의 거리를 곱한 값이 양쪽에서 같다. 받침점에 작용하는 힘은 그 점에 대한 토크가 0이라 토크 식에 나오지 않는다.',
  },
  wrap: {
    t: '실에 감긴 원통과 추', d: '마찰 없이 도는 속이 찬 원통에 실을 감고 추를 매달아 가만히 놓는다. 추의 가속도와 실의 장력을 예측한다.',
    p: { M: ['추의 질량', 'kg', 0.2, 5, 0.2], m: ['원통의 질량', 'kg', 0.5, 10, 0.5], h: ['내려간 거리', 'm', 0.5, 3, 0.5] },
    fresh: () => ({ M: rng(0.2, 4, 0.2), m: rng(0.5, 8, 0.5), h: rng(0.5, 3, 0.5) }),
    ask(q) { const r = unwind(q.M, q.m, 0.1, q.h); return [{ l: '추의 가속도', u: 'm s⁻²', v: r.a, tol: 0.15, s: `$a=\\dfrac g{1+\\frac I{MR^2}}=\\dfrac{9.8}{1+\\frac{${f(q.m)}}{2\\times${f(q.M)}}}$. 반지름은 지워진다.` }, { l: '실의 장력', u: 'N', v: r.T, tol: 0.4, s: `$T=M(g-a)=${f(q.M)}\\times(9.8-${f(r.a, 2)})$. 무게 $${f(q.M * G)}\\,\\mathrm N$보다 작다.` }, { l: '운동 에너지 가운데 원통의 회전이 차지하는 비율', u: '%', v: (100 * r.Er) / (r.Er + r.Et), tol: 2, s: `$\\dfrac{I/R^2}{M+I/R^2}=\\dfrac{${f(q.m / 2, 2)}}{${f(q.M)}+${f(q.m / 2, 2)}}$` }]; },
    before: (q, W, w) => wrapFig(q, 0, w, false), dur: () => 3, draw: (q, t, W, T, m, w) => wrapFig(q, t / T, w, true),
    see: '장력은 0보다 크고 추의 무게보다 작다. 무게와의 차이가 추를, 장력이 원통을 가속시킨다. 추에는 $F=ma$를, 원통에는 $\\tau=I\\alpha$를 쓰고 $a=\\alpha R$로 잇는다.',
  },
  skate: {
    t: '각운동량 보존', d: '외부 토크가 없을 때 관성모멘트가 바뀌면 각속도와 운동 에너지가 어떻게 되는지 예측한다.',
    p: { I: ['처음 관성모멘트', 'kg m²', 1, 6, 0.2], w: ['처음 각속도', 'rad s⁻¹', 1, 10, 0.5], J: ['나중 관성모멘트', 'kg m²', 0.4, 8, 0.2] }, modes: [['0', '팔을 오므리기'], ['1', '물체가 내려앉기']], byMode: true,
    fresh: (m) => { const I = rng(2, 6, 0.2); return { I, w: rng(1, 8, 0.5), J: +(m === '1' ? I + rng(0.4, 2, 0.2) : Math.max(0.4, I * pick([0.3, 0.4, 0.5, 0.6]))).toFixed(1) }; },
    ask(q) { const r = spin(q.I, q.w, q.J), O = ['늘어난다', '같다', '줄어든다']; return [{ l: '나중 각속도', u: 'rad s⁻¹', v: r.w2, tol: 0.1, s: `$I_1\\omega_1=I_2\\omega_2$: $\\dfrac{${f(q.I)}\\times${f(q.w)}}{${f(q.J)}}$` }, { l: '회전 운동 에너지의 변화', u: 'J', v: r.K2 - r.K1, tol: 0.8, s: `$E_k=\\dfrac{L^2}{2I}$이므로 처음 $${f(r.K1)}\\,\\mathrm J$, 나중 $${f(r.K2)}\\,\\mathrm J$` }, { l: '회전 운동 에너지는', o: O, v: O[q.J < q.I ? 0 : q.J > q.I ? 2 : 1], s: q.J < q.I ? '팔을 안쪽으로 당기는 근육이 일을 한다.' : '내려앉은 물체가 함께 돌 때까지 마찰이 에너지를 열로 바꾼다.' }]; },
    before: (q, W, w, m) => skateFig(q, 0, w, m, false), dur: () => 5, draw: (q, t, W, T, m, w) => skateFig(q, t / T, w, m, true),
    see: '각운동량 막대는 변하지 않는다. 운동 에너지는 관성모멘트에 반비례하여 바뀐다. 각운동량이 보존된다고 운동 에너지까지 보존되지는 않는다.',
  },
  race: {
    t: '빗면을 구르는 물체의 경주', d: '속이 찬 공, 원통, 고리를 같은 높이에서 가만히 놓아 미끄러지지 않고 굴린다. 도착하는 차례와 바닥에서의 속력을 예측한다.',
    p: { q: ['빗면의 각', '°', 5, 30, 1], L: ['빗면의 길이', 'm', 0.5, 5, 0.5] },
    fresh: () => ({ q: rng(5, 30), L: rng(1, 5, 0.5) }),
    ask(q) { const s = rollDown(0.4, q.q, q.L), h = rollDown(1, q.q, q.L); return [{ l: '가장 먼저 도착하는 것', o: ['공', '원통', '고리', '동시에'], v: '공', s: '$a=\\dfrac{g\\sin\\theta}{1+I/MR^2}$이므로 $I/MR^2$이 가장 작은 공이 가장 빠르다. 질량과 반지름은 관계없다.' }, { l: '바닥에서 공의 속력', u: 'm s⁻¹', v: s.v, tol: 0.1, s: `$\\sqrt{2\\times\\tfrac57\\times9.8\\sin${q.q}^\\circ\\times${f(q.L)}}$` }, { l: '바닥에서 고리의 속력', u: 'm s⁻¹', v: h.v, tol: 0.1, s: `$\\sqrt{2\\times\\tfrac12\\times9.8\\sin${q.q}^\\circ\\times${f(q.L)}}$` }]; },
    before: (q, W, w) => raceFig(q, 0, w, false), dur: () => 4, draw: (q, t, W, T, m, w) => raceFig(q, t / T, w, true),
    see: '세 물체의 전체 운동 에너지는 (질량이 같으면) 바닥에서 모두 같다. 고리는 절반을 회전에 쓰고 공은 7분의 2만 쓰므로 공이 더 빠르다.',
  },
  taug: {
    t: '토크–시간 그래프와 각운동량', d: '매번 새로 만들어지는 토크–시간 그래프에서 각충격량과 나중 각속도를 읽는다.', p: null,
    fresh: () => { const a = rng(1, 3), b = a + rng(1, 4), c = b + rng(1, 3), d = c + 2, T = rng(2, 8, 2), n = pick([0, 0, -2, -4]); return { P: [[0, T], [a, T], [b, 0], [c, n], [d, n]], I: rng(0.2, 2, 0.2), w: rng(0, 6) }; },
    ask(q) { const J = q.P.slice(1).reduce((s, p, i) => s + ((p[1] + q.P[i][1]) / 2) * (p[0] - q.P[i][0]), 0), up = q.P.slice(1, 3).reduce((s, p, i) => s + ((p[1] + q.P[i][1]) / 2) * (p[0] - q.P[i][0]), 0); return [{ l: '각충격량', u: 'N m s', v: J, tol: 0.8, s: `축 위의 넓이에서 축 아래의 넓이를 뺀다: $${f(up)}-${f(up - J)}$` }, { l: `관성모멘트 ${f(q.I)} kg m², 처음 각속도 ${q.w} rad s⁻¹일 때 나중 각속도`, u: 'rad s⁻¹', v: q.w + J / q.I, tol: 0.4, s: `$\\omega_f=${q.w}+\\dfrac{${f(J)}}{${f(q.I)}}$` }]; },
    before: (q, W) => taugFig(q, 0, W, false), dur: () => 4, draw: (q, t, W, T) => taugFig(q, t / T, W, true),
    see: '힘–시간 그래프의 넓이가 운동량의 변화인 것과 같다. 토크가 음수가 되면 각속도가 줄어들고, 토크가 0이면 각속도가 일정하다.',
  },
};

function atwFig(q, k, w, show) {
  const h = 300, c = w / 2, r = 30, y0 = 60, A = atwood(q.a, q.b), d = 70 * Math.sign(A.a) * k * k * Math.min(1, Math.abs(A.a) / 4 + 0.3), s = (m) => 26 + 14 * Math.cbrt(m), L = 70 / (Math.max(q.a, q.b) * G);
  const one = (x, m, y, e) => { const z = s(m), W = m * G * L; return line([x, y0], [x, y]) + box(x - z / 2, y, z, z) + txt(x, y + z / 2 + 4, `${f(m)}`) + (show ? vec(x + e * (z / 2 + 14), y + z / 2, 0, W, `${f(m * G)} N`, 'fa', e) + vec(x + e * (z / 2 + 14), y + z / 2, 0, -A.T * L, `${f(A.T)} N`, 'ar', e) : ''); };
  return svg(w, h, '도르래에 매달린 두 물체', `<circle class="res" cx="${c}" cy="${y0}" r="${r}"/>${line([c, 10], [c, y0])}${dot(c, y0, 3)}${one(c - r, q.a, 150 + d, -1)}${one(c + r, q.b, 150 - d, 1)}`);
}
function liftFig(q, k, w, show) {
  const h = 310, x = w * 0.36, W = 120, H = 130, r = 70 * (Math.abs(q.a) / 6) * Math.sign(q.a) * k * k, y = (q.a > 0 ? 160 : q.a < 0 ? 40 : 100) - Math.max(-120, Math.min(120, r)), c = x, g = y + H - 44, L = 75 / (100 * 9.8), N = q.m * (G + q.a);
  return svg(w, h, '승강기 안에서 저울 위에 선 사람', line([x - W / 2 - 10, 6], [x - W / 2 - 10, h - 6]) + line([x + W / 2 + 10, 6], [x + W / 2 + 10, h - 6]) + line([x, 6], [x, y]) + box(x - W / 2, y, W, H) + box(c - 22, y + H - 14, 44, 12) + dot(c, g - 22, 9) + line([c, g - 13], [c, y + H - 15]) + vec(x + W / 2 + 34, y + H / 2 + Math.sign(q.a) * 24, 0, -Math.sign(q.a) * 48, q.a ? 'a' : '', 'ar') + (show ? vec(c - 16, g, 0, -N * L, '', 'fa') + vec(c + 16, g - 20, 0, q.m * G * L, '', 'ar') : '') + txt(x + W / 2 + 60, 60, show ? `수직항력(빨강) ${f(N, 0)} N` : '수직항력은 몇 N?', 'start') + txt(x + W / 2 + 60, 84, show ? `무게(초록) ${f(q.m * G, 0)} N` : `질량 ${q.m} kg`, 'start'));
}
function rampFig(q, k, w, show) {
  const h = 300, a = q.q * R, B = Math.min(w - 90, 215 / Math.tan(a)), H = B * Math.tan(a), x0 = (w - B) / 2, y0 = h - 34, r = ramp(q.m, q.q, q.s, q.s * 0.8), S = Math.hypot(B, H), s = S * 0.68 - (r.go ? k * k * Math.min(S * 0.4, S * 0.4 * Math.min(1, r.a / 4 + 0.25)) : 0), u = [Math.cos(a), -Math.sin(a)], n = [-Math.sin(a), -Math.cos(a)], z = 15, c = [x0 + s * u[0] + n[0] * z, y0 + s * u[1] + n[1] * z], L = 78 / (q.m * G), P = (i, j) => [c[0] + i * 21 * u[0] + j * z * n[0], c[1] + i * 21 * u[1] + j * z * n[1]];
  return svg(w, h, '빗면 위의 물체와 힘', line([x0, y0], [x0 + B, y0], [x0 + B, y0 - H], [x0, y0]) + `<path class="res" d="M${[P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)].map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z"/>` + txt(x0 + 22, y0 + 17, `${q.q}°`, 'start') + (show ? vec(c[0], c[1], 0, q.m * G * L, '무게', 'ar') + vec(c[0], c[1], n[0] * r.N * L, n[1] * r.N * L, '수직항력') + vec(c[0] - n[0] * z + u[0] * 21, c[1] - n[1] * z + u[1] * 21, u[0] * r.F * L, u[1] * r.F * L, r.F * L > 12 ? '마찰력' : '', 'tg') : ''));
}
function fricFig(q, k, w, show) {
  const r = pull(q.m, q.P, q.s, q.s * 0.75), P = q.P * k, now = pull(q.m, P, q.s, q.s * 0.75), X = Math.max(q.P, r.max) * 1.15, y0 = 66, x = w / 2 + (now.go ? 50 * ((P - r.max) / Math.max(1e-6, q.P - r.max)) ** 2 : 0), L = 90 / X;
  return svg(w, 88, '당기는 힘과 마찰력을 받는 물체', line([12, y0], [w - 12, y0]) + box(x - 24, y0 - 40, 48, 40) + (show ? vec(x + 24, y0 - 20, P * L, 0, '당기는 힘', 'ar') + vec(x - 24, y0 - 8, -now.F * L, 0, '마찰력') : '')) + frame({ xr: [0, X], yr: [0, r.max * 1.2], xl: '당기는 힘 / N', yl: '마찰력 / N', w, h: 250 }, (a, b) => (show ? `<path class="cv" d="${path(P <= r.max ? [[0, 0], [P, P]] : [[0, 0], [r.max, r.max], [r.max, r.max * 0.75], [P, r.max * 0.75]], a, b)}"/><circle class="dt" cx="${a(P)}" cy="${b(now.F)}" r="5"/>` : `<circle class="dt" cx="${a(0)}" cy="${b(0)}" r="5"/>`));
}
function dragFig(q, k, W, show) {
  const { v, tau } = settle(q.r / 1000, q.d, 900, q.e), T = 6 * tau * 1000, V = (z) => v * 100 * (1 - Math.exp((-6 * z))), g = span(60).filter((z) => z <= k + 1e-9).concat(k), u = 1e6 * (4 / 3) * Math.PI * (q.r / 1000) ** 3 * G, Wt = u * q.d, B = u * 900, D = (z) => (Wt - B) * (1 - Math.exp(-6 * z)), top = Math.max(Wt, B) * 1.15, lo = Math.min(0, (Wt - B) * 1.15);
  return `<div class="two">${frame({ xr: [0, T], yr: show ? pad(Math.min(0, v * 100), Math.max(0, v * 100)) : [0, 1], xl: '시간 / ms', yl: '아래쪽 속도 / cm s⁻¹', w: W, h: 270 }, (x, y) => (show ? `<path class="gh" d="${path([[0, v * 100], [T, v * 100]], x, y)}"/><path class="cv" d="${path(g.map((z) => [z * T, V(z)]), x, y)}"/>` : '') + `<circle class="dt" cx="${x(show ? k * T : 0)}" cy="${y(show ? V(k) : 0)}" r="5"/>`)}${frame({ xr: [0, T], yr: [lo, top], xl: '시간 / ms', yl: '힘 / μN', w: W, h: 270 }, (x, y) => (show ? `<path class="c2" d="${path([[0, Wt], [T, Wt]], x, y)}"/><path class="gh" d="${path([[0, B], [T, B]], x, y)}"/><path class="cv" d="${path(g.map((z) => [z * T, D(z)]), x, y)}"/>${txt(x(T) - 6, y(Wt) - 7, '무게', 'end')}${txt(x(T) - 6, y(B) + 16, '부력', 'end')}${txt(x(T) - 6, y(D(1)) + (Math.abs(Wt - 2 * B) < top * 0.12 ? -7 : 16), '항력', 'end')}` : ''))}</div>`;
}
function ftgFig(q, k, W, show) {
  const [, [a, F], [b], [c]] = q.P, fo = (t) => (t < a ? (F * t) / a : t <= b ? F : Math.max(0, (F * (c - t)) / (c - b))), E = c * 1.12, N = 160, g = span(N, E), V = [q.u]; for (let i = 1; i <= N; i++) V.push(V[i - 1] + ((fo(g[i]) + fo(g[i - 1])) / 2) * (E / N) / q.m);
  const n = Math.round(k * N), S = [[0, 0], [a, F], [b, F], [c, 0], [E, 0]], yr = pad(Math.min(0, ...V), Math.max(0, ...V));
  return `<div class="two">${frame({ xr: [0, E], yr: [0, F * 1.2], xl: '시간 / s', yl: '힘 / N', w: W, h: 260 }, (x, y) => (show ? `<path class="pos" d="${path([[0, 0], ...g.slice(0, n + 1).map((t) => [t, fo(t)]), [g[n], 0]], x, y)}Z"/>` : '') + `<path class="cv" d="${path(S, x, y)}"/>`)}${frame({ xr: [0, E], yr: show ? yr : [-10, 20], xl: '시간 / s', yl: '속도 / m s⁻¹', w: W, h: 260 }, (x, y) => (show ? `<path class="cv" d="${path(g.slice(0, n + 1).map((t, i) => [t, V[i]]), x, y)}"/>` : '') + `<circle class="dt" cx="${x(show ? g[n] : 0)}" cy="${y(show ? V[n] : q.u)}" r="5"/>`)}</div>`;
}
function collFig(q, k, w, m, show) {
  const r = hit(q.a, q.b, q.u, q.w, +m), s = (z) => 24 + 9 * Math.sqrt(z), A = s(q.a), B = s(q.b), c = w / 2, y0 = 96, M = Math.max(Math.abs(q.u), Math.abs(q.w), Math.abs(r.v1), Math.abs(r.v2)), U = (w / 2 - 70) / M, z = (k - 0.5) * 2, xa = c + z * U * (z < 0 ? q.u : r.v1), xb = c + z * U * (z < 0 ? q.w : r.v2), va = show && z >= 0 ? r.v1 : q.u, vb = show && z >= 0 ? r.v2 : q.w, L = 46 / M, K = show && z >= 0 ? r.K1 : r.K0;
  const cart = (x, S, mass, v, e) => box(x + (e < 0 ? -S : 0), y0 - S * 0.7, S, S * 0.7) + txt(x + (e * S) / 2, y0 - S * 0.35 + 4, `${f(mass)}`) + vec(x + (e * S) / 2, 36, v * L, 0, '', 'ar') + txt(x + (e * S) / 2, 27, `${f(v)}`);
  const bar = (y, v, top, n) => txt(12, y + 4, n, 'start') + `<rect class="pos" x="118" y="${y - 8}" width="${Math.max(0, (v / top) * (w - 220)).toFixed(1)}" height="16"/>` + txt(w - 12, y + 4, show ? `${f(v)} J` : '?', 'end');
  return svg(w, 176, '일직선 위의 두 수레', line([12, y0], [w - 12, y0]) + cart(xa, A, q.a, va, -1) + cart(xb, B, q.b, vb, 1) + (show ? bar(126, r.K0, r.K0, '충돌 전 에너지') + bar(154, z >= 0 ? K : r.K0, r.K0, '지금 에너지') : txt(w / 2, 140, '질량 / kg, 속도 / m s⁻¹')));
}
function twodFig(q, k, w, show) {
  const h = 300, r = glance(q.a, q.b, q.u, q.q), c = [w * 0.45, h / 2], M = Math.max(q.u, r.v2, r.v1), U = Math.min(w * 0.4, h * 0.42) / M, z = (k - 0.5) * 2, V = [Math.cos(q.q * R) * r.v2, Math.sin(q.q * R) * r.v2], s = (m) => 7 + 3 * Math.sqrt(m), t = Math.max(0, z), A = z < 0 || !show ? [c[0] + (show ? z : -1) * q.u * U, c[1]] : [c[0] + t * r.x * U, c[1] - t * r.y * U], B = [c[0] + t * V[0] * U, c[1] + t * V[1] * U], O = 0.82;
  return svg(w, h, '정지한 원판과의 2차원 충돌', `<path class="gh" d="M10 ${c[1]}H${w - 10}"/>` + vec(c[0], c[1], V[0] * U * O, V[1] * U * O, '', 'ar') + txt(12, h - 12, `정지해 있던 원판(테두리): ${f(r.v2, 2)} m s⁻¹, 아래로 ${q.q}°`, 'start') + (show && z >= 0 ? vec(c[0], c[1], r.x * U * O * t, -r.y * U * O * t, '', 'fa') + txt(12, 20, `움직이던 원판: ${f(r.v1, 2)} m s⁻¹, 위로 ${f(r.a, 0)}°`, 'start') : '') + `<circle class="dt" cx="${A[0].toFixed(1)}" cy="${A[1].toFixed(1)}" r="${s(q.a).toFixed(1)}"/><circle class="res" cx="${B[0].toFixed(1)}" cy="${B[1].toFixed(1)}" r="${s(q.b).toFixed(1)}"/>` + (show ? '' : txt(A[0] + 4, c[1] - 26, `${f(q.u)} m s⁻¹`, 'start') + vec(A[0] + 16, c[1] - 16, 50, 0, '', 'ar')));
}
function ucmFig(q, k, w, show) {
  const h = 300, c = [w / 2, h / 2], r = 92, a = 4 * Math.PI * k, p = [c[0] + r * Math.cos(a), c[1] - r * Math.sin(a)], o = (2 * Math.PI) / q.T;
  return svg(w, h, '등속 원운동의 속도와 가속도', `<circle class="gh" cx="${c[0]}" cy="${c[1]}" r="${r}"/>${dot(c[0], c[1], 3)}${line(c, p)}${txt((c[0] + p[0]) / 2 - 10 * Math.sin(a), (c[1] + p[1]) / 2 - 10 * Math.cos(a), `${f(q.r)} m`)}${show ? vec(p[0], p[1], -54 * Math.sin(a), -54 * Math.cos(a), '', 'ar') + vec(p[0], p[1], -48 * Math.cos(a), 48 * Math.sin(a), '', 'fa') : ''}${dot(p[0], p[1], 7)}${txt(12, 20, `주기 ${f(q.T)} s`, 'start')}${show ? txt(12, h - 30, `속도 ${f(o * q.r)} m s⁻¹`, 'start') + txt(12, h - 11, `가속도 ${f(o * o * q.r)} m s⁻²`, 'start') : ''}`);
}
function bankFig(q, k, w, m, show) {
  const h = 290, v = q.v * (show ? ease(k) : 0), t = (v * v) / q.r / G, a = m === '1' ? Math.atan(t) : 0, y0 = 200, c = [w * 0.6, y0 - 22 / Math.cos(a) - 6], L = 78, S = Math.min(1, 150 / (L * Math.max(1, t))), n = [-Math.sin(a), -Math.cos(a)], u = [Math.cos(a), -Math.sin(a)], g = [w * 0.6, y0], N = Math.hypot(1, m === '1' ? t : 0) * L * S;
  const road = line([g[0] - 130 * u[0], g[1] - 130 * u[1]], [g[0] + 110 * u[0], g[1] + 110 * u[1]]), P = (i, j) => [g[0] + i * u[0] + j * n[0], g[1] + i * u[1] + j * n[1]].map((z) => z.toFixed(1)).join(' '), C = [g[0] + 20 * n[0], g[1] + 20 * n[1]];
  return svg(w, h, '굽은 길을 도는 자동차의 단면과 힘', road + `<path class="res" d="M${P(-26, 3)}L${P(26, 3)}L${P(26, 24)}L${P(15, 38)}L${P(-15, 38)}L${P(-26, 24)}Z"/>` + txt(16, 24, '← 굽은 길의 중심', 'start') + (show ? vec(C[0], C[1], 0, L * S, '무게', 'ar') + vec(C[0], C[1], n[0] * N, n[1] * N, '수직항력') + (m === '0' ? vec(C[0], C[1], -t * L * S, 0, t * S > 0.2 ? '마찰력' : '', 'tg') : vec(C[0], C[1], -t * L * S, 0, t * S > 0.25 ? '합력' : '', 'fa da')) + txt(16, h - 14, `속력 ${f(v)} m s⁻¹, ${m === '0' ? `필요한 마찰 계수 ${f(t, 2)}` : `각 ${f(a / R, 0)}°`}`, 'start') : ''));
}
function vertFig(q, k, W, show) {
  const c0 = (q.m * q.v * q.v) / q.r, w0 = q.m * G, T = (p) => c0 + w0 * Math.cos(p), h = 270, a = 2 * Math.PI * k, C = [W / 2, h / 2], r = 78, p = [C[0] + r * Math.sin(a), C[1] + r * Math.cos(a)], L = 62 / (c0 + w0), yr = pad(Math.min(0, c0 - w0), c0 + w0), t = T(a), g = span(80, 360);
  return `<div class="two">${svg(W, h, '연직 원을 도는 물체와 힘', `<circle class="gh" cx="${C[0]}" cy="${C[1]}" r="${r}"/>${dot(C[0], C[1], 3)}${line(C, p)}${show ? vec(p[0], p[1], 0, w0 * L, '', 'ar') + vec(p[0], p[1], -Math.sin(a) * t * L, -Math.cos(a) * t * L, '', 'fa') + txt(8, 18, `장력(빨강) ${f(t)} N`, 'start') + txt(8, 36, `무게(초록) ${f(w0)} N`, 'start') : ''}${dot(p[0], p[1], 7)}`)}${frame({ xr: [0, 360], yr: show ? yr : [0, 1], xl: '가장 낮은 점에서 돈 각 / °', yl: '장력 / N', w: W, h }, (x, y) => (show ? `<path class="gh" d="${path(g.map((z) => [z, T(z * R)]), x, y)}"/><path class="cv" d="${path(g.filter((z) => z <= k * 360 + 1e-9).map((z) => [z, T(z * R)]), x, y)}"/><circle class="dt" cx="${x(k * 360)}" cy="${y(t)}" r="5"/>` : ''))}</div>`;
}

const bars = (x, y, w, L, top) => L.map(([n, v, c], i) => txt(x, y + i * 24 + 4, n, 'start') + `<rect class="${c}" x="${x + 104}" y="${y + i * 24 - 8}" width="${Math.max(0, (v / top) * (w - 200)).toFixed(1)}" height="16"/>` + txt(x + w, y + i * 24 + 4, `${f(v, v < 10 ? 2 : 0)} J`, 'end')).join('');
function workFig(q, k, w, show) {
  const h = 210, y0 = 160, S = Math.min(w - 260, 40 * q.s), x = w / 2 - S / 2 + S * ease(k), a = q.a * R, L = 34 + q.F, c = [x, y0 - 20], X = Math.cos(a) * L;
  return svg(w, h, '물체에 비스듬히 작용하는 힘과 변위', line([12, y0], [w - 12, y0]) + `<path class="gh" d="M${w / 2 - S / 2} ${y0 + 8}H${w / 2 + S / 2}"/>` + box(x - 24, y0 - 40, 48, 40) + vec(c[0], c[1], X, -Math.sin(a) * L, `${q.F} N`) + (show && Math.abs(X) > 4 ? vec(c[0], c[1] + 9, X, 0, '', 'tg') : '') + vec(w / 2 - S / 2, y0 + 30, S, 0, `변위 ${f(q.s)} m`, 'ar') + (show ? txt(12, 20, `지금까지 한 일 ${f(q.F * q.s * Math.cos(a) * ease(k))} J`, 'start') : ''));
}
function fxgFig(q, k, W, show) {
  const [[, F], [a], [b, g]] = q.P, fo = (x) => (x <= a ? F : F + ((g - F) * (x - a)) / (b - a)), N = 120, X = span(N, b), K = [0.5 * q.m * q.u ** 2]; for (let i = 1; i <= N; i++) K.push(K[i - 1] + ((fo(X[i]) + fo(X[i - 1])) / 2) * (b / N));
  const n = Math.round(k * N), z = g < 0 ? a + ((b - a) * F) / (F - g) : b, part = (c, s) => (c.length > 1 ? `<path class="${s}" d="@"/>` : ''), up = X.slice(0, n + 1).filter((x) => x <= z).concat(X[n] > z ? [z] : []), dn = X.slice(0, n + 1).filter((x) => x > z);
  return `<div class="two">${frame({ xr: [0, b * 1.08], yr: [Math.min(0, g * 1.4), F * 1.2], xl: '거리 / m', yl: '힘 / N', w: W, h: 260 }, (x, y) => (show ? part(up, 'pos').replace('@', `${path([[0, 0], ...up.map((t) => [t, fo(t)]), [up.at(-1), 0]], x, y)}Z`) + part(dn, 'neg').replace('@', `${path([[z, 0], ...dn.map((t) => [t, fo(t)]), [dn.at(-1), 0]], x, y)}Z`) : '') + `<path class="cv" d="${path(q.P, x, y)}"/>`)}${frame({ xr: [0, b * 1.08], yr: [0, show ? Math.max(...K) * 1.12 : 100], xl: '거리 / m', yl: '운동 에너지 / J', w: W, h: 260 }, (x, y) => (show ? `<path class="cv" d="${path(X.slice(0, n + 1).map((t, i) => [t, K[i]]), x, y)}"/>` : '') + `<circle class="dt" cx="${x(show ? X[n] : 0)}" cy="${y(show ? K[n] : K[0])}" r="5"/>`)}</div>`;
}
const drvMemo = new Map();
function drvFig(q, k, W, show) {
  const P = q.P * 1000, V = P / q.F, T = (3.2 * q.m * V) / q.F, key = `${q.P},${q.m},${q.F}`; if (!drvMemo.has(key)) { if (drvMemo.size > 20) drvMemo.clear(); drvMemo.set(key, drive(q.m, P, q.F, T, 0, 400)); }
  const D = drvMemo.get(key), n = Math.round(k * 400), Y = q.F * 5, g = span(120, V * 1.05).filter((v) => v > P / Y), v = D[n][1];
  return `<div class="two">${frame({ xr: [0, T], yr: show ? [0, V * 1.15] : [0, 1], xl: '시간 / s', yl: '속력 / m s⁻¹', w: W, h: 260 }, (x, y) => (show ? `<path class="gh" d="${path([[0, V], [T, V]], x, y)}"/><path class="cv" d="${path(D.slice(0, n + 1), x, y)}"/><circle class="dt" cx="${x(D[n][0])}" cy="${y(v)}" r="5"/>` : ''))}${frame({ xr: show ? [0, V * 1.15] : [0, 1], yr: [0, Y], xl: '속력 / m s⁻¹', yl: '힘 / N', w: W, h: 260 }, (x, y) => (show ? `<path class="c2" d="${path([[0, q.F], [V * 1.15, q.F]], x, y)}"/><path class="gh" d="${path(g.map((z) => [z, P / z]), x, y)}"/><path class="cv" d="${path(g.filter((z) => z <= v).map((z) => [z, P / z]), x, y)}"/>${v > P / Y ? `<circle class="dt" cx="${x(v)}" cy="${y(P / v)}" r="5"/>` : ''}${txt(x(V * 1.13), y(q.F) + 17, '방해하는 힘', 'end')}${txt(x(V * 0.42), y(P / (V * 0.42)) - 8, '구동력', 'start')}` : `<path class="c2" d="${path([[0, q.F], [1, q.F]], x, y)}"/>`))}</div>`;
}
function rollFig(q, k, w, m, show) {
  const h = 300, E = q.m * G * q.h, F = m === '1' ? q.F : 0, end = Math.min(1, E / Math.max(1e-9, F * q.L)), z = show ? k * k * (F * q.L > E ? 0 : 1) : 0, H = 40 + 3 * q.h, X0 = 36, X1 = w - 90, y0 = 176, Y = (u) => y0 - H * (0.5 + 0.5 * Math.cos(Math.PI * u)), pt = (u) => [X0 + (X1 - X0) * u, Y(u)], g = span(50).map(pt), p = pt(z), hh = q.h * (0.5 + 0.5 * Math.cos(Math.PI * z)), lost = F * q.L * z, U = q.m * G * hh, K = Math.max(0, E - U - lost);
  return svg(w, h, '비탈을 내려오는 수레와 에너지', `<path class="axl" d="${g.map((a, i) => `${i ? 'L' : 'M'}${a[0].toFixed(1)} ${a[1].toFixed(1)}`).join('')}H${w - 12}"/>` + dot(p[0], p[1] - 9, 9) + `<path class="gh" d="M${X0} ${y0 - H}V${y0}H${X1}"/>` + txt(X0 + 8, y0 - 10, `${q.h} m`, 'start') + (show ? bars(12, 214, w - 24, [['퍼텐셜 에너지', U, 'med'], ['운동 에너지', K, 'pos'], ...(m === '1' ? [['열로 바뀐 양', lost, 'neg']] : [])], E) : txt(w / 2, 222, `질량 ${f(q.m)} kg${m === '1' ? `, 비탈의 길이 ${q.L} m, 저항력 ${f(q.F)} N` : ''}`)) + (end < 1 ? txt(w / 2, 20, '저항력이 커서 바닥까지 가지 못한다') : ''));
}
function sprgFig(q, k, w, m, show) {
  const g = m === '1' ? G : 0, X = squash(q.m, q.v, q.k, g), x = X * Math.sin((Math.PI / 2) * k), K0 = 0.5 * q.m * q.v ** 2, El = 0.5 * q.k * x * x, Gw = q.m * g * x, K = Math.max(0, K0 + Gw - El), top = 0.5 * q.k * X * X, s = 70 * Math.min(1, X / 0.35) * (x / X), n = 9;
  const coil = (a, b, f2) => Array.from({ length: 2 * n + 1 }, (_, i) => f2(a + ((b - a) * i) / (2 * n), i === 0 || i === 2 * n ? 0 : i % 2 ? 9 : -9)).map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
  const L = 130, pic = m === '0' ? line([40, 30], [40, 96], [w - 12, 96]) + `<path class="axl" d="${coil(40, 40 + L - s, (a, b) => [a, 74 + b])}"/>` + box(40 + L - s, 52, 44, 44) + (show ? '' : vec(40 + L + 40, 40, -44, 0, '', 'ar')) + txt(w - 14, 30, `${f(q.m)} kg, ${f(q.v)} m s⁻¹, ${q.k} N m⁻¹`, 'end') : line([w * 0.2 - 50, 196], [w * 0.2 + 50, 196]) + `<path class="axl" d="${coil(196, 196 - L + s, (a, b) => [w * 0.2 + b, a])}"/>` + box(w * 0.2 - 22, 196 - L + s - 40, 44, 40) + txt(w - 14, 30, `${f(q.m)} kg, ${f(q.v)} m s⁻¹, ${q.k} N m⁻¹`, 'end');
  const B = [['운동 에너지', K, 'pos'], ['탄성 에너지', El, 'med'], ...(m === '1' ? [['중력이 한 일', Gw, 'neg']] : [])];
  return m === '0' ? svg(w, 190, '수평 용수철을 누르는 물체', pic + (show ? bars(12, 130, w - 24, B, top) + txt(12, 184, `줄어든 길이 ${f(x * 100)} cm`, 'start') : '')) : svg(w, 214, '연직 용수철을 누르는 물체', pic + (show ? bars(w * 0.36, 90, w * 0.64 - 14, B, top) + txt(w * 0.36, 176, `줄어든 길이 ${f(x * 100)} cm`, 'start') : ''));
}

const wheel = (x, y, r, a, n = 6) => `<circle class="res" cx="${x}" cy="${y}" r="${r}"/>` + Array.from({ length: n }, (_, i) => a + (i * 2 * Math.PI) / n).map((t, i) => `<path class="${i ? 'gh' : 'cv'}" d="M${x} ${y}L${(x + r * Math.cos(t)).toFixed(1)} ${(y - r * Math.sin(t)).toFixed(1)}"/>`).join('');
function rkinFig(q, k, W, show) {
  const h = 250, t = q.t * k, w = (z) => q.w + q.a * z, th = q.w * t + 0.5 * q.a * t * t, top = Math.max(q.w, w(q.t), 5) * 1.12;
  return `<div class="two">${svg(W, h, '도는 바퀴', wheel(W / 2, h / 2 + 6, 90, th) + txt(8, 18, show ? `돈 각 ${f(th)} rad = ${f(th / 2 / Math.PI)}바퀴` : `처음 각속도 ${q.w} rad s⁻¹`, 'start'))}${frame({ xr: [0, q.t], yr: show ? [Math.min(0, w(q.t) * 1.12), top] : [0, Math.max(10, q.w * 1.5)], xl: '시간 / s', yl: '각속도 / rad s⁻¹', w: W, h }, (x, y) => (show ? `<path class="pos" d="${path([[0, 0], [0, q.w], [t, w(t)], [t, 0]], x, y)}Z"/><path class="cv" d="${path([[0, q.w], [q.t, w(q.t)]], x, y)}"/>` : '') + `<circle class="dt" cx="${x(show ? t : 0)}" cy="${y(show ? w(t) : q.w)}" r="5"/>`)}</div>`;
}
function inertFig(q, k, w, m, show) {
  const h = 250, n = +m, s = 40 + 45 * q.R, c = [w / 2, h / 2], I = SHAPES[n][1] * q.m * q.R ** 2, al = q.T / I, a = 9 * Math.min(1.6, Math.max(0.12, al / 60)) * k * k * 2 + 0.3, u = [Math.cos(a), -Math.sin(a)];
  const P = n >= 4 ? (() => { const L = 2 * s * 0.8, p = n === 4 ? [c[0] - (u[0] * L) / 2, c[1] - (u[1] * L) / 2] : c, e = [p[0] + u[0] * L, p[1] + u[1] * L]; return `<path class="wl" d="M${p.map((z) => z.toFixed(1)).join(' ')}L${e.map((z) => z.toFixed(1)).join(' ')}"/>${dot(c[0], c[1], 6)}`; })() : n === 0 ? `<circle class="wl" cx="${c[0]}" cy="${c[1]}" r="${s}"/><path class="gh" d="M${c[0]} ${c[1]}L${(c[0] + s * u[0]).toFixed(1)} ${(c[1] + s * u[1]).toFixed(1)}"/>${dot(c[0], c[1], 5)}` : `<circle class="${n === 3 ? 'res' : 'pos'}" cx="${c[0]}" cy="${c[1]}" r="${s}"/><circle class="axc" cx="${c[0]}" cy="${c[1]}" r="${s}"/><path class="cv" d="M${c[0]} ${c[1]}L${(c[0] + s * u[0]).toFixed(1)} ${(c[1] + s * u[1]).toFixed(1)}"/>${dot(c[0], c[1], 5)}`;
  return svg(w, h, `${SHAPES[n][0]}의 회전`, P + txt(12, 20, `${SHAPES[n][0]}, ${f(q.m)} kg, ${f(q.R, 2)} m`, 'start') + txt(12, 40, `토크 ${f(q.T)} N m`, 'start') + (show ? txt(12, h - 12, `I = ${f(I, 3)} kg m², α = ${f(al)} rad s⁻²`, 'start') : ''));
}
function beamFig(q, k, w, show) {
  const h = 270, U = Math.min(1.9, (w * 0.46 - 24) / Math.max(q.x, q.y)), c = w / 2 + ((q.x - q.y) * U) / 2, y0 = 130, b = (q.a * q.x) / q.y, L = 70 / (Math.max(q.a, b) * G), s = (m) => 14 + 9 * Math.cbrt(m), X = c - q.x * U, Y = c + q.y * U, one = (x, m, t) => `<circle class="dt" cx="${x.toFixed(1)}" cy="${y0}" r="${(s(m) / 2).toFixed(1)}"/>` + (show ? vec(x, y0 + 10, 0, m * G * L * k, k > 0.95 ? `${f(m * G)} N` : '', 'ar') : '') + txt(x, y0 - 20, t);
  return svg(w, h, '받침점 위의 막대', line([X, y0], [Y, y0]) + `<path class="res" d="M${c} ${y0}l16 30h-32Z"/>` + one(X, q.a, `${f(q.a)} kg`) + one(Y, b, show ? `${f(b, 2)} kg` : '? kg') + (show ? vec(c, y0, 0, -Math.min(100, (q.a + b) * G * L * k), k > 0.95 ? `${f((q.a + b) * G)} N` : '', 'fa') : '') + `<path class="gh" d="M${X} 62V48H${c}V48M${c} 48H${Y}V62"/>` + txt((X + c) / 2, 40, `${q.x} cm`) + txt((c + Y) / 2, 40, `${q.y} cm`));
}
function wrapFig(q, k, w, show) {
  const h = 310, r = unwind(q.M, q.m, 0.1, q.h), R = 46, c = [w * 0.42, 66], x = c[0] + R, d = 90 * k * k, s = 24 + 8 * Math.cbrt(q.M), y = 130 + d, L = 44 / (q.M * G), E = q.M * G * q.h * k * k, p = r.Er / (r.Er + r.Et);
  return svg(w, h, '원통에 감긴 실과 추', wheel(c[0], c[1], R, (-d / R) * 1.0, 5) + line([x, c[1]], [x, y]) + box(x - s / 2, y, s, s) + txt(c[0] - R - 8, c[1] + 4, `${f(q.m)} kg`, 'end') + (show ? vec(x + s / 2 + 12, y + s / 2, 0, q.M * G * L, `${f(q.M * G)} N`, 'ar', 1) + vec(x + s / 2 + 12, y + s / 2, 0, -r.T * L, `${f(r.T)} N`, 'fa', 1) + txt(12, h - 30, `추의 운동 에너지 ${f(E * (1 - p), 2)} J`, 'start') + txt(12, h - 10, `원통의 회전 에너지 ${f(E * p, 2)} J`, 'start') : txt(x + s / 2 + 8, y + s / 2 + 4, `${f(q.M)} kg`, 'start')));
}
function skateFig(q, k, w, m, show) {
  const h = 290, r = spin(q.I, q.w, q.J), z = Math.min(1, Math.max(0, (k - 0.35) / 0.2)), e = ease(z), I = q.I + (q.J - q.I) * (show ? e : 0), om = (q.I * q.w) / I, c = [w * 0.25, 130], D = Math.min(100, w * 0.22), N = 60, dt = (1.1 / N) * k, a = Array.from({ length: N }, (_, i) => { const kk = (k * (i + 0.5)) / N, zz = ease(Math.min(1, Math.max(0, (kk - 0.35) / 0.2))); return (q.I * q.w) / (q.I + (q.J - q.I) * zz); }).reduce((s, v) => s + v * dt * 2.2, 0), l = 26 * Math.sqrt(I / 2) + 8, top = Math.max(q.w, r.w2), Ek = 0.5 * I * om * om, tp = Math.max(r.K1, r.K2);
  const pic = m === '0' ? `<circle class="gh" cx="${c[0]}" cy="${c[1]}" r="${D.toFixed(1)}"/>` + [0, Math.PI].map((s) => { const p = [c[0] + l * Math.cos(a + s), c[1] - l * Math.sin(a + s)]; return line(c, p) + dot(p[0], p[1], 9); }).join('') + `<circle class="res" cx="${c[0]}" cy="${c[1]}" r="14"/>` : wheel(c[0], c[1], D * 0.92, a, 4) + (() => { const g = show ? z : 0, p = [c[0] + D * 0.58 * Math.cos(a + 0.6), c[1] - D * 0.58 * Math.sin(a + 0.6)]; return `<circle class="dt" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${(4 + 8 * g).toFixed(1)}" opacity="${(0.25 + 0.75 * g).toFixed(2)}"/>`; })();
  const X = w * 0.52, B = (y, n, v, t, u, cl) => txt(X, y, n, 'start') + `<rect class="${cl}" x="${X}" y="${y + 7}" width="${((v / t) * (w - X - 14)).toFixed(1)}" height="14"/>` + txt(w - 14, y, `${f(v)} ${u}`, 'end');
  return svg(w, h, m === '0' ? '팔을 오므리며 도는 사람' : '도는 원판에 내려앉는 물체', pic + B(40, '관성모멘트', I, Math.max(q.I, q.J), 'kg m²', 'neg') + (show ? B(94, '각속도', om, top, 'rad s⁻¹', 'med') + B(148, '각운동량', r.L, r.L * 1.02, 'kg m² s⁻¹', 'pos') + B(202, '운동 에너지', Ek, tp, 'J', 'pos') : B(94, '각속도', q.w, q.w * 1.6, 'rad s⁻¹', 'med')));
}
function raceFig(q, k, w, show) {
  const h = 300, a = q.q * R, S = [[0.4, '공'], [0.5, '원통'], [1, '고리']], T = rollDown(1, q.q, q.L).t, t = k * T, x0 = 74, B = Math.min(w - x0 - 40, 70 / Math.tan(a)), H = B * Math.tan(a), Z = Math.hypot(B, H), r = 11;
  return svg(w, h, '빗면을 구르는 세 물체', S.map(([c, n], i) => { const y0 = 92 + i * 96, d = rollDown(c, q.q, q.L), p = show ? Math.min(1, (t / d.t) ** 2) : 0, s = p * Z, X = x0 + s * Math.cos(a) + r * Math.sin(a), Y = y0 - H + s * Math.sin(a) - r * Math.cos(a), g = -(s / r); return line([x0, y0 - H], [x0 + B, y0], [x0, y0], [x0, y0 - H]) + txt(x0 - 12, y0 - 6, n, 'end') + (c === 1 ? `<circle class="axc" cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${r}"/>` : `<circle class="${c === 0.4 ? 'med' : 'pos'}" cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${r}"/>`) + `<path class="axl" d="M${X.toFixed(1)} ${Y.toFixed(1)}L${(X + r * Math.cos(g)).toFixed(1)} ${(Y - r * Math.sin(g)).toFixed(1)}"/>` + (show && p >= 1 ? txt(w - 8, y0 - Math.min(H, 40) - 8, `${f(d.t, 2)} s, ${f(d.v, 2)} m s⁻¹`, 'end') : ''); }).join(''));
}
function taugFig(q, k, W, show) {
  const E = q.P.at(-1)[0], fo = (t) => { for (let i = 1; i < q.P.length; i++) if (t <= q.P[i][0]) { const [a, b] = q.P[i - 1], [c, d] = q.P[i]; return b + ((d - b) * (t - a)) / (c - a); } return q.P.at(-1)[1]; }, N = 160, g = span(N, E), V = [q.w]; for (let i = 1; i <= N; i++) V.push(V[i - 1] + (((fo(g[i]) + fo(g[i - 1])) / 2) * (E / N)) / q.I);
  const n = Math.round(k * N), z = q.P[2][0], ar = (l, c) => (l.length > 1 ? `<path class="${c}" d="@"/>` : ''), up = g.slice(0, n + 1).filter((t) => t <= z).concat(g[n] > z ? [z] : []), dn = [z].concat(g.slice(0, n + 1).filter((t) => t > z)), top = q.P[0][1];
  return `<div class="two">${frame({ xr: [0, E * 1.05], yr: [Math.min(-1, q.P[3][1] * 1.4), top * 1.25], xl: '시간 / s', yl: '토크 / N m', w: W, h: 260 }, (x, y) => (show ? ar(up, 'pos').replace('@', `${path([[0, 0], ...up.map((t) => [t, fo(t)]), [up.at(-1), 0]], x, y)}Z`) + ar(dn, 'neg').replace('@', `${path([...dn.map((t) => [t, fo(t)]), [dn.at(-1), 0]], x, y)}Z`) : '') + `<path class="cv" d="${path(q.P, x, y)}"/>`)}${frame({ xr: [0, E * 1.05], yr: show ? pad(Math.min(0, ...V), Math.max(...V)) : [0, 20], xl: '시간 / s', yl: '각속도 / rad s⁻¹', w: W, h: 260 }, (x, y) => (show ? `<path class="cv" d="${path(g.slice(0, n + 1).map((t, i) => [t, V[i]]), x, y)}"/>` : '') + `<circle class="dt" cx="${x(show ? g[n] : 0)}" cy="${y(show ? V[n] : q.w)}" r="5"/>`)}</div>`;
}
