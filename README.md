# CTAN 字体清单

这份[字体族清单](font_families_list.csv)收录了 838 个字体族名，共 851 条记录。可以按文字系统、造型风格、数学排版支持和字体许可筛选，再看样张和样式集对照。

- **查数据**：下载 CSV，用表格软件打开。每行对应一种字体族和格式的组合。
- **看样张**：打开[字体样张网站](https://explorer-cc.github.io/ctan-fonts-preview/)，也可以直接查看仓库中的 [PDF](site/pdf/)。
- **找字体**：维护者按序号在 `./font-library/` 下查找。仓库不包含完整字体库。

项目原创代码和文档采用 [MIT 许可证](LICENSE)。字体和其他第三方材料的授权见[来源与许可](#来源与许可)。

## 数据范围

- 主表有 24 列，含 581 条 OTF 记录和 270 条 TTF 记录。
- 只覆盖现代 OpenType 字体（`.ttf`、`.otf`；TTC 按 face 拆行），不包含 Type1、Metafont 等旧格式。
- 来源包括 CTAN、TeX Live 2026、TLContrib 与 LaTeX Font Catalogue。各行的「公开来源」保留对应网址。
- 分类结论（文字系统、造型风格、CJK分类、字宽模式、数学字体等）以逐行人工或 AI 判断为准，不要求脚本生成。

列的归类、取值与计算方式见 [列说明](columns.md)，分类判据见 [分类规范](classification.md)。

## 目录

| 路径 | 用途 |
| --- | --- |
| `font_families_list.csv` | 唯一维护的字体族主表 |
| `./font-library/` | 唯一的本地字体库，按主表逐行编号，完整保留 |
| `site/` | 静态网站：`index.html` 总表与筛选、`font.html` 条目详情、`about.html` 数据说明 |
| `scripts/build_site.py` | 从主表和本机资源生成网页数据、样张 PDF、预览图、界面字体子集及许可证副本 |
| `scripts/build_pages.py` | 校验主表和公开样张，生成预览图并将站点打包到 `output/pages/` |
| `.github/workflows/pages.yml` | 在 GitHub Actions 中校验站点并发布到 GitHub Pages |
| `scripts/audit_scripts.py` | 只读取证：逐字体读 `cmap`，按覆盖门槛核对「文字系统」并输出审计报告，不改主表 |
| `scripts/audit_licenses.py` | 对照主表与编号目录中字体的许可声明，输出 `output/许可证-交叉核对.csv`，不改主表 |
| `output/specimens/` | 逐字体样张 PDF |
| `columns.md` | 24 列的归类、取值与维护方式 |
| `classification.md` | 分类判据与冻结口径 |
| `font-comparison.md` | 与 LaTeX Font Catalogue 对照的方法和差异实例 |
| `MEMORY.md` | 项目范围与数据口径的变更记录 |
| `AGENTS.md` | 编辑清单时应遵守的维护规则 |
| [LICENSE](LICENSE) | 项目 MIT 许可证原文 |

## 按序号找字体

目录名为 `三位序号-字体族名`，例如 `001-a picture alphabet`、`002-Aboensis`。同族的 OTF 与 TTF 分行存放：`003-Academicons` 是 OTF，`004-Academicons` 是 TTF。

当前 851 行都有对应的非空目录，共 3,892 个字体文件。同一目录里，同名且内容相同的文件只留一份；TTC 集合按 face 登记，保留集合文件，不拆成单独的 TTF。因此文件数不等于字体族数。

查找字体、核对文字和许可、生成网站界面字体都只用 `./font-library/`。脚本只在项目内读写数据，不查外部备份或系统 TeX Live。第 22 列「文件路径」只记录来源，不用于打开文件。编号目录缺失或为空时，核对报告会标明缺失，不去别处找同名字体。

## 本地网站

刚克隆仓库时，只需 Python 3.12 和两个依赖就能构建离线站点：

```sh
python -m pip install pypdfium2 Pillow
python scripts/build_pages.py
```

双击 `output/pages/index.html` 即可浏览。再次构建前，先移走旧的 `output/pages/`。

本地已有 `output/specimens/` 的样张 PDF 和 `font-library/770-TeX Gyre Pagella/` 的界面字体源文件时，在仓库根目录运行：

```sh
python -m pip install pypdfium2 Pillow fonttools brotli
python scripts/build_site.py
```

双击 `site/index.html` 打开首页。悬停在某一行可预览样张，点击进入条目页。按 ← 或 → 切换字体。浏览器无法显示内嵌 PDF 时，可切换到「图像」模式。

首页筛选项和条目页「全部 24 列」的问号可悬停或点按，查看各列的含义和分类依据。点击顶部「数据说明」可在新标签页查阅全部 24 列，按目录跳转到任一列。

条目页的「字体资源」列出 CTAN 包页、目录和可用的发行包链接。网页的第 22 列只保留字体文件名或 `texmf-dist` 下的相对位置，主表原值不变。新增 CTAN 包时，从 [CTAN 包信息](https://ctan.org/help/json/2.0/pkg) 的 `ctan.path` 取得目录，补入 `scripts/ctan_directories.json`。不要用 LaTeX 宏包名推测目录。

当前有 851 份 PDF，其中 233 份的第二页是样式集对照，共 1,084 张 WebP 预览图。构建脚本会补齐缺失的预览图，并在源 PDF 更新后重新渲染。只改主表时可运行 `python scripts/build_site.py --skip-images`。

不要手工编辑 `site/data/`、`site/pdf/`、`site/specimens/`、`site/assets/fonts/` 或 `site/LICENSE.txt`。许可证原文只维护根目录的 [LICENSE](LICENSE)。

## 发布到 GitHub Pages

[发布工作流](.github/workflows/pages.yml)直接读取当前提交中的网页源码、CSV、`LICENSE`、`site/pdf/` 和 `site/assets/fonts/`。CI 逐页渲染预览图并生成网页数据，无需创建 Release 或上传压缩包。

首次启用时，在仓库的 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。发布前请确认样张、嵌入字体和界面字体子集允许公开分发。

部署后，工作流会检查首页、条目页、字体数据、PDF 和预览图。需要重新部署时，在 **Actions → GitHub Pages → Run workflow** 选择 `main`。

### 哪些改动会发布

| 操作 | 结果 |
| --- | --- |
| 向 `main` 推送主表、`LICENSE`、`site/`、站点构建脚本或工作流的改动 | 构建通过后自动发布 |
| 向 `main` 提交涉及以上文件的拉取请求 | 只构建和校验，不发布 |
| 只修改 README 等文档 | 不触发工作流 |

更新样张后，运行 `python scripts/build_site.py`，提交 `site/pdf/` 中对应的 PDF。若重新生成了界面字体子集，一并提交 `site/assets/fonts/` 中的三个 WOFF2 文件。PDF 与主表不符、界面字体缺失或渲染失败时，工作流会停止，线上版本不变。

在关联了远程仓库的工作目录中，可用 `gh run list --workflow pages.yml --limit 3` 查看最近的构建结果，用 `gh api 'repos/{owner}/{repo}/pages' --jq .html_url` 查询站点地址。

## 主表要点

- 一行代表「字体族 × 格式」，名称字段与字重字段按成员汇总。
- 第 9 列「包名」写可填进 `\usepackage{...}` 的宏包名；只提供字体、无 `.sty` 时留空。
- 第 13 列「文字系统」按覆盖门槛判定：字母文字要整套基本字母全覆盖，中文要 ≥ 3000 汉字，日文要假名齐全且有 ≥ 1000 汉字，韩文要 ≥ 1000 谚文音节；只出现一两个字形不算。详见 `classification.md` 第二节。
- 第 21 列「公开来源」存 TL、CTAN、Catalogue 的公开链接，按 TL → CTAN → Catalogue 排列。
- 第 22 列「文件路径」存字体文件的来源路径，多条用 `; ` 分隔：
  - `texlive\2026\texmf-dist\...`：本机 TeX Live 路径，或 TLContrib/TDS 布局包按安装后位置映射的路径；
  - `packages\...`：相对于原始包目录的路径，不是相对于编号字体目录的路径。
- 第 23、24 列「字重数」「字重列表」必须一致，当前两列均无空值。
- 第 19 列「字体的开源许可证」以字体文件自己的声明为准。`python scripts/audit_licenses.py` 只核对 `name` 表的 ID 13、14、0 和 CFF `Notice`。报告中的「本地证据不足」表示未识别出许可，不能据此认定可以分发，也不自动推翻已有的人工核对结论。
- 有 20 行未填写「文件路径」。这些字体已从包内压缩文件中取出，可按序号找到；空值不表示本地缺字体。

## 来源与许可

本项目的原创脚本、站点源码、文档和清单编排采用 [MIT 许可证](LICENSE)，版权归 Explorer-cc 所有。复制或分发这些内容的全部或实质性部分时，请保留版权声明和许可声明。

**MIT 许可证不授予字体使用权。** 字体文件、网页字体子集、PDF 中嵌入的字体、宏包及第三方文字和图像仍受各自许可约束。主表第 19 列记录字体许可，第 21 列提供来源链接。使用、嵌入或再分发前，请核对相应字体的原始授权条款。

| 来源 | 官方网址 | 清单中的用途 |
| --- | --- | --- |
| TeX Live | <https://tug.org/texlive/> | `texlive\2026\texmf-dist\...` 路径与 TL 来源链接 |
| TLContrib | <https://contrib.texlive.info/> | TLContrib 字体包的来源链接 |
| CTAN | <https://ctan.org/> | 包页与 `packages\...` 路径的历史来源 |
| LaTeX Font Catalogue | <https://tug.org/FontCatalogue/> | 字体介绍页面链接 |

## 文件命名与数据维护

项目自产文件不使用 `v2`、轮次或日期后缀。数据列直接手工维护，不保留批量填表脚本。
