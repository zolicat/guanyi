import test from 'node:test';
import assert from 'node:assert/strict';
import F from '../assets/feeds.js';
const now=Date.parse('2026-12-27T10:00:00Z');
const row=(code,id,time=now)=>({source:code,url:F.sources[code].base+id+'/',
  photos:[F.sources[code].photos+code+'-'+id+'.jpg'],time,city:'巴黎',tags:['夹克']});
function xml(data){
  return '<rss version="2.0"><channel>'+data.map(item=>{
    const tag=item.source==='city'?'description':'content:encoded';
    const photos=item.photos.map(src=>'<img src="'+src+'">').join('');
    return '<item><title>London &#12472;&#12515;&#12465;&#12483;&#12488;</title><link>'+item.url+'</link>'+
     '<pubDate>'+new Date(item.time).toUTCString()+'</pubDate><'+tag+'><![CDATA['+photos+']]></'+tag+'></item>';
  }).join('')+'</channel></rss>';
}
test('real source shapes including description-only city and multi-image editorials',()=>{
  for(const code of F.codes){
    const item=row(code,25);
    item.photos.push(F.sources[code].photos+'other.png',item.photos[0],'https://example.org/bad.jpg');
    const found=F.parseRSS(xml([item,item,row(code,66,now+1000)]),code,now);
    assert.equal(found.length,1);
    assert.equal(found[0].city,'伦敦');
    assert.deepEqual(found[0].tags,['夹克']);
    assert.equal(found[0].photos.length,2);
    assert.match(F.feedURL(code,3),/feed\/?\?paged=3$/);
  }
});
test('rejects foreign, executable and ambiguous content and bad page cursors',()=>{
  for(const k of [0,-1,121,1.2,'2'])assert.throws(()=>F.feedURL('girl',k));
  assert.throws(()=>F.feedURL('__proto__',1));
  assert.throws(()=>F.parseRSS('<!DOCTYPE xml><rss><channel></channel></rss>','city',now));
  assert.throws(()=>F.parseRSS('<html>404</html>','girl',now));
  assert.throws(()=>F.parseRSS(xml([row('model',66)]),'city',now));
  assert.throws(()=>F.parseRSS(xml([{...row('model',66),photos:['data:image/jpeg,invalid']}]),'model',now));
  for(const path of ['x.svg','/x.jpg','../cat.jpg','%2e%2e/x.jpg','a.jpg?x=1','x.jpg%25.jpg','a%5cb.png']){
    assert.equal(F.validImage('city',F.sources.city.photos+path),false,path);
  }
  assert.equal(F.articleId('friend','https://fudge.jp/fashion/friend/12/?ref=untrusted'),'');
  assert.equal(F.validImage('model','https://www.mensnonno.jp.other.test/wp-content/uploads/x.jpg'),false);
});
test('publication time and repeated feeds do not invent new outfits',()=>{
  const first=F.normalize(row('city',10)),second=F.normalize(row('girl',31));
  const copy={...first,id:'another'};
  assert.deepEqual(F.merge([first,copy],[first,second]),[first,second]);
  assert.equal(F.cutoff(now-1),now-F.week);assert.equal(F.cutoff(now),now);
  assert.ok(F.inIssue(now,'2026-12-27'));
  assert.ok(!F.inIssue(now-F.week,'2026-12-27'));
  assert.ok(F.inIssue(now+1,'2027-01-03'));
  assert.ok(!F.validDate('2027-02-31'));
  assert.ok(!F.validDate('2027-01-02'));
  const sources=F.balanced(F.codes.flatMap(k=>[12,20].map(n=>F.normalize(row(k,n))))).map(x=>x.source);
  assert.deepEqual(sources.slice(0,4),F.codes);
});
test('a stale archive never becomes a new issue and the index cannot publish in advance',()=>{
  const picks=F.codes.map((k,i)=>row(k,i+10));
  const doc={title:'领口',date:'2026-12-27',intro:'轻松的穿法',exercise:'换一个长度',picks};
  const index={schema:1,issues:[{...doc,pair:picks.slice(0,2)}]};
  assert.throws(()=>F.readIndex(index,now-1));
  assert.equal(F.readIssue(doc,now-1),null);
  assert.equal(F.readIssue({...doc,date:'2027-01-03'},now+F.week),null);
  assert.equal(F.readIssue({...doc,picks:picks.map((_,i)=>row('girl',30+i))},now),null);
  assert.equal(F.readIssue({...doc,picks:[...picks,picks[0]]},now),null);
  assert.equal(F.readIssue(doc,now).picks.length,4);
  assert.ok(F.readIndex(index,now)['2026-12-27']);
})

test('responsive galleries retain originals and use only safe published alternatives',()=>{
  const x=row('friend',71),base=F.sources.friend.photos;
  const parse=(width,srcset)=>F.parseRSS(xml([x]).replace('<img ','<img width="'+width+'" srcset="'+srcset+'" '),'friend',now)[0];
  const safe=base+'p-768x1152.jpg';
  const chosen=parse(2000,base+'tiny.jpg 200w, '+base+'p.jpg 683w, '+safe+' 768w, '+base+'big.jpg 1400w');
  assert.deepEqual(chosen.photos,x.photos);
  assert.deepEqual(chosen.previews,[safe]);
  assert.deepEqual(F.normalize(chosen),chosen);
  assert.equal(parse(720,safe+' 768w').previews,undefined);
  assert.equal(parse(2000,'https://example.org/foreign.jpg 768w, '+base+'../../outside.jpg 720w').previews,undefined);
  assert.equal(F.normalize({...chosen,previews:['javascript:evil()']}).previews,undefined);
  const broken=F.normalize({...chosen,photos:['bad',...x.photos],previews:[base+'ignore.jpg',safe]});
  assert.deepEqual(broken.previews,[safe]);
});

test('city title and slug beat a stale category, and mixed street photos get a separate channel',()=>{
  const r=xml([row('city',81)]).replace('London','Berlin').replace('<link>','<category>Paris</category><link>');
  assert.equal(F.parseRSS(r,'city',now)[0].city,'柏林');
  const older=row('city','world-snap-archeves-in-berlin-76');
  assert.equal(F.normalize(older).city,'柏林');
  assert.equal(F.channel('city'),'街拍');
  assert.equal(F.channel('model'),'男装');
  assert.equal(F.channel('friend'),'女装');
  assert.equal(F.channel('girl'),'女装');
});
