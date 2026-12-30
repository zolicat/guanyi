package studio.guanyi.style;

import android.graphics.BitmapFactory;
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
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Arrays;
import java.util.Collections;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import javax.net.ssl.HttpsURLConnection;

/** Fetches public references on WebView worker threads. No remote page can use the bridge. */
final class Editorial {
    private static final int LIMIT=8*1024*1024;
    private static final long BUDGET=80L*1024*1024;
    private final File cache;
    private final Object[] stripes=new Object[23];
    private final Semaphore images=new Semaphore(3,true);
    private final Semaphore documents=new Semaphore(3,true);

    Editorial(File directory) {
        cache=new File(directory,"street");
        cache.mkdirs();
        for (int i=0;i<stripes.length;i++) stripes[i]=new Object();
    }
    WebResourceResponse serve(String path) {
        try {
            String dataUrl=FeedPolicy.document(path);
            if (dataUrl!=null) {
                if (!documents.tryAcquire(12,TimeUnit.SECONDS)) return Museum.error(503);
                try {
                    boolean rss=path.endsWith(".xml");
                    byte[] bytes=read(dataUrl,3500000,rss?"application/rss+xml, application/xml, text/xml":"application/json, text/plain");
                    // RSS is always inert text, parsed as a narrow subset locally.
                    return new WebResourceResponse("text/plain","UTF-8",200,"OK",
                        Collections.singletonMap("Cache-Control","no-store"),new ByteArrayInputStream(bytes));
                } finally {documents.release();}
            }
            String url=FeedPolicy.photo(path);
            if (url==null) return Museum.error(404);
            String name=filename(url);
            synchronized (stripes[(name.hashCode()&Integer.MAX_VALUE)%stripes.length]) {
                File target=new File(cache,name);
                if (!target.isFile()) {
                    if (!images.tryAcquire(15,TimeUnit.SECONDS)) return Museum.error(503);
                    try {
                        byte[] bytes=read(url,LIMIT,"image/jpeg, image/png, image/webp");
                        BitmapFactory.Options options=new BitmapFactory.Options();
                        options.inJustDecodeBounds=true;
                        BitmapFactory.decodeByteArray(bytes,0,bytes.length,options);
                        if (options.outWidth<120 || options.outHeight<120
                            || (long)options.outWidth*options.outHeight>26000000L
                            || !Arrays.asList("image/jpeg","image/png","image/webp").contains(options.outMimeType)) {
                            return Museum.error(422);
                        }
                        cache(target,bytes);
                    } finally {images.release();}
                }
                FileInputStream stream=new FileInputStream(target);
                try {
                    byte[] head=new byte[12];
                    if (stream.read(head)!=head.length) throw new IOException("Missing image data");
                    stream.getChannel().position(0);
                    String type=(head[0]&255)==255?"image/jpeg":head[0]=='R'?"image/webp":"image/png";
                    target.setLastModified(System.currentTimeMillis());
                    return new WebResourceResponse(type,null,200,"OK",
                        Collections.singletonMap("Cache-Control","private, max-age=86400"),stream);
                } catch (IOException ex) {
                    stream.close();target.delete();throw ex;
                }
            }
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            return Museum.error(503);
        } catch (IOException | SecurityException ex) {
            return Museum.error(503);
        }
    }
    private static String filename(String url) {
        try {
            byte[] digest=MessageDigest.getInstance("SHA-256").digest(url.getBytes(StandardCharsets.US_ASCII));
            return java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(digest)+".photo";
        } catch (NoSuchAlgorithmException e) {throw new IllegalStateException(e);}
    }
    private synchronized void cache(File target,byte[] bytes) throws IOException {
        cache.mkdirs();
        File staged=File.createTempFile("image-",".part",cache);
        try {
            try(FileOutputStream out=new FileOutputStream(staged)){out.write(bytes);}
            if (!staged.renameTo(target)) throw new IOException("Unable to store photograph");
        } finally {staged.delete();}
        File[] all=cache.listFiles(file->file.getName().endsWith(".photo"));
        if (all==null) return;
        long size=0;
        for (File file:all) size+=file.length();
        if (size<=BUDGET) return;
        Arrays.sort(all,(a,b)->Long.compare(a.lastModified(),b.lastModified()));
        for (File file:all) {
            if (size<=BUDGET*9/10) break;
            long length=file.length();
            if (!target.equals(file) && file.delete()) size-=length;
        }
    }
    private static byte[] read(String endpoint,int limit,String accept) throws IOException {
        HttpsURLConnection connection=(HttpsURLConnection)new URL(endpoint).openConnection();
        connection.setConnectTimeout(7800);
        connection.setReadTimeout(11500);
        connection.setUseCaches(false);
        connection.setInstanceFollowRedirects(false);
        connection.setRequestProperty("User-Agent","Guanyi/2.0 (fashion study reader; public feed)");
        connection.setRequestProperty("Accept",accept);
        try {
            if (connection.getResponseCode()!=200 || connection.getContentLengthLong()>limit)
                throw new IOException("Public content unavailable");
            try (InputStream in=connection.getInputStream();
                 ByteArrayOutputStream out=new ByteArrayOutputStream()) {
                byte[] buf=new byte[16384];int n;
                while ((n=in.read(buf))!=-1) {
                    if (Thread.currentThread().isInterrupted() || out.size()+n>limit) throw new IOException("Read cancelled");
                    out.write(buf,0,n);
                }
                return out.toByteArray();
            }
        } finally {connection.disconnect();}
    }
}
