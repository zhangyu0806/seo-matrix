#!/usr/bin/env python3
"""
RSS新闻抓取器
抓取4类新闻：国内、国际、AI、linux.do
每类10篇，生成markdown格式的新闻摘要
"""

import feedparser
import requests
from datetime import datetime, timezone, timedelta
import re
from bs4 import BeautifulSoup
import json
import sys

# 设置时区为UTC+8
TZ_OFFSET = timedelta(hours=8)
TODAY = datetime.now(timezone.utc) + TZ_OFFSET
TODAY_STR = TODAY.strftime("%Y-%m-%d")

# RSS源列表
RSS_SOURCES = {
    "国内": [
        {"name": "新华网", "url": "http://www.news.cn/politics/politics_news.xml"},
        {"name": "人民网", "url": "http://www.people.com.cn/rss/politics.xml"},
        {"name": "央视新闻", "url": "http://news.cctv.com/2014/04/data/1810.xml"}
    ],
    "国际": [
        {"name": "BBC", "url": "http://feeds.bbci.co.uk/news/world/rss.xml"},
        {"name": "CNN", "url": "http://rss.cnn.com/rss/edition.rss"},
        {"name": "路透社", "url": "https://www.reuters.com/rssFeed/worldNews"}
    ],
    "AI": [
        {"name": "MIT Technology Review", "url": "https://www.technologyreview.com/feed/"},
        {"name": "VentureBeat AI", "url": "https://venturebeat.com/category/ai/feed/"}
    ],
    "linux.do": [
        {"name": "linux.do", "url": "https://linux.do/tag/444-tag/444.rss"}
    ]
}

def get_article_content(url, timeout=10):
    """获取文章正文内容"""
    try:
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
        response = requests.get(url, headers=headers, timeout=timeout)
        response.encoding = response.apparent_encoding
        
        # 使用BeautifulSoup解析
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # 移除script和style标签
        for script in soup(["script", "style", "nav", "footer", "header"]):
            script.decompose()
        
        # 尝试找到主要内容区域
        content_selectors = [
            'article',
            '[class*="content"]',
            '[class*="article"]',
            '[id*="content"]',
            '[id*="article"]',
            '.post-content',
            '.entry-content',
            'main'
        ]
        
        content = ""
        for selector in content_selectors:
            element = soup.select_one(selector)
            if element:
                content = element.get_text(separator=' ', strip=True)
                break
        
        if not content:
            # 回退到body
            body = soup.find('body')
            if body:
                content = body.get_text(separator=' ', strip=True)
        
        # 清理内容
        content = re.sub(r'\s+', ' ', content)
        content = content.strip()
        
        # 取前2000个字符
        if len(content) > 2000:
            content = content[:2000]
        
        return content
    except Exception as e:
        print(f"Error fetching content from {url}: {e}", file=sys.stderr)
        return ""

def generate_summary(content, title=""):
    """生成新闻摘要"""
    if not content:
        return "无法获取详细内容。"
    
    # 简单的摘要生成：取内容的前面部分
    # 移除标题（如果内容开头包含标题）
    if title and title in content:
        content = content.replace(title, '', 1)
    
    # 清理开头空白
    content = content.strip()
    
    # 取前300个字符作为摘要
    summary = content[:300]
    
    # 确保在句子结束处截断
    last_period = max(summary.rfind('。'), summary.rfind('.'), summary.rfind('!'), summary.rfind('?'))
    if last_period > 100:
        summary = summary[:last_period+1]
    else:
        summary = summary + "..."
    
    return summary.strip()

def fetch_rss_items(category, max_items=10):
    """抓取指定类别的RSS新闻"""
    print(f"正在抓取 {category} 新闻...", file=sys.stderr)
    
    sources = RSS_SOURCES.get(category, [])
    all_items = []
    
    for source in sources:
        try:
            print(f"  尝试抓取: {source['name']} - {source['url']}", file=sys.stderr)
            feed = feedparser.parse(source['url'])
            
            if feed.bozo and feed.bozo_exception:
                print(f"    警告: {source['name']} RSS解析错误: {feed.bozo_exception}", file=sys.stderr)
                # 继续尝试，可能仍有可用数据
            
            source_name = source['name']
            
            for entry in feed.entries:
                # 获取发布日期
                published = None
                if hasattr(entry, 'published_parsed') and entry.published_parsed:
                    published = datetime(*entry.published_parsed[:6], tzinfo=timezone.utc)
                elif hasattr(entry, 'updated_parsed') and entry.updated_parsed:
                    published = datetime(*entry.updated_parsed[:6], tzinfo=timezone.utc)
                
                # 转换为UTC+8
                if published:
                    published_local = published + TZ_OFFSET
                    published_str = published_local.strftime("%Y-%m-%d")
                else:
                    published_str = "未知日期"
                
                # 检查是否是今天的新闻
                if published and published_str != TODAY_STR:
                    continue
                
                # 获取标题和链接
                title = entry.get('title', '无标题')
                link = entry.get('link', '')
                
                # 获取摘要
                summary = entry.get('summary', '')
                if summary:
                    # 清理HTML标签
                    soup = BeautifulSoup(summary, 'html.parser')
                    summary = soup.get_text(separator=' ', strip=True)
                
                # 如果摘要太短，尝试获取完整内容
                if len(summary) < 100 and link:
                    print(f"    获取详细内容: {title[:50]}...", file=sys.stderr)
                    content = get_article_content(link)
                    if content:
                        summary = generate_summary(content, title)
                
                if not summary:
                    summary = "暂无详细摘要。"
                
                all_items.append({
                    'title': title,
                    'link': link,
                    'source': source_name,
                    'published': published_str,
                    'summary': summary
                })
                
                if len(all_items) >= max_items:
                    break
            
            if len(all_items) >= max_items:
                break
                
        except Exception as e:
            print(f"    错误: {source['name']} - {e}", file=sys.stderr)
            continue
    
    return all_items[:max_items]

def format_news_item(idx, item):
    """格式化单条新闻"""
    return f"""## {idx}. [{item['title']}]({item['link']})

**来源**：{item['source']}

**摘要**：{item['summary']}

"""

def save_news_to_file(category, items):
    """保存新闻到文件"""
    filename = f"news_{category.replace('.', '_')}_{TODAY_STR}.md"
    filepath = f"/root/.openclaw/workspace/{filename}"
    
    content = f"# {category}新闻 - {TODAY_STR}\n\n"
    content += f"抓取时间: {datetime.now().strftime('%Y-%m-%d %H:%M:%S UTC+8')}\n\n"
    content += "---\n\n"
    
    for idx, item in enumerate(items, 1):
        content += format_news_item(idx, item)
    
    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)
    
    print(f"已保存 {len(items)} 条新闻到 {filepath}", file=sys.stderr)
    return filepath

def main():
    """主函数"""
    print(f"开始抓取新闻，日期: {TODAY_STR} (UTC+8)", file=sys.stderr)
    print("=" * 60, file=sys.stderr)
    
    categories = ["国内", "国际", "AI", "linux.do"]
    results = {}
    
    for category in categories:
        try:
            items = fetch_rss_items(category, max_items=10)
            results[category] = items
            
            if items:
                filepath = save_news_to_file(category, items)
                print(f"✓ {category}: 成功抓取 {len(items)} 篇", file=sys.stderr)
            else:
                print(f"✗ {category}: 未能抓取到新闻", file=sys.stderr)
        except Exception as e:
            print(f"✗ {category}: 发生错误 - {e}", file=sys.stderr)
            results[category] = []
    
    # 输出JSON结果供后续处理
    print(json.dumps({
        'date': TODAY_STR,
        'categories': {k: len(v) for k, v in results.items()},
        'total': sum(len(v) for v in results.values())
    }, ensure_ascii=False))
    
    return results

if __name__ == "__main__":
    main()
