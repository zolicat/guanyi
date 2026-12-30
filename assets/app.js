'use strict';
const $=(selector,base=document)=>base.querySelector(selector);
const $$=(selector,base=document)=>Array.from(base.querySelectorAll(selector));
const page=$('#page'), dock=$('#dock'), overlay=$('#overlay');
const D={...WEAR,...STUDY,features:FEATURES};
const {escape:esc,clamp}=GY;
const lookOf=id=>D.looks.find(l=>l.id===Number(id));
const lessonOf=id=>D.lessons.find(l=>l.id===Number(id));
const pad=n=>String(n).padStart(2,'0');
const icon=(name,size=22)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${name.endsWith('-filled')?'currentColor':'none'}" stroke="${name.endsWith('-filled')?'none':'currentColor'}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]||''}</svg>`;
const attr=(action,value='')=>`data-act="${action}" data-val="${esc(value)}"`;
const btn=(action,value,label,cls='',extra='')=>`<button type="button" ${attr(action,value)} class="${cls}" ${extra}>${label}</button>`;
const ib=(act,value,symbol,label,cls='',n=22)=>btn(act,value,icon(symbol,n),'icon '+cls,`aria-label="${esc(label)}" title="${esc(label)}"`);
const go=(act,value,label)=>btn(act,value,esc(label)+icon('chevron-right',16),'textlink');
const tag=(s)=>`<span class="tag">${esc(s)}</span>`;
const img=(src,alt,cls='',eager=false)=>`<img class="${cls}" src="${esc(src)}" alt="${esc(alt)}" loading="${eager?'eager':'lazy'}" decoding="async" draggable="false">`;
const section=(name,right='',id='')=>`<div class="section" id="${id}"><h2>${esc(name)}</h2>${right}</div>`;
const para=text=>`<p class="prose">${esc(text)}</p>`;
const hint=text=>`<p class="hint">${esc(text)}</p>`;
const empty=(title,text,action='')=>`<div class="empty"><h3>${esc(title)}</h3>${hint(text)}${action}</div>`;
const field=(title,control)=>`<label class="field"><span>${esc(title)}</span>${control}</label>`;
const quote=(title,text)=>`<aside class="paper-note"><b>${esc(title)}</b>${para(text)}</aside>`;
const uid=()=>Date.now().toString(36)+'-'+crypto.getRandomValues(new Uint32Array(1))[0].toString(36);
const selected=(b)=>`aria-pressed="${!!b}"`;
const nativeData=new Set(['boards','pins','notes','done','prefs','theme','met','pages','issues']);
function read(name,fallback){
  try{
    const native=nativeData.has(name)&&window.Guanyi?.getData?window.Guanyi.getData(name):null;
    return JSON.parse(native??localStorage.getItem('gy.'+name))??fallback;
  }catch{return fallback}
}
function write(name,value){
  try{
    const data=JSON.stringify(value);
    if(nativeData.has(name)&&window.Guanyi?.putData){
      if(!window.Guanyi.putData(name,data))throw new Error('Local write failed');
    }else localStorage.setItem('gy.'+name,data);
    return true;
  }
  catch{toast('本机存储空间不足，这次更改未保存');return false}
}
let noticeTimeout;
function toast(text){
  const el=$('#notice');el.textContent=text;el.classList.add('show');
  clearTimeout(noticeTimeout);noticeTimeout=setTimeout(()=>el.classList.remove('show'),2200);
}
function mutate(key,value){
  if(!write(key,value))return false;
  state[key]=value;return true;
}
const state={
  theme:read('theme','paper'),pins:read('pins',[]),notes:read('notes',{}),done:read('done',[]),
  issues:read('issues',{}),seen:read('seen',[]),met:read('met',[]),pages:read('pages',{}),
  garments:[],boards:read('boards',[]),prefs:read('prefs','全部')
};
const navItems=[
  ['home','compass','发现'],['academy','book-2','学院'],['closet','hanger','衣橱'],
  ['weekly','news','周刊'],['me','user','我的']
];
const themes=[['paper','暖白','#F8F6F1','#822F37'],['sepia','复古棕','#EEE2CE','#794827'],['ink','深炭黑','#211F20','#E7AB94']];
function applyTheme(id){
  const theme=themes.find(t=>t[0]===id)||themes[0];
  document.documentElement.dataset.theme=theme[0];
  $('meta[name="theme-color"]').content=theme[2];
  window.Guanyi?.theme(theme[0]);
}
let published='';
function updateWeekly(){
  const date=GY.weekDate(GY.weekIndex(Date.now()));
  if(published===date)return false;
  published=date;
  if(typeof live!=='undefined')live.requested=0;
  return true;
}
function dateDisplay(date){
  const a=date.split('-');return a[0]+'.'+a[1]+'.'+a[2];
}
const isSaved=key=>state.pins.includes(key);
function savedButton(key,cls=''){
  const yes=isSaved(key);
  return btn('save',key,icon(yes?'bookmark-filled':'bookmark',21),'icon save '+cls,`aria-label="${yes?'取消收藏':'收藏'}" ${selected(yes)}`);
}
function toggleSaved(key){
  const yes=isSaved(key);
  if(!mutate('pins',yes?state.pins.filter(x=>x!==key):[key,...state.pins]))return;
  $$('[data-act="save"]').filter(el=>el.dataset.val===key).forEach(el=>{
    el.setAttribute('aria-pressed',String(!yes)); el.setAttribute('aria-label',yes?'收藏':'取消收藏');el.innerHTML=icon(!yes?'bookmark-filled':'bookmark',21);
  });
  if(route.name==='saved'||route.name==='me')refresh();
  toast(yes?'已取消收藏':'已保存到我的收藏');
}
function noteBlock(key){
  return `<div class="notes">${section('我的观察',btn('note',key,icon('pencil',16)+(state.notes[key]?'编辑':'记一笔'),'textlink'))}
    ${state.notes[key]?`<p class="prose multiline">${esc(state.notes[key].text)}</p>`:hint('留下今天想试的穿法，随时回到「我的」翻看。')}</div>`;
}
function editNote(key){
  sheet('我的观察',`<textarea id="note" aria-label="笔记" maxlength="1500" rows="6" placeholder="今天发现了什么？">${esc(state.notes[key]?.text||'')}</textarea>
  <div class="row actions">${state.notes[key]?btn('deleteNote',key,'删除','secondary danger'):''}${btn('saveNote',key,'保存笔记','primary grow')}</div>`);
  $('#note').focus();
}
function saveNote(key,text){
  const notes={...state.notes};
  if(text)notes[key]={text,time:Date.now()};else delete notes[key];
  if(!mutate('notes',notes))return;
  closeSheet();refresh();toast(text?'笔记已保存':'笔记已删除');
}
function header(title,right='',sub=''){
  return `<div class="heading"><h1>${esc(title)}</h1>${sub?`<span class="brand">${esc(sub)}</span>`:''}<div class="push"></div>${right}</div>`;
}
function bar(title,right=''){
  return `<header class="bar">${ib('back','','arrow-left','返回')}<b>${esc(title)}</b><span class="push"></span>${right}</header>`;
}
function homeRoute(){
  return {name:'home',filter:state.prefs==='全部'?{}:{'款式':state.prefs},channel:state.prefs==='全部'?'实拍':state.prefs,batch:0};
}
let stack=[],route=homeRoute();
let sheetKind='',lastFocus=null,closeCallback=null;
function sheet(title,html,kind='',onClose=null){
  if(!overlay.hidden)closeSheet(false);
  lastFocus=document.activeElement;sheetKind=kind;closeCallback=onClose;
  page.setAttribute('inert','');dock.setAttribute('inert','');
  overlay.innerHTML=`<section role="dialog" aria-modal="true" aria-label="${esc(title)}" class="sheet ${kind}">
    <div class="sheet-title"><h2>${esc(title)}</h2>${ib('close','','x','关闭')}</div>${html}</section>`;
  overlay.hidden=false;document.body.classList.add('modal');
  $('button',overlay)?.focus({preventScroll:true});
}
function closeSheet(restore=true){
  if(overlay.hidden)return;
  const after=closeCallback;closeCallback=null;overlay.hidden=true;overlay.innerHTML='';sheetKind='';
  page.removeAttribute('inert');dock.removeAttribute('inert');document.body.classList.remove('modal');
  if(restore&&lastFocus?.isConnected)lastFocus.focus({preventScroll:true});
  lastFocus=null;after?.();
  if(restore&&live.dirty)updateLiveView();
}
function confirmAction(title,body,label,action){
  sheet(title,para(body)+`<div class="row actions">${btn('close','','取消','secondary grow')}<button class="primary grow" id="confirm">${esc(label)}</button></div>`);
  $('#confirm').onclick=()=>{closeSheet();action()};
}
function navigate(name,settings={}){
  closeSheet(false);
  route.scroll=window.scrollY;stack.push(route);
  route={name,...settings};render();
}
function tab(name){
  closeSheet(false);stack=[];
  route=name==='home'?homeRoute():{name};
  render();
}
function popRoute(){
  closeSheet(false);if(!stack.length){tab('home');return}
  route=stack.pop();render(route.scroll||0);
}
function back(){
  if(!overlay.hidden){closeSheet();return true}
  if(route.name==='board'&&route.dirty){confirmAction('放弃本次修改？','已经保存的搭配不会改变。','放弃修改',popRoute);return true}
  if(route.name==='garment'&&route.dirty){confirmAction('放弃编辑？','本次编辑的照片和信息尚未保存。','放弃编辑',popRoute);return true}
  if(!stack.length&&route.name==='home')return false;
  popRoute();return true;
}
window.gyBack=back;
function refresh(){render(window.scrollY,true)}
function render(y=0,stay=false){
  const view=views[route.name];
  if(!view)throw new Error('Unknown route '+route.name);
  const root=navItems.some(t=>t[0]===route.name);
  dock.hidden=!root;
  dock.innerHTML=root?navItems.map(([name,i,label])=>btn('tab',name,icon(i,23)+`<span>${label}</span>`,
    route.name===name?'current':'',route.name===name?'aria-current="page"':'')).join(''):'';
  page.className=route.name+(root?' root':' sub');
  page.innerHTML=view(route);
  if(!stay){page.focus({preventScroll:true});document.title=($('.heading h1,.bar b')?.textContent||'观衣')+' · 观衣'}
  page.scrollTop=0;window.scrollTo(0,y);afterRender(route,stay);
}
function colorBar(l){
  return `<div class="colors" aria-label="${esc(l.items.map(p=>p.color).join('、'))}">${l.items.map(i=>`<i style="background:${i.hex}"></i>`).join('')}</div>`;
}
function card(l){
  return `<article class="lookcard">${btn('look',l.id,`<div class="frame">${img(l.src,l.name)}</div>
    <div class="cardtitle">${esc(l.name)}</div><div class="meta">${esc(l.occasions[0])}<span>·</span>${esc(l.styles[0])}${colorBar(l)}</div>`,'cardbody')}
    ${savedButton('look.'+l.id,'over')}</article>`;
}
const cards=looks=>`<div class="grid looks">${looks.map(card).join('')}</div>`;
const cover=()=>btn('look',1,img('img/cover.webp','驼色长大衣和奶油白针织衫','',true)+`<div class="covercopy"><small>穿衣手记 <em>01</em></small>
    <strong>驼色大衣的<br>深浅层次</strong><span>查看搭配 ${icon('arrow-narrow-right',22)}</span></div>`,'cover');
const activeFilter=f=>Object.values(f||{}).filter(Boolean);
const styleFilters=(filter,action='filter')=>{
  const count=Object.keys(filter).filter(k=>k!=='场合'&&filter[k]).length;
  return btn(action,'',icon('adjustments-horizontal',20)+(count?`<b>${count}</b>`:''),'icon filter'+(count?' on':''),'aria-label="筛选搭配"');
};
const facets=(items,value,act)=>`<div class="facets">${items.map(x=>btn(act,x,x,value===x?'active':'',selected(value===x))).join('')}</div>`;
function handbook(r){
  const filter=r.filter,entries=activeFilter(filter);
  const items=['精选','通勤','周末','旅行','约会'];
  const order=[6,2,18,17,3,5,19,20,12,11,7,4,21,22,14,13,23,24,15,16,9,10,8,1].map(lookOf);
  const rows=GY.filterLooks(order,filter);
  const chosen=entries.length?rows:rows.filter(l=>l.id!==1);
  const batch=((r.batch||0)*4)%Math.max(1,chosen.length);
  const all=chosen.slice(batch).concat(chosen.slice(0,batch));
  const hero=!entries.length;
  const barRight=all.length>2?btn('swap','',icon('refresh',15)+'换一组','textlink'):tag(all.length+' 套');
  return `<div class="channels">${facets(items,filter.场合||'精选','occasion')}${styleFilters(filter)}</div>`+
    (hero?cover():applied(filter,'场合'))+
    section(hero?'日常搭配':(filter.场合||'精选')+'搭配',barRight)+
    (all.length?cards(all):empty('没有符合条件的搭配','减少一项筛选，再看看其他组合。',btn('clearFilter','','重置筛选','secondary')))+
    `<footer class="endline">${hero?D.looks.length+' 套搭配手记':'共 '+all.length+' 套'} · ${btn('tab','academy','去学院看看','textlink')}</footer>`;
}
function applied(filter,exclude){
  const active=Object.entries(filter).filter(([k,v])=>k!==exclude&&v);
  return active.length?`<div class="applied">${active.map(([k,v])=>btn('unset',k,esc(v)+icon('x',13),'chip active')).join('')}${btn('clearFilter','','重置','textlink')}</div>`:'';
}
const chips=(items,value,act,prefix='')=>`<div class="chips">${items.map(x=>btn(act,prefix+x,esc(x),x===value?'chip active':'chip',selected(x===value))).join('')}</div>`;
function openFilters(){
  const fields=GY.fields;
  const staged={...route.filter};
  sheet('筛选搭配',`<div id="filters">${fields.map(k=>`<div class="filterfield"><h4>${k}</h4>
    ${chips(D.options[k],staged[k],'stage',k+'|')}</div>`).join('')}</div>
    <div class="row actions sticky">${btn('resetStage','','重置','secondary')}${btn('applyStage','','','primary grow')}</div>`,'filters');
  const update=()=>{
    const n=GY.filterLooks(D.looks,staged,route.query||'').length;
    $('[data-act=applyStage]').textContent='查看 '+n+' 套搭配';
    $$('[data-act=stage]').forEach(b=>{
      const [k,v]=b.dataset.val.split('|'),on=staged[k]===v;
      b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));
    });
  };
  $('#filters').onclick=e=>{
    const key=e.target.closest('[data-act=stage]')?.dataset.val;if(!key)return;
    const [k,v]=key.split('|');if(staged[k]===v)delete staged[k];else staged[k]=v;
    update();
  };
  $('[data-act=resetStage]').onclick=()=>{for(const k of fields)delete staged[k];update()};
  $('[data-act=applyStage]').onclick=()=>{route.filter=staged;route.batch=0;closeSheet(false);render()};
  update();
}
function searchResults(r){
  const text=r.query.trim(),filter=r.filter;
  const list=GY.filterLooks(D.looks,filter,text);
  const other=text&&!activeFilter(filter).length?D.lessons.filter(l=>[l.tag,l.title,l.example].some(t=>t.includes(text))):[];
  return applied(filter)+(!text&&!activeFilter(filter).length?section('试试这些')+chips(['衬衫','深蓝','阔腿裤','牛仔','通勤 女装','大衣'],'','query'):'')+
    (other.length?section('相关课程')+other.slice(0,3).map(lessonLink).join(''):'')+section('搭配',tag(list.length+' 套'))+
    (list.length?cards(list):empty('没有匹配的搭配','试试「外套」「复古」或「蓝色」。',btn('resetSearch','','重新查找','secondary')));
}
function search(r){
  return bar('搜索搭配',styleFilters(r.filter))+
    `<div class="searchbox">${icon('search',20)}<input type="search" id="searchInput" maxlength="64" placeholder="单品、颜色、场合或风格" aria-label="搜索关键词" value="${esc(r.query)}">${ib('query','','x','清空',r.query?'':'invisible',18)}</div>
    <div id="results">${searchResults(r)}</div>`;
}
function zoom(src,alt){
  sheet(alt,`<div class="magnify">${img(src,alt,'',true)}</div>
  <div class="zoomrow">${ib('zoomOut','','zoom-out','缩小')}<output>100%</output>${ib('zoomIn','','zoom-in','放大')}</div>`,'zoom');
  const frame=$('.magnify'),photo=$('img',frame);
  const full=photoOriginals.get(src);
  if(full){
    const high=new Image();
    high.onload=()=>{if(photo.isConnected)photo.src=full};
    high.src=full;
  }
  let z=1;
  const change=(by,px=.5,py=.5)=>{
    z=clamp(z+by,1,4);
    const x=frame.scrollLeft+frame.clientWidth*px,y=frame.scrollTop+frame.clientHeight*py;
    const w=frame.scrollWidth,h=frame.scrollHeight;
    photo.style.width=(z*100)+'%';photo.style.height=(z*100)+'%';
    frame.scrollLeft=x*frame.scrollWidth/w-frame.clientWidth*px;
    frame.scrollTop=y*frame.scrollHeight/h-frame.clientHeight*py;
    $('.zoomrow output').textContent=Math.round(z*100)+'%';
  };
  $('[data-act=zoomOut]').onclick=()=>change(-.5);$('[data-act=zoomIn]').onclick=()=>change(.5);
  photo.ondblclick=e=>{const rect=frame.getBoundingClientRect();change(z>1?1-z:1,(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height)};
  let previous;
  frame.ontouchstart=e=>{previous=0};
  frame.addEventListener('touchmove',e=>{
    if(e.touches.length!==2)return;
    e.preventDefault();const [a,b]=e.touches;
    const distance=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
    if(previous)change((distance/previous-1)*z);previous=distance;
  },{passive:false});
}
function observation(l,n){
  const item=l.items[n];
  return `<div class="obs-title"><span class="num">${pad(n+1)}</span><h3>${esc(item.name)}</h3><span class="push"></span>${ib('prevPin','','chevron-left','上一处','',19)}${ib('nextPin','','chevron-right','下一处','',19)}</div>${para(item.note)}`;
}
function choosePin(index){
  const l=lookOf(route.id),n=(index+l.items.length)%l.items.length;route.pin=n;
  $$('[data-act=pin]').forEach(el=>{const on=Number(el.dataset.val)===n;el.classList.toggle('active',on);el.setAttribute('aria-pressed',String(on))});
  $('#observation').innerHTML=observation(l,n);
}
function palette(l){
  return `<div class="palette">${l.items.map(i=>btn('color',i.hex,`<span style="background:${i.hex}"></span><span>${i.color}</span>`,'swatch','aria-label="复制'+i.color+' '+i.hex+'"')).join('')}</div>`;
}
function lookPage(r){
  const l=lookOf(r.id),n=r.pin||0;
  const related=D.looks.filter(v=>v.id!==l.id&&v.styles.some(s=>l.styles.includes(s)))
    .sort((a,b)=>Number(b.who===l.who)-Number(a.who===l.who)).slice(0,2);
  return bar('搭配手记',ib('note','look.'+l.id,'pencil','记一笔')+savedButton('look.'+l.id))+
    `<div class="reader"><div class="portrait"><div class="pins">${img(l.src,l.name,'',true)}
      ${l.items.map((i,index)=>btn('pin',index,pad(index+1),'pin'+(index===n?' active':''),`style="left:${i.x}%;top:${i.y}%" aria-label="${i.name}" ${selected(index===n)}`)).join('')}
      ${ib('zoomLook',l.id,'maximize','放大照片','over',18)}</div>
      <div id="observation" aria-live="polite">${observation(l,n)}</div></div>
      <div class="article">
      <div class="kicker">LOOK ${pad(l.id)}　/　${l.who} · ${l.seasons.join(' / ')}</div><h1>${esc(l.name)}</h1>${para(l.intro)}
      <div class="row actions">${btn('imitate',l.id,icon('hanger',19)+'用我的衣橱搭配','primary grow')}</div>
      ${section('搭配色卡',savedButton('color.'+l.id))}${palette(l)}${hint('轻触色块复制参考色值')}
      ${section('材质与穿法')}${para(l.material)}${quote('今天试试',l.change)}
      ${lessonLink(lessonOf(l.lesson))}
      ${[2,6].includes(l.id)?compareLink(D.comparisons[l.id===6?0:1]):''}
      ${noteBlock('look.'+l.id)}${section('相近风格')}${cards(related)}
      ${hint('画面为 AI 生成的搭配示意。色值与选材建议供观察参考。')}</div></div>`;
}
async function copyText(text){
  try{
    if(window.Guanyi)window.Guanyi.copyColor(text);else await navigator.clipboard.writeText(text);
    toast('已复制 '+text);
  }catch{sheet('参考色值',`<input readonly aria-label="参考色值" value="${esc(text)}">`);$('input',overlay).select()}
}
