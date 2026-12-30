package studio.guanyi.style;

import java.nio.charset.StandardCharsets;
import java.util.Base64;

public class FeedPolicyTest {
    private static void expect(boolean value) {
        if (!value) throw new AssertionError("Unexpected feed policy decision");
    }
    private static String path(String url) {
        return "/editor/photo/"+Base64.getUrlEncoder().withoutPadding().encodeToString(
            url.getBytes(StandardCharsets.US_ASCII));
    }
    public static void main(String[] args) {
        for (String code:new String[]{"model","girl","friend","city"}) {
            expect(FeedPolicy.document("/editor/feed/"+code+"/1.xml").endsWith(
                code.equals("city")?"/feed":"/feed/"));
            expect(FeedPolicy.document("/editor/feed/"+code+"/2.xml").endsWith("?paged=2"));
        }
        expect(FeedPolicy.document("/editor/index.json").equals(
            "https://raw.githubusercontent.com/zolicat/guanyi-weekly/main/index.json"));
        expect(FeedPolicy.document("/editor/issues/2027-01-03.json").endsWith("issues/2027-01-03.json"));
        for (String invalid:new String[]{"feed/other/1.xml","feed/city/0.xml","feed/girl/121.xml",
            "issues/../index.json","index.json?raw=1","index.json/other","raw/image"}) {
            expect(FeedPolicy.document("/editor/"+invalid)==null);
        }
        String base="https://fudge.jp/wp/wp-content/uploads/";
        for (String photo:new String[]{base+"2026/12/HELLO-1.jpg",
            "https://www.mensnonno.jp/wp-content/uploads/2026/06/MODEL_1.JPG",
            "https://mensfudge.jp/wp-content/uploads/hello.png"}) {
            expect(photo.equals(FeedPolicy.photo(path(photo))));
        }
        for (String invalid:new String[]{"http://fudge.jp/wp/wp-content/uploads/x.jpg",
            base+"../x.jpg",base+"%2e%2E/x.jpg",base+"bad.html",base+"x.jpg?y=2",
            base+"x%5Cz.jpeg","https://fudge.jp@example.org/wp/wp-content/uploads/photo.jpg",
            "https://fudge.jp.example.org/wp/wp-content/uploads/x.jpg",
            "https://fudge.jp:8443/wp/wp-content/uploads/x.jpg"}) {
            expect(FeedPolicy.photo(path(invalid))==null);
        }
        expect(FeedPolicy.article("https://mensfudge.jp/snap/street-example-25"));
        expect(FeedPolicy.article("https://www.mensnonno.jp/modelsnap/1234/"));
        expect(FeedPolicy.article("https://fudge.jp/fashion/friend/7878/"));
        expect(!FeedPolicy.article("https://mensfudge.jp/snap/example?next=other"));
        expect(!FeedPolicy.article("https://fudge.jp/wp-admin/"));
        System.out.println("Feed boundaries and editorial URL policy passed");
    }
}
