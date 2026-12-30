'use strict';
let database;
function openDatabase(){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('guanyi.closet',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('garments',{keyPath:'id'});
    request.onsuccess=()=>{database=request.result;database.onversionchange=()=>database.close();resolve(database)};
    request.onerror=()=>reject(request.error);
  });
}
function wardrobeTransaction(mode,fn){
  return new Promise((resolve,reject)=>{
    if(!database){reject(new Error('No wardrobe store'));return}
    const tx=database.transaction('garments',mode),request=fn(tx.objectStore('garments'));
    tx.oncomplete=()=>resolve(request.result);tx.onabort=()=>reject(tx.error);
    tx.onerror=()=>reject(tx.error);
  });
}
async function loadGarments(){
  await openDatabase();
  const records=await wardrobeTransaction('readonly',s=>s.getAll());
  state.garments=records.map(materialize).sort((a,b)=>b.created-a.created);
}
function materialize(record){
  const {blob,...rest}=record;
  return {...rest,image:URL.createObjectURL(blob)};
}
const garmentById=id=>state.garments.find(g=>g.id===id)||D.samples.find(g=>g.id===id);
const collection=(sample=false)=>sample?D.samples:state.garments;
const makePiece=(g,index=0)=>{
  const defaults={'外套':[.32,.34,.49],'上装':[.33,.27,.4],'裤装':[.34,.69,.54],'裙装':[.37,.66,.47],'连衣裙':[.35,.48,.76],'包袋':[.76,.47,.33],'鞋履':[.76,.8,.27],'配饰':[.75,.2,.28]};
  const [x,y,s]=defaults[g.type]||[.5,.5,.4];
  return {gid:g.id,...GY.transform(x+(index%3)*.025,y,s,0)};
};
function miniature(g,act='garment',sel=false,extra=''){
  return btn(act,g.id,`<div class="thumb">${img(g.image,g.name)}${sel?icon('circle-check-filled',21):''}</div><span class="piece-name">${esc(g.name)}</span>${extra}`,'piece'+(sel?' chosen':''),selected(sel));
}
function closet(r){
  const sample=r.mode==='示例',list=collection(sample);
  const filtered=list.filter(g=>!r.type||g.type===r.type);
  const allowed=['全部',...D.types.filter(type=>list.some(g=>g.type===type))];
  return header('衣橱',ib('photo','','photo-plus','添加衣物')+ib('newBoard','','square-plus','新建搭配'),'WARDROBE')+
    `<div class="channels">${facets(['衣物','搭配簿','示例'],r.mode||'衣物','closetTab')}</div>`+
    (r.mode==='搭配簿'?boardsView():
    `${!database?quote('无法使用本机衣橱','设备暂时无法打开本地存储，请稍后重试。'):''}
    ${!sample&&!list.length?`<div class="wardrobe-intro"><div class="pair">${[2,6,7].map((i,k)=>img(D.samples[i-1].image,D.samples[i-1].name,'p'+k,true)).join('')}</div>
      <h2>从一件常穿的衣服开始</h2>${hint('在浅色背景下拍一张单品照，或从相册选择。照片只留在本机。')}
      ${btn('photo','',icon('photo-plus',19)+'添加衣物','primary')}
      ${btn('demoBoard','','用示例试搭 '+icon('arrow-right',16),'textlink')}</div>`:
      `${section(sample?'示例衣物':'我的衣物',go('newBoard','','去试搭'))}
      ${sample?hint('这些是内置示例，不计入你的衣物或穿着次数。'):hint('共 '+list.length+' 件 · 轻触衣物编辑或记录穿着。')}
      <div class="strip catbar">${allowed.map(t=>btn('closetFilter',t,t,'chip '+((r.type||'全部')===t?'active':''))).join('')}</div>
      <div class="pieces">${!sample?btn('photo','',`<div class="thumb">${icon('plus',28)}</div><span class="piece-name">添加衣物</span>`,'piece addpiece'):''}
        ${filtered.map(g=>`<div class="personal">${miniature(g,sample?'sampleBoard':'garment',false,sample?'':`<small>${esc(g.type)} · 穿了 ${g.wears||0} 次</small>`)}${btn('inspire',g.id,'找穿法'+icon('arrow-up-right',14),'textlink')}</div>`).join('')}</div>`}
    ${!sample&&!list.length?section('先看看示例',go('closetTab','示例','全部 '+D.samples.length+' 件'))+`<div class="pieces">${D.samples.slice(0,3).map(g=>miniature(g,'sampleBoard')).join('')}</div>`:''}`);
}
function pieceStyle(p){
  return `left:${p.x*100}%;top:${p.y*100}%;width:${p.s*100}%;transform:translate(-50%,-50%) rotate(${p.r}deg)`;
}
function boardPieces(pieces,editable=false,focus=-1){
  return pieces.map((p,i)=>{
    const g=garmentById(p.gid);if(!g)return '';
    const photo=img(g.image,g.name,'',editable);
    return editable?btn('focusPiece',i,photo,'boardpiece'+(i===focus?' focus':''),`style="${pieceStyle(p)}" aria-label="${esc(g.name)}" ${selected(i===focus)}`):`<span style="${pieceStyle(p)}" class="boardpiece">${photo}</span>`;
  }).join('');
}
function boardsView(){
  return section('搭配簿',go('newBoard','','新建搭配'))+
    (state.boards.length?`<div class="grid looks">${state.boards.map(b=>btn('openBoard',b.id,
      `<div class="board preview">${boardPieces(b.pieces)}</div><h3>${esc(b.title)}</h3><small>${b.pieces.length} 件 · ${esc(b.occasion)}${b.pieces.some(p=>garmentById(p.gid)?.sample)?' · 含示例':''}</small>`,'boardcard')).join('')}</div>`:
      empty('把喜欢的组合留在这里','选择几件衣服，在画布上拖动调整，保存后随时回来继续搭。',btn('demoBoard','','用示例试搭','secondary')));
}
async function decode(file){
  const url=URL.createObjectURL(file),image=new Image();
  try{
    await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=url});
    if(!image.width||!image.height||image.width*image.height>60000000)throw new Error('Unsupported image');
    const f=Math.min(1,1024/Math.max(image.width,image.height));
    const c=document.createElement('canvas');c.width=Math.max(1,Math.round(image.width*f));c.height=Math.max(1,Math.round(image.height*f));
    const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0,c.width,c.height);
    return ctx.getImageData(0,0,c.width,c.height);
  }finally{URL.revokeObjectURL(url)}
}
async function newPhoto(file){
  if(!file)return;
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>24*1024*1024){
    toast('请选择 24 MB 以内的 JPG、PNG 或 WebP 照片');return;
  }
  const from=route;
  try{
    const raw=await decode(file);
    if(route!==from)return;
    const draft={id:uid(),type:from.type||'上装',name:'',season:'四季',price:'',wears:0,
      hex:GY.sampleColor(raw.data,raw.width,raw.height),created:Date.now()};
    navigate('garment',{draft,raw,dirty:true,cut:0,autoColor:true});
  }catch{toast('照片未能读取，请换一张可打开的图片')}
}
async function editGarment(id){
  const g=garmentById(id);if(!g||g.sample)return;
  const from=route;
  try{
    const source=await wardrobeTransaction('readonly',store=>store.get(id));
    const raw=await decode(source.original||source.blob);
    if(from!==route)return;
    const {blob,original,...draft}=source;
    navigate('garment',{draft,raw,original,blob,cut:source.cut||0,existing:true,autoColor:false});
  }catch{toast('无法读取这件衣物的照片')}
}
function drawPhoto(r){
  const c=$('#editing-photo'),raw=r.raw;
  if(!c||!raw)return;
  c.width=raw.width;c.height=raw.height;
  const data=r.cut?GY.cutout(raw.data,raw.width,raw.height,r.cut):raw.data;
  c.getContext('2d').putImageData(new ImageData(data,raw.width,raw.height),0,0);
  if(r.autoColor){
    r.draft.hex=GY.sampleColor(data,raw.width,raw.height);$('#colorField').value=r.draft.hex;
    $('#colorCode').textContent=r.draft.hex;
  }
  $('#cutLabel').textContent=r.cut?'去底强度 '+r.cut:'保留原图';
}
function priceLine(g){
  return g.wears&&Number(g.price)>0?'平均每次 ¥'+(Number(g.price)/g.wears).toFixed(2):'每次穿着都可以记一次';
}
function garment(r){
  const g=r.draft;
  const select=(id,items,val)=>`<select id="${id}">${items.map(t=>`<option ${val===t?'selected':''}>${t}</option>`).join('')}</select>`;
  return bar(r.existing?'编辑衣物':'添加衣物',(r.existing?ib('deleteGarment',g.id,'trash','删除衣物'):'')+btn('saveGarment','','保存','textlink bold'))+
    `<div class="editor"><div><div class="canvasframe"><canvas id="editing-photo" aria-label="衣物图片，轻触取色"></canvas></div>
    <div class="row trim"><span id="cutLabel" class="grow"></span>${btn('trim','',icon('scissors',17)+'去除浅色背景','textlink')}${btn('original','','还原','textlink')}</div>
    <input id="threshold" type="range" min="0" max="88" value="${r.cut}" aria-label="去底强度">
    ${hint('适合单一背景。轻触衣物取色，去底不理想时可随时还原。')}</div>
    <div>${field('名称',`<input id="garmentName" maxlength="40" placeholder="例如，浅蓝牛津纺衬衫" value="${esc(g.name)}">`)}
    <div class="two">${field('品类',select('garmentType',D.types,g.type))}${field('季节',select('season',['四季','春','夏','秋','冬'],g.season))}</div>
    <div class="two">${field('主色',`<div class="colorinput"><input id="colorField" type="color" aria-label="主色" value="${g.hex}"><span id="colorCode">${g.hex}</span></div>`)}
    ${field('购入价（选填）',`<input id="price" type="number" min="0" max="9999999" inputmode="decimal" placeholder="¥" value="${esc(g.price)}">`)}</div>
    <div class="row tally"><span class="grow">穿着次数</span>${ib('wear',-1,'minus','减少一次')}<strong id="wearCount">${g.wears}</strong>${ib('wear',1,'plus','增加一次')}</div>
    <p id="cost" class="hint">${priceLine(g)}</p>
    ${btn('saveGarment','',icon('check',18)+'保存衣物','primary block')}
    ${r.existing?btn('styleGarment',g.id,'保存并去试搭','secondary block'):''}</div></div>`;
}
function bindGarment(r){
  const g=r.draft;
  drawPhoto(r);
  for(const [field,key] of [['garmentName','name'],['garmentType','type'],['season','season'],['colorField','hex'],['price','price']]){
    $('#'+field).oninput=e=>{
      g[key]=e.target.value;r.dirty=true;
      if(key==='hex'){r.autoColor=false;$('#colorCode').textContent=g.hex.toUpperCase()}
      if(key==='price')$('#cost').textContent=priceLine(g);
    };
  }
  $('#editing-photo').onclick=e=>{
    const c=e.currentTarget,b=c.getBoundingClientRect();
    const p=c.getContext('2d').getImageData(Math.floor((e.clientX-b.left)*c.width/b.width),Math.floor((e.clientY-b.top)*c.height/b.height),1,1).data;
    if(p[3]<128){toast('请点在衣物上取色');return}
    r.autoColor=false;r.dirty=true;
    g.hex=GY.rgbToHex([p[0],p[1],p[2]]);$('#colorField').value=g.hex;$('#colorCode').textContent=g.hex;
  };
  $('#threshold').oninput=e=>setThreshold(Number(e.target.value));
}
function setThreshold(n){
  route.cut=n;route.photoChanged=true;route.dirty=true;$('#threshold').value=n;
  cancelAnimationFrame(route.frame);const editing=route;
  editing.frame=requestAnimationFrame(()=>{if(route===editing)drawPhoto(editing)});
}
function canvasBlob(c){
  return new Promise((resolve,reject)=>c.toBlob(blob=>blob?resolve(blob):reject(new Error('Encoding failed')),'image/webp',.9));
}
async function saveGarment(openBoard=false){
  const r=route;if(r.busy)return;
  const draft={...r.draft,name:$('#garmentName').value.trim(),price:$('#price').value};
  if(!draft.name){$('#garmentName').focus();toast('给这件衣服取个名字');return}
  if($('#price').validity.badInput||!Number.isFinite(Number(draft.price))||Number(draft.price)<0||Number(draft.price)>9999999){toast('请检查购入价');return}
  r.busy=true;
  try{
    drawPhoto(r);
    let original=r.original,blob=r.blob;
    if(!original){
      const c=document.createElement('canvas');c.width=r.raw.width;c.height=r.raw.height;
      c.getContext('2d').putImageData(r.raw,0,0);
      original=await canvasBlob(c);
    }
    if(!blob||r.photoChanged)blob=r.cut?await canvasBlob($('#editing-photo')):original;
    const row={...draft,cut:r.cut,blob,original};
    await wardrobeTransaction('readwrite',s=>s.put(row));
    const old=garmentById(row.id);
    if(old)URL.revokeObjectURL(old.image);
    state.garments=[materialize(row),...state.garments.filter(g=>g.id!==row.id)];
    if(route===r){
      const prev=stack[stack.length-1];
      if(prev?.name==='closet'){prev.mode='衣物';prev.type='';prev.scroll=0}
      popRoute();if(openBoard)startBoard([draft.id]);toast('衣物已保存在本机');
    }
  }catch{toast('衣物未保存，请检查本机存储空间')}finally{r.busy=false}
}
function deleteGarment(id){
  const touched=state.boards.filter(b=>b.pieces.some(p=>p.gid===id));
  const msg=touched.length?'它会从 '+touched.length+' 套已存搭配中移除。如果某套搭配变空，该套也会移除。':'这件衣物的本机照片和穿着记录会一起删除。';
  confirmAction('删除这件衣物？',msg,'删除',async()=>{
    const g=garmentById(id),previous=state.boards;
    const next=previous.map(b=>({...b,pieces:b.pieces.filter(p=>p.gid!==id)})).filter(b=>b.pieces.length);
    if(!mutate('boards',next))return;
    try{
      await wardrobeTransaction('readwrite',s=>s.delete(id));URL.revokeObjectURL(g.image);
      state.garments=state.garments.filter(x=>x.id!==id);
      if(stack.at(-1)?.name==='closet')stack.at(-1).type='';
      popRoute();toast('已删除衣物');
    }catch{mutate('boards',previous);toast('未能删除，请重试')}
  });
}
function inspire(r){
  const g=garmentById(r.id);if(!g)return bar('单品灵感')+empty('衣橱里没有这件衣服','请重新选择单品。');
  const all=GY.inspirations(g,D.looks),occasions=[...new Set(all.flatMap(x=>x.look.occasions))];
  const chosen=r.occasion?all.filter(x=>x.look.occasions.includes(r.occasion)):all;
  return bar('单品灵感',btn('sampleBoard',g.id,'去试搭','textlink bold'))+
    `<div class="row focus-item">${img(g.image,g.name,'',true)}
      <div class="grow"><h2>${esc(g.name)}</h2>${hint((g.sample?'示例 · ':'')+g.type+' · '+g.season)}
      <small><i style="background:${g.hex}"></i>${g.hex.toUpperCase()}</small></div></div>
    ${section('有哪些穿法',tag(chosen.length+' 套'))}
    ${all.length?`<div class="strip catbar">${['全部',...occasions].map(k=>btn('inspireOcc',k,k,'chip '+((r.occasion||'全部')===k?'active':''))).join('')}</div>
     ${hint('优先看品类、颜色和季节接近的搭配。选「用这件搭」时会保留你的单品。')}
     <div class="looks grid">${chosen.map(({look:l,fit,position})=>`<div>${card(l)}<div class="fitcaption">${esc(l.items[position].name)} · ${fit.different?'换款':fit.d<.16?'近色':'换色'}</div>
       ${btn('lockedMatch',l.id,'用这件搭 '+icon('hanger',17),'secondary block')}</div>`).join('')}</div>`:
     empty('暂时没有同类造型','你仍可以用这件单品自由试搭。',btn('sampleBoard',g.id,'放到画布','primary'))}`;
}
function imitate(r){
  const l=lookOf(r.id),locked=garmentById(r.lock),own=locked?!locked.sample:state.garments.length>0&&!r.samples;
  const matches=GY.match(l,collection(!own),locked),ids=matches.filter(m=>m.garment).map(m=>m.garment.id);
  const rows=matches.map(({item,garment:g,close,season,different})=>
    `<div class="match"><div><i style="background:${item.hex}"></i><b>${item.name}</b><small>${item.color}</small></div>
      ${icon('arrow-right',16)}<div>${g?img(g.image,g.name):''}<div><b>${g?esc(g.name):'暂无同类'}</b><small>${g?(different?'可尝试换款':close?'近似颜色':'可尝试换色')+(season?'':' · 跨季'):item.type}</small></div></div></div>`).join('');
  return bar('照着穿')+`<article class="reading">${mediaRow('look',l.id,l.src,l.name,l.occasions.join(' / '),'','tall')}
    ${section(own?'从我的衣橱找':'用示例衣物演练',tag(ids.length+' / '+l.items.length+' 件'))}
    ${locked?hint('已保留「'+locked.name+'」，可把整套放到画布继续调整。'):state.garments.length?chips(['我的衣物','示例衣物'],own?'我的衣物':'示例衣物','matchMode'):hint('你还没有添加衣物。先用示例体验，或从相册选一件。')}
    ${hint('按品类、颜色和季节查找相似衣物。版型和厚薄还需要你自己判断。')}
    ${rows}${ids.length?btn('matchedBoard',ids.join(','),icon('hanger',19)+'放到画布试搭','primary block'):''}
    ${btn('photo','','添加我的衣物','secondary block')}</article>`;
}
function startBoard(ids=[],r={}){
  const pieces=ids.map(garmentById).filter(Boolean).map(makePiece);
  navigate('board',{pieces,focus:pieces.length-1,mode:(!state.garments.length||ids[0]?.startsWith('s'))?'示例':'我的衣物',
    title:'',occasion:'日常',dirty:false,...r});
}
function reopen(id){
  const b=state.boards.find(v=>v.id===id);if(!b)return;
  const pieces=b.pieces.filter(p=>garmentById(p.gid)).map(p=>({...p}));
  startBoard(pieces.map(p=>p.gid),{id,title:b.title,reference:b.reference,occasion:b.occasion,pieces,focus:pieces.length-1});
}
function board(r){
  return bar('试搭画布',(r.id?ib('deleteBoard',r.id,'trash','删除搭配'):'')+btn('saveBoard','','保存','textlink bold'))+
    streetReference(r)+`<div class="studio"><div><div class="board edit" id="board">${boardContent(r)}</div>
    <div id="tools" class="tools">${boardTools(r)}</div></div><div class="garment-picker">
    <div class="channels">${facets(['我的衣物','示例'],r.mode,'boardMode')}</div>
    <div id="picklist">${boardList(r)}</div>
    ${hint('轻触添加，拖动调整位置。选中后可缩放、旋转或调整前后顺序。')}</div></div>`;
}
function boardContent(r){
  return r.pieces.length?boardPieces(r.pieces,true,r.focus):`<span class="placeholder">${icon('hanger',35)}<br>选一件衣物放进来</span>`;
}
function boardTools(r){
  return [['smaller','minus','缩小'],['larger','plus','放大'],['turn','rotate','旋转'],['up','stack-2','置顶'],['down','layers-subtract','置底'],['remove','x','移除']]
    .map(([a,i,t])=>btn('tool',a,icon(i,19)+`<span>${t}</span>`,'',r.focus<0?'disabled':'')).join('');
}
function boardList(r){
  const list=collection(r.mode==='示例');
  return list.length?`<div class="strip">${list.map(g=>miniature(g,'addPiece',r.pieces.some(p=>p.gid===g.id))).join('')}</div>`:
    `<div class="row actions">${btn('photo','','从相册添加','secondary grow')}${btn('boardMode','示例','用示例试试','secondary grow')}</div>`;
}
function redrawBoard(picker=true){
  $('#board').innerHTML=boardContent(route);$('#tools').innerHTML=boardTools(route);
  if(picker){
    const scroll=$('#picklist .strip')?.scrollLeft||0;
    $('#picklist').innerHTML=boardList(route);const list=$('#picklist .strip');if(list)list.scrollLeft=scroll;
  }
}
function addPiece(id){
  const r=route,index=r.pieces.findIndex(p=>p.gid===id);
  if(index!==-1){r.focus=index;redrawBoard(false);return}
  if(r.pieces.length>=12){toast('每套最多放 12 件衣物');return}
  const g=garmentById(id);if(!g)return;
  const p=makePiece(g,r.pieces.length);
  const overlapping=r.pieces.filter(v=>Math.abs(v.x-p.x)<.2&&Math.abs(v.y-p.y)<.2).length;
  p.x=Math.min(.83,p.x+.1*overlapping);p.y=Math.min(.87,p.y+.06*overlapping);
  r.pieces.push(p);r.focus=r.pieces.length-1;r.dirty=true;redrawBoard();
}
function boardTool(action){
  const r=route,i=r.focus,p=r.pieces[i];if(!p)return;
  if(['up','down','remove'].includes(action)){
    r.pieces.splice(i,1);
    if(action==='up')r.pieces.push(p);else if(action==='down')r.pieces.unshift(p);
    r.focus=action==='down'?0:r.pieces.length-1;
  }else{
    Object.assign(p,GY.transform(p.x,p.y,p.s+(action==='larger'?.05:action==='smaller'?-.05:0),p.r+(action==='turn'?15:0)));
  }
  r.dirty=true;redrawBoard(action==='remove');
}
function bindBoard(r){
  const canvas=$('#board');let active=null;
  function select(target){
    const index=Number(target.dataset.val);
    r.focus=index;
    $$('.boardpiece',canvas).forEach((el,i)=>{
      el.classList.toggle('focus',i===index);el.setAttribute('aria-pressed',String(i===index));
    });
  }
  canvas.onpointerdown=e=>{
    const el=e.target.closest('.boardpiece');
    if(!el||active||e.button!==0)return;
    e.preventDefault();select(el);el.setPointerCapture(e.pointerId);
    const rect=canvas.getBoundingClientRect(),p=r.pieces[r.focus];
    active={el,p,id:e.pointerId,dx:e.clientX,dy:e.clientY,x:p.x,y:p.y,w:rect.width,h:rect.height};
  };
  canvas.onpointermove=e=>{
    if(!active||e.pointerId!==active.id)return;
    const a=active;
    a.p.x=clamp(a.x+(e.clientX-a.dx)/a.w,.06,.94);a.p.y=clamp(a.y+(e.clientY-a.dy)/a.h,.05,.95);
    a.el.style.cssText=pieceStyle(a.p);r.dirty=true;
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(active?.id===e.pointerId)active=null;
  };
  canvas.onkeydown=e=>{
    const el=e.target.closest('.boardpiece');if(!el)return;
    select(el);
    const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(!d)return;
    e.preventDefault();const p=r.pieces[r.focus];p.x=clamp(p.x+d[0]*.02,.06,.94);p.y=clamp(p.y+d[1]*.02,.05,.95);
    el.style.cssText=pieceStyle(p);r.dirty=true;
  };
}
function boardSave(){
  const r=route;
  if(!r.pieces.length){toast('先放入一件衣物');return}
  const occasions=['日常',...D.options.场合];
  sheet('保存搭配',field('搭配名称',`<input id="boardTitle" maxlength="40" value="${esc(r.title)}" placeholder="如，周末的散步">`)+
    field('场合',`<select id="boardOcc">${occasions.map(v=>`<option ${r.occasion===v?'selected':''}>${v}</option>`).join('')}</select>`)+
    `<div class="row actions">${r.id?btn('saveAs','','另存一套','secondary'):''}${btn('confirmBoard','','保存到搭配簿','primary grow')}</div>`);
}
function commitBoard(copy=false){
  const id=!copy&&route.id?route.id:uid(),occasion=$('#boardOcc').value;
  const title=$('#boardTitle').value.trim()||occasion+'搭配 '+(state.boards.length+1);
  const row={id,title,occasion,reference:route.reference,pieces:route.pieces.map(p=>({...p})),updated:Date.now()};
  if(!mutate('boards',[row,...state.boards.filter(b=>b.id!==id)]))return;
  closeSheet();route.dirty=false;
  if(stack.at(-1)?.name==='closet'){Object.assign(stack.at(-1),{mode:'搭配簿',scroll:0});popRoute()}
  else {tab('closet');route.mode='搭配簿';render()}
  toast('已保存到搭配簿');
}
function deleteBoard(id){
  confirmAction('删除这套搭配？','衣橱里的单品会保留。','删除',()=>{
    if(mutate('boards',state.boards.filter(b=>b.id!==id))){popRoute();toast('已删除搭配')}
  });
}
