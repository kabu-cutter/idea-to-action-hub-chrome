import {validPath,isText} from './store.mjs';
import {taskDisplayRows} from './collection.mjs';
export const manageable=p=>validPath(p)&&/^(notes|img)\//.test(p);
export function references(text,p){
 if(typeof text!=='string')return false;
 const target=p.split('/').map(encodeURIComponent).join('/');
 return taskDisplayRows(text).some(r=>r.related===p)||text.includes(p)||text.includes(target)||text.includes(target.replace(/[()]/g,c=>c==='('? '%28':'%29'))||text.includes(encodeURIComponent(p));
}
export async function inventory(store){
 const paths=await store.list(),texts=[];
 for(const p of paths.filter(isText)){const t=await store.read(p);if(t===null)throw Error('ファイル一覧が変わりました。再度開いてください。');texts.push([p,t]);}
 return paths.filter(manageable).map(path=>({path,refs:texts.filter(([p,t])=>p!==path&&references(t,path)).map(([p])=>p)}));
}
export async function trashSelected(store,paths){
 if(!paths.length||paths.some(p=>!manageable(p))||new Set(paths).size!==paths.length)throw Error('削除対象が不正です');
 if(typeof store.trash!=='function')throw Error('オフライン中は削除できません');
 const check=async ps=>{const rows=await inventory(store);if(ps.some(p=>!rows.some(r=>r.path===p&&!r.refs.length)))throw Error('関連リンクまたはファイルの変更を検出。削除中止。')};
 await check(paths);const completed=[],failed=[];
 for(const p of paths){try{await check([p]);await store.trash(p);completed.push(p)}catch(e){failed.push({path:p,error:e.message});break}}
 return {completed,failed};
}