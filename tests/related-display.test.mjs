import {test} from 'node:test';import assert from 'node:assert/strict';
import {relatedTaskLine,taskLinks,taskLineAt,relatedButtonLabel,taskDisplayRows} from '../extension/collection.mjs';
import fs from 'node:fs';
test('related note remains available on task detail and related-link row; other tasks and headings stay separate',()=>{
 const s=['### category','- [ ] first','- [ ] second','  detail','  ','  関連メモ: [sample.txt](notes/sample.txt)','##### heading','- [ ] third'].join('\n');
 for(const key of ['second','detail','関連メモ','sample.txt'])assert.deepEqual(taskLinks(s,s.indexOf(key)),['notes/sample.txt']);
 assert.equal(relatedTaskLine(s,s.indexOf('detail')),2);
 assert.equal(taskLineAt(s,s.indexOf('detail')),null);
 for(const key of ['first','heading','third'])assert.deepEqual(taskLinks(s,s.indexOf(key)),[]);
});
test('CRLF and nested task boundaries keep links with their own task',()=>{
 const s=['- [ ] parent','  - [ ] child','    関連メモ: [child](notes/child.txt)','- [ ] next','  関連メモ: [next](notes/next.txt)'].join('\r\n');
 assert.deepEqual(taskLinks(s,s.indexOf('[child]')),['notes/child.txt']);
 assert.deepEqual(taskLinks(s,s.indexOf('[next]')),['notes/next.txt']);
 assert.deepEqual(taskLinks(s,s.indexOf('parent')),[]);
});
test('emoji shortens display but preserves real name and extension',()=>{
 const p='notes/'+ '長いメモファイル名'.repeat(5)+'.txt';
 const label=relatedButtonLabel(p);
 assert.ok(label.startsWith('📝 '));assert.ok(label.endsWith('….txt'));assert.ok(Array.from(label).length<30);
 assert.equal(relatedButtonLabel('notes/メモ.txt'),'📝 メモ.txt');
 assert.equal(relatedButtonLabel('img/test.png'),'🖼️ test.png');
});
test('related area appears before textarea and is only present once',()=>{
 const html=fs.readFileSync(new URL('../extension/index.html',import.meta.url),'utf8');
 assert.ok(html.indexOf('id="relatedBar"')<html.indexOf('id="editor"'));assert.equal((html.match(/id="relatedLinks"/g)||[]).length,1);
});
test('one add entry point and bundled visual icons, independent of emoji fonts',()=>{
 const html=fs.readFileSync(new URL('../extension/index.html',import.meta.url),'utf8');
 assert.equal((html.match(/id="relatedAdd"/g)||[]).length,1);
 for(const name of ['note','image'])assert.match(fs.readFileSync(new URL('../extension/icons/'+name+'.svg',import.meta.url),'utf8'),/<svg.+viewBox="0 0 32 32"/);
});

test('all related paths project to one short link row while Markdown and exact offsets remain unchanged',()=>{
 const s='# TASKS\r\n- [ ] first\r\n  関連メモ: [長い名前](notes/%E3%83%A1%E3%83%A2.txt)\r\n- [ ] second\r\n  資料: [image](img/photo.png)\r\n';
 const rows=taskDisplayRows(s);assert.equal(rows.filter(x=>x.related).length,2);
 assert.deepEqual(rows.filter(x=>x.related).map(x=>x.related),['notes/メモ.txt','img/photo.png']);
 for(const row of rows)assert.equal(s.slice(row.start,row.end),row.line);
 assert.equal(rows[3].line,'- [ ] second');
});
