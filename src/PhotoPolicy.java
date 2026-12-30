package studio.guanyi.style;

import java.net.URL;
import java.io.IOException;

final class PhotoPolicy {
    private PhotoPolicy() {}
    static boolean allows(URL image) {
        String path=image.getPath();
        return "https".equals(image.getProtocol())
            && ("images.metmuseum.org".equals(image.getHost()) || "images2.metmuseum.org".equals(image.getHost()))
            && image.getPort()==-1 && image.getUserInfo()==null && image.getQuery()==null && image.getRef()==null
            && path.startsWith("/CRDImages/ci/web-large/") && !path.contains("..") && !path.contains("\\");
    }
    static URL redirected(URL original,String location) throws IOException {
        if (location==null || !allows(original)) throw new IOException("No image redirect");
        URL target=new URL(original,location);
        if (!allows(target) || !target.getPath().equals(original.getPath())
            || !original.getHost().equals("images.metmuseum.org") || !target.getHost().equals("images2.metmuseum.org"))
            throw new IOException("Unexpected image redirect");
        return target;
    }
}
