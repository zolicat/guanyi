package studio.guanyi.check;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Intent;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.TimeUnit;

/** Run only on the isolated test emulator. This test APK is never distributed. */
public final class DeviceCheck extends Instrumentation {
    private String mode;
    private WebView web;
    private boolean capture;

    @Override public void onCreate(Bundle args) {
        mode=args.getString("mode","ui");
        capture="yes".equals(args.getString("capture"));
        start();
    }
    private WebView find(View view) {
        if (view instanceof WebView) return (WebView) view;
        if (view instanceof ViewGroup) {
            ViewGroup g=(ViewGroup)view;
            for(int i=0;i<g.getChildCount();i++){
                WebView result=find(g.getChildAt(i));
                if(result!=null)return result;
            }
        }
        return null;
    }
    private String js(String code) throws Exception {
        ArrayBlockingQueue<String> queue=new ArrayBlockingQueue<>(1);
        runOnMainSync(()->web.evaluateJavascript(code,r->queue.offer(r==null?"undefined":r)));
        return queue.poll(12,TimeUnit.SECONDS);
    }
    private void until(String code,int timeout) throws Exception {
        long start=SystemClock.elapsedRealtime();
        while(!"true".equals(js("Boolean("+code+")"))){
            if(SystemClock.elapsedRealtime()-start>timeout){
                throw new AssertionError("timeout "+code+" | "+js("document.querySelector('#page').className")+
                    " | "+js("document.querySelector('#metStatus')?.innerText")+
                    " | "+js("typeof live==='object'?[live.loaded,[...live.failures],[...live.errorDays],live.warning,orderedIndex().length]:null")+
                    " | "+js("window.testError||''"));
            }
            SystemClock.sleep(180);
        }
    }
    private void check(String code)throws Exception {until(code,5000);}
    private void log(String text) {
        Bundle b=new Bundle();b.putString("stream","\n"+text+"\n");sendStatus(0,b);
    }
    private void click(String selector)throws Exception{
        check("document.querySelector('"+selector+"')");
        js("document.querySelector('"+selector+"').click()");SystemClock.sleep(80);
    }
    private void act(String key)throws Exception{click("[data-act=\""+key+"\"]");}
    private void act(String key,String value)throws Exception{click("[data-act=\""+key+"\"][data-val=\""+value+"\"]");}
    private void ui()throws Exception{
        act("channel","穿衣手记");
        check("document.querySelector('.cover img').naturalWidth>=1000");
        check("document.querySelectorAll('#dock button').length===5");
        check("document.documentElement.scrollWidth<=innerWidth");
        log("Home OK "+js("[innerWidth,innerHeight,document.querySelectorAll('.lookcard').length]"));
        act("occasion","通勤");act("filter");act("stage","款式|女装");act("applyStage");
        check("document.querySelectorAll('.lookcard').length>=3");
        act("clearFilter");act("search");
        js("document.querySelector('#searchInput').value='驼色大衣'; document.querySelector('#searchInput').dispatchEvent(new Event('input'))");
        act("look","1");act("pin","1");check("document.querySelector('#observation').innerText.includes('圆领针织')");
        act("zoomLook","1");act("zoomIn");check("document.querySelector('output').innerText==='150%'");act("close");
        if (!"true".equals(js("document.querySelector('[data-act=\"save\"][data-val=\"look.1\"]').getAttribute('aria-pressed')==='true'")))act("save","look.1");
        act("note","look.1");js("document.querySelector('#note').value='观察明暗与线条'");act("saveNote");
        check("document.querySelector('.notes').innerText.includes('观察明暗')");
        act("imitate");act("matchedBoard");
        check("document.querySelectorAll('.boardpiece').length>0");act("back");act("back");act("back");
        check("document.querySelector('#searchInput').value==='驼色大衣'");act("back");
        log("Filters / search / pins / zoom / notes / wardrobe match OK");
        act("tab","academy");act("compare","1");act("slide","100");
        check("document.querySelector('#slide').value==='100'");act("back");
        act("lesson","1");act("answer","1");check("document.querySelector('.quiz').innerText.includes('答对了')");act("back");
        act("schoolTab","馆藏");check("document.querySelectorAll('.museum-object').length>=14");
        act("object");check("document.querySelector('.museum-main img').naturalWidth>120");act("back");
        act("schoolTab","手记");check("document.querySelectorAll('[data-act=practice]').length===52");
        act("practice","0");check("document.querySelector('.reading').innerText.includes('动手试试')");act("back");
        act("tab","weekly");act("archive");check("document.querySelector('.bar').innerText.includes('期刊归档')");act("back");
        log("Lesson / comparisons / packaged museum / study library OK");
        act("tab","closet");
        if ("true".equals(js("!!document.querySelector('[data-act=\"demoBoard\"]')"))) act("demoBoard");
        else {
            act("newBoard");act("boardMode","示例");
            for (String id:new String[]{"s2","s6","s7","s8"}) act("addPiece",id);
        }
        act("tool","turn");act("tool","larger");act("tool","down");act("saveBoard");
        js("document.querySelector('#boardTitle').value='QA 01'");act("confirmBoard");
        check("document.querySelector('.boardcard').innerText.includes('QA 01')");
        act("tab","me");act("theme","ink");check("document.documentElement.dataset.theme==='ink'");
        act("theme","paper");act("license");click("summary");check("document.querySelector('pre').textContent.includes('Copyright')");
        log("Board edit / save / themes / notices OK");
    }
    private void reload()throws Exception{
        act("saved");check("document.querySelector('.savedline').innerText.includes('驼色')");act("back");
        act("tab","me");act("notes");check("document.querySelector('.noteitem').innerText.includes('观察明暗')");
        act("back");act("tab","closet");act("closetTab","搭配簿");act("openBoard");
        check("document.querySelectorAll('.boardpiece').length===4");
        log("Cold-start persistence of saved outfits, notes and board OK");
    }
    private void imported()throws Exception{
        act("tab","closet");
        check("document.querySelector('.personal img')?.naturalWidth>100");
        check("document.querySelector('.personal').innerText.includes('Sky Blue')");
        act("inspire");act("inspireOcc","通勤");act("lockedMatch");
        check("document.querySelector('.reading').innerText.includes('已保留「Sky Blue」')");
        act("matchedBoard");
        check("document.querySelector('.boardpiece img')?.alt==='Sky Blue'");
        log("Imported garment persisted and reverse lookup retained the chosen garment");
    }
    private void met(boolean network)throws Exception{
        act("tab","academy");act("schoolTab","馆藏");
        if(network){
            act("metTerm","shawl");act("moreMet","shawl");
            until("!document.querySelector('[data-act=moreMet]').disabled",66000);
            log("Museum response "+js("document.querySelector('#metStatus').innerText"));
        }
        until("document.querySelector('.museum-object img[src^=\"/live/\"]')?.naturalWidth>100",10000);
        click(".museum-object:has(img[src^=\"/live/\"]) [data-act=object]");
        check("document.querySelector('.museum-main img')?.naturalWidth>100");
        log((network?"Online":"Cached")+" museum detail "+js("[document.querySelector('.museum-main img').naturalWidth,document.querySelector('dd').innerText]"));
    }
    private void street(boolean online)throws Exception{
        for(String section:new String[]{"女装","男装"}){
            act("channel",section);
            until("document.querySelectorAll('.street-card').length>0",45000);
            until("document.querySelector('.street-card img')?.naturalWidth>120",36000);
            if(online){
                until("!document.querySelector('[data-act=fetchStreet]').disabled",45000);
                int before=Integer.parseInt(js("document.querySelectorAll('.street-card').length"));
                act("moreStreet");
                until("document.querySelectorAll('.street-card').length>"+before,40000);
            }
            act("street");check("document.querySelector('.street-reader img')?.naturalWidth>120");
            act("streetBoard");check("document.querySelector('.board-reference img')?.naturalWidth>120");
            act("back");act("back");
            log("Street feed "+section+" OK");
        }
    }
    private void editions()throws Exception{
        act("tab","weekly");until("document.querySelector('.edition-front .primary')",40000);
        act("edition");until("document.querySelectorAll('.reading .street-card').length>=4",38000);
        until("document.querySelector('.street-card img')?.naturalWidth>120",22000);
        act("archive");check("document.querySelectorAll('.mediarow').length>0");
        log("Weekly edition / gallery / archive OK");
    }
    private void snap(String name)throws Exception{
        check("document.documentElement.scrollWidth<=innerWidth+1");
        if(!capture)return;
        SystemClock.sleep(480);
        android.graphics.Bitmap screen=getUiAutomation().takeScreenshot();
        if(screen==null)throw new AssertionError("Unable to capture UI");
        try(java.io.FileOutputStream out=new java.io.FileOutputStream(
                new java.io.File(getTargetContext().getExternalFilesDir(null),name+".png"))){
            if(!screen.compress(android.graphics.Bitmap.CompressFormat.PNG,100,out))
                throw new AssertionError("Unable to save UI");
        }finally{screen.recycle();}
    }
    private void legacy()throws Exception{
        act("tab","weekly");act("issue");
        check("route.id===published");
        act("save");act("note");
        js("document.querySelector('#note').value='旧刊留存'");
        act("saveNote");check("state.pins.includes('issue.'+published)");
        act("back");act("tab","closet");check("database");
        act("demoBoard");act("saveBoard");
        js("document.querySelector('#boardTitle').value='升级样本'");act("confirmBoard");
        act("closetTab","衣物");
        js("fetch('img/sample2.webp').then(r=>r.blob()).then(b=>newPhoto(new File([b],'sky.webp',{type:'image/webp'})))");
        check("document.querySelector('#garmentName')");
        js("document.querySelector('#garmentName').value='Sky Blue'");
        act("saveGarment");check("document.querySelector('.personal img')?.naturalWidth>100");
        log("V1 saved a local outfit, sample photo and issue "+js("published"));
    }
    private void migration()throws Exception{
        check("live.loaded && state.garments.length>0");
        check("state.boards.some(x=>x.title==='升级样本'&&x.pieces.length===4)");
        check("state.issues[published]&&state.pins.includes('issue.'+published)&&state.notes['issue.'+published].text==='旧刊留存'");
        act("saved");act("issue");
        check("document.querySelector('.notes').innerText.includes('旧刊留存')");
        act("back");act("back");imported();
        log("V1 to V2 upgrade preserved the local journal, pins, notes, board and photo");
    }
    private void diagnose()throws Exception{
        until("live.loaded&&!live.pending.size",50000);
        log("At entry "+js("F.codes.map(k=>[k,live.streams[k]?.items.length,live.failures.has(k)])"));
        javax.net.ssl.HttpsURLConnection connection=(javax.net.ssl.HttpsURLConnection)
            new java.net.URL("https://www.mensnonno.jp/modelsnap/feed/").openConnection();
        connection.setInstanceFollowRedirects(false);
        connection.setUseCaches(false);
        connection.setConnectTimeout(16000);
        connection.setReadTimeout(23000);
        connection.setRequestProperty("User-Agent","Guanyi/2.0 (fashion study reader; public feed)");
        connection.setRequestProperty("Accept","application/rss+xml, application/xml, text/xml");
        long start=SystemClock.elapsedRealtime();
        try {
            int result=connection.getResponseCode();
            log("Android model HTTP "+result+" type "+connection.getContentType()+" reported length "+connection.getContentLengthLong()+" ms "+(SystemClock.elapsedRealtime()-start));
            if(result==200)try(java.io.InputStream body=connection.getInputStream()){
                int sum=0,n;
                byte[] bytes=new byte[16384];
                while((n=body.read(bytes))!=-1&&sum<3500000)sum+=n;
                log("Response bytes "+sum+" ms "+(SystemClock.elapsedRealtime()-start));
            }
        } catch(java.io.IOException e){
            log("Android error "+e.getClass().getSimpleName()+" "+(e.getCause()==null?"":e.getCause().getClass().getSimpleName())+" ms "+(SystemClock.elapsedRealtime()-start));
        } finally {connection.disconnect();}
        js("window.qaResult=null;fetch('/editor/feed/model/1.xml',{cache:'no-store'}).then(async r=>{const x=await r.text();let n;try{n=F.parseRSS(x,'model').length}catch(e){n=e.name+' '+e.message.slice(0,60)}window.qaResult=[r.status,x.length,n]}).catch(e=>window.qaResult=[e.name])");
        until("window.qaResult",44000);
        log("WebView model parser "+js("window.qaResult"));
        if("true".equals(js("live.failures.has('model')"))){
            act("fetchStreet","retry");until("!live.pending.size",44000);
        }
        check("!!live.streams.model?.items.length");
        log("Recovered "+js("live.streams.model.items.length"));
    }
    private void waitForFeeds()throws Exception{
        until("live.loaded&&!live.pending.size&&F.codes.every(k=>live.streams[k]?.items.length)",95000);
        log("Public columns "+js("F.codes.map(k=>[k,live.streams[k].items.length,live.streams[k].next])"));
    }
    private void nextPage()throws Exception{
        waitForFeeds();
        for(String code:new String[]{"girl","friend","model","city"}){
            act("channel",code.equals("city")?"街拍":code.equals("model")?"男装":"女装");
            act("columns");act("column",code);
            String list="feedList(route)";
            int before=Integer.parseInt(js(list+".length"));
            for(int limit=20;limit<before;limit+=20)act("moreStreet");
            check("document.querySelectorAll('.street-card').length==="+before);
            check("feedList(route).every(x=>x.source==='"+code+"')");
            act("moreStreet");
            until("!live.pending.has('"+code+"')&&"+list+".length>"+before,70000);
            check("new Set("+list+".map(x=>x.id)).size==="+list+".length");
            check("document.querySelectorAll('.street-card').length>"+before);
            String first="document.querySelectorAll('.street-card img')["+before+"]";
            js(first+".scrollIntoView({block:'center'})");
            until(first+".naturalWidth>120",56000);
            log(code+" increased from "+before+" to "+js(list+".length")+" decoded width "+js(first+".naturalWidth"));
        }
    }
    // Send an Android touch gesture to the visible gallery, not a JavaScript scroll command.
    private void swipe()throws Exception{
        int[] loc=new int[2];runOnMainSync(()->web.getLocationOnScreen(loc));
        double scale=web.getWidth()/Double.parseDouble(js("innerWidth"));
        float y=(float)(loc[1]+scale*Double.parseDouble(js("(()=>{const b=document.querySelector('#streetRoll').getBoundingClientRect();return b.top+b.height/2})()")));
        long start=SystemClock.uptimeMillis();
        for(int i=0;i<=18;i++){
            float x=loc[0]+web.getWidth()*(.83f-.61f*i/18);
            int action=i==0?0:i==18?1:2;
            android.view.MotionEvent e=android.view.MotionEvent.obtain(start,SystemClock.uptimeMillis(),action,x,y,0);
            e.setSource(android.view.InputDevice.SOURCE_TOUCHSCREEN);
            sendPointerSync(e);e.recycle();SystemClock.sleep(20);
        }
        SystemClock.sleep(620);
    }
    private void gallery(boolean online)throws Exception{
        waitForFeeds();
        for(String code:new String[]{"friend","model"}){
            act("channel",code.equals("friend")?"女装":"男装");
            if(online){
                until("Array.from(document.querySelectorAll('.street-card img')).slice(0,4).every(i=>i.naturalWidth>120)",60000);
                snap(code+"-list");
            }
            if(!online)act("saved");
            String lookup=online?"feedList(route).find(x=>x.source==='"+code+"'&&x.photos.length>=2).id"
                :"state.pins.find(k=>k.startsWith('street."+code+"-')).slice(7)";
            String id=new org.json.JSONArray(js("["+lookup+"]")).getString(0);
            act("street",id);
            check("document.querySelector('[data-act=external]').dataset.val===workOf(route.id).url");
            until("document.querySelector('.street-reader img')?.naturalWidth>120",55000);
            check("document.querySelectorAll('.street-photo').length===workOf(route.id).photos.length");
            if(online)snap(code+"-one");
            if(online)swipe();else act("photoStep","1");
            until("route.slide===1 && document.querySelectorAll('.street-photo img')[1].naturalWidth>120",50000);
            check("document.querySelectorAll('.street-photo img')[0].currentSrc!==document.querySelectorAll('.street-photo img')[1].currentSrc");
            log((online?"Network":"Offline")+" "+code+" "+id+" count/widths "+js("[workOf(route.id).photos.length,...Array.from(document.querySelectorAll('.street-photo img')).slice(0,2).map(x=>x.naturalWidth)]"));
            if(online)snap(code+"-two");
            act("zoomStreet","1");act("zoomIn");
            check("document.querySelector('output').innerText==='150%' && document.querySelector('.magnify img')?.naturalWidth>120");
            act("close");act("photoStep","-1");check("route.slide===0");
            check("document.querySelector('[data-act=photoStep][data-val=\"-1\"]').disabled");
            int count=Integer.parseInt(js("workOf(route.id).photos.length"));
            for(int n=1;n<count;n++){
                act("photoStep","1");
                until("route.slide==="+n+"&&document.querySelectorAll('.street-photo img')["+n+"].naturalWidth>120",50000);
            }
            check("document.querySelector('[data-act=photoStep][data-val=\"1\"]').disabled");
            check("new Set(Array.from(document.querySelectorAll('.street-photo img')).map(x=>x.currentSrc)).size==="+count);
            log(code+" gallery through final photo "+js("Array.from(document.querySelectorAll('.street-photo img')).map(x=>x.naturalWidth)"));
            String key="street."+id;
            if(online){
                if(!"true".equals(js("state.pins.includes('"+key+"')")))act("save",key);
                act("note",key);js("document.querySelector('#note').value='试搭观察 "+code+"'");act("saveNote");
            }
            check("state.pins.includes('"+key+"') && document.querySelector('.notes').innerText.includes('试搭观察 "+code+"')");
            act("streetBoard");check("document.querySelector('.board-reference img')?.naturalWidth>120");
            act("back");act("back");
            if(!online)act("back");
            check("route.name==='home'");
        }
    }
    private void journal(String step)throws Exception{
        boolean before=step.equals("journalBefore"),offline=step.equals("archiveOffline");
        int expected=before?7:8;
        act("tab","weekly");
        until("live.loaded&&!live.loading&&orderedIndex().length==="+expected+"&&live.editions[orderedIndex()[0].date]",75000);
        String first=before?"F.dateOf(F.stamp(published)-F.week)":"published";
        check("orderedIndex()[0].date==="+first);
        until("Array.from(document.querySelectorAll('.edition-pair img')).filter(x=>x.naturalWidth>120).length===2",47000);
        log(step+" "+js("[orderedIndex().length,orderedIndex()[0].date,orderedIndex()[0].title]"));
        snap(step);
        if(!before){
            long last=(long)Double.parseDouble(js("live.checked"));
            act("checkJournal");
            until(offline?"!live.loading&&!!live.warning":"!live.loading&&!live.warning&&live.checked>"+last,48000);
            check("orderedIndex().length===8");
        }
        act("archive");
        check("document.querySelectorAll('.mediarow[data-act=edition]').length==="+expected);
        if(!before){
            check("state.pins.includes('edition.'+orderedIndex()[1].date)&&state.notes['edition.'+orderedIndex()[1].date].text==='上期笔记'");
            if(!offline)snap("archive");
        }
        org.json.JSONArray days=new org.json.JSONArray(js("orderedIndex().map(x=>x.date)"));
        for(int n=0;n<days.length();n++){
            String date=days.getString(n);
            act("edition",date);
            until("live.editions[route.id]?.date===route.id&&document.querySelectorAll('.reading .street-card').length===8",46000);
            check("live.editions[route.id].picks.filter(x=>sourceOf(x).who==='女装').length===4");
            if(!offline){
                js("document.querySelectorAll('.reading .street-card img').forEach(x=>x.loading='eager')");
                until("Array.from(document.querySelectorAll('.reading .street-card img')).every(x=>x.naturalWidth>120)",90000);
            }else check("document.querySelector('.street-card img')?.naturalWidth>120");
            if(n==0){
                if(before){
                    String name="edition."+date;
                    if(!"true".equals(js("state.pins.includes('"+name+"')")))act("save",name);
                    act("note",name);js("document.querySelector('#note').value='上期笔记'");act("saveNote");
                }else{
                    check("state.issues[published]&&state.notes['issue.'+published].text==='旧刊留存'");
                    snap(offline?"offline-issue":"latest-issue");
                }
            }
            if(!before&&n==1)check("document.querySelector('.notes').innerText.includes('上期笔记')");
            log(date+" 4+4 by source, loaded front images "+js("Array.from(document.querySelectorAll('.reading .street-card img')).filter(x=>x.naturalWidth>120).length"));
            act("back");
        }
        check("Object.keys(live.editions).length==="+expected);
    }
    @Override public void onStart(){
        Bundle result=new Bundle();
        try{
            Intent launch=getTargetContext().getPackageManager().getLaunchIntentForPackage("studio.guanyi.style");
            if(launch==null)throw new AssertionError("Unable to locate installed APK");
            Activity app=startActivitySync(launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            runOnMainSync(()->web=find(app.getWindow().getDecorView()));
            until("window.gyBack && document.querySelector('.heading')",22000);
            js("addEventListener('error', e => {if(e.message) window.testError=e.message});addEventListener('unhandledrejection',e=>window.testError=String(e.reason))");
            if("ui".equals(mode))ui();
            else if("diagnose".equals(mode))diagnose();
            else if("renew".equals(mode)){
                waitForFeeds();act("fetchStreet","manual");
                until("!live.pending.size&&!live.failures.size",60000);
                check("state.pins.filter(k=>k.startsWith('street.')).every(k=>!!workOf(k.slice(7)))");
                log("Every saved gallery is available after a manual refresh");
            }
            else if("legacy".equals(mode))legacy();
            else if("migration".equals(mode))migration();
            else if("nextPage".equals(mode))nextPage();
            else if("gallery".equals(mode)||"galleryOffline".equals(mode))gallery("gallery".equals(mode));
            else if("journalBefore".equals(mode)||"journalAfter".equals(mode)||"archiveOffline".equals(mode))journal(mode);
            else if("reload".equals(mode))reload();
            else if("imported".equals(mode))imported();
            else if("street".equals(mode)||"streetCached".equals(mode))street("street".equals(mode));
            else if("editions".equals(mode))editions();
            else if("online".equals(mode)||"cached".equals(mode))met("online".equals(mode));
            else throw new AssertionError("Unknown check");
            check("!window.testError");
            result.putString("stream","\nPASS "+mode+"\n");finish(Activity.RESULT_OK,result);
        }catch(Throwable e){
            result.putString("stream","\nFAIL "+mode+" "+e+"\n");finish(Activity.RESULT_CANCELED,result);
        }
    }
}
