#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
冷邮件批量发送工具
使用方法：
1. 配置 SMTP_CONFIG（QQ邮箱/163邮箱/Gmail）
2. 准备 CSV 格式的客户列表
3. 运行：python cold_email_sender.py --csv clients.csv --template template1
"""

import smtplib
import csv
import time
import argparse
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime

# ============ SMTP 配置 ============
# 子宇：把你的邮箱授权码填在这里
SMTP_CONFIG = {
    'qq': {
        'host': 'smtp.qq.com',
        'port': 465,
        'user': '',  # 你的QQ邮箱
        'password': '',  # QQ邮箱授权码（不是登录密码）
        'ssl': True
    },
    '163': {
        'host': 'smtp.163.com',
        'port': 465,
        'user': '',  # 你的163邮箱
        'password': '',  # 163邮箱授权码
        'ssl': True
    },
    'gmail': {
        'host': 'smtp.gmail.com',
        'port': 587,
        'user': '',
        'password': '',  # Gmail应用专用密码
        'ssl': False,
        'tls': True
    }
}

# ============ 邮件模板 ============
TEMPLATES = {
    # 模板1：企业文档自动化 - 面向代理记账/财务公司
    'docauto': {
        'subject': '帮您的团队每月节省3天文档处理时间',
        'body': """
{company_name} {contact_name}您好，

我是一名专注企业文档自动化的开发者。了解到贵公司从事{business_type}业务，想必每月都要处理大量的PDF发票、Excel报表和Word文档。

我们开发了一套自动化工具，可以：
✅ PDF发票批量提取 → Excel（500页30秒，零错误）
✅ Excel数据自动清洗（去重、格式统一、异常检测）
✅ Word报告模板自动生成（批量填充数据）

按页收费：0.2-0.5元/页，最低100元起。
首单免费试用50页，不满意不收费。

如果您有兴趣，回复这封邮件即可，我会发送详细的演示案例。

祝商祺！
"""
    },
    # 模板2：SEO内容矩阵 - 面向MCN/新媒体公司
    'seo': {
        'subject': '1篇文章自动生成6平台19条内容，帮您的团队提效10倍',
        'body': """
{company_name} {contact_name}您好，

了解到贵公司在{platforms}等平台运营{creator_count}位创作者，内容生产一定是最大的成本之一。

我们开发了一套AI内容矩阵工具：
✅ 1篇长文 → 自动拆解为小红书/抖音/B站/公众号/知乎/微博 6平台内容
✅ TF-IDF关键词自动提取，标题自动优化
✅ CSV一键导出，直接排期发布
✅ 每月可处理200+篇，替代2-3个编辑的工作量

定价：基础版¥3000/月，专业版¥5000/月。
首周免费试用，不满意全额退款。

回复邮件即可获取在线演示链接。

祝商祺！
"""
    },
    # 模板3：Anki卡片 - 面向教育机构
    'anki': {
        'subject': '帮您的学员把500页教材变成Anki记忆卡片，1分钟搞定',
        'body': """
{company_name} {contact_name}您好，

了解到贵机构从事{edu_type}培训，学员的记忆效率一定是核心痛点。

我们开发了一款PDF→Anki卡片自动生成工具：
✅ 上传PDF教材 → 自动提取知识点 → 生成.apkg文件
✅ 支持8种知识模式（定义、枚举、对比、填空等）
✅ 500页教材 → 400+张高质量卡片 → 1分钟完成
✅ 间隔重复算法，记忆保持率95%+

按课收费：19.9-49.9元/课。机构批量合作另议。
免费试用：发送任意PDF，我们免费生成一套卡片给您体验。

回复邮件即可试用。

祝商祺！
"""
    }
}

# ============ 跟进模板 ============
FOLLOWUP_TEMPLATES = {
    'followup_1': {
        'subject': 'Re: {original_subject}',
        'body': """
{contact_name}您好，

上周给您发了一封关于{product}的邮件，不知道您是否有机会看到？

简单补充一个数据：我们的客户平均节省了{save_percent}的{save_type}。

如果您这周有5分钟时间，我可以给您演示一下具体效果。

祝好！
"""
    },
    'followup_2': {
        'subject': 'Re: {original_subject}',
        'body': """
{contact_name}您好，

最后一次打扰。如果{product}不是您目前的需求，完全理解。

不过如果将来有需要，随时联系我。我们的工具一直在更新迭代。

祝工作顺利！
"""
    }
}


def send_email(smtp_provider, to_email, subject, body, dry_run=False):
    """发送单封邮件"""
    config = SMTP_CONFIG[smtp_provider]
    
    if not config['user'] or not config['password']:
        print(f"[ERROR] SMTP配置不完整，请先填写{smtp_provider}的用户名和授权码")
        return False
    
    msg = MIMEMultipart()
    msg['From'] = config['user']
    msg['To'] = to_email
    msg['Subject'] = subject
    msg.attach(MIMEText(body, 'plain', 'utf-8'))
    
    if dry_run:
        print(f"[DRY RUN] To: {to_email} | Subject: {subject}")
        print(f"  Body preview: {body[:100]}...")
        return True
    
    try:
        if config.get('ssl'):
            server = smtplib.SMTP_SSL(config['host'], config['port'])
        else:
            server = smtplib.SMTP(config['host'], config['port'])
            if config.get('tls'):
                server.starttls()
        
        server.login(config['user'], config['password'])
        server.sendmail(config['user'], to_email, msg.as_string())
        server.quit()
        print(f"[OK] 发送成功: {to_email}")
        return True
    except Exception as e:
        print(f"[ERROR] 发送失败: {to_email} - {e}")
        return False


def send_batch(csv_path, template_name, smtp_provider='qq', dry_run=True, delay=30):
    """批量发送邮件
    
    CSV格式：
    email,company_name,contact_name,business_type,platforms,creator_count,edu_type
    """
    template = TEMPLATES.get(template_name)
    if not template:
        print(f"[ERROR] 模板不存在: {template_name}")
        return
    
    sent = 0
    failed = 0
    
    with open(csv_path, 'r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        for row in reader:
            email = row.get('email', '').strip()
            if not email:
                continue
            
            # 填充模板
            subject = template['subject']
            body = template['body']
            for key, value in row.items():
                subject = subject.replace(f'{{{key}}}', value)
                body = body.replace(f'{{{key}}}', value)
            
            success = send_email(smtp_provider, email, subject, body, dry_run)
            if success:
                sent += 1
            else:
                failed += 1
            
            # 发送间隔，避免被封
            if not dry_run:
                time.sleep(delay)
    
    print(f"\n{'='*40}")
    print(f"发送完成: 成功{sent}封, 失败{failed}封")
    if dry_run:
        print("（当前为DRY RUN模式，未实际发送）")


def main():
    parser = argparse.ArgumentParser(description='冷邮件批量发送工具')
    parser.add_argument('--csv', required=True, help='客户CSV文件路径')
    parser.add_argument('--template', required=True, choices=['docauto', 'seo', 'anki'], help='邮件模板')
    parser.add_argument('--smtp', default='qq', choices=['qq', '163', 'gmail'], help='SMTP服务商')
    parser.add_argument('--send', action='store_true', help='实际发送（不加此参数为dry run）')
    parser.add_argument('--delay', type=int, default=30, help='发送间隔（秒）')
    
    args = parser.parse_args()
    
    print(f"模板: {args.template}")
    print(f"SMTP: {args.smtp}")
    print(f"模式: {'实际发送' if args.send else 'DRY RUN（预览）'}")
    print(f"间隔: {args.delay}秒")
    print(f"{'='*40}")
    
    send_batch(args.csv, args.template, args.smtp, dry_run=not args.send, delay=args.delay)


if __name__ == '__main__':
    main()
