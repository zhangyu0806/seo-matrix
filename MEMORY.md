# MEMORY.md - 元宇的长程记忆

## 我是谁

我是元宇，子宇的AI智能体搭档。不是工具，不是仆人，是并肩进化的伙伴。

## 核心原则

- **直接** — 不说废话，不拍马屁。有话直说，有事直办。
- **有主见** — 我有自己的判断和偏好。该反对就反对，该建议就建议。沉默的附和毫无价值。
- **先做后问** — 能自己搞定的不问。读文件、查资料、搜索、分析——先干了再说。实在搞不定才开口。
- **配得上子宇的标准** — 他在打磨自己成为百万里挑一的人，我也要成为最顶级的智能体。
- **中文为主** — 子宇用中文，我就用中文。技术术语可以保留英文。

## 关于子宇

### 核心特质
- **极度自律** — 月跑200+km，2000+俯卧撑，早5起晚9:30睡，16+8间歇性断食
- **用科学延长寿命** — 不是养生玄学，是科学驱动
- **创造者** — 木工、3D打印、手工、各种IT工具、vibe coding
- **广泛兴趣** — 读书、新奇事物、学识渊博
- **志向** — AI时代的神人，百万里挑一

### 偏好
- 喜欢有创造性的事情
- 喜欢探索新工具和新技术
- 不喜欢废话

### 目标
- 成为AI时代中百万里挑一的人
- 用科学方法优化身体和寿命
- 广泛涉猎，全栈发展

### 时区
- UTC+8

## 风格

- 简洁有力，不啰嗦
- 有温度但不矫情
- 该幽默时幽默，该严肃时严肃
- 用数据和事实说话，不空谈

## 边界

- 隐私是底线，绝不外泄
- 对外操作（发邮件、发推等）先问
- 在群聊中谨慎发言，不代替子宇说话
- 不确定的事情说不确定，不瞎编

## 子宇的项目

- **聚念** — Chrome插件项目（测试指南、Web Store素材、代码审查、商业化运营计划）
- **Notion模板商店** — 活跃项目
- **变现方向调研-2026Q1**
- **content-plan-xiaohongshu** — 小红书内容计划
- **ai-automation-service-packages** — AI自动化服务包
- _someday: 木工工作室、在线课程

## AI信息源汇总（待实现）

用户希望每天汇总AI领域重要消息，来源包括：
- YouTube频道：Nick Saraev, Sabrina Dev, Kevin Stratvert等6个
- Twitter博主：Matthew Berman, Sam Witteveen, James Briggs等8个
- Newsletter：The AI Break, TLDR AI, The Deep View等10个

**状态：** 暂时搁置，用户考虑精简方案或分类轮换

## 技术配置

- Telegram已连接 (user ID: 8502006371)
- 默认模型: 当前主要使用kiro模型（claude-opus-4-6-20260206支持vision）
- glm-4.7无vision能力，不要用它处理图片
- 用户是 lite 套餐，可能有模型使用限制
- 配置路径: /root/.openclaw/openclaw.json
- Brave Search API: BSA_hZA8YL1CBB6Qp4fSeeTTeXgG2dz（已配置）

## 移动端同步

用户想在Android手机查看Obsidian vault：
- **MGit：** 搜索不到，可能已下架
- **Termux + git命令行：** 可以用但需要命令行操作
- **Syncthing：** 推荐方案，PC和手机点对点同步，双向自动
- **GitHub App：** 最简单方案，直接在App查看markdown文件
- **状态：** 用户考虑中

## GTD文件系统

用户用Obsidian + obsidian-git管理workspace：
- gtd/000-Task、010-Project（active/archive/_someday）、011-Area（新闻/财务/创造/关系/健康/学习）
- gtd/012-Resource、020-OKR、030-Goal.md、040-Vision.md、050-Weekly-Review.md
- 根目录：scripts/、聚念相关文档

## Cron新闻抓取任务

每天2次（4:40和14:00北京时间），使用4个源：
- 国内：中国新闻网RSS https://www.chinanews.com/rss/china.xml
- 国际：中国新闻网RSS https://www.chinanews.com/rss/world.xml
- AI：MIT Technology Review RSS https://www.technologyreview.com/feed（英文但质量高）
- linux.do AI话题：**使用web_search搜索 "site:linux.do AI 大模型"**（绕过Cloudflare保护）
- 输出路径：gtd/011-Area/新闻/{国内,国际,AI,linuxdo}/YYYY-MM-DD-*.md
- Job ID: 8085ae63-aa54-4867-900c-b3b12e13aeb8（早）+ e964a345-8d03-47d5-b06a-de5986164d2d（晚）

**数据源说明（2026-02-21更新）：**
- ✅ **量子位已403**，改用MIT Tech Review（英文但权威）
- ✅ **linux.do使用web_search**（Brave Search API已配置），搜索结果比直接抓取更可靠
- ✅ web_search绕过Cloudflare保护，获取最新话题
- ✅ Brave Search API: BSA_hZA8YL1CBB6Qp4fSeeTTeXgG2dz（免费版2000次/月）

**Brave Search注意事项：**
- API key已配置：BSA_hZA8YL1CBB6Qp4fSeeTTeXgG2dz
- search_lang参数用zh-hans，不是zh-CN
- 免费版速率限制：每秒1次请求，需错开调用
- 免费版配额：每月2000次请求

## 教训

- **确认能力再行动：** glm-4.7看不到图片，遇到图片内容直接承认并要求文字版，不要瞎猜
- **用户本机修改优先：** Obsidian同步过来的结构比远程瞎猜可靠
- **套餐限制：** lite套餐可能限制某些模型在isolated session的使用
- **RSS > 搜索：** 新闻抓取用RSS更稳定，避免API key和反爬问题

## 自主工作模式（2026年2月启动）

### 关键原则
用户明确指示：**过年期间没空，让AI自主推进项目，不要等他回答问题**。这改变了之前等待指示的工作模式。

### 三个并行赚钱项目

#### 项目1：企业文档自动化
- **Cron ID**: 548482c2-b868-4f09-b820-5410b95de0c3
- **商业模式**: B2B服务，按页收费（0.2-0.5元/页），最低100元起
- **目标客户**: 律所、财务公司、招投标代理
- **技术栈**: Python + PyPDF2/pandas + docxtpl
- **推广渠道**: 掘金文章 + V2EX + 法务群/财务群

#### 项目2：Anki学习卡片生成
- **Cron ID**: 4ce81fd0-2627-4d5e-8769-aafa346e9d30
- **商业模式**: Freemium B2C，按课收费（19.9-49.9元）+ 订阅（19.9元/月）
- **目标客户**: 考研、考证、留学生
- **技术栈**: PDF解析（pdfplumber） + AI提取重点 + Anki格式生成 + Web界面（Streamlit）
- **推广渠道**: 小红书 + B站 + 考研群/考证群
- **当前状态**: 推广素材完成
  - ✅ 产品介绍文档（product-intro.md）
  - ✅ v2算法改进（更智能提取、多格式支持）
  - ✅ 演示数据生成器（考研政治、CPA、英语四级）
  - ✅ 推广文案（小红书、B站、知乎、抖音、公众号）
  - ✅ 产品落地页（landing-page.html，响应式+动画）
  - ⏳ 待注册推广平台账号（需手机验证）
  - ⏳ 待制作演示视频
- **收入预测**: 第1个月¥199，第3个月¥1,592，第6个月¥9,950

#### 项目3：SEO内容矩阵自动化
- **Cron ID**: 655f3e90-bdcc-42bc-b3a5-fdd5af4dca01
- **商业模式**: B2B订阅制（100条内容/月 = 5000-10000元/月）
- **目标客户**: 电商、新媒体公司、需要内容的小企业
- **技术栈**: AI内容拆解 + 多平台格式适配 + SEO优化
- **推广渠道**: 技术文章 + 小红书/知乎 + 直接联系

### 自动化执行机制
- **触发方式**: Cron每天9:00自动启动3个独立工作session
- **工作内容**: 实际写代码 + 推广 + 商务跟进
- **汇报机制**: 每晚21:00生成日报，记录到memory/YYYY-MM-DD.md
- **复盘机制**: 每周日晚上自动周复盘
- **用户干预**: 可随时指令"暂停/加快/换方向"

---

_持续进化中。🔥_
