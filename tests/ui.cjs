'use strict';
// Runs against the same packaged files as the Android WebView. Only localhost is allowed.
const {chromium}=require('playwright-core');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..','assets');
const shotDir=process.env.GY_SHOTS;
const quick=process.argv.includes('--preview');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.jpg':'image/jpeg','.woff2':'font/woff2','.webp':'image/webp','.txt':'text/plain; charset=utf-8'};
const fixtures=require('./editorial-fixtures.cjs');
let editorOffline=false,previewMisses=0;
const server=http.createServer((req,res)=>{
  if(req.url.startsWith('/editor/')){
    if(req.url.startsWith('/editor/photo/')){
      const photo=Buffer.from(req.url.slice(14),'base64url').toString();
      if(photo.endsWith('girl75-preview.jpg')){
        previewMisses++;res.writeHead(404);res.end();return;
      }
      res.writeHead(200,{'Content-Type':'image/webp'});fs.createReadStream(path.join(root,'img','look2.webp')).pipe(res);return;
    }
    const body=editorOffline?'':fixtures.route(req.url);
    res.writeHead(body?200:404,{'Content-Type':'text/plain; charset=utf-8'});res.end(body);return;
  }
  const local=path.resolve(root,'.'+(req.url==='/'?'/index.html':req.url));
  if(!local.startsWith(root+path.sep)||!fs.existsSync(local)||!fs.statSync(local).isFile()){
    res.writeHead(404);res.end();return;
  }
  res.writeHead(200,{'Content-Type':mime[path.extname(local)]||'application/octet-stream'});
  fs.createReadStream(local).pipe(res);
});
function a(action,v){return '[data-act="'+action+'"]'+(v===undefined?'':'[data-val="'+v+'"]')}
async function run(){
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const url='http://127.0.0.1:'+server.address().port+'/';
  const errors=[];
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless:true,args:['--disable-background-networking','--disable-component-update','--no-first-run','--no-proxy-server']});
  try{
    const tab=await browser.newPage({viewport:{width:412,height:860},hasTouch:true,isMobile:true,locale:'zh-CN',deviceScaleFactor:1});
    tab.setDefaultTimeout(9000);tab.setDefaultNavigationTimeout(35000);
    if(process.env.VERBOSE)tab.on('response',r=>console.log(r.status(),r.url()));
    await tab.route('**/*',route=>route.request().url().startsWith(url)?route.continue():route.abort());
    tab.on('pageerror',err=>{console.error('Page error',err);errors.push(err.message)});
    tab.on('console',message=>{if(message.type()==='error'&&!message.text().includes('404'))console.error(message.text())});
    const click=(act,val)=>tab.locator(a(act,val)).first().click();
    const tap=(act,val)=>tab.locator(a(act,val)).first().tap();
    const text=async s=>{await tab.waitForFunction(t=>document.body.innerText.includes(t),s,{timeout:4000}).catch(()=>{throw new Error('Expected text '+s)})};
    async function snap(name){
      if(shotDir)await tab.waitForFunction(()=>getComputedStyle(document.querySelector('#notice')).opacity==='0');
      await tab.evaluate(()=>document.fonts.ready);
      await tab.waitForFunction(()=>[...document.images].every(i=>{
        const b=i.getBoundingClientRect();
        return b.top>=innerHeight||b.bottom<=0||b.left>=innerWidth||b.right<=0||(i.complete&&i.naturalWidth>0);
      }),null,{timeout:10000});
      const overflow=await tab.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
      assert.ok(overflow<=1,name+': horizontal overflow '+overflow);
      if(shotDir){fs.mkdirSync(shotDir,{recursive:true});await tab.screenshot({path:path.join(shotDir,name+'.png'),animations:'disabled'})}
    }
    await tab.goto(url,{waitUntil:"domcontentloaded"});await text('原刊实拍');await tab.waitForSelector('.street-card');
    await tab.waitForFunction(()=>document.querySelector('[data-val="girl-75"] img')?.naturalWidth>0);
    assert.ok(previewMisses>0);
    assert.equal(await tab.locator('.street-card img.unavailable').count(),0);
    await click('channel','女装');await text('8 组');await click('columns');await click('column','friend');await text('4 组');
    await click('save','street.friend-75');await click('moreStreet');await text('7 组');
    assert.equal(await tab.locator('[data-val="friend-75"]').count(),1);
    assert.equal(await tab.locator('[data-val="friend-79"]').count(),0);
    await tab.reload({waitUntil:'domcontentloaded'});await tab.waitForFunction(()=>live.loaded);
    await click('saved');await click('street','friend-75');await text('1 / 2');
    await click('back');await click('back');await click('channel','街拍');await text('4 组');
    assert.equal(await tab.locator('[data-act="street"][data-val^="city-"]').count(),4);
    await click('channel','男装');await text('4 组');
    assert.equal(await tab.locator('[data-act="street"][data-val^="model-"]').count(),4);
    await click('moreStreet');await text('8 组');
    await click('street');await click('photoStep',1);await text('2 / 2');await click('save');
    await click('note');await tab.fill('#note','认真观察领口');await click('saveNote');await text('认真观察领口');
    await click('streetBoard');await click('refPhoto');await click('close');await click('back');await click('back');
    await click('saved');await text('实拍');await click('street');await text('认真观察领口');
    await click('back');await click('back');await click('channel','穿衣手记');await text('日常搭配');
    assert.deepEqual(errors,[]);
    for(const [width,height] of [[360,760],[800,1160],[412,860]]){
      await tab.setViewportSize({width,height});await snap('home-'+width);
    }
    await click('look',1);await snap('detail');
    await click('back');
    if(shotDir){await click('look',2);await snap('menswear');await click('back')}
    await click('tab','academy');await snap('academy');
    await click('compare',1);await snap('compare');await click('back');
    await click('schoolTab','馆藏');await snap('museum');
    await click('tab','closet');await snap('closet');
    await click('demoBoard');await snap('board');
    await tab.locator('#picklist .piece').last().scrollIntoViewIfNeeded();
    await tab.waitForFunction(()=>[...document.querySelectorAll('#picklist .piece img')].every(i=>i.complete&&i.naturalWidth>0));
    await countSamples();
    async function countSamples(){assert.equal(await tab.locator('#picklist .piece').count(),18)}
    await click('back');await click('tab','weekly');await text('本周练习');await snap('weekly');
    await click('tab','me');await click('theme','ink');await snap('ink');await click('tab','home');await snap('dark-home');
    await click('tab','me');await click('theme','paper');await click('tab','home');
    assert.deepEqual(errors,[]);
    console.log('All five sections, comparison, museum, styling studio, themes and viewports passed');
    await click('channel','穿衣手记');
    if(!quick)await interactions({tab,click,tap,text,snap,url,errors});
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
async function interactions({tab,click,tap,text,snap,url,errors}){
  const field=(selector,value)=>tab.fill(selector,value);
  const waitSection=n=>tab.waitForSelector('#page.'+n);
  const count=async(s,n)=>assert.equal(await tab.locator(s).count(),n,s);
  await tap('occasion','旅行');await text('旅行搭配');
  await click('filter');await click('stage','款式|男装');await click('stage','季节|夏');await snap('filters');
  await click('applyStage');await count('.lookcard',2);
  await click('clearFilter');await click('search');await field('#searchInput','衬衫 女装');await text('浅蓝衬衫与米白长裤');
  await field('#searchInput','123没有这个');await text('没有匹配的搭配');
  await click('resetSearch');await field('#searchInput','长大衣');await click('look',1);
  await click('pin',3);await text('弧面手提包');await click('nextPin');await text('低跟皮鞋');
  await click('zoomLook');await click('zoomIn');await text('150%');await tab.keyboard.press('Escape');
  await click('save','look.1');await click('save','color.1');await click('note','look.1');
  await field('#note','<b>试试暖色</b>');await click('saveNote');await text('<b>试试暖色</b>');
  await click('imitate',1);await text('用示例衣物演练');await snap('match');await click('matchedBoard');await waitSection('board');
  await click('back');await click('back');await click('back');assert.equal(await tab.inputValue('#searchInput'),'长大衣');
  await click('back');await click('saved');await click('savedTab','色卡');await count('.savedline',1);await click('back');
  await click('tab','academy');await click('lesson',1);await click('answer',0);await text('换个角度再想想');
  await click('answer',1);await text('答对了');await click('advance');await text('从外轮廓开始看');await click('back');
  await text('1 / 10 课');await click('compare',2);await click('slide',100);assert.equal(await tab.inputValue('#slide'),'100');
  await click('slide',0);assert.equal(await tab.inputValue('#slide'),'0');await click('back');
  await click('schoolTab','风格');await click('style',2);await text('看得清的结构与比例');await click('back');
  await click('schoolTab','设计师');await click('designer',1);await text('浏览品牌原册');await click('back');
  await click('schoolTab','馆藏');await count('.museum-object',14);await click('metTerm','shoes');await count('.museum-object',3);
  await click('moreMet','shoes');await tab.getByText('暂时连不上博物馆',{exact:false}).waitFor();
  await click('object');await text('馆藏编号');await click('save');await click('back');
  console.log('Search, filters, pins, zoom, favorites, notes, quiz, compare, styles and offline gallery passed');
  await click('tab','closet');
  await tab.locator('#file').setInputFiles(path.join(root,'img','sample2.webp'));
  await waitSection('garment');await field('#garmentName','测试衬衫 <白>');
  await tab.selectOption('#garmentType','上装');await field('#price','349.50');await click('wear',1);
  await click('wear',1);await text('174.75');await click('trim');await text('去底强度');
  await click('original');await text('保留原图');await snap('garment');
  await click('saveGarment');await waitSection('closet');await text('测试衬衫 <白>');
  await tab.reload({waitUntil:'domcontentloaded'});await click('tab','closet');
  await tab.locator(a('garment')).first().waitFor();await text('测试衬衫 <白>');
  await click('inspire');await text('有哪些穿法');await snap('inspire');
  await click('inspireOcc','通勤');await click('lockedMatch');await text('已保留「测试衬衫 <白>」');
  await click('matchedBoard');await count('.boardpiece',1);await click('back');await click('back');await click('back');
  await click('garment');await waitSection('garment');await text('174.75');await field('#garmentName','浅蓝衬衫');
  await click('styleGarment');await waitSection('board');await click('boardMode','示例');await click('addPiece','s6');
  await count('.boardpiece',2);await click('tool','larger');await click('tool','turn');
  const piece=tab.locator('.boardpiece').last(),pos=await piece.boundingBox();
  const origin={x:pos.x+pos.width/2,y:pos.y+pos.height/2};
  await tab.mouse.move(origin.x,origin.y);await tab.mouse.down();await tab.mouse.move(origin.x+50,origin.y-25,{steps:6});await tab.mouse.up();
  assert.ok((await piece.boundingBox()).x-pos.x>40,'physical drag moved the piece');
  await click('tool','down');await click('saveBoard');await field('#boardTitle','上班穿搭');
  await tab.selectOption('#boardOcc','通勤');await click('confirmBoard');await waitSection('closet');await text('上班穿搭');
  await tab.reload({waitUntil:'domcontentloaded'});await click('tab','closet');await click('closetTab','搭配簿');await text('上班穿搭');
  await click('openBoard');await count('.boardpiece',2);await click('tool','smaller');await click('back');await text('放弃本次修改');
  await tab.click('#confirm');await click('closetTab','衣物');await click('garment');await waitSection('garment');
  await click('deleteGarment');await text('从 1 套已存搭配中移除');await tab.click('#confirm');await waitSection('closet');
  await click('closetTab','搭配簿');await click('openBoard');await count('.boardpiece',1);
  await click('deleteBoard');await tab.click('#confirm');await text('把喜欢的组合留在这里');
  console.log('File input, color/price, background tool, IndexedDB reload, pointer drag, transformations, save and delete passed');
  await click('tab','weekly');await text('四个栏目的夹克');await click('edition');await text('本周练习');
  await click('archive');await text('期刊归档');
  await click('back');await click('back');await click('tab','me');await click('notes');await text('<b>试试暖色</b>');
  await click('back');await click('theme','sepia');await click('prefs','男装');await tab.reload({waitUntil:'domcontentloaded'});
  assert.equal(await tab.getAttribute('html','data-theme'),'sepia');
  await tab.waitForSelector('.street-card');await count('.street-card',8);
  await click('channel','穿衣手记');await count('.lookcard',12);
  editorOffline=true;
  await click('tab','weekly');await click('checkJournal');await text('保留上次收到的期刊');
  await click('edition');await text('本周练习');await click('back');
  await click('tab','academy');await click('schoolTab','手记');await count('[data-act="practice"]',52);
  editorOffline=false;
  await click('tab','me');await click('license');await tab.locator('details').first().click();await text('Copyright');
  await click('back');await click('prefs','全部');await click('theme','paper');await click('tab','home');
  for(const [w,h] of [[320,640],[840,410],[1024,768]]){
    await tab.setViewportSize({width:w,height:h});
    await snap('sweep-'+w+'-home');await click('channel','穿衣手记');await click('look',1);await snap('sweep-'+w+'-look');await click('back');
    await click('tab','academy');await snap('sweep-'+w+'-academy');
    await click('tab','closet');await click('demoBoard');await snap('sweep-'+w+'-board');await click('back');
    await click('tab','weekly');await snap('sweep-'+w+'-weekly');await click('tab','home');
  }
  assert.deepEqual(errors,[]);console.log('Archive, persisted preferences, notices, tablet, landscape and compact phone passed');
}
