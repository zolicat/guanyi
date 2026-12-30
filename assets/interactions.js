'use strict';
const views={
  home,street:streetPage,edition,practice,search,look:lookPage,academy,lesson,compare,designer,style:stylePage,object:objectPage,
  closet,board,garment,inspire,imitate,weekly,archive,issue:issuePage,me,saved,notes,about,license
};
function setQuery(value){
  route.query=value;
  const input=$('#searchInput');if(input.value!==value)input.value=value;
  $('#results').innerHTML=searchResults(route);
  $('[data-act="query"]',$('.searchbox')).classList.toggle('invisible',!value);
  window.scrollTo(0,0);
}
function setSlide(n){
  route.amount=Number(n);$('#slide').value=n;
  $('.compare-live').style.setProperty('--portion',n+'%');
}
function afterRender(r,stay){
  afterLibrary(r);
  if(r.name==='street')bindStreet(r);
  if(r.name==='search'){
    const input=$('#searchInput');
    input.oninput=()=>setQuery(input.value);
    input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)input.blur()};
    if(!r.entered&&!stay)input.focus({preventScroll:true});r.entered=true;
  }
  if(r.name==='compare')$('#slide').oninput=e=>setSlide(e.target.value);
  if(r.name==='garment')bindGarment(r);
  if(r.name==='board')bindBoard(r);
  if(r.name==='license')$$('[data-license]').forEach(async el=>{
    try{el.textContent=await (await fetch('vendor/'+el.dataset.license)).text()}
    catch{el.textContent='许可文件未能加载。'}
  });
  for(const el of $$('.facets .active,.catbar .active')){
    const rect=el.getBoundingClientRect(),p=el.parentElement,pr=p.getBoundingClientRect();
    if(rect.right>pr.right)p.scrollLeft=rect.right-pr.right+10;
  }
}
function visitLook(id){
  const n=Number(id);if(!lookOf(n))return;
  mutate('seen',[n,...state.seen.filter(i=>i!==n)].slice(0,16));
  navigate('look',{id:n});
}
function external(url){
  const u=new URL(url);
  if(!F.codes.some(code=>F.articleId(code,url))&&![...D.designers.map(d=>d.url),'https://metmuseum.github.io/'].includes(url)&&
      !/^https:\/\/www\.metmuseum\.org\/art\/collection\/search\/[0-9]+$/.test(url))return;
  if(window.Guanyi){if(!window.Guanyi.openLink(u.href))toast('没有可打开此页面的浏览器')}
  else window.open(u.href,'_blank','noopener,noreferrer');
}
const actions={
  ...streetActions,...editionActions,
  retryPhoto:i=>{
    const button=$('.street-photo[data-val="'+i+'"]');
    const picture=button&&$('img',button);
    if(!picture)return;
    button.dataset.act='zoomStreet';picture.classList.remove('unavailable');
    const x=workOf(route.id);
    if(x)picture.alt=F.caption(x);
    picture.src=picture.src;
  },
  back,close:()=>closeSheet(),tab:name=>tab(name),
  search:()=>navigate('search',{filter:{...route.filter},query:''}),
  saved:()=>navigate('saved'),savedTab:kind=>{route.kind=kind;render()},save:toggleSaved,
  query:value=>{setQuery(value);if(!value)$('#searchInput').focus();else $('#searchInput').blur()},
  occasion:v=>{if(v==='精选')delete route.filter.场合;else route.filter.场合=v;route.batch=0;render()},
  unset:k=>{delete route.filter[k];route.batch=0;render()},
  clearFilter:()=>{route.filter={};route.batch=0;render()},
  resetSearch:()=>{route.filter={};route.query='';render();$('#searchInput').focus()},
  filter:openFilters,swap:()=>{route.batch=(route.batch||0)+1;refresh()},
  look:visitLook,pin:n=>choosePin(+n),prevPin:()=>choosePin((route.pin||0)-1),
  nextPin:()=>choosePin((route.pin||0)+1),color:copyText,
  zoomLook:id=>zoom(lookOf(id).src,lookOf(id).name),
  note:editNote,saveNote:key=>{const text=$('#note').value.trim();if(!text){toast('请先写下你的观察');return}saveNote(key,text)},
  deleteNote:key=>confirmAction('删除笔记？','这条观察将从本机移除。','删除',()=>saveNote(key,'')),
  notes:()=>navigate('notes'),schoolTab:s=>{route.section=s;render()},
  lessons:()=>tab('academy'),
  lesson:id=>navigate('lesson',{id:+id}),
  answer:v=>{
    if(route.answer===+v)return;
    route.answer=+v;
    if(lessonOf(route.id).answer===+v&&!state.done.includes(route.id))mutate('done',[...state.done,route.id]);
    refresh();
    const quiz=$('.quiz');if(quiz.getBoundingClientRect().bottom>innerHeight)quiz.scrollIntoView({block:'end'});
  },
  advance:id=>{if(+id===D.lessons.length){tab('academy');return}route={name:'lesson',id:+id+1};render()},
  compare:id=>navigate('compare',{id:+id}),slide:setSlide,style:id=>navigate('style',{id:+id}),
  designer:id=>navigate('designer',{id:+id}),external,
  metTerm:v=>{route.metTerm=v;route.metMessage='';render()},
  moreMet:fetchMuseum,object:id=>navigate('object',{id:+id}),
  zoomMet:id=>zoom(metFind(id).src,metTitle(metFind(id))),
  archive:()=>navigate('archive'),issue:id=>navigate('issue',{id}),
  theme:v=>{if(mutate('theme',v)){applyTheme(v);refresh()}},
  prefs:v=>{if(mutate('prefs',v))refresh()},
  about:()=>navigate('about'),license:()=>navigate('license'),
  clearSeen:()=>confirmAction('清空最近浏览？','收藏和笔记会保留。','清空',()=>{mutate('seen',[]);refresh()}),
  closetTab:v=>{route.mode=v;route.type='';render()},
  closetFilter:v=>{route.type=v==='全部'?'':v;refresh()},
  photo:()=>{if(!database){toast('本机存储不可用');return}$('#file').click()},
  garment:editGarment,trim:()=>setThreshold(32),original:()=>setThreshold(0),
  wear:n=>{const g=route.draft;g.wears=clamp(g.wears+Number(n),0,99999);route.dirty=true;
    $('#wearCount').textContent=g.wears;$('#cost').textContent=priceLine(g)},
  saveGarment:()=>saveGarment(false),styleGarment:()=>saveGarment(true),deleteGarment,
  inspire:id=>navigate('inspire',{id}),inspireOcc:v=>{route.occasion=v==='全部'?'':v;render()},
  lockedMatch:id=>navigate('imitate',{id:+id,lock:route.id}),
  imitate:id=>navigate('imitate',{id:+id}),matchMode:v=>{route.samples=v==='示例衣物';refresh()},
  matchedBoard:ids=>startBoard(ids.split(',')),
  newBoard:()=>startBoard([],{mode:route.mode==='示例'||!state.garments.length?'示例':'我的衣物'}),
  demoBoard:()=>startBoard(['s2','s6','s7','s8'],{title:'浅蓝与米白',occasion:'通勤'}),
  sampleBoard:id=>startBoard([id]),openBoard:reopen,
  boardMode:v=>{route.mode=v;refresh()},addPiece,tool:boardTool,
  focusPiece:id=>{route.focus=+id;$$('.boardpiece').forEach((el,i)=>el.classList.toggle('focus',i===+id))},
  saveBoard:boardSave,confirmBoard:()=>commitBoard(),saveAs:()=>commitBoard(true),deleteBoard
};
document.addEventListener('click',e=>{
  if(e.target===overlay){closeSheet();return}
  const el=e.target.closest('[data-act]');if(!el||el.disabled)return;
  if(!overlay.hidden&&!overlay.contains(el))return;
  const a=el.dataset.act;if(!Object.prototype.hasOwnProperty.call(actions,a))return;
  if(route.busy)return;
  actions[a](el.dataset.val);
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();back();return}
  if(e.key!=='Tab'||overlay.hidden)return;
  const focus=$$('button,input,textarea,select',overlay).filter(el=>!el.disabled);
  if(e.shiftKey&&document.activeElement===focus[0]){e.preventDefault();focus[focus.length-1].focus()}
  else if(!e.shiftKey&&document.activeElement===focus[focus.length-1]){e.preventDefault();focus[0]?.focus()}
});
document.addEventListener('error',e=>{
  const image=e.target;if(image?.tagName!=='IMG'||!/^\/(?:live|editor)\//.test(image.getAttribute('src')||''))return;
  const full=photoOriginals.get(image.getAttribute('src'));
  if(full){image.src=full;return}
  image.classList.add('unavailable');image.alt='图片暂不可用，联网后重新打开';
  const photo=image.closest('.street-photo');
  if(photo){
    photo.dataset.act='retryPhoto';
    image.alt='图片暂不可用，轻触重试';
  }
},true);
$('#file').onchange=e=>{const f=e.target.files[0];e.target.value='';newPhoto(f)};
function onResume(){
  const newWeek=updateWeekly();
  if(['weekly','archive'].includes(route.name)){
    if(newWeek)updateLiveView();
    if(live.loaded)refreshJournal();
  }
}
window.gyResume=onResume;
document.addEventListener('visibilitychange',()=>{if(!document.hidden)onResume()});
setInterval(()=>{if(!document.hidden)onResume()},60000);
applyTheme(state.theme);updateWeekly();render();startLibrary();
loadGarments().then(()=>{if(['closet','imitate','board'].includes(route.name))refresh()}).catch(()=>toast('本机衣橱暂时不可用'));
