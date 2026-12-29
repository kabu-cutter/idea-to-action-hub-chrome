export function shouldContinue(e,composing=false){return e.key==='Enter'&&!e.shiftKey&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.isComposing&&!composing&&e.keyCode!==229}
export function continuationEdit(text,start,end=start){
  if(start!==end||start<0||start>text.length)return null;
  const lineStart=start===0?0:text.lastIndexOf('\n',start-1)+1;
  let lineEnd=text.indexOf('\n',lineStart);if(lineEnd<0)lineEnd=text.length;
  if(text[lineEnd-1]==='\r')lineEnd--;
  if(start!==lineEnd)return null;
  let fence=null;for(const line of text.slice(0,lineStart).split(/\r?\n/)){const m=line.match(/^\s*(`{3,}|~{3,})/);if(m){if(!fence)fence=m[1][0];else if(fence===m[1][0])fence=null}}if(fence)return null;
  const line=text.slice(lineStart,lineEnd),m=line.match(/^([ \t]*)([-*])[ \t]+\[([ xX])\](?:[ \t]+(.*))?$/);
  if(!m)return null;
  if(!(m[4]??'').trim())return {start:lineStart,end:lineEnd,replacement:m[1]};
  const eol=text.includes('\r\n')?'\r\n':'\n';
  return {start,end,replacement:eol+m[1]+m[2]+' [ ] '};
}