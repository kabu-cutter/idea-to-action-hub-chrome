import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('public package contains no personal OAuth client or fixed key',()=>{
 const manifest=JSON.parse(fs.readFileSync(new URL('../extension/manifest.json',import.meta.url),'utf8'));
 assert.equal(manifest.version,'0.0.30');
 assert.equal(manifest.oauth2,undefined);
 assert.equal(manifest.key,undefined);
 assert.deepEqual(manifest.permissions,['storage','identity']);
 assert.deepEqual(manifest.host_permissions,['https://www.googleapis.com/*']);
 const readme=fs.readFileSync(new URL('../README.md',import.meta.url),'utf8');
 assert.match(readme,/YOUR_CLIENT_ID\.apps\.googleusercontent\.com/);
 assert.match(readme,/AIにインストールを手伝ってもらう/);
});

test('unconfigured OAuth never requests a token or stores an account fingerprint',async()=>{
 class E{constructor(){this.children=[];this.value='';this.textContent='';this.hidden=false;this.dataset={};this.selectionStart=0;this.classList={toggle(){}}}append(...args){for(const a of args)this.children.push(...(a.fragment?a.children:[a]))}replaceChildren(...args){this.children=[];this.append(...args)}addEventListener(){}setAttribute(){}removeAttribute(){}focus(){}setSelectionRange(a,b){this.selectionStart=a;this.selectionEnd=b}}
 const els=new Map(),by=id=>{if(!els.has(id))els.set(id,new E());return els.get(id)};
 const state={ideaHubChromeTestFiles:{'TASKS.md':'- [ ] test','LOG.md':'# LOG','GOALS.md':'# GOALS'}};
 let tokenCalls=0;
 globalThis.document={getElementById:by,createElement:()=>new E(),createDocumentFragment:()=>Object.assign(new E(),{fragment:true}),addEventListener(){}};
 globalThis.window={addEventListener(){}};
 globalThis.chrome={runtime:{getManifest:()=>({version:'0.0.30'})},identity:{getAuthToken(){tokenCalls++;throw Error('must not request token')}},storage:{local:{async get(k){return {[k]:structuredClone(state[k])}},async set(o){Object.assign(state,structuredClone(o))}}}};
 by('collectionPane').hidden=true;
 await import('../extension/app.mjs');await new Promise(r=>setTimeout(r,30));
 by('driveExpected').value='person@example.com';await by('driveConnect').onclick();
 assert.equal(tokenCalls,0);assert.equal(by('driveExpected').value,'');
 assert.equal(state.ideaHubDriveAccountFingerprint,undefined);
 assert.match(by('status').textContent,/Drive連携は未設定/);
 assert.ok(!by('status').textContent.includes('person@example.com'));
});
