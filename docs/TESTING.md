# 观衣 1.0.0 验收记录

> 本页保留 1.0 的历史结果与当时的命令。当前版本请查看 [2.0 联网验收](ACCEPTANCE-2.0.md)与[构建指南](../GUIDE.md)。

测试于 2026 年 12 月 29 日完成。验收基于隔离的模拟器与本机浏览器，未使用个人照片或登录资料。

## 安装包

- 包名 `studio.guanyi.style`，版本 `1.0.0`，版本号 `100`，最低 API 26，目标 API 36。
- APK 的 SHA-256 为 `0ee8e71adbf111692a72eafe18519ff66e9cd0f0eca2006b0b830c7b09f900cc`。
- 本机长期自签名，APK Signature Scheme v2、v3 和 zipalign 均通过。安装后从虚拟设备重新读取 base.apk，逐字节比对与交付包一致。重新构建时 ZIP 时间戳等可能导致哈希变化。
- 正式 APK 仅声明 INTERNET 权限。安装副本不包含测试组件，未发布到应用商店或网络仓库。

## 已完成

| 检查 | 方法与结果 |
|---|---|
| 逻辑 | Node 内置测试 15 项通过。包含过滤、色差、衣橱锁定、去底、手记、课程、跨周归档、馆藏和外链 |
| 图片策略 | JVM 验证馆方同路径 HTTPS 跳转，拒绝其他域、端口、路径和降级等无效条件 |
| 交互 | 本机隔离 Chromium 覆盖 320 × 640、360 × 760、412 × 860、800 × 1160、840 × 410 和 1024 × 768。检查页面溢出、列表图片、穿搭标注、筛选、搜索、笔记、主题、交互练习、衣物编辑和画布拖动 |
| Android | Google APIs Android 15（API 35、arm64-v8a），1080 × 2340，420 dpi，Android System WebView 124.0.6367.219。安装、启动、真实系统返回、保存、覆盖安装和冷启动通过 |
| 系统文件导入 | adb 将本应用的一张示例衬衫置入虚拟机 Downloads，通过系统文档选择器选取，识别主色 #B7C4DB。录入名称和穿着次数，强制关闭重开确认照片和次数。最后一次覆盖安装后，独立测试再次确认同一张照片可经「找穿法」进入画布 |
| 数据恢复 | 冷启动后重新打开收藏、笔记和保存的四件套画布。删除测试覆盖单品引用与空搭配清理 |
| 在线馆藏 | 首批披肩请求新增 10 件，实测打开宽 554 像素的详情图。最终签名包请求下一批又新增 4 件，实测打开宽 599 像素的详情图。两次均在虚拟设备无默认网络时再次冷启动并显示图片。线上结果数会变化 |
| 周刊 | 覆盖周日北京时间 18 点前后、补齐过往、52 题及跨年重组。模拟器打开本期和归档。未实际等待一年 |

## 测试中修正

- 细分配饰与衣物类型，消除围巾替代腰带的问题。选定的单品在反查时被保留。
- 校正跨年专题重组、收藏分类切换、衣橱画布边界及横屏封面裁切。
- 只允许博物馆图片服务向指定镜像进行一次相同路径的 HTTPS 跳转。
- Android 端小型记录在确认私有存储写入后才报告保存成功，衣物照片通过 IndexedDB 事务写入。
- 修正自动化测试对屏幕外懒加载图片的等待方式，并把列表末尾的加载列为单独检查。

## 复测

```sh
node --test tests/*.test.mjs
bash build.sh
```

浏览器测试需要 Playwright Core 和 Chrome。通过 `NODE_PATH` 指向本地可用的 `node_modules`，通过 `CHROME_BIN` 指向 Chrome。可选 `GY_SHOTS` 指向存放截图的临时目录。

```sh
node tests/ui.cjs
```

只在自己创建的临时 Android 模拟器上复测。先设置 `ANDROID_SERIAL` 指定模拟器，以及与应用相同的本机签名变量。测试程序会创建收藏、笔记、搭配簿和在线馆藏。每次查看输出的 PASS 或 FAIL，adb 自身的退出码不能代替断言结果。

```sh
bash tests/assemble-device.sh
adb -s "$ANDROID_SERIAL" install -r out/Guanyi-1.0.0.apk
adb -s "$ANDROID_SERIAL" install -r out/Guanyi-check.apk
adb -s "$ANDROID_SERIAL" shell am instrument -w -e mode ui studio.guanyi.check/.DeviceCheck
adb -s "$ANDROID_SERIAL" shell am instrument -w -e mode reload studio.guanyi.check/.DeviceCheck
adb -s "$ANDROID_SERIAL" shell am instrument -w -e mode online studio.guanyi.check/.DeviceCheck
```

在线测试通过后，将测试模拟器切为无网络，再运行 `cached`。另外可在干净虚拟机导入 `assets/img/sample2.webp`，选择「上装」，命名为 `Sky Blue`，保存并重开后执行 `imported` 验证照片持久性和搭配锁定。

```sh
adb -s "$ANDROID_SERIAL" shell am instrument -w -e mode cached studio.guanyi.check/.DeviceCheck
adb -s "$ANDROID_SERIAL" shell am instrument -w -e mode imported studio.guanyi.check/.DeviceCheck
```

## 范围

没有在实体手机、所有 Android 版本或所有厂商 WebView 上实测。第三方原册会在外部浏览器打开，网站可用性由各自维护方决定。复杂照片的背景去除、成衣尺寸、材质和上身效果不作保证。演示图片见 [界面预览](preview.png)，取自同版前端的 Chromium 截图，不含系统状态栏。
