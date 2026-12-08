# Windows 本地写作与发布

每篇文章现在都是独立的 Markdown 文件。正文在 `site-src/src/content/articles/`；不要直接修改仓库根目录的 HTML，它们是生成文件。三个栏目、目录和 RSS 会自动随文章更新。

## 首次准备，只做一次

1. 安装 [GitHub Desktop](https://desktop.github.com/download/)、[VS Code](https://code.visualstudio.com/download) 和 [Node.js](https://nodejs.org/en/download)。Node 选择 Windows 安装包，使用 24 LTS 或更新的受支持 LTS 版本。安装后重启 VS Code。
2. 在 GitHub Desktop 登录自己的 GitHub 账号，选择 **File → Clone repository → URL**，输入 `https://github.com/Blackmustang0452/Blackmustang0452.github.io`。例如克隆到 `D:\Blog\Blackmustang0452.github.io`。
3. 在 Desktop 选择 **Repository → Open in Visual Studio Code**。若没有该选项，先在 **File → Options → Integrations → External editor** 选择 VS Code。也可用 VS Code 的“打开文件夹”打开刚克隆的整个仓库；不要只打开 `site-src`。
4. VS Code 选择 **终端 → 运行任务 → 博客：首次安装依赖**，等待成功。以后只有依赖更新时才需再次运行。

任务已为 Windows 使用 `npm.cmd`，无需修改 PowerShell 执行策略。

## 日常写作

1. 写作前在 GitHub Desktop 点击 **Fetch origin**；如有更新，点击 **Pull origin**。
2. 修改已有文章，或复制 `site-src/templates/` 中对应的模板，到 `site-src/src/content/articles/` 并改名，例如 `understanding-a-feature.md`。
3. 修改文件开头两个 `---` 之间的资料。`slug` 是文章地址，使用小写英文、数字和连字符；发布后尽量不要更改。`date` 改为实际日期，保留双引号；`title` 为标题。
4. 正文写在第二个 `---` 之后。`##` 是章节标题，会自动加入文章目录。不要重复写一个一级文章标题。
5. 保存文件。按 **Ctrl+K，再按 V**，打开右侧 Markdown 预览；也可以点击右上角“打开侧边预览”。

| `category` | 栏目 | 文章地址 |
| --- | --- | --- |
| `interpretability` | 机制可解释性 | `/notes/文章-slug/` |
| `safety` | AI 安全 | `/research/ai-safety/文章-slug/` |
| `essays` | 散文随笔 | `/essays/文章-slug/` |

`draft: true` 会在本地整站预览中显示草稿标记，正式构建时不会生成这篇网页，也不会加入 RSS。准备公开时改为 `draft: false`。这个仓库是公开的；未公开研究请放在被 Git 忽略的本地 `drafts/` 文件夹，或留在仓库之外，确认可公开后再移入文章目录。

`time` 为可选阅读时间，`takeaway` 是可选阅读提要，`tags` 可填写多个标签。可解释性列表的 `coverIndex` 可设为 `0`、`1`、`2`，选择现有三种封面。同一天的文章用较小的 `order` 排在前面。

## 图片、代码与来源

图片放在文章目录下的 `images/` 中，使用相对路径，编辑器和网站都能显示：

```markdown
![稀疏特征的激活分布](./images/feature-activation.png)

*图 1：这里写图注。*
```

VS Code 支持拖入、粘贴图片。此仓库已设置自动复制到 `images/文章文件名/`；保存后确认生成的图片文件也出现在 GitHub Desktop 更改列表中。

代码使用三个反引号围住，第一行可标注 `python` 等语言；表格、引用、列表也可直接使用 Markdown。普通链接写成 `[链接文字](https://example.com)`。

文件头的来源列表这样写，页面末尾会自动生成“原始来源”：

```yaml
refs:
  - label: "论文名称"
    url: "https://example.com/paper"
```

已有文章中的 `<div class="legacy-anchor">` 用于保留旧章节链接，可原样留下。密码学综述中的来源链接也已保留。

## 看最终网页效果

1. VS Code 选择 **终端 → 运行任务 → 博客：实时预览**。
2. 浏览器打开终端显示的本地地址，默认 `http://127.0.0.1:4321/`。若端口被占用，Astro 会显示实际端口。
3. 修改文章后按 **Ctrl+S**，浏览器随之更新。这是网站实际排版；编辑器右侧预览用于快速查看正文格式。
4. 结束时在对应终端按 **Ctrl+C**。预览本身不会发布内容。

## 发布到博客

1. 确认准备公开的文章已设为 `draft: false`，保存所有文件。
2. 在 VS Code 按 **Ctrl+Shift+B**，运行 **博客：准备发布**。它会验证文章资料、构建网站、更新根目录静态产物；失败时先修正错误，不要提交旧产物。
3. 看到“发布文件已准备好”后，切到 GitHub Desktop，检查更改；文章文件、图片、根目录生成文件和 `.site-build-files.json` 都要一起提交。
4. 左下角填写更新说明，例如“新增一篇 SAE 笔记”，点击 **Commit to main**，再点击 **Push origin**。
5. 等待 GitHub Pages 发布完成后访问 `https://blackmustang0452.github.io/`。可在仓库 **Actions** 中查看 `pages build and deployment` 状态。

不需要写终端命令，不需要新增 CMS，也不需要调整 Pages 设置。只点 Push 而没有先“准备发布”，线上仍会显示上一次构建的文章。

## 删除、改地址与回退

删除文章后也需运行“准备发布”。同步脚本使用 `.site-build-files.json` 记录生成文件，仅清理其中已过时的产物，不会清理 README、源文件或 `.nojekyll`。正式文章需要保留旧链接时，请先安排重定向再改 slug。

推送前发现写错，可直接修改并重新准备发布。已经发布时，可在 GitHub Desktop 的 **History** 中找到那次提交，右键 **Revert changes in commit**，检查回退内容后再推送；不要使用强制推送。

## 开发者命令（备用）

在 `site-src` 文件夹运行：

```sh
npm ci
npm run dev
npm run prepare:publish
```

`npm run build` 只构建到 `site-src/dist/`；`npm run prepare:publish` 才会同时同步根目录。新文章会自动更新对应栏目、搜索标签及 RSS。Logo、主题和首页设计继续由现有 Astro 模板维护。
