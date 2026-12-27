// 로그인, 자료 내려받기, 기록 동기화. 화면은 여기의 S만 읽는다.
import { createClient } from '@supabase/supabase-js';
import CFG from './config.json';
import { merge } from './grade.js';

export const sb = createClient(CFG.url, CFG.key, { auth: { detectSessionInUrl: false, persistSession: true, autoRefreshToken: true } });
export const S = { user: null, ready: false, offline: false, topics: {}, prog: {}, sync: 'idle', syncedAt: '', err: '' };
const subs = new Set();
export const on = (f) => { subs.add(f); return () => subs.delete(f); };
const emit = (why) => subs.forEach((f) => f(why));

/* 기기 안 저장소 */
let dbp;
const db = () => (dbp ||= new Promise((ok, no) => { const r = indexedDB.open('physics-hl', 1); r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('files'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
const tx = async (st, mode, f) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction(st, mode), q = f(t.objectStore(st)); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error); }); };
const get = (st, k) => tx(st, 'readonly', (s) => s.get(k)).catch(() => undefined);
const put = (st, k, v) => tx(st, 'readwrite', (s) => s.put(v, k)).catch(() => {});
const wipe = () => tx('kv', 'readwrite', (s) => s.clear()).then(() => tx('files', 'readwrite', (s) => s.clear())).catch(() => {});

/* 기록 */
let dirty = new Set(), timer = 0, busy = false, again = false;
export const day = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const key = (t, id) => `${t}/${id}`;
export function setProg(k, p) {
  S.prog = { ...S.prog, [k]: { ...p, u: new Date().toISOString() } }; dirty.add(k);
  put('kv', 'prog', { prog: S.prog, dirty: [...dirty] }); clearTimeout(timer); timer = setTimeout(sync, 1200); emit('prog');
}
export async function sync() {
  if (!S.user) return; if (busy) { again = true; return; }
  if (!navigator.onLine) { S.sync = 'offline'; emit('sync'); return; }
  busy = true; S.sync = 'busy'; emit('sync');
  try {
    const { data, error } = await sb.from('phys_progress').select('item,data'); if (error) throw error;
    const remote = Object.fromEntries(data.map((r) => [r.item, r.data])), before = JSON.stringify(S.prog); S.prog = merge(S.prog, remote);
    const up = Object.keys(S.prog).filter((k) => (S.prog[k].u || '') > (remote[k]?.u || '')), sent = Object.fromEntries(up.map((k) => [k, S.prog[k].u]));
    for (let i = 0; i < up.length; i += 200) { const { error: e } = await sb.from('phys_progress').upsert(up.slice(i, i + 200).map((k) => ({ owner_id: S.user.id, item: k, data: S.prog[k], updated_at: S.prog[k].u }))); if (e) throw e; }
    for (const k of [...dirty]) if (!sent[k] || S.prog[k].u === sent[k]) dirty.delete(k);
    await put('kv', 'prog', { prog: S.prog, dirty: [...dirty] }); S.sync = 'ok'; S.syncedAt = new Date().toISOString(); emit(JSON.stringify(S.prog) !== before ? 'remote' : 'sync');
  } catch { S.sync = navigator.onLine ? 'error' : 'offline'; emit('sync'); } finally { busy = false; if (again) { again = false; sync(); } }
}
export const pending = () => dirty.size;

/* 자료 */
export async function loadTopics(force) {
  try {
    const { data, error } = await sb.from('phys_topics').select('id,updated_at'); if (error) throw error;
    if (!data.length) { S.err = 'none'; }
    for (const r of data) if (force || S.topics[r.id]?.at !== r.updated_at) { const q = await sb.from('phys_topics').select('data').eq('id', r.id).single(); if (q.error) throw q.error; S.topics = { ...S.topics, [r.id]: { ...q.data.data, at: r.updated_at } }; }
    const ids = new Set(data.map((r) => r.id)); S.topics = Object.fromEntries(Object.entries(S.topics).filter(([k]) => ids.has(k)));
    await put('kv', 'topics', S.topics); if (data.length) S.err = ''; S.offline = false;
  } catch { if (!Object.keys(S.topics).length) S.err = 'net'; S.offline = !navigator.onLine; }
  S.ready = true; emit('topics');
}
const urls = new Map();
const b64 = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
async function blob(path, at) {
  const hit = await get('files', path); if (hit && hit.at === at) return hit.b;
  const { data, error } = await sb.from('phys_files').select('mime,body').eq('path', path).maybeSingle();
  if (error || !data) { if (hit) return hit.b; throw error || new Error('missing'); }
  const b = new Blob([b64(data.body)], { type: data.mime }); await put('files', path, { at, b }); return b;
}
/** 이미지 주소. 한 번 받은 것은 기기에 남아 오프라인에서도 열린다. */
export async function fileUrl(topic, name) { const p = `${topic}/${name}`, at = S.topics[topic]?.at, k = p + at; if (!urls.has(k)) urls.set(k, URL.createObjectURL(await blob(p, at))); return urls.get(k); }
export async function keepOffline(topic, tick) {
  const T = S.topics[topic], names = T.items.flatMap((i) => Object.keys(i.img).map((k) => i.id + (k === 'w' ? '' : k))); let n = 0;
  const run = async () => { while (names.length) { await blob(`${topic}/${names.shift()}`, T.at); tick(++n); } }; const total = names.length; tick(0, total); await Promise.all([run(), run(), run(), run()]); return total;
}

/* 로그인 */
export async function signIn(email, password) { const { error } = await sb.auth.signInWithPassword({ email, password }); return error; }
let leaving = false;
export async function signOut() { await sync(); leaving = true; await sb.auth.signOut({ scope: 'local' }); }
async function enter(user) {
  if (S.user?.id === user.id) return; S.user = { id: user.id, email: user.email };
  const own = await get('kv', 'owner'); if (own && own.id !== user.id) await wipe(); await put('kv', 'owner', S.user);
  const p = await get('kv', 'prog'); if (p) { S.prog = merge(p.prog, S.prog); dirty = new Set(p.dirty); }
  S.topics = (await get('kv', 'topics')) || {}; S.ready = !!Object.keys(S.topics).length; emit('user'); await loadTopics(); sync();
}
export async function start() {
  sb.auth.onAuthStateChange((ev, ses) => {
    if (ev === 'SIGNED_OUT') {
      // 직접 로그아웃했을 때만 기기의 자료를 지운다. 세션이 저절로 끊긴 경우에는 기록을 남겨 두고 다시 로그인하면 이어진다
      S.user = null; S.topics = {}; S.prog = {}; S.ready = false; dirty.clear(); urls.forEach((u) => URL.revokeObjectURL(u)); urls.clear(); if (leaving) wipe(); leaving = false; emit('user');
    }
    else if (ses?.user) setTimeout(() => enter(ses.user), 0); // 인증 콜백 안에서 바로 요청하면 멈출 수 있다
  });
  const { data } = await sb.auth.getSession().catch(() => ({ data: {} }));
  if (data?.session) return;
  // 인터넷이 없어 세션을 새로 받지 못했을 때: 이 기기에서 로그인해 둔 사람의 자료를 그대로 연다
  const own = await get('kv', 'owner'); if (own && !navigator.onLine) { S.offline = true; await enter(own); return; }
  emit('user');
}
addEventListener('online', () => { S.offline = false; if (S.user) { loadTopics(); sync(); } });
document.addEventListener('visibilitychange', () => { if (S.user) sync(); });
