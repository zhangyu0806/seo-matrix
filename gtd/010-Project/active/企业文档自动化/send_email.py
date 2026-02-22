#!/usr/bin/env python3
"""
冷邮件发送工具
用法：python send_email.py --to target@example.com --template financial
"""

import smtplib
import argparse
import json
import os
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime
from pathlib import Path

# SMTP配置（待填写）
SMTP_CONFIG = {
    "host": "",      # smtp.qq.com / smtp.gmail.com / smtp-relay.brevo.com
    "port": 587,
    "user": "",      # 邮箱地址
    "password": "",  # 授权码
    "from_name": "子宇",
    "from_email": "" # 发件人邮箱
}

TEMPLATES = {
    "financial": {
        "subject": "企业文档自动化 - 帮您节省80%的PDF处理时间",
        "body": """您好，

我是子宇，一名专注企业文档自动化的开发者。

我注意到贵公司在财务/审计领域有大量文档处理需求，特此推荐我们的开源工具：

🔧 核心功能：
• PDF发票/合同 → Excel表格（自动提取，准确率95%+）
• Excel数据智能清洗（去重、格式统一、数据验证）
• Word模板批量生成（合同、标书、报告）

💰 定价：按页收费0.2-0.5元/页，最低100元起
🆓 开源地址：https://github.com/zhangyu0806/hudi

如果您有兴趣，我可以免费为您处理一批样本文档作为演示。

期待您的回复！

子宇
"""
    },
    "legal": {
        "subject": "律所文档自动化 - 合同/标书批量生成工具",
        "body": """您好，

我是子宇，专注企业文档自动化开发。

针对律所的常见需求，我们提供：

📄 合同模板批量生成 — 一次配置，批量输出
📊 PDF合同关键信息提取 — 自动识别金额、日期、当事人
🔍 Excel数据清洗 — 案件数据整理、去重、格式统一

工具完全开源，可本地部署，数据不出您的电脑。

🆓 开源地址：https://github.com/zhangyu0806/hudi
💰 如需定制服务：按页0.2-0.5元，最低100元起

可以免费为您处理一批样本文档。有兴趣请回复此邮件。

子宇
"""
    },
    "seo": {
        "subject": "AI内容矩阵 - 1篇文章自动生成4平台内容",
        "body": """您好，

我是子宇，AI内容自动化开发者。

您是否遇到这些问题？
• 一篇文章要手动改成小红书/抖音/B站/公众号4个版本
• 内容团队产出跟不上发布频率
• 请代运营太贵（5-8万/3个月）

我们的AI内容矩阵工具可以：
✅ 输入1篇长文 → 自动生成4平台适配内容
✅ TF-IDF关键词提取，SEO优化
✅ 支持小红书/抖音/B站/公众号
✅ 100条内容/月，仅需5000-10000元

在线演示（即将上线）：https://zhangyu0806.github.io/ai-content-matrix

有兴趣可以免费试用一周。回复此邮件即可。

子宇
"""
    }
}

def send_email(to_email, template_name, dry_run=False):
    if not SMTP_CONFIG["host"]:
        print("❌ SMTP未配置！请先填写SMTP_CONFIG")
        print("   编辑此文件顶部的SMTP_CONFIG字典")
        return False

    template = TEMPLATES.get(template_name)
    if not template:
        print(f"❌ 模板不存在：{template_name}")
        print(f"   可用模板：{list(TEMPLATES.keys())}")
        return False

    msg = MIMEMultipart()
    msg['From'] = f"{SMTP_CONFIG['from_name']} <{SMTP_CONFIG['from_email']}>"
    msg['To'] = to_email
    msg['Subject'] = template['subject']
    msg.attach(MIMEText(template['body'], 'plain', 'utf-8'))

    if dry_run:
        print(f"📧 [DRY RUN] To: {to_email}")
        print(f"   Subject: {template['subject']}")
        print(f"   Template: {template_name}")
        return True

    try:
        with smtplib.SMTP(SMTP_CONFIG['host'], SMTP_CONFIG['port']) as server:
            server.starttls()
            server.login(SMTP_CONFIG['user'], SMTP_CONFIG['password'])
            server.send_message(msg)
        print(f"✅ 已发送到 {to_email}")
        log_send(to_email, template_name)
        return True
    except Exception as e:
        print(f"❌ 发送失败：{e}")
        return False

def log_send(to_email, template_name):
    log_file = Path(__file__).parent / "email_log.json"
    logs = []
    if log_file.exists():
        logs = json.loads(log_file.read_text())
    logs.append({
        "to": to_email,
        "template": template_name,
        "time": datetime.now().isoformat(),
        "status": "sent"
    })
    log_file.write_text(json.dumps(logs, indent=2, ensure_ascii=False))

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="冷邮件发送工具")
    parser.add_argument("--to", required=True, help="收件人邮箱")
    parser.add_argument("--template", default="financial", choices=list(TEMPLATES.keys()))
    parser.add_argument("--dry-run", action="store_true", help="仅预览不发送")
    parser.add_argument("--list", action="store_true", help="列出所有模板")
    args = parser.parse_args()

    if args.list:
        for name, t in TEMPLATES.items():
            print(f"\n📧 {name}: {t['subject']}")
        exit(0)

    send_email(args.to, args.template, args.dry_run)
