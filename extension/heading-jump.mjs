// Scroll to the exact heading even when long Japanese lines wrap.
export function jumpToHeading(editor,offset,{doc=document,styles=globalThis.getComputedStyle,view=globalThis.window}={}){
  const at=Math.max(0,Math.min(editor.value.length,offset));
  editor.focus({preventScroll:true});
  editor.setSelectionRange(at,at);
  if(doc.body&&editor.clientWidth>0&&typeof styles==='function'){
    const css=styles(editor),mirror=doc.createElement('div'),marker=doc.createElement('span');
    Object.assign(mirror.style,{position:'fixed',left:'-100000px',top:'0',visibility:'hidden',pointerEvents:'none',boxSizing:'border-box',width:editor.clientWidth+'px',border:'0',whiteSpace:'pre-wrap',overflowWrap:'break-word',wordBreak:'normal'});
    for(const prop of ['fontFamily','fontSize','fontWeight','fontStyle','fontVariant','lineHeight','letterSpacing','wordSpacing','textIndent','textTransform','tabSize','paddingTop','paddingRight','paddingBottom','paddingLeft','direction','textAlign'])mirror.style[prop]=css[prop];
    if(editor.wrap==='off'){mirror.style.whiteSpace='pre';mirror.style.overflowWrap='normal'}
    mirror.append(doc.createTextNode(editor.value.slice(0,at)));marker.textContent='\u200b';mirror.append(marker);
    doc.body.append(mirror);
    try{const y=marker.getBoundingClientRect().top-mirror.getBoundingClientRect().top;editor.scrollTop=Math.max(0,y-(parseFloat(css.paddingTop)||0)-(parseFloat(css.lineHeight)||0));editor.scrollLeft=0}finally{mirror.remove()}
  }
  if(typeof view?.scrollTo==='function')view.scrollTo({top:0,left:0,behavior:'auto'});else editor.scrollIntoView?.({block:'start',inline:'nearest'});
}
