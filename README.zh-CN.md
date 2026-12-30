# cvtop

[English](README.md) · **简体中文**

**Your career, in process.**

每种语言维护一份 YAML，用 Astro 生成 htop 风格的个人网站，用 Typst 在本地导出 A4 简历。网站上可以展示项目和文章，投递时再为 PDF 补充私人邮箱和工作经历。

[**在线演示**](https://g-xd.github.io/cvtop/) · [快速开始](#快速开始) · [配置](#配置) · [本地导出 PDF](#本地导出-pdf) · [部署](#部署)

<picture>
  <source media="(max-width: 519px)" srcset="docs/mobile.png">
  <source media="(prefers-color-scheme: dark)" srcset="docs/web-mocha.png">
  <img src="docs/web-latte.png" alt="cvtop 中文首页，右上角显示个人时间轴，列表中选中了 tracefold">
</picture>

<details>
<summary>查看手机界面和 A4 简历</summary>

<p align="center">
  <a href="docs/mobile.png"><img src="docs/mobile.png" width="38%" alt="手机深色界面，右上角为菜单，每行展示项目名、状态和摘要"></a>
  <a href="docs/preview.png"><img src="docs/preview.png" width="58%" alt="单页中文 A4 简历，列出工作经历、项目和教育背景"></a>
</p>

[桌面浅色](docs/web-latte.png) · [桌面深色](docs/web-mocha.png) · [手机](docs/mobile.png) · [中文简历](docs/preview.png) · [英文简历](docs/preview-en.png)

</details>

## 主要功能

- **浏览项目。** 搜索条目，打开详情，按主题阅读相关内容。支持键盘、鼠标和触屏。
- **区分公开展示和求职投递。** 网站可以把项目放在最前面，PDF 可以优先展示工作经历。只用于投递的资料保存在本地。
- **支持中文、英文或双语。** 两种语言的内容、顺序和显示规则可以分别设置。
- **静态部署和离线阅读。** 字体随站点提供。关闭 JavaScript 后依然可以展开详情、切换语言。

## 快速开始

### 1. 预览完整示例

准备好 Node.js 24 和 npm，在项目根目录运行以下命令。

```sh
npm ci
npm run dev
```

打开终端显示的地址。示例默认展示中文，点击 `tracefold` 查看项目详情。按 `/` 搜索「网关」，按 `Esc` 退出搜索，再按 `F7` 切换主题。窄屏可用右上角菜单。示例人物、经历和链接均为虚构。

### 2. 选择要保留的语言

可以直接修改根目录的完整示例，也可以从 [examples/starter/](examples/starter/) 复制精简模板，替换根目录的同名文件。覆盖前请备份已有资料。只编辑精简模板目录不会改变网站。

| 站点语言 | 复制到根目录 | 从根目录移走 |
| --- | --- | --- |
| 仅中文 | [resume.zh.yaml](examples/starter/resume.zh.yaml) | `resume.en.yaml` |
| 仅英文 | [resume.en.yaml](examples/starter/resume.en.yaml) | `resume.zh.yaml` |
| 中英双语 | 两份都复制，分别填写 | 无 |

只保留一种语言时，首页自动使用该语言并隐藏语言切换。双语时可在 [config.yaml](config.yaml) 中把 `default_language` 设为 `zh` 或 `en`。**两份文件都保留时，两种语言的页面都会发布。**

### 3. 填写个人资料

打开根目录中保留的语言文件（`resume.zh.yaml` 或 `resume.en.yaml`），先修改 `profile.name`，保存后在浏览器里确认姓名已更新。只有姓名必填，不需要的模块可以删掉。

**这两份文件只写公开资料。** 任何能访问仓库的人都能读到 YAML 原文，包括标记为 `web: false` 的内容。求职邮箱、未公开的项目等请放在[本地私人文件](#本地导出-pdf)里。

## 配置

精简模板的网页和 PDF 共用 `profile.role` 和 `summary`。完整示例用 `web_intro.role` 和 `web_intro.summary` 另写网页上的职位和简介。想让两端共用，删除整个 `web_intro` 即可。网页默认沿用 `profile.availability`，在 `web_intro` 下设置 `availability: null` 可以只在网页隐藏求职状态。

### 显示规则

| 设置 | 网页及搜索 | PDF |
| --- | --- | --- |
| 不写开关 | 显示 | 显示 |
| `pdf: false` | 显示 | 隐藏 |
| `web: false` | 隐藏 | 显示 |
| 两项都为 `false` | 隐藏 | 隐藏 |

个人资料、联系方式、条目和子项目可以直接添加开关。简介、技能和成果可以把字符串换成 `{text: 公开演讲, pdf: false}`。

要隐藏整个模块，可在 `config.yaml` 或语言文件中设置 `sections: {writing: {pdf: false}}`。全局或上级已隐藏的内容，子级无法重新开启。随附配置让文章、研究和荣誉只在网站显示，移除对应规则即可让它们进入 PDF。

显示开关只控制排版。访客仍可打印网页上可见的内容。请勿公开开发服务器，也请勿把私人文件放在 `public/` 或 `dist/` 里。

<details>
<summary>字段、日期与文字格式</summary>

| 字段 | 内容 |
| --- | --- |
| `profile` | `name`、`user`、`role`、`city`、`availability`、`contacts`。`user` 用在网页个人资料面板和 PDF 页首。联系方式包含 `type` 和 `value`，类型可选 `email`、`github`、`website` |
| `summary` | 个人简介 |
| `skills` | 按自定义分类组织的技能列表，分类名首尾不能有空格 |
| `experience` | 每项填写 `company`，可以在 `projects` 下添加子项目 |
| `projects`、`opensource` | 个人项目和开源贡献 |
| `education` | 学校、学位、专业和时间 |
| `writing`、`research`、`awards` | 文章、研究成果、奖项和认证 |

工作经历用 `company`，其他条目和子项目用 `name`。一级条目可填 `role`、`start`、`end` 和 `status`。工作经历以外的一级条目还可以用单个 `date` 代替起止时间。

- 日期写成 `"2024-09"`。`status` 可选 `running`、`paused` 或 `done`。进行中的条目可省略 `end`。
- 条目和子项目都可填 `stack`、`url`、`description`、`highlights` 和 `details`。网页先介绍项目，再列成果。PDF 先列成果，再写描述。`details` 只在网页详情中显示。
- 简介、描述、成果和详情支持 `**粗体**`、用反引号包裹的行内代码和 `[链接](https://example.com)`。原始 HTML 按文本显示。

</details>

<details>
<summary>模块顺序、列表摘要和相关项目</summary>

- `section_order` 指定两端共用的模块顺序，`web_order` 只影响网站。语言文件优先于 `config.yaml`。同一文件中网页优先用 `web_order`，PDF 只读 `section_order`。英文完整示例已经单独设置了这两项。
- 未指定位置的个人资料、简介和技能留在页首，其余非空列表自动追加。两端分别过滤内容并连续编号。网页为子项目单独分配 PID，沿用公司的时间与状态。PDF 将子项目列在公司下面。
- 用 `context` 给网页列表写一句摘要。省略时依次尝试职位、描述、第一条网页可见的成果和技术栈。
- 相同的 `topics`（例如 `[streaming]`）会让相关条目出现在「延伸阅读」中。主题名使用小写英文字母、数字和连字符。有子项目的公司优先列出子项目。

</details>

<details>
<summary>快捷键、时间轴与外观</summary>

点击一行打开详情。桌面端在右侧展开，手机上全屏显示，可切换上一条、下一条，或在正文顶端下滑关闭。浏览器占用功能键时，可点底栏或菜单。快捷键需要页面上有可见列表。只填写姓名时，可以直接点击语言和主题入口。

| 操作 | 快捷键 |
| --- | --- |
| 上一条、下一条 | `↑`、`↓` 或 `k`、`j` |
| 展开或收起详情 | `Enter` 或 `F10` |
| 进入详情、返回列表、关闭面板 | `→`、`←`、`Esc` |
| 搜索当前语言的列表和详情 | `/` 或 `F9`，空格分隔多个关键词，回车打开结果 |
| 个人资料与帮助 | `?` 或 `F1`，也可以点击姓名 |
| GitHub 或主页、邮箱 | `F2` 优先打开 GitHub，未配置时打开主页。`F4` 打开邮箱 |
| 跳转到项目、文章 | `F3`、`F6`。没有个人项目时 `F3` 跳到首个非文章栏目 |
| 切换语言、主题 | `F5`、`F7` |

**时间轴** 按月显示工作（`work`）、个人项目和开源贡献（`code`）、文章（`write`）。范围从最早的活动年份到今年。单个日期只占一个月，选中子项目会高亮所属公司的工作区间。没有日期的条目和空轨道不显示。

**UPTIME** 分别统计两端可见的工作月份，重叠月份只算一次，无法计算时隐藏。开启 JavaScript 时，工龄和时间轴按 UTC 月份更新。未来条目到期后才会出现在时间轴上，但条目文字会立即公开。

**外观** 在 [config.yaml](config.yaml) 中设置。`default_theme` 支持 `latte` 和 `mocha`。网站会记住上次选择，并遵循系统的减少动态效果设置。`decorations` 下的 `cursor` 控制姓名后的光标，`mascot` 控制时间轴，`footer` 控制快捷键栏，`highlight` 控制网页首行和 PDF 当前工作的高亮。

</details>

## 本地导出 PDF

完成 `npm ci` 后，安装 [Typst CLI 0.15.1](https://github.com/typst/typst/releases/tag/v0.15.1)。在项目根目录运行以下命令。若预览服务仍在运行，可以另开一个终端。

```sh
npm run pdf
```

每种语言单独生成一份文件，例如 `exports/resume.zh.pdf` 和 `exports/resume.en.pdf`。网站不提供 PDF 下载。简历使用 Latte 浅色主题和 A4 纸张，联系方式和带 ↗ 的标题可以点击。内容超出一页时保持字号不变，自动分页，多页时才显示页码。

### 补充私人资料

例如，只想在中文 PDF 里留下求职邮箱，可以在项目根目录新建 `resume.zh.local.yaml`，填入以下内容，再运行 `npm run pdf`。英文对应的文件是 `resume.en.local.yaml`。

```yaml
profile:
  contacts:
    - type: email
      value: apply@example.com
```

**本地联系方式会替换这份 PDF 中的整组公开联系方式。** 想保留的个人网站或 GitHub 链接也要一并写入。

网站和 Pages 工作流只读取公开简历。Git 默认忽略 `*.local.yaml`、`*.local.yml`、`exports/` 和所有 PDF，导出脚本只读取上面两个以 `.local.yaml` 结尾的文件。请单独备份私人文件，避免强制提交。忽略规则不会删除已经提交的资料和历史记录。

更换模板时请检查是否留有旧的私人文件。导出脚本会检查目标文件，等所有语言编译成功后再逐份替换 PDF。写入失败或移除某种语言后，旧文件可能仍在。发送简历前请核对终端列出的导出文件。

<details>
<summary>新增完整的工作经历或个人项目</summary>

把下面的内容追加到邮箱示例后面即可。新增条目无需填写 `id`。

```yaml
experience:
  - company: 云桥科技
    role: 后端开发实习生
    start: "2019-07"
    end: "2019-12"
    projects:
      - name: 对账工具
        description: 自动比对支付流水与订单记录。

projects:
  - name: 日志脱敏工具
    description: 在导出日志前移除邮箱和内部地址。
```

**合并规则**

- 省略的字段保留公开值。`profile` 按字段覆盖，`summary` 整体替换，`skills` 按分类替换。
- `contacts` 和 `stack` 提供时整体替换，写 `[]` 可以清空。`highlights` 追加到原有成果后面。
- 只有工作经历参与排序。本地文件补充或更新 `experience` 后，按合并后的 `start` 月份倒序排列。同月维持原顺序，缺少 `start` 的排在最后。其他列表保留原顺序，新增项排在末尾。

</details>

<details>
<summary>按 ID 给已有项目补充一条成果</summary>

中文完整示例中，公司有 `id: qilan`，其下的网关项目有 `id: gateway`。将以下内容写入 `resume.zh.local.yaml`。如果文件中已有 `experience`，将公司条目追加到已有列表里。

```yaml
experience:
  - id: qilan
    projects:
      - id: gateway
        highlights:
          - 单日处理 **800 万次** 推理请求。
```

使用精简模板时，请先在公开的公司和子项目上分别添加稳定的字符串 `id`，与 `company`、`name` 同级。匹配范围限于同一语言、同一列表，子项目只匹配本公司。`id` 不显示，与网页上的 PID 相互独立。重复或找不到的 `id` 会使导出失败，保留上次的 PDF。

</details>

<details>
<summary>仅用 Typst 编译公开资料</summary>

以下命令无需 Node.js，只读取对应语言的公开 YAML。请在项目根目录中只执行所保留语言对应的命令。两条命令均使用随附字体，第二条演示深色主题。需要合并私人资料时请用 `npm run pdf`。

```sh
typst compile --ignore-system-fonts --font-path fonts --input lang=zh resume.typ resume.zh.pdf
typst compile --ignore-system-fonts --font-path fonts --input lang=en --input theme=mocha resume.typ resume.en.dark.pdf
```

若 Typst 未放入 PATH，可把可执行文件放在 `.tools/typst`（Windows 使用 `.tools/typst.exe`），并替换上面命令中的 `typst`。npm 脚本会先查找环境变量 `TYPST` 指定的路径，再检查 `.tools/`，最后从 PATH 查找。模板压缩包不含编译器。

</details>

## 部署

本地使用不需要 GitHub。首次公开已有仓库前，检查待推送的历史内容和提交署名邮箱。修改 Git 邮箱设置只影响后续提交。

### GitHub Pages

1. 若仓库提供模板按钮，选择 **Use this template → Create a new repository** [从模板创建仓库](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-repository-from-a-template)。也可以把本地源码放进新仓库，保留隐藏目录 `.github/` 和文件 `.gitignore`。
2. 替换示例资料，移除不用的语言。运行 [`npm run verify`](#构建与验证)，再用 `npm run preview` 检查生成的静态网站。提交前检查 `git status --short`，确认未包含私人文件。
3. 在新仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。模板已附 [工作流](.github/workflows/pages.yml)，无需再添加另一个部署文件。[发布源设置](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
4. 将变更推送到默认分支，或在 **Actions → Build and deploy cvtop → Run workflow** 选择默认分支执行首次部署。随后推送到默认分支即可同步更新网页。站点链接显示在部署记录中。

<details>
<summary>发布工作流会检查什么</summary>

工作流安装 Node.js 24、Poppler 和经过 SHA-256 校验的 Typst，执行 `npm ci` 和 `npm run verify`。运行环境有 Chrome 时还会执行 `npm run test:browser`。校验通过后只归档 `dist/`。部署任务只使用 GitHub 提供的临时权限。

未启用 Pages 时，普通推送会跳过部署。手动运行工作流会尝试部署，请先检查发布源。[自定义 Pages 工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

</details>

### 其他静态托管

仅上传通过校验的 `dist/` 内容，保留目录结构和 `licenses/` 下的许可文件。默认语言使用站点根路径，另一种语言使用对应的子目录。例如，默认中文时，中文首页为 `/cvtop/`，英文首页为 `/cvtop/en/`。原来的 `/cvtop/zh/` 和带 `index.html` 的链接仍可访问。所有站内资源使用相对路径，支持域名根目录和仓库子路径。不要把整个源码目录作为网站根目录。

日常构建的 `dist/` 可打包分享，也可直接打开 `dist/index.html`。本地文件保留 `index.html`，关闭 JavaScript 仍能切换语言。GitHub Pages 工作流直接生成目录链接。从旧版本升级时，请清除托管端及缓存中残留的 `resume.zh.pdf` 和 `resume.en.pdf`，确认旧地址无法下载。

## 构建与验证

| 命令 | 用途 |
| --- | --- |
| `npm run dev` | 启动 Astro 开发预览，编辑公开 YAML 后查看变化 |
| `npm run pdf` | 合并同语言的可选 `.local.yaml`，校验后导出到 `exports/`，保留已有网页 |
| `npm run build` | 先检查 `public/`，再生成网站并检查 `dist/` 的文件、链接和字体，无需 Typst |
| `npm run preview` | 预览上次构建的静态文件 |
| `npm run check` | 检查 Astro 组件和 TypeScript |
| `npm test` | 验证双端同步、单语、可见性、分页、错误处理和发布检查 |
| `npm run verify` | 运行类型检查和 `npm test`，再执行 `npm run build`，覆盖站点根路径和仓库子路径 |
| `npm run test:browser` | 使用本机 Chrome 和临时示例，验证键盘、搜索、跨年时间轴、在线短链接和离线语言切换 |

只有 `npm test` 和 `npm run verify` 额外需要 Poppler 的 `pdftotext`、`pdffonts` 和 `pdfinfo`，并且都需要 Typst。macOS 可用 `brew install poppler`，Ubuntu 可用 `sudo apt-get install poppler-utils`。网站日常开发和本地导出 PDF 均无需 Poppler。

浏览器测试可单独运行。已安装 Chrome 时直接执行 `npm run test:browser`，也可用 `CHROME_PATH` 指定 Chrome 或 Chromium 可执行文件。安装依赖不会下载浏览器。

<details>
<summary>维护依赖</summary>

[`package.json`](package.json) 通过 `overrides` 固定 SVGO 使用的 `css-select` 与 `css-what` 版本，保持选择器解析依赖与当前验证过的锁文件一致。这两项跨越了 SVGO 4.1.0 声明的主版本范围。升级 Astro 或 SVGO 时，先检查 `npm ls svgo css-select css-what`。上游支持目标版本后，移除覆盖并重新验证构建、图标和浏览器交互。

</details>

## 常见问题

| 现象 | 处理 |
| --- | --- |
| 提示没有可见内容 | 检查对应语言的模块和条目开关。允许有意留空，PDF 在合并本地补充后判断 |
| 报错包含 `profile.name` 或 `experience.0.start` | 根据提示检查对应文件、姓名或年月。数组下标从 0 开始 |
| 导出提示不支持的 YAML 标签或未知字段 | 根据行列或字段路径检查输入。诊断会隐藏未知字段名、具体 `id` 和技能分类名，`skills.*.0` 表示某个分类下的第一项 |
| 换成精简模板后提示找不到对应的公开条目 | 检查同语言的 `.local.yaml`。精简模板没有预设 `id`，请在公开条目上补齐对应的 `id`，或移走旧的私人补充内容 |
| 只留英文后独立编译仍找中文文件 | 传入 `--input lang=en` 或改默认语言。npm 构建会自动选取唯一语言 |
| 找不到编译器或中文缺字 | 检查 `typst --version`、`fonts/` 和命令中的 `--font-path fonts`。罕见字或表情可能需要另配字体 |
| 预览内容过时 | `npm run pdf` 只更新 PDF。修改 YAML、移除语言或发布前请完整重建 |
| 子目录没有样式、脚本或字体 | 确认保留目录层级，访问以 `/` 结尾的站点地址，重新运行 `npm run verify` |
| 发布检查提示意外文件 | 移走 `public/` 或 `dist/` 中误放的文件，再运行 `npm run verify`。构建失败时不要上传旧目录。新增公开资产时同步更新 `scripts/verify.mjs` 的文件清单 |
| Pages 部署失败 | 检查发布源、默认分支、Actions 权限和 `github-pages` 环境规则，在失败步骤查看日志 |

## 许可与来源

模板代码、自制图案和示例采用 [MIT](LICENSE)。使用者填写的个人资料、简历文字与作品由各自的权利人决定授权方式。

- [Catppuccin Latte 与 Mocha](https://catppuccin.com/palette/) 提供基础配色，部分文字和状态色经过对比度调整。[许可](public/licenses/catppuccin.txt)
- [JetBrains Mono 2.304](https://github.com/JetBrains/JetBrainsMono/releases/tag/v2.304) 用于拉丁字符。[字体许可](public/licenses/jetbrains-mono.txt)
- [思源黑体 2.005R](https://github.com/adobe-fonts/source-han-sans/releases/tag/2.005R) 提供中文常规和粗体字形。项目中更名为 Cvtop Han，保留原始字形和版权声明。网站按需生成 WOFF2 子集。[字体许可](public/licenses/han-sans.txt) · [OFL 子集说明](https://openfontlicense.org/ofl-faq/#26-is-subsetting-a-webfont-considered-modification)
- [分享封面](docs/social-preview.png) 的项目名使用 JetBrains Mono，标语使用 Instrument Sans。
