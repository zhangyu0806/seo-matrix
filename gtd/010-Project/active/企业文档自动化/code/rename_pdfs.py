#!/usr/bin/env python3
"""
PDF批量重命名工具
根据发票号码、日期等信息批量重命名PDF文件
"""

import re
from pathlib import Path
import sys

def extract_invoice_info(pdf_path):
    """
    从PDF文件名或内容中提取发票信息

    Args:
        pdf_path: PDF文件路径

    Returns:
        dict: {'invoice_no': '号码', 'date': '日期', 'amount': '金额'}
    """
    filename = pdf_path.name

    # 尝试从文件名提取信息
    # 格式示例：invoice_SZ202601150001.pdf

    patterns = [
        # 发票号码模式
        r'(?:invoice)?[-_]?([A-Z]{2}\d{12})',
        r'(?:invoice)?[-_]?(\d{10,})',
        # 日期模式
        r'(\d{4})[-_]?(\d{2})[-_]?(\d{2})',
        # 金额模式
        r'[-_](\d+\.?\d*)',
    ]

    info = {
        'invoice_no': None,
        'date': None,
        'amount': None,
    }

    # 提取发票号码
    match = re.search(patterns[0], filename, re.IGNORECASE)
    if match:
        info['invoice_no'] = match.group(1)
    else:
        match = re.search(patterns[1], filename)
        if match:
            info['invoice_no'] = match.group(1)

    # 提取日期
    match = re.search(patterns[2], filename)
    if match:
        year, month, day = match.groups()
        info['date'] = f"{year}-{month}-{day}"

    # 如果没有从文件名提取到，尝试从PDF内容提取
    if not info['invoice_no'] or not info['date']:
        try:
            import pdfplumber
            with pdfplumber.open(pdf_path) as pdf:
                text = ""
                for page in pdf.pages[:3]:  # 只读前3页
                    text += page.extract_text() or ""

                # 发票号码（中文发票）
                match = re.search(r'发票号码[:：]\s*(\d+)', text)
                if match:
                    info['invoice_no'] = match.group(1)

                # 发票日期
                match = re.search(r'开票日期[:：]\s*(\d{4})[年/-](\d{1,2})[月/-](\d{1,2})', text)
                if match:
                    year, month, day = match.groups()
                    info['date'] = f"{year}-{month.zfill(2)}-{day.zfill(2)}"

                # 金额
                match = re.search(r'[价金][税额合计][:：]\s*¥?\s*([\d,]+\.?\d*)', text)
                if match:
                    info['amount'] = match.group(1).replace(',', '')

        except ImportError:
            pass
        except Exception as e:
            print(f"⚠️  读取PDF内容失败: {e}")

    return info

def generate_new_name(old_path, info, pattern="{date}_{invoice_no}.pdf"):
    """
    根据提取的信息生成新文件名

    Args:
        old_path: 原文件路径
        info: 发票信息字典
        pattern: 命名模式

    Returns:
        str: 新文件名
    """
    # 如果没有提取到信息，保留原文件名
    if not any(info.values()):
        return old_path.name

    # 生成新文件名
    try:
        new_name = pattern.format(**info)
        # 清理文件名中的非法字符
        new_name = re.sub(r'[<>:"/\\|?*]', '_', new_name)
        return new_name
    except KeyError as e:
        print(f"⚠️  命名模式中的变量不存在: {e}")
        return old_path.name

def rename_pdfs(input_dir, output_dir=None, dry_run=False, pattern="{date}_{invoice_no}.pdf"):
    """
    批量重命名PDF文件

    Args:
        input_dir: 输入目录
        output_dir: 输出目录（None则覆盖原文件）
        dry_run: 预览模式（不实际重命名）
        pattern: 命名模式
    """
    input_path = Path(input_dir)
    if not input_path.exists():
        print(f"❌ 输入目录不存在: {input_dir}")
        return False

    output_path = Path(output_dir) if output_dir else input_path
    if output_dir:
        output_path.mkdir(parents=True, exist_ok=True)

    # 查找所有PDF文件
    pdf_files = list(input_path.glob("*.pdf")) + list(input_path.glob("*.PDF"))

    if not pdf_files:
        print(f"❌ 在 {input_dir} 中未找到PDF文件")
        return False

    print(f"📂 找到 {len(pdf_files)} 个PDF文件")
    print("=" * 60)

    renamed = 0
    skipped = 0
    errors = 0

    for i, pdf_file in enumerate(pdf_files, 1):
        print(f"\n[{i}/{len(pdf_files)}] {pdf_file.name}")

        # 提取信息
        info = extract_invoice_info(pdf_file)
        print(f"   提取信息: {info}")

        # 生成新文件名
        new_name = generate_new_name(pdf_file, info, pattern)
        new_path = output_path / new_name

        # 检查是否需要重命名
        if new_name == pdf_file.name:
            print(f"   ⏭️  跳过（文件名未变化）")
            skipped += 1
            continue

        # 检查目标文件是否已存在
        if new_path.exists() and new_path != pdf_file:
            print(f"   ⚠️  目标文件已存在: {new_name}")
            # 添加序号
            base, ext = new_name.rsplit('.', 1)
            counter = 1
            while new_path.exists():
                new_name = f"{base}_{counter}.{ext}"
                new_path = output_path / new_name
                counter += 1
            print(f"   📝 使用新文件名: {new_name}")

        if dry_run:
            print(f"   👀 预览: {pdf_file.name} → {new_name}")
        else:
            try:
                pdf_file.rename(new_path)
                print(f"   ✅ 已重命名: {new_name}")
                renamed += 1
            except Exception as e:
                print(f"   ❌ 重命名失败: {e}")
                errors += 1

    print("\n" + "=" * 60)
    print(f"📊 处理完成！")
    print(f"   重命名: {renamed} 个")
    print(f"   跳过: {skipped} 个")
    print(f"   错误: {errors} 个")

    if dry_run:
        print(f"\n💡 这是预览模式，未实际重命名文件")
        print(f"   使用 --execute 参数执行实际重命名")

    return True


def main():
    import argparse

    parser = argparse.ArgumentParser(
        description="PDF批量重命名工具",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
示例:
  # 预览重命名
  python3 rename_pdfs.py invoices/ --dry-run

  # 执行重命名（覆盖原文件）
  python3 rename_pdfs.py invoices/ --execute

  # 重命名到新目录
  python3 rename_pdfs.py invoices/ output/ --execute

  # 自定义命名模式
  python3 rename_pdfs.py invoices/ --pattern "{invoice_no}_{date}.pdf" --execute
        """
    )

    parser.add_argument("input_dir", help="输入目录（包含PDF文件）")
    parser.add_argument("output_dir", nargs="?", help="输出目录（可选，默认覆盖原文件）")
    parser.add_argument("--dry-run", action="store_true", help="预览模式（不实际重命名）")
    parser.add_argument("--execute", action="store_true", help="执行模式（实际重命名）")
    parser.add_argument("--pattern", default="{date}_{invoice_no}.pdf",
                       help="命名模式（默认：{date}_{invoice_no}.pdf）")

    args = parser.parse_args()

    # 默认使用预览模式
    dry_run = not args.execute

    success = rename_pdfs(
        args.input_dir,
        args.output_dir,
        dry_run=dry_run,
        pattern=args.pattern
    )

    sys.exit(0 if success else 1)


if __name__ == "__main__":
    main()
