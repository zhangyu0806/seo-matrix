# 工作Session #1 - 企业文档自动化

## 任务：PDF发票处理脚本

### 目标
开发一个Python脚本，能够：
1. 读取PDF发票文件
2. 提取表格数据
3. 转换为Excel格式
4. 批量处理多页PDF

### 技术栈
- PyPDF2：PDF解析
- pandas：数据处理
- openpyxl：Excel写入
- pdfplumber：表格提取（更准确）

### 代码结构
```python
# main.py
import pdfplumber
import pandas as pd
from pathlib import Path

def extract_tables_from_pdf(pdf_path):
    """从PDF中提取所有表格"""
    tables = []
    with pdfplumber.open(pdf_path) as pdf:
        for page in pdf.pages:
            table = page.extract_table()
            if table:
                tables.extend(table)
    return tables

def tables_to_excel(tables, output_path):
    """将表格数据写入Excel"""
    df = pd.DataFrame(tables[0])  # 简化版，实际需要处理多表
    df.to_excel(output_path, index=False)

def process_invoice(input_pdf, output_excel):
    """处理单张发票"""
    tables = extract_tables_from_pdf(input_pdf)
    tables_to_excel(tables, output_excel)

if __name__ == "__main__":
    process_invoice("invoice.pdf", "output.xlsx")
```

### 下一步
1. 创建项目目录结构
2. 编写完整脚本（支持批量处理）
3. 测试真实发票样本
4. 优化表格识别准确率

---
*开始实际写代码*
