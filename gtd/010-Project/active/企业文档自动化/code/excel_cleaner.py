#!/usr/bin/env python3
"""
Excel数据清洗工具
功能：去重、格式统一、数据验证、异常处理
"""

import pandas as pd
from pathlib import Path
import sys

def load_excel(file_path):
    """读取Excel文件"""
    try:
        df = pd.read_excel(file_path)
        print(f"读取成功：{df.shape[0]}行 × {df.shape[1]}列")
        return df
    except Exception as e:
        print(f"读取失败：{e}")
        return None

def remove_duplicates(df):
    """去重"""
    original_count = len(df)
    df_cleaned = df.drop_duplicates()
    removed = original_count - len(df_cleaned)
    
    if removed > 0:
        print(f"去重：删除了 {removed} 行重复数据")
    else:
        print("去重：未发现重复数据")
    
    return df_cleaned

def normalize_text(df):
    """统一文本格式"""
    # 去除前后空格（兼容pandas 2.x和3.x）
    for col in df.select_dtypes(include=['object', 'string']).columns:
        df[col] = df[col].str.strip()

    # 统一空格（多个空格→单个空格）
    for col in df.select_dtypes(include=['object', 'string']).columns:
        df[col] = df[col].str.replace(r'\s+', ' ', regex=True)

    # 统一日期格式
    for col in df.columns:
        if df[col].dtype == 'object':
            # 尝试转换为日期
            try:
                df[col] = pd.to_datetime(df[col], errors='ignore')
            except:
                pass

    print("文本格式已统一")
    return df

def remove_empty_rows(df):
    """删除空行"""
    original_count = len(df)
    # 删除全为空的行
    df_cleaned = df.dropna(how='all')
    removed = original_count - len(df_cleaned)
    
    if removed > 0:
        print(f"删除空行：{removed} 行")
    
    return df_cleaned

def standardize_columns(df):
    """标准化列名"""
    # 去除列名空格
    df.columns = df.columns.str.strip()
    
    # 转换为小写（可选）
    # df.columns = df.columns.str.lower()
    
    # 替换特殊字符
    df.columns = df.columns.str.replace(r'[^\w\u4e00-\u9fff]', '_', regex=True)
    
    print("列名已标准化")
    return df

def validate_data(df):
    """数据验证"""
    issues = []

    # 检查空值
    null_counts = df.isnull().sum()
    for col, count in null_counts.items():
        if count > 0:
            pct = count / len(df) * 100
            issues.append(f"列 '{col}' 有 {count} 个空值 ({pct:.1f}%)")

    # 检查数据类型
    for col in df.columns:
        if df[col].dtype == 'object':
            # 检查是否应该是数字
            numeric = pd.to_numeric(df[col], errors='coerce')
            if numeric.notna().sum() > len(df) * 0.8:
                issues.append(f"列 '{col}' 可能应该是数字类型")

    if issues:
        print("\n数据验证发现问题：")
        for issue in issues:
            print(f"  ⚠️  {issue}")
    else:
        print("\n✓ 数据验证通过")

    return df

def clean_excel(input_file, output_file):
    """完整的清洗流程"""
    print(f"\n{'='*50}")
    print(f"Excel数据清洗")
    print(f"{'='*50}")
    print(f"输入：{input_file}")
    print(f"输出：{output_file}")
    
    # 1. 读取
    df = load_excel(input_file)
    if df is None:
        return False
    
    print(f"\n原始数据：{df.shape[0]}行 × {df.shape[1]}列")
    
    # 2. 删除空行
    df = remove_empty_rows(df)
    
    # 3. 去重
    df = remove_duplicates(df)
    
    # 4. 标准化列名
    df = standardize_columns(df)
    
    # 5. 统一文本格式
    df = normalize_text(df)
    
    # 6. 数据验证
    df = validate_data(df)
    
    # 7. 保存
    print(f"\n清洗后数据：{df.shape[0]}行 × {df.shape[1]}列")
    
    try:
        output_path = Path(output_file)
        output_path.parent.mkdir(parents=True, exist_ok=True)
        
        df.to_excel(output_file, index=False)
        print(f"\n✓ 已保存：{output_file}")
        print(f"  文件大小：{output_path.stat().st_size} 字节")
        return True
        
    except Exception as e:
        print(f"\n保存失败：{e}")
        return False

def batch_clean(input_dir, output_dir):
    """批量清洗Excel文件"""
    input_path = Path(input_dir)
    
    if not input_path.exists():
        print(f"错误：目录不存在 - {input_dir}")
        return
    
    excel_files = list(input_path.glob("*.xlsx")) + list(input_path.glob("*.xls"))
    
    if not excel_files:
        print(f"未找到Excel文件：{input_dir}")
        return
    
    print(f"\n找到 {len(excel_files)} 个Excel文件")
    
    output_path = Path(output_dir)
    output_path.mkdir(parents=True, exist_ok=True)
    
    success_count = 0
    for excel_file in excel_files:
        output_file = output_path / f"cleaned_{excel_file.name}"
        if clean_excel(excel_file, output_file):
            success_count += 1
        print()
    
    print(f"{'='*50}")
    print(f"批量清洗完成！")
    print(f"成功：{success_count}/{len(excel_files)}")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("用法：")
        print("  单个文件：python excel_cleaner.py input.xlsx output.xlsx")
        print("  批量处理：python excel_cleaner.py input_dir/ output_dir/")
        sys.exit(1)
    
    input_path = sys.argv[1]
    
    if len(sys.argv) >= 3:
        output_path = sys.argv[2]
    else:
        if Path(input_path).is_dir():
            output_path = "cleaned_excel"
        else:
            output_path = f"cleaned_{Path(input_path).stem}.xlsx"
    
    if Path(input_path).is_dir():
        batch_clean(input_path, output_path)
    else:
        clean_excel(input_path, output_path)
