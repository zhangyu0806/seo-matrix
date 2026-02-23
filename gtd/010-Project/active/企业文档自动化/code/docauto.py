#!/usr/bin/env python3
"""
docauto - 企业文档自动化统一CLI工具

用法:
  docauto pdf2excel <input> [output]        PDF表格提取到Excel
  docauto clean <input> [output]            Excel数据清洗
  docauto wordgen <template> <data> [dir]   Word模板批量生成
  docauto serve [--port 8080]               启动Web API服务
  docauto info                              显示版本和依赖信息
"""

import argparse
import sys
from pathlib import Path

VERSION = "1.0.0"

def cmd_pdf2excel(args):
    """PDF表格提取到Excel"""
    from pdf_to_excel_v2 import process_single_invoice, batch_process_invoices

    input_path = Path(args.input)
    if not input_path.exists():
        print(f"❌ 文件不存在: {args.input}")
        sys.exit(1)

    if input_path.is_dir():
        output = args.output or "output_excel"
        batch_process_invoices(str(input_path), output)
    else:
        output = args.output or f"{input_path.stem}.xlsx"
        process_single_invoice(str(input_path), output)


def cmd_clean(args):
    """Excel数据清洗"""
    from excel_cleaner import clean_excel, batch_clean

    input_path = Path(args.input)
    if not input_path.exists():
        print(f"❌ 文件不存在: {args.input}")
        sys.exit(1)

    if input_path.is_dir():
        output = args.output or "cleaned_excel"
        batch_clean(str(input_path), output)
    else:
        output = args.output or f"cleaned_{input_path.name}"
        clean_excel(str(input_path), output)


def cmd_wordgen(args):
    """Word模板批量生成"""
    from word_generator import batch_generate

    if not Path(args.template).exists():
        print(f"❌ 模板不存在: {args.template}")
        sys.exit(1)
    if not Path(args.data).exists():
        print(f"❌ 数据文件不存在: {args.data}")
        sys.exit(1)

    output_dir = args.output or "generated_docs"
    batch_generate(args.template, args.data, output_dir)


def cmd_serve(args):
    """启动Web API服务"""
    try:
        from api_server import create_app
        import uvicorn
    except ImportError:
        print("❌ 需要安装: pip install fastapi uvicorn python-multipart")
        sys.exit(1)

    app = create_app()
    port = args.port or 8080
    print(f"🚀 启动API服务: http://0.0.0.0:{port}")
    print(f"📖 API文档: http://0.0.0.0:{port}/docs")
    uvicorn.run(app, host="0.0.0.0", port=port)


def cmd_ofd(args):
    """OFD发票处理"""
    from ofd_processor import batch_process_ofd, extract_ofd_text, extract_ofd_to_pdf

    input_path = Path(args.input)
    if not input_path.exists():
        print(f"❌ 文件/目录不存在: {args.input}")
        sys.exit(1)

    if input_path.is_dir():
        output = args.output or "ofd_output.xlsx"
        batch_process_ofd(str(input_path), output)
    elif args.topdf:
        output = args.output or f"{input_path.stem}.pdf"
        extract_ofd_to_pdf(str(input_path), output)
    else:
        text = extract_ofd_text(str(input_path))
        if text:
            print(text)


def cmd_info(args):
    """显示版本和依赖信息"""
    print(f"docauto v{VERSION} - 企业文档自动化工具")
    print()

    deps = {
        "pdfplumber": "PDF表格提取",
        "pandas": "数据处理",
        "openpyxl": "Excel读写",
        "docxtpl": "Word模板",
        "easyofd": "OFD格式支持",
        "fastapi": "Web API (可选)",
        "uvicorn": "ASGI服务器 (可选)",
    }

    for pkg, desc in deps.items():
        try:
            mod = __import__(pkg)
            ver = getattr(mod, "__version__", "?")
            print(f"  ✅ {pkg} {ver} - {desc}")
        except ImportError:
            print(f"  ❌ {pkg} - {desc} (未安装)")


def main():
    parser = argparse.ArgumentParser(
        prog="docauto",
        description="企业文档自动化工具 - PDF转Excel、数据清洗、Word模板生成",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
示例:
  docauto pdf2excel invoice.pdf                    # 单个PDF转Excel
  docauto pdf2excel invoices/ output/              # 批量处理目录
  docauto clean data.xlsx                          # 清洗Excel
  docauto wordgen template.docx data.json out/     # 批量生成Word
  docauto serve --port 8080                        # 启动API服务
  docauto info                                     # 查看依赖状态
        """,
    )
    subparsers = parser.add_subparsers(dest="command", help="可用命令")

    # pdf2excel
    p_pdf = subparsers.add_parser("pdf2excel", help="PDF表格提取到Excel")
    p_pdf.add_argument("input", help="PDF文件或目录")
    p_pdf.add_argument("output", nargs="?", help="输出文件或目录")

    # clean
    p_clean = subparsers.add_parser("clean", help="Excel数据清洗")
    p_clean.add_argument("input", help="Excel文件或目录")
    p_clean.add_argument("output", nargs="?", help="输出文件或目录")

    # wordgen
    p_word = subparsers.add_parser("wordgen", help="Word模板批量生成")
    p_word.add_argument("template", help="Word模板文件(.docx)")
    p_word.add_argument("data", help="数据文件(.json或.xlsx)")
    p_word.add_argument("output", nargs="?", help="输出目录")

    # serve
    p_serve = subparsers.add_parser("serve", help="启动Web API服务")
    p_serve.add_argument("--port", type=int, default=8080, help="端口号(默认8080)")

    # ofd
    p_ofd = subparsers.add_parser("ofd", help="OFD发票处理")
    p_ofd.add_argument("input", help="OFD文件或目录")
    p_ofd.add_argument("output", nargs="?", help="输出文件")
    p_ofd.add_argument("--topdf", action="store_true", help="转换为PDF")

    # info
    subparsers.add_parser("info", help="显示版本和依赖信息")

    args = parser.parse_args()

    if not args.command:
        parser.print_help()
        sys.exit(0)

    commands = {
        "pdf2excel": cmd_pdf2excel,
        "clean": cmd_clean,
        "wordgen": cmd_wordgen,
        "serve": cmd_serve,
        "ofd": cmd_ofd,
        "info": cmd_info,
    }

    commands[args.command](args)


if __name__ == "__main__":
    main()
