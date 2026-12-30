package studio.guanyi.style;

import android.webkit.WebResourceResponse;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Collections;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Accepts public Met object identifiers, never arbitrary URLs from the UI. */
final class Museum {
    private static final Pattern CATALOG = Pattern.compile(
        "/live/catalog/(coat|jacket|dress|shoes|suit|shawl|hat)/([0-9]{1,6})\\.json");
    private static final Pattern PHOTO = Pattern.compile("/live/image/([1-9][0-9]{0,8})\\.jpg");
    private static final String API = "https://collectionapi.metmuseum.org/public/collection/";
    private static final String PHOTO_ROOT = "https://images.metmuseum.org/CRDImages/ci/web-large/";
    private static final int BATCH = 12;
    private static final int MAX_PHOTO = 5 * 1024 * 1024;
    private static final long MAX_CACHE = 64L * 1024 * 1024;
    private static final int[] BUILT_IN = {80769,82122,83924,157668,157728,157729,157858,
        158334,158357,159199,159244,159482,159483,168730};
    private final File cache;
    private final ExecutorService workers = Executors.newFixedThreadPool(3);

    Museum(File parent) {
        cache = new File(parent,"costume");
        cache.mkdirs();
    }
    void close() {workers.shutdownNow();}
    static WebResourceResponse error(int status) {
        return new WebResourceResponse("text/plain","UTF-8",status,
            status==404 ? "Not Found" : "Unavailable",Collections.emptyMap(),
            new ByteArrayInputStream(new byte[0]));
    }
    WebResourceResponse serve(String path) {
        try {
            Matcher request = CATALOG.matcher(path);
            if (request.matches()) {
                JSONObject page = load(request.group(1),Integer.parseInt(request.group(2)));
                return new WebResourceResponse("application/json","UTF-8",200,"OK",
                    Collections.singletonMap("Cache-Control","no-store"),
                    new ByteArrayInputStream(page.toString().getBytes(StandardCharsets.UTF_8)));
            }
            Matcher image = PHOTO.matcher(path);
            if (image.matches()) {
                int id = Integer.parseInt(image.group(1));
                File target = photo(id);
                if (!target.isFile()) {
                    JSONObject object = record(id);
                    if (object == null) return error(404);
                }
                target.setLastModified(System.currentTimeMillis());
                return new WebResourceResponse("image/jpeg", null,new FileInputStream(target));
            }
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            return error(503);
        } catch (Exception ex) {
            return error(503);
        }
        return error(404);
    }
    private JSONObject load(String term,int offset) throws Exception {
        // Search can return zero for hasImages even when the object records
        // contain photos. Validate image provenance and rights in record().
        String url = API+"v1.1/search?q="+term+"&departmentId=8"
                +"&limit="+BATCH+"&offset="+offset;
        JSONObject result = json(url);
        JSONArray ids = result.optJSONArray("objectIDs");
        if (ids==null && result.optInt("total",-1)!=0) throw new IOException("No object list");
        final int count = ids==null ? 0 : Math.min(BATCH,ids.length());
        java.util.List<Callable<JSONObject>> jobs = new java.util.ArrayList<>();
        for (int i=0;i<count;i++) {
            final int id=ids.getInt(i);
            if (id<=0 || Arrays.binarySearch(BUILT_IN,id)>=0) continue;
            jobs.add(() -> record(id));
        }
        JSONArray items = new JSONArray();
        int failures=0;
        for (Future<JSONObject> task:workers.invokeAll(jobs,35,TimeUnit.SECONDS)) {
            try {
                JSONObject item=task.get();
                if (item!=null) items.put(item);
            } catch (java.util.concurrent.ExecutionException | java.util.concurrent.CancellationException ex) {
                failures++;
            }
        }
        if (failures>0 && items.length()==0) throw new IOException("Collection unavailable");
        int next = count==0 || offset+count>=result.optInt("total") ? 0 : offset+count;
        return new JSONObject().put("items",items).put("next",next).put("failed",failures);
    }
    private File photo(int id) {return new File(cache,id+".jpg");}
    private static JSONObject json(String url) throws IOException,JSONException {
        return new JSONObject(new String(read(url,512*1024,false), StandardCharsets.UTF_8));
    }
    private JSONObject record(int id) throws Exception {
        JSONObject item=json(API+"v1/objects/"+id);
        String image=item.optString("primaryImageSmall","");
        if (item.optInt("objectID")!=id || !item.optBoolean("isPublicDomain")
            || !"Costume Institute".equals(item.optString("department"))
            || !image.startsWith(PHOTO_ROOT) || image.contains("..") || image.contains("\\")) return null;
        if (!photo(id).isFile()) {
            byte[] data=read(image.replace(" ","%20"),MAX_PHOTO,true);
            if (data.length<4 || (data[0]&255)!=255 || (data[1]&255)!=216
                || (data[data.length-2]&255)!=255 || (data[data.length-1]&255)!=217) return null;
            android.graphics.BitmapFactory.Options options = new android.graphics.BitmapFactory.Options();
            options.inJustDecodeBounds=true;
            android.graphics.BitmapFactory.decodeByteArray(data,0,data.length,options);
            if (options.outWidth<=0 || options.outHeight<=0
                || (long) options.outWidth*options.outHeight>16000000L) return null;
            cachePhoto(id,data);
        }
        return new JSONObject().put("id",id).put("src","/live/image/"+id+".jpg")
            .put("title",item.optString("title")).put("date",item.optString("objectDate"))
            .put("culture",item.optString("culture")).put("artist",item.optString("artistDisplayName"))
            .put("number",item.optString("accessionNumber")).put("medium",item.optString("medium"))
            .put("credit",item.optString("creditLine"));
    }
    private synchronized void cachePhoto(int id,byte[] bytes) throws IOException {
        if (photo(id).exists()) return;
        cache.mkdirs();
        File staged=File.createTempFile("photo",".part",cache);
        try {
            try(FileOutputStream out=new FileOutputStream(staged)) {out.write(bytes);}
            if (!staged.renameTo(photo(id))) throw new IOException("Photo cache unavailable");
        } finally {staged.delete();}
        File[] all=cache.listFiles(f->f.getName().endsWith(".jpg"));
        if (all==null) return;
        long size=0;
        for (File f:all) size+=f.length();
        if (size<=MAX_CACHE) return;
        Arrays.sort(all,(a,b)->Long.compare(a.lastModified(),b.lastModified()));
        for (File f:all) {
            if (size<=MAX_CACHE) break;
            long length=f.length();
            if (!f.equals(photo(id)) && f.delete()) size-=length;
        }
    }
    private static byte[] read(String endpoint,int limit,boolean image) throws IOException {
        return read(new URL(endpoint),limit,image,image);
    }
    private static byte[] read(URL url,int limit,boolean image,boolean mayMove) throws IOException {
        if (image ? !PhotoPolicy.allows(url) :
            !"https".equals(url.getProtocol()) || url.getPort()!=-1 || url.getUserInfo()!=null
            || !"collectionapi.metmuseum.org".equals(url.getHost()))
            throw new IOException("Invalid origin");
        HttpsURLConnection http=(HttpsURLConnection)url.openConnection();
        http.setInstanceFollowRedirects(false);
        http.setUseCaches(false);
        http.setConnectTimeout(7500);
        http.setReadTimeout(9500);
        http.setRequestProperty("User-Agent","Guanyi/1.0 (educational fashion study)");
        http.setRequestProperty("Accept",image?"image/jpeg":"application/json");
        try {
            int status=http.getResponseCode();
            if (mayMove && (status==301 || status==302 || status==307 || status==308)) {
                URL next=PhotoPolicy.redirected(url,http.getHeaderField("Location"));
                http.disconnect();
                return read(next,limit,true,false);
            }
            if (status!=200 || http.getContentLengthLong()>limit)
                throw new IOException("Invalid response");
            try(InputStream input=http.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()) {
                byte[] buf=new byte[16384];
                int n;
                while ((n=input.read(buf))!=-1) {
                    if (Thread.currentThread().isInterrupted() || out.size()+n>limit) throw new IOException("Request cancelled or too large");
                    out.write(buf,0,n);
                }
                return out.toByteArray();
            }
        } finally {http.disconnect();}
    }
}
