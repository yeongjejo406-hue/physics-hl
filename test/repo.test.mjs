// 공개 저장소에 교과서 내용이 섞이지 않았는지 지킨다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { md, inl, esc } from '../src/text.js';

const walk = (d) => readdirSync(d).flatMap((f) => (['node_modules', '.git', 'dist'].includes(f) ? [] : statSync(`${d}/${f}`).isDirectory() ? walk(`${d}/${f}`) : [`${d}/${f}`]));
const files = walk('.');
test('저장소에는 이미지, PDF, 자료 JSON이 없다', () => assert.deepEqual(files.filter((f) => /\.(webp|png|jpe?g|pdf|gif|tiff?)$/i.test(f) || (/\.json$/.test(f) && !['./package.json', './package-lock.json', './src/config.json'].includes(f))), []));
test('비밀 키가 없다', () => { for (const f of files) assert.doesNotMatch(readFileSync(f, 'utf8'), /sb_secret_[A-Za-z0-9]|eyJhbGciOi[A-Za-z0-9_-]{20}/, f); });
test('글은 HTML로 해석되지 않는다', () => { assert.equal(esc('<img onerror="x">'), '&lt;img onerror=&quot;x&quot;&gt;'); assert.match(inl('**굵게** <b>'), /<b>굵게<\/b> &lt;b&gt;/); });
test('목록 안의 식은 목록을 끊지 않는다', () => { const h = md('1. 가\n$$x=1$$\n2. 나'); assert.equal((h.match(/<ol>/g) || []).length, 1); assert.equal((h.match(/<li>/g) || []).length, 2); });
test('표', () => assert.match(md('| 가 | 나 |\n| 1 | 2 |'), /<th scope="col">가<\/th>[\s\S]*<td>2<\/td>/));
