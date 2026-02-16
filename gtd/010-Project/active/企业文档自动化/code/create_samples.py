#!/usr/bin/env python3
"""
创建演示用的样本发票数据
生成PDF格式的演示发票
"""

from reportlab.lib.pagesizes import letter, A4
from reportlab.pdfgen import canvas
from reportlab.lib.units import inch
from reportlab.lib import colors
from reportlab.platypus import Table, TableStyle, Paragraph
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from pathlib import Path
import datetime

def create_invoice_sample(filename="sample_invoice.pdf"):
    """创建样本发票"""
    
    # 创建PDF
    c = canvas.Canvas(filename, pagesize=A4)
    width, height = A4
    
    # 标题
    c.setFont("Helvetica-Bold", 24)
    c.drawString(1*inch, height - 1*inch, "INVOICE")
    
    # 发票信息
    c.setFont("Helvetica", 12)
    y = height - 2*inch
    
    c.drawString(1*inch, y, f"Invoice Number: INV-2026-001")
    y -= 0.3*inch
    c.drawString(1*inch, y, f"Date: {datetime.date.today().strftime('%Y-%m-%d')}")
    y -= 0.3*inch
    c.drawString(1*inch, y, "Due Date: 2026-03-16")
    
    # 客户信息
    y -= 0.5*inch
    c.setFont("Helvetica-Bold", 14)
    c.drawString(1*inch, y, "Bill To:")
    y -= 0.3*inch
    c.setFont("Helvetica", 12)
    c.drawString(1*inch, y, "示例科技有限公司")
    y -= 0.2*inch
    c.drawString(1*inch, y, "张三")
    y -= 0.2*inch
    c.drawString(1*inch, y, "北京市朝阳区示例路123号")
    y -= 0.2*inch
    c.drawString(1*inch, y, "电话: 138-0000-0000")
    
    # 表格
    y -= 0.5*inch
    data = [
        ["Item", "Quantity", "Unit Price", "Amount"],
        ["文档自动化服务", "1", "5,000.00", "5,000.00"],
        ["数据处理服务", "2", "3,000.00", "6,000.00"],
        ["技术咨询费", "5", "800.00", "4,000.00"],
    ]
    
    t = Table(data, colwidths=[3*inch, 1*inch, 1.5*inch, 1.5*inch])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 12),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
        ('GRID', (0, 0), (-1, -1), 1, colors.black)
    ]))
    
    t.wrapOn(c, width, height)
    t.drawOn(c, 1*inch, y - 2*inch)
    
    # 总计
    y -= 3.5*inch
    c.setFont("Helvetica-Bold", 14)
    c.drawString(4*inch, y, "Total: 15,000.00")
    
    # 备注
    y -= 0.5*inch
    c.setFont("Helvetica", 10)
    c.drawString(1*inch, y, "Notes:")
    y -= 0.2*inch
    c.drawString(1*inch, y, "这是演示用的样本发票，用于测试PDF处理脚本。")
    y -= 0.2*inch
    c.drawString(1*inch, y, "包含表格数据，可用于验证表格提取功能。")
    
    c.save()
    print(f"✓ 已创建样本发票：{filename}")

def create_contract_sample(filename="sample_contract.pdf"):
    """创建样本合同"""
    
    c = canvas.Canvas(filename, pagesize=A4)
    width, height = A4
    
    # 标题
    c.setFont("Helvetica-Bold", 18)
    c.drawString(1*inch, height - 1*inch, "服务合同")
    
    # 合同编号
    y = height - 1.5*inch
    c.setFont("Helvetica", 12)
    c.drawString(1*inch, y, "合同编号：CTR-2026-001")
    y -= 0.3*inch
    c.drawString(1*inch, y, f"签订日期：{datetime.date.today().strftime('%Y年%m月%d日')}")
    
    # 甲方乙方
    y -= 0.5*inch
    c.setFont("Helvetica-Bold", 12)
    c.drawString(1*inch, y, "甲方：示例科技有限公司")
    y -= 0.3*inch
    c.setFont("Helvetica", 10)
    c.drawString(1*inch, y, "地址：北京市朝阳区示例路123号")
    y -= 0.3*inch
    c.drawString(1*inch, y, "代表人：张三")
    
    y -= 0.5*inch
    c.setFont("Helvetica-Bold", 12)
    c.drawString(1*inch, y, "乙方：自动化服务公司")
    y -= 0.3*inch
    c.setFont("Helvetica", 10)
    c.drawString(1*inch, y, "地址：上海市浦东新区示例路456号")
    y -= 0.3*inch
    c.drawString(1*inch, y, "代表人：李四")
    
    # 服务内容表格
    y -= 0.5*inch
    data = [
        ["服务项目", "工作内容", "交付时间", "费用"],
        ["文档自动化", "PDF处理系统开发", "2周", "50,000元"],
        ["数据清洗", "Excel数据处理工具", "1周", "30,000元"],
        ["技术支持", "6个月技术支持", "6个月", "20,000元"],
    ]
    
    t = Table(data, colwidths=[2*inch, 2.5*inch, 1*inch, 1*inch])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 10),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 10),
        ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
        ('GRID', (0, 0), (-1, -1), 1, colors.black)
    ]))
    
    t.wrapOn(c, width, height)
    t.drawOn(c, 1*inch, y - 2*inch)
    
    # 金额
    y -= 3.5*inch
    c.setFont("Helvetica-Bold", 12)
    c.drawString(4*inch, y, "合同总金额：100,000元")
    
    c.save()
    print(f"✓ 已创建样本合同：{filename}")

def create_report_sample(filename="sample_report.pdf"):
    """创建样本报表"""
    
    c = canvas.Canvas(filename, pagesize=A4)
    width, height = A4
    
    # 标题
    c.setFont("Helvetica-Bold", 18)
    c.drawString(1*inch, height - 1*inch, "月度销售报表")
    
    # 日期
    y = height - 1.5*inch
    c.setFont("Helvetica", 12)
    c.drawString(1*inch, y, f"报告期间：2026年1月")
    y -= 0.3*inch
    c.drawString(1*inch, y, f"生成日期：{datetime.date.today().strftime('%Y-%m-%d')}")
    
    # 销售数据表格
    y -= 0.5*inch
    data = [
        ["产品类别", "产品名称", "销售数量", "单价", "销售额"],
        ["软件服务", "文档自动化", "10", "5,000", "50,000"],
        ["软件服务", "数据处理", "15", "3,000", "45,000"],
        ["技术支持", "在线支持", "50", "800", "40,000"],
        ["咨询服务", "技术咨询", "8", "2,000", "16,000"],
        ["合计", "", "", "", "151,000"],
    ]
    
    t = Table(data, colwidths=[1.5*inch, 2*inch, 1*inch, 1*inch, 1*inch])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 10),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 10),
        ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
        ('BACKGROUND', (0, 5, -1, 5), colors.lightgrey),
        ('GRID', (0, 0), (-1, -1), 1, colors.black)
    ]))
    
    t.wrapOn(c, width, height)
    t.drawOn(c, 1*inch, y - 2.5*inch)
    
    c.save()
    print(f"✓ 已创建样本报表：{filename}")

if __name__ == "__main__":
    print("\n创建演示用的PDF样本...")
    print("="*50)
    
    # 创建samples目录
    samples_dir = Path("samples")
    samples_dir.mkdir(exist_ok=True)
    
    # 创建样本文件
    create_invoice_sample(str(samples_dir / "sample_invoice.pdf"))
    create_contract_sample(str(samples_dir / "sample_contract.pdf"))
    create_report_sample(str(samples_dir / "sample_report.pdf"))
    
    print("="*50)
    print(f"\n✓ 所有样本已创建到 samples/ 目录")
    print("这些文件可用于测试PDF处理脚本")
