# 企业文档自动化工具 DocAuto

PDF/OFD发票批量处理、Excel数据清洗、Word模板生成。一个CLI搞定所有文档自动化需求。

## 功能

| 功能 | 说明 | 命令 |
|------|------|------|
| PDF→Excel | 批量提取PDF表格数据 | `docauto pdf2excel` |
| OFD处理 | 国产OFD格式发票提取 | `docauto ofd` |
| Excel清洗 | 去重、格式统一、数据验证 | `docauto clean` |
| Word生成 | 模板批量填充 | `docauto wordgen` |
| Web API | FastAPI REST接口 | `docauto serve` |

## 快速开始

```bash
# 安装依赖
pip install -r requirements.txt

# PDF发票→Excel
python code/docauto.py pdf2excel invoice.pdf
python code/docauto.py pdf2excel invoices/ output/

# OFD发票处理
python code/docauto.py ofd invoice.ofd           # 提取文本
python code/docauto.py ofd invoices/ output.xlsx  # 批量提取到Excel
python code/docauto.py ofd invoice.ofd --topdf    # 转PDF

# Excel数据清洗
python code/docauto.py clean messy_data.xlsx cleaned.xlsx

# Word模板批量生成
python code/docauto.py wordgen template.docx data.json output/

# 启动Web API
python code/docauto.py serve --port 8080
```

## API接口

启动后访问 `http://localhost:8080/docs` 查看完整API文档。

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/pdf2excel` | POST | 上传PDF，返回Excel |
| `/api/clean` | POST | 上传Excel，返回清洗后的Excel |
| `/api/pdf-info` | POST | 上传PDF，返回页数和表格统计 |

## 演示案例

`demo_cases/` 目录包含3个完整演示：

1. **发票批量处理** - 5张PDF发票→Excel
2. **数据清洗** - 20行脏数据→17行干净数据
3. **合同批量生成** - 1个模板+3条数据→3份合同

运行演示：
```bash
python code/create_demo_cases.py
```

## 适用场景

- 代理记账公司：发票批量录入
- 律所：合同条款提取、文书批量生成
- 招投标：标书信息提取、资质文档整理
- 财务部门：报表数据清洗、凭证整理

## 定价

| 服务 | 价格 |
|------|------|
| PDF/OFD处理 | 0.2-0.5元/页 |
| Excel清洗 | 0.1-0.3元/行 |
| Word生成 | 1-5元/份 |
| 定制开发 | 面议 |

**免费试用5页** - 发送样本文件即可体验。

## 技术栈

- Python 3.10+
- pdfplumber（PDF表格提取）
- easyofd（OFD格式支持）
- pandas + openpyxl（Excel处理）
- docxtpl（Word模板）
- FastAPI（Web API）

## 关键词

PDF转Excel, PDF表格提取, 发票自动化, OFD发票处理, Excel数据清洗, Word模板生成, 批量文档处理, 代理记账自动化, Python文档处理, 企业文档自动化, pdfplumber, 电子发票处理, 财务自动化工具
