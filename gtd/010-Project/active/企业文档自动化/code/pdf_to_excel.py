#!/usr/bin/env python3
"""
PDF发票批量处理工具
从PDF发票中提取表格数据并转换为Excel格式
"""

import pdfplumber
import pandas as pd
from pathlib import Path
import sys

def extract_tables_from_pdf(pdf_path):
    """
    从PDF中提取所有表格
    返回：表格列表
    """
    tables = []
    pdf_path = Path(pdf_path)
    
    if not pdf_path.exists():
        print(f"错误：文件不存在 - {pdf_path}")
        return []
    
    try:
        with pdfplumber.open(pdf_path) as pdf:
            print(f"正在处理：{pdf_path.name}")
            print(f"总页数：{len(pdf.pages)}")
            
            for i, page in enumerate(pdf.pages, 1):
                table = page.extract_table()
                if table:
                    print(f"  第{i}页：找到表格，{len(table)}行")
                    tables.extend(table)
                    
        print(f"总共提取了 {len(tables)} 行数据")
        return tables
        
    except Exception as e:
        print(f"错误：{e}")
        return []

def clean_table_data(tables):
    """
    清洗表格数据
    - 去除空行
    - 统一格式
    """
    if not tables:
        return []
    
    # 去除全空行
    cleaned = []
    for row in tables:
        if any(cell and str(cell).strip() for cell in row):
            cleaned_row = [str(cell).strip() if cell else "" for cell in row]
            cleaned.append(cleaned_row)
    
    return cleaned

def tables_to_excel(tables, output_path):
    """
    将表格数据写入Excel文件
    """
    if not tables:
        print("警告：没有数据可写入")
        return False
    
    try:
        # 转换为DataFrame
        max_cols = max(len(row) for row in tables)
        
        # 填充不完整的行
        padded_tables = []
        for row in tables:
            padded_row = row + [""] * (max_cols - len(row))
            padded_tables.append(padded_row)
        
        df = pd.DataFrame(padded_tables)
        
        # 写入Excel
        output_path = Path(output_path)
        output_path.parent.mkdir(parents=True, exist_ok=True)
        
        df.to_excel(output_path, index=False, header=False)
        print(f"✓ 已写入：{output_path}")
        print(f"  大小：{output_path.stat().st_size} 字节")
        return True
        
    except Exception as e:
        print(f"错误：{e}")
        return False

def process_single_invoice(input_pdf, output_excel):
    """
    处理单张发票
    """
    print(f"\n{'='*50}")
    print(f"处理发票：{input_pdf}")
    print(f"{'='*50}")
    
    # 提取表格
    tables = extract_tables_from_pdf(input_pdf)
    
    if not tables:
        print("未找到表格数据")
        return False
    
    # 清洗数据
    cleaned_tables = clean_table_data(tables)
    
    if not cleaned_tables:
        print("清洗后无有效数据")
        return False
    
    # 写入Excel
    success = tables_to_excel(cleaned_tables, output_excel)
    
    if success:
        print(f"✓ 处理完成！")
        print(f"  输入：{input_pdf}")
        print(f"  输出：{output_excel}")
    
    return success

def batch_process_invoices(input_dir, output_dir):
    """
    批量处理发票
    """
    input_path = Path(input_dir)
    output_path = Path(output_dir)
    
    if not input_path.exists():
        print(f"错误：输入目录不存在 - {input_dir}")
        return
    
    # 查找所有PDF文件
    pdf_files = list(input_path.glob("*.pdf"))
    
    if not pdf_files:
        print(f"未找到PDF文件：{input_dir}")
        return
    
    print(f"\n找到 {len(pdf_files)} 个PDF文件")
    print(f"{'='*50}")
    
    # 创建输出目录
    output_path.mkdir(parents=True, exist_ok=True)
    
    # 处理每个文件
    success_count = 0
    for pdf_file in pdf_files:
        excel_file = output_path / f"{pdf_file.stem}.xlsx"
        if process_single_invoice(pdf_file, excel_file):
            success_count += 1
    
    print(f"\n{'='*50}")
    print(f"批量处理完成！")
    print(f"成功：{success_count}/{len(pdf_files)}")
    print(f"输出目录：{output_dir}")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("用法：")
        print("  单个文件：python pdf_to_excel.py input.pdf output.xlsx")
        print("  批量处理：python pdf_to_excel.py input_dir/ output_dir/")
        sys.exit(1)
    
    input_path = sys.argv[1]
    
    if len(sys.argv) >= 3:
        output_path = sys.argv[2]
    else:
        # 默认输出路径
        if Path(input_path).is_dir():
            output_path = "output_excel"
        else:
            output_path = Path(input_path).stem + ".xlsx"
    
    # 判断是单个文件还是目录
    if Path(input_path).is_dir():
        batch_process_invoices(input_path, output_path)
    else:
        process_single_invoice(input_path, output_path)
