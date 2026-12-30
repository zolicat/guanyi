package studio.guanyi.style;
import java.io.IOException;
import java.net.URL;

public final class PhotoPolicyTest {
    public static void main(String[] args) throws Exception {
        String path="/CRDImages/ci/web-large/60.221_CP4.jpg";
        URL original=new URL("https://images.metmuseum.org"+path);
        String mirror="https://images2.metmuseum.org";
        if (!PhotoPolicy.redirected(original,mirror+path).getHost().equals("images2.metmuseum.org"))
            throw new AssertionError("Official mirror refused");
        for (String other : new String[] {
            "http://images2.metmuseum.org"+path, "https://images2.metmuseum.org.example.com"+path,
            mirror+":9876"+path, mirror+path+"?token=1", mirror+path+"#next",
            "https://user@images2.metmuseum.org"+path, mirror+path+"x",mirror+"/elsewhere",null
        }) {
            boolean denied=false;
            try {PhotoPolicy.redirected(original,other);}catch(IOException expected){denied=true;}
            if (!denied) throw new AssertionError("Invalid redirect accepted");
        }
        System.out.println("Museum origin and same-resource redirect policy passed");
    }
}
