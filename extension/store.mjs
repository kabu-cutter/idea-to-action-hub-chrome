const KEY='ideaHubChromeTestFiles';
export const isText=p=>/\.(md|txt)$/i.test(p);
export const isImage=p=>/\.(png|jpe?g|gif|webp)$/i.test(p);
export const validPath=p=>typeof p==='string' && !p.includes('\\') && p.split('/').every(s=>s!=='.'&&s!=='..'&&s.length>0) && (/^(TASKS|LOG|GOALS)\.md$/.test(p)||(/^(notes|img)\/[^/]+$/.test(p)&&(p.startsWith('notes/')?isText(p):isImage(p))));
export const equal=(a,b)=>a===b;
export class DemoStore {
  constructor(storage,seed){this.storage=storage;this.seed=seed}
  async all(){let x=(await this.storage.get(KEY))[KEY];if(!x){x={...this.seed};await this.storage.set({[KEY]:x})}return x}
  async list(){return Object.keys(await this.all()).filter(validPath).sort()}
  async read(p){if(!validPath(p))throw Error('無効なパス');const all=await this.all();return all[p]??null}
  async trash(p){if(!validPath(p)||!/^(notes|img)\//.test(p))throw Error('削除対象が不正です');const all=await this.all();if(!Object.hasOwn(all,p))throw Error('ファイルがありません');const key='ideaHubChromeTrash',trash=(await this.storage.get(key))[key]??[];trash.push({path:p,data:all[p],date:new Date().toISOString()});delete all[p];await this.storage.set({[KEY]:all,[key]:trash})}
  async write(p,data,expected){if(!validPath(p))throw Error('無効なパス');const all=await this.all();if((all[p]??null)!==expected)throw Error('別の編集が検出されました。保存を中止しました。');all[p]=data;await this.storage.set({[KEY]:all})}
}
export class FolderStore{
  constructor(handle){this.root=handle}
  async list(){const res=[];for(const p of ['TASKS.md','LOG.md','GOALS.md']){try{await this.root.getFileHandle(p);res.push(p)}catch(e){if(e.name!=='NotFoundError')throw e}}for(const dir of ['notes','img']){try{const d=await this.root.getDirectoryHandle(dir);for await(const [name,h] of d.entries()){const p=dir+'/'+name;if(h.kind==='file'&&validPath(p))res.push(p)}}catch(e){if(e.name!=='NotFoundError')throw e}}return res.sort()}
  async handle(p,create=false){if(!validPath(p))throw Error('無効なパス');const parts=p.split('/');const name=parts.pop();const dir=parts.length?await this.root.getDirectoryHandle(parts[0],{create}):this.root;return dir.getFileHandle(name,{create})}
  async read(p){try{const f=await(await this.handle(p)).getFile();if(isText(p))return f.text();return new Promise((resolve,reject)=>{const rd=new FileReader();rd.onload=()=>resolve(rd.result);rd.onerror=reject;rd.readAsDataURL(f)})}catch(e){if(e.name==='NotFoundError')return null;throw e}}
  async trash(p){if(!validPath(p)||!/^(notes|img)\//.test(p))throw Error('削除対象が不正です');const [kind,name]=p.split('/'),source=await this.root.getDirectoryHandle(kind),handle=await source.getFileHandle(name),file=await handle.getFile();const trash=await this.root.getDirectoryHandle('.idea-hub-trash',{create:true}),batch=await trash.getDirectoryHandle(crypto.randomUUID(),{create:true}),folder=await batch.getDirectoryHandle(kind,{create:true}),copy=await folder.getFileHandle(name,{create:true}),stream=await copy.createWritable();try{await stream.write(file);await stream.close()}catch(e){await stream.abort().catch(()=>{});throw e}const same=async f=>{if(f.size!==file.size)return false;const a=new Uint8Array(await f.arrayBuffer()),b=new Uint8Array(await file.arrayBuffer());return a.every((v,i)=>v===b[i])};if(!await same(await copy.getFile()))throw Error('退避コピーの検証に失敗しました');const latest=await source.getFileHandle(name);if(!await handle.isSameEntry(latest)||!await same(await latest.getFile()))throw Error('ファイルが変更されたため削除を中止しました');await source.removeEntry(name)}
  async write(p,data,expected){if(await this.read(p)!==expected)throw Error('別の編集が検出されました。保存を中止しました。');const handle=await this.handle(p,true);const stream=await handle.createWritable();try{await stream.write(isText(p)?data:await(await fetch(data)).blob());await stream.close()}catch(e){await stream.abort().catch(()=>{});throw e}}
}
