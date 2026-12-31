import {test} from 'node:test';import assert from 'node:assert/strict';
test('今日の開始: 新規・既存、短いリンク表示と編集の両方でカーソルと内外スクロールを先頭に戻す',async()=>{
 class E{constructor(){this.children=[];this.value='';this.textContent='';this.hidden=false;this.dataset={};this.selectionStart=0;this.scrollTop=0;this.scrollLeft=0;this.attrs={};this.classList={toggle(){}}}append(...xs){for(const a of xs)this.children.push(...(a.fragment?a.children:[a]))}replaceChildren(...xs){this.children=[];this.append(...xs)}addEventListener(n,f){this['on_'+n]=f}setAttribute(k,v){this.attrs[k]=v}removeAttribute(){}focus(){focused=this}setSelectionRange(a,b){this.selectionStart=a;this.selectionEnd=b}}
 let focused=null,page=0;const els=new Map(),by=id=>{if(!els.has(id))els.set(id,new E());return els.get(id)};
 const old='# TASKS\n\n## 2026-12-31 (木) 今日の作業\n### 今日やる\n- [ ] 持ち越す\n'+Array.from({length:40},(_,i)=>'- [ ] old '+i).join('\n');
 const state={ideaHubChromeTestFiles:{'TASKS.md':old,'LOG.md':'# LOG','GOALS.md':'# GOALS'}};
 globalThis.document={getElementById:by,createElement:()=>new E(),createDocumentFragment:()=>Object.assign(new E(),{fragment:true}),addEventListener(){}};
 globalThis.window={addEventListener(){},scrollTo(o){page=o.top}};globalThis.chrome={storage:{local:{async get(k){return {[k]:structuredClone(state[k])}},async set(o){Object.assign(state,structuredClone(o))}}}};
 by('collectionPane').hidden=true;await import('../extension/app.mjs');await new Promise(r=>setTimeout(r,30));
 const ed=by('editor'),panel=by('taskPreview');
 const dirtyPosition=()=>{ed.setSelectionRange(ed.value.length,ed.value.length);ed.scrollTop=500;ed.scrollLeft=30;panel.scrollTop=500;page=800};
 const checkTop=()=>{assert.equal(ed.selectionStart,0);assert.equal(ed.selectionEnd,0);assert.equal(ed.scrollTop,0);assert.equal(ed.scrollLeft,0);assert.equal(panel.scrollTop,0);assert.equal(page,0);assert.equal(focused,ed.hidden?panel.children[0]:ed)};
 dirtyPosition();await by('today').onclick();checkTop();const result=ed.value;assert.ok(result.includes('持ち越す'));assert.notEqual(result,old);assert.equal(state.ideaHubChromeTestFiles['TASKS.md'],old);
 dirtyPosition();await by('today').onclick();checkTop();assert.equal(ed.value,result);
 await by('taskModeToggle').onclick();dirtyPosition();await by('today').onclick();checkTop();assert.equal(ed.value,result);
 globalThis.prompt=()=> 'new task';dirtyPosition();await by('addtask').onclick();checkTop();assert.ok(ed.value.includes('new task'));
});