import core from './core/markdown.mjs';
export function toggleTaskAt(text,offset){
  const cursor=Math.min(text.length,Math.max(0,offset));
  const start=cursor===0?0:text.lastIndexOf('\n',cursor-1)+1;
  let end=text.indexOf('\n',start);if(end<0)end=text.length;
  const line=text.slice(start,end),task=core.parseTask(line);
  if(!task)throw Error('TODO行にカーソルを置いてください');
  const changed=line.replace(/^([ \t]*[-*][ \t]+)\[([ xX])\]/,(_,prefix,marker)=>prefix+'['+(marker===' '?'x':' ')+']');
  return {text:text.slice(0,start)+changed+text.slice(end),done:!task.done,cursor};
}