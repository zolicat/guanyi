# 观衣使用与构建指南

[项目首页](README.md) · [下载安卓应用](https://github.com/zolicat/guanyi/releases/latest) · [资料与来源](docs/SOURCES.md)

## 快速开始

已有 1.0 的用户可直接覆盖安装，请保留原应用和数据。新装后从「发现」进入。支持 Android 8.0 及以上，建议使用更新过的 Android System WebView（Chromium 105 或更高版本）。验收环境见[测试记录](docs/ACCEPTANCE-2.0.md)。

1. **发现**　「实拍」从四个原刊栏目读取公开 RSS，提供「女装」「男装」「街拍」入口，可按来源和标签查找、翻页及左右滑动浏览同组照片。点击实拍可进入对照试搭，参考图的链接随画布保留。「穿衣手记」保留 24 套教学造型和 103 处观察标注，按场合、季节、风格、男女装、色系和单品筛选。
2. **学院**　10 节带练习的小课、2 组滑动对照、7 种穿衣风格和 6 个设计专题。「手记」保留 52 篇旧版练习。馆藏页提供 14 件离线作品，可按类别主动联网补充。
3. **衣橱**　选择本机单品照片，点按取色，在单色背景上尝试去底。填写名称、品类、季节，也可以自愿记录购入价和穿着次数。点「找穿法」反查单品的相关搭配，也可以从图册点「用我的衣橱搭配」查找近似单品，在画布上拖动、缩放、旋转和调整层级。18 件示例可直接试用，保存后在「搭配簿」里重开。
4. **周刊**　查看[独立周刊](https://github.com/zolicat/guanyi-weekly)与按日期归档的往期。每周日北京时间 18 点截稿，自动从女装和男装杂志各选 2 至 4 组。来源不足时保留上期并安排补查。最初 8 期按日期回溯收录，后续按周编选。原有本机刊的笔记与收藏按原编号保留。手机打开或恢复周刊时按需检查更新，也可点「更新目录」。正文打开后保存在本机。出刊不依赖手机开机，应用不发送系统通知。
5. **我的**　查看收藏、笔记、课程进度、最近浏览和搭配簿，切换暖白、复古棕、深炭黑及首页偏好。

## 使用边界

- 打开实拍时会访问 FUDGE、men’s FUDGE 和 MEN’S NON-NO 的公开订阅与图片主机。联网周刊从 GitHub 读取目录及所选期次。实拍照片按需缓存，上限 80 MiB，清理系统缓存后需要重新加载。原站可能删除出版物、限制访问或改变格式。图集标题是本地生成的关键词提示。
- 图像和链接的来源见[资料说明](docs/SOURCES.md)。示意图用于学穿搭，无法预测真实上身效果、成分或尺码。
- 衣物匹配在本机根据品类、色差、名称线索和季节进行。照片支持 JPEG、PNG、WebP，每张不超过 24 MB。编辑副本最长边缩至 1024 像素。单色去底从边缘寻找相近背景，对大面积同色或复杂背景的照片可以保留原图。
- 无需账号。照片与个人笔记只存在本机，文件选择通过系统文档选择器完成。卸载应用、清空数据或换机时不会自动迁移。保留原始照片。
- 清除临时缓存可能移除在线馆藏图片。查看已收录的在线藏品时，如果缓存缺失，将向博物馆重新请求。离线示意图、内置馆藏与课程随安装包提供。
- 系统浏览器打开品牌和馆方原始链接。应用不提供购物、打分、身材评判、用户追踪或广告。

## 构建与复测

本项目沿用观物的轻量 Android 工具链。界面静态资源在 `assets` 中，Android 通过受限本地 HTTPS 映射加载。构建不需要 Gradle 或在线下载插件。

准备 JDK 21、Android SDK Platform 36、Build Tools 36.0.0、Node.js 22 以上及 zip。设置本机的 `JAVA_HOME` 和 `ANDROID_HOME`。从项目目录运行

```sh
node --test tests/*.test.mjs publisher/weekly.test.mjs
bash build.sh
```

未设置签名变量时只产生未签名包。需要签名时将 `GY_STORE` 和 `GY_PASSWORD_FILE` 分别指向自己本机密钥库与口令文件，`GY_ALIAS` 默认为 `guanyi`。请把签名资料留在工程和云盘以外。覆盖更新需要沿用首次安装时的签名。

2.0 联网、归档与升级测试见 [docs/ACCEPTANCE-2.0.md](docs/ACCEPTANCE-2.0.md)，初版记录见 [docs/TESTING.md](docs/TESTING.md)。`tests/DeviceCheck.java` 是仅供隔离模拟器使用的测试程序，不属于用户安装包。

### 浏览器与模拟器

浏览器测试使用本地测试数据。先安装 Chrome 或 Chromium，再从项目根目录运行以下命令。macOS 上自动查找常规位置的 Google Chrome，其他环境用 `CHROME_BIN` 指向实际浏览器可执行文件。

```sh
npm install --no-save --package-lock=false --ignore-scripts playwright-core@1.66.1
GY_SHOTS=out/screens node tests/ui.cjs
```

在独立测试模拟器中，先用自己的密钥和上面的签名环境运行 `bash build.sh`。同一终端再执行以下命令。按 `adb devices` 的结果设置 `ANDROID_SERIAL`。测试过程会写入示例收藏、笔记和衣物，请勿在个人资料上运行。

```sh
bash tests/assemble-device.sh
adb -s "$ANDROID_SERIAL" install -r out/Guanyi-2.0.0.apk
adb -s "$ANDROID_SERIAL" install -r out/Guanyi-check.apk
adb -s "$ANDROID_SERIAL" shell am instrument -w -e mode ui studio.guanyi.check/.DeviceCheck
```

应用和测试组件需要使用同一份签名。自行签名的组件无法测试从 Releases 下载的官方包。联网图集、归档和升级复测详见 [2.0 验收记录](docs/ACCEPTANCE-2.0.md)。测试所见的原刊条目、照片和周刊会随时间变化。

### 安装包校验

从 [v2.0.0 发布页](https://github.com/zolicat/guanyi/releases/tag/v2.0.0) 将 APK 和 `SHA256SUMS` 下载到同一目录。在该目录运行 `shasum -a 256 -c SHA256SUMS`，Linux 也可以用 `sha256sum -c SHA256SUMS`。文件名需保持不变。若要查看签名证书，使用 Android Build Tools 中的 `apksigner verify --verbose --print-certs Guanyi-2.0.0.apk`。

发布证书的 SHA-256 为 `91670f705dd24ac85ac4f57ee08263dacb6bc3f87ad26fb704e8c27880c5daa0`。从源码重新构建会受构建环境、时间戳和签名影响，文件哈希可能不同。

## 目录

| 文件 | 用途 |
|---|---|
| `assets/index.html`、`assets/style.css` | Android 手机和平板布局、三套主题 |
| `assets/app.js`、`interactions.js` | 导航、查找、标注、收藏和交互 |
| `assets/looks.js`、`study.js`、`weekly.js`、`museum.js` | 教学资料与离线馆藏索引 |
| `assets/core.js`、`closet.js`、`school.js` | 配色、去底、试搭、课程与归档 |
| `assets/img`、`assets/vendor` | 本地图片、字体、图标与第三方许可 |
| `src`、`res`、`AndroidManifest.xml` | 系统文件选择、私有存储、馆藏请求、主题与图标 |
| `tests`、`build.sh` | 逻辑、来源策略、浏览器和 Android 测试与签名打包 |
| `assets/feeds.js`、`library.js`、`street.js`、`editions.js`、`editorial.css` | 订阅、离线索引、实拍、周刊与界面 |
| `src/FeedPolicy.java`、`src/Editorial.java` | 原站边界、受限请求与图片缓存 |
| `publisher/` | 周刊生成器、规则测试和已上线工作流的副本 |
