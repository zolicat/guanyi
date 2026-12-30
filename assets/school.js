'use strict';
function mediaRow(action,value,src,title,desc,detail='',className=''){
  return btn(action,value,`${src?img(src,title):''}<div class="grow"><b>${esc(title)}</b><small>${esc(desc)}</small>${detail}</div>${icon('chevron-right',17)}`,'mediarow '+className);
}
function lessonLink(l){
  return mediaRow('lesson',l.id,lookOf(l.look).src,l.title,`第 ${pad(l.id)} 课　·　${l.tag}${state.done.includes(l.id)?'　✓ 已完成':''}`);
}
function compareLink(comp){
  return mediaRow('compare',comp.id,'img/trial'+comp.before+'.webp',comp.title,'左右滑动，比较两种穿法');
}
function designerLink(d){
  return mediaRow('designer',d.id,'',d.name,d.title+'　/　'+d.series);
}
const schoolTabs=['课程','风格','设计师','馆藏','手记'];
function academy(r){
  const current=r.section||schoolTabs[0];
  let body='';
  switch(current){
    case '课程':{
      const unfinished=D.lessons.find(l=>!state.done.includes(l.id));
      body=section('对照练习')+`<div class="compareGrid">${D.comparisons.map(c=>btn('compare',c.id,
        `<div class="two">${[c.before,c.after].map((i,k)=>img('img/trial'+i+'.webp',k?c.right:c.left,'',true)).join('')}</div>
        <div class="compareLabel">${esc(c.title)}${icon('arrow-right',17)}</div>`,'compareCard')).join('')}</div>`+
        section('穿衣基础',tag(state.done.length+' / '+D.lessons.length+' 课'))+
        `<div class="progress"><i style="width:${state.done.length/D.lessons.length*100}%"></i></div>`+
        (unfinished&&state.done.length>0?go('lesson',unfinished.id,'继续学习「'+unfinished.tag+'」'):'')+
        D.lessons.map(lessonLink).join('');
      break;
    }
    case '风格':body=section('日常风格')+D.styles.map(s=>mediaRow('style',s.id,D.looks.find(l=>l.styles[0]===s.name).src,s.name,s.title,'','tall')).join('');break;
    case '设计师':body=section('设计观察')+para('从一处细节读一组作品。带着问题翻看品牌原册，再用自己的衣服做一次练习。')+
      D.designers.map(designerLink).join('')+hint('打开原册会前往品牌官网，外部资料可能随季节更换。');break;
    case '馆藏':body=museumSection(r);break;
    case '手记':body=studyContents();break;
  }
  return header('学院',ib('notes','','notebook','我的笔记'),'STUDY')+
    `<div class="channels">${facets(schoolTabs,current,'schoolTab')}</div>${body}`;
}
function lesson(r){
  const l=lessonOf(r.id),a=lookOf(l.look),b=lookOf(l.other);
  const answered=Number.isInteger(r.answer),correct=r.answer===l.answer,done=state.done.includes(l.id);
  const compare=D.comparisons.find(c=>c.lesson===l.id);
  return bar('穿衣基础',savedButton('lesson.'+l.id))+
    `<article class="reading"><div class="kicker">LESSON ${pad(l.id)}　/　${l.tag}</div><h1>${l.title}</h1>
     ${para(l.lead)}<div class="two figures">${[a,b].map(k=>btn('look',k.id,img(k.src,k.name,'',true)+`<small>${k.name} ${icon('arrow-up-right',14)}</small>`)).join('')}</div>
     ${section('对照着看')}${para(l.example)}${compare?compareLink(compare):''}${quote('今日练习',l.task)}
     <div class="quiz">${section('想一想')}${para(l.question)}
       ${l.choices.map((s,i)=>btn('answer',i,`<em>${i?'B':'A'}</em>${esc(s)}${r.answer===i?icon(correct?'circle-check':'rotate',19):''}`,'answer'+(r.answer===i?' active':''),selected(r.answer===i))).join('')}
       ${answered?quote(correct?'答对了':'换个角度再想想',l.why):''}
     </div>
     ${done||correct?btn('advance',l.id,(done?'已完成 · ':'完成本课 · ')+(l.id===D.lessons.length?'回到学院':'下一课')+icon('arrow-right',17),'primary block'):hint('答对小测后即可记录本课进度。')}
     ${noteBlock('lesson.'+l.id)}</article>`;
}
function compare(r){
  const c=D.comparisons[r.id-1],value=r.amount??50;
  return bar('对照练习',savedButton('compare.'+r.id))+
    `<article class="reading compare-reader"><h1>${c.title}</h1>
      <div class="compare-live" style="--portion:${value}%">
        ${img('img/trial'+c.after+'.webp',c.right,'',true)}${img('img/trial'+c.before+'.webp',c.left,'before',true)}
        <div class="cut"><span>${icon('arrows-exchange-2',22)}</span></div>
        <input type="range" min="0" max="100" aria-label="左右拖动对比穿法" value="${value}" id="slide">
      </div>
      <div class="compare-actions">${btn('slide',100,c.left,'textlink')}<span>左右拖动</span>${btn('slide',0,c.right,'textlink')}</div>
      ${para(c.text)}${lessonLink(lessonOf(c.lesson))}${noteBlock('compare.'+r.id)}</article>`;
}
function stylePage(r){
  const s=D.styles[r.id-1];
  return bar('日常风格',savedButton('style.'+s.id))+`<article class="reading"><div class="kicker">STYLE　/　${s.name}</div>
    <h1>${s.title}</h1>${para(s.text)}${cards(D.looks.filter(k=>k.styles.includes(s.name)))}${noteBlock('style.'+s.id)}</article>`;
}
function designer(r){
  const d=D.designers[r.id-1];
  return bar('设计观察',savedButton('designer.'+d.id))+`<article class="reading"><div class="kicker">${esc(d.series)}</div>
    <h1>${esc(d.name)}</h1>${section(d.title)}${para(d.study)}${btn('external',d.url,'浏览品牌原册 '+icon('external-link',17),'primary block')}
    ${hint('将用系统浏览器打开 '+new URL(d.url).hostname)}
    ${quote('回到自己的衣橱',d.task)}${section('延伸练习')}${mediaRow('look',d.look,lookOf(d.look).src,lookOf(d.look).name,'观衣搭配示意 · 非品牌原图','','tall')}
    ${noteBlock('designer.'+d.id)}</article>`;
}
const metTerms={coat:'大衣',jacket:'夹克',dress:'连衣裙',shoes:'鞋履',suit:'套装',shawl:'披肩',hat:'帽饰'};
const metSource=id=>'https://www.metmuseum.org/art/collection/search/'+Number(id);
const museumItems=()=>[...state.met,...MUSEUM];
const metFind=id=>museumItems().find(i=>i.id===Number(id));
const metTitle=i=>Object.entries(metTerms).find(([term])=>term===i.title.toLowerCase())?.[1]||i.title;
const metCard=m=>`<article class="lookcard museum-object">${btn('object',m.id,`<div class="frame">${img(m.src,metTitle(m))}</div>
  <div class="cardtitle">${esc(metTitle(m))}</div><div class="meta">${esc(m.date||m.culture||m.number)}</div>`,'cardbody')}${savedButton('object.'+m.id,'over')}</article>`;
function museumSection(r){
  const current=r.metTerm||'coat',all=museumItems();
  const shown=r.metTerm?all.filter(m=>m.term===current||m.title.toLowerCase().includes(current)):all;
  const busy=!!museumRequest;
  return section('服饰典藏',tag('The Met'))+hint('大都会艺术博物馆开放馆藏。内含 14 件离线作品，可按类别在线补充。')+
   `<div class="metcats">${btn('metTerm','','全部','chip'+(!r.metTerm?' active':''))}${Object.entries(metTerms).map(([k,v])=>btn('metTerm',k,v,'chip'+(k===r.metTerm?' active':''))).join('')}</div>
    <div class="onlinebar">${btn('moreMet',current,icon(busy?'refresh':'cloud-download',19)+(busy?'正在查找'+metTerms[museumRequest]+'…':'在线补充'+metTerms[current]+'馆藏'),'secondary block',busy?'disabled':'')}
    <div id="metStatus" role="status">${hint(r.metMessage||'点按后只向博物馆请求公开资料和图片。')}</div></div>`+
   (shown.length?`<div class="looks grid">${shown.map(metCard).join('')}</div>`:empty('本机暂无该类馆藏','点击上方按钮，在线查找公开作品。'));
}
let museumRequest='';
async function fetchMuseum(term){
  if(!Object.hasOwnProperty.call(metTerms,term)||museumRequest)return;
  const active=route,offset=Number(state.pages[term]||0);
  const old=new Set(museumItems().map(v=>v.id));
  museumRequest=term;active.metMessage='仅收录来源注明为公版且配有图片的服饰。';refresh();
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),60000);
  try{
    const res=await fetch('/live/catalog/'+term+'/'+offset+'.json',{signal:controller.signal});
    if(!res.ok)throw new Error('offline');
    const batch=await res.json();
    if(!Array.isArray(batch.items)||!Number.isInteger(batch.next))throw new Error('bad format');
    const items=batch.items.filter(m=>Number.isSafeInteger(m.id)&&!old.has(m.id)&&
      typeof m.title==='string'&&m.src==='/live/image/'+m.id+'.jpg').map(m=>({...m,term}));
    if(items.length&&!mutate('met',[...items,...state.met]))throw new Error('quota');
    mutate('pages',{...state.pages,[term]:batch.next});
    active.metMessage=(items.length?'新增 '+items.length+' 件'+metTerms[term]+'馆藏。':'本批暂无新的公版作品。')+
      (batch.failed?'有 '+batch.failed+' 件暂时未能读取。':'')+
      (batch.next===0?'已到这一类别末尾。':'可继续查看下一批。');
  }catch(e){
    active.metMessage=e.message==='quota'?'存储空间不足，未能保存新增馆藏。':'暂时连不上博物馆，已收录的内容仍可查看。稍后可重试。';
  }finally{
    clearTimeout(timer);museumRequest='';
    if(route===active&&route.section==='馆藏')refresh();
    else if(route.name==='academy'&&route.section==='馆藏')refresh();
    else toast(active.metMessage);
  }
}
function objectPage(r){
  const m=metFind(r.id);
  if(!m)return bar('馆藏')+empty('本机没有这件作品','请回学院查看其他馆藏。');
  const info=[['作品名',m.title],['年代',m.date],['文化',m.culture],['作者',m.artist],['材质',m.medium],['馆藏编号',m.number],['入藏信息',m.credit]];
  return bar('服饰典藏',savedButton('object.'+r.id))+`<article class="reading">${btn('zoomMet',r.id,img(m.src,m.title,'',true)+icon('zoom-in',22),'museum-main')}
    <div class="kicker">THE MET  /  COSTUME INSTITUTE</div><h1>${esc(metTitle(m))}</h1>
    <dl>${info.filter(a=>a[1]).map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
    ${quote('观察练习',/shoe/i.test(m.title)?'观察鞋面开口、鞋尖和鞋跟。换成你常穿的裤子，鞋的哪些部分还看得见？':'从领口开始，沿轮廓找出第一次转弯的位置。它离自然腰线有多远？哪些部分依靠面料，哪些部分依靠结构？')}
    ${btn('external',metSource(m.id),'查看馆方原始条目 '+icon('external-link',16),'secondary block')}
    ${hint('The Metropolitan Museum of Art · Open Access · 公版作品')}
    ${noteBlock('object.'+m.id)}</article>`;
}
function issueNo(m){return m.index<0?'预览刊':'第 '+pad(m.index+1)+' 期'}
function issues(){
  return Object.values(state.issues).filter(v=>v.date<=published).sort((a,b)=>b.date.localeCompare(a.date));
}
function issueLink(m){
  return mediaRow('issue',m.date,lookOf(m.looks[0]).src,m.title,issueNo(m)+' · '+dateDisplay(m.date));
}
function issuePage(r){
  const m=state.issues[r.id];
  if(!m)return bar('本周穿衣')+empty('本机暂无该期','请查看其他期刊。');
  return bar('本周穿衣',savedButton('issue.'+m.date))+
    `<article class="reading"><div class="kicker">${issueNo(m)}　/　${dateDisplay(m.date)}</div>
    <h1>${esc(m.title)}</h1>${para(m.lead)}
    ${btn('look',m.looks[0],img(lookOf(m.looks[0]).src,lookOf(m.looks[0]).name,'',true),'issue-photo')}
    ${section('从面料看起')}${para(m.material)}${go('look',m.looks[0],'查看这套搭配的细节')}
    ${section('延伸搭配')}${cards(m.looks.slice(1).map(lookOf))}
    ${quote('本周练习',m.exercise)}${lessonLink(lessonOf(m.lesson))}${designerLink(D.designers[m.designer-1])}
    ${noteBlock('issue.'+m.date)}${go('archive','','浏览往期')}</article>`;
}
const entryNames={street:'实拍',edition:'周刊',practice:'穿衣练习',look:'搭配',color:'色卡',lesson:'课程',object:'馆藏',compare:'对照',style:'风格',designer:'设计',issue:'周刊'};
function entry(key){
  const at=key.indexOf('.'),kind=key.slice(0,at),id=key.slice(at+1);
  let title='',src='';
  switch(kind){
    case 'street':{const item=workOf(id);if(item){title=F.caption(item);src=previewPhoto(item)}break}
    case 'edition':{const ed=live.index[id];if(ed){title=ed.title;src=previewPhoto((ed.pair||ed.picks)[0])}break}
    case 'practice':{const t=D.features[Number(id)];if(t){title=t.title;src=lookOf(t.look).src}break}
    case 'color': case 'look':{const l=lookOf(id);title=l?.name;src=l?.src;break}
    case 'lesson':{const l=lessonOf(id);title=l?.title;src=lookOf(l?.look)?.src;break}
    case 'object':{const m=metFind(id);if(m){src=m.src;title=metTitle(m)+' '+m.date}break}
    case 'compare':{const c=D.comparisons[id-1];title=c?.title;src='img/trial'+c?.before+'.webp';break}
    case 'style':{title=D.styles[id-1]?.title;break}
    case 'designer':{title=D.designers[id-1]?.name;break}
    case 'issue':{const m=state.issues[id];title=m?.title;src=lookOf(m?.looks[0])?.src;break}
  }
  return {title,src,id,kind,tag:entryNames[kind]};
}
function saved(r){
  const saved=state.pins.filter(k=>entry(k).title);
  const tabs=['全部',...new Set(saved.map(k=>entry(k).tag))];
  const current=tabs.includes(r.kind)?r.kind:'全部';
  const list=saved.filter(k=>current==='全部'||entry(k).tag===current);
  return bar('我的收藏')+(saved.length?`<div class="channels">${facets(tabs,current,'savedTab')}</div>`+
    list.map(key=>{
      const v=entry(key);return `<div class="row savedline">${mediaRow(v.kind==='color'?'look':v.kind,v.id,v.src,v.title,v.tag,v.kind==='color'?colorBar(lookOf(v.id)):'')}${savedButton(key)}</div>`;
    }).join(''):empty('还没有收藏','在搭配、课程、色卡或馆藏旁轻触书签，喜欢的内容会留在这里。',btn('tab','home','去发现','primary')));
}
function notes(){
  const list=Object.entries(state.notes).filter(([key])=>entry(key).title).sort((a,b)=>b[1].time-a[1].time);
  return bar('观察笔记')+(list.length?list.map(([key,v])=>{
    const a=entry(key);
    return `<article class="noteitem"><div class="row">${btn(a.kind,a.id,esc(a.title)+icon('arrow-up-right',15),'textlink grow')}${ib('note',key,'pencil','编辑笔记')}</div><p class="multiline prose">${esc(v.text)}</p>${hint(new Date(v.time).toLocaleDateString('zh-CN')+' · '+a.tag)}</article>`;
  }).join(''):empty('写下第一条观察','看到喜欢的细节，点搭配或课程里的「记一笔」就能留下一条笔记。',btn('tab','academy','去学院','primary')));
}
function me(){
  const notes=Object.keys(state.notes).length;
  return header('我的','','LIBRARY')+
    `<div class="counts">${[['saved',state.pins.length,'收藏'],['notes',notes,'笔记'],['lessons',state.done.length,'已学课程'],['tab',state.boards.length,'搭配簿']].map(([a,n,t])=>btn(a,a==='tab'?'closet':'',`<strong>${n}</strong><small>${t}</small>`)).join('')}</div>
    ${state.seen.length?section('最近看过',btn('clearSeen','','清空','textlink'))+`<div class="strip recent">${state.seen.map(lookOf).filter(Boolean).map(l=>btn('look',l.id,img(l.src,l.name))).join('')}</div>`:''}
    ${section('外观')}<div class="themes">${themes.map(([id,label,bg,accent])=>btn('theme',id,`<span style="background:${bg};color:${accent}">衣 <em>Aa</em></span>${label}${state.theme===id?icon('check',15):''}`,
      state.theme===id?'chosen':'',selected(state.theme===id))).join('')}</div>
    ${section('首页偏好')}${chips(['全部','女装','男装'],state.prefs,'prefs')}${hint('回到发现时默认使用，随时可在筛选中切换。')}
    ${section('关于')}${mediaRow('about','','','关于观衣','版本 2.0.0 · 内容来源与隐私')}
    ${mediaRow('license','','','开放许可','字体、图标和开放馆藏')}`;
}
function about(){
  return bar('关于观衣')+`<article class="reading"><div class="kicker">GUANYI　/　2.0.0</div><h1>观衣</h1>
  ${para('从日常衣着里看比例、颜色、材质和人的活动。挑一套喜欢的造型，在自己的衣橱里找到它的穿法。')}
  ${section('图像说明')}${para('实拍使用 FUDGE、men’s FUDGE 与 MEN’S NON-NO 公开订阅中的原站图片。栏目归类和刊登日以来源为准。穿衣手记、对照练习与示例单品使用 AI 教学示意图。学院的服饰典藏使用大都会艺术博物馆的开放馆藏。品牌原册在浏览器中查看。')}
  ${section('周刊')}${para('每周日北京时间 18 点截稿，联网读取观衣周刊的公开目录。来源不足时保留上期。原有 52 篇练习可在学院阅读，历史本机刊与收藏继续保留。')}
  ${section('本机数据')}${para('只读取你主动选择的照片。衣物照片、搭配簿、偏好、笔记与浏览记录均保存在本机。卸载或清除应用数据会移除它们。')}
  ${para('实拍由原刊提供，打开相应栏目会访问原刊和图片主机。周刊访问 GitHub 公开索引及原站图片。文字和链接存到本机，图片缓存可能被清理。在馆藏页主动点按在线补充时，会向大都会艺术博物馆请求公开目录和图片。已添加的在线图片若缓存被清理，再次浏览时会尝试联网恢复。无广告与统计服务。')}
  ${go('license','','查看开放许可')}</article>`;
}
function license(){
  return bar('开放许可')+`<article class="reading">${section('大都会艺术博物馆')}
  ${para('The Metropolitan Museum of Art · Open Access (CC0)。每件作品附馆藏编号、入藏信息和原始条目。')}
  ${go('external','https://metmuseum.github.io/','馆藏开放接口说明')}
  ${section('开源组件')}${[['Noto Serif SC','Noto-OFL.txt'],['Tabler Icons','Tabler-MIT.txt'],['观物 Guanwu','Guanwu-MIT.txt']].map(([t,f])=>`<details><summary>${t}</summary><pre data-license="${f}"></pre></details>`).join('')}</article>`;
}
