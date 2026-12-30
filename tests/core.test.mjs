import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import G from '../assets/core.js';
import wear from '../assets/looks.js';
import study from '../assets/study.js';
import weekly from '../assets/weekly.js';
const data={...wear,...study,features:weekly(wear.looks)};
const asset=name=>new URL('../assets/'+name,import.meta.url);
test('complete look, every pin and lesson has a target',()=>{
  assert.equal(new Set(data.looks.map(l=>l.id)).size,24);
  for(const l of data.looks){
    assert.ok(fs.statSync(asset(l.src)).size>5000);
    assert.ok(l.items.length>=3&&l.items.length<=5);
    for(const item of l.items){
      assert.ok(data.types.includes(item.type)&&data.options.色系.includes(item.family));
      assert.match(item.hex,/^#[A-F0-9]{6}$/);
      assert.ok(item.x>=5&&item.x<95&&item.y>=5&&item.y<=95);
      assert.ok(item.note.length>=22);
    }
    assert.ok(data.lessons.some(s=>s.id===l.lesson));
  }
  for(const g of data.samples)assert.ok(fs.statSync(asset(g.image)).size>5000);
  for(const c of data.comparisons)for(const key of ['before','after'])assert.ok(fs.existsSync(asset('img/trial'+c[key]+'.webp')));
});
test('search across clothing, season, palette and multiple terms',()=>{
  const find=(filter,q)=>G.filterLooks(data.looks,filter,q);
  assert.deepEqual(find({款式:'男装',色系:'绿色'},'夹克 冬').map(l=>l.id),[16]);
  assert.ok(find({场合:'通勤',季节:'春',单品:'上装',色系:'蓝色'},'衬衫  女装').some(l=>l.id===6));
  assert.equal(find({季节:'夏'},'长大衣').length,0);
  for(const [field,values] of Object.entries(data.options)){
    for(const v of values)assert.ok(find({[field]:v}).length>0,field+' '+v);
  }
});
test('notes and user labels stay text',()=>assert.equal(G.escape("<b a=\"'\">&"),'&lt;b a=&quot;&#39;&quot;&gt;&amp;'));
test('palette roundtrip and perceptual similarity',()=>{
  for(const [hex] of Object.values(data.colors)){
    assert.equal(G.rgbToHex(G.hexToRgb(hex)),hex);
    assert.equal(G.distance(hex,hex),0);
  }
  assert.ok(G.distance('#FFFFFF','#EFECE5')<G.distance('#FFFFFF','#101014'));
});
test('closet replacements are by category, no repeated garments or fabricated matches',()=>{
  const source=data.looks[5],results=G.match(source,data.samples);
  assert.equal(results[0].garment.id,'s2');assert.ok(results[0].close);
  assert.equal(results[1].garment,undefined);
  const knit=G.match(data.looks[13],[data.samples[3]]);
  assert.equal(knit.filter(x=>x.garment).length,1);
  assert.ok(G.match(source,[]).every(x=>!x.garment));
});
test('clothing options penalize seasonal mismatch when colors are close',()=>{
  const src=data.looks[0],g=data.samples[2];
  const candidates=[{...g,id:'bad',season:'夏'},{...g,id:'better',hex:'#B08060'}];
  assert.equal(G.match(src,candidates)[0].garment.id,'better');
});
test('removes only edge-connected background and respects source bytes',()=>{
  const n=7,img=new Uint8ClampedArray(n*n*4).fill(255);
  for(let i=1;i<n-1;i++)for(let j=1;j<n-1;j++)img.set([34,65,91,255],(i*n+j)*4);
  img.set([255,255,255,255],24*4);
  const clean=G.cutout(img,n,n,28);
  assert.equal(clean[3],0);assert.equal(clean[4*24+3],255);
  assert.equal(clean[4*8+3],255);assert.equal(img[3],255);
  assert.equal(G.sampleColor(clean,n,n),'#22415B');
});
test('canvas transforms are bounded and rotation is reversible',()=>{
  assert.deepEqual(G.transform(2,-1,2,-15),{x:1,y:0,s:.9,r:345});
  assert.deepEqual(G.transform(.5,.8,.01,720),{x:.5,y:.8,s:.13,r:0});
});
test('editions have an exact Sunday 18:00 Beijing cutover',()=>{
  assert.equal(G.weekIndex(Date.parse('2027-01-03T17:59:59.999+08:00')),0);
  assert.equal(G.weekIndex(Date.parse('2027-01-03T18:00:00+08:00')),1);
  assert.equal(G.weekDate(1),'2027-01-03');
  assert.equal(G.weekDate(-1),'2026-12-20');
});
test('all 52 studies stay available, with no automatic reuse as new issues',()=>{
  assert.equal(new Set(data.features.map(x=>x.title)).size,52);
  assert.equal(G.schedule,undefined);
  assert.equal(G.issue,undefined);
  for(const x of data.features){
    assert.ok(data.looks.some(l=>l.id===x.look));
    assert.ok(data.lessons[x.lesson]&&data.designers[x.designer]);
    assert.ok(x.practice&&x.text);
  }
});
test('each lesson has valid choices, references and an actionable task',()=>{
  for(const l of data.lessons){
    assert.ok(l.choices[l.answer]&&l.task.length>=15&&l.why.length>10);
    assert.ok(data.looks.some(v=>v.id===l.look)&&data.looks.some(v=>v.id===l.other));
  }
});
test('all packaged museum entries have original sources, image bytes and offline thumbnails',()=>{
  const context={window:{}};vm.runInNewContext(fs.readFileSync(asset('museum.js'),'utf8'),context);
  const records=context.window.MUSEUM;
  assert.equal(new Set(records.map(x=>x.id)).size,14);
  const java=fs.readFileSync(new URL('../src/Museum.java',import.meta.url),'utf8');
  for(const o of records){
    assert.equal(new URL(o.image).host,'images.metmuseum.org');
    assert.equal(fs.readFileSync(asset(o.src)).readUInt16BE(),0xffd8);
    assert.ok(java.includes(String(o.id)));
    assert.ok(o.number);
  }
});
test('artist reading links have an exact HTTPS host allowed in the shell',()=>{
  const shell=fs.readFileSync(new URL('../src/MainActivity.java',import.meta.url),'utf8');
  for(const d of data.designers){
    const u=new URL(d.url);assert.equal(u.protocol,'https:');assert.ok(shell.includes('"'+u.hostname+'"'));
  }
});
test('reverse lookup ranks close shirts and pins the selected item even if the closet has a closer color',()=>{
  const shirt=data.samples[1],tops=G.inspirations(shirt,data.looks);
  assert.ok(tops.length>3);
  assert.ok(tops[0].fit.d===0&&!tops[0].fit.different);
  const close={...shirt,id:'my-shirt',hex:'#A0B4C7'};
  const selected=G.match(data.looks[5],[shirt,close],close);
  assert.equal(selected[0].garment.id,'my-shirt');
  const scarf=G.inspirations(data.samples[8],data.looks);
  assert.ok(scarf.every(v=>v.look.items[v.position].name.includes('围巾')));
});
