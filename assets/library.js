'use strict';
// Feed metadata and issue text are independent of the user's closet database.
// The native cache holds photographs. Only public text and links reach this store.
const live={
  streams:{},works:new Map(),index:{},editions:{},pending:new Set(),failures:new Set(),
  loaded:false,cache:null,limited:false,checked:0,requested:0,warning:'',loading:false,
  fetching:new Set(),errorDays:new Set(),invalid:false,dirty:false
};
const F=GYFeeds;
const livePhoto=(url)=>'/editor/photo/'+btoa(url).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const photoOriginals=new Map();
function previewPhoto(x,index=0){
  const full=livePhoto(x.photos[index]);
  if(!x.previews?.[index])return full;
  const preview=livePhoto(x.previews[index]);
  photoOriginals.set(preview,full);
  return preview;
}
const sourceOf=x=>F.sources[x.source];
const workOf=id=>live.works.get(id);
function remember(items){
  for(const x of items){
    const old=live.works.get(x.id);
    if(!old||old.photos.length<=x.photos.length)live.works.set(x.id,x);
  }
}
// Different articles can use the same cover. Saved outfits and notes refer to
// the article ID, so deduplicate covers only when constructing the visible list.
function keepArticles(previous,incoming){
  const records=new Map(previous.map(x=>[x.id,x]));
  for(const x of incoming){
    if(!x)continue;
    const old=records.get(x.id);
    if(!old||old.photos.length<=x.photos.length)records.set(x.id,x);
  }
  return [...records.values()].sort((a,b)=>b.time-a.time);
}
function storeLive(key,value){
  if(!live.cache)return;
  try{
    const tx=live.cache.transaction('library','readwrite');
    tx.objectStore('library').put({key,value});
    tx.onabort=tx.onerror=()=>{live.limited=true};
  }catch{live.limited=true}
}
function restore(key,value){
  if(!value)return;
  if(F.codes.includes(key)&&Array.isArray(value.items)){
    const items=keepArticles([],value.items.map(F.normalize)).filter(x=>x.source===key&&x.time<=Date.now());
    remember(items);
    live.streams[key]={items,next:Number.isSafeInteger(value.next)&&value.next>=0&&value.next<=120?value.next:2,
      checked:Number(value.checked)||0,attempt:0};
  }else if(key==='index'){
    live.index=F.readIndex(value.data);live.checked=Number(value.checked)||0;
  }else if(F.validDate(key)){
    const data=F.readIssue(value);
    if(data?.date===key){
      live.editions[key]=data;remember(data.picks);
      if(!live.index[key])live.index[key]=data;
    }
  }
}
function readLibrary(){
  return new Promise(resolve=>{
    try{
      const request=indexedDB.open('guanyi.editorial',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('library',{keyPath:'key'});
      request.onerror=request.onblocked=()=>{live.limited=true;resolve()};
      request.onsuccess=()=>{
        live.cache=request.result;
        live.cache.onversionchange=()=>live.cache.close();
        try{
          const readAll=live.cache.transaction('library','readonly').objectStore('library').getAll();
          readAll.onsuccess=()=>{
            const rows=readAll.result;
            for(const {key,value} of rows.sort((a,b)=>Number(b.key==='index')-Number(a.key==='index'))){
              try{restore(key,value)}catch{live.invalid=true}
            }
            resolve();
          };
          readAll.onerror=()=>{live.limited=true;resolve()};
        }catch{live.limited=true;resolve()}
      };
    }catch{live.limited=true;resolve()}
  });
}
const visibleLive=()=>['weekly','archive','edition','street','saved','notes'].includes(route.name)||
  (route.name==='home'&&route.channel!=='穿衣手记');
function updateLiveView(){
  if(!visibleLive())return;
  if(!overlay.hidden||document.activeElement?.matches('#streetQuery')){live.dirty=true;return}
  live.dirty=false;
  refresh();
}
let libraryReady;
function startLibrary(){
  libraryReady=readLibrary().then(()=>{
    live.loaded=true;
    updateLiveView();
  });
}
async function publicData(path){
  const controller=new AbortController(),handle=setTimeout(()=>controller.abort(),31000);
  try{
    const res=await fetch('/editor/'+path,{cache:'no-store',credentials:'omit',signal:controller.signal});
    if(!res.ok)throw Error('Unavailable');
    return path.endsWith('.json')?await res.json():await res.text();
  }finally{clearTimeout(handle)}
}
function fresh(timestamp,age){
  const delta=Date.now()-timestamp;
  return delta>=0&&delta<age;
}
function activeSources(r){
  if(F.codes.includes(r.column))return [r.column];
  return F.codes.filter(k=>!['女装','男装','街拍'].includes(r.channel)||F.channel(k)===r.channel);
}
function feedList(r){
  const all=F.balanced(F.merge(...activeSources(r).map(k=>live.streams[k]?.items||[])));
  const terms=(r.terms||'').toLowerCase().trim().split(/\s+/).filter(Boolean);
  if(!terms.length)return all;
  return all.filter(x=>{
    const s=sourceOf(x);
    const haystack=[F.channel(x.source),s.type,s.name,x.city,...x.tags].join(' ').toLowerCase();
    return terms.every(t=>haystack.includes(t));
  });
}
async function fetchColumn(code,more){
  const stream=live.streams[code]||(live.streams[code]={items:[],next:1,checked:0});
  const page=more?stream.next:1;
  if(!page||live.pending.has(code))return;
  live.pending.add(code);live.failures.delete(code);
  stream.attempt=Date.now();
  try{
    const items=F.parseRSS(await publicData('feed/'+code+'/'+page+'.xml'),code);
    if(!items.length&&page===1)throw Error('No references');
    const merged=keepArticles(stream.items,items);
    const oldLength=stream.items.length;
    stream.items=merged;remember(items);
    if(page===1){
      stream.checked=Date.now();
      if(stream.next===1||stream.next===0)stream.next=2;
    }else{
      stream.next=!items.length||page>=120?0:page+1;
      if(items.length&&merged.length===oldLength&&stream.previous===items[0].id)stream.next=0;
    }
    if(items.length)stream.previous=items[0].id;
    storeLive(code,{items:stream.items,checked:stream.checked,next:stream.next});
  }catch{live.failures.add(code)}
  finally{live.pending.delete(code)}
}
async function refreshStreet(r,mode='open'){
  await libraryReady;
  if(r!==route||r.channel==='穿衣手记')return;
  const more=mode==='more';
  const keys=activeSources(r).filter(k=>{
    const list=live.streams[k];
    if(live.pending.has(k))return false;
    if(more)return list?.next!==0;
    if(mode==='retry')return live.failures.has(k);
    return mode==='manual'||(!fresh(list?.checked,3*3600000)&&!fresh(list?.attempt,90000));
  });
  if(!keys.length)return;
  const prior=feedList(r).length;
  let first=prior===0;
  const jobs=keys.map(async code=>{
    await fetchColumn(code,more);
    if(first&&route===r&&feedList(r).length){
      first=false;
      updateLiveView();
    }
  });
  if(route===r)updateLiveView();
  await Promise.all(jobs);
  if(more)r.limit=(r.limit||20)+20;
  if(route===r&&mode!=='open'&&keys.some(k=>!live.failures.has(k))){
    const n=feedList(r).length-prior;
    if(n>0)toast('新增 '+n+' 组实拍');
    else if(more)toast('本批没有其他匹配的穿搭');
    else toast('已是最新收录');
  }
  if(route.name==='home'||route.name==='weekly')updateLiveView();
}
function orderedIndex(){
  return Object.values(live.index).filter(x=>x.date<=published).sort((a,b)=>b.date.localeCompare(a.date));
}
async function fetchEdition(date){
  if(!F.validDate(date)||!live.index[date]||live.editions[date]||live.fetching.has(date))return;
  live.fetching.add(date);live.errorDays.delete(date);
  try{
    const issue=F.readIssue(await publicData('issues/'+date+'.json'));
    if(!issue||issue.date!==date||issue.title!==live.index[date].title)throw Error('Unexpected edition');
    live.editions[date]=issue;remember(issue.picks);
    storeLive(date,issue);
  }catch{live.errorDays.add(date)}
  finally{
    live.fetching.delete(date);
    if(['weekly','archive','edition','saved','notes'].includes(route.name))updateLiveView();
  }
}
async function refreshJournal(manual=false){
  await libraryReady;
  if(live.loading)return;
  const head=orderedIndex()[0],due=!head||head.date<published;
  if(!manual&&((fresh(live.checked,6*3600000)&&!due)||fresh(live.requested,due?15*60000:90000))){
    if(head&&!live.errorDays.has(head.date))fetchEdition(head.date);
    return;
  }
  live.requested=Date.now();live.loading=true;live.warning='';
  if(['weekly','archive'].includes(route.name))updateLiveView();
  try{
    const data=await publicData('index.json');
    const incoming=F.readIndex(data);
    // An old CDN response should never shrink the reader's existing archive.
    live.index={...incoming,...live.index};
    live.checked=Date.now();
    const rows=orderedIndex().map(x=>({date:x.date,title:x.title,backfill:x.backfill,
      pair:x.pair||x.picks.slice(0,2).map(p=>F.normalize({...p,photos:[p.photos[0]]}))}));
    storeLive('index',{checked:live.checked,data:{schema:1,issues:rows}});
  }catch{
    live.warning=orderedIndex().length?'暂时无法更新目录，保留上次收到的期刊。':'暂时未收到周刊目录。可以先看原刊实拍或学院练习。';
  }finally{
    live.loading=false;
    const first=orderedIndex()[0];
    if(first&&!live.editions[first.date])fetchEdition(first.date);
    if(['weekly','archive'].includes(route.name))updateLiveView();
  }
}
function afterLibrary(r){
  if(!live.loaded)return;
  if(r.name==='home'&&r.channel!=='穿衣手记'&&!r.opened){
    r.opened=true;refreshStreet(r);
  }
  if(['weekly','archive'].includes(r.name)&&!r.opened){
    r.opened=true;refreshJournal();
  }
  if(r.name==='edition'&&!r.opened){
    r.opened=true;fetchEdition(r.id);
  }
}
