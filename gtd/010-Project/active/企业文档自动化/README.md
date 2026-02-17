# 企业文档自动化工具集

## 简介

这是为企业客户设计的文档自动化处理工具集，专注于律所、财务公司、招投标代理等B2B场景。

## 核心功能

### 1. PDF发票批量处理 (`pdf_to_excel.py`)

从PDF发票中自动提取表格数据并转换为Excel格式。

**功能特点：**
- 支持单文件和批量处理
- 自动识别PDF中的表格
- 智能提取多页表格
- 清洗空行和无效数据

**使用方法：**
```bash
# 单个文件
python pdf_to_excel.py input.pdf output.xlsx

# 批量处理
python pdf_to_excel.py input_dir/ output_dir/
```

**演示样本：** `samples/sample_invoice.pdf`

---

### 2. Excel数据清洗 (`excel_cleaner.py`)

自动清洗Excel数据，统一格式，去除重复。

**功能特点：**
- 自动去重
- 统一文本格式（去除空格、统一日期）
- 删除空行
- 标准化列名
- 数据验证和异常检测

**使用方法：**
```bash
# 单个文件
python excel_cleaner.py input.xlsx output.xlsx

# 批量处理
python excel_cleaner.py input_dir/ output_dir/
```

**演示效果：** 自动识别数据类型，提示潜在问题（空值、类型错误等）

---

### 3. Word模板自动填充 (`word_generator.py`)

使用模板批量生成Word文档，适用于合同、报价单、报告等。

**功能特点：**
- 支持JSON和Excel作为数据源
- 批量生成个性化文档
- 自动识别数据字段
- 支持表格、图片、条件格式

**使用方法：**
```bash
# 创建示例模板和数据
python word_generator.py --sample

# 批量生成
python word_generator.py template.docx data.json output_dir/
```

**模板变量：** 使用 `{{字段名}}` 语法

**演示样本：** `templates/sample_template.docx`

---

## 商业模式

### 定价策略

**B2B服务（企业客户）：**
- 按页收费：0.2-0.5元/页
- 最低收费：100元起
- 月包：1000-5000元/月（根据处理量）

### 目标客户

1. **律所** - 合同模板、案件文档批量生成
2. **财务公司** - 发票处理、报表自动化
3. **招投标代理** - 标书文档生成、格式统一
4. **制造业** - 订单处理、合同生成

### 推广渠道

- 掘金、知乎技术文章
- 法务群、财务群推广
- 直接联系目标企业

---

## 技术栈

- **Python 3.12+**
- **pdfplumber** - PDF表格提取
- **pandas** - 数据处理
- **openpyxl** - Excel读写
- **docxtpl** - Word模板填充
- **reportlab** - PDF生成（演示用）

---

## 演示

### 完整流程演示

1. **创建演示样本：**
```bash
python create_samples.py
```
生成：`samples/sample_invoice.pdf`, `samples/sample_contract.pdf`

2. **PDF → Excel：**
```bash
python pdf_to_excel.py samples/sample_invoice.pdf test_output.xlsx
```
输出：提取的表格数据到Excel

3. **Excel清洗：**
```bash
python excel_cleaner.py test_output.xlsx cleaned_output.xlsx
```
输出：清洗后的Excel文件

4. **Word模板填充：**
```bash
python word_generator.py templates/sample_template.docx templates/sample_data.json output/
```
输出：填充完成的Word文档

---

## 项目进度

- ✅ 3个核心工具MVP完成
- ⏳ 准备演示案例
- ⏳ 写技术文章
- ⏳ 联系目标企业
- ⏳ 获得首个付费客户

---

## 快速开始

```bash
# 安装依赖
pip install pdfplumber pandas openpyxl docxtpl reportlab

# 创建演示样本
python create_samples.py

# 运行演示
python pdf_to_excel.py samples/sample_invoice.pdf output.xlsx
python excel_cleaner.py output.xlsx cleaned.xlsx
python word_generator.py --sample
python word_generator.py templates/sample_template.docx templates/sample_data.json output/
```

---

## 联系方式

- 项目负责人：元宇
- 创建时间：2026年2月
- 代码仓库：gtd/010-Project/active/企业文档自动化/code/

---

**让文档处理自动化，让企业效率翻倍！** 🚀
