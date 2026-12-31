import core from './core/markdown.mjs';
import {validPath} from './store.mjs';
export function collectionPaths(paths,kind){if(!['notes','img'].includes(kind))throw Error('不明な一覧');return [...new Set(paths.filter(p=>validPath(p)&&p.startsWith(kind+'/')))].sort((a,b)=>a.localeCompare(b,'ja'))}
export function taskLineAt(text,cursor){const n=text.slice(0,Math.max(0,Math.min(cursor,text.length))).split(/\r\n|\r|\n/).length-1;return core.parseTask(text.split(/\r\n|\r|\n/)[n])?n:null}
export function taskLink(text,line,p){if(!validPath(p)||!(/^(notes|img)\//.test(p)))throw Error('関連ファイルが不正です');const label=p.split('/').pop().replace(/[\\\[\]]/g,'\\$&'),target=p.split('/').map(s=>encodeURIComponent(s).replace(/[()]/g,c=>c==="("?"%28":"%29")).join('/');const next=core.insertRelatedMemoLink(text,line,label,target);if(next===undefined)throw Error('TODO行にカーソルを置いてください');return text.includes('\r\n')?next.replace(/(?<!\r)\n/g,'\r\n'):next}
export function relatedTaskLine(text,cursor){
  const n=text.slice(0,Math.max(0,Math.min(cursor,text.length))).split(/\r\n|\r|\n/).length-1;
  const lines=text.split(/\r\n|\r|\n/);
  if(core.parseTask(lines[n]))return n;
  const line=lines[n]??'';
  if(!/^[ \t]+/.test(line))return null;
  for(let i=n-1;i>=0;i--){
    if(core.parseTask(lines[i])){
      const base=lines[i].match(/^[ \t]*/)[0].length;
      if(line.match(/^[ \t]*/)[0].length<=base)return null;
      for(let j=i+1;j<=n;j++)if(lines[j].trim()&&lines[j].match(/^[ \t]*/)[0].length<=base)return null;
      return i;
    }
    if(lines[i].trim()&&!/^[ \t]+/.test(lines[i]))break;
  }
  return null;
}
export function relatedButtonLabel(p){
  const filename=p.split('/').pop();
  const chars=Array.from(filename);
  const ext=filename.match(/\.[A-Za-z0-9]{1,5}$/)?.[0]??'';
  const short=chars.length>25?chars.slice(0,20).join('')+'…'+ext:filename;
  return (p.startsWith('img/')?'🖼️ ':'📝 ')+short;
}
export function taskLinks(text,cursor){const n=relatedTaskLine(text,cursor);if(n===null)return [];const lines=text.split(/\r\n|\r|\n/),out=[];const base=lines[n].match(/^[ \t]*/)[0].length;for(let i=n+1;i<lines.length;i++){const l=lines[i];if(core.parseTask(l)||(l.trim()&&l.match(/^[ \t]*/)[0].length<=base))break;const m=l.match(/^[ \t]+(?:関連メモ|資料)[:：]\s*\[.*\]\(([^)]+)\)\s*$/);if(!m)continue;try{const p=decodeURIComponent(m[1]);if(validPath(p)&&/^(notes|img)\//.test(p)&&!out.includes(p))out.push(p)}catch{}}return out}
export function taskDisplayRows(text){const result=[];let start=0;for(const part of text.match(/[^\r\n]*(?:\r\n|\r|\n|$)/g)||[]){if(!part&&text.length&&!/[\r\n]$/.test(text))continue;const line=part.replace(/(?:\r\n|\r|\n)$/g,"");const end=start+line.length;const match=line.match(/^[ \t]+(?:関連メモ|資料)[:：]\s*\[.*\]\(([^)]+)\)\s*$/);let related=null;if(match)try{const p=decodeURIComponent(match[1]);if(validPath(p)&&/^(notes|img)\//.test(p))related=p}catch{}result.push({start,end,line,related});start+=part.length}return result}
