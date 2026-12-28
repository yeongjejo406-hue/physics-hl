// 조작 도구의 값: 종류, 기본값, 표시
const dec = (st) => { const s = String(st); return s.includes('e-') ? +s.split('e-')[1] : (s.split('.')[1] || '').length; };
// 매개변수 정의: [이름, 단위, 최소, 최대, 간격, 기본값, {fmt}] | [이름, 참/거짓] | [이름, {키:이름}, 기본값]
export const kind = (d) => (typeof d[1] === 'boolean' ? 'bool' : typeof d[1] === 'object' ? 'sel' : 'num');
export const defaults = (sim) => Object.fromEntries(Object.entries(sim.p || {}).map(([k, d]) => [k, kind(d) === 'bool' ? d[1] : kind(d) === 'sel' ? d[2] : d[5]]));
export const show = (d, v) => { const o = d[6] || {}; const s = o.fmt ? o.fmt(v) : v.toFixed(o.d ?? dec(d[4])).replace('-', '−'); return `${s}${d[1] ? (d[1] === '°' || d[1] === '%' ? '' : ' ') + d[1] : ''}`; };
