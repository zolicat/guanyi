# 观衣 · Guanyi

**从一件常穿的衣服开始，练习看懂搭配。** 观衣是一款中文 Android 应用。你可以翻看男女装实拍，拆解一套衣服的比例和配色，再用自己的衣橱试出另一种穿法。

[下载 Android APK](https://github.com/zolicat/guanyi/releases/download/v2.0.0/Guanyi-2.0.0.apk) · [版本与校验](https://github.com/zolicat/guanyi/releases/tag/v2.0.0) · [使用与构建](GUIDE.md) · [本周穿衣](https://github.com/zolicat/guanyi-weekly) · [English](README.en.md)

| 穿衣手记 | 搭配注释 | 对照练习 | 试搭画布 |
| :--: | :--: | :--: | :--: |
| <img src="docs/images/handbook.png" width="204" alt="女装与男装穿衣手记"> | <img src="docs/images/menswear.png" width="204" alt="点击藏青夹克与卡其裤上的四处标注"> | <img src="docs/images/compare.png" width="204" alt="滑动对照衬衫自然垂下和掖进裤腰两种穿法"> | <img src="docs/images/board.png" width="204" alt="用衬衫、长裤、包和鞋拼出一套造型"> |

截图取自 2.0 的本地界面，使用内置教学示意图。[图像来源与制作说明](docs/SOURCES.md)

## 今天可以试什么

**衬衫下摆，要不要掖进裤腰？** 在「学院」打开对照练习，左右移动分界线。先看肩膀，再看裤腰露出来多少。穿上自己的衬衫，试试只掖一侧，记下哪种穿法坐下来更自在。

**深蓝夹克和卡其裤之间，为什么要留一小段白？** 在「发现 → 穿衣手记」打开《藏青与卡其的日常》。点开领口和裤脚的标注，再用手挡住白色内搭，看看整套衣服的重心有没有变化。

**收藏了一套街拍，衣橱里却没有同款？** 打开实拍图集，滑动查看细节，点「对照试搭」。把手边有的单品放到画布上，先配出相似的深浅关系，再换一双鞋或一个包。保存到「搭配簿」，下次接着改。

## 图集与周刊

- **实拍** 从 FUDGE GIRL、FUDGE FRIEND、MEN’S NON-NO 和 men’s FUDGE 四个公开栏目取材，分设女装、男装和街拍。可以按来源选择栏目、搜索标签、翻页和查看原文。图片数量随原刊更新，关键词可能有误。
- **[本周穿衣](https://github.com/zolicat/guanyi-weekly)** 每周日北京时间 18 点截稿，从女装和男装杂志各选 2 至 4 组，配一段导读和一个衣橱练习。每期按日期归档，素材不足时保留上期并补查。打开「周刊」即可查看，亦可手动更新目录。
- **离线练习** 包含 24 套造型、103 处标注、18 件示例衣物、10 节课、2 组滑动对照和 14 件开放馆藏。原有的 52 篇练习保留在「学院 → 手记」。

## 安装与隐私

1. 从 [Releases](https://github.com/zolicat/guanyi/releases/latest) 下载 APK。支持 Android 8.0 及以上，建议更新 Android System WebView。已有同签名的 1.0 可以直接覆盖安装。
2. 无需账号。选择本机照片后，可取色、去除单色背景，记录季节和穿着次数。衣物照片、笔记和搭配记录保存在设备上，卸载或清除应用数据会丢失这些记录。遇到签名冲突时，请先核对安装来源。
3. 实拍和周刊会访问原刊、图片主机和 GitHub，在线馆藏访问大都会艺术博物馆。已读周刊正文留在本机，图片缓存可能被系统清理。

## 开发与贡献

准备 JDK 21、Node.js 22 或以上、Android SDK Platform 36、Build Tools 36.0.0、Bash 和 zip。设置 `JAVA_HOME` 与 `ANDROID_HOME` 后，从项目目录运行以下命令。

```sh
node --test tests/*.test.mjs publisher/weekly.test.mjs
bash build.sh
```

默认生成 `out/Guanyi-unsigned.apk`，安装前需自行签名。详见[构建与复测](GUIDE.md#构建与复测)和 [Android 联网验收记录](docs/ACCEPTANCE-2.0.md)。

欢迎提交可复现的问题、标签修正和穿搭练习。反馈时请注明应用版本、Android 版本、操作步骤及预期结果。请勿提交私人照片、签名文件或未获授权的原刊图片。

## 许可

原创代码、文档及教学文字采用 [MIT 许可](LICENSE)。图像、观物代码、字体、图标及原刊内容的许可范围见[第三方声明](THIRD_PARTY_NOTICES.md)。
