// 물리 사다리에서 옮긴 시뮬레이션의 화면. app.js가 필요할 때만 받는다.
import { BY, CON, IB, TOPICS, inTopic, codes } from './all.js';
import { md, inl, link } from './core/md.js';
import { mountSim } from './core/run.js';
export { BY, CON, inTopic };

const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const deep = (c) => (!c.ib?.length || c.lv > 2 ? '<em class="tag">심화</em>' : ''); // 실러버스보다 깊은 모형을 쓰는 화면
const okTag = (on) => (on ? '<em class="tag ok">설명 가능</em>' : '');

/** 소단원 화면에 놓는 카드. 이 앱에 없는 것은 물리 사다리로 간다 */
export function cards(code, extra, isOk) {
  const L = [...new Set([...inTopic(code), ...extra.map((x) => BY[x[0]]).filter(Boolean)])], out = extra.filter((x) => !BY[x[0]]);
  return `${L.length ? `<div class="exts">${L.map((c) => `<a class="ext" href="#/c/${c.id}/${code}"><b>${c.t}${deep(c)}${okTag(isOk(c.id))}</b><span>${inl(c.s)}</span></a>`).join('')}</div>` : ''}${out.length ? `<h2 class="mt">실러버스 밖 더 보기 <small>물리 사다리</small></h2><div class="exts">${out.map(([k, n, d]) => link(k, `<b>${n}</b>${d ? `<span>${d}</span>` : ''}<small>물리 사다리에서 열기</small>`, ' class="ext"')).join('')}</div>` : ''}`;
}
/** 개념 탭의 한눈에 보는 요약 */
export const brief = (code) => { const t = TOPICS[code]; return t ? `<details class="brief"><summary>한눈에 보는 요약 <small>${t.i.length}개 항목</small></summary><dl>${t.i.map(([n, d, s, h]) => `<div><dt>${inl(n)}${h ? `<em class="tag">${h}</em>` : ''}</dt><dd>${inl(d)}${s ? ` <a href="#/c/${s}/${code}">${BY[s].t}</a>` : ''}</dd></div>`).join('')}</dl></details>` : ''; };

/** 시뮬레이션 하나. x = { topic, name(code), isOk, setOk, toast, sims: [[id, 이름]], hasTopic } → 정리 함수 */
export function concept(main, id, q, x) {
  const c = BY[id]; if (!c) return null; const C = codes(c), t = C.includes(x.topic) || (x.topic && inTopic(x.topic).includes(c)) ? x.topic : C[0], L = inTopic(t).includes(c) ? inTopic(t) : [c], k = L.indexOf(c), up = (c.next || []).map((i) => [i, BY[i]]);
  main.className = 'con';
  main.innerHTML = `<div class="crumb">${[t, ...C.filter((y) => y !== t)].map((y) => `<a href="#/t/${y}/sim/lab">${y} ${x.name(y)}</a>`).join('')}</div>
  <header class="ch"><h1>${c.t} <small>${c.en}</small>${deep(c)}</h1><p>${inl(c.s)}</p></header>
  <div class="cc"><section class="lab" aria-label="시뮬레이션"></section>
  <div class="ct"><section class="grp pq"><h2>예측하고 확인하기</h2>${c.q.map(([a, b]) => `<details><summary>${inl(a)}</summary><p>${inl(b)}</p></details>`).join('')}</section>
  <section class="grp md">${md(c.x)}</section>
  <section class="grp"><h2>이 모형이 깨지는 곳</h2><p>${inl(c.lim)}</p>${up.length ? `<p class="go">${up.map(([i, u]) => link(i, u ? u.t : '물리 사다리에서 더 보기', ' class="btn"')).join('')}</p>` : ''}</section>
  <section class="grp"><h2>핵심 용어</h2><dl class="tl">${c.terms.map(([a, e, d]) => `<div><dt>${a} <small>${e}</small></dt><dd>${inl(d)}</dd></div>`).join('')}</dl></section>
  <section class="grp"><h2>계산 방법</h2><p class="cap">${inl(c.how)}</p></section>
  <div class="go"><button type="button" class="btn pri" id="ok"></button><button type="button" class="btn" id="lk">이 설정 링크 복사</button></div>
  <section class="grp"><h2>${t} 이어서 공부하기</h2><p class="go"><a class="btn" href="#/t/${t}">문제 풀기</a><a class="btn" href="#/t/${t}/note">개념 보기</a>${x.sims(t).map(([i, n]) => `<a class="btn" href="#/t/${t}/sim/${i}">${n} 예측하기</a>`).join('')}</p></section></div></div>
  <nav class="pn">${L[k - 1] ? `<a href="#/c/${L[k - 1].id}/${t}"><small>이전</small>${L[k - 1].t}</a>` : '<span></span>'}${L[k + 1] ? `<a href="#/c/${L[k + 1].id}/${t}"><small>다음</small>${L[k + 1].t}</a>` : '<span></span>'}</nav>`;
  const run = mountSim($('.lab', main), c, q), ok = $('#ok', main), f = () => { const y = x.isOk(id); ok.textContent = y ? '설명할 수 있음으로 표시됨' : '보지 않고 설명할 수 있음'; ok.setAttribute('aria-pressed', y); }; f(); window.__run = run;
  ok.onclick = () => { x.setOk(id, !x.isOk(id)); f(); };
  $('#lk', main).onclick = async () => { const u = `${location.origin}${location.pathname}#/c/${id}/${t}${run.link() ? '?' + run.link() : ''}`; try { await navigator.clipboard.writeText(u); x.toast('지금 설정이 담긴 링크를 복사했다.'); } catch { x.toast(u); } };
  const th = () => run.theme(); addEventListener('phl-theme', th); return () => { removeEventListener('phl-theme', th); run.destroy(); };
}

/* 같은 이름의 용어는 한 항목으로 묶는다 */
const TERMS = (() => { const M = new Map(); for (const c of CON) for (const [a, e, d] of c.terms) { if (!M.has(a)) M.set(a, { a, e, L: [] }); M.get(a).L.push({ d, c }); } return [...M.values()].sort((x, y) => x.a.localeCompare(y.a, 'ko')); })();
const plain = (s) => s.replace(/\$[^$]*\$/g, '');

/** 시뮬레이션 모음과 용어 */
export function hub(main, tab, x) {
  main.className = 'hub'; const n = CON.filter((c) => x.isOk(c.id)).length, terms = tab === 'terms';
  main.innerHTML = `<h1>시뮬레이션</h1><p class="lead">직접 조작하는 화면 ${CON.length}개와 숫자로 예측하는 문제 ${x.total}개. ${n ? `보지 않고 설명할 수 있다고 표시한 것은 ${n}개다.` : '보지 않고 설명할 수 있으면 화면에서 표시한다.'}</p><nav class="tabs" aria-label="보기">${[['', '소단원별'], ['terms', `용어 ${TERMS.length}개`]].map(([k, t]) => `<a href="#/lab${k ? '/' + k : ''}"${k === tab ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav><label class="fld find"><span class="vh">찾기</span><input type="search" id="hq" placeholder="${terms ? '용어나 뜻으로 찾기' : '이름, 용어, 소단원으로 찾기 (예: 도플러, D.3)'}"></label><div id="hl"></div>`;
  const box = $('#hl', main), draw = () => {
    const w = $('#hq', main).value.trim().toLowerCase().split(/\s+/).filter(Boolean), hit = (s) => { const z = s.toLowerCase(); return w.every((y) => z.includes(y)); };
    if (terms) { const T = TERMS.filter((t) => hit(t.a + ' ' + t.e + ' ' + t.L.map((y) => plain(y.d)).join(' '))); box.innerHTML = T.length ? `<dl class="tl two">${T.map((t) => `<div><dt>${t.a} <small>${t.e}</small></dt>${t.L.map(({ d, c }) => `<dd>${inl(d)} <a href="#/c/${c.id}">${c.t}</a></dd>`).join('')}</div>`).join('')}</dl>` : '<p class="empty">해당하는 용어가 없다. 다른 표현이나 영어로 찾는다.</p>'; return; }
    box.innerHTML = IB.map((u) => { const R = u.t.map((t) => { const own = hit(`${t.c} ${t.n} ${t.e}`), A = inTopic(t.c).filter((c) => own || hit(`${t.c} ${c.t} ${c.en} ${c.terms.map((z) => z[0] + ' ' + z[1]).join(' ')}`)), B = x.sims(t.c).filter(([, m]) => own || hit(`${t.c} ${m}`)); return A.length || B.length ? `<li><h3><a href="#/t/${t.c}/sim">${t.c} ${x.name(t.c)}</a></h3><div>${A.length ? `<p class="hs">${A.map((c) => `<a href="#/c/${c.id}/${t.c}"${x.isOk(c.id) ? ' class="ok"' : ''}>${c.t}</a>`).join('')}</p>` : ''}${B.length ? `<p class="hs pr"><span>숫자로 예측</span>${B.map(([i, m]) => `<a href="#/t/${t.c}/sim/${i}">${m}</a>`).join('')}</p>` : ''}</div></li>` : ''; }).join(''); return R ? `<section class="unit"><h2><b>${u.k}</b>${x.unit(u.k)}</h2><ul class="hu">${R}</ul></section>` : ''; }).join('') || '<p class="empty">해당하는 시뮬레이션이 없다. 다른 표현이나 영어로 찾는다.</p>';
  };
  $('#hq', main).oninput = draw; draw();
}
