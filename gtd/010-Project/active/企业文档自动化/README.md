# 企业文档自动化工具

> 用Python自动化处理PDF、Excel、Word文档，节省90%的重复工作时间

[![Python](https://img.shields.io/badge/Python-3.8%2B-blue)](https://www.python.org/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![GitHub Stars](https://img.shields.io/github/stars/yourusername/docauto?style=social)](https://github.com/yourusername/docauto)

---

## 🎯 项目简介

企业文档自动化工具是一套Python脚本和工具，用于自动化处理常见的商务文档：

- **PDF发票批量处理** - 提取表格数据到Excel
- **Excel数据清洗** - 去重、格式统一、数据验证
- **Word批量生成** - 从模板批量生成个性化文档
- **财务月度报表** - 端到端自动化工作流
- **PDF批量重命名** - 智能提取发票信息重命名文件

---

## ⚡ 快速开始

### 安装

```bash
git clone https://github.com/yourusername/docauto.git
cd docauto
pip install -r requirements.txt
```

### 一分钟上手

```bash
# PDF发票批量处理
python3 code/docauto.py pdf2excel invoices/ output/

# Excel数据清洗
python3 code/docauto.py clean messy.xlsx cleaned.xlsx

# Word批量生成
python3 code/docauto.py wordgen template.docx data.json output/

# 财务月度报表（一键完成）
python3 run_monthly_report.py invoices/ output/
```

详细使用说明：[快速开始指南](QUICK_START.md)

---

## 📦 功能特性

### 1. PDF表格提取

- 支持批量处理PDF文件
- 自动提取表格数据到Excel
- 支持中文PDF
- 进度条显示

```bash
python3 code/docauto.py pdf2excel invoice.pdf output.xlsx
```

### 2. Excel数据清洗

- 删除空行和重复数据
- 统一列名和格式
- 数据验证和错误报告

```bash
python3 code/docauto.py clean data.xlsx cleaned.xlsx
```

### 3. Word模板批量生成

- 使用Jinja2模板语法
- 支持批量生成个性化文档
- 适用于合同、报告、证书等

```bash
python3 code/docauto.py wordgen template.docx data.json output/
```

### 4. 财务月度报表自动化

**端到端工作流：**
```
PDF发票 → Excel提取 → 合并数据 → 清洗 → 生成Word报告
```

**处理时间：7.4秒**（手工操作需2小时）

```bash
python3 run_monthly_report.py invoices/ output/
```

### 5. PDF批量重命名

- 从文件名或内容提取发票信息
- 智能重命名PDF文件
- 预览模式安全可靠

```bash
python3 code/rename_pdfs.py invoices/ --dry-run  # 预览
python3 code/rename_pdfs.py invoices/ --execute  # 执行
```

### 6. 报价单生成器

自动生成专业的服务报价单

```bash
python3 code/quote_generator.py
```

---

## 📊 演示案例

项目包含4个完整的演示案例，所有案例均已测试通过：

| 案例 | 描述 | 输入 | 输出 |
|------|------|------|------|
| 案例1 | PDF发票批量处理 | 5个PDF | 5个Excel |
| 案例2 | Excel数据清洗 | 20行脏数据 | 17行清洗后数据 |
| 案例3 | 合同批量生成 | 1模板+3数据 | 3份合同 |
| 案例4 | 财务月度报表 | 5个PDF | 月度Word报告 |

运行演示：
```bash
# 案例1
python3 code/docauto.py pdf2excel demo_cases/case1_invoices/input_pdfs/ demo_cases/case1_invoices/output/

# 案例4（推荐）
python3 run_monthly_report.py demo_cases/case4_monthly_report/input_invoices/ demo_cases/case4_monthly_report/output/
```

---

## 🛠️ 技术栈

| 库 | 用途 |
|---|---|
| **pdfplumber** | PDF表格提取 |
| **pandas** | 数据处理 |
| **openpyxl** | Excel读写 |
| **docxtpl** | Word模板生成 |
| **fastapi** | Web API（可选） |
| **uvicorn** | ASGI服务器（可选） |

---

## 📖 文档

- [快速开始指南](QUICK_START.md) - 一分钟上手
- [技术文章](#) - 详细教程
- [API文档](#) - Web API说明

---

## 💰 定价方案

### 开源版（免费）
- ✅ 所有CLI命令行工具
- ✅ 4个演示案例
- ✅ 社区支持

### 商业版（联系获取）
- 🌟 Web图形界面
- 🌟 定制开发服务
- 🌟 优先技术支持
- 🌟 私有化部署

**服务定价：**
- PDF批量处理：0.2-0.5元/页
- Excel数据清洗：0.01-0.05元/行
- Word批量生成：1-5元/份
- 财务月度报表：100-300元/次

---

## 🎯 适用场景

### 财务公司/代理记账
- 月度发票批量处理
- 财务报表数据清洗
- 自动化汇总报告

### 律师事务所
- 合同信息提取
- 批量合同生成
- 文档格式统一

### 招投标代理
- 标书信息提取
- 资质文档整理
- 快速响应需求

---

## 📈 效果对比

| 指标 | 手工操作 | 自动化工具 | 提升 |
|------|---------|----------|------|
| 处理时间 | 2小时 | 7.4秒 | **972倍** |
| 数据准确率 | 95% | 100% | +5% |
| 可重复性 | 低 | 高 | - |

---

## 🚀 未来计划

- [ ] Web图形界面
- [ ] 更多PDF格式支持
- [ ] 云端部署版本
- [ ] 移动端支持

---

## 🤝 贡献

欢迎提交Issue和Pull Request！

---

## 📄 许可证

MIT License - 详见 [LICENSE](LICENSE) 文件

---

## 📞 联系方式

- **GitHub：** https://github.com/yourusername/docauto
- **邮箱：** [待填写]
- **微信：** [待填写]

---

## ⭐ 如果这个项目对你有帮助，请Star支持一下！

---

**最后更新：** 2026年2月24日
**版本：** 1.0.0
