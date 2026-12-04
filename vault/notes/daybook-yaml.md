---
date: 2026-08-23
updated: 2026-12-04
summary: 配置站点地址、作者和首页。
tags: [Daybook]
---

在仓库根目录修改 `daybook.yaml`，从同一目录运行 `npm run build`。模板提供可直接构建的配置。

| 字段 | 用途 |
| --- | --- |
| `site.url` | 站点的公开地址，用于文章链接、RSS 和站点地图 |
| `site.startedAt` | 站点启用日期 |
| `profile.author.name` | 作者署名 |
| `profile.author.logoText` | 导航中的站点名称 |
| `stats.enabled` | 启用访问统计界面，数据由 Worker 提供 |
| `comment.enabled` | 启用评论时需配置自己的 giscus 仓库和分类 |
| `privacy.text` | 页脚的中英文隐私说明 |

首页标题和摘要写在 `vault/pages/home.md` 的 `title` 和 `summary` 字段。英文首页使用 `vault/pages/home-en.md`。普通文章以文件名作为标题，字段示例见 [[frontmatter]]。
