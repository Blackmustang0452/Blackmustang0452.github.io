# 可解释性笔记维护指南

这是独立的 Astro 静态站。GitHub Pages 已使用仓库根目录发布，因此在根目录保留构建产物，不需要调整 Pages 设置，也没有新增自动化或第三方统计。

1. 在 `site-src/src/data/posts.js` 添加文章项。每篇保留问题、正文分节、证据边界和原始来源，使用不重复的 slug。
2. 使用 Node.js 22.12+。进入 `site-src` 后运行 `npm install` 和 `npm run dev` 预览，`npm run build` 构建。
3. 将 `site-src/dist/` 的内容复制到仓库根目录（不要覆盖已有的 `README.md`、`site-src/` 或删除 `.nojekyll`）。更新时提交源稿和对应构建产物。若改文章 slug，另外为旧 URL 留重定向或手动处理旧文件。

搜索在本机浏览器筛选文章标题、简介与标签；RSS 随构建更新。
