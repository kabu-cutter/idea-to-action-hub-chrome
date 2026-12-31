import {test} from 'node:test';import assert from 'node:assert/strict';
test('app delegates date and category jumps, updates outline after edit, leaves text untouched',async()=>{
 class E{constructor(){this.children=[];this.value='';this.textContent='';this.hidden=false;this.dataset={};this.selectionStart=0;this.attrs={};this.classList={toggle(){}}}append(...args){for(const a of args)this.children.push(...(a.fragment?a.children:[a]))}replaceChildren(...args){this.children=[];this.append(...args)}addEventListener(n,f){this['on_'+n]=f}setAttribute(k,v){this.attrs[k]=v}removeAttribute(){}focus(){}setSelectionRange(a,b){this.selectionStart=a;this.selectionEnd=b}}
 const els=new Map(),by=id=>{if(!els.has(id))els.set(id,new E());return els.get(id)};
 const text='# TASKS\n## 2026-12-30 (水) 今日の作業\n### 仕事\n- [ ] 電話\n## 2026-12-29 (火) 今日の作業\n### 趣味';
 const state={ideaHubChromeTestFiles:{'TASKS.md':text,'LOG.md':'# LOG','GOALS.md':'# GOALS'}};
 globalThis.document={getElementById:by,createElement:()=>new E(),createDocumentFragment:()=>Object.assign(new E(),{fragment:true}),addEventListener(){}};
 let pageScrolled=0;globalThis.window={addEventListener(){},scrollTo(o){assert.equal(o.top,0);pageScrolled++}};
 globalThis.chrome={storage:{local:{async get(k){return {[k]:structuredClone(state[k])}},async set(o){Object.assign(state,structuredClone(o))}}}};
 by('collectionPane').hidden=true;by('detailBack').hidden=true;
 await import('../extension/app.mjs');await new Promise(r=>setTimeout(r,40));assert.equal(pageScrolled,1);pageScrolled=0;
 const root=by('outline'),ed=by('editor');assert.equal(root.children.length,4);let group=root.children[1];group.children[0].onclick();assert.equal(group.children[1].hidden,false);group.children[1].children[1].onclick();assert.equal(ed.selectionStart,text.indexOf('## 2026-12-29'));assert.equal(pageScrolled,1);
 root.children[2].onclick();assert.equal(ed.selectionStart,text.indexOf('### 仕事'));assert.equal(pageScrolled,2);assert.equal(ed.value,text);assert.equal(state.ideaHubChromeTestFiles['TASKS.md'],text);
 ed.value+='\n## 2026-12-31 (木) 今日の作業';ed.on_input();group=root.children[1];assert.equal(group.children[0].textContent,'📅 日付一覧（3）');group.children[0].onclick();assert.match(group.children[1].children[0].textContent,/^2026-12-31/);assert.equal(state.ideaHubChromeTestFiles['TASKS.md'],text);
});