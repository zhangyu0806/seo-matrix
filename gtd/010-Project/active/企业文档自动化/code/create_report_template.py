#!/usr/bin/env python3
"""
创建月度财务汇总报告Word模板
"""

from docx import Document
from docx.shared import Pt, Inches, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from pathlib import Path

def create_monthly_report_template(output_path):
    """创建月度汇总报告模板"""

    doc = Document()

    # 标题
    title = doc.add_heading('月度财务汇总报告', 0)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER

    # 报告期间
    doc.add_paragraph('报告期间：{{report_month}}')
    doc.add_paragraph('生成日期：{{report_date}}')

    doc.add_paragraph('=' * 50)

    # 汇总数据
    doc.add_heading('一、数据汇总', 1)

    # 添加表格
    table = doc.add_table(rows=5, cols=2)
    table.style = 'Light Grid Accent 1'

    # 填充数据
    cells = [
        ('总记录数', '{{total_records}}'),
        ('供应商数量', '{{total_suppliers}}'),
        ('总金额', '{{total_amount}}'),
        ('处理时间', '{{processing_time}}'),
        ('数据准确率', '{{data_accuracy}}'),
    ]

    for i, (label, value) in enumerate(cells):
        table.rows[i].cells[0].text = label
        table.rows[i].cells[1].text = value

    doc.add_paragraph('=' * 50)

    # 供应商列表
    doc.add_heading('二、主要供应商', 1)

    suppliers_text = """
本报告由企业文档自动化工具自动生成。

主要供应商列表：
{% for supplier in supplier_list %}
- {{supplier}}
{% endfor %}

说明：
1. 本报告基于本月所有发票数据生成
2. 数据已清洗和去重
3. 金额单位为人民币（CNY）
4. 如有疑问，请联系财务部门
"""

    doc.add_paragraph(suppliers_text)

    # 保存模板
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    doc.save(output_path)

    print(f"✅ 模板已创建: {output_path}")
    return True

if __name__ == "__main__":
    template_path = "/root/.openclaw/workspace/gtd/010-Project/active/企业文档自动化/demo_cases/case4_monthly_report/template.docx"
    create_monthly_report_template(template_path)
