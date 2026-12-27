// 채점, 간격 복습, 기록 합치기. 화면과 무관한 계산만 둔다.
const SUP = { '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6, '⁷': 7, '⁸': 8, '⁹': 9, '⁻': '-' };

/** '−1.5×10^3', '1.5 x 10³', '3/4', '1,400 m' 같은 입력을 수로 읽는다. 못 읽으면 null */
export function parseNum(raw) {
  let s = String(raw).trim().replace(/[−–—]/g, '-').replace(/,(?=\d{3}(\D|$))/g, '').replace(/，/g, ',').replace(/(\d),(\d)/g, '$1.$2');
  s = s.replace(/10([⁻⁰¹²³⁴-⁹]+)/g, (_, e) => '10^' + [...e].map((c) => SUP[c]).join(''));
  s = s.replace(/\s*[×x*·]\s*10\s*\^?\s*\(?\s*([+-]?\d+)\s*\)?/i, 'e$1').replace(/^([+-]?)10\s*\^\s*([+-]?\d+)/, '$11e$2');
  const m = s.match(/^([+-]?\s*(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(?:\s*\/\s*(\d+\.?\d*))?/i);
  if (!m) return null;
  const v = Number(m[1].replace(/\s/g, '')) / (m[2] ? Number(m[2]) : 1);
  return Number.isFinite(v) ? v : null;
}

const near = (a, b) => Math.abs(a - b) <= Math.abs(b) * 0.015;

/** 소문항 하나를 채점한다. 틀렸으면 왜 그런 값이 나왔는지 짐작되는 까닭을 함께 돌려준다. */
export function grade(part, raw) {
  if (part.t === 'mcq') return raw === part.a ? { r: 'ok' } : { r: 'no', msg: part.why?.[raw] || '' };
  const x = parseNum(raw);
  if (x === null) return { r: null, msg: '숫자로 읽을 수 없다. 예: 0.42, -1.3, 1.5e11' };
  const eps = Math.max(Math.abs(part.lo), Math.abs(part.hi)) * 1e-9; // 10⁻²⁶처럼 아주 작은 답도 있으므로 상대 오차로 둔다
  const inside = (v) => v >= part.lo - eps && v <= part.hi + eps;
  if (inside(x) || (part.any && (inside(-x)))) return { r: 'ok' };
  if (inside(-x)) return { r: 'no', msg: '크기는 맞지만 부호가 반대다. +로 정한 방향을 확인한다.' };
  const hit = (part.w || []).find(([v]) => near(x, v) || near(-x, v));
  if (hit) return { r: 'no', msg: hit[1] };
  if (x && part.v) {
    const p = Math.log10(Math.abs(x / part.v)), n = Math.round(p);
    if (n && Math.abs(p - n) < 0.008) return { r: 'no', msg: '숫자는 맞지만 자릿수(10의 거듭제곱)가 다르다. 단위 접두어를 확인한다.' };
  }
  return { r: 'no', msg: '' };
}

export const GAPS = [0, 1, 3, 7, 14, 30];
export function addDays(day, n) { const d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

/** 맞히면 한 칸 위로, 틀리거나 막히면 첫 칸으로. 칸마다 1·3·7·14·30일 뒤에 다시 푼다.
 *  같은 날 다시 풀어 맞힌 것은 풀이를 본 직후일 수 있으므로 칸을 올리지 않는다. */
export function review(p, ok, day) {
  if (ok && p.last === day) return { ...p, right: (p.right || 0) + 1 };
  const box = ok ? Math.min(5, (p.box || 1) + 1) : 1;
  return { ...p, box, due: addDays(day, GAPS[box]), right: (p.right || 0) + (ok ? 1 : 0), wrong: (p.wrong || 0) + (ok ? 0 : 1), last: day };
}
/** 틀린 적이 있고 아직 세 번 이어서 맞히지 못한 문항이 복습 대상이다. */
export const inReview = (p) => !!p && (p.wrong || 0) > 0 && (p.box || 1) < 4;
export const isDue = (p, day) => inReview(p) && (p.due || day) <= day;

export const passes = (p) => { let n = 0; for (let m = p?.m || 0; m; m >>= 1) n += m & 1; return n; };
/** 문항 상태: 모든 소문항에 결과가 있으면 끝난 것이다. */
export function outcome(item, p) {
  const rs = item.p.map((q) => p?.a?.[q.k]?.r);
  if (rs.some((r) => !r)) return null;
  return rs.every((r) => r === 'ok');
}

/** 두 기기의 기록을 문항마다 나중에 고친 쪽으로 합친다. */
export function merge(local, remote) {
  const out = { ...local };
  for (const [k, r] of Object.entries(remote)) if (!out[k] || (r.u || '') > (out[k].u || '')) out[k] = r;
  return out;
}
