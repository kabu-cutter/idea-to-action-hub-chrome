import {test} from 'node:test';import assert from 'node:assert/strict';import {outlineEntries,renderOutline} from '../extension/outline.mjs';
test('日付見出しを新しい順にまとめ、通常の見出しと正確なオフセットを維持する',()=>{
 const s='# TASKS\r\n## 2026-12-29 (火) 今日の作業\r\n### 仕事\r\n## 2027-01-01 (金) 今日の作業\r\n#### 私用\r\n## 2026/12/30 作業ログ\r\n## 2026年12月31日 作業ログ\r\n## 2026-02-30 誤った日付\r\n## 2027年1月のゴール';
 const o=outlineEntries(s);
 assert.deepEqual(o.categories.map(x=>x.title),['TASKS','仕事','私用','2026-02-30 誤った日付','2027年1月のゴール']);
 assert.deepEqual(o.dates.map(x=>x.dateKey),[20270101,20261231,20261230,20261229]);
 for(const e of [...o.dates,...o.categories])assert.equal(s.slice(e.offset).split(/\r?\n/)[0].replace(/^#+ /,''),e.title);
 assert.equal(o.firstDate,1);
});
test('日付0件や重複日も正確に扱う',()=>{
 assert.equal(outlineEntries('# TASKS\n### 仕事').firstDate,-1);
 const s='## 2026-12-29 (火) A\n## 2026-12-29 (火) B';const o=outlineEntries(s);
 assert.equal(o.dates.length,2);assert.equal(o.dates[1].offset,s.indexOf('## 2026-12-29 (火) B'));
});
test('日付一覧ボタンは1つ、開閉とジャンプができる。通常のタグも同様にジャンプする',()=>{
 class E{constructor(){this.children=[];this.attrs={};this.hidden=false;}append(...children){for(const child of children)this.children.push(...(child.fragment?child.children:[child]));}replaceChildren(...children){this.children=[];this.append(...children)}setAttribute(k,v){this.attrs[k]=v}}
 const doc={createElement:()=>new E(),createDocumentFragment:()=>Object.assign(new E(),{fragment:true})},root=new E(),jumps=[];
 const s='# TASKS\n## 2026-12-29 (火) 今日の作業\n### 仕事\n## 2026-12-30 (水) 今日の作業\n### 生活';
 renderOutline(root,s,n=>jumps.push(n),doc);assert.equal(root.children.length,4);
 const group=root.children[1],toggle=group.children[0],list=group.children[1];
 assert.equal(toggle.textContent,'📅 日付一覧（2）');assert.equal(list.hidden,true);
 toggle.onclick();assert.equal(list.hidden,false);assert.equal(toggle.attrs['aria-expanded'],'true');assert.ok(list.children[0].textContent.startsWith('2026-12-30'));
 list.children[0].onclick();assert.equal(list.hidden,true);assert.equal(jumps[0],s.indexOf('## 2026-12-30'));
 root.children[2].onclick();assert.equal(jumps[1],s.indexOf('### 仕事'));
 toggle.onclick();toggle.onclick();assert.equal(list.hidden,true);
 renderOutline(root,'# TASKS',()=>{},doc);assert.equal(root.children.length,1);
});
test('365日分のボタンは1個だけ常時表示し、全日付に移動可能',()=>{
 const days=Array.from({length:365},(_,i)=>{const d=new Date(Date.UTC(2026,0,i+1));return '## '+d.toISOString().slice(0,10)+' 今日の作業'}).join('\n');
 const o=outlineEntries('# TASKS\n'+days);assert.equal(o.categories.length,1);assert.equal(o.dates.length,365);assert.equal(o.dates[0].dateKey,20261231);
});
