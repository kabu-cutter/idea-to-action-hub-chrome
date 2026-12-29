// Access is limited to the explicitly selected directory. Never replace an existing main file.
export async function prepareLocalFolder(store,approve){
  const defaults={'TASKS.md':'# TASKS\n\n','LOG.md':'# LOG\n\n','GOALS.md':'# GOALS\n\n'};
  const existing=await store.list(),missing=Object.keys(defaults).filter(p=>!existing.includes(p));
  if(missing.length&&!await approve(missing))return false;
  for(const p of missing)await store.write(p,defaults[p],null);
  return true;
}
const NAME='.idea-hub-completion-journal.json',FORMAT='idea-hub-local-completion-v1';
export class LocalFolderJournal{
  constructor(root){this.root=root;this.key='idea-hub-local-completion:'+root.name}
  async read(){
    let h;try{h=await this.root.getFileHandle(NAME)}catch(e){if(e.name==='NotFoundError')return null;throw e}
    let value;try{value=JSON.parse(await(await h.getFile()).text())}catch{throw Error('ローカル完了ログの管理ファイルを確認してください')}
    if(!value||value.format!==FORMAT||!Object.hasOwn(value,'record'))throw Error('同名の管理ファイルが存在するため上書きしません');
    if(value.record!==null){const r=value.record;if(!r||!['prepared','committed'].includes(r.phase)||!Array.isArray(r.entries)||typeof r.before!=='string'||typeof r.after!=='string'||typeof r.date!=='string'||typeof r.time!=='string'||r.entries.some(e=>typeof e.title!=='string'||!/^[0-9a-f-]{36}$/.test(e.id)))throw Error('ローカル完了ログの管理ファイルを確認してください')}
    return value;
  }
  async get(){return (await this.read())?.record??null}
  async put(record){await this.read();const h=await this.root.getFileHandle(NAME,{create:true}),s=await h.createWritable();try{await s.write(JSON.stringify({format:FORMAT,record}));await s.close()}catch(e){await s.abort().catch(()=>{});throw e}}
  async clear(){await this.put(null)}
}
