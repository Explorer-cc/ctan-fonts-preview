# 项目一致性检查与旧版内容清理

按以下顺序逐项处理。主表 `font_families_list.csv` 现有 851 条记录、24 列，每行对应一个字体族的一种格式。`font-library/` 是唯一日常字体库。核对脚本只提供证据，分类和许可有分歧时逐行复核，不批量改写主表。

## 1. 统一分类判据和统计数字

- [ ] `classification.md:143–153`：修正数学字体判据。不能只看是否有 MATH 表；`VertGlyphCount` 和 `HorizGlyphCount` 都大于 0 才记为「是」。只有 MATH 常量、没有可伸展字形的记为「否」。该列不留空，保留「仅 ssty」分类。
- [ ] `classification.md:97、122、409`：删除「有字形即算覆盖」的旧说法，统一采用第二节的覆盖门槛。无 Unicode cmap、无法验证的条目保留原值，主表目前有 4 条「未知」。
- [ ] `classification.md:409、411`：删除独立「数学用途判据」列、整表生成器和生成后五遍审核的旧流程。主表已不再使用该列和生成器。
- [ ] `columns.md:34`：文字系统组合从 37 种改为 36 种。补齐中文的注音、彝文门槛，明确日文要求平假名和片假名各至少 80 个、汉字至少 1,000 个。
- [ ] `columns.md:36`：统一 CJK 分类统计。45 条非空、806 条为空；多值条目共 3 条，序号为 542、545、547。删除「805 条为空」「4 条多值」的旧数字。
- [ ] `MEMORY.md:65`：区分历史数字和当前统计。「符号专用」现有 116 条，不是 115 条。
- [ ] `font-comparison.md:20`：更正列顺序。第 23 列是「字重数」，第 24 列是「字重列表」。

## 2. 修正核对脚本

- [ ] `scripts/audit_scripts.py:83–91`：TTC 按主表对应的 face 读取 cmap，不再固定读取第 0 个。用 `ASANA.TTC` 核对：041 Asana 对应 face 0，042 Asana Math 对应 face 1。
- [ ] `scripts/audit_licenses.py:148–158`：按条目选择 TTC 成员，不能读到第一个有效 face 就停止。分别核对 041 和 042 的许可声明。
- [ ] `scripts/audit_scripts.py:132–134`：韩文门槛只统计谚文音节，不能把 `Hang` 下的字母也计入 1,000 个音节。
- [ ] `scripts/audit_scripts.py:165–172`：检查报告使用方，清理 851 条记录中均为 `null` 的 `proposed` 字段。
- [ ] `scripts/audit_scripts.py:67–80`：移除现行覆盖判定不再调用的 `script_group` 旧映射函数。

以上问题影响核对证据的可靠性，不能据此直接认定主表分类或许可有误。

## 3. 更新样张辅助文件中的旧路径

将字体路径前缀从 `CTAN-fonts/` 改为 `font-library/`。保留编号、文件名、TTC face、字形数据和校验值，不改动样张 PDF。

- [ ] `output/specimens/样张索引.xlsx`：更新代表成员的字体路径，保留 PDF 链接。
- [ ] `output/specimens/特殊字形核验.json`：更新全部 124 条记录的 `font` 路径。
- [ ] `output/specimens/stylistic-sets/规则与字形数据.zip`：更新压缩包内的字体路径，检查 `全表筛查.json`、`comparisons/` 和 `rules/` 中的成员引用。
- [ ] 更新后逐项核对路径能否定位到对应编号目录下的字体，并确认样张索引仍能打开对应 PDF。

## 4. 修正网页文案和显示逻辑

- [ ] `site/index.html:36`：将 `851 OpenType faces` 改为 `851 OpenType entries`，避免把 851 条字体族与格式记录误称为 851 个独立字面。
- [ ] `site/index.html:168`：文字系统说明补充覆盖门槛，明确零星字形不算覆盖。
- [ ] `site/assets/app.js:95、793`：不要把所有非数学字体都标为「正文」。检查图标、符号字体的筛选标签和条目页标题。
- [ ] `site/assets/app.js:842、920`：「来源与许可」和「全部 24 列」采用相同的许可证显示规则，去掉「版本未注明」「见原文」等编辑性补充，保留实际授权条件。

检查时在公开网页源码和网页数据中未发现旧字体库路径、旧镜像路径或本机绝对路径。更新后仍应只展示公开来源和字体文件名。

## 5. 清理失效引用，精简历史文档

- [ ] `classification.md:198–208`：将指向已删除的 `fontcatalogue-mirror/` 的 8 个链接换成 LaTeX Font Catalogue 官网链接。
- [ ] `classification.md:128、252`：区分来源记录和实际字体位置。核对字体时按编号查找 `font-library/`，不要依赖 CSV 第 22 列，也不要笼统写成「清理后无法重测」。
- [ ] `classification.md:308–386`：精简已经停用的可变字体和变化轴判据，以及不再适用的 Type1 等旧格式分类流程。
- [ ] `AGENTS.md`：将 `output/许可证-交叉核对.csv` 标明为运行 `scripts/audit_licenses.py` 后生成的报告，不假定文件始终存在。条目页章节名与网站的「字体资源」保持一致。
- [ ] `font-comparison.md`：更新原始包备份、旧比较表、镜像和已删除的生成脚本等描述，区分历史做法与现行核对方法。
- [ ] `MEMORY.md`：压缩旧下载流程、110,380 个字体文件、4,764 个字体族、旧脚本、归档和回退方式等历史记录，保留仍能解释当前判定的依据。
- [ ] `columns.md`：精简已删除列和旧归档目录的说明，保留现行 24 列的定义和维护方式。
- [ ] `.gitignore`：复核 `archive/`、`_meta/`、`packages/`、`_downloads/` 和旧镜像目录的忽略规则。仍能防止误提交的规则可以保留。

## 不列入删除范围

- CSV 第 22 列中的 `packages\...`、`texlive\2026\...` 记录原始来源，不是当前字体库的定位路径。
- `output/analysis/script_coverage.json` 是现行覆盖报告，3,892 条文件路径已使用 `font-library/`。
- `output/specimens/` 下的样张 PDF、索引和字形证据继续保留，只修正失效引用。
- `site/pdf/` 和 `site/assets/fonts/` 是 GitHub Pages 的构建输入。
- `output/pages/` 是 CI 构建时生成的临时发布目录，保留构建流程，不必长期保存目录副本。
