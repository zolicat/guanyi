'use strict';
const liveTabs=['实拍','女装','男装','街拍','穿衣手记'];
function home(r){
  const book=r.channel==='穿衣手记';
  const heading=header('观衣',ib(book?'search':'searchStreet','','search','搜索')+ib('saved','','bookmark','我的收藏'),'GUANYI');
  const tabs=`<div class="channels live-tabs">${facets(liveTabs,r.channel,'channel')}
    ${book?'':ib('columns','','adjustments-horizontal','按来源筛选','filter'+(r.column?' on':''))}</div>`;
  return heading+tabs+(book?handbook(r):streetList(r));
}
function showChannel(channel){
  if(!liveTabs.includes(channel))return;
  route.channel=channel;route.column='';route.terms='';route.limit=20;route.opened=false;
  render();
}
function chooseColumn(){
  const cols=activeSources({...route,column:''});
  sheet('原刊栏目',`<div class="column-list">${['',...cols].map(code=>{
    const s=F.sources[code];
    return btn('column',code,`<span class="grow"><b>${s?esc(s.name):'全部栏目'}</b>${s?'<small>'+F.channel(code)+'　·　'+s.type+'</small>':''}</span>${code===(route.column||'')?icon('check',20):''}`,'row');
  }).join('')}</div>`+hint('城市街拍包括独照与合照，按原刊登日排列，拍摄时间可能更早。'));
}
function searchStreet(){
  const all=feedList({...route,terms:''});
  const hints=[...new Set(all.flatMap(x=>x.tags.concat(x.city?[x.city]:[])))].slice(0,14);
  sheet('查找实拍',`<form id="streetForm"><div class="searchbox">${icon('search',20)}
    <input id="streetQuery" aria-label="查找已收录的实拍" type="search" maxlength="48" value="${esc(route.terms||'')}" placeholder="单品、城市或原刊">
    <button type="submit" class="textlink bold">查找</button></div></form>
    ${hint('搜索当前栏已收录作品的中文标签，加载更多后可扩大范围。')}
    ${chips(hints,route.terms,'lookup')}${btn('bookSearch','','在穿衣手记中查找','secondary block')}`);
  $('#streetForm').onsubmit=e=>{e.preventDefault();findStreet($('#streetQuery').value.trim())};
  $('#streetQuery').focus();
}
function findStreet(terms){
  closeSheet(false);route.terms=terms;route.limit=20;
  render();
}
function streetCard(x){
  const s=sourceOf(x);
  const title=F.caption(x),n=x.photos.length;
  const day=F.dateOf(x.time);
  const metadata=`<small>${esc(s.name)}</small><time>${(day.slice(0,4)===published.slice(0,4)?day.slice(5):day.slice(2)).replaceAll('-','.')}</time>`;
  return `<article class="lookcard street-card">${btn('street',x.id,
    `<div class="frame">${img(previewPhoto(x),title)}${n>1?'<span class="multi">'+n+' 张</span>':''}</div>
     <div class="cardtitle">${esc(title)}</div><div class="meta">${metadata}</div>`,'cardbody')}
    ${savedButton('street.'+x.id,'over')}</article>`;
}
const streetGrid=items=>`<div class="grid looks street-grid">${items.map(streetCard).join('')}</div>`;
function streetList(r){
  const rows=feedList(r),keys=activeSources(r);
  const busy=!live.loaded||keys.some(k=>live.pending.has(k));
  const failed=keys.filter(k=>live.failures.has(k));
  const more=keys.some(k=>live.streams[k]?.next!==0);
  const limit=r.limit||20,remaining=rows.length>limit;
  const label=r.column?F.sources[r.column].name:keys.length===1?F.sources[keys[0]].name:'原刊实拍';
  const refreshButton=btn('fetchStreet','manual',icon('refresh',15)+(busy?'正在更新':'更新'),'textlink',busy?'disabled':'');
  let text=`<div class="row live-caption"><span class="grow">${esc(label)}${rows.length?'　/　'+rows.length+' 组':''}</span>${refreshButton}</div>`;
  if(r.terms||r.column){
    text+='<div class="applied">'+(r.column?btn('column','',esc(label)+icon('x',14),'chip active'):'')+
      (r.terms?btn('lookup','',esc(r.terms)+icon('x',14),'chip active'):'')+'</div>';
  }
  if(failed.length&&!busy)text+=`<div class="live-warning">${hint((failed.length===keys.length?'原刊':failed.map(k=>F.sources[k].name).join('、'))+
    '暂时无法更新。'+(rows.length?'已收录的搭配仍可翻阅。':''))}${btn('fetchStreet','retry','重试','textlink bold')}</div>`;
  if(rows.length)text+=streetGrid(rows.slice(0,limit));
  else if(busy)text+='<div class="grid awaiting" role="status" aria-label="正在读取实拍"><div></div><div></div></div>';
  else if(r.terms)text+=empty('当前还没有匹配的实拍','可以继续翻页，或者减少关键词。',btn('lookup','','清除关键词','secondary'));
  else text+=`<div class="offline-book">${section('离线穿衣手记',go('channel','穿衣手记','看全部'))}
    ${hint('以下为本机教学示意，原刊恢复后可重新获取实拍。')}${cards(GY.filterLooks(D.looks,['男装','女装'].includes(r.channel)?{款式:r.channel}:r.filter).slice(0,4))}</div>`;
  if(remaining||more)text+=btn('moreStreet','',remaining?'再看下一组':busy?'读取原刊中…':'加载更多实拍','secondary block',!remaining&&busy?'disabled':'');
  else if(rows.length)text+=hint('本次收录已读完。可在顶部更新原刊。');
  if(live.limited)text+=hint('本机空间不足或离线储存不可用。部分实拍资料可能只在本次打开时保留。');
  return text;
}
function studyTip(x){
  const has=pattern=>x.tags.some(t=>pattern.test(t));
  if(has(/大衣|风衣|夹克|西装|羽绒/))return '看外套下摆和内搭下摆的相对位置。先挡住衣摆下的一小段，再把它放出来，看腿部的起点有没有变化。';
  if(has(/衬衫|针织|卫衣|马甲|围巾|叠穿/))return '从脸旁的领口看到袖口。哪一层衣服露得最少？试着用手遮住这一小段，比较整体的明暗变化。';
  if(has(/裤|牛仔|裙|鞋|靴/))return '把视线放到膝盖以下。下摆离鞋面有多少距离？哪一处有折痕？在自己的衣橱里试一次同样的长度。';
  if(has(/条纹|格纹|同色/))return '把画面缩小，再放大。先记下最显眼的两块颜色，再看细节如何让两块颜色接在一起。';
  return '从肩部到鞋面，找出最宽的一处。用手遮住最醒目的配饰或颜色，再看轮廓有没有变化。';
}
function streetPage(r){
  const x=workOf(r.id);
  if(!x)return bar('原刊实拍')+empty('暂时找不到这组作品','回到发现页更新原刊。');
  const s=sourceOf(x),title=F.caption(x),key='street.'+x.id;
  const gallery=x.photos.map((url,i)=>`<figure>${btn('zoomStreet',i,img(previewPhoto(x,i),title+' · '+(i+1),'',i===r.slide)+icon('zoom-in',19),'street-photo')}</figure>`).join('');
  return bar('原刊实拍',ib('note',key,'pencil','记一笔')+savedButton(key))+
    `<div class="reader street-reader"><div class="portrait"><div class="street-roll" id="streetRoll">${gallery}</div>
    <div class="row roll-control"><small class="grow">${x.photos.length>1?'左右滑动 · 轻触放大':'轻触放大'}</small>
    ${x.photos.length>1?ib('photoStep','-1','chevron-left','上一张')+'<span id="rollCount"></span>'+ib('photoStep','1','chevron-right','下一张'):''}</div></div>
    <article class="article"><div class="kicker">${esc(s.name)}　/　${F.channel(x.source)}</div><h1>${esc(title)}</h1>
    ${hint(s.type+'　·　'+dateDisplay(F.dateOf(x.time))+' 刊登')}
    ${x.tags.length?chips(x.tags,'','relatedTag'):''}
    ${para(studyTip(x))}${btn('streetBoard',x.id,icon('hanger',19)+'对照试搭','primary block')}
    ${btn('external',x.url,esc(s.name)+' · 查看原文 '+icon('external-link',15),'secondary block')}
    ${hint('图片来自 '+s.name+' 公开订阅。'+(x.source==='city'?'档案街拍的拍摄时间可能更早。':'')+'中文标签根据栏目关键词整理，完整署名与穿搭说明见原文。')}
    ${noteBlock(key)}</article></div>`;
}
function bindStreet(r){
  const roll=$('#streetRoll'),x=workOf(r.id);
  if(!roll||!x)return;
  const show=()=>{
    r.slide=clamp(Math.round(roll.scrollLeft/Math.max(1,roll.clientWidth)),0,x.photos.length-1);
    const counter=$('#rollCount',roll.parentElement);
    if(counter){
      counter.textContent=(r.slide+1)+' / '+x.photos.length;
      $('[data-act=photoStep][data-val="-1"]',roll.parentElement).disabled=r.slide===0;
      $('[data-act=photoStep][data-val="1"]',roll.parentElement).disabled=r.slide===x.photos.length-1;
    }
  };
  roll.scrollLeft=(r.slide||0)*roll.clientWidth;show();roll.onscroll=show;
}
function streetReference(r){
  const x=workOf(r.reference);
  if(!x)return '';
  return btn('refPhoto',x.id,img(previewPhoto(x),F.caption(x))+
    `<span class="grow">${esc(F.caption(x))}<small>${esc(sourceOf(x).name)} · 放大参考图</small></span>`+icon('maximize',18),'row board-reference');
}
const streetActions={
  channel:showChannel,columns:chooseColumn,
  column:v=>{closeSheet(false);route.column=v;route.limit=20;route.opened=false;render()},
  lookup:findStreet,searchStreet,
  bookSearch:()=>{const q=$('#streetQuery').value;closeSheet(false);navigate('search',{query:q,filter:{...route.filter}})},
  fetchStreet:v=>refreshStreet(route,v),
  moreStreet:()=>{
    if((route.limit||20)<feedList(route).length){route.limit=(route.limit||20)+20;refresh()}
    else refreshStreet(route,'more');
  },
  street:id=>navigate('street',{id,slide:0}),
  relatedTag:t=>navigate('home',{...homeRoute(),channel:'实拍',terms:t}),
  streetBoard:id=>startBoard([],{title:F.caption(workOf(id)),reference:id}),
  refPhoto:id=>{const x=workOf(id);if(x)zoom(previewPhoto(x),F.caption(x))},
  photoStep:delta=>{
    const roll=$('#streetRoll');
    if(roll)roll.scrollTo({left:(route.slide+Number(delta))*roll.clientWidth,behavior:'auto'});
  },
  zoomStreet:i=>{
    const x=workOf(route.id);
    if(x?.photos[+i])zoom(previewPhoto(x,+i),F.caption(x));
  }
};
