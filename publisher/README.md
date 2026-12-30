# 观衣 · 本周穿衣

每周选几套值得多看一眼的日常穿搭。把一套男装和一套女装放在一起看，留意肩线、裤脚、衣料垂感和层次，再从自己的衣橱里试一种变化。

查看[按日期排列的目录](https://github.com/zolicat/guanyi-weekly/blob/main/index.json)或打开[分期正文](https://github.com/zolicat/guanyi-weekly/tree/main/issues/)。观衣 Android 版会在「周刊」中呈现这些文字和原刊照片。

## 栏目

| 来源 | 观察方向 |
| --- | --- |
| [本日の FUDGE GIRL](https://fudge.jp/fashion/fudge-girl/) | 女装的日常配色与轮廓 |
| [FUDGE FRIEND](https://fudge.jp/fashion/friend/) | 日常私服，同一套衣服的细节 |
| [men’s FUDGE](https://mensfudge.jp/snap) | 城市档案街拍，含各式穿搭与合照 |
| [MEN’S NON-NO](https://www.mensnonno.jp/modelsnap/) | 模特私服与单品穿法 |

时间取自原刊 RSS 的刊登日期。街拍作品可能拍摄于更早的年份。女装杂志和男装杂志是两个采稿分组。城市街拍保留为独立浏览栏目，分组不表示照片中人物的性别。首批八期经过看图选题，后续各期按原刊日期和关键词自动编选。原文、照片和署名请查看各来源链接。

## 编选与存档

- 北京时间每周日 18 点截稿。只考虑上一次截稿之后至本次截稿时发布的条目，已经入刊的链接和相同首图不再选用。
- 每期从女装和男装杂志各选 2 至 4 组。至少三个栏目可用，并且两类作品均达到最低数量才编入新刊。来源不足时留空，后续可按原始日期补刊。
- 索引 `index.json` 按日期倒序，正文使用 `issues/YYYY-MM-DD.json`，历史补刊标记为 `backfill`。已保存的期号不改写。
- 仅存原站链接、日期、栏目与导读。图片由原站提供，仓库不托管图片、文章全文、读者数据或应用安装包。图片的使用和转载遵循原站规定。

本目录是生成器的源码副本。实际出刊和存档由[独立仓库](https://github.com/zolicat/guanyi-weekly)负责，应用仓库里的 `weekly.yml.example` 只供参考。使用 Node.js 22 或更高版本，在应用仓库根目录运行 `node --test publisher/weekly.test.mjs` 可离线检查选稿和去重规则。
