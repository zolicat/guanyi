# Guanyi · 观衣

**A wardrobe and style study app for Android.** Browse street photography, look closely at a silhouette, and try a variation with clothes you already own. The app and lessons are in Simplified Chinese.

[Download the APK](https://github.com/zolicat/guanyi/releases/download/v2.0.0/Guanyi-2.0.0.apk) · [Release and checksum](https://github.com/zolicat/guanyi/releases/tag/v2.0.0) · [Weekly archive](https://github.com/zolicat/guanyi-weekly) · [中文](README.md)

| Outfit journal | Details | Side by side | Outfit board |
| :--: | :--: | :--: | :--: |
| <img src="docs/images/handbook.png" width="204" alt="Journal of everyday outfits"> | <img src="docs/images/menswear.png" width="204" alt="Four notes on a navy jacket and khaki trousers"> | <img src="docs/images/compare.png" width="204" alt="The same shirt tucked in and worn loose"> | <img src="docs/images/board.png" width="204" alt="Shirt, trousers, bag and shoes arranged on a canvas"> |

These screenshots show the 2.0 interface with bundled teaching illustrations. See [image credits](docs/SOURCES.md).

## Try one change

Open **学院** and drag the comparison slider to see what happens when you tuck in a shirt. Look at the shoulder line first, then the waist. Pick a shirt from your own wardrobe and see which variation feels more comfortable when seated.

- **发现 · Discover** brings together four photography columns from FUDGE, men’s FUDGE and MEN’S NON-NO. Browse womenswear, menswear and street style. Swipe through a set and open the original publication for context.
- **衣橱 · Wardrobe** lets you add garment photos, sample colours and arrange outfits on a canvas. Open **对照试搭** from a photo to keep it in view as a reference. You can start with 18 sample garments.
- **学院 · Study** includes lessons, side-by-side comparisons, 52 exercises and 14 objects from The Met. The outfit journal in Discover adds 103 observations across 24 looks.
- **周刊 · Weekly** pairs a selection of outfits with a practical exercise. [The companion repository](https://github.com/zolicat/guanyi-weekly) compiles dated issues after a Sunday 18:00 cutoff in Beijing. If too few items qualify, the previous issue stays available.

## Install and privacy

Android 8.0 or later with a current Android System WebView is recommended. Download the APK and `SHA256SUMS` from [Releases](https://github.com/zolicat/guanyi/releases/latest). Run `shasum -a 256 -c SHA256SUMS` in the download directory. An existing 1.0 installation signed by the same key can be updated in place.

No account is required. Wardrobe photos, notes and boards stay on the device. Uninstalling or clearing app data removes them. The online sections contact the original publishers and their image hosts, GitHub and The Met. Opened issues are saved locally. Cached images may be evicted.

## Build and contribute

Use JDK 21, Node.js 22 or newer, Android SDK Platform 36, Build Tools 36.0.0, Bash and zip. Set `ANDROID_HOME` and `JAVA_HOME`, then run these commands at the repository root.

```sh
node --test tests/*.test.mjs publisher/weekly.test.mjs
bash build.sh
```

The default output is `out/Guanyi-unsigned.apk`. Sign local builds with your own key. The [guide](GUIDE.md) and [Android test report](docs/ACCEPTANCE-2.0.md) are in Chinese.

Bug reports, corrections to clothing tags and new exercises are welcome. Please include steps to reproduce and the Android and app versions. Keep private photos, keys and third-party magazine images out of submissions.

Original code and documentation use the [MIT License](LICENSE). See [credits and exceptions](THIRD_PARTY_NOTICES.md) for borrowed code, fonts, icons, illustrations and photography.
