# AI-powered Anki Card Generator

> 智能PDF转Anki卡片生成工具 - 把500页教材变成记忆卡片，只需1小时

## ✨ 核心功能

- 📄 **智能PDF解析**：自动识别章节、重点、概念
- 🎯 **多格式卡片**：问答卡、填空卡、概念卡
- 🚀 **批量生成**：500页PDF → 1000+卡片，1小时搞定
- 🎨 **Anki原生格式**：直接导入，支持图片/代码/公式

## 🎯 适用场景

- 📚 考研复习（政治、英语、专业课）
- 💼 考证备考（CPA、法考、一级建造师）
- 🌍 留学考试（TOEFL、IELTS、GRE）
- 💻 技术学习（编程、数学、专业课）

## 📦 安装

```bash
# 克隆仓库
git clone https://github.com/zhangyu0806/anki-card-generator.git
cd anki-card-generator

# 安装依赖
pip install -r requirements.txt
```

## 🚀 快速开始

### 1. 基础用法

```bash
# 生成Anki卡片
python code/anki_generator_v2.py input.pdf output.apkg
```

### 2. 自定义选项

```bash
# 指定卡片类型
python code/anki_generator_v2.py input.pdf output.apkg --type qa

# 调整卡片密度（每页生成卡片数）
python code/anki_generator_v2.py input.pdf output.apkg --density 5
```

### 3. 批量处理

```bash
# 处理整个文件夹
python code/batch_process.py /path/to/pdfs/ /path/to/output/
```

## 📊 功能对比

| 功能 | 免费版 | Pro版（¥19.9/月） |
|------|--------|------------------|
| 单次生成 | ✅ 5页 | ✅ 无限制 |
| 卡片类型 | 问答卡 | 问答+填空+概念 |
| 批量处理 | ❌ | ✅ |
| AI智能提取 | 基础 | 高级 |
| 技术支持 | 社区 | 优先 |

## 🎓 演示案例

### 考研政治
- 输入：500页考研政治教材PDF
- 输出：1200+张Anki卡片
- 用时：45分钟

### CPA会计
- 输入：800页CPA会计教材
- 输出：2000+张卡片
- 用时：1.5小时

### 英语四级
- 输入：300页词汇书+真题
- 输出：800+张卡片
- 用时：30分钟

## 🛠️ 技术栈

- **PDF解析**: pdfplumber
- **卡片生成**: genanki
- **AI提取**: OpenAI API（可选）
- **Web界面**: Streamlit（开发中）

## 📈 定价

- **按课付费**: ¥19.9 - ¥49.9/课
- **订阅制**: ¥19.9/月（无限生成）
- **免费试用**: 5页PDF

## 🤝 贡献

欢迎贡献代码、报告Bug或提出新功能建议！

## 📄 License

MIT License - 详见 [LICENSE](LICENSE) 文件

## 📞 联系方式

- 项目主页: https://github.com/zhangyu0806/anki-card-generator
- 演示视频: （即将发布）
- 技术交流: 欢迎提Issue

---

**⭐ 如果这个项目对你有帮助，请给个Star！**
