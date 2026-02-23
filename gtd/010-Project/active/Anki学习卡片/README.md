# 📚 PDF to Anki 卡片自动生成器 v2.0 | PDF转Anki | AI学习卡片

> 把PDF教材一键转成Anki学习卡片（.apkg），支持8种知识模式 + AI增强提取。考研、考证、留学备考神器。

**关键词**: PDF转Anki, PDF to Anki, Anki卡片生成, 自动制卡, 考研Anki, 考证刷题, 间隔重复, spaced repetition, flashcard generator, 学习效率工具, AI学习, 智能制卡

## ✨ v2.0 新特性

- 🧠 **8种知识模式**：定义、枚举、对比、因果、作用、条件、公式、原理
- 🤖 **AI增强提取**：接入智谱GLM（免费API），深度理解教材内容
- 🔄 **双向卡片**：自动生成正向+反向卡片，加深记忆
- 📊 **智能填空**：自动选择最有意义的关键词作为填空项
- 🎨 **全新Web界面**：渐变主题、拖拽上传、实时进度

## 快速开始

### 安装

```bash
pip install -r requirements.txt
```

### 命令行使用

```bash
# 基本用法（规则提取）
python3 app_v2.py 教材.pdf

# 指定输出文件
python3 app_v2.py 教材.pdf 我的卡片.apkg

# AI增强模式（需要设置API Key）
export ZHIPU_API_KEY=your_key_here
python3 app_v2.py 教材.pdf --ai
```

### Web界面

```bash
python3 app_v2.py serve
# 打开 http://localhost:5000
```

上传PDF → 选择卡片类型 → 可选开启AI增强 → 下载.apkg → 导入Anki

## 8种知识模式

| 模式 | 识别示例 | 生成卡片 |
|------|----------|----------|
| 📖 定义 | "X是指..." "X定义为..." | Q: 什么是X？ A: ... |
| 📋 枚举 | "X包括..." "X分为..." | Q: X包括哪些？ |
| ⚖️ 对比 | "X与Y的区别..." | Q: X与Y有什么区别？ |
| 🔗 因果 | "X的原因是..." | Q: X的原因是什么？ |
| 💫 作用 | "X的作用是..." | Q: X有什么作用？ |
| 📐 公式 | "X = Y + Z" | 填空卡 + 问答卡 |
| 🔬 原理 | "X原理是指..." | 概念卡 + 问答卡 |
| ⭐ 重点 | 含"重要/关键/核心"等 | 概念卡 + 填空卡 |

## AI增强模式

使用智谱GLM-4-Flash（**完全免费**）进行深度知识提取：

1. 前往 [open.bigmodel.cn](https://open.bigmodel.cn) 注册并获取API Key
2. 在Web界面开启"AI增强提取"开关，输入API Key
3. AI会理解上下文，生成更精准的卡片

AI模式 vs 纯规则模式：
- 规则模式：快速、零成本、适合结构化教材
- AI模式：更智能、理解语义、适合复杂内容

## 🎯 适用场景

- **考研** — 政治、英语、专业课教材一键转卡片
- **考证** — CPA、法考、医考等大量记忆型考试
- **留学** — GRE/GMAT词汇、托福阅读材料
- **自学** — 任何PDF教材、电子书、论文

## 🆚 与同类工具对比

| 特性 | 本工具 v2.0 | PDF Guru Anki | Anki自带导入 | 手动制卡 |
|------|-------------|---------------|-------------|----------|
| 知识模式 | ✅ 8种 | 2-3种 | ❌ | 手动 |
| AI增强 | ✅ 免费GLM | ❌ | ❌ | ❌ |
| 双向卡片 | ✅ 自动 | ❌ | ❌ | 手动 |
| Web界面 | ✅ | ❌ | ❌ | ❌ |
| 命令行 | ✅ | ❌ | ✅ | ❌ |
| 开源免费 | ✅ MIT | 部分免费 | ✅ | - |
| 中文优化 | ✅ | ✅ | ❌ | - |

## 🛠️ 技术栈

- **pdfplumber** - PDF文本提取
- **genanki** - Anki .apkg文件生成
- **Flask** - Web界面
- **openai** - AI增强（可选，智谱GLM兼容）

## 项目结构

```
├── app_v2.py          # 主程序（v2.0）
├── ai_extractor.py    # AI增强提取模块
├── app.py             # v1.0（保留兼容）
├── requirements.txt   # 依赖
└── README.md
```

## ⭐ Star History

如果觉得有用，请给个Star！你的支持是持续更新的动力。

## 📄 License

MIT
