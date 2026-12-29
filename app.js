'use strict';
const {types,updated}=catalogue;
const sourceById=new Map(evaluationSources.map(s=>[s.id,s]));
let source=null,models=catalogue.models,levels=[],expanded=false;
const one=s=>document.querySelector(s);
const all=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=(url,body,label,cls='')=>`<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(label)}" title="${esc(label)}">${body}</a>`;
const dot=c=>`<span class="dot type${c}"></span>`;
const ico='<svg class="gh" aria-hidden="true"><use href="#github"/></svg>';
const arrow='<svg class="arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 13 13 3M4 3h9v9"/></svg>';
const short=['潜变量','视觉状态','扩散生成','SFT / RL'];
const uniq=xs=>[...new Set(xs.map(Number))].sort((a,b)=>a-b);
const labels={cat:'技术路线',size:'参数规模',level:'地图等级'};
const selected={cat:new Set(),size:new Set(),level:new Set()};
const search=one('#search'), popup=one('#popup');
const has=(m,k,v)=>k==='level'?(v===0?!m.scores:m.scores?.[v]!==undefined):(m[k]??0)===v;
const lname=v=>v?'L'+v:'仅总分';
const scoreLevel=()=>selected.level.size===1?[...selected.level][0]:null;
let sort='',dir=1,visible=[],anchor=null,pinned=false,hideTimer;
one('#date').textContent='数据更新于 '+updated;
const byUrl=()=>new URLSearchParams(location.search).get('source');
const sourceBox=one('#source-choices');
function setStat(id,count,singular,plural){
  const number=one(id);
  number.textContent=count;
  number.nextSibling.textContent=' '+(count===1?singular:plural);
}
function renderSources(){
  const active=source?.id||'';
  const items=[{id:'',name:'总榜',rows:catalogue.models},...evaluationSources];
  sourceBox.innerHTML=items.map(({id,name,rows},i)=>
    `<button type="button" data-source="${id}" aria-label="${esc(name)}" aria-pressed="${id===active}" ${!expanded&&i>6&&id!==active?'hidden':''}>${esc(name)}<small>${rows.length}</small></button>`
  ).join('')+'<button id="more-sources" type="button" aria-expanded="'+expanded+'">'+(expanded?'收起 ↑':'更多来源 ↓')+'</button>';
}
function switchSource(id,write=false){
  source=sourceById.get(id)||null;
  models=source?.rows||catalogue.models;
  if(write){
    const u=new URL(location.href);
    if(source)u.searchParams.set('source',source.id);
    else u.searchParams.delete('source');
    if(location.protocol!=='file:'&&u.href!==location.href)history.pushState(null,'',u);
  }
  if(!source)expanded=false;
  renderSources();
  const context=one('#source-context');
  context.hidden=!source;
  context.innerHTML=source?link(source.url,esc(source.name)+arrow,'打开评测来源 '+source.name)+'<span>'+esc(source.note)+'</span>':'';
  if(source?.extra){
    const {title,note,url}=source.extra;
    context.innerHTML+='<details><summary>'+esc(title)+'</summary>'+esc(note)+' '+link(url,'查看原表 ↗','查看原表')+'</details>';
  }
  levels=uniq(models.flatMap(m=>Object.keys(m.scores||{})));
  const sizes=uniq(models.map(m=>m.size).filter(Boolean));
  if(models.some(m=>!m.size))sizes.push(0);
  const choices={cat:uniq(models.map(m=>m.cat)),size:sizes,level:models.some(m=>!m.scores)?[...levels,0]:levels};
  setStat('#total',models.length,'model configuration','model configurations');
  setStat('#routes',choices.cat.length,'method family','method families');
  setStat('#levels',levels.length,'grid size','grid sizes');
  setStat('#weights',models.filter(m=>m.weight).length,'model with public weights','models with public weights');
  for (const [k,vs] of Object.entries(choices)){
    for(const v of selected[k])if(!vs.includes(v))selected[k].delete(v);
    one('#'+k).innerHTML='<span class="key">'+labels[k]+'</span><div class="chips">'+vs.map(v=>{
      const name=k==='level'?lname(v):k==='size'?(v?v+'B':'未标注'):v===4&&source?'通用基线、SFT、RL 与工具':types[v-1];
      const title=k==='level'&&v?v+' × '+v+' 地图':name;
      const count=models.filter(m=>has(m,k,v)).length;
      return `<button type="button" data-field="${k}" data-value="${v}" aria-label="${name}" title="${title} · ${count} 个配置" aria-pressed="false">${k==='cat'?dot(v):''}${name}${k==='level'?'':'<small>'+count+'</small>'}</button>`;
    }).join('')+'</div>';
  }
  render();
}
const scoresFor=(m,only)=>Object.entries(m.scores||{}).filter(([l])=>!only||!selected.level.size||selected.level.has(+l));
function scoreHTML(m,only=false){
  if(!m.scores)return '<strong class="overall">'+esc(m.overall)+'</strong>';
  const kv=scoresFor(m,only);
  const avg=m.avg&&kv.length===Object.keys(m.scores).length?'<span class="pair mean"><small>均值</small><b>'+esc(m.avg.replace('%',''))+'</b></span>':'';
  return '<div class="points'+(kv.length>6?' extended':'')+'">'+kv.map(([l,v])=>`<span class="pair${only&&selected.level.size?' chosen':''}"><small>L${l}</small><b>${esc(v)}</b></span>`).join('')+avg+'</div>';
}
function two(main,note,url){
  const s=esc(main)+(note?'<small>'+esc(note)+'</small>':'');
  return url?link(url,s,main+' · 查看出处','source'):s;
}
function row(m){
  const idx=models.indexOf(m);
  const info=m.report||m.others?`<button class="info" data-row="${idx}" aria-controls="popup" aria-haspopup="dialog" aria-expanded="false" aria-label="${esc(m.name)} 的${m.report?'评测':'其他分数'}来源">i</button>`:'';
  const badge='<span>'+esc(m.cat===4&&(m.train==='零样本'||m.method==='论文所列对比模型')?'通用基线':short[m.cat-1])+'</span>';
  const values=m.overall||scoresFor(m,true).map(([l,v])=>'L'+l+' '+v+'%').join('，');
  const label=values+(m.avg?' · 四级均值 '+m.avg:'')+(m.scope?' · '+m.scope:'');
  const scope=m.scope?'<small class="scope">'+esc(m.scope)+'</small>':'';
  const score=link(m.scoreUrl||m.url,scoreHTML(m,true)+scope,m.name+' · '+label+' · 查看来源','source numbers');
  const w=m.weight?link(m.weight,'<span class="open-dot"></span>'+esc(m.weightNote||'公开')+arrow,'打开 '+m.name+' 的权重','weight'):'<span class="unavailable">'+esc(m.weightNote||'未确认')+'</span>';
  const repo=m.repo?link(m.repo,ico,'打开 '+m.name+' 所属项目的 GitHub 仓库','repo'):'<span class="unavailable">未确认</span>';
  const cells=[`<span class="tag" title="${types[m.cat-1]}">${dot(m.cat)}${badge}</span>`,
    link(m.url,esc(m.name)+arrow,'查看 '+m.name+' 出处','work')+'<small class="scale">'+(m.size?m.size+'B':'规模未标注')+'</small>',esc(m.date),
    two(m.venue,m.format,m.venueUrl),esc(m.method),score+info,two(m.train,m.trainNote,m.trainUrl),
    two(m.cost||'未单列',m.costNote,m.costUrl),w,repo];
  const labels=['分类','工作','年份','录用会议','训练方式与机制','VSP 报告分数 (%)','训练数据','推理效率','VSP 规划权重','开源仓库'];
  return '<tr>'+cells.map((s,i)=>'<td data-name="'+labels[i]+'">'+s+'</td>').join('')+'</tr>';
}
function render(){
  closePop();
  const q=search.value.trim().toLowerCase();
  visible=models.filter(m=>{
    if(q&&![m.name,m.venue,m.date,m.format,types[m.cat-1],m.method,m.scope,m.sourceName,...(m.others||[]).map(o=>o.title)].join(' ').toLowerCase().includes(q))return false;
    return Object.entries(selected).every(([k,vs])=>!vs.size||(k==='level'?[...vs].every(v=>has(m,k,v)):[...vs].some(v=>has(m,k,v))));
  });
  const lv=scoreLevel();
  if(sort==='score'&&!lv)sort='';
  if(sort)visible.sort((a,b)=>dir*(sort==='score'?a.scores[lv]-b.scores[lv]:a[sort].localeCompare(b[sort],'en',{numeric:true})));
  all('[data-field]').forEach(b=>b.setAttribute('aria-pressed',selected[b.dataset.field].has(+b.dataset.value)));
  all('[data-sort]').forEach(b=>{
    const field=b.dataset.sort;
    const active=field===sort;
    b.closest('th').setAttribute('aria-sort',active?(dir===1?'ascending':'descending'):'none');
    if(field==='score'){
      b.disabled=!lv;
      b.title=lv?'按 L'+lv+' 成绩排序':'单选一个地图等级后可按分数排序';
      b.textContent=lv?'L'+lv+' 报告分数 (%)':'VSP 报告分数 (%)';
    }
  });
  one('#rows').innerHTML=visible.map(row).join('');
  one('.scroll').hidden=!visible.length;
  one('#empty').hidden=!!visible.length;
  one('#status').innerHTML='<strong>'+visible.length+'</strong> / '+models.length+' 个配置';
  one('#download').disabled=!visible.length;
  one('#reset').disabled=!source&&!q&&!sort&&!Object.values(selected).some(s=>s.size);
}
function reset(){
  Object.values(selected).forEach(s=>s.clear());
  search.value='';sort='';dir=1;switchSource('',true);
}
sourceBox.onclick=e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(b.id==='more-sources'){
    expanded=!expanded;renderSources();
    one('#more-sources').focus({preventScroll:true});
    return;
  }
  const id=b.dataset.source;
  switchSource(id===source?.id?'':id,true);
  one('#source-choices [aria-pressed=true]').focus({preventScroll:true});
};
window.addEventListener('popstate',()=>switchSource(byUrl()));
one('.filters').addEventListener('click',e=>{
  const b=e.target.closest('button[data-field]');if(!b)return;
  const k=b.dataset.field,v=+b.dataset.value,s=selected[k];
  if(k==='level'&&v!==0)s.delete(0);
  if(s.has(v))s.delete(v);
  else { if(k==='level'&&!v)s.clear();s.add(v); }
  render();
});
all('[data-sort]').forEach(b=>b.onclick=()=>{
  const key=b.dataset.sort;
  if(key===sort){if(dir===(key==='name'?-1:1))sort='';else dir*=-1;}
  else{sort=key;dir=key==='name'?1:-1;}
  render();
});
search.addEventListener('input',render);
one('#reset').onclick=one('#empty button').onclick=reset;
all('.explain').forEach(b=>b.onclick=()=>{closePop();one('#guide').showModal();});
one('#guide').onclick=e=>{
  if(e.target===one('#guide')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}
};
// The popup lives outside the table, so sticky headers and horizontal scrolling never clip a source.
function closePop(){
  clearTimeout(hideTimer);
  if(anchor)anchor.setAttribute('aria-expanded','false');
  popup.hidden=true;anchor=null;pinned=false;
}
function place(){
  if(!anchor)return;
  const r=anchor.getBoundingClientRect(),w=popup.offsetWidth,h=popup.offsetHeight;
  if(r.bottom<0||r.top>innerHeight){closePop();return;}
  const below=pinned&&innerWidth<=800?anchor.closest('td').getBoundingClientRect().bottom:r.bottom;
  const top=below+h+15<=innerHeight?below+7:r.top-h-7;
  popup.style.top=Math.max(8,Math.min(innerHeight-h-8,top))+'px';
  popup.style.left=Math.max(10,Math.min(innerWidth-w-10,r.right-w+16))+'px';
}
function reportHTML(o){
  const refs=[];
  if(o.setupUrl)refs.push(link(o.setupUrl,'实验设置 ↗','查看附录 D.1'));
  if(o.timeUrl)refs.push(link(o.timeUrl,o.timeUrl.includes('2608.19669')?'延迟表 11 ↗':'效率来源 ↗','查看效率来源'));
  return '<section>'+link(o.url,esc(o.title)+arrow,'打开 '+o.title,'poplink')+scoreHTML(o)+
    '<p>'+esc(o.note)+'</p>'+(o.detail?'<p>'+esc(o.detail)+'</p>':'')+
    (refs.length?'<div class="evidence">'+refs.join('')+'</div>':'')+'</section>';
}
function reveal(b,pin=false){
  clearTimeout(hideTimer);
  if(pinned&&!pin)return;
  if(anchor!==b){
    closePop();anchor=b;
    const m=models[b.dataset.row];
    const reports=[m.report,...(m.others||[])].filter(Boolean);
    popup.innerHTML='<div class="pophead"><strong>'+esc(m.name)+(m.report?' · 评测来源':' · 其他来源')+'</strong><button aria-label="关闭来源" class="close">×</button></div>'+
      reports.map(reportHTML).join('');
    b.setAttribute('aria-expanded','true');popup.hidden=false;
    popup.scrollTop=0;
  }
  pinned=pin;place();
}
function delayHide(){clearTimeout(hideTimer);if(!pinned)hideTimer=setTimeout(closePop,200);}
const tbody=one('#rows');
tbody.addEventListener('pointerover',e=>{const b=e.target.closest('.info');if(b&&e.pointerType!=='touch')reveal(b);});
tbody.addEventListener('pointerout',e=>{if(e.target.closest('.info'))delayHide();});
tbody.addEventListener('focusin',e=>{if(e.target.matches('.info')&&e.target.matches(':focus-visible'))reveal(e.target);});
tbody.addEventListener('focusout',e=>{if(e.target.matches('.info')&&!popup.contains(e.relatedTarget))delayHide();});
tbody.addEventListener('click',e=>{
  const b=e.target.closest('.info');if(!b)return;
  if(anchor===b&&pinned)closePop();
  else {reveal(b,true);if(e.detail===0)popup.querySelector('button').focus();}
});
popup.onpointerenter=()=>clearTimeout(hideTimer);
popup.onpointerleave=delayHide;
function dismiss(){const prev=anchor;prev?.focus({preventScroll:true});closePop();}
popup.onclick=e=>{if(e.target.closest('.close'))dismiss();};
document.addEventListener('pointerdown',e=>{if(anchor&&!popup.contains(e.target)&&!e.target.closest('.info'))closePop();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&anchor)dismiss();});
document.addEventListener('focusin',e=>{if(pinned&&e.target!==anchor&&!popup.contains(e.target))closePop();});
window.addEventListener('resize',place);
window.addEventListener('scroll',e=>{if(anchor&&!popup.contains(e.target))place();},true);
function toCsv(visible){
  const fields=['分类','工作','参数 (B)','首次公开','会议','展示或基线','训练方式与机制',...levels.map(l=>'L'+l+' (%)'),'四级均值 (L8/16/24/32)','仅总分','测试说明','训练数据','推理效率','权重','仓库','主来源','分数出处','评测批注','其他报告','训练来源','效率来源'];
  const records=visible.map(m=>[types[m.cat-1],m.name,m.size,m.date,m.venue,m.format,m.method,...levels.map(l=>m.scores?.[l]),m.avg,m.overall,m.scope,[m.train,m.trainNote].filter(Boolean).join(' · '),[m.cost,m.costNote].filter(Boolean).join(' · '),m.weight||m.weightNote||'未确认',m.repo,m.url,m.scoreUrl||m.url,[m.report?.note,m.report?.detail].filter(Boolean).join(' '),m.others?.map(o=>o.title+' '+(o.overall||Object.entries(o.scores).map(([l,v])=>'L'+l+' '+v+'%').join(' / '))+' '+o.note+' '+o.url).join('\n'),m.trainUrl,m.costUrl]);
  fields.unshift('评测来源');
  records.forEach((row,i)=>row.unshift(visible[i].sourceName||visible[i].report?.title||'总榜 · 见分数出处'));
  const csv=[fields,...records].map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');
  return csv;
}
function exportCsv(){
  const url=URL.createObjectURL(new Blob(['\ufeff',toCsv(visible)],{type:'text/csv;charset=utf-8;'}));
  const a=document.createElement('a');a.href=url;a.download='VSP-'+(source?source.id+'-':'')+updated+'-'+visible.length+'.csv';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),5000);
}
one('#download').onclick=exportCsv;
switchSource(byUrl());
