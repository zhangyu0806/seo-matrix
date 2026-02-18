#!/usr/bin/env python3
"""
创建真实场景的演示样本（简化版）
"""

from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.units import inch
from reportlab.lib import colors
from reportlab.platypus import Table, TableStyle
from pathlib import Path
import datetime

def create_law_contract_sample(filename="samples/law_contract_sample.pdf"):
    """创建律所合同样本"""
    c = canvas.Canvas(filename, pagesize=A4)
    width, height = A4
    
    # 律所信头
    c.setFont("Helvetica-Bold", 16)
    c.drawString(1*inch, height - 1*inch, "XX律师事务所")
    c.setFont("Helvetica", 10)
    c.drawString(1*inch, height - 1.2*inch, "地址：北京市朝阳区XX路XX号XX大厦XX层")
    
    # 合同标题
    y = height - 2*inch
    c.setFont("Helvetica-Bold", 18)
    c.drawString(2.5*inch, y, "法律服务合同")
    
    # 服务内容表格
    y -= 0.8*inch
    data = [
        ["服务项目", "具体内容", "工作小时", "费用（元）"],
        ["合同审查", "审查商业合同条款，提供法律意见", "10", "15,000"],
        ["法律咨询", "提供日常法律咨询服务", "20", "30,000"],
        ["诉讼代理", "代理商业纠纷诉讼案件", "50", "100,000"],
        ["合规培训", "为企业员工提供法律合规培训", "8", "12,000"],
        ["合计", "", "", "157,000"]
    ]
    
    t = Table(data, colWidths=[2*inch, 2.5*inch, 1*inch, 1*inch])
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
    
    c.save()
    print(f"✓ 已创建律师合同样本：{filename}")

def create_financial_report_sample(filename="samples/financial_report_sample.pdf"):
    """创建财务报表样本"""
    c = canvas.Canvas(filename, pagesize=A4)
    width, height = A4
    
    # 报表标题
    c.setFont("Helvetica-Bold", 18)
    c.drawString(2.5*inch, height - 1*inch, "2026年1月财务报表")
    
    # 收入表
    y = height - 1.8*inch
    data = [
        ["项目", "本期金额", "上期金额", "变动额"],
        ["主营业务收入", "2,500,000", "2,100,000", "+400,000"],
        ["其他业务收入", "150,000", "120,000", "+30,000"],
        ["营业总收入", "2,650,000", "2,220,000", "+430,000"],
        ["营业成本", "1,800,000", "1,500,000", "+300,000"],
        ["销售费用", "250,000", "220,000", "+30,000"],
        ["管理费用", "180,000", "160,000", "+20,000"],
        ["财务费用", "-50,000", "-45,000", "-5,000"],
        ["营业利润", "470,000", "385,000", "+85,000"],
        ["利润总额", "480,000", "392,000", "+88,000"],
        ["净利润", "360,000", "294,000", "+66,000"]
    ]
    
    t = Table(data, colWidths=[2*inch, 1.5*inch, 1.5*inch, 1.2*inch])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 9),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
        ('BACKGROUND', (0, 1), (-1, -1), colors.white),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey)
    ]))
    
    t.wrapOn(c, width, height)
    t.drawOn(c, 1*inch, y - 3*inch)
    
    c.save()
    print(f"✓ 已创建财务报表样本：{filename}")

if __name__ == "__main__":
    print("\n创建真实场景演示样本...")
    print("="*50)
    
    # 创建samples目录
    samples_dir = Path("samples")
    samples_dir.mkdir(exist_ok=True)
    
    # 创建样本文件
    create_law_contract_sample("samples/law_contract_sample.pdf")
    create_financial_report_sample("samples/financial_report_sample.pdf")
    
    print("="*50)
    print(f"\n✓ 真实场景样本已创建到 samples/ 目录")
