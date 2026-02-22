# 📚 PDF → Anki 卡片生成器

把PDF教材一键转成Anki学习卡片（.apkg），支持问答卡、填空卡、概念卡。

## 功能

- 自动识别章节结构（第X章、X.X节等格式）
- 智能提取定义、枚举、重点知识
- 生成3种卡片类型：问答卡、填空卡、概念卡
- 输出标准 `.apkg` 文件，直接导入Anki
- 提供Web界面和命令行两种使用方式

## 快速开始

### 安装

```bash
pip install -r requirements.txt
```

### 命令行使用

```bash
# 基本用法
python app.py 教材.pdf

# 指定输出文件
python app.py 教材.pdf 我的卡片.apkg
```

### Web界面

```bash
python app.py serve
# 打开 http://localhost:5000
```

上传PDF → 选择卡片类型 → 下载.apkg → 导入Anki

## 支持的PDF格式

- 文字版PDF（非扫描版）
- 包含章节结构（第X章、X.X节）
- 中文教材优化

## 卡片类型

| 类型 | 说明 | 示例 |
|------|------|------|
| 问答卡 | 定义和枚举类知识 | Q: 什么是GDP？ A: GDP是指... |
| 填空卡 | 关键词填空 | GDP是指一个国家在一定时期内生产的所有{{c1::最终产品}}... |
| 概念卡 | 重要概念解释 | 解释以下概念：边际效用递减规律... |

## 技术栈

- pdfplumber - PDF文本提取
- genanki - Anki .apkg文件生成
- Flask - Web界面

## License

MIT
