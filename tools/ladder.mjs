// 물리 사다리(yeongjejo406-hue/physics-ladder)에서 IB 소단원에 연결된 시뮬레이션만 골라 src/lab에 옮긴다.
//   node tools/ladder.mjs <physics-ladder 폴더>
// 만들어진 src/lab/sims/, src/lab/core/util.js, src/lab/ib.js, test/lab.test.mjs는 손으로 고치지 않는다. 바꿀 것은 여기의 FIX에 적고 다시 돌린다.
import { parse } from 'acorn';
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync } from 'node:fs';
import { resolve, basename } from 'node:path';

const L = resolve(process.argv[2] || '../physics-ladder'), OUT = 'src/lab';
const pack = await build({ stdin: { contents: `export { CON } from './src/data/all.js'; export { IB } from './src/data/ib.js';`, resolveDir: L }, bundle: true, format: 'esm', write: false, alias: { katex: resolve('node_modules/katex') } });
const { CON, IB } = await import('data:text/javascript;base64,' + Buffer.from(pack.outputFiles[0].text).toString('base64'));
const linked = IB.flatMap((x) => x.t.flatMap((y) => y.i.map((i) => i[2]))).filter(Boolean);
const want = new Set([...CON.filter((c) => c.ib?.length).map((c) => c.id), ...linked]);

/* 고치는 것: 중력 가속도는 자료집의 9.8, 단위는 IB가 쓰는 m s⁻¹ 꼴 */
const FIX = [['1\\text{ N/m}^2', '1\\,\\mathrm{N\\,m^{-2}}'], ['\\text{m/s}', '\\mathrm{m\\,s^{-1}}'], ["'지구에 남은 쪽'", "g.nar ? '지구' : '지구에 남은 쪽'"], ["'우주선을 탄 쪽'", "g.nar ? '우주선' : '우주선을 탄 쪽'"]]; // 휴대폰 폭에서 글이 겹치던 곳
const UNITS = [['km/s/Mpc', 'km s⁻¹ Mpc⁻¹'], ['kg·m/s', 'kg m s⁻¹'], ['Pa·s', 'Pa s'], ['A·m²', 'A m²'], ['kg·m²/s', 'kg m² s⁻¹'], ['N·m²/C²', 'N m² C⁻²'], ['m²·K/W', 'm² K W⁻¹'], ['kW/(m²·nm)', 'kW m⁻² nm⁻¹'], ['J/(m²·K)', 'J m⁻² K⁻¹'], ['kJ/(kg·K)', 'kJ kg⁻¹ K⁻¹'], ['µm²/s', 'µm² s⁻¹'], ['km³/s²', 'km³ s⁻²'], ['kJ/kg', 'kJ kg⁻¹'], ['kg/s', 'kg s⁻¹'], ['kV/m', 'kV m⁻¹'], ['J/K', 'J K⁻¹'], ['kg·m²', 'kg m²'], ['N·m', 'N m'], ['N·s', 'N s'], ['kg·m', 'kg m'], ['T·m', 'T m'], ['m·K', 'm K'], ['eV·s', 'eV s'], ['J·s', 'J s'], ['m/s²', 'm s⁻²'], ['km/s', 'km s⁻¹'], ['cm/s', 'cm s⁻¹'], ['mm/s', 'mm s⁻¹'], ['rad/s', 'rad s⁻¹'], ['m/s', 'm s⁻¹'], ['km/h', 'km h⁻¹'], ['N/m', 'N m⁻¹'], ['N/kg', 'N kg⁻¹'], ['N/C', 'N C⁻¹'], ['V/m', 'V m⁻¹'], ['g/cm³', 'g cm⁻³'], ['kg/m³', 'kg m⁻³'], ['W/m²', 'W m⁻²'], ['W/(m·K)', 'W m⁻¹ K⁻¹'], ['J/(kg·K)', 'J kg⁻¹ K⁻¹'], ['J/(g·°C)', 'J g⁻¹ °C⁻¹'], ['J/g', 'J g⁻¹'], ['J/kg', 'J kg⁻¹']];
const unit = (s) => s.split(/(\$\$[\s\S]*?\$\$|\$[^$]*\$)/).map((p, i) => (i % 2 ? p : UNITS.reduce((a, [u, v]) => a.replace(new RegExp(`(?<![A-Za-z)\\]}/·])${u.replace(/[()·\/°]/g, '\\$&')}(?![A-Za-z/²³·])`, 'g'), v), p))).join('');

const walk = (n, f, up = null, k = '') => { if (!n || typeof n.type !== 'string') return; f(n, up, k); for (const key in n) { const v = n[key]; if (Array.isArray(v)) v.forEach((x) => x && walk(x, f, n, key)); else if (v && typeof v === 'object' && typeof v.type === 'string') walk(v, f, n, key); } };
const names = (n) => { const s = new Set(); walk(n, (x, up, k) => { if (x.type === 'Identifier' && !(up?.type === 'MemberExpression' && k === 'property' && !up.computed) && !(up?.type === 'Property' && k === 'key' && !up.computed && !up.shorthand)) s.add(x.name); }); return s; };
const ids = (p) => { const s = []; walk(p, (x, up, k) => { if (x.type === 'Identifier' && !(up?.type === 'Property' && k === 'key' && !up.shorthand) && !(up?.type === 'AssignmentPattern' && k === 'right')) s.push(x.name); }); return s; };
/** 문자열과 템플릿의 글자만 고친다. 수 9.81은 코드에서도 9.8로 */
function text(src, node) {
  const E = []; walk(node, (x) => {
    if (x.type === 'Literal' && typeof x.value === 'number' && /^9\.81/.test(x.raw)) E.push([x.start, x.end, x.raw.replace('9.81', '9.8')]);
    else if (x.type === 'Literal' && typeof x.value === 'string') { const t = unit(x.raw).replace(/9\.81/g, '9.8'); if (t !== x.raw) E.push([x.start, x.end, t]); }
    else if (x.type === 'TemplateElement') { const r = src.slice(x.start, x.end), t = unit(r).replace(/9\.81/g, '9.8'); if (t !== r) E.push([x.start, x.end, t]); }
  });
  E.sort((a, b) => b[0] - a[0]); let s = src.slice(node.start, node.end); for (const [a, b, t] of E) s = s.slice(0, a - node.start) + t + s.slice(b - node.start); return FIX.reduce((a, [x, y]) => a.replaceAll(x, y), s);
}

/* 파일마다 무엇이 있는지 읽어 둔다 */
const files = {}; for (const f of readdirSync(`${L}/src/sims`)) {
  const src = readFileSync(`${L}/src/sims/${f}`, 'utf8'), cm = [], ast = parse(src, { ecmaVersion: 'latest', sourceType: 'module', onComment: cm }), F = { f, src, cm, imp: [], decl: [], el: [] }; files[f] = F;
  for (const n of ast.body) {
    if (n.type === 'ImportDeclaration') F.imp.push(n);
    else if (n.type === 'ExportDefaultDeclaration') { let a = n.declaration; if (a.type === 'Identifier') { const i = F.decl.findIndex((d) => d.ids[0] === a.name); a = F.decl.splice(i, 1)[0].d.declarations[0].init; } F.name = n.declaration.name; F.el = a.elements.map((e) => ({ n: e, id: e.properties.find((p) => p.key.name === 'id').value.value })); }
    else { const d = n.type === 'ExportNamedDeclaration' ? n.declaration : n; const parts = d.type === 'VariableDeclaration' ? d.declarations.flatMap((v) => ids(v.id)) : d.id ? [d.id.name] : []; let root = null; if (d.type === 'ExpressionStatement') { root = d.expression.left; while (root.object) root = root.object; root = root.name; } F.decl.push({ n, d, exp: d !== n, ids: parts, use: names(d), root }); }
  }
}
const need = Object.fromEntries(Object.keys(files).map((f) => [f, new Set()])), done = new Set();
function pull(f, name) { const F = files[f], key = f + ':' + name; if (done.has(key)) return; done.add(key); const d = F.decl.find((x) => x.ids.includes(name)); if (d) { need[f].add(d); d.use.forEach((u) => pull(f, u)); return; } const im = F.imp.find((i) => i.specifiers.some((s) => s.local.name === name)); if (im) { (im.used ||= new Set()).add(name); if (im.source.value.startsWith('./')) { const s = im.specifiers.find((s) => s.local.name === name); pull(im.source.value.slice(2), s.imported.name); } } }
for (const [f, F] of Object.entries(files)) for (const e of F.el) if (want.has(e.id)) names(e.n).forEach((u) => pull(f, u));

/* 계산 검사 가운데 옮긴 시뮬레이션만 쓰는 것 */
const tests = [], mods = new Set();
for (const tf of ['physics.test.mjs', 'physics2.test.mjs']) {
  const src = readFileSync(`${L}/test/${tf}`, 'utf8'), ast = parse(src, { ecmaVersion: 'latest', sourceType: 'module', allowAwaitOutsideFunction: true }), ns = {};
  for (const n of ast.body) if (n.type === 'ImportDeclaration' && n.source.value.includes('/sims/')) { const s = n.specifiers[0]; if (s.type === 'ImportNamespaceSpecifier') ns[s.local.name] = basename(n.source.value); }
  const seen = (b) => {
    if (b.type === 'ExpressionStatement' && b.expression.type === 'CallExpression' && b.expression.callee.name === 'G') return b.expression.arguments[1].body.body.forEach(seen);
    const used = names(b); if (!used.has('eq')) return; const sims = new Set(), refs = []; let bad = false;
    walk(b, (x) => { if (x.type === 'CallExpression' && x.callee.name === 'sim' && x.arguments[0]?.type === 'Literal') sims.add(x.arguments[0].value); if (x.type === 'MemberExpression' && x.object.name === 'BY') sims.add(x.property.value ?? x.property.name ?? '?'); if (x.type === 'MemberExpression' && ns[x.object.name] && !x.computed) refs.push([ns[x.object.name], x.property.name]); });
    if (['Photons2', 'spectrum', 'CON'].some((u) => used.has(u))) bad = true; // 옮기지 않은 것을 쓰는 검사
    for (const s of sims) if (!want.has(s)) bad = true;
    const viaSim = sims.size > 0, inUse = refs.every(([f, n]) => [...need[f]].some((d) => d.ids.includes(n)) || (viaSim && files[f].decl.some((d) => d.exp && d.ids.includes(n))));
    if (bad || !(viaSim || refs.length) || !inUse) return; refs.forEach(([f, n]) => { pull(f, n); mods.add(f); });
    let t = text(src, b); for (const [k, f] of Object.entries(ns)) t = t.replace(new RegExp(`\\b${k}\\.(?=[A-Za-z_])`, 'g'), (m, o) => (refs.some(([g]) => g === f) ? `${f.replace('.js', '')}.` : m)); tests.push(t);
  };
  ast.body.forEach(seen);
}

// ‘X.prototype.w = …’처럼 이미 옮긴 것에 덧붙이는 문장도 함께 옮긴다
for (const [f, F] of Object.entries(files)) for (const d of F.decl) if (d.root && [...need[f]].some((x) => x.ids.includes(d.root))) { need[f].add(d); d.use.forEach((u) => pull(f, u)); }

/* 쓰기 */
for (const d of ['sims', 'core']) { if (d === 'sims') rmSync(`${OUT}/${d}`, { recursive: true, force: true }); mkdirSync(`${OUT}/${d}`, { recursive: true }); }
const made = [];
for (const [f, F] of Object.entries(files)) {
  const els = F.el.filter((e) => want.has(e.id)); if (!els.length && !need[f].size) continue;
  const im = F.imp.map((i) => { const s = i.specifiers.filter((x) => i.used?.has(x.local.name)); return s.length ? `import { ${s.map((x) => (x.imported.name === x.local.name ? x.local.name : `${x.imported.name} as ${x.local.name}`)).join(', ')} } from '${i.source.value.replace('core/run.js', 'core/sound.js')}';` : ''; }).filter(Boolean);
  const lead = (n) => F.cm.filter((c) => c.type === 'Line' && c.end < n.start && /^\s*$/.test(F.src.slice(c.end, n.start)) && !c.used).map((c) => { c.used = 1; return `//${c.value}\n`; }).join('');
  const de = F.decl.filter((d) => need[f].has(d)).map((d) => lead(d.n) + text(F.src, d.n));
  writeFileSync(`${OUT}/sims/${f}`, `${[...im, ...de].join('\n')}\n${F.name ? `const ${F.name} =` : 'export default'} [\n${els.map((e) => lead(e.n) + text(F.src, e.n) + ',\n').join('')}];\n${F.name ? `export default ${F.name};\n` : ''}`); made.push([f, els.map((e) => e.id)]);
}
writeFileSync(`${OUT}/core/util.js`, readFileSync(`${L}/src/core/util.js`, 'utf8'));
writeFileSync(`${OUT}/ib.js`, unit(readFileSync(`${L}/src/data/ib.js`, 'utf8')).replace(/9\.81/g, '9.8'));
writeFileSync(`${OUT}/ids.js`, `// 이 앱에 들어 있는 시뮬레이션의 이름. 큰 묶음을 받기 전에 링크를 정할 때 쓴다\nexport const IDS = new Set(${JSON.stringify([...want])});\n`);
const F0 = made.filter((m) => m[1].length).map((m) => m[0]);
writeFileSync(`${OUT}/all.js`, `// tools/ladder.mjs가 만든다\n${F0.map((f) => `import ${f.slice(0, 3)} from './sims/${f}';`).join('\n')}\nimport { IB } from './ib.js';\nconst ALL = [${F0.map((f) => '...' + f.slice(0, 3)).join(', ')}];\nexport const BY = Object.fromEntries(ALL.map((c) => [c.id, c]));\nexport const TOPICS = Object.fromEntries(IB.flatMap((u) => u.t.map((t) => [t.c, t])));\n/** 소단원의 시뮬레이션: 연결된 것 다음에 요약이 가리키는 것 */\nexport const inTopic = (code) => { const t = TOPICS[code]; if (!t) return []; const L = ALL.filter((c) => c.ib?.includes(code)), ref = t.i.map((i) => i[2]).filter(Boolean).map((i) => BY[i]); return [...new Set([...L.sort((a, b) => a.lv - b.lv), ...ref])]; };\nexport const CON = [...new Set(Object.keys(TOPICS).flatMap(inTopic))];\n/** 시뮬레이션이 속한 소단원 */\nexport const codes = (c) => c.ib?.length ? c.ib : Object.keys(TOPICS).filter((k) => TOPICS[k].i.some((i) => i[2] === c.id));\nexport { IB };\n`);
const vn = (f) => f.replace('.js', '');
writeFileSync('test/lab.test.mjs', `// 물리 사다리에서 옮긴 시뮬레이션의 계산을 해석해, 보존량, 알려진 값과 비교한다. tools/ladder.mjs가 만든다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BY } from '../src/lab/all.js';
import * as U from '../src/lab/core/util.js';
import { defaults } from '../src/lab/core/params.js';
${[...mods].sort().map((f) => `import * as ${vn(f)} from '../src/lab/sims/${f}';`).join('\n')}
const { PI, TAU, DEG, sin, cos, tan, floor, acos, atan2, sqrt, abs, exp, log, hypot, sinh, tanh, rk4, range, max, min, sum, mod } = U; let n = 0;
const eq = (name, a, b, tol) => test(name, () => { n++; const e = abs(b) > 1e-12 ? abs(a - b) / abs(b) : abs(a - b); assert.ok(e <= tol, \`\${a}, 기준 \${b}, 허용 \${tol}\`); });
const api = { stop() { api.st = 1; }, play() {}, reset() {}, touch() {}, set() {} }, sim = (id, p = {}) => { const s = BY[id].sim, P = { ...defaults(s), ...p }, st = s.init ? s.init(P) : {}; st.t = 0; return [s, P, st]; }, run = (s, P, st, k, dt = 1 / 60) => { api.st = 0; for (let i = 0; i < k && !api.st; i++) { s.step(st, P, dt, api); st.t += dt; } return st; };
${tests.join('\n')}
`);
const has = made.flatMap((m) => m[1]); console.log('시뮬레이션', has.length, '검사 묶음', tests.length, '빠진 것', [...want].filter((x) => !has.includes(x)));
