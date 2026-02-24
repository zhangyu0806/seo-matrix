#!/usr/bin/env python3
"""
合并多个Excel文件到一个文件
用于财务月度报表处理案例
"""

import pandas as pd
from pathlib import Path
import sys

def merge_excel_files(input_dir, output_file):
    """
    合并输入目录中的所有Excel文件到一个文件

    Args:
        input_dir: 包含Excel文件的目录
        output_file: 输出合并后的Excel文件路径
    """
    input_path = Path(input_dir)
    output_path = Path(output_file)

    if not input_path.exists():
        print(f"❌ 输入目录不存在: {input_dir}")
        return False

    # 查找所有Excel文件
    excel_files = list(input_path.glob("*.xlsx")) + list(input_path.glob("*.xls"))

    if not excel_files:
        print(f"❌ 在 {input_dir} 中未找到Excel文件")
        return False

    print(f"📂 找到 {len(excel_files)} 个Excel文件")
    print("=" * 50)

    all_data = []
    for i, file in enumerate(excel_files, 1):
        try:
            df = pd.read_excel(file)
            # 添加来源文件列
            df['来源文件'] = file.name
            all_data.append(df)
            print(f"✓ [{i}/{len(excel_files)}] {file.name}: {len(df)}行")
        except Exception as e:
            print(f"❌ [{i}/{len(excel_files)}] {file.name}: {e}")

    if not all_data:
        print("❌ 没有成功读取任何数据")
        return False

    # 合并所有数据
    merged_df = pd.concat(all_data, ignore_index=True)

    # 保存合并后的数据
    output_path.parent.mkdir(parents=True, exist_ok=True)
    merged_df.to_excel(output_path, index=False)

    print("=" * 50)
    print(f"✅ 合并完成！")
    print(f"   总行数: {len(merged_df)}")
    print(f"   总列数: {len(merged_df.columns)}")
    print(f"   输出文件: {output_path}")
    print(f"   文件大小: {output_path.stat().st_size:,} 字节")

    return True


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("用法: python3 merge_excel.py <输入目录> [输出文件]")
        print("示例: python3 merge_excel.py step1_extracted/ step2_merged.xlsx")
        sys.exit(1)

    input_dir = sys.argv[1]
    output_file = sys.argv[2] if len(sys.argv) > 2 else "merged.xlsx"

    success = merge_excel_files(input_dir, output_file)
    sys.exit(0 if success else 1)
