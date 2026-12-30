export function outlineEntries(text){
  const categories=[],dates=[];let offset=0,firstDate=-1;
  for(const line of text.split('\n')){
    const match=/^(#{1,6}) (.+)$/.exec(line.replace(/\r$/,''));
    if(match){
      const title=match[2],entry={title,offset};
      // Generated day headings, plus common alternative calendar date formats.
      const m=/^(\d{4})(?:-(\d{1,2})-(\d{1,2})|\/(\d{1,2})\/(\d{1,2})|年(\d{1,2})月(\d{1,2})日)(?=$|[\s(（])/.exec(title);
      let dateKey=null;
      if(m){
        const year=Number(m[1]),month=Number(m[2]||m[4]||m[6]),day=Number(m[3]||m[5]||m[7]);
        const leap=year%4===0&&(year%100!==0||year%400===0),last=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][month-1];
        if(year>=1&&month>=1&&month<=12&&day>=1&&day<=last)dateKey=year*10000+month*100+day;
      }
      if(dateKey!==null){if(firstDate<0)firstDate=categories.length;dates.push({...entry,dateKey})}
      else categories.push(entry);
    }
    offset+=line.length+1;
  }
  dates.sort((a,b)=>b.dateKey-a.dateKey||a.offset-b.offset);
  return {categories,dates,firstDate};
}
export function renderOutline(root,text,onJump,doc=document){
  const {categories,dates,firstDate}=outlineEntries(text);
  const fragment=doc.createDocumentFragment();
  function link({title,offset},onClick=()=>onJump(offset)){
    const button=doc.createElement('button');button.type='button';button.textContent=title;button.onclick=onClick;return button;
  }
  function dateGroup(){
    const group=doc.createElement('div');group.className='outline-date-group';
    const toggle=doc.createElement('button');toggle.type='button';toggle.textContent='📅 日付一覧（'+dates.length+'）';toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls','outlineDateList');
    const list=doc.createElement('div');list.id='outlineDateList';list.className='outline-date-list';list.hidden=true;
    const open=()=>{list.hidden=false;toggle.setAttribute('aria-expanded','true')};
    const close=()=>{list.hidden=true;toggle.setAttribute('aria-expanded','false')};
    toggle.onclick=()=>list.hidden?open():close();
    // Only one persistent date control; the list is shown on demand.
    for(const date of dates)list.append(link(date,()=>{close();onJump(date.offset)}));
    group.append(toggle,list);fragment.append(group);
  }
  for(let i=0;i<=categories.length;i++){
    if(dates.length&&i===firstDate)dateGroup();
    if(i<categories.length)fragment.append(link(categories[i]));
  }
  root.replaceChildren(fragment);
}
