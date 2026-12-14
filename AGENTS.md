# 项目说明 — 字体族清单

## 当前目标与边界

根目录的 `font_families_list.csv` 是字体族主表。`./font-library/` 是唯一的日常字体库，完整保留，按主表序号查找。`site/` 是唯一展示站点，直接双击 HTML 打开，不依赖本地服务器。

- 主表 851 行 × 24 列，序号 1–851 连续；一行代表「字体族 × 格式」。
- 只覆盖现代 OpenType 字体（`.ttf`、`.otf`；TTC 按 face 拆行），不收录 Type1、Metafont 等旧格式。
- 只在项目根目录及其子目录内读写项目文件，不访问外部备份、系统字体目录或 TeX Live 安装目录。缺少字体或许可依据时记录缺口，不另找副本。项目内不恢复 `packages/`、下载缓存、Catalogue 镜像或历史分析归档。不再下载字体、不重建清单、不恢复旧格式。
- 分类结论（是否数学字体、文字系统、造型风格、CJK分类、字宽模式、OpenType 特性、样式集、许可证等）以逐行人工或 AI 判断为准，脚本只作取证与核对。
- `文字系统` 有覆盖门槛：字母文字须基本字母全覆盖，中文、日文、韩文另设字数门槛；出现一两个字形不算覆盖。判据见 `classification.md` 第二节。
- `许可证` 取字体文件自己的声明，不继承宏包或发行包的许可；同一宏包内不同 face 各自取值，不按族统一。核对结论见 `MEMORY.md` 与 `output/许可证-交叉核对.csv`。
- 不再维护批量填表、刷新或分类脚本；`scripts/audit_scripts.py` 与 `scripts/audit_licenses.py` 只输出证据，不写回 CSV。
- 项目自产文件只保留当前版本，不使用 `v2`、轮次或日期后缀。

列口径见 `columns.md`，判定规则见 `classification.md`。

## 目录职责

| 路径 | 用途 |
|---|---|
| `font_families_list.csv` | 唯一维护的字体族清单 |
| `columns.md` | 24 列的归类、取值与维护方式 |
| `classification.md` | 分类判据与冻结口径 |
| `font-comparison.md` | 与 LaTeX Font Catalogue 对照的方法与差异实例 |
| `MEMORY.md` | 范围、口径与判定结论的变更记录 |
| `scripts/build_site.py` | 由主表与 `output/specimens/` 生成 `site/data/`、`site/specimens/`、`site/pdf/` 与界面字体子集 |
| `scripts/audit_scripts.py` | 只读取证：逐成员读 `cmap`，按覆盖门槛核对「文字系统」，输出 `output/analysis/script_coverage.json`，不改主表 |
| `scripts/audit_licenses.py` | 只读取证：比对主表与编号目录中字体的 `name` 表 ID 13/14/0 和 CFF `Notice`，输出 `output/许可证-交叉核对.csv`，不改主表 |
| `site/` | 静态站点源码：`index.html`、`font.html`、`assets/site.css`、`assets/app.js`、`assets/favicon.svg` |
| `site/data/`、`site/specimens/`、`site/pdf/`、`site/assets/fonts/` | 构建生成的网页数据、预览图、样张 PDF 和界面字体子集 |
| `./font-library/` | 本机字体文件，一行对应一个 `三位序号-字体族名` 目录 |
| `output/specimens/` | 逐字体样张 PDF，供站点构建使用 |

## 网站约定

- 先改 CSV，再跑 `python scripts/build_site.py`；不手工编辑 `site/data/`、`site/specimens/`、`site/pdf/` 里的文件。
- 首页：筛选条在表格上方，表格只展示序号、字体族名、格式、造型风格、文字系统、字重、许可七列，行悬停出样张预览，点击进入 `font.html?id=<序号>`。
- 条目页：左列信息分七节（概要、名称表、来源与许可、OpenType 特性、字重与成员、资源路径、全部 24 列），右列样张固定跟随滚动。列口径变更时两侧同步。
- 样张只放一册 PDF：`site/pdf/<序号>-<族名>.pdf` 用 `#zoom=page-width` 内嵌，一页样张加一页样式集对照连续显示、纵向滚动；不拆页签，不提供「整页」切换（改写 PDF 地址会触发重载并白屏）。`图像` 模式作为浏览器不渲染内嵌 PDF 时的兜底，可拖动查看。
- 外层用每页真实尺寸（`sizes`，单位 pt）算 `aspect-ratio`，宽度由 CSS 决定，页面比例不拉伸；面板高度按视口封顶。
- 展示文案不用括号作补充解释，如写成「56 个特性标签」「没有 GSUB/GPOS 特性标签」，而非「56 个特性标签（…）」。
- 视觉沿用样张的 editorial 语言：暖纸底、细线、teal 小标签、衬线标题。界面衬线字体是 TeX Gyre Pagella 的 WOFF2 子集，从 `./font-library/770-TeX Gyre Pagella/` 取，随构建脚本生成。
- 筛选状态写进 URL 查询参数（`q`、`format`、`math`、`style`、`script`、`width`、`cjk`、`license`、`weight`、`ss`、`sort`），改名或新增参数时保持可回退到全量。

## 数据约定

- 第 9 列「包名」存可填进 `\usepackage{...}` 的宏包名，取自包内 `.sty`；只提供字体、无 `.sty` 时留空。
- 第 12 列「是否数学字体」只填「是」或「否」。至少一个成员具有有效的 OpenType `MATH` 表，且该成员的 `VertGlyphCount` 和 `HorizGlyphCount` 都大于 0，才填「是」。`ssty` 只记在第 17 列，不参与判定。
- 第 13 列「文字系统」按覆盖门槛判定：拉丁 52、希腊 48、西里尔 66、阿拉伯 28、希伯来 27 个基本字母全覆盖；印度系／东南亚／古文字在同一种文字内分别 ≥ 40／40／25 字符；中文汉字 ≥ 3000（或注音 ≥ 35、彝文 ≥ 500）；日文平假名与片假名各 ≥ 80 且汉字 ≥ 1000；韩文谚文音节 ≥ 1000。只出现零星字形不算。无 Unicode `cmap`、无法按字面验证的行保留原值。
- 第 15 列「CJK分类」只填真正的 CJK 字体（汉字／假名／谚文合计 ≥ 1000 码位）；片段、子集、纯符号字体留空。
- 第 19 列「许可证」一行只写一个标识或留空，不写多值；按字体文件声明（`name` ID 13 → 14 → 0 → CFF `Notice`）取值。项目内已有的逐字体授权记录可供人工复核，发行包 `catalogue-license` 只作解释、不作依据。证据不足时保留待核实项，不自动覆盖已有结论。
- 第 21 列「公开来源」存 TL/TL-contrib、CTAN、Catalogue 链接，按该顺序排列，多个用 `, ` 分隔；每行最多 1 个 Catalogue 链接。
- 第 22 列「文件路径」只记录来源，不用于定位或打开本地文件。多个路径用 `; ` 分隔：
  - `texlive\2026\texmf-dist\...`：本机 TeX Live 路径，或 TLContrib/TDS 布局包按安装后位置映射的路径；
  - `packages\...`：相对于原始包的来源路径。不要用编号目录的路径覆盖此列；来源路径留空也不代表本地缺字体。
- 第 23、24 列「字重数」「字重列表」必须一致；斜体与正体同字重，字宽变体不计。
- 不把文件数、包数或虚拟字体数当作独立字体数；不凭名称相似合并字体族。

## 验证

- CSV：列数 24、行数 851、序号连续；`字重数` 与 `字重列表` 档位数一致；各列计数与 `columns.md` 一致。
- 站点：`python scripts/build_site.py --skip-images` 后，`site/data/fonts.js` 的记录数与 CSV 行数一致、每行「文字系统」与 CSV 相同；打开 `site/index.html` 能看到 851 条结果，筛选条的计数与 `columns.md` 相符；条目页样张能连续滚动到第二页。
- 核对脚本：`python scripts/audit_scripts.py` 与 `python scripts/audit_licenses.py` 只在 `output/` 下写报告；结论若与主表不同，逐行人工确认后再改 CSV，不整列刷新。
- 本机字体：目录名与 CSV 的序号、字体族名逐行一致，每个目录非空。若改名或重排序号，同步调整对应目录，不按族名合并不同格式。