import {test} from 'node:test';import assert from 'node:assert/strict';
test('existing Ctrl+S shortcut saves text in Idea Hub rather than browser page',async()=>{
class E{constructor(){this.children=[];this.value='';this.textContent='';this.hidden=false;this.dataset={};this.selectionStart=0;this.classList={toggle(){}}}append(...args){for(let a of args)this.children.push(...(a.fragment?a.children:[a]))}replaceChildren(...args){this.children=[];this.append(...args)}addEventListener(n,f){this['on_'+n]=f}setAttribute(){}removeAttribute(){}focus(){}setSelectionRange(a,b){this.selectionStart=a;this.selectionEnd=b}}
const els=new Map(),by=id=>{if(!els.has(id))els.set(id,new E());return els.get(id)},handlers={};
const state={ideaHubChromeTestFiles:{'TASKS.md':'# TASKS\n- [ ] テスト','LOG.md':'log','GOALS.md':'goals'}};
globalThis.document={getElementById:by,createElement:()=>new E(),createDocumentFragment:()=>Object.assign(new E(),{fragment:true}),addEventListener(n,f){handlers[n]=f}};
globalThis.window={addEventListener(){}};globalThis.chrome={storage:{local:{async get(k){return {[k]:structuredClone(state[k])}},async set(o){Object.assign(state,structuredClone(o))}}}};
by('collectionPane').hidden=true;by('detailBack').hidden=true;await import('../extension/app.mjs');await new Promise(r=>setTimeout(r,30));
by('editor').value+='\n- [ ] ショートキー保存テスト';let prevented=false;handlers.keydown({ctrlKey:true,key:'s',preventDefault(){prevented=true}});for(let i=0;i<30&&by('dirty').textContent!=='保存済み';i++)await new Promise(r=>setTimeout(r,10));
assert.equal(prevented,true);assert.ok(state.ideaHubChromeTestFiles['TASKS.md'].endsWith('ショートキー保存テスト'));assert.equal(by('dirty').textContent,'保存済み');
await by('files').children.find(b=>b.textContent==='GOALS.md').onclick();
assert.equal(by('goalEdit').textContent,'編集モード');let togglePrevented=false;
await handlers.keydown({key:'Enter',shiftKey:true,preventDefault(){togglePrevented=true}});
assert.equal(togglePrevented,true);assert.equal(by('goalEdit').textContent,'表示モード');
const field=by('goalCards').children.find(x=>x.className?.includes('goal-year goal-selected')).children[2];field.value='改行はそのまま';field.on_input();
await handlers.keydown({key:'Enter',target:field,preventDefault(){assert.fail('plain Enter intercepted')}});
assert.equal(by('goalEdit').textContent,'表示モード');
await handlers.keydown({key:'Enter',shiftKey:true,isComposing:true,target:field,preventDefault(){assert.fail('IME intercepted')}});
assert.equal(by('goalEdit').textContent,'表示モード');
await handlers.keydown({key:'Enter',shiftKey:true,target:field,preventDefault(){}});
assert.equal(by('goalEdit').textContent,'編集モード');assert.ok(by('editor').value.includes('改行はそのまま'));
await by('goalRaw').onclick();await handlers.keydown({key:'Enter',shiftKey:true,preventDefault(){assert.fail('raw markdown intercepted')}});assert.equal(by('editor').hidden,false);

});