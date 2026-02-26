# HackerNews Show HN 发布准备

## 准备时间
- 创建时间：2026-02-26 14:33 (UTC+8)
- 目标：仓库Public后10分钟内提交

---

## 一、HackerNews Show HN 提交指南

### 提交步骤
1. 访问：https://news.ycombinator.com/submit
2. 填写表单：
   - **Title**：使用"Show HN:"前缀 + 项目名 + 一句话价值
   - **URL**：直接指向GitHub仓库（不要经过博客，多一跳降低10%转化率）
   - **Text**：（可选）补充说明，保持简洁
3. 提交后先出现在"Show → New"，有点赞/评论后进入"Show"主板块
4. 最佳提交时机：美国工作时间（北京时间21:00-09:00）

### 成功关键因素
- ✅ 标题吸引人且顾名思义
- ✅ README第一屏清晰说明价值
- ✅ 适合发布时机（避开美国深夜）
- ✅ 直接链接GitHub（不经过中间页）

---

## 二、3个项目发布材料

### 项目1：企业文档自动化工具 (docauto)

**标题（30字内）：**
```
Show HN: Automate PDF to Excel, Word templates, and OFD invoices for Chinese businesses
```

**备选标题：**
```
Show HN: I built a document automation toolkit for PDF invoices and legal contracts
```

**URL：**
```
https://github.com/zhangyu0806/docauto
```

**Text（可选补充）：**
```
Hi HN,

I built a document automation toolkit for Chinese businesses (law firms, accounting firms, tender agencies).

It handles:
- PDF → Excel extraction (tables, key terms)
- Batch Word template generation
- OFD invoice processing (standard e-invoice format in China)

Tech stack: Python + pdfplumber + easyofd + docxtpl

The pain point: Small businesses spend 2 days processing 100 pages manually. This tool does it in 2 hours.

Open source under MIT license. Would love feedback from anyone dealing with document automation!
```

**发布时机：**
- 北京时间 22:00-00:00（美国太平洋时间 06:00-08:00）
- 或北京时间 06:00-08:00（美国太平洋时间 14:00-16:00）

---

### 项目2：AI驱动的Anki学习卡片生成器 (anki-card-generator)

**标题：**
```
Show HN: Anki card generator with 8 knowledge modes and AI-powered extraction
```

**备选标题：**
```
Show HN: I built a tool that turns PDF textbooks into Anki decks using AI
```

**URL：**
```
https://github.com/zhangyu0806/anki-card-generator
```

**Text（可选补充）：**
```
Hi HN,

I built an Anki card generator for students (exam prep, certifications, study abroad).

Features:
- 8 knowledge modes (definitions, Q&A, fill-in-blank, timelines, etc.)
- Bidirectional cards (front↔back)
- AI-powered extraction (using Zhipu GLM-4 Flash - free tier)
- Export to .apkg (ready for Anki)

Tech stack: Python + pdfplumber + genanki + GLM-4 API

The pain point: Students spend hours manually making cards. This extracts from PDFs automatically.

Would love feedback from students or lifelong learners!
```

**发布时机：**
- 北京时间 09:00-11:00（美国太平洋时间 17:00-19:00，学生活跃时间）
- 或北京时间 22:00-00:00（欧洲学生晚上）

---

### 项目3：AI内容矩阵自动化 (ai-content-matrix)

**标题：**
```
Show HN: 1 article → 19 pieces of content for 6 Chinese social platforms
```

**备选标题：**
```
Show HN: Content matrix automation - turn long posts into social media snippets
```

**URL：**
```
https://github.com/zhangyu0806/ai-content-matrix
```

**Text（可选补充）：**
```
Hi HN,

I built a content matrix automation tool for MCN agencies and content creators in China.

It takes 1 long article and generates:
- 19 pieces of content
- For 6 platforms (Xiaohongshu, Douyin/TikTok, Bilibili, WeChat, Zhihu, Weibo)
- Platform-specific formatting and styles

Tech stack: Python + TF-IDF keyword extraction + style templates

The pain point: Content teams spend days manually adapting posts for different platforms. This does it in minutes.

Freemium model (CLI is free, API is paid). Would love feedback from content creators!
```

**发布时机：**
- 北京时间 09:00-11:00（工作时间）
- 或北京时间 22:00-00:00（美国时间）

---

## 三、README优化检查清单

### 企业文档自动化 (docauto)
- [ ] 第一屏：项目名称 + 一句话价值 + 使用场景
- [ ] 核心功能：PDF→Excel、Word模板、OFD发票
- [ ] 使用案例：律所/财务/招投标
- [ ] 快速开始：pip install + 3行代码示例
- [ ] 演示截图：before/after对比
- [ ] 价格说明：0.2-0.5元/页，100元起

### Anki学习卡片 (anki-card-generator)
- [ ] 第一屏：项目名称 + 目标用户（学生）+ 核心价值
- [ ] 8种知识模式示例（带emoji）
- [ ] 演示视频/GIF：PDF→.apkg过程
- [ ] 免费AI：智谱GLM-4 Flash（0成本）
- [ ] Web演示站链接

### SEO内容矩阵 (ai-content-matrix)
- [ ] 第一屏：项目名称 + 目标用户（MCN/内容创作者）+ 核心价值
- [ ] 6平台图标：小红书/抖音/B站/公众号/知乎/微博
- [ ] 案例展示：1篇文章 → 19条内容
- [ ] API定价：基础¥3000/专业¥5000/企业¥10000
- [ ] CLI免费说明

---

## 四、预期效果

### 流量预期
- **HackerNews首页**: 100-500次访问
- **Show HN板块**: 20-100次访问
- **转化率**: 10%访客会star（经验数据）

### 转化路径
1. HN标题吸引 → 点击进入GitHub
2. README第一屏 → 理解价值
3. Star/Watch → 后续更新可见
4. Email/Issue联系 → 商业咨询

### 成功案例参考
根据调研，成功登上HN首页的开源项目特征：
- **标题清晰**: "I built X to solve Y"
- **痛点明确**: "Manual process takes 2 days, this takes 2 hours"
- **技术栈透明**: Python + 具体库
- **开放态度**: "Would love feedback"

---

## 五、发布后跟进

### 发布后1小时内
- 监控点赞数（upvotes）
- 回复早期评论
- 根据反馈优化README

### 发布后24小时内
- 分析流量来源（GitHub Insights）
- 记录咨询数量
- 跟进有意向的用户

### 发布后48小时内
- 如果上了首页：准备应对流量激增
- 更新README（添加FAQ）
- 考虑发布后续更新

---

## 六、风险应对

### 风险1：标题不够吸引人
**应对**: 准备3个标题版本，A/B测试

### 风险2：README不够清晰
**应对**: 找1-2个朋友测试，5秒内能否理解价值

### 风险3：发布时机不对
**应对**: 错开美国深夜（北京时间09:00-17:00避开）

### 风险4：被认为是spam
**应对**:
- 不发多次（每个项目只发1次）
- 真诚求反馈，不是纯推销
- 回复所有评论

---

## 七、优先级排序

### 🔥 最高优先级
1. **企业文档自动化 (docauto)**
   - 原因：B2B受众，HN用户多是企业技术决策者
   - 预期：最高转化率，可能直接带来付费客户

### ⚡ 第二优先级
2. **Anki学习卡片 (anki-card-generator)**
   - 原因：HN很多终身学习者，学生群体
   - 预期：中等stars，可能带来测试用户

### 📊 第三优先级
3. **SEO内容矩阵 (ai-content-matrix)**
   - 原因：面向中国市场，HN用户相关性较低
   - 预期：较低stars，适合国内渠道推广

---

## 八、快速执行清单（仓库创建后）

### 第一步：优化README（10分钟）
- [ ] 检查3个项目的README第一屏
- [ ] 确保标题吸引人
- [ ] 添加演示截图/视频

### 第二步：提交HN（5分钟/项目）
- [ ] docauto：提交到HN（使用"Show HN:"标题）
- [ ] anki-card-generator：提交到HN
- [ ] ai-content-matrix：提交到HN

### 第三步：跟进（24小时）
- [ ] 监控点赞和评论
- [ ] 回复所有评论
- [ ] 记录数据和反馈

---

## 九、成功标准

### 最低标准
- [ ] 每个项目获得10+ stars
- [ ] 至少1个用户评论/反馈

### 理想标准
- [ ] docauto获得50+ stars
- [ ] 3-5个B2B客户咨询
- [ ] 1个测试机会

### 最佳标准
- [ ] 1个项目上HN首页
- [ ] 100+ stars
- [ ] 1个付费客户（≥100元）

---

*准备时间：2026-02-26*
*预计发布：仓库创建后24小时内*
*预期结果：48小时内100-500 stars，1-3个咨询*
