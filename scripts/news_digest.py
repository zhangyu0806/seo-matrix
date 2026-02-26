#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Telegram新闻简讯生成器
读取当天新闻文件，生成Telegram友好的简讯格式
"""

import os
import re
from pathlib import Path
from datetime import datetime

NEWS_DIR = "/root/.openclaw/workspace/gtd/011-Area/新闻"

def parse_news_file(filepath):
    """解析单个新闻文件"""
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    items = []
    # 匹配新闻条目
    pattern = r'##\s*\d+\.\s*\[([^\]]+)\]\(([^)]+)\)\s*\n\*\*来源\*\*：[^\n]+\n\*\*发布时间\*\*：([^\n]+)\s*\n\*\*摘要\*\*：\s*\n([^\n]+(?:\n[^\n]+)*?)(?=##|\*注|$)'
    matches = re.findall(pattern, content, re.MULTILINE)

    for title, url, pub_time, summary in matches:
        # 清理摘要，只取第一句或前100字
        summary_clean = summary.strip().split('\n')[0][:100]
        items.append({
            'title': title.strip(),
            'url': url.strip(),
            'time': pub_time.strip(),
            'summary': summary_clean
        })

    return items

def generate_telegram_digest(date_str):
    """生成Telegram简讯"""
    categories = {
        '虎嗅热门': '🔥',
        'AI新闻': '🤖',
        'linuxdo-AI': '💻',
        'linuxdo-Claude': '🧠',
        '国际新闻': '🌍'
    }

    digest = f"📰 **每日新闻简讯** {date_str}\n\n"

    for cat_name, emoji in categories.items():
        filename = f"{date_str}-{cat_name}.md"
        filepath = os.path.join(NEWS_DIR, filename)

        if not os.path.exists(filepath):
            continue

        items = parse_news_file(filepath)
        if not items:
            continue

        digest += f"{emoji} **{cat_name}**\n"

        for item in items[:5]:  # 每类最多5条
            digest += f"• {item['title'][:40]}\n"

        digest += "\n"

    return digest

if __name__ == '__main__':
    # 默认使用今天
    today = datetime.now().strftime('%Y-%m-%d')
    digest = generate_telegram_digest(today)
    print(digest)
