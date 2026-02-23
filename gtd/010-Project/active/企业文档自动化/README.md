# 企业文档自动化工具 📄 | DocAuto | PDF转Excel | 批量文档处理

> 批量处理PDF发票/合同，自动提取表格数据到Excel，智能清洗数据，批量生成Word文档。

**关键词**: PDF转Excel, PDF表格提取, 发票自动化, 合同处理, 批量文档生成, Python文档自动化, OCR, 企业办公自动化, document automation, pdf to excel python

## 🎯 核心功能

| 功能 | 说明 | 命令 |
|------|------|------|
| PDF → Excel | 自动识别PDF表格，批量提取到Excel | `docauto pdf2excel` |
| Excel清洗 | 去重、格式统一、数据验证 | `docauto clean` |
| Word生成 | Jinja2模板批量填充 | `docauto wordgen` |
| Web API | RESTful API，支持文件上传下载 | `docauto serve` |

## 📦 安装

```bash
git clone https://github.com/zhangyu0806/hudi.git
cd hudi
pip install -r requirements.txt
```

## 🚀 快速开始

### 统一CLI工具

```bash
cd code

# PDF转Excel（单个文件）
python docauto.py pdf2excel invoice.pdf output.xlsx

# PDF转Excel（批量处理整个目录）
python docauto.py pdf2excel invoices/ output/

# Excel数据清洗
python docauto.py clean messy_data.xlsx

# Word模板批量生成
python docauto.py wordgen template.docx data.json output/

# 启动Web API服务
python docauto.py serve --port 8080

# 查看依赖状态
python docauto.py info
```

### Web API

启动后访问 `http://localhost:8080/docs` 查看完整API文档。

```bash
# 启动API服务
cd code && python docauto.py serve

# PDF转Excel
curl -X POST http://localhost:8080/api/pdf2excel \
  -F "file=@invoice.pdf" -o result.xlsx

# PDF信息预览（不下载）
curl -X POST http://localhost:8080/api/pdf-info \
  -F "file=@invoice.pdf"

# Excel清洗
curl -X POST http://localhost:8080/api/clean \
  -F "file=@data.xlsx" -o cleaned.xlsx
```

### 单独使用各模块

```bash
cd code

# PDF处理
python pdf_to_excel_v2.py invoice.pdf output.xlsx

# Excel清洗
python excel_cleaner.py data.xlsx cleaned.xlsx

# Word生成
python word_generator.py template.docx data.json output/
```

## 💼 适用场景

- **律所** — 合同条款提取、案件文档整理
- **财务公司** — 发票批量处理、报表自动化
- **招投标** — 标书文档生成、格式统一
- **制造业** — 订单处理、合同生成

## 📊 效果对比

| 场景 | 手动处理 | 自动化 | 提升 |
|------|---------|--------|------|
| 100份PDF发票 | ~8小时 | ~5分钟 | 100x |
| 1000行Excel清洗 | ~2小时 | ~10秒 | 720x |
| 50份合同生成 | ~4小时 | ~1分钟 | 240x |

## 💰 服务定价

| 类型 | 价格 | 说明 |
|------|------|------|
| PDF处理 | 0.2-0.5元/页 | 根据复杂度 |
| Excel清洗 | 0.1-0.3元/行 | 根据数据量 |
| Word生成 | 1-5元/份 | 根据模板复杂度 |
| 基础包月 | 1000元/月 | 月处理1000页 |
| 专业包月 | 3000元/月 | 月处理5000页 |

🎁 **新客户免费测试5页**

## 🛠️ 技术栈

- **PDF处理**: pdfplumber
- **数据处理**: pandas + openpyxl
- **Word生成**: docxtpl + Jinja2
- **Web API**: FastAPI + Uvicorn

## 📁 项目结构

```
├── code/
│   ├── docauto.py          # 统一CLI入口
│   ├── api_server.py       # FastAPI Web API
│   ├── pdf_to_excel_v2.py  # PDF处理核心
│   ├── excel_cleaner.py    # Excel清洗核心
│   ├── word_generator.py   # Word生成核心
│   └── samples/            # 演示样本
├── docs/                   # 文档
├── requirements.txt
└── README.md
```

## 📄 License

MIT

---

**作者**: [zhangyu0806](https://github.com/zhangyu0806) | 专注AI自动化 + B2B服务
