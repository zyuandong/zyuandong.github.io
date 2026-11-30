# Astro 博客

原有 Jekyll 文件保持不动。这个目录只负责用 Astro 读取它们并生成站点。

- 已发布文章：仓库根目录 `_posts/`
- 草稿：仓库根目录 `_drafts/`（已在根目录 `.gitignore` 中忽略，不会提交）

## 本地预览

```bash
cd astro
pnpm dev
```

打开 http://localhost:4321 。草稿只在这条开发服务器里出现：系统菜单「首页」后面有「草稿」，点进去是和首页一样的文章列表。

`pnpm build` 和 GitHub Pages 不会包含草稿菜单和草稿页面。

## 发布

推送到 `gh-pages` 后，GitHub Actions 会构建 `astro/dist` 并发布。仓库 Settings → Pages → Source 需要选 **GitHub Actions**。
