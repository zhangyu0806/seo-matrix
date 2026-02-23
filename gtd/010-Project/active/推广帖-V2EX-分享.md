# V2EX 推广帖草稿

## 帖子1：企业文档自动化（发到 #python 或 #share 节点）

**标题**: [开源] 写了个 PDF 批量转 Excel 的命令行工具，处理发票合同效率提升 100 倍

**正文**:

最近帮朋友的财务公司处理了一批发票，手动复制粘贴 PDF 表格到 Excel 实在太痛苦了，就写了个工具自动化这个流程。

**功能**:
- PDF 表格 → Excel（支持批量，整个目录一次处理）
- Excel 数据清洗（去重、格式统一、数据验证）
- Word 模板批量填充（Jinja2 模板引擎）
- 提供 CLI + FastAPI 两种使用方式

**技术栈**: Python + pdfplumber + pandas + docxtpl + FastAPI

**效果**:
- 100 份 PDF 发票：手动 ~8 小时 → 自动 ~5 分钟
- 1000 行 Excel 清洗：手动 ~2 小时 → 自动 ~10 秒

用法很简单：
```bash
pip install -r requirements.txt
python docauto.py pdf2excel invoices/ output/
```

GitHub: https://github.com/zhangyu0806/hudi （MIT 协议）

如果你也有类似的文档处理需求，欢迎试用反馈。有 bug 直接提 issue。

---

## 帖子2：Anki 卡片生成器（发到 #share 或 #learn 节点）

**标题**: [开源] PDF 教材一键转 Anki 卡片，考研考证党的效率工具

**正文**:

备考的时候最烦的就是手动做 Anki 卡片，一本教材做下来几百张卡片，光录入就要好几天。

写了个工具，直接把 PDF 教材转成 .apkg 文件，导入 Anki 就能用。

**支持 3 种卡片类型**:
- 问答卡：自动提取定义和枚举
- 填空卡：关键词挖空
- 概念卡：重要概念解释

**使用**:
```bash
python app.py 教材.pdf 我的卡片.apkg
# 或者启动 Web 界面
python app.py serve
```

上传 PDF → 选卡片类型 → 下载 .apkg → 导入 Anki，全程 2 分钟。

对中文教材做了专门优化（识别"第X章"、"X.X节"等格式）。

GitHub: [待仓库 public 后补充链接]

考研、考证、留学备考的同学可以试试，欢迎反馈。

---

## 帖子3：SEO 内容矩阵（发到 #share 或 #marketing 节点）

**标题**: [开源] 1 篇长文自动拆成 10 条短内容，适配小红书/抖音/B站/公众号

**正文**:

做内容营销最头疼的就是一篇文章要改成 N 个平台的格式。小红书要 emoji 图文，抖音要短视频脚本，B 站要知识视频大纲，公众号要深度长文...

写了个工具自动化这个流程：

**输入**: 1 篇 1000 字文章
**输出**: 10-13 条跨平台内容

- 小红书：4-5 条 emoji 图文 + 标签
- 抖音：3-4 条 30-45 秒短视频脚本
- B 站：1-2 条 5-8 分钟知识视频大纲
- 公众号：2 条深度长文 + 短推文

核心算法用 TF-IDF + 位置权重提取关键观点，纯 Python 标准库实现，零外部依赖。

```bash
python3 content_splitter.py my_article.txt "AI,自动化,效率" output/result.json
```

GitHub: [待仓库 public 后补充链接]

做新媒体运营或内容营销的可以试试，欢迎提建议。

---

## 发布说明

- V2EX 需要子宇的账号发布
- 帖子风格：技术分享 + 实用工具，不要太商业化
- 发布节点建议：#python #share #learn
- 发布时间：工作日上午 10-11 点（流量高峰）
- 注意：V2EX 对广告敏感，保持技术分享的调性
