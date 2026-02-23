#!/usr/bin/env python3
"""
OFD发票处理工具
支持OFD格式（国产PDF替代格式）的发票数据提取
"""

import sys
from pathlib import Path

try:
    from easyofd import OFD
    HAS_OFD = True
except ImportError:
    HAS_OFD = False

import pandas as pd


def extract_ofd_text(ofd_path):
    """从OFD文件提取文本内容"""
    if not HAS_OFD:
        print("❌ 需要安装easyofd: pip install easyofd")
        return None

    ofd_path = Path(ofd_path)
    if not ofd_path.exists():
        print(f"❌ 文件不存在: {ofd_path}")
        return None

    try:
        ofd = OFD()
        ofd.read(str(ofd_path))
        text_data = ofd.to_text()
        ofd.close()
        return text_data
    except Exception as e:
        print(f"❌ OFD解析失败: {e}")
        return None


def extract_ofd_to_pdf(ofd_path, pdf_output):
    """将OFD转换为PDF（然后可以用pdfplumber处理）"""
    if not HAS_OFD:
        print("❌ 需要安装easyofd: pip install easyofd")
        return False

    try:
        ofd = OFD()
        ofd.read(str(ofd_path))
        ofd.to_pdf(str(pdf_output))
        ofd.close()
        print(f"✅ OFD→PDF: {pdf_output}")
        return True
    except Exception as e:
        print(f"❌ OFD转PDF失败: {e}")
        return False


def extract_invoice_fields(text_data):
    """从OFD文本中提取发票关键字段"""
    import re

    fields = {}

    if not text_data:
        return fields

    # 合并所有页面文本
    all_text = ""
    if isinstance(text_data, list):
        for page in text_data:
            if isinstance(page, list):
                all_text += " ".join(str(item) for item in page) + "\n"
            else:
                all_text += str(page) + "\n"
    else:
        all_text = str(text_data)

    # 提取发票号码
    inv_no = re.search(r'发票号码[：:]\s*(\d+)', all_text)
    if inv_no:
        fields['发票号码'] = inv_no.group(1)

    # 提取发票代码
    inv_code = re.search(r'发票代码[：:]\s*(\d+)', all_text)
    if inv_code:
        fields['发票代码'] = inv_code.group(1)

    # 提取金额
    amount = re.search(r'合计金额[：:]\s*[¥￥]?([\d,.]+)', all_text)
    if amount:
        fields['合计金额'] = amount.group(1)

    # 提取税额
    tax = re.search(r'合计税额[：:]\s*[¥￥]?([\d,.]+)', all_text)
    if tax:
        fields['合计税额'] = tax.group(1)

    # 提取价税合计
    total = re.search(r'价税合计[（(]大写[）)][：:]\s*(.+?)(?:\s|$)', all_text)
    if total:
        fields['价税合计'] = total.group(1)

    # 提取购买方
    buyer = re.search(r'购买方[：:]\s*(.+?)(?:\s|$)', all_text)
    if not buyer:
        buyer = re.search(r'名\s*称[：:]\s*(.+?)(?:\s|$)', all_text)
    if buyer:
        fields['购买方'] = buyer.group(1)

    # 提取开票日期
    date = re.search(r'开票日期[：:]\s*(\d{4}年\d{1,2}月\d{1,2}日)', all_text)
    if date:
        fields['开票日期'] = date.group(1)

    return fields


def batch_process_ofd(input_dir, output_excel):
    """批量处理OFD发票，提取关键信息到Excel"""
    input_path = Path(input_dir)
    ofd_files = list(input_path.glob("*.ofd"))

    if not ofd_files:
        print(f"⚠️ 未找到OFD文件: {input_dir}")
        return

    print(f"📦 找到 {len(ofd_files)} 个OFD文件\n")

    results = []
    for ofd_file in ofd_files:
        print(f"处理: {ofd_file.name}")
        text_data = extract_ofd_text(ofd_file)
        if text_data:
            fields = extract_invoice_fields(text_data)
            fields['文件名'] = ofd_file.name
            results.append(fields)
            print(f"  ✅ 提取 {len(fields)-1} 个字段")
        else:
            print(f"  ❌ 提取失败")

    if results:
        df = pd.DataFrame(results)
        # 调整列顺序
        cols = ['文件名', '发票号码', '发票代码', '购买方', '开票日期', '合计金额', '合计税额', '价税合计']
        existing_cols = [c for c in cols if c in df.columns]
        other_cols = [c for c in df.columns if c not in cols]
        df = df[existing_cols + other_cols]

        df.to_excel(output_excel, index=False)
        print(f"\n✅ 已保存: {output_excel} ({len(results)}条记录)")
    else:
        print("\n❌ 未提取到任何数据")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("OFD发票处理工具")
        print("用法:")
        print("  提取文本:  python ofd_processor.py text input.ofd")
        print("  转换PDF:   python ofd_processor.py topdf input.ofd output.pdf")
        print("  批量提取:  python ofd_processor.py batch input_dir/ output.xlsx")
        sys.exit(1)

    cmd = sys.argv[1]

    if cmd == "text" and len(sys.argv) >= 3:
        text = extract_ofd_text(sys.argv[2])
        if text:
            print(text)
    elif cmd == "topdf" and len(sys.argv) >= 4:
        extract_ofd_to_pdf(sys.argv[2], sys.argv[3])
    elif cmd == "batch" and len(sys.argv) >= 4:
        batch_process_ofd(sys.argv[2], sys.argv[3])
    else:
        print("参数错误，请查看用法")
