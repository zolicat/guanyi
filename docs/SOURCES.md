# 观衣的图像、教学内容和开放资料

## 2.0 原刊实拍

| 栏目 | 公开订阅 | 展示方式 |
| --- | --- | --- |
| [FUDGE GIRL](https://fudge.jp/fashion/fudge-girl/) | [RSS](https://fudge.jp/fashion/fudge-girl/feed/) | 女装日常造型 |
| [FUDGE FRIEND](https://fudge.jp/fashion/friend/) | [RSS](https://fudge.jp/fashion/friend/feed/) | 女装私服与细节 |
| [men’s FUDGE](https://mensfudge.jp/snap) | [RSS](https://mensfudge.jp/snap/feed) | 城市街拍与档案合照，单列为「街拍」 |
| [MEN’S NON-NO](https://www.mensnonno.jp/modelsnap/) | [RSS](https://www.mensnonno.jp/modelsnap/feed/) | 男装模特私服 |

来源的刊登日期按北京时间展示，拍摄时间可能更早。男女装分类依据原刊栏目。men’s FUDGE 参与男装杂志组的周刊编选，实拍页将其单独展示为「街拍」。分类不代表对照片中人物性别的判断。订阅中提供的图像仅在浏览时从原站读取，显示来源与原文入口。应用安装包与周刊仓库不收录这部分图片、文章正文或用户数据。公开订阅不代表图片可自由转载。名称和导读由观衣按原文标题与栏目关键词编排，实拍页不推断个人身份或身体特征。

独立的[观衣周刊](https://github.com/zolicat/guanyi-weekly)仅发布生成脚本、原站链接及编选资料。应用可直接获取原站穿搭，周刊更新使用单独的公开目录。[自动出刊工作流](https://github.com/zolicat/guanyi-weekly/actions/workflows/weekly.yml)已启用。首批 8 期按实拍内容撰写中文导读，后续按原刊日期、关键词、栏目多样性和封面去重规则生成。已有期次不被自动改写。

## 穿衣手记

首版含 24 套原创日常搭配、103 处观察标注、18 件示例衣物、2 组控制变量的穿搭对照与一张封面。图像为使用 OpenAI 图像生成工具制作的教学示意。图片内的人物与服装不代表代言或具体品牌产品。画面中的纤维、反光、防护性与色值只用作视觉讨论，购买时要以实物、尺码和洗标为准。以展示真实品牌作品为目的的链接都在系统浏览器中打开。

- `assets/img/cover.webp` 为封面。
- `assets/img/look1.webp` 至 `look24.webp` 为完整造型。图上定位以画幅的百分比记录在 `assets/looks.js`。
- `assets/img/trial1.webp` 至 `trial4.webp` 用于衣摆、前襟对照。生成图的姿势、光线与细节可能略有差异。
- `assets/img/sample1.webp` 至 `sample18.webp` 用于离线演练。边缘去底算法也用于应用的手动去底功能。

## 设计观察原册

观察问题和练习由观衣编写。链接指向品牌原始资料，没有将其商品照片、商标图形或整册内容打包。

- [LEMAIRE 2026 春夏男装](https://www.lemaire.fr/collections/spring-summer-2026-collection-men)
- [45R 藍職人いろいろ45](https://45r.jp/ja/news/aishokunin-spring2026-news)
- [PLEATS PLEASE ISSEY MIYAKE](https://us.isseymiyake.com/pages/pleatsplease)
- [Margaret Howell 2026 秋冬造型册](https://www.margarethowell.co.uk/pages/margaret-howell-aw26-lookbook)
- [Goldwin 2026 春夏生活系列](https://www.goldwin-global.com/eu/collection/ss26/lifestyle/)
- [MUJI 店员穿搭](https://www.muji.com/jp/ja/store/articles/staff-blog/myoutfit/1661629)

## 服饰典藏

来源为 The Metropolitan Museum of Art, Costume Institute。馆方的[开放接口与 Open Access 说明](https://metmuseum.github.io/)提供作品信息与图像授权标记。只收录 `isPublicDomain` 为真、部门为 `Costume Institute` 且有馆方图片的条目。公版图像按馆方 Open Access（CC0）提供。详细入藏说明、作品名称和馆藏号保存在 `assets/museum.js`，原条目可从详情页打开。

内置条目为 [80769](https://www.metmuseum.org/art/collection/search/80769)、[82122](https://www.metmuseum.org/art/collection/search/82122)、[83924](https://www.metmuseum.org/art/collection/search/83924)、[157668](https://www.metmuseum.org/art/collection/search/157668)、[157728](https://www.metmuseum.org/art/collection/search/157728)、[157729](https://www.metmuseum.org/art/collection/search/157729)、[157858](https://www.metmuseum.org/art/collection/search/157858)、[158334](https://www.metmuseum.org/art/collection/search/158334)、[158357](https://www.metmuseum.org/art/collection/search/158357)、[159199](https://www.metmuseum.org/art/collection/search/159199)、[159244](https://www.metmuseum.org/art/collection/search/159244)、[159482](https://www.metmuseum.org/art/collection/search/159482)、[159483](https://www.metmuseum.org/art/collection/search/159483)、[168730](https://www.metmuseum.org/art/collection/search/168730)。

每次在线补充检查同一类别的一批结果。若馆方未开放图片、临时不可达或条目已经收录，新收录数可能为零。仅凭接口的条目总数无法推断有多少幅可用的公版图片。

## 软件与许可

- [Noto Serif SC](https://github.com/notofonts/noto-cjk) 字体使用 SIL Open Font License 1.1，见 [Noto-OFL.txt](../assets/vendor/Noto-OFL.txt)。
- [Tabler Icons](https://github.com/tabler/tabler-icons) 3.60.0 的部分图标使用 MIT 许可，见 [Tabler-MIT.txt](../assets/vendor/Tabler-MIT.txt)。
- 观物 Guanwu 的本地 Android 工程提供构建与 WebView 外壳的参考，见 [Guanwu-MIT.txt](../assets/vendor/Guanwu-MIT.txt)。两款软件的数据目录与应用标识独立。
- 原 52 个选题与 10 节课程由观衣编写。2.0 将选题转入学院，独立周刊使用原站实拍资料。
