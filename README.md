# Self-media Dashboard

一个 Obsidian 首页插件，作为自媒体运营的一站式驾驶舱。所有数据来自 Vault 内的既有文件，零外部依赖，保证数据隐私和离线可用。

## 功能模块

| 模块 | 说明 |
|------|------|
| **内容创作** | 创建流水线：选题→草稿→审核→发布，各阶段文章数量一目了然 |
| **选题看板** | Kanban 风格展示选题库，按状态分组（待写/写作中/已排期/已发布） |
| **数据看板** | 核心指标卡片 + SVG 趋势图 + 文章排行 + 目标达成进度条 |
| **复盘** | 周数据自动汇总，一键基于模板生成复盘文件 |
| **知识库** | 文件列表 + 最近更新 + 从模板新建文章 |
| **自定义模块** | 配置任意 Markdown 文件路径，渲染为自定义面板 |

## 安装

1. 下载 `main.js`、`manifest.json`、`styles.css`
2. 复制到 `<Vault>/.obsidian/plugins/self-media-dashboard/`
3. 在 Obsidian 设置 → **社区插件** 中启用 **Self-media Dashboard**
4. 点击左侧 Ribbon 图标或使用命令 `Ctrl/Cmd + Shift + D` 打开 Dashboard

## 数据格式

Dashboard 通过解析 Vault 文件的 frontmatter 获取数据。以下是各模块对应的数据源：

### 30-数据看板/昨日数据/

每日运营数据文件，`type: daily-stats`：

```yaml
---
type: daily-stats
date: 2026-04-30
totalFans: 120
newFollowers: 3
readCount: 100
shareCount: 8
likeCount: 10   # 可选
commentCount: 2 # 可选
---
```

### 20-创作/已发布/

已发布文章，支持以下 frontmatter 字段：

```yaml
---
type: published-article
title: 文章标题
publishDate: 2026-04-30
readCount: 200
shareCount: 8
wordCount: 3000     # 可选
tags: [公众号文章]   # 可选，用于识别平台
---
```

### 20-创作/草稿/

草稿文章，标题为空时回退到文件名：

```yaml
---
type: draft-article
title: 草稿标题
status: draft
tags: []
relatedTopic: ""  # 关联的选题标题
---
```

### 10-知识库/选题库.md

Markdown 表格，表头需包含 `序号 | 选题 | 状态 | 推荐度`。状态支持 emoji（🟢🟡🔵✅❌）或中文。

详细的模板文件位于各目录下的 `_模板_*.md`，创建新文件时可直接复制。

## 配置

在 **设置 → Self-media Dashboard** 中可配置：

- 各数据目录路径（默认对应 10/20/30/40/50 目录）
- 自动刷新间隔
- 自定义模块（标题 + 文件路径）
- 查看数据格式参考

## 快捷键

| 快捷键 | 功能 |
|--------|------|
| `Ctrl/Cmd + Shift + D` | 打开 Dashboard |
| `Ctrl/Cmd + Shift + R` | 刷新数据 |

## 开发

```bash
git clone git@github.com:coffee1120/Self-media-Dashboard.git
cd Self-media-Dashboard
npm install
npm run dev    # 监听模式
npm run build  # 生产构建
npm test       # 运行测试
```

## 技术架构

```
Vault 文件 → Adapter 层 (Content/Dashboard/Knowledge/Review)
          → DataPipeline (Scanner → Extractor → Mapper)
          → FileIndex (增量更新)
          → DataSnapshot (不可变快照)
          → View 层 (DraggableLayout → 6 个 Module)
```

- 零外部依赖，只使用 `obsidian` API
- Frontmatter 作为数据契约
- 78 个单元测试覆盖纯逻辑层
- 移动端响应式（768px / 480px 断点）
