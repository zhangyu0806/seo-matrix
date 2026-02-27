# DocAuto - 企业文档自动化工具

> PDF发票批量提取 → Excel（500页30秒） | Excel数据自动清洗 | Word报告模板生成 | OFD发票处理

[![Python](https://img.shields.io/badge/Python-3.8%2B-blue)](https://www.python.org/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

## 📖 简介

DocAuto 是一套面向财务、行政、代理记账公司的企业文档自动化工具，解决日常工作中大量重复的文档处理任务。

### 核心功能

| 功能 | 描述 | 效率提升 |
|------|------|---------|
| **PDF发票提取** | 批量提取PDF发票表格数据到Excel | 500页30秒，零错误 |
| **Excel数据清洗** | 去重、格式统一、异常检测、合并多表 | 2小时→10秒 |
| **Word报告生成** | 基于模板批量生成Word报告（月报/年报/合同） | 50份报告1天→5分钟 |
| **OFD发票处理** | 解析OFD格式发票，提取关键信息 | 支持最新税务格式 |

## 🚀 快速开始

### 安装

```bash
git clone https://github.com/zhangyu0806/docauto.git
cd docauto
pip install -r requirements.txt
```

### 使用示例

#### 1. PDF发票提取

```bash
python docauto.py pdf2excel input_pdfs/ --output output.xlsx
```

#### 2. Excel数据清洗

```bash
python excel_cleaner.py messy.xlsx --output cleaned.xlsx
```

#### 3. Word报告生成

```bash
python word_generator.py --template templates/report.docx --data data.json --output reports/
```

#### 4. OFD发票处理

```bash
python ofd_processor.py invoices/*.ofd --output ofd_data.csv
```

## 📁 项目结构

```
docauto/
├── docauto.py              # CLI主入口
├── pdf_to_excel.py         # PDF发票提取
├── excel_cleaner.py        # Excel清洗
├── word_generator.py       # Word报告生成
├── ofd_processor.py        # OFD发票处理
├── api_server.py           # FastAPI Web服务
├── templates/              # Word模板目录
├── samples/                # 示例文件
└── requirements.txt        # 依赖列表
```

## 🎯 使用场景

- **代理记账公司**：月处理5000页发票，从2天缩到30分钟
- **财务部门**：月末对账自动生成Excel和Word报告
- **招投标代理**：批量处理投标文件，自动提取关键信息
- **律所**：合同条款对比、批量生成法律文书

## 💡 技术亮点

- **高准确率**：基于pdfplumber的表格提取，准确率99%+
- **健壮性强**：自动处理PDF加密、损坏、扫描件等异常情况
- **模板化生成**：Word报告使用docxtpl模板引擎，灵活可定制
- **Web API**：提供FastAPI接口，可集成到现有系统

## 📊 实测数据

| 场景 | 手动处理 | DocAuto | 提升倍数 |
|------|---------|---------|---------|
| 500页PDF发票提取 | 2天 | 30秒 | 5760x |
| 100份Excel清洗合并 | 4小时 | 10秒 | 1440x |
| 50份Word报告生成 | 1天 | 5分钟 | 192x |

## 🔧 技术栈

- **PDF处理**: pdfplumber, PyPDF2, pypdfium2
- **Excel处理**: pandas, openpyxl
- **Word生成**: docxtpl
- **OFD解析**: easyofd
- **Web框架**: FastAPI

## 📝 License

MIT License

## 🤝 贡献

欢迎提交Issue和Pull Request！

## 📧 联系方式

- GitHub: https://github.com/zhangyu0806/docauto
- Issue: https://github.com/zhangyu0806/docauto/issues

---

**⭐ 如果这个工具对你有帮助，请给个Star支持一下！**
