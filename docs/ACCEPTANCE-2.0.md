# 观衣 2.0.0 · Android 联网验收记录

2026 年 12 月 30 日（北京时间）。验收使用 Mac 内置盘上的两套独立模拟器数据。设备均为 Android 15（API 35）arm64，1080 × 2340，420 dpi，系统 WebView 124。使用公开原刊、正式周刊目录和内置示例衣物。未使用个人照片、账号或实体手机。

## 交付包

- 应用标识 `studio.guanyi.style`，版本 `2.0.0`，版本号 `200`，最低 API 26，目标 API 36。清单只声明 `INTERNET`。
- APK 大小 5,613,461 字节，SHA-256 为 `990bef786e5c90e49c58339dd0435028be746b548cb70e2a57c25e0e2334ce0e`。
- v2、v3 签名和 16 KB 页面适配的 zipalign 检查通过。1.0 与 2.0 的签名证书 SHA-256 一致。两次均从模拟器的已安装应用回读 `base.apk`，与交付文件的每一个字节一致。
- 在全新模拟器先装 1.0，在旧刊写入笔记并收藏，保存四件衣物的搭配及一张示例照片。直接覆盖到最终包后，旧刊、收藏、笔记、画布、照片和按单品反查均可用。测试通过文件接口导入内置样图，没有访问个人相册。升级时保留原应用，直接安装新版。

## 实际联网与离线检查

| 验收项 | 结果 |
|---|---|
| 原刊与翻页 | 从应用访问四个原刊 RSS。独立升级复测首轮按栏目去重后共 53 组，第二页后共 103 组。另一轮加载至第三页，FUDGE GIRL 45 组、FUDGE FRIEND 28 组、MEN’S NON-NO 45 组、men’s FUDGE 街拍 30 组，按栏目合计 148 组。逐栏验证新增卡片、首张照片解码和条目 ID 去重。数量随原刊变化。 |
| 图集 | 女装 `friend-418245` 共 4 张，男装 `model-828745` 共 8 张。通过 Android 触摸事件横滑，核对前后页、首尾边界、150% 放大、图集内不同图片地址和每张的实际解码宽度。测试收藏、笔记、原文地址及对照试搭。 |
| 实际更新 | 先发布 [7 期目录](https://github.com/zolicat/guanyi-weekly/commit/8a26276584ad017c383e378fa1e493a35928e838)，在应用中打开并收藏 12 月 20 日期，写入笔记。再发布 [第 8 期](https://github.com/zolicat/guanyi-weekly/commit/8bb1e936be4c7487bdbc84ebc83450f2ea208ecf)。应用收到 12 月 27 日《冬天的灰，配哪一种亮色》，原有笔记和收藏仍在。手动更新目录后总数保持 8 期。 |
| 归档 | 从 11 月 8 日至 12 月 27 日逐期打开，8 份正文、64 组首图均可读。每期按杂志来源分为 4 + 4 组。目录数据中共有 64 个不同原文链接、64 张不同首图、120 个不同图片链接。实拍页单列城市街拍，杂志分组不代表对照片中人物的性别判断。 |
| 断网冷启动 | 在模拟器内关闭 Wi-Fi 和蜂窝数据，确认无默认网络后停止进程再启动。更新失败时保留本地 8 期和笔记。已读正文与全部 64 张首图仍可读，两个收藏图集的 4 张和 8 张照片都可逐张翻完。第二套升级环境在翻页后再次断网复测通过。 |
| 馆藏与原有功能 | 联网新增 10 件大都会艺术博物馆披肩条目，重新断网可看已缓存的详情图。回归穿衣手记、搜索筛选、课程、对比、搭配簿、主题和重启持久化。 |

应用按需保留读过的周刊正文和目录。原站图片共用 80 MiB 实拍缓存，缓存被清理或淘汰后仍需要联网。未下载的图片不能保证离线可见。不同地区网络和第三方原站的可用性会影响加载速度。

## 自动出刊

[正式仓库](https://github.com/zolicat/guanyi-weekly)的 [工作流](https://github.com/zolicat/guanyi-weekly/actions/workflows/weekly.yml)已启用。北京时间每周日 18 点截稿，当天 18:35、22:17 和周一、周三 09:17 补查。调度按最近三个周日查缺，既有正文不改写。至少三个原刊栏目有资料，女装和男装杂志各有两组可选才成刊。新刊缺稿时应用保留上期。

[首次手动运行](https://github.com/zolicat/guanyi-weekly/actions/runs/52584342304)通过。云端实取 4 个栏目、54 条候选，在临时目录试编 1 期。正式目录检查新增 0 期、保留 8 期，未重复发布。首批八期的导读经过看图编写，后续按发布日期、栏目、标签和历史首图自动编选，观察主题可再次出现。旧版 52 篇练习放在「学院 → 手记」。

此次验证包含真实联网、手动触发和正式目录增量发布。下一次周日定时触发要到 2027 年 1 月 3 日才可观察。GitHub 排队和目录缓存可能使客户端稍晚看到新刊。手机在打开或恢复周刊时按需检查，也可点「更新目录」，没有系统推送。

## 测试发现与修复

- 同一组照片可能在不同文章和月份出现。原来按封面合并底层记录，翻页后收藏指向的文章可能失效。改为按文章 ID 保存完整记录，列表展示与周刊选稿另做封面去重。已在真实重复样本上验证。
- 部分原尺寸图片加载慢。优先采用原刊提供的合适尺寸，保留原图回退和放大入口。一个男装源曾在首次请求时未返回结果，随后直接核对 Android 的 HTTP 响应和 WebView 解析，复测时四个栏目全部可用。
- 城市街拍含混合穿搭，单独提供「街拍」入口，城市名称优先使用标题。修正订阅地址拼接、时间与相同拍摄组的识别。
- 博物馆接口带图片预筛条件曾返回空列表，改为逐条核对公版标志、所属部门和馆方图片。
- 测试工具最初无法解析科学计数法的毫秒时间戳。调整测试读取方式后，重新完成手动更新和断网验证。

## 可复核的检查

项目根目录执行以下命令。构建与签名环境见 [构建指南](../GUIDE.md)。界面测试需要本机浏览器和相应测试依赖。签名后的测试组件只在隔离模拟器中使用。

```sh
node --test tests/*.test.mjs publisher/weekly.test.mjs
node tests/ui.cjs
bash build.sh
bash tests/assemble-device.sh
apksigner verify --verbose --print-certs out/Guanyi-2.0.0.apk
zipalign -c -P 16 4 out/Guanyi-2.0.0.apk
```

23 项 Node 测试通过，含 107 周生成样本、跨年、重复图片、部分来源中断以及缺刊补发。Java 图片与来源策略测试通过。浏览器用本地夹具测试 320 × 640 至 1024 × 768 等 6 种尺寸。上述模拟器联网结果独立于浏览器夹具。

在测试专用的安卓模拟器安装同签名的正式包及测试组件后，按顺序执行以下命令。图库内容会随原站更新而改变。`journalBefore`、`journalAfter`、`archiveOffline` 是此次 7 到 8 期真实发布的定点断言，后续期次变化后请用 `editions` 检查实时目录。

```sh
adb -s "$ANDROID_SERIAL" install -r out/Guanyi-2.0.0.apk
adb -s "$ANDROID_SERIAL" install -r out/Guanyi-check.apk
for mode in gallery nextPage editions; do
  adb -s "$ANDROID_SERIAL" shell am force-stop studio.guanyi.style
  adb -s "$ANDROID_SERIAL" shell am instrument -w -e mode "$mode" studio.guanyi.check/.DeviceCheck
done
```

## 2.0 主要变更

- 界面与索引　`assets/app.js`、`assets/editions.js`、`assets/feeds.js`、`assets/interactions.js`、`assets/library.js`、`assets/school.js`、`assets/street.js`、`src/Museum.java`。
- 测试　`tests/DeviceCheck.java`、`tests/editorial-fixtures.cjs`、`tests/feeds.test.mjs`、`tests/ui.cjs`。
- 出刊　`publisher/publish.mjs`、`publisher/weekly.test.mjs`、`publisher/weekly.yml.example`、`publisher/README.md`。
- 文档　`README.md`、`docs/SOURCES.md`、`docs/ACCEPTANCE-2.0.md`。
- [GitHub Releases](https://github.com/zolicat/guanyi/releases/tag/v2.0.0) 提供签名 APK 和校验文件。源码可从同一标签下载。
