# 项目总览 - 2026-02-25

## 三个赚钱项目状态

### 1. 企业文档自动化 ✅ 代码完成
- **位置**: `gtd/010-Project/active/企业文档自动化/code/`
- **功能**: PDF→Excel、Excel清洗、Word模板生成、OFD发票处理
- **入口**: `docauto.py`（CLI）+ `api_server.py`（FastAPI）
- **测试**: ✅ 全部通过
- **客户线索**: 25+条（律所+财务+代理记账）
- **阻塞**: 需要Public仓库才能推广

### 2. Anki学习卡片生成 ✅ 代码完成
- **位置**: `anki-card-generator/`
- **功能**: PDF→Anki卡片，8种知识模式，双向卡片
- **入口**: `web/app.py`（Flask Web）+ CLI模式
- **测试**: ✅ 全部通过
- **阻塞**: 需要Public仓库才能推广

### 3. SEO内容矩阵 ✅ 代码完成
- **位置**: `gtd/010-Project/active/SEO内容矩阵/`
- **功能**: 1篇长文→6平台19条内容（小红书/抖音/B站/公众号/知乎/微博）
- **入口**: `content_splitter.py`（核心）+ `app.py`（Flask API）
- **测试**: ✅ 全部通过，6平台19条内容正常生成
- **客户线索**: 35+条MCN机构（广州商务局白名单）
- **阻塞**: 需要Public仓库才能推广

## 推广工具

### 冷邮件发送器 ✅ 代码完成
- **位置**: `scripts/cold_email_sender.py`
- **功能**: 3套邮件模板（docauto/seo/anki）+ 批量发送 + 跟进模板
- **阻塞**: 需要SMTP授权码

### 技术推广文章 ✅ 已写好
- `docs/article-PDF发票自动化.md`
- `docs/article-Anki考研神器.md`
- `docs/article-AI内容矩阵.md`

### 客户线索 ✅ 100+条
- `docs/新增客户线索-20260225.md`（43条新增，含35条直接电话）
- `docs/新增客户线索-20260222.md`（23条）
- 之前积累的线索

## 解锁全部推广只需2步

1. **给PAT加Administration权限** → 我创建Public仓库 → 推代码 → 开GitHub Pages → 提交开源推广
2. **给SMTP授权码** → 我立刻发第一批冷邮件

---
*更新时间：2026-02-25*
