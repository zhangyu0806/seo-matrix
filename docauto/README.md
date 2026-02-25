# 企业文档自动化工具

> 一站式企业文档处理解决方案：PDF→Excel、数据清洗、模板生成、OFD发票处理

## 功能特点

- 📄 **PDF表格提取** - 自动从PDF中提取表格数据，导出到Excel
- 🧹 **数据清洗** - 去重、格式统一、空值处理、数据标准化
- 📝 **模板生成** - 基于Word模板批量生成合同、报告、信函等文档
- 🔍 **OCR支持** - 处理扫描版PDF（可选）
- ⚡ **批量处理** - 支持批量处理多个文件

## 适用场景

- 律所：合同模板生成、案卷整理
- 财务公司：发票批量处理、账单整理
- 招投标代理：招标文档处理
- 行政部门：报表自动生成

## 安装

```bash
# 克隆仓库
git clone https://github.com/zhangyu0806/docauto.git
cd docauto

# 安装依赖
pip install -r requirements.txt
```

## 快速开始

### 1. PDF转Excel

```bash
# 单个文件
python docauto.py pdf-to-excel 发票.pdf -o 发票.xlsx

# 批量处理
python docauto.py pdf-to-excel ./发票文件夹/ -o ./输出/

# 扫描版PDF（需要OCR）
python docauto.py pdf-to-excel 扫描件.pdf --ocr -o 结果.xlsx
```

### 2. Excel数据清洗

```bash
# 完整清洗（去重、删除空行、标准化日期和电话）
python docauto.py excel-clean 数据.xlsx -o 数据_cleaned.xlsx

# 只去重，不标准化
python docauto.py excel-clean 数据.xlsx --no-date --no-phone -o 结果.xlsx
```

### 3. Word模板生成

```bash
# 创建示例模板
python docauto.py template --create-sample 合同模板.docx

# 从Excel数据批量生成合同
python docauto.py template 合同模板.docx -d 客户数据.xlsx -o ./生成合同/

# 从JSON数据生成单个文档
python docauto.py template 模板.docx -d data.json -o 结果.docx
```

## 命令参考

### pdf-to-excel - PDF转Excel

```
usage: docauto.py pdf-to-excel [-h] [-o OUTPUT] [--ocr] input

positional arguments:
  input                 输入PDF文件或目录

optional arguments:
  -h, --help            show this help message and exit
  -o OUTPUT, --output OUTPUT
                        输出Excel文件或目录
  --ocr                 启用OCR（针对扫描版PDF）
```

### excel-clean - Excel数据清洗

```
usage: docauto.py excel-clean [-h] [-o OUTPUT] [--sheet SHEET]
                              [--no-dup] [--no-empty] [--no-date]
                              [--no-phone]
                              input

positional arguments:
  input                 输入Excel文件

optional arguments:
  -h, --help            show this help message and exit
  -o OUTPUT, --output OUTPUT
                        输出Excel文件（默认：添加_cleaned后缀）
  --sheet SHEET         指定工作表名称
  --no-dup              不去除重复行
  --no-empty            不删除空值过多的行
  --no-date             不标准化日期格式
  --no-phone            不标准化电话号码
```

### template - Word模板生成

```
usage: docauto.py template [-h] [-d DATA] [-o OUTPUT] [--sheet SHEET]
                           [--pattern PATTERN] [--create-sample]
                           template

positional arguments:
  template              Word模板文件路径

optional arguments:
  -h, --help            show this help message and exit
  -d DATA, --data DATA  数据文件（JSON或Excel）
  -o OUTPUT, --output OUTPUT
                        输出目录或文件路径
  --sheet SHEET         Excel工作表名称
  --pattern PATTERN     批量生成文件命名模式（默认：{序号}_{名称}.docx）
  --create-sample       创建示例模板
```

## 依赖项

```
pdfplumber>=0.11.0
pandas>=2.0.0
openpyxl>=3.1.0
docxtpl>=0.16.0
easyocr>=1.7.0
Pillow>=10.0.0
```

## 项目结构

```
docauto/
├── docauto.py              # 主入口
├── __init__.py             # 统一CLI
├── pdf_to_excel.py         # PDF处理模块
├── excel_cleaner.py        # Excel清洗模块
├── template_generator.py   # Word模板生成模块
├── requirements.txt        # 依赖列表
└── README.md              # 本文件
```

## 定价服务

如果您不想自己运行工具，我们提供代处理服务：

- 📄 PDF处理：**0.2-0.5元/页**
- 🧹 数据清洗：**100元起**
- 📝 模板生成：**200元起**

联系方式：[待补充]

## 许可证

MIT License

## 贡献

欢迎提交Issue和Pull Request！

## 作者

zhangyu0806

---

**让文档处理更高效，让工作更轻松！** 🚀
