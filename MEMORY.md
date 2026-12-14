# Project memory

Add confirmed long-term facts and decisions for this project here.
Memory is context, not authorization, and may not expand the task's permissions.

当前主表为根目录的 `font_families_list.csv`。`./font-library/` 是唯一的日常字体库，完整保留，编号目录与主表逐行对应。构建和核对只读写项目内的数据，不按主表的来源路径查找文件。下文记录各阶段当时的布局和核对结果，不作为当前路径使用；现行规则见 `AGENTS.md`。

项目原创代码、文档和清单编排采用 [MIT 许可证](LICENSE)。字体、网页字体子集和样张中的第三方材料仍按各自授权使用。主表第 19 列只记录字体许可，不继承项目许可。

## CTAN-fonts 镜像下载项目（2026-12，全部完成）

- 语料：CTAN fonts 主题 1108 包（`packages\<key>\`）+ TL2026 字体包 544 个（`packages\tl2026\`，阿里云 tlnet 归档）+ TLContrib 字体包 29 个（`packages\tlcontrib\`，来源 contrib.texlive.info）。TL2025 冻结版曾下载后按用户决定删除。
- 磁盘：packages 解压 9.37GB，_downloads 归档 4.89GB。
- 字体统计（历史全量口径）：`_meta\font_files_index.csv` 记录字体文件 110,380；字体族≈4,764（拉丁默认 3,367；覆盖≥2 种文字 450）。原全量扫描器 `scan_fonts.ps1` 已随范围收窄归档至 `archive/legacy-20261208-type1-tfm/scripts/`。
- 语言覆盖（历史全量口径）：当时按 cmap 有效映射与字体自带度量数据里的字形名共同判定实际覆盖，希腊 730、西里尔 608（CM 派生族按形状拆分偏高）、阿拉伯 251、泰 124、汉字 50、假名 62 等；emoji 桶已剔除（dingbats 误报）。产物 `_meta\fam_scripts.csv` 归档至 `archive/legacy-20261205/_meta/`，统计脚本 `scan_cmap.py`/`scan_afm.py`/`combine_lang.py` 归档至 `archive/legacy-pipeline-20261206/scripts/`。
- 数学字体（`_meta/otf_math.jsonl`）：只统计现代 OpenType 字体中带 MATH 表、且具备可伸缩字形（VertGlyphCount、HorizGlyphCount 均大于 0）的 face；该列已冻结，按规则人工维护。
- 衡线/无衡线判定（历史全量口径；原脚本 `serif_sans_combo.py` 已归档至 `archive/legacy-pipeline-20261206/scripts/`，用户选定 A+D+E 方案）：A=PANOSE serifstyle（修正分段：2-8=衡线、9-13=无衡线，仅 kind==2 时有效）；D1=族名关键词；D2=Berry 前缀表（cmr/cmrss/ptm/phv 等，任意格式匹配，长前缀优先）；E1=font-sans/font-serif 主题；E2=包描述文本（严格 sans-serif 词匹配）。优先级 D1>A>D2>E1>E2，冲突记录。渲染法（原脚本 `serif_detect.py`，已归档同目录；字母 I/H/E/T 顶部宽度/中段宽度比值，阈值 1.15/1.08）作抽样审计，一致率 83%；喇叭口无衡线（cabin/venturissans/luciole）和斜杠 I 无衡线（atkinson）是渲染法已知盲区。数学名模式（cmmi/cmsy/bkm-* 等）优先归数学。结果：941/3503 正文族已判（sans 589 / serif 293 / math 241），合并后 `_meta\fam_classified.csv`（现归档至 `archive/legacy-20261205/_meta/`；正文未细分降至 2617）。
- 技术要点：Windows tar.exe 不识别 xz（用 python lzma）；tlpdb 文件行前缀 ` RELOC/`；TUNA 不镜像 tlnet/tlcontrib；TLContrib 已迁 contrib.texlive.info；Remove-Item -Force 被禁止用非强制递归删除；TTF name 表解析需按 platform 分支解码（mac-roman/utf-16-be）并过滤含控制字符的乱码。
- 下载及分析脚本统一在 `scripts\`，元数据在 `_meta\`；Catalogue 镜像清单与网页在 `fontcatalogue-mirror\`。

## 范围与维护方式变更记录

- 字体分析范围收窄为现代 OpenType 字体（.ttf、.otf）。主表 `font_comparison/font_families_list.csv` 共 851 行、838 个不同字体族名、24 列（末尾为 `字重数` 与 `字重列表`），仅含 OTF/TTF；逐项证据不写进主表，另存 `archive/legacy-20261205/font_evidence-20261205.jsonl`；TTC 的 Asana 集合按两个 face 拆成两行 TTF 登记，未解包为独立文件。

- 主表第 2–7 列为标准 name 表字段：字体族名（ID 1）、字体子族名（ID 2）、全名（ID 4）、PostScript 名（ID 6）、排版族名（ID 16）、兼容全名（Mac）（ID 18）。一行多成员时只取一个代表成员：排版族名与族名一致者优先，其次 Regular、Italic，再取族名最多者；名称列按此规则手工维护。
- 清单之外的条目、4,006 行全量清单、扫描账本与 1,139 个只含历史格式的包已归档至 `archive/legacy-20261205/`，可回退，未物理删除。
- 上文的 110,380 文件、≈4,764 族等统计为收窄前的历史全量口径，仅作背景参考；当前以 851 行 OTF/TTF 清单为准。
- 代码口径同步收窄（2026-12-06）：旧格式取证模块、4,006 行重建/比对管线、族名与族标识推导（`font_family_names.py`、`font_family_identifiers.py`）及收窄前的一次性分析脚本共 56 个文件，已移到 `archive/legacy-pipeline-20261206/scripts/`，可整体放回 `scripts/` 回退。现行维护改为数据列手工维护；批量填写 CSV 的脚本已删除，建站与样张生成脚本保留。数学（9 行）、造型风格（163 行）、Family Name 是逐项复核结论，重算会改动已定条目，不提供整列刷新。
- 2026-12-08 二次收窄：TLPDB 原始转储、Catalogue 清单、旧口径比对/审计记录、旧格式主题页与全量扫描器移入 `archive/legacy-20261208-type1-tfm/`，`_meta/` 与 `font_comparison/` 只留与 851 行对应的数据；`font_style_catalogue.py` 改为找不到现行文件时回落归档副本。主表 24 列的归类与计算方式见 `columns.md`。
- 2026-12-08 列口径再收窄：「字体族标识」（原第 10 列）核实为 Type1 / pdfLaTeX 入口而非 OTF/TTF 用法（全仓 7,367 个 `.fd` 无一经 `.map` 指向 `.otf`；329 行有值中 314 行只在 Type1 路径成立，仅 15 行能对到 `tu*.fd`）。整列删除，主表 28 列 → 27 列，原值与判定依据归档到 `archive/legacy-20261208-famident/`，可逐行回填。
- 2026-12-08 同日再删「数学用途判据」（原第 13 列）：它与「是否数学字体」一一对应的逐 face 证据文字，855 行各不相同，不参与检索与筛选，属于中间取证。整列删除，主表 27 列 → 26 列（本次来源列合并后为 24 列），快照归档 `archive/legacy-20261208-mathjudge/`。结论列「是否数学字体」及其口径不变。
- 用户已明确：分类结论类列（是否数学字体、文字系统、造型风格、字宽模式、可变性等）以后由人工或 AI 逐行判断，不要求 `scripts/` 自动生成；现行 `scripts/` 只作辅助核对手段。
- 2026-12-08 包名列改口径：第 9 列「包名」从发行包名改为可填进 `\usepackage{...}` 的宏包名（取自包内 `.sty`）；单来源包取其主 `.sty`，多来源包只取与字形族名或包名对得上的，跨源同名包先合并再判定；只提供字体、无 `.sty` 时留空。当前 490 行有值、365 行留空、244 个不同值。CTAN/TL 链接列仍按发行包名生成，与第 9 列不一定对应，待后续合并链接。
- 2026-12-08 「文字系统」列改粗分类：115 种 UCD Script 细粒度组合收敛为 12 类受控标签（拉丁、希腊、西里尔、中文、日文、韩文、阿拉伯、希伯来、印度系、东南亚、古文字/其他）+ 符号专用、未知，共 54 种组合；通用/继承/Unicode 未知属技术类别不计入，逐成员 Script 明细留在证据侧档。映射规则见 `classification.md` 第二节。同日逐行审核「造型风格」855 行（Catalogue tar 栏目页 + 字体元数据交叉），修正 3 行：IBM Plex Mono、Noto Sans Mono、TlwgMono → 打字机体。
- 2026-12-08 新增第 15 列「CJK分类」：按“宋、黑、楷、仿”中文四体框架扩展日韩共 8 取值（宋体/黑体/楷体/仿宋/明朝体/哥特体/Batang/Dotum），只填汉字+假名+谚文 ≥1000 码位的真 CJK 字体（46 行），按设计语种取值，韩文手写体等不在八类内的留空。规则见 `classification.md` 第七节。
- 2026-12-08 删除可变性维度：855 行中可变字体仅 4 行（Junicode VF、Lora、Pennstander Thin、Pennstander Math Variable，占 0.5%），不值得为此维护两列。4 行与「可变性」「变化轴与实例」两列一并删除，主表 855 行 → 851 行、27 列 → 25 列，序号重排为 1–851；被删行完整记录、两列快照与 `refresh_font_variability.py` 归档 `archive/legacy-20261208-variability/`，`classification.md` 第九节标记停用但保留原文。`font_class_results.py`/`font_class_audit.py`/`font_class_modern.py` 仍是删列前口径，运行前需先适配。
- 2026-12-09 「字宽模式」列全量实测并定口径：按文字系统分集测 `hmtx` 前进宽度（每组至少 4 个非零宽字符），851 行全部过一遍。口径定为单值——各文字系统内部都等宽即记 `等宽`（含拉丁与汉字 1:2 固定网格）；含 CJK 字形的字体以 CJK 网格为准（CJK 全等宽记 `等宽`，即使拉丁比例宽）；CJK 内部模式不一致记 `混合`；无任何文字字符的符号/图标/记谱字体记 `未知`（字形全同宽不算证据）；族内成员字宽不同按代表成员实测记单值，取消 `; ` 双值。共改 71 行：56 行按实测修正（8 行比例宽→等宽，含 Roboto Mono、Noto Sans Mono；43 行混合→等宽；Pennstander、QTDingBits 混合→比例宽；UnPen、UnPenheulim 比例宽→混合；BZ Byzantina 比例宽→未知）+ 15 行双值归一。新分布：比例宽 633、等宽 126、未知 83、混合 9。遗留 46 行可测字符不足、28 行字体不可读，维持原值；实测在字体包清理前完成，清理后无法重测。规则见 `classification.md` 第七节。
- 2026-12-09 展示站点整体删除：`site/`（`index.html`、`styles.css`、`app.js`、`data.js` 与 100 张样张 PNG）和生成器 `scripts/build_font_demo.py` 一并删除，网站的构建与界面设计从零重新开始。旧界面约定（样张卡片浏览、样张状态筛选、`?variant=A/B/C` 三种布局、无样张标注规则）全部作废，新界面暂无约定。
- 2026-12-09 样张功能彻底移除：本地预览服务 `scripts/preview_font_families.py` 去掉样张面板、`/sample.png` 路由与 `font_preview_samples` 依赖；随之失去调用方的 `font_preview_samples.py`、`font_preview_modern.py`、`font_math_sfnt.py`、`font_resource.py`、`test_font_preview_samples.py` 一并删除。`scripts/` 现在只有预览服务与 `test_font_table.py`（6 项测试全绿），预览服务只用 Python 标准库。
- 2026-12-09 `font_comparison/` 下的 `comparison_decisions.json`、`named_audit_a.json`、`named_audit_b.json` 三个空占位文件删除，该目录只留主表 CSV。
- 2026-12-09 起 `archive/`、`_meta/` 等历史归档目录已从仓库删除，上文各条记录里「可回退」「可整体放回 `scripts/`」的说法均已失效。
- 2026-12-09 预览服务详情页「公开来源」改按 `, ` 拆分（此前误用 `; `，链接不可点击），`test_font_table.py` 增加多条来源链接的断言，现 7 项测试全绿。
- 2026-12-09 第 392 行 JI2Text 的「字形技术」由 `未知` 改为 `CFF 轮廓`：表目录有 `CFF `、无 `glyf`/`CFF2`。该行本机字体 `HEJI2Text.otf` 已损坏（文件 56515 字节，`hmtx` 声明到 56628 字节；`cmap` 表头 version=3、numTables=0；`CFF` 表头 major=4；`name` 表只有 Mac 平台记录且塞满版权文本），因此「文字系统」「字宽模式」按 `classification.md` 第二节与第七节保持 `未知`，「全名」「PostScript 名」留空（无 name ID 4/6），「兼容全名（Mac）」保留坏 name 表的原始文本。
- 2026-12-09 第 720 行 RIT Uroob 的「字体子族名」为空属原始数据：其 name ID 2 只含一个换行符，不补写推测值。
- 2026-12-09 「支持的OpenType特性」列的畸形标签统一去掉首尾空格：字体里真实存在的 ` RQD`（8 行）与 `sup `（erewhon 1 行，来自 `Erewhon-Italic.otf`）分别记为 `RQD`、`sup`，避免 `; ` 分隔产生歧义。
- 2026-12-09 `columns.md` 计数与当时的数据对齐：字体族名 838、排版族名 605、兼容全名（Mac）759、包名 486 有值 / 242 个不同值、造型风格衬线体 232 / 无衬线体 261、CJK分类留空 805、字形技术 CFF 578 / TrueType 260；数据维护表的列号由 25、26 改为 23、24；「网页表格」改为「本地预览表格」；各文档里指向已删除归档的“可回填／可回退”表述统一改为已删除。
- 2026-12-11 重建展示站点：`site/` 改为静态站点（`index.html` 总表 + `font.html?id=N` 条目），资源由新增的 `scripts/build_site.py` 从 `font_families_list.csv` 与 `output/specimens/` 生成——`site/data/fonts.js`（851 条记录、内嵌 JS 便于 `file://` 打开）、`site/specimens/NNN-1.webp`（1,084 张，1100px 宽 q72，约 61 MB）、`site/assets/fonts/pagella-*.woff2`（TeX Gyre Pagella 子集）。界面约定：筛选条置于表格上方（格式、数学、造型风格、文字系统、字宽、CJK、许可、字重、含样式集），表格仅七列（序号、字体族名、格式、造型风格、文字系统、字重、许可），行悬停预览样张；条目页左列七节信息（含全部 24 列原始值）、右列可翻页/缩放的样张。筛选状态写入 URL 参数。2026-12-09 那条「展示站点整体删除、新界面暂无约定」作废。
- 2026-12-14 删除 `archive/` 中的旧站原型、文字系统核对脚本和中间报告。

## 站点样张查看方式（2026-12-11）

- 条目页右侧默认内嵌样张 PDF（`site/pdf/<序号>-<族名>.pdf`，由 `build_site.py` 从 `output/specimens/` 复制），`#zoom=page-width` 按页宽缩放并纵向滚动，一个 PDF 连续显示「样张」与「样式集对照」两页，不再拆成页签。
- 保留「图像」模式（`site/specimens/*.webp`，760px 宽）作为浏览器不渲染内嵌 PDF 时的兜底与拖动预览；hover 预览也用这套图。
- `site/data/`、`site/specimens/`、`site/pdf/`、`site/assets/fonts/` 均由站点构建脚本生成。

## 站点发布

离线站点与 GitHub Pages 共用主表、网页源码和根目录 `LICENSE`。仓库保存 `site/pdf/` 中的公开样张和 `site/assets/fonts/` 中的三个界面字体子集。Pages 直接从 PDF 生成预览图，不依赖 Release。发布条件和首次配置见 [README](README.md#发布到-github-pages)。

## 「文字系统」覆盖门槛（2026-12-11）

- 原判定是「有一个字形的 Unicode 映射即计入该文字」，导致 μ/π 这类零散字形把 276 个拉丁字体标成希腊文、1 个假名字形把 IBM Plex Math 标成日文。现改为覆盖率门槛：拉丁 52、希腊 48、西里尔 66、阿拉伯 28、希伯来 27 个基本字母须全覆盖；印度系/东南亚/古文字按单一文字 ≥ 40/40/25 字符；中文 ≥ 3000 汉字（或注音 ≥ 35、彝文 ≥ 500）；日文须平假名 ≥ 80、片假名 ≥ 80 且有 ≥ 1000 汉字；韩文 ≥ 1000 谚文音节。
- 门槛不适用于两类行：只有传统编码（无 Unicode `cmap`）的 9 个문체부韩文字体按字体族保留「韩文」（已确认）；`548 Noto Serif TC` 经核实路径无误（`emo` 包只有 3 字形、2 汉字的 Noto Serif TC 子集 `emo-lingchi.ttf`，是 `extra` 选项 `\lingchi` 宏的专用片段），改记「符号专用」。
- `548` 的 `CJK分类` 一并清空（该列只填真正的 CJK 字体）；许可证按**字体文件本身**取 `OFL-1.1`：宏包文档写明该字体是 Noto Serif 繁体子集、适用 SIL OFL 1.1，宏包自身的 Apache-2.0 是代码/图形部分，不算字体许可。同类情形一律以字体文件的许可为准，不继承宏包许可。`354 HangulMath Sans` 只有谚文子音母音字形，确认记「符号专用」。
- 取证脚本 `scripts/audit_scripts.py`（只读，输出 `output/analysis/script_coverage.json`）；本次改写 394 行，标签数变为拉丁 696、符号专用 115、希腊 243、西里尔 217、希伯来 37、印度系 37、中文 35、日文 33、韩文 33、古文字/其他 31、阿拉伯 30、东南亚 21、符号专用 116、未知 4（blsy、CS Bitstream Charter、rblmi 的 `cmap` 只有传统编码映射，JI2Text 无 Unicode `cmap`）。

## 许可证全表交叉核对（2026-12-11）

- 以下数字来自当时对字体声明、包内许可文件和发行包信息的交叉核对。现在 `scripts/audit_licenses.py` 只把主表与 `./font-library/` 内的字体声明对照，结果写入 `output/许可证-交叉核对.csv`，不改主表。未识别出声明时列为「本地证据不足」，不再查询包内文件或发行包数据库。
- 851 行中：522 行与字体声明一致，9 行由包内 `fonts/LICENSE.OFL` 支撑（lilyglyphs 的 Emmentaler 系列，字体里残留的是上游 LilyPond 的 GPL 声明），316 行字体本身没有任何许可声明，4 行曾提示「疑似继承包许可」。
- 4 行逐条核实：`392 JI2Text` 的 name 表载有 Bravura 的 OFL 原文，但 `helmholtz-ellis-ji-notation` 的 README 明确写着 HEJI2Text.otf 用 CC BY 4.0，保留现值的 CC BY 4.0；`767 TeX Gyre DejaVu Math` 的 name 表只留上游 DejaVu 声明、包内 README 明确 GUST，保留 GUST；`838 Waree` 等 TLWG 字体 name 表内嵌 Bitstream Vera 文本，发行包 `COPYING` 为 GPL，维持 GPL 2.0+；`462 Luciole` 四个 TTF 均声明 CC BY 4.0，主表原记 SIL OFL，已改为 `CC BY 4.0`（同包 `463 Luciole Math` 的两个 OTF 确实声明 OFL-1.1，同族按 face 分别取值，不做族内统一）。

## 数学字体判定

第 12 列只分「是」和「否」。按[数学用途判据](classification.md#三数学用途)逐成员核对后，35 条为「是」，816 条为「否」。`ssty` 只作为 OpenType 特性保留。下列条目均记为「否」：

- 269、270、271、279、281、285、293、549：有 `ssty`，没有 `MATH` 表。
- 007–011、493、531、532：有 `MATH` 表的成员纵向和横向计数均为 0。
- 453、457–460：有纵向可伸展字形，横向计数为 0。Linux Libertine O 的纵向计数为 3，Logix 为 73，Logix Mono 为 69。

同一 TTC 的成员分别判定。041 Asana 的两个计数均为 0，042 Asana Math 的纵向计数为 77、横向为 36，分别记为「否」和「是」。
