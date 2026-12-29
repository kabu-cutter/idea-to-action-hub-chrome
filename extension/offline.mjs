import {validPath,isImage} from './store.mjs';
const DB='ideaHubOfflineTestV1', KEY='workspace', LIMIT=24*1024*1024;
const clone=x=>structuredClone(x);
const pending=s=>Object.keys(s?.files??{}).filter(p=>s.files[p].base!==s.files[p].data);
export const pendingPaths=pending;
function validate(s){let bytes=0;for(const [p,f] of Object.entries(s.files)){if(!validPath(p)||typeof f.data!=='string'||(f.base!==null&&typeof f.base!=='string'))throw Error('作業コピーが不正です');bytes+=2*(f.data.length+(f.base===f.data?0:(f.base?.length??0)));}if(bytes>LIMIT)throw Error('テスト用作業コピーの容量上限です。変更は保存されていません。');return s}
export class OfflineRepository{
  async db(){if(this.handle)return this.handle;return this.handle=await new Promise((res,rej)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('state');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(Error('端末の作業コピーを開けません'));r.onblocked=()=>rej(Error('別の画面を閉じてください'))})}
  async load(){const db=await this.db();return new Promise((res,rej)=>{const t=db.transaction('state','readonly'),r=t.objectStore('state').get(KEY);r.onsuccess=()=>res(r.result??null);r.onerror=()=>rej(Error('作業コピー読込失敗'))})}
  async commit(expected,s){validate(s);const db=await this.db();return new Promise((res,rej)=>{let error;const t=db.transaction('state','readwrite'),os=t.objectStore('state'),r=os.get(KEY);r.onsuccess=()=>{const actual=r.result?.rev??0;if(actual!==expected){error=Error('別の画面で変更されました。再読込してください。');t.abort();return}os.put({...s,rev:expected+1},KEY)};t.oncomplete=()=>res();t.onabort=()=>rej(error??Error('端末への保存失敗。空き容量を確認してください'));t.onerror=()=>rej(error??Error('端末への保存失敗'))})}
}
export class OfflineStore{
  constructor(repo){this.repo=repo}
  async state(){const s=await this.repo.load();if(!s)throw Error('外出前にオンラインで作業コピーを準備してください');return s}
  async list(){return Object.keys((await this.state()).files).filter(validPath).sort()}
  async read(p){if(!validPath(p))throw Error('無効なパス');return (await this.state()).files[p]?.data??null}
  async write(p,data,expected){if(!validPath(p))throw Error('無効なパス');const s=clone(await this.state()),f=s.files[p];if((f?.data??null)!==expected)throw Error('別の編集が検出されました。保存中止。');if(f&&isImage(p))throw Error('既存画像の上書きはできません');s.files[p]={base:f?f.base:null,data};await this.repo.commit(s.rev,s)}
}
export async function snapshot(remote){const files={};for(const p of await remote.list()){if(!validPath(p))continue;const data=await remote.read(p);if(data===null)throw Error('Driveのファイル一覧が変わりました。準備を再実行してください');files[p]={base:data,data}}if(!files['TASKS.md'])throw Error('TASKS.mdがありません');return validate({rev:0,account:remote.expected,rootId:remote.root.id,files,preparedAt:new Date().toISOString()})}
export async function prepare(repo,remote){const old=await repo.load();if(old&&pending(old).length)throw Error('未同期の変更があります。先に同期してください。');const s=await snapshot(remote);await repo.commit(old?.rev??0,s);return s}
export async function sync(repo,remote){const s=await repo.load();if(!s)throw Error('作業コピーがありません');if(remote.expected!==s.account||remote.root.id!==s.rootId)throw Error('作業コピーとDriveの接続先が一致しません');const changes=pending(s).sort((a,b)=>(a==="TASKS.md"?-2:a==="LOG.md"?-1:0)-(b==="TASKS.md"?-2:b==="LOG.md"?-1:0)),conflicts=[],already=new Set();for(const p of changes){const actual=await remote.read(p),f=s.files[p];if(actual===f.data)already.add(p);else if(actual!==f.base)conflicts.push(p)}if(conflicts.length)throw Error('競合：'+conflicts.join('、')+'。Driveは変更せず、端末の編集を保持しています。');for(const p of changes){if(already.has(p))continue;const f=s.files[p];await remote.write(p,f.data,f.base);if(await remote.read(p)!==f.data)throw Error('同期の確認に失敗しました。端末の編集は保持しています。')}const latest=await snapshot(remote);for(const p of changes){if(latest.files[p]?.data!==s.files[p].data)throw Error('同期中にDriveの変更を検出。端末の編集は保持しています。')}await repo.commit(s.rev,latest);return {count:changes.length}}