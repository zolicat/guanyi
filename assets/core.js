/* Pure parts of the app are also run by Node in tests. */
(function (root) {
  'use strict';
  const clamp = (n,min,max) => Math.min(max,Math.max(min,n));
  const escape = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fields=['场合','季节','风格','款式','色系','单品'];
  function filterLooks(looks, filter={},query=''){
    const terms=query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return looks.filter(look=>{
      const attrs=[look.occasions,look.seasons,look.styles,look.who,look.items.map(p=>p.family),look.items.map(p=>p.type)];
      if (!fields.every((k,i)=>!filter[k]||attrs[i].includes(filter[k])))return false;
      if(!terms.length)return true;
      const haystack=[look.name,...attrs,look.intro,...look.items.map(p=>p.name+' '+p.color)].flat().join(' ').toLowerCase();
      return terms.every(t=>haystack.includes(t));
    });
  }
  function hexToRgb(s){
    if(!/^#[0-9a-f]{6}$/i.test(s))return [0,0,0];
    return [1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
  }
  const rgbToHex = rgb=>'#'+rgb.map(x=>clamp(Math.round(x),0,255).toString(16).padStart(2,'0')).join('').toUpperCase();
  // Oklab keeps pale neutrals closer than a raw RGB distance does.
  function lab(hex){
    const [r,g,b]=hexToRgb(hex).map(x=>x/255).map(c=>c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4));
    const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b);
    const m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b);
    const s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
    return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s];
  }
  function distance(a,b){
    const c=lab(b);
    return Math.hypot(...lab(a).map((x,i)=>x-c[i]));
  }
  // Accessories have distinct purposes even when their colors are similar.
  function kind(g){
    const name=g.name||'';
    const groups={'配饰':[/腰带|皮带|腰封/,/围巾|披肩|丝巾|围脖/,/帽/,/眼镜|墨镜/,/手表|腕表/],
      '上装':[/衬衫|衬衣/,/毛衣|针织|开衫/,/背心|无袖/,/卫衣/,/短袖|[Tt]恤|[Tt] 恤/],
      '外套':[/大衣|风衣/,/西装|西服/,/夹克|短外套/],
      '裤装':[/短裤|五分裤/,/长裤|牛仔|直筒|休闲裤|西裤|阔腿/],
      '鞋履':[/靴/,/凉鞋|拖鞋/,/乐福|皮鞋|便鞋|平底鞋/,/运动|帆布|跑鞋/]};
    return (groups[g.type]||[]).findIndex(re=>re.test(name));
  }
  function rankPiece(item,p,seasons){
    if(p.type!==item.type)return null;
    const target=kind(item),actual=kind(p);
    if(item.type==='配饰'&&target!==actual)return null;
    const d=distance(p.hex,item.hex);
    const season=!p.season||p.season==='四季'||seasons.includes(p.season);
    const different=target>=0&&actual>=0&&actual!==target;
    return {p,d,season,different,score:d+(season?0:.09)+(different ? .23 : 0)};
  }
  function inspirations(g,looks){
    return looks.map(look=>{
      const matches=look.items.map((item,position)=>({position,fit:rankPiece(item,g,look.seasons)}))
        .filter(m=>m.fit).sort((a,b)=>a.fit.score-b.fit.score);
      return matches.length?{look,...matches[0]}:null;
    }).filter(Boolean).sort((a,b)=>a.fit.score-b.fit.score||a.look.id-b.look.id);
  }
  function match(look,closet,locked=null){
    const used=new Set();
    const target=locked&&inspirations(locked,[look])[0];
    if(target)used.add(locked.id);
    return look.items.map((item,position)=>{
      const best=target?.position===position?target.fit:closet.filter(p=>!used.has(p.id))
        .map(p=>rankPiece(item,p,look.seasons)).filter(Boolean).sort((a,b)=>a.score-b.score)[0];
      if(!best)return {item};
      used.add(best.p.id);
      return {item,garment:best.p,close:best.d<.16,season:best.season,different:best.different};
    });
  }
  // Fixed China editorial time. Device time zone and DST cannot duplicate an issue.
  const day=86400000,week=7*day,epoch=Date.UTC(2026,11,27,10);
  const weekIndex=now=>Math.floor((now-epoch)/week);
  const weekDate=n=>new Date(epoch+n*week+8*3600000).toISOString().slice(0,10);
  function transform(px,py,scale,rotation){
    return {x:clamp(px,0,1),y:clamp(py,0,1),s:clamp(scale,.13,.9),r:(rotation%360+360)%360};
  }
  // Flood only pixels connected to the border so light details inside the garment survive.
  function cutout(bytes,w,h,tolerance){
    const out=new Uint8ClampedArray(bytes);
    const samples=[];
    for(let n=0;n<20;n++){
      let x=Math.round(n*(w-1)/19), y=Math.round(n*(h-1)/19);
      for(const k of [x,(h-1)*w+x,y*w,y*w+w-1])samples.push(k*4);
    }
    const bg=[0,1,2].map(i=>samples.map(p=>out[p+i]).sort((a,b)=>a-b)[40]);
    const queue=new Int32Array(w*h),seen=new Uint8Array(w*h);
    let start=0,end=0;
    function visit(i){
      if(seen[i])return;seen[i]=1;
      const p=i*4;
      const delta=Math.max(Math.abs(out[p]-bg[0]),Math.abs(out[p+1]-bg[1]),Math.abs(out[p+2]-bg[2]));
      if(delta>tolerance||out[p+3]===0)return;
      out[p+3]=Math.round(out[p+3]*clamp((delta-tolerance+8)/8,0,1));
      queue[end++]=i;
    }
    for(let x=0;x<w;x++){visit(x);visit((h-1)*w+x)}
    for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1)}
    while(start<end){
      const i=queue[start++],x=i%w;
      if(x>0)visit(i-1);if(x<w-1)visit(i+1);
      if(i>=w)visit(i-w);if(i<w*(h-1))visit(i+w);
    }
    return out;
  }
  function sampleColor(bytes,w,h){
    const samples=[[],[],[]];
    for(let y=Math.floor(.2*h);y<.8*h;y+=3)for(let x=Math.floor(.25*w);x<.75*w;x+=3){
      const p=(y*w+x)*4;
      if(bytes[p+3]<140)continue;
      samples.forEach((s,i)=>s.push(bytes[p+i]));
    }
    return samples[0].length?rgbToHex(samples.map(s=>s.sort((a,b)=>a-b)[s.length>>1])):'#888078';
  }
  const api={clamp,escape,fields,filterLooks,hexToRgb,rgbToHex,distance,match,inspirations,weekIndex,weekDate,transform,cutout,sampleColor};
  if(typeof module!=='undefined')module.exports=api;else root.GY=api;
})(globalThis);
