# Anki学习卡片生成器

**把PDF教材自动变成Anki卡片，1小时搞定500页！**

## 🎯 项目目标

本周内上线MVP，获取10个测试用户。

## 🚀 功能

- **PDF解析** → 提取重点内容
- **AI生成** → 自动创建问答卡、填空卡、概念卡
- **Web界面** → 上传PDF → 下载.apkg文件
- **多格式支持** → Anki、Quizlet、Flashcards

## 📁 项目结构

```
anki-card-generator/
├── README.md           # 项目说明
├── requirements.txt    # Python依赖
├── core/              # 核心代码
│   ├── pdf_parser.py      # PDF解析
│   ├── card_generator.py  # 卡片生成
│   └── anki_exporter.py   # 导出.apkg
├── web/               # Web界面
│   ├── app.py            # Flask应用
│   └── templates/        # HTML模板
├── examples/          # 演示案例
└── tests/             # 测试文件
```

## 🛠️ 开发进度

- [x] 项目初始化
- [ ] PDF解析模块
- [ ] AI卡片生成
- [ ] Anki格式导出
- [ ] Web界面
- [ ] 演示视频

## 📝 今日任务

1. 写Python脚本：PDF解析→提取重点→生成Anki卡片格式
2. 搭建简单的Web界面：上传PDF→下载.apkg文件
3. 支持多种格式：问答卡、填空卡、概念卡
4. 做一个演示视频：展示500页教材→Anki卡片的全过程

---

*开始时间: 2026-02-24 10:30 UTC*
