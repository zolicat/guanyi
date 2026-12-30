// Local UI fixtures only. No external site or personal photograph is used.
const F=require('../assets/feeds.js');
const cutoff=F.cutoff(Date.now()),date=F.dateOf(cutoff);
function records(code,page=1){
  const src=F.sources[code];
  return [0,1,2,3].map(i=>{
    const slug=71+i+4*page;
    const shared=code==='friend'&&i===0&&page<=2;
    const cover=shared?src.photos+'2026/0'+(3-page)+'/260711_ff2573.jpg':src.photos+code+slug+'.jpg';
    return F.normalize({source:code,url:src.base+slug+'/',time:cutoff-(i+page)*3600000,
      tags:['夹克'],photos:shared&&page===2?[cover]:[cover,src.photos+code+slug+'b.jpg']});
  });
}
const picks=F.codes.map(k=>records(k)[0]);
const issue={date,title:'四个栏目的夹克',intro:'看肩线与下摆。',exercise:'留出一点宽度。',picks};
const index={schema:1,issues:[{date,title:issue.title,pair:picks.slice(0,2)}]};
function route(path){
  if(path==='/editor/index.json')return JSON.stringify(index);
  if(path==='/editor/issues/'+date+'.json')return JSON.stringify(issue);
  const f=path.match(/^\/editor\/feed\/(girl|friend|city|model)\/(\d+)\.xml$/);
  if(!f)return '';
  const items=records(f[1],+f[2]).map(x=>`<item>
    <title>ジャケット</title><link>${x.url}</link><pubDate>${new Date(x.time).toUTCString()}</pubDate>
    <description><![CDATA[${x.photos.map(photo=>'<img src="'+photo+'" width="1500" srcset="'+photo.replace('.jpg','-preview.jpg')+' 768w"/>').join('')}]]></description></item>`);
  return '<rss version="2.0"><channel>'+items.join('')+'</channel></rss>';
}
module.exports={route,date};
