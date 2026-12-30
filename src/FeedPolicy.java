package studio.guanyi.style;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Only a fixed set of public RSS columns, weekly JSON and the publishers' uploads. */
final class FeedPolicy {
    private static final String WEEKLY = "https://raw.githubusercontent.com/zolicat/guanyi-weekly/main/";
    private static final Pattern FEED = Pattern.compile("/editor/feed/(girl|friend|model|city)/([1-9][0-9]{0,2})\\.xml");
    private static final Pattern ARCHIVE = Pattern.compile("/editor/(index|issues/[0-9]{4}-[0-9]{2}-[0-9]{2})\\.json");
    private static final Pattern PHOTO = Pattern.compile("/editor/photo/([A-Za-z0-9_-]{16,680})");
    private static final Pattern IMAGE = Pattern.compile(
        "https://(?:fudge\\.jp/wp|www\\.mensnonno\\.jp|mensfudge\\.jp)/wp-content/uploads/"
        + "[A-Za-z0-9_./()%~-]+\\.(?i:jpe?g|png|webp)");
    private static final Pattern UNSAFE = Pattern.compile("(?i)%(?![0-9a-f]{2})|%(?:[01].|2[35ef]|3f|5c|7f)");
    private static final Pattern ARTICLE = Pattern.compile(
        "https://(?:(?:fudge\\.jp/fashion/(?:fudge-girl|friend)|www\\.mensnonno\\.jp/modelsnap)/[1-9][0-9]{1,11}"
        + "|mensfudge\\.jp/snap/[A-Za-z0-9][A-Za-z0-9_-]{0,145})/?");

    private FeedPolicy() {}
    static boolean article(String url) {
        return url!=null && ARTICLE.matcher(url).matches();
    }
    static String document(String path) {
        Matcher archive = ARCHIVE.matcher(path);
        if (archive.matches()) return WEEKLY+archive.group(1)+".json";
        Matcher feed = FEED.matcher(path);
        if (!feed.matches()) return null;
        int page=Integer.parseInt(feed.group(2));
        if (page>120) return null;
        String base;
        switch (feed.group(1)) {
            case "girl": base="https://fudge.jp/fashion/fudge-girl/feed/"; break;
            case "friend": base="https://fudge.jp/fashion/friend/feed/"; break;
            case "model": base="https://www.mensnonno.jp/modelsnap/feed/"; break;
            case "city": base="https://mensfudge.jp/snap/feed"; break;
            default: return null;
        }
        return page==1?base:base+"?paged="+page;
    }
    static String photo(String path) {
        Matcher match=PHOTO.matcher(path);
        if (!match.matches()) return null;
        String remote;
        try {
            remote=new String(Base64.getUrlDecoder().decode(match.group(1)),StandardCharsets.US_ASCII);
        } catch (IllegalArgumentException ex) {return null;}
        if (remote.length()>500 || !IMAGE.matcher(remote).matches() || UNSAFE.matcher(remote).find()
            || remote.contains("..") || remote.indexOf("//",8)>=0) return null;
        return remote;
    }
}
