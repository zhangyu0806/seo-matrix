#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Telegram新闻简讯生成器 v2
手动读取并格式化
"""

import os
from datetime import datetime

NEWS_DIR = "/root/.openclaw/workspace/gtd/011-Area/新闻"

def simple_digest(date_str):
    """简单版：直接读取文件前几行"""

    categories = {
        '虎嗅热门': ('🔥', 'huxiu'),
        'AI新闻': ('🤖', 'ai'),
        'linuxdo-AI': ('💻', 'linuxdo-ai'),
        'linuxdo-Claude': ('🧠', 'linuxdo-claude'),
        '国际新闻': ('🌍', 'intl')
    }

    digest = f"📰 **每日新闻简讯** {date_str}\n\n"

    for cat_name, (emoji, key) in categories.items():
        filename = f"{date_str}-{cat_name}.md"
        filepath = os.path.join(NEWS_DIR, filename)

        if not os.path.exists(filepath):
            continue

        with open(filepath, 'r', encoding='utf-8') as f:
            lines = f.readlines()

        digest += f"{emoji} **{cat_name}**\n"

        # 简单提取：找##开头的标题行
        count = 0
        for line in lines:
            line = line.strip()
            if line.startswith('## ') and count < 5:
                title = line.replace('## ', '').replace('[', '').split(']')[0][:50]
                digest += f"• {title}\n"
                count += 1

        digest += "\n"

    return digest

if __name__ == '__main__':
    today = datetime.now().strftime('%Y-%m-%d')
    print(simple_digest(today))
