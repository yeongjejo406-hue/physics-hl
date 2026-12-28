// src → dist. 정적 파일만 나온다. 교과서 내용은 여기에 들어오지 않는다(로그인 뒤 Supabase에서 받는다).
import { build } from 'esbuild';
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { basename } from 'node:path';
import { mkdir, rm, readFile, writeFile, copyFile, readdir } from 'node:fs/promises';

const D = 'dist'; await rm(D, { recursive: true, force: true }); await mkdir(`${D}/fonts`, { recursive: true }); await mkdir(`${D}/icons`);
const sha = (s, n = 10) => createHash('sha256').update(s).digest('hex').slice(0, n);

const js = await build({ entryPoints: ['src/app.js'], bundle: true, minify: true, format: 'esm', splitting: true, outdir: D, entryNames: '[name]-[hash]', chunkNames: '[name]-[hash]', metafile: true, target: ['es2022', 'safari16'], write: false, legalComments: 'none' });
// 앱의 입구, 함께 쓰는 조각, 처음 쓸 때 받는 시뮬레이션 묶음(view-…)으로 나뉜다
const parts = js.outputFiles.map((f) => [basename(f.path), f.text]), jn = parts.map((p) => p[0]).find((n) => n.startsWith('app-')), J = parts.map((p) => p[1]).join(''); for (const [n, t] of parts) await writeFile(`${D}/${n}`, t);

const kd = 'node_modules/katex/dist', fonts = [];
// KaTeX 글꼴은 woff2만 쓴다
const kcss = (await readFile(`${kd}/katex.min.css`, 'utf8')).replace(/,url\([^)]*\.(woff|ttf)\) format\("(woff|truetype)"\)/g, '');
for (const f of await readdir(`${kd}/fonts`)) if (f.endsWith('.woff2') && kcss.includes(f)) { await copyFile(`${kd}/fonts/${f}`, `${D}/fonts/${f}`); fonts.push(`fonts/${f}`); }
for (const w of ['Regular', 'Bold', 'ExtraBold']) { await copyFile(`node_modules/@sun-typeface/suit/fonts/static/woff2/SUIT-${w}.woff2`, `${D}/fonts/SUIT-${w}.woff2`); fonts.push(`fonts/SUIT-${w}.woff2`); }
const css = await build({ stdin: { contents: kcss + (await readFile('src/style.css', 'utf8')), loader: 'css' }, minify: true, write: false, target: ['safari16', 'chrome111'] });
const C = css.outputFiles[0].text, cn = `app-${sha(C)}.css`; await writeFile(`${D}/${cn}`, C);

/* 아이콘: 눈금자의 눈금. 가운데 하나가 표시된 문항이다 */
const bars = (s) => { const n = [3, 5, 2, 4, 1], W = 46, G = 16, x0 = (512 - (5 * W + 4 * G)) / 2; return n.map((k, i) => Array.from({ length: 5 }, (_, j) => `<rect x="${x0 + i * (W + G)}" y="${340 - j * 48}" width="${W}" height="38" fill="${j < k ? '#16202a' : 'rgba(22,32,42,.2)'}"/>`).join('')).join(''); };
const svg = (r, k = 1) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${r}" fill="#ffcb1f"/><g transform="translate(${256 - 256 * k} ${256 - 256 * k}) scale(${k})">${bars()}</g></svg>`;
await writeFile(`${D}/icons/icon.svg`, svg(96));
for (const [n, s, r, k] of [['icon-192', 192, 96, 1], ['icon-512', 512, 96, 1], ['icon-mask', 512, 0, 0.82], ['icon-180', 180, 0, 0.95]]) await sharp(Buffer.from(svg(r, k))).resize(s, s).png().toFile(`${D}/icons/${n}.png`);

await writeFile(`${D}/manifest.webmanifest`, JSON.stringify({ id: './', name: '물리 HL', short_name: '물리 HL', description: 'IB 물리 HL 개인 공부 앱', lang: 'ko', start_url: './', scope: './', display: 'standalone', background_color: '#e9edf0', theme_color: '#e9edf0', icons: [{ src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icons/icon-mask.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }));

/* 첫 화면이 번쩍이지 않도록 테마를 먼저 정한다. CSP에는 이 줄의 해시만 허용한다 */
const boot = `(()=>{const r=document.documentElement;let k='auto';try{k=localStorage.getItem('phl-theme')||'auto';if(localStorage.getItem('phl-raw'))r.classList.add('raw')}catch{}r.dataset.set=k;r.dataset.theme=k==='auto'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):k})()`;
const html = (await readFile('src/index.html', 'utf8')).replace('<!--HASH-->', () => 'sha256-' + createHash('sha256').update(boot).digest('base64')).replace('<!--THEME-->', () => boot).replace('<!--STYLE-->', `<link rel="stylesheet" href="${cn}">`).replace('<!--SCRIPT-->', `<script type="module" src="${jn}"></script>`);
await writeFile(`${D}/index.html`, html); await writeFile(`${D}/.nojekyll`, ''); await writeFile(`${D}/robots.txt`, 'User-agent: *\nDisallow: /\n');

/* 서비스 워커: 앱 파일만 저장한다. 문제와 이미지는 앱이 로그인한 사람의 기기 저장소에 따로 둔다 */
const shell = ['./', ...parts.map((p) => p[0]), cn, 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', ...fonts], V = sha(html + J + C + shell.join());
await writeFile(`${D}/sw.js`, `const V='physics-hl-${V}',A=${JSON.stringify(shell)};
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(A.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('physics-hl-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(self.registration.scope))return;
if(r.mode==='navigate'){e.respondWith(fetch(r).then(x=>{if(x.ok){const c=x.clone();e.waitUntil(caches.open(V).then(k=>k.put('./',c)))}return x}).catch(()=>caches.match('./')));return}
e.respondWith(caches.match(r,{ignoreSearch:true}).then(x=>x||fetch(r)))});
`);

/* 가져다 쓴 것의 이용 허락 */
const pk = ['katex', '@supabase/supabase-js', '@sun-typeface/suit']; let L = '이 앱에 들어 있는 다른 사람의 저작물과 이용 허락\n\n';
for (const p of pk) { const v = JSON.parse(await readFile(`node_modules/${p}/package.json`, 'utf8')); const f = (await readdir(`node_modules/${p}`)).find((x) => /^licen[cs]e/i.test(x)); L += `${p} ${v.version} (${v.license})\n${'-'.repeat(40)}\n${f ? await readFile(`node_modules/${p}/${f}`, 'utf8') : 'MIT License'}\n\n`; }
await writeFile(`${D}/licenses.txt`, L);
console.log(`js ${(J.length / 1024).toFixed(0)} KB (${parts.map(([n, t]) => `${n.split('-')[0]} ${(t.length / 1024).toFixed(0)}`).join(', ')}), css ${(C.length / 1024).toFixed(0)} KB, fonts ${fonts.length}`);
