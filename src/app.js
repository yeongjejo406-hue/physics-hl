import CFG from './config.json';
import { S, on, start, signIn, signOut, sync, setProg, key, day, loadTopics, fileUrl, keepOffline, pending } from './store.js';
import { grade, review, inReview, isDue, passes, outcome } from './grade.js';
import { inl, lines, md, tex, esc } from './text.js';
import { answerPlot, isFigure } from './plot.js';
import { UNITS, NAME, code, inOrder } from './topics.js';
import { SIMS, mount } from './sims.js';
import { IDS } from './lab/ids.js';
import { pages } from './pages.js';

const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const main = $('#main'); let stop = null, keepScroll = 0, installer = null;
const PASS = 5;
const label = (id) => { const n = id.replace(/\D/g, ''); return id[0] === 'w' ? `WE ${n}` : id[0] === 'p' ? `PQ ${n}` : id[0] === 'e' ? `${n}번` : `자료 ${n}`; };
const long = (id) => { const n = id.replace(/\D/g, ''); return id[0] === 'w' ? `Worked example ${n}` : id[0] === 'p' ? `Practice question ${n}` : id[0] === 'e' ? `${id[1] === 't' ? 'End-of-theme' : 'Extended-response'} question ${n}` : `Data-based question${n > 1 ? ' ' + n : ''}`; };
/** 머리글: ‘A.1 운동학’, ‘A 단원 끝 문항’, ‘서술형 종합 문항’ */
const title = (id, n) => (id === 'X.E' || id === 'T.1' ? n : `<span>${id.endsWith('.E') ? id[0] : id}</span> ${n}`);
const P = (t, id) => S.prog[key(t, id)] || {};
const toast = (m) => { const t = $('#toast'); t.textContent = m; t.className = 'on'; clearTimeout(toast.t); toast.t = setTimeout(() => (t.className = ''), 2600); };
const go = (h, replace) => { if (location.hash === h) route(); else if (replace) { history.replaceState(null, '', h); route(); } else location.hash = h; };

/* ---------- 눈금자: 문항 하나가 눈금 하나, 회독을 할수록 칸이 찬다 ---------- */
function ruler(T, cur) {
  let sec = '';
  const cells = T.items.map((i) => {
    const p = P(T.id, i.id), n = passes(p), rv = inReview(p), first = i.sec !== sec; sec = i.sec;
    return `<a href="#/p/${T.id}/${i.id}" class="${first ? 'sec ' : ''}${i.id[0] !== 'p' ? 'we ' : ''}${rv ? 'rv' : ''}"${i.id === cur ? ' aria-current="page"' : ''} aria-label="${label(i.id)}, ${n}회독${rv ? ', 복습 대상' : ''}" title="${label(i.id)}"><i style="--n:${n}"></i><b>${i.id.replace(/\D/g, '')}</b></a>`;
  }).join('');
  return `<nav class="ruler" aria-label="문항 이동"><div>${cells}</div></nav>`;
}
const centre = () => { const a = $('.ruler [aria-current]'); if (a) a.parentNode.parentNode.scrollLeft = a.offsetLeft - innerWidth / 2 + 20; };
const stat = (T) => { const ps = T.items.map((i) => P(T.id, i.id)); return { n: T.items.length, by: Array.from({ length: PASS }, (_, k) => ps.filter((p) => (p.m || 0) >> k & 1).length), sum: ps.reduce((a, p) => a + passes(p), 0), rv: ps.filter(inReview).length }; };
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
/** 복습률: 모든 문항을 1회독하면 100%, 2회독하면 200%. 다 채우기 전에 100%로 보이지 않게 내림한다 */
const rate = (sum, n) => { const v = n ? (sum / n) * 100 : 0; return `${v && v < 10 ? Math.max(0.1, Math.floor(v * 10 + 1e-9) / 10).toFixed(1) : Math.floor(v + 1e-9)}%`; };
/** 한 바퀴가 1회독인 원그래프. 끝난 바퀴는 진한 색으로 깔리고 지금 채우는 바퀴가 그 위에 노랑으로 그려진다 */
const ring = (sum, n) => { const v = n ? sum / n : 0, full = Math.floor(v + 1e-9), rest = Math.max(0, v - full); return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="${full ? 'fu' : 'tr'}" cx="50" cy="50" r="42"/>${rest > 1e-9 ? `<circle class="go" cx="50" cy="50" r="42" pathLength="100" stroke-dasharray="${Math.max(rest * 100, 1).toFixed(2)} 100" transform="rotate(-90 50 50)"/>` : ''}<text x="50" y="50" dy=".36em" text-anchor="middle">${rate(sum, n)}</text></svg>`; };
const rates = () => {
  const U = UNITS.map((u) => { const L = u.t.map(([c]) => S.topics[c]).filter(Boolean).map(stat); return { k: u.k === 'A~E' ? '종합' : u.k, n: u.n, N: L.reduce((a, s) => a + s.n, 0), sum: L.reduce((a, s) => a + s.sum, 0), by: Array.from({ length: PASS }, (_, i) => L.reduce((a, s) => a + s.by[i], 0)) }; }).filter((u) => u.N), N = U.reduce((a, u) => a + u.N, 0), sum = U.reduce((a, u) => a + u.sum, 0), by = Array.from({ length: PASS }, (_, i) => U.reduce((a, u) => a + u.by[i], 0));
  return `<aside class="rates" aria-label="복습률"><h2>복습률</h2><div class="all" role="img" aria-label="전체 복습률 ${rate(sum, N)}">${ring(sum, N)}</div><dl>${by.map((v, i) => (i && !v ? '' : `<div><dt>${i + 1}회독</dt><dd>${v}<small>/${N}</small></dd></div>`)).join('')}</dl><ul>${U.map((u) => `<li role="img" aria-label="${u.k} ${u.n} 복습률 ${rate(u.sum, u.N)}" title="${u.n}: ${u.by.map((v, i) => (i && !v ? '' : `${i + 1}회독 ${v}/${u.N}`)).filter(Boolean).join(', ')}">${ring(u.sum, u.N)}<b>${u.k}</b></li>`).join('')}</ul><p>1회독을 마치면 100%, 2회독을 마치면 200%다.</p></aside>`;
};

/* ---------- 화면 ---------- */
const TABS = [['', '단원'], ['lab', '시뮬레이션'], ['review', '복습'], ['formulas', '공식'], ['settings', '설정']];
function chrome(a) {
  const n = S.user ? inOrder(S.topics).flatMap((T) => T.items.filter((i) => isDue(P(T.id, i.id), day()))).length : 0;
  $('#nav').innerHTML = S.user ? TABS.map(([k, t]) => `<a href="#/${k}"${a === k ? ' aria-current="page"' : ''}>${t}${k === 'review' && n ? `<em>${n}</em>` : ''}</a>`).join('') : ''; drawSync();
}
const SY = { busy: '저장 중', ok: '계정에 저장됨', offline: '오프라인. 기기에 저장됨', error: '저장 실패. 기기에 저장됨', idle: '' };
const drawSync = () => { const e = $('#sync'); e.textContent = S.user ? SY[S.sync] : ''; e.className = S.sync; };

function login() {
  chrome('x'); main.className = 'narrow';
  main.innerHTML = `<h1>로그인</h1><p class="lead">공부 데스크와 같은 이메일과 비밀번호를 쓴다. 문제와 풀이는 로그인한 뒤에만 내려받는다.</p><form id="lf" class="stackf"><label class="fld"><span>이메일</span><input type="email" name="e" autocomplete="email" autocapitalize="none" required></label><label class="fld"><span>비밀번호</span><input type="password" name="p" autocomplete="current-password" required></label><label class="chk"><input type="checkbox" id="pv"> 비밀번호 보기</label><button class="btn pri">로그인</button><p class="msg" role="alert"></p></form>`;
  $('#pv').onchange = (e) => ($('[name=p]').type = e.target.checked ? 'text' : 'password');
  $('#lf').onsubmit = async (e) => { e.preventDefault(); const f = new FormData(e.target), b = $('.btn', e.target), m = $('.msg', e.target); b.disabled = true; b.textContent = '확인 중'; m.textContent = ''; try { const er = await signIn(f.get('e').trim(), f.get('p')); if (er) m.textContent = er.status === 400 ? '이메일이나 비밀번호가 맞지 않는다.' : er.status === 429 ? '시도가 많아 잠시 막혔다. 몇 분 뒤에 다시 한다.' : '서버에 연결하지 못했다. 인터넷을 확인하고 다시 누른다.'; } catch { m.textContent = '서버에 연결하지 못했다. 인터넷을 확인하고 다시 누른다.'; } b.disabled = false; b.textContent = '로그인'; };
}
const wait = () => { main.className = 'narrow'; main.innerHTML = S.err === 'net' ? `<h1>자료를 받지 못했다</h1><p class="lead">인터넷에 연결한 뒤 다시 받는다.</p><button class="btn pri" data-x="reload">다시 받기</button>` : S.err === 'none' ? `<h1>볼 수 있는 자료가 없다</h1><p class="lead">이 계정에는 자료를 볼 권한이 없다. 공부 데스크에서 쓰는 계정으로 로그인했는지 확인한다.</p><button class="btn" data-x="out">로그아웃</button>` : '<p class="lead" role="status">자료를 받는 중</p>'; };

function home() {
  chrome(''); main.className = 'home'; const Ts = inOrder(S.topics), last = localStorage.getItem('phl-last'), [lt, li] = (last || '').split('/'), L = S.topics[lt]?.items.find((i) => i.id === li);
  const due = Ts.flatMap((T) => T.items.filter((i) => isDue(P(T.id, i.id), day())).map((i) => [T, i])), first = Ts[0];
  main.innerHTML = `<section class="now">${L ? `<a class="next" href="#/p/${lt}/${li}"><span>이어서 풀기</span><b>${code(lt)} ${label(li)}</b><small>${esc(L.tp)}</small></a>` : first ? `<a class="next" href="#/p/${first.id}/${first.items[0].id}"><span>처음부터 풀기</span><b>${code(first.id)} ${label(first.items[0].id)}</b><small>${esc(first.items[0].tp)}</small></a>` : ''}<a class="next alt" href="#/review"><span>오늘 복습할 문항</span><b>${due.length}개</b><small>${due.length ? esc(due.slice(0, 3).map(([T, i]) => `${code(T.id)} ${label(i.id)}`).join(', ')) + (due.length > 3 ? ' 외' : '') : '틀리거나 막힌 문항이 여기에 모인다'}</small></a></section>${rates()}
  <div class="units">${UNITS.map((u) => `<section class="unit"><h2><b>${u.k}</b>${u.n}</h2><ul>${u.t.map(([c, n, e]) => { const T = S.topics[c]; if (!T) return `<li class="off"><span class="c">${code(c)}</span><span class="n">${n}<small>${e}</small></span><span class="z">아직 없음</span></li>`; const s = stat(T); return `<li><a href="#/t/${c}"><span class="c">${code(c)}</span><span class="n">${n}<small>${e}</small></span><span class="z"><span class="bars" aria-hidden="true">${s.by.map((v) => `<i style="--v:${pct(v, s.n)}%"></i>`).join('')}</span><small>${s.n}문항, 복습률 ${rate(s.sum, s.n)}</small></span></a></li>`; }).join('')}</ul></section>`).join('')}</div>`;
}

const boxes = (t, id) => { const m = P(t, id).m || 0; return `<span class="pass" role="group" aria-label="${label(id)} 회독">${Array.from({ length: PASS }, (_, k) => `<label><input type="checkbox" data-pass="${t}/${id}/${k}"${m >> k & 1 ? ' checked' : ''} aria-label="${k + 1}회독"><span>${k + 1}</span></label>`).join('')}</span>`; };
const TT = [['', '문제'], ['note', '개념'], ['sim', '시뮬레이션'], ['formula', '공식'], ['slip', '실수 포인트']];
function topic(id, tab = '', sub) {
  const T = S.topics[id]; if (!T) return miss(); chrome('-'); main.className = 'topic'; const s = stat(T);
  main.innerHTML = `<header class="th"><h1>${title(id, T.t)} <small>${T.en}</small></h1><dl class="by">${s.by.map((v, k) => `<div><dt>${k + 1}회독</dt><dd>${v}<small>/${s.n}</small></dd></div>`).join('')}</dl></header>${ruler(T)}<p class="legend">${T.items[0].id[0] === 'e' ? '찬 칸은 회독 수, 빨간 점은 복습할 문항이다.' : '찬 칸은 회독 수, 굵은 번호는 Worked example, 가는 번호는 Practice question, 빨간 점은 복습할 문항이다.'}</p><nav class="tabs" aria-label="${code(id)} 보기">${TT.filter(([k]) => (k !== 'note' || T.sec.some((s) => s.b)) && (k !== 'formula' || T.f.length)).map(([k, n]) => `<a href="#/t/${id}${k ? '/' + k : ''}"${k === tab ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav><div id="tb"></div>`;
  ({ '': tProb, note: tNote, sim: tSim, formula: tForm, slip: tSlip }[tab] || tProb)(T, $('#tb'), sub);
}
const FL = [['all', '전체'], ['todo', '안 푼 것'], ['rv', '틀리거나 막힌 것'], ['g', '그래프 읽기']];
function tProb(T, box) {
  const cur = sessionStorage.getItem('phl-f') || 'all', ok = { all: () => 1, todo: (i) => !P(T.id, i.id).last && !P(T.id, i.id).a, rv: (i) => inReview(P(T.id, i.id)), g: (i) => i.p.some((p) => p.g) }[cur];
  box.innerHTML = `<div class="seg" role="group" aria-label="문항 고르기">${FL.map(([k, n]) => `<button type="button" data-f="${k}" aria-pressed="${k === cur}">${n}</button>`).join('')}</div><p class="rule">회독 칸은 식을 스스로 고르고 답까지 맞았을 때만 체크한다. 풀이를 보고 맞혔으면 비워 둔다.</p>${T.sec.map((c) => { const L = T.items.filter((i) => i.sec === c.id && ok(i)); return L.length ? `<section class="grp"><h2>${c.t} <small>${c.en}</small></h2><ul class="list">${L.map((i) => { const p = P(T.id, i.id); return `<li><a href="#/p/${T.id}/${i.id}"><b>${label(i.id)}</b><span>${esc(i.tp)}${i.p.some((q) => q.g) ? '<em class="tag">그래프 읽기</em>' : ''}${inReview(p) ? '<em class="tag bad">복습</em>' : ''}</span><small>${i.pg}쪽</small></a>${boxes(T.id, i.id)}</li>`; }).join('')}</ul></section>` : ''; }).join('') || '<p class="empty">여기에 해당하는 문항이 없다.</p>'}`;
}
/* 직접 조작하는 시뮬레이션(물리 사다리의 IB 부분)은 크므로 처음 열 때 받는다 */
let labp; const lab = () => (labp ||= import('./lab/view.js').catch((e) => { labp = null; throw e; }));
let turn = 0; // 받는 동안 다른 화면으로 갔으면 그리지 않는다
const withLab = (box, f) => { const n = turn; if (!box.childElementCount) box.innerHTML = '<p class="lead" role="status">시뮬레이션을 받는 중</p>'; lab().then((V) => { if (n === turn && box.isConnected) f(V); }, () => { if (n === turn && box.isConnected) box.innerHTML = '<p class="empty">시뮬레이션을 받지 못했다. 인터넷에 연결한 뒤 이 화면을 다시 연다.</p>'; }); };
const isOk = (id) => !!S.prog[key('lab', id)]?.ok, setOk = (id, ok) => setProg(key('lab', id), { ok: ok ? 1 : 0 });
const labx = (topic) => ({ topic, isOk, setOk, toast, name: (c) => NAME[c]?.n || '', unit: (k) => UNITS.find((u) => u.k === k)?.n || '', sims: (c) => (S.topics[c]?.sim || []).map((k) => [k, SIMS[k].t]), total: Object.keys(SIMS).length });
const ladder = (k, n, t) => (IDS.has(k) ? `<a class="btn" href="#/c/${k}/${t}">${n} 조작하기</a>` : `<a class="btn" href="${CFG.ladder}#/c/${k}" target="_blank" rel="noopener">물리 사다리: ${n}</a>`);
const tNote = (T, box, sub) => { box.innerHTML = `<div id="br"></div><div class="notes">${T.sec.map((c) => `<section id="n-${c.id}"><h2>${c.t} <small>${c.en}</small></h2>${pages(T.id, c.id) ? `<p class="pgs">${pages(T.id, c.id)}</p>` : ''}<div class="md">${md(c.b)}</div>${c.lad?.length || c.sim ? `<p class="go">${c.sim ? `<a class="btn" href="#/t/${T.id}/sim/${c.sim}">${SIMS[c.sim].t} 예측하기</a>` : ''}${(c.lad || []).map(([k, n]) => ladder(k, n, T.id)).join('')}</p>` : ''}</section>`).join('')}</div>`; if (sub) $('#n-' + sub)?.scrollIntoView(); else withLab($('#br'), (V) => ($('#br').innerHTML = V.brief(T.id))); };
function tSim(T, box, sub) {
  const own = sub === 'lab', id = T.sim.includes(sub) ? sub : T.sim[0], top = `<div class="seg" role="group" aria-label="시뮬레이션 종류">${[['', '숫자로 예측하기'], ['/lab', '직접 조작하기']].map(([k, n]) => `<a href="#/t/${T.id}/sim${k}"${own === !!k ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</div>`;
  if (own) { box.innerHTML = `${top}<div id="lc"></div>`; withLab($('#lc', box), (V) => ($('#lc', box).innerHTML = V.cards(T.id, T.lad, isOk))); return; }
  box.innerHTML = `${top}<div class="picks" role="group" aria-label="시뮬레이션 고르기">${T.sim.map((k) => `<a href="#/t/${T.id}/sim/${k}"${k === id ? ' aria-current="page"' : ''}>${SIMS[k].t}</a>`).join('')}</div><div class="sim"></div>`; stop = mount($('.sim', box), id);
}
const fTable = (T, hide) => `<div class="fl${hide ? ' hide' : ''}">${T.f.map(([s, n, f, c, b]) => `<div><h3>${n}</h3><button type="button" class="fx" ${hide ? 'aria-label="식 보기"' : 'tabindex="-1"'}>${tex(f, true)}</button><p>${inl(c)}</p><small>${b ? '자료집에 있음' : '자료집에 없음'}</small></div>`).join('')}</div>`;
const tForm = (T, box) => { box.innerHTML = `<label class="chk"><input type="checkbox" id="hf"> 식 가리기 (이름과 조건만 보고 떠올린 뒤 눌러서 확인)</label><div id="ft">${fTable(T)}</div>`; $('#hf').onchange = (e) => ($('#ft').innerHTML = fTable(T, e.target.checked)); };
const tSlip = (T, box) => { const G = [...new Set(T.m.map((m) => m[0]))]; box.innerHTML = `${G.map((g) => `<section class="grp"><h2>${g}</h2><ul class="slips">${T.m.filter((m) => m[0] === g).map(([, t, L]) => `<li><p>${inl(t)}</p><p class="refs">${L.map((i) => `<a href="#/p/${T.id}/${i}">${label(i)}</a>`).join('')}</p></li>`).join('')}</ul></section>`).join('')}${T.er?.length ? `<section class="grp"><h2>교과서 오탈자</h2><div class="tw"><table><thead><tr><th scope="col">위치</th><th scope="col">인쇄된 내용</th><th scope="col">바른 내용</th></tr></thead><tbody>${T.er.map((r) => `<tr><th scope="row">${esc(r[0])}</th><td>${inl(r[1])}</td><td>${inl(r[2])}</td></tr>`).join('')}</tbody></table></div></section>` : ''}`; };

/* ---------- 문제 ---------- */
let U = {}; // 화면을 떠나면 사라지는 상태: 연 힌트 수, 펼친 단계 수, 해석을 열었는지
function problem(t, id, q) {
  const T = S.topics[t], I = T?.items.find((i) => i.id === id); if (!I) return miss();
  if (q.r && outcome(I, P(t, id)) !== null) { setProg(key(t, id), { ...P(t, id), a: {} }); history.replaceState(null, '', `#/p/${t}/${id}`); }
  if (U.id !== t + id) U = { id: t + id, h: {}, s: {}, ko: false, fresh: false }; localStorage.setItem('phl-last', `${t}/${id}`); chrome('-'); main.className = 'prob';
  const n = T.items.indexOf(I), pv = T.items[n - 1], nx = T.items[n + 1], sec = T.sec.find((s) => s.id === I.sec);
  main.innerHTML = `<div class="crumb"><a href="#/t/${t}">${title(t, T.t)}</a></div>${ruler(T, id)}
  <div class="cols"><section class="q"><header><h1>${long(id)}</h1><p>교과서 ${I.pg}쪽${I.nm ? `, 책에서는 ${I.nm}` : ''}</p></header><button type="button" class="paper" data-x="zoom" aria-label="원문 크게 보기"><span class="ld">원문을 여는 중</span></button><div class="row"><button type="button" class="btn" data-x="ko" aria-expanded="${U.ko}">해석</button><button type="button" class="btn" data-x="inv">원문 색 바꾸기</button></div><div id="ko"></div>${I.note ? `<p class="note">${inl(I.note)}</p>` : ''}</section><section class="w" aria-label="풀이 공간"><div id="parts"></div><div id="done"></div></section></div>
  <nav class="pn">${pv ? `<a href="#/p/${t}/${pv.id}"><small>이전</small>${label(pv.id)} ${esc(pv.tp)}</a>` : '<span></span>'}${nx ? `<a href="#/p/${t}/${nx.id}"><small>다음</small>${label(nx.id)} ${esc(nx.tp)}</a>` : ''}</nav>`;
  paper(t, I); drawKo(I); drawParts(t, I); drawDone(t, I, T, sec); centre();
  main.dataset.t = t; main.dataset.i = id;
}
async function paper(t, I) {
  const box = $('.paper'); if (!box) return; const small = I.img.n && box.clientWidth < 620, k = small ? 'n' : 'w', [w, h] = I.img[k]; box.dataset.k = k;
  box.style.setProperty('--ar', `${w}/${h}`); box.style.setProperty('--mw', Math.round(w / 1.62) + 'px');
  try { const u = await fileUrl(t, I.id + (small ? 'n' : '')); if (box.isConnected) box.innerHTML = `<img src="${u}" width="${w}" height="${h}" alt="${long(I.id)} 원문 이미지">`; } catch { if (box.isConnected) box.innerHTML = '<span class="ld">원문을 받지 못했다. 인터넷에 연결한 뒤 다시 연다.</span>'; }
}
const drawKo = (I) => { $('#ko').innerHTML = U.ko ? `<div class="ko">${lines(I.ko)}</div>` : ''; $('[data-x=ko]')?.setAttribute('aria-expanded', U.ko); };
const KIND = { T: '생각', F: '공식', S: '대입', R: '결과' };
function steps(p) {
  const n = U.s[p.k] ?? 1, L = p.s.slice(0, n), left = p.s.length - n;
  return `<ol class="st">${L.map(([k, x]) => `<li class="k${k}"><span>${KIND[k]}</span><div>${inl(x)}</div></li>`).join('')}</ol>${left > 0 ? `<div class="row"><button type="button" class="btn pri" data-x="step" data-k="${p.k}">다음 단계</button><button type="button" class="btn" data-x="steps" data-k="${p.k}">모두 펼치기</button></div>` : ''}`;
}
const sig = (v) => { const a = Math.abs(v); if (a && (a >= 1e5 || a < 1e-3)) { const [m, e] = v.toExponential(3).split('e'); return `${m.replace(/\.?0+$/, '').replace('-', '−')} × 10${String(+e).replace(/[-\d]/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹⁻'['0123456789-'.indexOf(c)])}`; } return String(+(+v).toPrecision(4)).replace('-', '−'); };
/** 검산 결과 한 줄: 코드로 계산한 값과 교과서 정답을 나란히 보여 준다 */
const checked = (p) => (p.chk === 'none' ? '교과서 정답집에 답이 없는 문항이다. 코드로 계산한 값만 있다.' : p.t === 'mcq' ? '교과서 정답과 같다.' : p.t !== 'num' ? '' : `검산: 코드 계산값 ${sig(p.v)}, 교과서 정답 ${typeof p.bk === 'number' ? sig(p.bk) : p.bk}. ${p.chk === 'err' ? '서로 다르다. 다시 확인해도 교과서 정답 쪽이 맞지 않는다. 까닭은 풀이에 있다.' : p.chk === 'range' ? '그래프를 읽거나 어림한 값이라 조금 다를 수 있다.' : '같은 유효숫자로 반올림하면 같다.'}`);
const when = (d) => (d === day() ? '오늘' : `${+d.slice(5, 7)}월 ${+d.slice(8)}일`);
const plain = (s) => s.replace(/\$/g, '');
/** 소문항의 이름. 원문의 기호(a, b.ii)를 먼저 적고, 있으면 묻는 양을 덧붙인다 */
/** 원문에 없는 보기를 붙인 문항에서 보기의 글을 꺼낸다. 원문에 보기가 있으면(네 개) 이미지에 보이므로 비워 둔다 */
const choices = (p) => p.ot || (p.o.length < 4 && / \((A: .+)\)$/.exec(p.ko)?.[1].split(/, (?=[B-H]: )/).map((x) => x.slice(3))) || null;
function partName({ k, l }) { const m = /^([a-z]|\d+)(\.[ivx]+)?(\..*)?$/.exec(k), n = m ? m[1] + (m[2] || '') : ''; l = l && n && l.endsWith(` ${n}`) ? l.slice(0, -n.length - 1) : l; return !m ? l || k : !l || l === n ? n : l.startsWith(`${m[1]},`) || l.startsWith(`${m[1]} `) ? l : `${n}, ${l}`; }
function part(p, a, I) {
  const C = p.t === 'mcq' && choices(p), lb = partName(p), one = I.p.length === 1, ko = U.ko || a?.r, H = U.h[p.k] || 0, open = !!a?.r || a?.w;
  const head = `<h2>${one ? '답' : esc(lb)}${p.g ? '<em class="tag">그래프 읽기</em>' : ''}${ko ? `<small>${inl(C ? p.ko.replace(/ \(A: .+\)$/, '') : p.ko)}</small>` : ''}</h2>`;
  const nm = `v-${p.k}`, val = esc(a?.v ?? U['d' + p.k] ?? '');
  const inp = p.t === 'mcq' ? `<div class="opts" role="radiogroup" aria-label="${esc(plain(p.ko))}">${[...p.o].map((o, i) => `<label><input type="radio" name="${nm}" value="${o}"${a?.v === o ? ' checked' : ''}${open ? ' disabled' : ''}><span><em>${o}${C ? ` ${inl(C[i])}` : ''}</em></span></label>`).join('')}</div>`
    : p.t === 'num' ? `<label class="fld"><span class="vh">${esc(plain(p.ko))}</span><span class="box"><input name="${nm}" value="${val}" inputmode="text" autocomplete="off" autocapitalize="none"${open ? ' readonly' : ''}><em>${esc(p.u)}</em></span></label>`
      : `<label class="fld"><span class="vh">${esc(plain(p.ko))}</span><textarea name="${nm}" rows="3" placeholder="${p.t === 'sketch' ? '종이에 그린 뒤 축, 모양, 주요 값을 적는다' : '문장으로 적는다'}"${open ? ' readonly' : ''}>${val}</textarea></label>`;
  const hint = !open && p.h.length ? `${H ? `<ol class="hints">${p.h.slice(0, H).map((h) => `<li>${inl(h)}</li>`).join('')}</ol>` : ''}` : '';
  const btn = open ? '' : `<div class="row"><button type="submit" class="btn pri">${p.t === 'num' || p.t === 'mcq' ? '답 확인' : '내 답과 비교'}</button>${p.h.length > H ? `<button type="button" class="btn" data-x="hint" data-k="${p.k}">힌트 ${H + 1}/${p.h.length}</button>` : ''}<button type="button" class="btn" data-x="stuck" data-k="${p.k}">막힘</button></div><p class="msg" role="status"></p>`;
  const verdict = !open ? '' : a.r === 'stuck' ? '<p class="vd st0">막힘으로 표시했다. 풀이를 한 단계씩 열면서 막힌 곳을 찾는다.</p>' : a.r === 'ok' ? '<p class="vd ok">맞음</p>' : a.r === 'no' ? `<p class="vd no">틀림${a.g ? `<span>${inl(a.g)}</span>` : ''}</p>` : '';
  let sol = '';
  if (open) {
    const full = (U.s[p.k] ?? 1) >= p.s.length || p.t === 'text' || p.t === 'sketch';
    const model = p.t === 'text' ? `<div class="model"><h3>모범 답안</h3><p>${inl(p.ans)}</p></div>` : p.t === 'sketch' ? `<div class="model"><h3>${isFigure(p.plots[0]) ? '모범 그림' : '모범 그래프'}</h3><div class="two">${p.plots.map(answerPlot).join('')}</div></div>` : '';
    const keys = p.key ? `<div class="keys"><h3>들어가야 할 내용</h3><ul>${p.key.map((k) => `<li>${inl(k)}</li>`).join('')}</ul></div>` : '';
    const judge = a.w && !a.r ? `<div class="row jd"><span>내 답에 모두 들어 있는가?</span><button type="button" class="btn" data-x="good" data-k="${p.k}">맞음</button><button type="button" class="btn" data-x="bad" data-k="${p.k}">부족함</button></div>` : '';
    sol = `<div class="sol">${model}${keys}${p.s.length ? steps(p) : ''}${full && (p.t === 'num' || p.t === 'mcq') ? `<p class="ans"><span>답</span><b>${esc(p.ans)}</b></p>` : ''}${full && checked(p) ? `<p class="chkd">${esc(checked(p))}</p>` : ''}${judge}</div>`;
  }
  return `<form class="part${open ? ' open' : ''}" data-k="${p.k}" novalidate>${head}${inp}${hint}${btn}${verdict}${sol}</form>`;
}
const drawParts = (t, I) => { const a = P(t, I.id).a || {}; $('#parts').innerHTML = I.p.map((p) => part(p, a[p.k], I)).join(''); };
function drawDone(t, I) {
  const T = S.topics[t], p = P(t, I.id), o = outcome(I, p), box = $('#done'), n = passes(p); if (o === null) { box.innerHTML = `<div class="fin quiet"><h2>회독</h2>${boxes(t, I.id)}</div>`; return; }
  const next = [0, 1, 2, 3, 4].find((k) => !((p.m || 0) >> k & 1));
  box.innerHTML = `<div class="fin"><h2>${o ? '모두 맞음' : '복습에 넣음'}</h2><p>${o ? (next === undefined ? '다섯 번을 모두 채웠다.' : '식을 스스로 고르고 답까지 맞았으면 체크한다. 힌트나 풀이를 보고 맞혔으면 비워 둔다.') : `이번 회독은 비워 둔다. ${when(p.due)}에 다시 나온다.`}</p>${boxes(t, I.id)}<div class="row">${o && next !== undefined && U.fresh ? `<button type="button" class="btn pri" data-x="tick" data-k="${next}">${next + 1}회독 체크</button>` : ''}<button type="button" class="btn" data-x="again">답 지우고 다시 풀기</button></div>
  ${I.x.length ? `<div class="slip"><h3>실수 포인트</h3><ul>${I.x.map((x) => `<li>${inl(x)}</li>`).join('')}</ul></div>` : ''}
  <p class="go">${I.sim ? `<a class="btn" href="#/t/${t}/sim/${I.sim}">${SIMS[I.sim].t} 예측하기</a>` : ''}${I.ref ? I.ref.map((c) => `<a class="btn" href="#/t/${c}/note">개념 보기: ${c} ${NAME[c].n}</a>`).join('') : `<a class="btn" href="#/t/${t}/note/${I.sec}">개념 보기: ${T.sec.find((s) => s.id === I.sec).t}</a>`}</p>
  ${I.img.s ? `<details class="book"><summary>교과서의 풀이 원문</summary><div class="paper s"><span class="ld">여는 중</span></div></details>` : ''}</div>`;
  const d = $('.book', box); if (d) d.ontoggle = async () => { const b = $('.paper', d); if (!d.open || $('img', b)) return; const [w, h] = I.img.s; try { b.innerHTML = `<img src="${await fileUrl(t, I.id + 's')}" width="${w}" height="${h}" alt="교과서 풀이 원문 이미지">`; b.style.setProperty('--mw', Math.round(w / 1.62) + 'px'); } catch { b.innerHTML = '<span class="ld">받지 못했다. 인터넷에 연결한 뒤 다시 연다.</span>'; } };
}
function answer(t, I, k, v) {
  const p = P(t, I.id), a = { ...(p.a || {}), [k]: v }; let q = { ...p, a }; const o = outcome(I, q);
  if (o !== null && outcome(I, p) === null) { q = review(q, o, day()); U.fresh = true; }
  const y = scrollY; setProg(key(t, I.id), q); drawParts(t, I); drawDone(t, I); const T = S.topics[t]; $('.ruler').outerHTML = ruler(T, I.id); centre(); scrollTo(0, y); chrome('-');
  $(`.part[data-k="${CSS.escape(k)}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

/* ---------- 복습, 공식, 설정 ---------- */
function reviewPage() {
  chrome('review'); main.className = 'narrow wide'; const R = inOrder(S.topics).flatMap((T) => T.items.filter((i) => inReview(P(T.id, i.id))).map((i) => ({ T, i, p: P(T.id, i.id) }))).sort((a, b) => (a.p.due || '').localeCompare(b.p.due || '') || b.p.wrong - a.p.wrong), D = R.filter((r) => isDue(r.p, day())), L = R.filter((r) => !isDue(r.p, day()));
  const row = ({ T, i, p }) => `<li><a href="#/p/${T.id}/${i.id}?r=1"><b>${code(T.id)} ${label(i.id)}</b><span>${esc(i.tp)}</span><small>틀리거나 막힘 ${p.wrong}번, 이어서 맞힘 ${(p.box || 1) - 1}/3${isDue(p, day()) ? '' : `, ${when(p.due)}에`}</small></a></li>`;
  main.innerHTML = `<h1>복습</h1><p class="lead">틀리거나 막힌 문항이 모인다. 1일, 3일, 7일 간격으로 다시 나오고 세 번 이어서 맞히면 빠진다.</p>${R.length ? `<section class="grp"><h2>오늘 풀 것 <small>${D.length}개</small></h2>${D.length ? `<ul class="list rv">${D.map(row).join('')}</ul>` : '<p class="empty">오늘 다시 풀 문항은 없다.</p>'}</section>${L.length ? `<section class="grp"><h2>다음에 풀 것 <small>${L.length}개</small></h2><ul class="list rv">${L.map(row).join('')}</ul></section>` : ''}` : '<p class="empty">아직 틀리거나 막힌 문항이 없다.</p>'}`;
}
function formulas() { chrome('formulas'); main.className = 'narrow wide'; main.innerHTML = `<h1>공식 모음</h1><label class="chk"><input type="checkbox" id="hf"> 식 가리기 (이름과 조건만 보고 떠올린 뒤 눌러서 확인)</label><div id="ft"></div>`; const d = () => ($('#ft').innerHTML = inOrder(S.topics).filter((T) => T.f.length).map((T) => `<section class="grp"><h2>${T.id} ${T.t}</h2>${fTable(T, $('#hf').checked)}</section>`).join('')); $('#hf').onchange = d; d(); }
const theme = () => document.documentElement.dataset.set || 'auto';
function settings() {
  chrome('settings'); main.className = 'narrow'; const ios = /iP(hone|ad)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), app = matchMedia('(display-mode: standalone)').matches;
  main.innerHTML = `<h1>설정</h1><section class="grp"><h2>화면 모드</h2><div class="seg" role="group" aria-label="화면 모드">${[['auto', '기기 설정'], ['light', '라이트'], ['dark', '다크']].map(([k, n]) => `<button type="button" data-th="${k}" aria-pressed="${theme() === k}">${n}</button>`).join('')}</div></section>
  <section class="grp"><h2>오프라인</h2><p>한 번 연 원문은 기기에 남는다. 소단원 전체를 미리 받을 수도 있다.</p>${inOrder(S.topics).map((T) => `<p class="row"><button type="button" class="btn" data-off="${T.id}">${code(T.id)} 전체 받기</button><span class="cap" role="status"></span></p>`).join('')}</section>
  ${app ? '' : `<section class="grp"><h2>앱으로 설치</h2>${installer ? '<button type="button" class="btn pri" data-x="install">설치</button>' : `<p>${ios ? 'Safari의 공유 버튼에서 ‘홈 화면에 추가’를 누른다.' : '브라우저 메뉴에서 ‘앱 설치’ 또는 ‘홈 화면에 추가’를 누른다.'}</p>`}</section>`}
  <section class="grp"><h2>계정</h2><p>${esc(S.user.email || '')}</p><p>${S.syncedAt ? `마지막 저장: ${new Date(S.syncedAt).toLocaleString('ko-KR')}` : '아직 계정에 저장하지 않았다.'}${pending() ? ` 저장을 기다리는 문항 ${pending()}개.` : ''}</p><div class="row"><button type="button" class="btn" data-x="sync">지금 저장</button><button type="button" class="btn" data-x="reload">자료 다시 받기</button><button type="button" class="btn" data-x="out">로그아웃</button></div><p class="cap">같은 브라우저에서 공부 데스크를 쓰면 로그인이 이어져 있다. 여기서 로그아웃하면 그 브라우저의 공부 데스크도 함께 로그아웃된다.</p></section>`;
}
const miss = () => { chrome('-'); main.className = 'narrow'; main.innerHTML = '<h1>없는 화면이다</h1><p class="lead">주소가 바뀌었을 수 있다.</p><a class="btn pri" href="#/">단원으로 가기</a>'; };

/* ---------- 이동과 조작 ---------- */
function route(back) {
  stop?.(); stop = null; turn++; if (!S.user) return login(); if (!S.ready || !Object.keys(S.topics).length) { chrome('-'); return wait(); }
  const [p, qs] = location.hash.replace(/^#\/?/, '').split('?'), [a, b, c, d] = p.split('/'), q = Object.fromEntries(new URLSearchParams(qs || ''));
  if (!a) home(); else if (a === 't') topic(b, c || '', d); else if (a === 'p') problem(b, c, q); else if (a === 'review') reviewPage(); else if (a === 'formulas') formulas(); else if (a === 'settings') settings(); else if (a === 'lab') { chrome('lab'); main.innerHTML = ''; main.className = 'hub'; withLab(main, (V) => V.hub(main, b === 'terms' ? b : '', labx())); } else if (a === 'c') { if (!IDS.has(b)) return miss(); chrome('-'); main.innerHTML = ''; main.className = 'con'; withLab(main, (V) => { stop = V.concept(main, b, q, labx(c)); document.title = `${V.BY[b].t} 물리 HL`; }); } else miss();
  document.title = a === 'p' ? `${code(b || '')} ${label(c || '')} 물리 HL` : a === 't' ? `${title(b || '', NAME[b]?.n || '').replace(/<[^>]+>/g, '')} 물리 HL` : '물리 HL';
  if (!(a === 't' && c === 'note' && d) && back !== 'stay') scrollTo(0, 0);
}
const cur = () => { const T = S.topics[main.dataset.t]; return [main.dataset.t, T?.items.find((i) => i.id === main.dataset.i)]; };
main.addEventListener('submit', (e) => {
  const f = e.target.closest('.part'); if (!f) return; e.preventDefault(); const [t, I] = cur(), p = I.p.find((x) => x.k === f.dataset.k), fd = new FormData(f), v = String(fd.get('v-' + p.k) ?? '').trim(), m = $('.msg', f);
  if (!v) { m.textContent = p.t === 'mcq' ? '보기를 고르거나 막힘을 누른다.' : '답을 적거나 막힘을 누른다.'; return; }
  if (p.t === 'text' || p.t === 'sketch') { U.s[p.k] = p.s.length; answer(t, I, p.k, { v, w: 1 }); return; }
  const g = grade(p, v); if (g.r === null) { m.textContent = g.msg; return; } answer(t, I, p.k, { v, r: g.r, ...(g.msg ? { g: g.msg } : {}) });
});
main.addEventListener('input', (e) => { const f = e.target.closest('.part'); if (f && e.target.name) U['d' + f.dataset.k] = e.target.value; });
main.addEventListener('change', (e) => {
  const c = e.target.dataset?.pass; if (!c) return; const [t, id, k] = c.split('/'), p = P(t, id), m = e.target.checked ? (p.m || 0) | (1 << k) : (p.m || 0) & ~(1 << k); setProg(key(t, id), { ...p, m });
  const T = S.topics[t], r = $('.ruler'); if (r) { r.outerHTML = ruler(T, main.className === 'prob' ? id : undefined); centre(); } const by = $('.by'); if (by) $$('dd', by).forEach((d, i) => (d.firstChild.textContent = stat(T).by[i]));
});
document.addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return; const x = b.dataset.x, k = b.dataset.k;
  if (b.dataset.f) { sessionStorage.setItem('phl-f', b.dataset.f); const y = scrollY; route('stay'); scrollTo(0, y); return; }
  if (b.dataset.th) { setTheme(b.dataset.th); settings(); return; }
  if (b.classList.contains('fx')) { b.closest('.hide') && b.classList.toggle('on'); return; }
  if (b.dataset.off) { const m = b.nextElementSibling; b.disabled = true; try { let N = 0; const n = await keepOffline(b.dataset.off, (i, all) => { if (all) N = all; m.textContent = `${i}/${N}`; }); m.textContent = `이미지 ${n}장을 모두 받았다.`; } catch { m.textContent = '중간에 끊겼다. 다시 누르면 이어서 받는다.'; } b.disabled = false; return; }
  if (!x) return;
  if (x === 'close') return $('#zoom').close();
  if (x === 'reload') { b.disabled = true; await loadTopics(true); toast('자료를 다시 받았다.'); return; }
  if (x === 'out') { if (pending() && !navigator.onLine) return toast(`아직 계정에 저장하지 못한 문항이 ${pending()}개 있다. 인터넷에 연결한 뒤 로그아웃한다.`); await signOut(); return; }
  if (x === 'sync') { await sync(); settings(); return; }
  if (x === 'install') { installer?.prompt(); installer = null; return; }
  if (!main.classList.contains('prob')) return; const [t, I] = cur();
  if (x === 'ko') { U.ko = !U.ko; drawKo(I); keepDraft(); drawParts(t, I); }
  else if (x === 'inv') { document.documentElement.classList.toggle('raw'); localStorage.setItem('phl-raw', document.documentElement.classList.contains('raw') ? 1 : ''); }
  else if (x === 'zoom') { const d = $('#zoom'), i = $('div', d), k2 = b.dataset.k === 'n' ? 'w' : 'w', [w, h] = I.img[k2]; i.innerHTML = `<img src="${await fileUrl(t, I.id)}" width="${Math.round(w / 1.5)}" height="${Math.round(h / 1.5)}" alt="${long(I.id)} 원문 이미지">`; d.showModal(); }
  else if (x === 'hint') { U.h[k] = (U.h[k] || 0) + 1; keepDraft(); drawParts(t, I); }
  else if (x === 'stuck') { U.s[k] = 1; answer(t, I, k, { v: U['d' + k] || '', r: 'stuck' }); }
  else if (x === 'step' || x === 'steps') { const p = I.p.find((z) => z.k === k); U.s[k] = x === 'steps' ? p.s.length : (U.s[k] ?? 1) + 1; const y = scrollY; keepDraft(); drawParts(t, I); scrollTo(0, y); $(`.part[data-k="${CSS.escape(k)}"] [data-x=step]`)?.focus({ preventScroll: true }); }
  else if (x === 'good' || x === 'bad') { const a = P(t, I.id).a[k]; answer(t, I, k, { ...a, r: x === 'good' ? 'ok' : 'no' }); }
  else if (x === 'tick') { const p = P(t, I.id); setProg(key(t, I.id), { ...p, m: (p.m || 0) | (1 << k) }); U.fresh = false; const y = scrollY; drawDone(t, I); $('.ruler').outerHTML = ruler(S.topics[t], I.id); centre(); scrollTo(0, y); toast(`${+k + 1}회독에 체크했다.`); }
  else if (x === 'again') { setProg(key(t, I.id), { ...P(t, I.id), a: {} }); U = {}; route(); }
});
const keepDraft = () => $$('.part:not(.open)').forEach((f) => { const v = new FormData(f).get('v-' + f.dataset.k); if (v) U['d' + f.dataset.k] = v; });
$('#zoom').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
function setTheme(k) { const r = document.documentElement; r.dataset.set = k; localStorage.setItem('phl-theme', k); paintTheme(); }
const dark = matchMedia('(prefers-color-scheme: dark)'), paintTheme = () => { const r = document.documentElement, k = theme(); r.dataset.theme = k === 'auto' ? (dark.matches ? 'dark' : 'light') : k; $('meta[name=theme-color]').content = getComputedStyle(r).getPropertyValue('--ground').trim(); dispatchEvent(new Event('phl-theme')); };
dark.addEventListener('change', paintTheme); paintTheme();
addEventListener('hashchange', () => route());
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installer = e; if (location.hash === '#/settings') settings(); });
on((why) => {
  if (why === 'sync') return drawSync(); if (why === 'prog') return;
  // 다른 기기의 기록이나 새 자료가 들어왔을 때, 답을 적는 중이면 화면을 바꾸지 않는다
  if (why === 'remote' || why === 'topics') { if (main.className === 'con') return drawSync(); // 조작하던 값을 지우지 않는다
    const typing = document.activeElement?.matches?.('input,textarea'); if (typing && main.className === 'prob') return drawSync(); if (why === 'topics' && main.childElementCount && main.className === 'prob' && S.ready) return drawSync(); const y = scrollY; route('stay'); scrollTo(0, y); return; }
  route();
});
start();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').then((r) => r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) toast('새 버전을 받았다. 다음에 열 때 적용된다.'); }); })).catch(() => {}); // 서비스 워커를 막은 브라우저에서도 앱은 그대로 쓴다
