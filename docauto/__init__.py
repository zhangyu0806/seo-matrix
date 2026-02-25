#!/usr/bin/env python3
"""
企业文档自动化工具 - 统一CLI
功能：PDF→Excel、数据清洗、模板生成、OFD发票处理
"""

import argparse
import sys
from pathlib import Path
from docauto.pdf_to_excel import PDFInvoiceProcessor
from docauto.excel_cleaner import ExcelCleaner
from docauto.template_generator import WordTemplateGenerator


def cmd_pdf_to_excel(args):
    """PDF转Excel命令"""
    print("=" * 60)
    print("PDF发票处理 → Excel")
    print("=" * 60)
    
    processor = PDFInvoiceProcessor(use_ocr=args.ocr)
    
    input_path = Path(args.input)
    
    if input_path.is_file():
        # 单文件处理
        processor.process_invoice(str(input_path), args.output)
    
    elif input_path.is_dir():
        # 批量处理
        processor.batch_process(str(input_path), args.output)
    
    else:
        print(f"❌ 输入路径不存在: {args.input}")
        sys.exit(1)


def cmd_excel_clean(args):
    """Excel清洗命令"""
    print("=" * 60)
    print("Excel数据清洗")
    print("=" * 60)
    
    cleaner = ExcelCleaner()
    
    # 加载数据
    df = cleaner.load_excel(args.input, args.sheet)
    
    if df is None:
        sys.exit(1)
    
    # 执行清洗
    df_cleaned = cleaner.apply_all_cleaning(
        df,
        remove_dup=not args.no_dup,
        remove_empty=not args.no_empty,
        standardize_date=not args.no_date,
        standardize_phone=not args.no_phone
    )
    
    # 保存结果
    if args.output:
        output_path = args.output
    else:
        input_path = Path(args.input)
        output_path = input_path.parent / f"{input_path.stem}_cleaned{input_path.suffix}"
    
    cleaner.save_excel(df_cleaned, str(output_path))


def cmd_template_generate(args):
    """模板生成命令"""
    print("=" * 60)
    print("Word模板自动填充")
    print("=" * 60)
    
    # 创建示例模板
    if args.create_sample:
        from docauto.template_generator import create_sample_template
        create_sample_template(args.template)
        return
    
    # 初始化生成器
    try:
        generator = WordTemplateGenerator(args.template)
    except Exception as e:
        print(f"❌ {e}")
        sys.exit(1)
    
    # 显示模板变量
    variables = generator.preview_template_variables()
    print(f"\n模板变量: {', '.join(variables)}\n")
    
    # 生成文档
    if args.data:
        data_path = Path(args.data)
        
        if data_path.suffix == '.json':
            # 从JSON加载数据
            import json
            with open(data_path, 'r', encoding='utf-8') as f:
                data = json.load(f)
            
            if isinstance(data, list):
                # 批量生成
                generator.batch_generate(data, args.output, args.pattern)
            else:
                # 单个文档
                generator.generate_document(data, args.output)
        
        elif data_path.suffix in ['.xlsx', '.xls']:
            # 从Excel加载数据
            generator.generate_from_excel(
                args.data, 
                args.sheet, 
                args.output, 
                args.pattern
            )
    
    else:
        print("⚠️  请提供数据文件（-d/--data）")
        print("提示：使用 --create-sample 创建示例模板")


def main():
    """主入口"""
    parser = argparse.ArgumentParser(
        description='企业文档自动化工具',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
示例用法:
  # PDF转Excel
  %(prog)s pdf-to-excel 发票.pdf -o 发票.xlsx
  %(prog)s pdf-to-excel ./发票文件夹/ -o ./输出/
  
  # Excel数据清洗
  %(prog)s excel-clean data.xlsx -o data_cleaned.xlsx
  %(prog)s excel-clean data.xlsx --no-dup --no-date
  
  # Word模板生成
  %(prog)s template 合同模板.docx -d 数据.xlsx -o ./生成合同/
  %(prog)s template --create-sample 示例模板.docx

更多信息请访问: https://github.com/zhangyu0806/docauto
        """
    )
    
    subparsers = parser.add_subparsers(dest='command', help='可用命令')
    
    # ===== PDF转Excel =====
    pdf_parser = subparsers.add_parser(
        'pdf-to-excel', 
        help='PDF发票批量处理，提取表格到Excel',
        description='从PDF文件中提取表格数据并导出到Excel'
    )
    pdf_parser.add_argument('input', help='输入PDF文件或目录')
    pdf_parser.add_argument('-o', '--output', help='输出Excel文件或目录')
    pdf_parser.add_argument('--ocr', action='store_true', 
                           help='启用OCR（针对扫描版PDF）')
    pdf_parser.set_defaults(func=cmd_pdf_to_excel)
    
    # ===== Excel清洗 =====
    clean_parser = subparsers.add_parser(
        'excel-clean',
        help='Excel数据清洗（去重、格式统一）',
        description='清洗Excel数据：去重、删除空行、标准化日期和电话格式'
    )
    clean_parser.add_argument('input', help='输入Excel文件')
    clean_parser.add_argument('-o', '--output', help='输出Excel文件')
    clean_parser.add_argument('--sheet', help='指定工作表名称')
    clean_parser.add_argument('--no-dup', action='store_false', 
                             help='不去除重复行')
    clean_parser.add_argument('--no-empty', action='store_false', 
                             help='不删除空值过多的行')
    clean_parser.add_argument('--no-date', action='store_false', 
                             help='不标准化日期格式')
    clean_parser.add_argument('--no-phone', action='store_false', 
                             help='不标准化电话号码')
    clean_parser.set_defaults(func=cmd_excel_clean)
    
    # ===== 模板生成 =====
    template_parser = subparsers.add_parser(
        'template',
        help='Word模板自动填充',
        description='基于Word模板批量生成文档'
    )
    template_parser.add_argument('template', help='Word模板文件路径')
    template_parser.add_argument('-d', '--data', 
                                help='数据文件（JSON或Excel）')
    template_parser.add_argument('-o', '--output', help='输出目录或文件路径')
    template_parser.add_argument('--sheet', help='Excel工作表名称')
    template_parser.add_argument('--pattern', default='{序号}_{名称}.docx',
                                help='批量生成文件命名模式')
    template_parser.add_argument('--create-sample', action='store_true',
                                help='创建示例模板')
    template_parser.set_defaults(func=cmd_template_generate)
    
    # 解析参数
    args = parser.parse_args()
    
    # 如果没有指定命令，显示帮助
    if not args.command:
        parser.print_help()
        sys.exit(1)
    
    # 执行命令
    try:
        args.func(args)
    except KeyboardInterrupt:
        print("\n\n操作已取消")
        sys.exit(0)
    except Exception as e:
        print(f"\n❌ 错误: {e}")
        sys.exit(1)


if __name__ == '__main__':
    main()
