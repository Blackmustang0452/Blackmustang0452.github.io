# 写好 Markdown，上传即发布

日常发布不需要 GitHub Desktop、Node.js 或终端。用你喜欢的本地 Markdown 编辑器写作，在 GitHub 网页上传即可。

## 三个上传入口

| 栏目 | 点这里上传 Markdown |
| --- | --- |
| 机制可解释性 | [上传到可解释性栏目](https://github.com/Blackmustang0452/Blackmustang0452.github.io/upload/main/site-src/src/content/articles/interpretability) |
| AI 安全 | [上传到 AI 安全栏目](https://github.com/Blackmustang0452/Blackmustang0452.github.io/upload/main/site-src/src/content/articles/safety) |
| 散文随笔 | [上传到散文随笔栏目](https://github.com/Blackmustang0452/Blackmustang0452.github.io/upload/main/site-src/src/content/articles/essays) |

## 日常发布，只需三步

1. 在本地写好 `.md` 文件。第一行写 `# 文章标题`，空一行后写正文；章节使用 `##`。
2. 点上面对应栏目的上传入口，拖入文件。也可以进入仓库对应目录，选择 **Add file → Upload files**。
3. 点击 **Commit changes**，选择直接提交到 `main`。系统会自动排版、更新栏目、目录和 RSS，再发布到博客。

发布通常需要几分钟。[查看自动发布状态](https://github.com/Blackmustang0452/Blackmustang0452.github.io/actions/workflows/publish-blog.yml)。名称为 **Publish blog** 的流程变绿后，打开 [博客](https://blackmustang0452.github.io/)。流程会核对线上文件，确认发布结果与构建一致。

普通文章示例：

```markdown
# 关于神经元的一次观察

从这里开始写正文。用空行分段。

## 问题从哪里来

继续写下分析与观察。

## 还想追问什么

记录值得继续研究的问题。
```

## 系统会自动补什么

- **标题**：从开头的 `# 标题` 提取，只显示一次；没有时使用文件名。
- **栏目**：根据你选择的上传文件夹决定。
- **文章地址**：根据文件名生成，支持中文。比如 `一次观察.md` 对应 `/notes/一次观察/`（上传到可解释性栏目时）。发布后尽量不要改文件名，以免改变文章地址。
- **日期**：采用这份文件首次提交到 Git 的日期，按北京时间计算；后续修改正文不会改变发布日期。
- **简介**：省略 `subtitle` 时，从正文第一个普通段落摘取最多 120 个字符，供文章列表、页头和 RSS 使用；不会改写你的句子。
- **阅读时间**：省略 `time` 时，按正文长度估算为“约 X 分钟”，排除代码块和独立公式。
- **类型与发布状态**：按栏目设置类型；普通 Markdown 默认公开发布，明确写了 `draft: true` 的草稿不会生成网页。
- **排版**：自动套用网站现有字体、行宽、明暗主题，并从 `##` 标题生成目录。
- **索引与 RSS**：自动更新对应栏目、可解释性搜索索引和 RSS。

原有四篇文章放在文章目录的上一层，保留原地址和来源。新文章优先上传到三个栏目文件夹。上传到文章根目录且没有指定栏目时，默认归入散文随笔。

## 配图一起上传

最方便的做法是在本地建立一个文章文件夹，里面放 `.md` 和图片，再把整个文件夹拖入上传页面，例如：

```text
feature-observation/
  一次观察.md
  images/
    activation.png
```

文章里使用相对路径：

```markdown
![稀疏特征的激活分布](./images/activation.png)

*图 1：这里写图注。*
```

正文中使用的是 `./images/activation.png`，上传后也必须保留对应的 `images/` 子文件夹。仅保存在你电脑上的图片不会自动上传。

代码块、列表、引用和表格均支持 Markdown。公式支持 KaTeX：行内写 `$y=f_\theta(x)$`；独立公式使用单独成行的 `$$` 包住公式内容。公式中的美元符号和下划线不要添加 Markdown 转义，也不要混入零宽字符。样式和字体由网站本地提供，手机上的长独立公式可横向滚动。交互图表仍需另行适配。

## 自动文章封面

只上传普通 Markdown 时，栏目卡片会自动配一张原创 SVG 插画；正文里的配图不会被替换，也不会被强行用作封面。三个栏目均支持，暂时没有随笔时仍显示“敬请期待”。

系统按标题、标签和简介中的关键词选择主题，再用“栏目＋文章地址”产生稳定的几何种子。同一篇反复构建保持一致，同主题的不同文章也会有不同的构图、疏密和连线。修改文章地址会更换种子；若标题改为另一主题，封面形态也会随之改变。

支持的主题：`sae`（稀疏字典）、`diffusion`（扩散去噪）、`attention`（注意力）、`cryptography`（密码学格结构）、`security`（保护边界）、`essays`（山形与树枝）、`networks`（神经分支）。未命中具体主题时按栏目选用默认主题。它是确定性的本地规则插画，不是 AI 阅读全文生成，也不是实验结果图；不使用付费接口、密钥、外部图片服务或 CDN。

想自己选择时，可在资料中填写：

```yaml
---
cover: "./attachment/my-cover.webp"
---
```

图片和 Markdown 一起上传，保留相对路径。手工图片支持常见本地 PNG、JPEG、WebP 格式。只影响栏目卡片，不会更改正文图片。

优先级为：**本地 `cover` 图片 → 明确填写的旧 `coverIndex`（0、1、2）→ 自动封面**。旧素材的手工选择会保留；不填 `coverIndex` 才会自动生成。

若只想调整自动封面，可选填 `coverTheme: attention` 指定上述主题，或填写 `coverVariant: 1` 换一版稳定构图（整数 0–999）。这些字段都不是必填项，缺省即可自动配图。

## 可选资料与草稿

截图或模板中的资料都不是必填项。只写 `# 标题` 和正文即可。`takeaway`（要点）、`refs`（来源）和标签可以省略；不填时不展示对应区域，也不会自动编造内容。来源链接可直接写在正文中。手动填写的资料优先于自动值；`subtitle: ""` 或 `time: ""` 可隐藏对应内容。

想设置简介、标签、固定地址或来源时，可在文章开头添加资料；不用把每一项都填满：

```yaml
---
subtitle: "用一句话介绍文章"
tags: ["SAE", "叠加"]
date: "2026-12-08"
slug: "my-fixed-address"
draft: false
refs:
  - label: "论文名称"
    url: "https://example.com/paper"
---
```

然后写 `# 文章标题` 和正文。`slug`、`category`、`title`、`date` 等明确填写的值优先于自动推断。日期用双引号包住，栏目值为 `interpretability`、`safety` 或 `essays`。

**普通 Markdown 上传并提交后会公开发布。** `draft: true` 会阻止生成网页和 RSS 条目，但这份文件仍在公开 GitHub 仓库里。未公开研究请保留在电脑上，确认可公开后再上传。

`site-src/templates/` 中也有三个栏目模板；模板默认 `draft: true`，发布前需改为 `false`。

## 修改、删除与失败处理

- 修改文章：本地改好后，在同一目录上传同名文件覆盖，再提交即可。
- 删除文章：在 GitHub 删除对应 `.md`，提交后系统会清理旧网页并更新列表与 RSS。
- 发布失败：打开 **Publish blog** 的红色运行记录，查看失败步骤。通常是资料格式、重复文章地址或图片路径有误。修正后再次提交即可，不需要改 Pages 设置或添加令牌。
- 手动重试：打开发布流程页面，点 **Run workflow**。失败流程也可点 **Re-run failed jobs**。
- 回退：按需恢复旧文章内容再提交，会重新构建发布。不要强制推送历史。

## 可选：在电脑上预览整站

只想上传发布可以跳过本节。如果希望发布前看到网站真实排版，再安装 VS Code、Node.js 24 LTS（或更新的受支持 LTS）和 GitHub Desktop。

1. 克隆仓库，在 VS Code 打开整个仓库文件夹。
2. **终端 → 运行任务 → 博客：首次安装依赖**。
3. **终端 → 运行任务 → 博客：实时预览**，在浏览器打开终端里的地址（默认 `http://127.0.0.1:4321/`）。修改后按 **Ctrl+S** 会实时更新。
4. 写完在 GitHub Desktop 提交并推送 Markdown 和配图即可。自动流程会构建发布，不必先运行“准备发布”。推送后的生成文件会由机器人提交，下次写作前先 **Fetch origin / Pull origin**。

VS Code 右侧正文预览快捷键为 **Ctrl+K，再按 V**。模板草稿会出现在本地整站预览中，带草稿标记。

## 开发者说明

Astro 源码在 `site-src/`。GitHub Pages 继续使用 `main` 分支根目录；自动流程会构建、同步根目录、提交生成文件，再通过 Pages build API 主动请求发布并核对线上结果。它只使用当前流程的 GitHub 自动令牌，不需要长期个人令牌，也不会修改 Pages 设置。

生成文件清单为 `.site-build-files.json`，仅其中已过时的网页和资源会被清理。源稿、README 和 `.nojekyll` 会保留。`npm run prepare:publish` 与 VS Code 的 **Ctrl+Shift+B** 仍可用于手动生成发布文件。
