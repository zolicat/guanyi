package studio.guanyi.style;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.MimeTypeMap;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.IOException;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

/** A local reader. Remote documents are never loaded into the bridge-enabled WebView. */
public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net/";
    private static final int PICK_PHOTO = 17;
    private static final String[] IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"};
    private static final Set<String> EXTERNAL = new HashSet<>(Arrays.asList(
        "www.metmuseum.org", "metmuseum.github.io", "www.lemaire.fr", "45r.jp",
        "us.isseymiyake.com", "www.margarethowell.co.uk", "www.goldwin-global.com", "www.muji.com"));
    private WebView web;
    private FrameLayout frame;
    private ValueCallback<Uri[]> chooser;
    private Museum museum;
    private Editorial editorial;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        museum = new Museum(getCacheDir());
        editorial = new Editorial(getCacheDir());
        frame = new FrameLayout(this);
        web = new WebView(this);
        frame.addView(web);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets pad = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(pad.left, pad.top, pad.right, pad.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::goBack);
        }
        setContentView(frame);
        paint(getPreferences(MODE_PRIVATE).getString("theme", "paper"));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportMultipleWindows(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setGeolocationEnabled(false);
        if (Build.VERSION.SDK_INT >= 33) settings.setAlgorithmicDarkeningAllowed(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                Uri uri = req.getUrl();
                String path = uri.getPath();
                if (!"GET".equals(req.getMethod()) || !uri.toString().startsWith(ORIGIN) || path == null
                    || path.contains("..") || !path.matches("/[A-Za-z0-9._/-]+")) {
                    return Museum.error(404);
                }
                if (path.startsWith("/live/")) return museum.serve(path);
                if (path.startsWith("/editor/")) return editorial.serve(path);
                try {
                    String ext = path.substring(path.lastIndexOf('.')+1).toLowerCase(Locale.ROOT);
                    String type = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
                    switch (ext) {
                        case "js": type="text/javascript"; break;
                        case "html": type="text/html"; break;
                        case "css": type="text/css"; break;
                        case "woff2": type="font/woff2"; break;
                        case "webp": type="image/webp"; break;
                    }
                    if (type == null) return Museum.error(404);
                    return new WebResourceResponse(type, type.startsWith("text/") ? "UTF-8" : null,
                        getAssets().open(path.substring(1)));
                } catch (IOException ex) {
                    return Museum.error(404);
                }
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> callback, FileChooserParams params) {
                finishChoice(null);
                chooser = callback;
                try {
                    Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                        .setType("image/*").putExtra(Intent.EXTRA_MIME_TYPES, IMAGE_TYPES);
                    startActivityForResult(pick, PICK_PHOTO);
                } catch (ActivityNotFoundException ex) {
                    finishChoice(null);
                    Toast.makeText(MainActivity.this,"未找到系统文件选择器",Toast.LENGTH_SHORT).show();
                }
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "Guanyi");
        web.loadUrl(ORIGIN+"index.html");
    }

    // WebView can defer localStorage flushes past a process exit. Return success for
    // explicit saves only when the small journal entry has reached app-private storage.
    private static final Set<String> DATA_KEYS = new HashSet<>(Arrays.asList(
        "boards","pins","notes","done","prefs","theme","met","pages","issues"));
    private final class Bridge {
        @JavascriptInterface public String getData(String name) {
            if (!DATA_KEYS.contains(name)) return null;
            return getSharedPreferences("journal",MODE_PRIVATE).getString(name,null);
        }
        @JavascriptInterface public boolean putData(String name,String value) {
            if (!DATA_KEYS.contains(name) || value==null || value.length()>2*1024*1024) return false;
            return getSharedPreferences("journal",MODE_PRIVATE).edit().putString(name,value).commit();
        }
        @JavascriptInterface public void theme(String id) {
            if (!"ink".equals(id) && !"paper".equals(id) && !"sepia".equals(id)) return;
            runOnUiThread(() -> {
                if (web == null) return;
                paint(id);
                getPreferences(MODE_PRIVATE).edit().putString("theme", id).apply();
            });
        }
        @JavascriptInterface public void copyColor(String value) {
            if (value == null || !value.matches("#[0-9A-Fa-f]{6}")) return;
            runOnUiThread(() -> getSystemService(ClipboardManager.class)
                .setPrimaryClip(ClipData.newPlainText("观衣色值",value)));
        }
        @JavascriptInterface public boolean openLink(String url) {
            if (url == null || url.length() > 500 || url.contains("\\")) return false;
            Uri uri = Uri.parse(url);
            if (!"https".equals(uri.getScheme()) || (!EXTERNAL.contains(uri.getEncodedAuthority()) && !FeedPolicy.article(url))) return false;
            Intent open = new Intent(Intent.ACTION_VIEW,uri).addCategory(Intent.CATEGORY_BROWSABLE);
            try {
                startActivity(open);
                return true;
            } catch (ActivityNotFoundException | SecurityException ex) { return false; }
        }
    }

    @SuppressWarnings("deprecation")
    private void paint(String theme) {
        boolean dark = "ink".equals(theme);
        int color = Color.parseColor(dark ? "#211F20" : "sepia".equals(theme) ? "#EEE2CE" : "#F8F6F1");
        frame.setBackgroundColor(color);
        web.setBackgroundColor(color);
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController controller = getWindow().getInsetsController();
            int flag = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            if (controller != null) controller.setSystemBarsAppearance(dark ? 0 : flag,flag);
        } else {
            getWindow().getDecorView().setSystemUiVisibility(dark ? 0 :
                View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        }
        if (Build.VERSION.SDK_INT < 35) {
            getWindow().setStatusBarColor(color);
            getWindow().setNavigationBarColor(color);
        }
    }
    private void finishChoice(Uri uri) {
        if (chooser == null) return;
        ValueCallback<Uri[]> callback = chooser;
        chooser = null;
        callback.onReceiveValue(uri == null ? null : new Uri[] {uri});
    }
    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request,result,data);
        if (request != PICK_PHOTO) return;
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (uri != null && "content".equals(uri.getScheme())) {
            try {
                String type = getContentResolver().getType(uri);
                if (Arrays.asList(IMAGE_TYPES).contains(type)) {finishChoice(uri);return;}
            } catch (SecurityException ex) { /* Grant was revoked before the picker returned. */ }
            Toast.makeText(this,"请选择 JPG、PNG 或 WebP 图片",Toast.LENGTH_SHORT).show();
        }
        finishChoice(null);
    }
    private void goBack() {
        if (web == null) {finish();return;}
        web.evaluateJavascript("Boolean(window.gyBack && window.gyBack())", value -> {
            if (!"true".equals(value)) finish();
        });
    }
    @Override public void onBackPressed() {goBack();}
    @Override protected void onResume() {
        super.onResume();
        if (web != null) {
            web.onResume();
            web.evaluateJavascript("window.gyResume && window.gyResume()", null);
        }
    }
    @Override protected void onPause() {
        if (web != null) web.onPause();
        super.onPause();
    }
    @Override protected void onDestroy() {
        finishChoice(null);
        if (web != null) {
            frame.removeView(web);
            web.removeJavascriptInterface("Guanyi");
            web.destroy();
            web = null;
        }
        museum.close();
        super.onDestroy();
    }
}
