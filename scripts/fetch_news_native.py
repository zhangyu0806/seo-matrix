#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import urllib.request
import urllib.error
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
import sys
import os
import re
import html

def fetch_rss_native(url, max_items=10):
    """Fetch and parse RSS feed without external dependencies"""
    try:
        headers = {'User-Agent': 'Mozilla/5.0 (compatible; NewsBot/1.0)'}
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=30) as response:
            content = response.read().decode('utf-8', errors='ignore')

        # Parse XML
        root = ET.fromstring(content)

        # Handle RSS format
        items = []
        for item in root.findall('.//item')[:max_items]:
            title = item.find('title')
            link = item.find('link')
            desc = item.find('description')
            pub_date = item.find('pubDate')

            title_text = html.unescape(title.text) if title is not None and title.text else '无标题'
            link_text = link.text if link is not None and link.text else ''
            desc_text = desc.text if desc is not None and desc.text else ''
            pub_text = pub_date.text if pub_date is not None and pub_date.text else ''

            items.append({
                'title': title_text,
                'link': link_text,
                'summary': desc_text,
                'published': pub_text
            })
        return items
    except Exception as e:
        print(f"Error fetching {url}: {e}", file=sys.stderr)
        return []

def clean_summary(summary):
    """Clean HTML tags from summary"""
    # Remove HTML tags
    summary = re.sub(r'<[^>]+>', '', summary)
    # Decode HTML entities
    summary = html.unescape(summary)
    # Remove extra whitespace
    summary = ' '.join(summary.split())
    return summary[:500]

def main():
    # RSS sources
    sources = {
        '国内': [
            ('http://www.xinhuanet.com/politics/news_politics.xml', '新华网'),
            ('http://www.people.com.cn/rss/politics.xml', '人民网'),
            ('http://news.cctv.com/2017/04/data/rss/index.xml', '央视新闻'),
        ],
        '国际': [
            ('http://feeds.bbci.co.uk/news/rss.xml', 'BBC'),
            ('http://rss.cnn.com/rss/edition.rss', 'CNN'),
            ('https://www.reutersagency.com/feed/', '路透社'),
        ],
        'AI': [
            ('https://www.technologyreview.com/feed/', 'MIT Technology Review'),
            ('https://venturebeat.com/category/ai/feed/', 'VentureBeat AI'),
        ],
        'linuxdo': [
            ('https://linux.do/tag/444-tag/444.rss', 'linux.do'),
        ]
    }

    base_dir = 'gtd/011-Area/新闻'
    today = datetime.now(timezone.utc).strftime('%Y-%m-%d')

    for category, feeds in sources.items():
        print(f"Fetching {category} news...", file=sys.stderr)
        all_items = []

        for url, source_name in feeds:
            items = fetch_rss_native(url, max_items=10)
            for item in items:
                item['source_name'] = source_name
                all_items.append(item)

        # Sort by published date if available
        all_items.sort(key=lambda x: x.get('published', ''), reverse=True)
        all_items = all_items[:10]  # Keep top 10

        # Write to file
        output_file = f"{base_dir}/{category}/{today}.md"
        os.makedirs(f"{base_dir}/{category}", exist_ok=True)

        with open(output_file, 'w', encoding='utf-8') as f:
            for i, item in enumerate(all_items, 1):
                summary = clean_summary(item['summary'])
                f.write(f"## {i}. [{item['title']}]({item['link']})\n\n")
                f.write(f"**来源**：{item['source_name']}\n\n")
                f.write(f"**摘要**：{summary}\n\n")
                f.write("---\n\n")

        print(f"Written {len(all_items)} items to {output_file}", file=sys.stderr)

if __name__ == '__main__':
    main()
