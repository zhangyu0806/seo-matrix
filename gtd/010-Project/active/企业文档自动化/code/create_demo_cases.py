#!/usr/bin/env python3
"""
创建3个真实演示案例：发票、合同、报表
生成样本PDF + 处理后的Excel，用于客户演示
"""

import json
from pathlib import Path
from datetime import datetime, timedelta
import random

# ── 案例1：增值税发票批量处理 ──────────────────────────

def create_invoice_pdf(output_dir: Path, count: int = 5):
    """创建模拟增值税发票PDF（使用reportlab生成带表格的PDF）"""
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.units import mm
    from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont

    output_dir.mkdir(parents=True, exist_ok=True)

    # 尝试注册中文字体
    font_name = 'Helvetica'
    try:
        for fp in ['/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',
                    '/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc',
                    '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc']:
            if Path(fp).exists():
                pdfmetrics.registerFont(TTFont('Chinese', fp))
                font_name = 'Chinese'
                break
    except Exception:
        pass

    items_pool = [
        ("Office Supplies / Pen", "box", 12.50, 100),
        ("A4 Paper 80g", "ream", 28.00, 50),
        ("Printer Toner HP", "unit", 380.00, 5),
        ("USB Flash Drive 64GB", "unit", 45.00, 20),
        ("Notebook A5", "unit", 8.50, 200),
        ("Stapler", "unit", 25.00, 10),
        ("Folder A4", "pack", 15.00, 30),
        ("Whiteboard Marker", "box", 18.00, 15),
        ("Mouse Pad", "unit", 12.00, 50),
        ("Cable USB-C", "unit", 35.00, 25),
    ]

    companies = [
        "Shenzhen Tech Co., Ltd.",
        "Guangzhou Trading Corp.",
        "Beijing Innovation Inc.",
        "Shanghai Digital Ltd.",
        "Hangzhou Cloud Services",
    ]

    generated = []
    for i in range(count):
        inv_date = datetime(2026, 1, 1) + timedelta(days=random.randint(0, 50))
        inv_no = f"SZ{inv_date.strftime('%Y%m%d')}{i+1:04d}"
        company = companies[i % len(companies)]

        # 随机选3-6个商品
        selected = random.sample(items_pool, random.randint(3, 6))

        pdf_path = output_dir / f"invoice_{inv_no}.pdf"
        doc = SimpleDocTemplate(str(pdf_path), pagesize=A4,
                                topMargin=20*mm, bottomMargin=20*mm)

        styles = getSampleStyleSheet()
        elements = []

        # 标题
        elements.append(Paragraph(f"Invoice #{inv_no}", styles['Title']))
        elements.append(Spacer(1, 5*mm))
        elements.append(Paragraph(f"Date: {inv_date.strftime('%Y-%m-%d')}", styles['Normal']))
        elements.append(Paragraph(f"Buyer: {company}", styles['Normal']))
        elements.append(Spacer(1, 8*mm))

        # 表格数据
        table_data = [["No.", "Item", "Unit", "Price", "Qty", "Amount"]]
        total = 0
        for j, (name, unit, price, qty) in enumerate(selected, 1):
            actual_qty = random.randint(1, qty)
            amount = round(price * actual_qty, 2)
            total += amount
            table_data.append([str(j), name, unit, f"{price:.2f}", str(actual_qty), f"{amount:.2f}"])

        tax = round(total * 0.13, 2)
        table_data.append(["", "", "", "", "Subtotal", f"{total:.2f}"])
        table_data.append(["", "", "", "", "Tax(13%)", f"{tax:.2f}"])
        table_data.append(["", "", "", "", "Total", f"{total + tax:.2f}"])

        t = Table(table_data, colWidths=[30, 160, 50, 60, 50, 80])
        t.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#4472C4')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTSIZE', (0, 0), (-1, -1), 9),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
            ('ALIGN', (3, 1), (-1, -1), 'RIGHT'),
            ('BACKGROUND', (0, -3), (-1, -1), colors.HexColor('#D9E2F3')),
            ('FONTSIZE', (0, -1), (-1, -1), 10),
        ]))
        elements.append(t)

        doc.build(elements)
        generated.append({
            "file": pdf_path.name,
            "invoice_no": inv_no,
            "company": company,
            "date": inv_date.strftime('%Y-%m-%d'),
            "items": len(selected),
            "total": round(total + tax, 2),
        })
        print(f"  Created: {pdf_path.name} ({len(selected)} items, total: {total+tax:.2f})")

    return generated


# ── 案例2：财务报表数据清洗 ──────────────────────────

def create_messy_excel(output_dir: Path):
    """创建一个'脏'的Excel文件用于演示清洗功能"""
    import pandas as pd

    output_dir.mkdir(parents=True, exist_ok=True)

    # 模拟真实的脏数据
    data = {
        "  Company Name  ": [
            "  Shenzhen Tech Co.  ", "Guangzhou Trading", "Shenzhen Tech Co.",
            "Beijing Innovation", "  Shanghai Digital  ", "Guangzhou Trading",
            "Hangzhou Cloud", None, "Beijing Innovation", "  Shenzhen Tech Co.  ",
            "Shanghai Digital", "Hangzhou Cloud", None, "Guangzhou Trading",
            "Shenzhen Tech Co.", "Beijing Innovation", "Shanghai Digital",
            "Hangzhou Cloud", "Shenzhen Tech Co.", "Guangzhou Trading",
        ],
        "Amount ": [
            15000, 23000, 15000, 8500, 42000, 23000,
            31000, None, 8500, 15000, 42000, 31000,
            None, 23000, 18000, 9200, 45000, 33000,
            16000, 24000,
        ],
        " Date": [
            "2026-01-05", "2026/01/08", "2026-01-05", "2026.01.12",
            "2026-01-15", "2026/01/08", "2026-01-20", None,
            "2026.01.12", "2026-01-25", "2026-01-28", "2026-02-01",
            None, "2026-02-05", "2026-02-08", "2026-02-10",
            "2026-02-12", "2026-02-15", "2026-02-18", "2026-02-20",
        ],
        "Category": [
            "Office", "  Logistics  ", "Office", "IT Services",
            "Marketing", "Logistics", "  Consulting  ", None,
            "IT Services", "Office", "Marketing", "Consulting",
            None, "Logistics", "Office", "IT Services",
            "Marketing", "Consulting", "Office", "  Logistics  ",
        ],
        "Status": [
            "Paid", "Pending", "Paid", "Paid",
            "  Pending  ", "Pending", "Paid", None,
            "Paid", "Pending", "Paid", "  Pending  ",
            None, "Paid", "Pending", "Paid",
            "Pending", "Paid", "Pending", "Paid",
        ],
    }

    df = pd.DataFrame(data)
    output_path = output_dir / "messy_financial_data.xlsx"
    df.to_excel(output_path, index=False)
    print(f"  Created: {output_path.name}")
    print(f"    Rows: {len(df)}, Duplicates: ~4, Empty rows: 2, Messy formatting: yes")
    return output_path


# ── 案例3：合同模板批量生成 ──────────────────────────

def create_contract_template_and_data(output_dir: Path):
    """创建合同模板和批量数据"""
    from docxtpl import DocxTemplate
    from docx import Document

    output_dir.mkdir(parents=True, exist_ok=True)

    # 创建合同模板
    doc = Document()

    # 标题
    title = doc.add_heading('Service Agreement', 0)

    doc.add_paragraph(f'Agreement No.: {{{{agreement_no}}}}')
    doc.add_paragraph(f'Date: {{{{date}}}}')
    doc.add_paragraph('')

    doc.add_heading('Parties', level=1)
    doc.add_paragraph('Party A (Client): {{company_name}}')
    doc.add_paragraph('Contact: {{contact_person}}')
    doc.add_paragraph('Phone: {{phone}}')
    doc.add_paragraph('Email: {{email}}')
    doc.add_paragraph('')
    doc.add_paragraph('Party B (Service Provider): DocAuto Technology Co., Ltd.')
    doc.add_paragraph('')

    doc.add_heading('Service Scope', level=1)
    doc.add_paragraph('Party B shall provide the following document automation services to Party A:')
    doc.add_paragraph('1. {{service_type}}')
    doc.add_paragraph('2. Estimated volume: {{volume}} documents/month')
    doc.add_paragraph('3. Service period: {{period}}')
    doc.add_paragraph('')

    doc.add_heading('Pricing', level=1)
    doc.add_paragraph('Service fee: {{price}} CNY/month')
    doc.add_paragraph('Payment method: Monthly bank transfer')
    doc.add_paragraph('')

    doc.add_heading('Signatures', level=1)
    doc.add_paragraph('Party A (signature): _______________')
    doc.add_paragraph('Party B (signature): _______________')

    template_path = output_dir / "contract_template.docx"
    doc.save(template_path)
    print(f"  Created template: {template_path.name}")

    # 创建批量数据
    clients = [
        {
            "agreement_no": "DA-2026-001",
            "date": "2026-02-23",
            "company_name": "Shenzhen Accounting Firm",
            "contact_person": "Zhang Wei",
            "phone": "[phone_number]",
            "email": "[email]",
            "service_type": "Invoice PDF batch processing (PDF to Excel)",
            "volume": "500",
            "period": "2026.03 - 2026.08 (6 months)",
            "price": "2,000",
        },
        {
            "agreement_no": "DA-2026-002",
            "date": "2026-02-23",
            "company_name": "Guangzhou Law Office",
            "contact_person": "Li Ming",
            "phone": "[phone_number]",
            "email": "[email]",
            "service_type": "Contract document batch generation",
            "volume": "200",
            "period": "2026.03 - 2026.08 (6 months)",
            "price": "3,000",
        },
        {
            "agreement_no": "DA-2026-003",
            "date": "2026-02-23",
            "company_name": "Beijing Bidding Agency",
            "contact_person": "Wang Fang",
            "phone": "[phone_number]",
            "email": "[email]",
            "service_type": "Bid document formatting and data cleaning",
            "volume": "100",
            "period": "2026.03 - 2026.05 (3 months)",
            "price": "1,500",
        },
    ]

    data_path = output_dir / "contract_data.json"
    with open(data_path, 'w', encoding='utf-8') as f:
        json.dump(clients, f, ensure_ascii=False, indent=2)
    print(f"  Created data: {data_path.name} ({len(clients)} clients)")

    return template_path, data_path, clients


# ── 主流程 ──────────────────────────────────────────

def main():
    base_dir = Path(__file__).parent.parent / "demo_cases"
    base_dir.mkdir(parents=True, exist_ok=True)

    print("=" * 60)
    print("Creating 3 Demo Cases for Enterprise Doc Automation")
    print("=" * 60)

    # 案例1：发票
    print("\n📄 Case 1: Invoice PDF Batch Processing")
    print("-" * 40)
    invoice_dir = base_dir / "case1_invoices"
    invoices = create_invoice_pdf(invoice_dir / "input_pdfs", count=5)

    # 案例2：数据清洗
    print("\n🧹 Case 2: Financial Data Cleaning")
    print("-" * 40)
    excel_dir = base_dir / "case2_data_cleaning"
    messy_file = create_messy_excel(excel_dir)

    # 案例3：合同生成
    print("\n📝 Case 3: Contract Batch Generation")
    print("-" * 40)
    contract_dir = base_dir / "case3_contracts"
    template_path, data_path, clients = create_contract_template_and_data(contract_dir)

    # 写案例说明
    readme = f"""# Demo Cases - Enterprise Document Automation

## Case 1: Invoice PDF Batch Processing
- Input: {len(invoices)} sample invoices (PDF)
- Process: Extract tables → Clean data → Export to Excel
- Run: `python code/docauto.py pdf2excel demo_cases/case1_invoices/input_pdfs/ demo_cases/case1_invoices/output/`

## Case 2: Financial Data Cleaning
- Input: messy_financial_data.xlsx (20 rows, with duplicates, empty rows, inconsistent formatting)
- Process: Remove duplicates → Clean formatting → Validate data → Export
- Run: `python code/docauto.py clean demo_cases/case2_data_cleaning/messy_financial_data.xlsx`

## Case 3: Contract Batch Generation
- Input: contract_template.docx + contract_data.json (3 clients)
- Process: Load template → Fill data → Generate 3 contracts
- Run: `python code/docauto.py wordgen demo_cases/case3_contracts/contract_template.docx demo_cases/case3_contracts/contract_data.json demo_cases/case3_contracts/output/`

---
Generated: {datetime.now().strftime('%Y-%m-%d %H:%M')}
"""
    (base_dir / "README.md").write_text(readme, encoding='utf-8')

    print(f"\n{'=' * 60}")
    print(f"All demo cases created in: {base_dir}")
    print(f"{'=' * 60}")


if __name__ == "__main__":
    main()
