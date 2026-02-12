#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import feedparser
import sys
from datetime import datetime, timezone
import json
import os

def fetch_rss(url, max_items=10):
    """Fetch and parse RSS feed"""
    try:
        feed = feedparser.parse(url)
        items = []
        for entry in feed.entries[:max_items]:
            items.append({
                'title': entry.get('title', '无标题'),
                'link': entry.get('link', ''),
                'summary': entry.get('summary', entry.get('description', '')),
                'published': entry.get('published', ''),
                'source': feed.feed.get('title', url)
            })
        return items
    except Exception as e:
        print(f"Error fetching {url}: {e}", file=sys.stderr)
        return []

def clean_summary(summary):
    """Clean HTML tags from summary"""
    import re
    # Remove HTML tags
    summary = re.sub(r'<[^>]+>', '', summary)
    # Remove extra whitespace
    summary = ' '.join(summary.split())
    return summary[:500]  # Limit length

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

    all_results = {}

    for category, feeds in sources.items():
        print(f"Fetching {category} news...", file=sys.stderr)
        all_items = []

        for url, source_name in feeds:
            items = fetch_rss(url, max_items=10)
            for item in items:
                item['source_name'] = source_name
                all_items.append(item)

        # Sort by published date if available
        all_items.sort(key=lambda x: x.get('published', ''), reverse=True)
        all_items = all_items[:10]  # Keep top 10

        all_results[category] = all_items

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

    # Output JSON for debugging
    print(json.dumps(all_results, ensure_ascii=False, indent=2))

if __name__ == '__main__':
    main()
