# 📊 SEO内容矩阵工具

> 1篇长文章 → 10条短内容 → 多平台发布

[![Python](https://img.shields.io/badge/Python-3.10%2B-blue)](https://www.python.org/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

## ✨ 特性

- ⚡ **极速生成**：10秒内完成文章拆分
- 🎯 **多平台适配**：小红书、抖音、B站、公众号
- 🔍 **SEO优化**：智能关键词提取、标题优化
- 💰 **降本增效**：节省90%的内容制作时间

## 📱 支持的平台

| 平台 | 风格特点 | 标题技巧 |
|------|---------|---------|
| 📕 小红书 | 种草风、emoji丰富 | "✨必看！""保姆级教程" |
| 🎵 抖音 | 口语化、开头钩子 | "90%的人都不知道" |
| 📺 B站专栏 | 干货分享、技术向 | "【干货】" |
| 💬 公众号 | 深度内容、专业 | 正式标题 + 系列 |

## 🚀 快速开始

### 安装

```bash
# 克隆项目
git clone https://github.com/zhangyu0806/seo-matrix.git
cd seo-matrix

# 安装依赖（可选，仅Streamlit需要）
pip install streamlit
```

### 使用方式

#### 1. CLI命令行

```bash
# 基础用法
python3 src/split_article.py --article your_article.txt --platform xiaohongshu

# 生成所有平台
python3 src/split_article.py --article your_article.txt --platform all --output output/

# 直接输入文本
python3 src/split_article.py --text "你的文章内容..." --platform douyin
```

#### 2. Web界面

```bash
# 安装依赖
pip install streamlit

# 启动
streamlit run src/app.py
```

#### 3. 在线演示

访问 [GitHub Pages](https://zhangyu0806.github.io/seo-matrix/) 体验在线演示。

## 📖 使用示例

### 输入

```markdown
# 如何用AI提高工作效率

## 什么是AI工具
AI工具是利用人工智能技术帮助我们完成各种任务的软件和应用...
（更多内容）
```

### 输出（小红书）

```
标题: ✨ 必看！如何用AI提高工作效率...

🌟 # 如何用AI提高工作效率
💡 ## 什么是AI工具...
🔥 AI工具是利用人工智能技术...

#干货分享 #实用技巧 #知识科普
```

## 💰 定价

| 方案 | 价格 | 内容数量 | 服务内容 |
|------|------|---------|---------|
| 免费试用 | ¥0 | 5篇文章 | 基础功能体验 |
| 基础版 | ¥5000/月 | 50条/月 | 2平台 + 基础SEO |
| 专业版 | ¥10000/月 | 100条/月 | 4平台 + 高级SEO |
| 企业版 | ¥20000+/月 | 200条+/月 | 全功能 + API |
| 按需 | ¥50-100/篇 | 按需 | 单次服务 |

## 🛠️ 技术栈

- **语言**: Python 3.10+
- **Web框架**: Streamlit
- **部署**: GitHub Pages
- **数据格式**: JSON, Markdown

## 📁 项目结构

```
seo-matrix/
├── README.md              # 项目说明
├── src/
│   ├── split_article.py   # 核心拆解脚本
│   └── app.py            # Streamlit界面
├── demo/
│   └── index.html        # GitHub Pages演示站
├── docs/
│   ├── 我是如何用AI_1周生成100条内容的.md
│   └── 商务方案.md
└── data/
    ├── xiaohongshu_content.md
    ├── douyin_content.md
    ├── bilibili_content.md
    └── wechat_content.md
```

## 📚 相关文章

- [我是如何用AI 1周生成100条内容的](docs/我是如何用AI_1周生成100条内容的.md)
- [商务方案](docs/商务方案.md)

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📞 联系方式

- GitHub: [@zhangyu0806](https://github.com/zhangyu0806)
- Email: 待填写
- 微信: 待填写

## 📄 License

MIT License

---

**⭐ 如果这个项目对你有帮助，请给个Star！**
