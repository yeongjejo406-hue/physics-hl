// 자료 본문(간단한 마크다운과 $수식$)을 HTML로 바꾼다.
import katex from 'katex';

const MACROS = { '\\ms': '\\,\\mathrm{m\\,s^{-1}}', '\\mss': '\\,\\mathrm{m\\,s^{-2}}', '\\kmh': '\\,\\mathrm{km\\,h^{-1}}', '\\um': '\\,\\mathrm{m}', '\\us': '\\,\\mathrm{s}' };
export const tex = (s, display = false) => katex.renderToString(s, { displayMode: display, throwOnError: false, output: 'htmlAndMathml', macros: { ...MACROS } });
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function inl(s) {
  return String(s).split(/(\$[^$]+\$)/).map((p) => (p.length > 2 && p[0] === '$' && p.endsWith('$') ? tex(p.slice(1, -1)) : esc(p).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'))).join('');
}
export const lines = (s) => esc(s) && String(s).split('\n').map((l) => `<p${/^(\u3000|　)/.test(l) ? ' class="in2"' : /^([a-d]|\d)\. /.test(l) ? ' class="in1"' : ''}>${inl(l.replace(/^[\u3000　]+/, ''))}</p>`).join('');

export function md(src) {
  const out = []; let list = null, tb = null, eq = null;
  const flush = () => {
    if (list) { out.push(`<${list.k}>${list.i.map((x) => `<li>${x}</li>`).join('')}</${list.k}>`); list = null; }
    if (tb) { const [h, ...b] = tb; out.push(`<div class="tw"><table><thead><tr>${h.map((c) => `<th scope="col">${inl(c)}</th>`).join('')}</tr></thead><tbody>${b.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${inl(c)}</td>` : `<th scope="row">${inl(c)}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`); tb = null; }
  };
  for (const raw of src.split('\n')) {
    const l = raw.trim();
    if (eq !== null) { eq += ' ' + l; if (l.endsWith('$$')) { out.push(`<div class="eq">${tex(eq.replace(/\$\$/g, ''), true)}</div>`); eq = null; } continue; }
    if (!l) { flush(); continue; }
    if (l.startsWith('$$')) { const keep = list; if (!keep) flush(); if (l.length > 3 && l.endsWith('$$')) { const h = `<div class="eq">${tex(l.slice(2, -2), true)}</div>`; if (keep) keep.i[keep.i.length - 1] += h; else out.push(h); } else eq = l; continue; }
    if (l.startsWith('### ')) { flush(); out.push(`<h3>${inl(l.slice(4))}</h3>`); continue; }
    if (l[0] === '|') { if (list) flush(); (tb ||= []).push(l.replace(/^\||\|$/g, '').split('|').map((c) => c.trim())); continue; }
    const m = l.match(/^(-|\d+\.) (.*)/);
    if (m) { if (tb) flush(); const k = m[1] === '-' ? 'ul' : 'ol'; if (!list || list.k !== k) { flush(); list = { k, i: [] }; } list.i.push(inl(m[2])); continue; }
    flush(); out.push(`<p>${inl(l)}</p>`);
  }
  flush();
  return out.join('');
}
