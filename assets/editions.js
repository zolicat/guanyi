'use strict';
function studyContents(){
  return section('穿衣练习',tag(D.features.length+' 篇'))+
    hint('从原版周刊选题中任选一篇，用自己已有的衣物试一遍。')+
    D.features.map((x,i)=>mediaRow('practice',i,lookOf(x.look).src,x.title,'练习 '+pad(i+1)+'　·　'+D.lessons[x.lesson].tag)).join('');
}
function practice(r){
  const t=D.features[+r.id];
  if(!t)return bar('穿衣练习');
  return bar('穿衣练习',savedButton('practice.'+r.id))+`<article class="reading">
    <div class="kicker">练习　/　${pad(+r.id+1)}</div><h1>${esc(t.title)}</h1>${para(t.text)}
    ${btn('look',t.look,img(lookOf(t.look).src,t.title,'',true),'issue-photo')}
    ${section('从面料看起')}${para(t.material)}${go('look',t.look,'阅读穿衣手记')}
    ${quote('动手试试',t.practice)}${lessonLink(D.lessons[t.lesson])}${designerLink(D.designers[t.designer])}
    ${noteBlock('practice.'+r.id)}${hint('示意图由 AI 生成。')}</article>`;
}
function editionLink(ed){
  const x=(ed.pair||ed.picks)[0];
  return mediaRow('edition',ed.date,previewPhoto(x),ed.title,dateDisplay(ed.date)+
    (ed.backfill?'　·　回溯选刊':'')+(live.editions[ed.date]?'　·　正文已存':''));
}
function refreshIssues(){
  return btn('checkJournal','',icon('refresh',16)+(live.loading?'更新中':'更新目录'),'textlink',live.loading?'disabled':'');
}
function weekly(){
  const index=orderedIndex(),first=index[0];
  const old=issues();
  const head=header('周刊',ib('archive','','archive','往期归档'),'WEEKLY');
  const label=!live.loaded||live.loading?'正在接收目录':!first?'本周穿衣':first.date===published?'本周穿衣':'最近一期';
  const toolbar=`<div class="issue-top"><span>${label}</span><span class="push"></span>${refreshIssues()}</div>`;
  let main='';
  if(first){
    const issue=live.editions[first.date],pair=first.pair||first.picks.slice(0,2);
    main=`<article class="journal edition-front">
      ${btn('edition',first.date,pair.map(x=>img(previewPhoto(x),F.caption(x),'',true)).join(''),'edition-pair')}
      <div><div class="kicker">${dateDisplay(first.date)}　/　${first.backfill?'回溯选刊':'原刊选读'}</div>
      <h1>${esc(first.title)}</h1>
      ${issue?para(issue.intro):hint(live.errorDays.has(first.date)?'仍有目录，正文尚未读取。':'正在读取本期选出的搭配…')}
      ${btn('edition',first.date,(first.date===published?'阅读本期':'阅读这一期')+icon('arrow-narrow-right',20),'primary')}</div></article>`;
    if(issue)main+=quote('本周练习',issue.exercise);
    if(first.date!==published)main+=hint(dateDisplay(published)+' 的新刊尚未收到，当前保留上一份可读内容。');
  }else if(!live.loaded||live.loading){
    main='<div class="grid awaiting" aria-label="正在读取周刊"><div></div><div></div></div>';
  }
  const draft=(!first||first.date!==published)?feedList({}).filter(x=>F.inIssue(x.time,published)).slice(0,4):[];
  if(draft.length)main+=section('原刊选读',tag('同周刊登'))+hint('从本机已收录的实拍中选取，尚未编入正式周刊。')+streetGrid(draft);
  if(!first&&!live.loading)main+=btn('tab','home','浏览原刊实拍','secondary block')+go('openStudies','','翻阅 52 篇穿衣练习');
  return head+toolbar+(live.warning?hint(live.warning):'')+main+
    section('往期归档',go('archive','','全部期刊'))+index.slice(1,5).map(editionLink).join('')+
    (index.length<2&&old.length?old.slice(0,2).map(issueLink).join(''):'')+
    hint('北京时间每周日 18 点截稿。从男女装杂志选取本周实拍和城市街拍，缺稿时保留上期。正文首次打开后保存在本机，图片按需缓存。')+
    (live.limited?hint('本机离线储存不可用，期刊可能无法保留。'):'');
}
function edition(r){
  const doc=live.editions[r.id],heading=bar('本周穿衣',doc?savedButton('edition.'+r.id):'');
  if(!doc)return heading+(live.errorDays.has(r.id)?empty('本期暂未读取','目录仍在本机，联网后可以继续。',
    btn('retryEdition',r.id,'重新读取','secondary')):hint('正在读取本期…'));
  return heading+`<article class="reading"><div class="kicker">${dateDisplay(doc.date)}　/　${doc.backfill?'回溯选刊':'穿衣周刊'}</div>
    <h1>${esc(doc.title)}</h1>${para(doc.intro)}
    ${section('本期穿搭',tag(doc.picks.length+' 组'))}${streetGrid(doc.picks)}
    ${quote('本周练习',doc.exercise)}${noteBlock('edition.'+doc.date)}
    ${go('archive','','翻阅其他期刊')}${hint('作品按原刊发布日期选入。点击每组图片查看来源、同组照片和原文。')}</article>`;
}
function archive(r){
  const index=orderedIndex(),old=issues(),limit=r.limit||18;
  return bar('期刊归档',refreshIssues())+section('本周穿衣',tag('共 '+index.length+' 期'))+
    (live.warning?hint(live.warning):'')+
    (index.length?index.slice(0,limit).map(editionLink).join(''):hint(live.loading?'正在接收目录…':'暂时未收录网络周刊。'))+
    (index.length>limit?btn('older','','查看更早期刊','secondary block'):'')+
    (old.length?section('原版本机刊',tag(old.length+' 期'))+old.map(issueLink).join(''):'')+
    go('openStudies','','学院 · 查看穿衣练习');
}
const editionActions={
  practice:id=>navigate('practice',{id}),openStudies:()=>navigate('academy',{section:'手记'}),
  checkJournal:()=>refreshJournal(true),edition:id=>navigate('edition',{id}),
  retryEdition:id=>{fetchEdition(id);refresh()},
  older:()=>{route.limit=(route.limit||18)+18;refresh()}
};
