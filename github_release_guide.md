# GitHub开源操作指南

## 已准备好的项目

### 1. 企业文档自动化 ✅ 已开源
- **仓库**: https://github.com/zhangyu0806/hudi
- **状态**: 已推送
- **内容**: PDF→Excel、数据清洗、Word生成、Web界面

### 2. Anki学习卡片 ⏳ 待推送
- **本地路径**: `/root/.openclaw/workspace/gtd/010-Project/active/Anki学习卡片`
- **Git状态**: 已初始化，已commit
- **内容**: PDF→Anki卡片、多格式支持、演示数据

### 3. SEO内容矩阵 ⏳ 待推送
- **本地路径**: `/root/.openclaw/workspace/gtd/010-Project/active/SEO内容矩阵`
- **Git状态**: 已初始化，已commit
- **内容**: 1长文→10短文、多平台适配、演示案例

---

## 操作步骤

### 方式1：GitHub网页创建（推荐）

1. **创建Anki项目仓库**
   - 访问：https://github.com/new
   - 仓库名：`anki-card-generator`
   - 描述：`AI-powered PDF to Anki card generator`
   - 设为Public
   - **不要**勾选"Initialize with README"
   - 点击"Create repository"

2. **推送Anki项目**
   ```bash
   cd /root/.openclaw/workspace/gtd/010-Project/active/Anki学习卡片
   git branch -M main
   git remote add origin https://github.com/zhangyu0806/anki-card-generator.git
   git push -u origin main
   ```

3. **创建SEO项目仓库**
   - 访问：https://github.com/new
   - 仓库名：`ai-content-matrix`
   - 描述：`AI-powered content matrix generator for social media`
   - 设为Public
   - 点击"Create repository"

4. **推送SEO项目**
   ```bash
   cd /root/.openclaw/workspace/gtd/010-Project/active/SEO内容矩阵
   git branch -M main
   git remote add origin https://github.com/zhangyu0806/ai-content-matrix.git
   git push -u origin main
   ```

---

### 方式2：命令行创建（需要gh CLI）

如果安装了gh CLI（当前未安装）：

```bash
# 安装gh CLI
# curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg | sudo dd of=/usr/share/keyrings/githubcli-archive-keyring.gpg
# echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" | sudo tee /etc/apt/sources.list.d/github-cli.list > /dev/null
# sudo apt update
# sudo apt install gh

# 登录（需要GitHub token）
# gh auth login

# 创建并推送Anki项目
cd /root/.openclaw/workspace/gtd/010-Project/active/Anki学习卡片
gh repo create anki-card-generator --public --source=. --remote=origin --push
git branch -M main

# 创建并推送SEO项目
cd /root/.openclaw/workspace/gtd/010-Project/active/SEO内容矩阵
gh repo create ai-content-matrix --public --source=. --remote=origin --push
git branch -M main
```

---

## 推送后的优化

### 1. 添加GitHub Topics标签

在每个仓库的Settings页面添加：

**Anki项目：**
- anki
- flashcards
- pdf-processing
- education
- learning
- python
- study-tools

**SEO项目：**
- content-automation
- ai
- social-media
- marketing
- python
- streamlit
- content-generator

### 2. 添加License文件

在每个仓库创建LICENSE文件（MIT License）

### 3. 优化README SEO

在README开头添加：

```markdown
---
title: Anki Card Generator - PDF to Flashcards
description: AI-powered tool to convert PDF textbooks into Anki flashcards automatically
keywords: anki, flashcards, pdf, education, learning
---
```

---

## 预期效果

**开源后24-48小时：**
- GitHub搜索可见
- 偶尔有star（如果有关键词搜索）
- 技术爱好者可能fork学习

**推广配合：**
- 技术文章 → GitHub链接
- 社交媒体 → 代码演示
- 冷邮件 → 案例展示

---

*创建时间：2026-02-21*
*状态：等待GitHub仓库创建*
