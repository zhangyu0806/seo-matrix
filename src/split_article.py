#!/usr/bin/env python3
"""
SEO内容矩阵工具 - 文章拆解核心脚本
将1篇长文章拆解为10条短内容，适配多平台
"""

import json
import os
import sys
import argparse
from datetime import datetime
from typing import List, Dict

# 平台配置
PLATFORM_CONFIGS = {
    "xiaohongshu": {
        "name": "小红书",
        "max_length": 1000,
        "style": "种草风、emoji丰富、个人体验分享",
        "title_format": "吸睛标题+emoji",
        "hashtags": True,
        "emoji": "🌟✨💡🔥💪🎯📌",
    },
    "douyin": {
        "name": "抖音",
        "max_length": 500,
        "style": "口语化、有节奏感、开头钩子",
        "title_format": "疑问式/反差式标题",
        "hashtags": True,
        "emoji": "🎵🎬💥🔥⚡",
    },
    "bilibili": {
        "name": "B站专栏",
        "max_length": 2000,
        "style": "干货分享、技术向、表情包",
        "title_format": "【干货】标题",
        "hashtags": False,
        "emoji": "🎮📚💻🎯",
    },
    "wechat": {
        "name": "公众号",
        "max_length": 3000,
        "style": "深度内容、专业、结构化",
        "title_format": "正式标题",
        "hashtags": False,
        "emoji": "📊📈💼",
    },
}

class ArticleSplitter:
    """文章拆解器"""
    
    def __init__(self, article_path: str = None, article_text: str = None):
        if article_text:
            self.content = article_text
        elif article_path:
            with open(article_path, 'r', encoding='utf-8') as f:
                self.content = f.read()
        else:
            raise ValueError("必须提供 article_path 或 article_text")
        
        self.title = self._extract_title()
        self.keywords = self._extract_keywords()
    
    def _extract_title(self) -> str:
        """从文章开头提取标题（第一行非空行）"""
        lines = self.content.strip().split('\n')
        for line in lines:
            if line.strip():
                return line.strip()[:50]
        return "未命名文章"
    
    def _extract_keywords(self) -> List[str]:
        """简单的关键词提取"""
        # 这里可以接入更复杂的NLP，暂时用基础方法
        import re
        # 提取中文词汇（2-4个字）
        words = re.findall(r'[\u4e00-\u9fa5]{2,4}', self.content)
        # 统计词频
        from collections import Counter
        word_freq = Counter(words)
        # 过滤常见词，取前10
        stopwords = {'这个', '那个', '可以', '应该', '因为', '所以', '如果', '但是', '还是', '或者', '什么', '怎么', '如何', '为什么'}
        keywords = [w for w, c in word_freq.most_common(20) if w not in stopwords and len(w) >= 2][:10]
        return keywords[:10]
    
    def split_into_parts(self, num_parts: int = 10) -> List[Dict]:
        """将文章拆分为多个部分"""
        # 按段落拆分
        paragraphs = [p.strip() for p in self.content.split('\n\n') if p.strip()]
        
        if len(paragraphs) <= num_parts:
            # 如果段落不够，按句子拆分
            parts = []
            for para in paragraphs:
                sentences = self._split_sentences(para)
                parts.extend([{'text': s, 'type': 'sentence'} for s in sentences])
        else:
            parts = [{'text': p, 'type': 'paragraph'} for p in paragraphs]
        
        # 合并成指定数量的部分
        result = []
        items_per_part = max(1, len(parts) // num_parts)
        
        for i in range(num_parts):
            start_idx = i * items_per_part
            end_idx = start_idx + items_per_part if i < num_parts - 1 else len(parts)
            part_parts = parts[start_idx:end_idx]
            
            if part_parts:
                combined_text = '\n\n'.join([p['text'] for p in part_parts])
                result.append({
                    'index': i + 1,
                    'content': combined_text,
                    'word_count': len(combined_text)
                })
        
        return result[:num_parts]
    
    def _split_sentences(self, text: str) -> List[str]:
        """简单的句子拆分"""
        import re
        # 按中文标点符号拆分
        sentences = re.split(r'[。！？\n]', text)
        return [s.strip() for s in sentences if s.strip() and len(s.strip()) > 5]
    
    def generate_for_platform(self, platform: str) -> List[Dict]:
        """为指定平台生成内容"""
        if platform not in PLATFORM_CONFIGS:
            raise ValueError(f"不支持的平台: {platform}")
        
        config = PLATFORM_CONFIGS[platform]
        parts = self.split_into_parts(10)
        
        results = []
        for part in parts:
            # 生成标题
            title = self._generate_title(part['content'], part['index'], config)
            
            # 生成正文
            content = self._format_content(part['content'], config)
            
            # 生成标签
            hashtags = self._generate_hashtags(config) if config['hashtags'] else []
            
            results.append({
                'platform': platform,
                'platform_name': config['name'],
                'index': part['index'],
                'title': title,
                'content': content,
                'hashtags': hashtags,
                'emoji': config['emoji'],
                'word_count': part['word_count'],
            })
        
        return results
    
    def _generate_title(self, content: str, index: int, config: Dict) -> str:
        """生成标题"""
        # 提取第一句话作为标题基础
        first_line = content.split('\n')[0][:30]
        
        if config['name'] == '小红书':
            emoji = "✨"
            prefix = ["干货分享", "必看", "保姆级教程", "建议收藏"][index % 4]
            return f"{emoji} {prefix}！{first_line}..."
        elif config['name'] == '抖音':
            hooks = ["你绝对想不到", "这招绝了", "90%的人都不知道", "后悔没早知道"]
            return f"{hooks[index % 4]}！{first_line}？"
        elif config['name'] == 'B站专栏':
            return f"【干货Part{index}】{first_line}"
        else:  # 公众号
            return f"{self.title}（{index}/10）"
    
    def _format_content(self, content: str, config: Dict) -> str:
        """格式化内容"""
        # 截断到最大长度
        if len(content) > config['max_length']:
            content = content[:config['max_length']] + "..."
        
        # 添加emoji
        if config['emoji']:
            lines = content.split('\n')
            formatted_lines = []
            for i, line in enumerate(lines):
                if line.strip():
                    emoji_char = config['emoji'][i % len(config['emoji'])]
                    formatted_lines.append(f"{emoji_char} {line}")
            content = '\n'.join(formatted_lines)
        
        return content
    
    def _generate_hashtags(self, config: Dict) -> List[str]:
        """生成话题标签"""
        base_tags = ['#干货分享', '#实用技巧', '#知识科普']
        keyword_tags = [f"#{kw}" for kw in self.keywords[:3]]
        return base_tags + keyword_tags

def main():
    parser = argparse.ArgumentParser(description='SEO内容矩阵工具')
    parser.add_argument('--article', '-a', help='文章文件路径')
    parser.add_argument('--text', '-t', help='直接输入文章文本')
    parser.add_argument('--platform', '-p', default='xiaohongshu', 
                       choices=['xiaohongshu', 'douyin', 'bilibili', 'wechat', 'all'],
                       help='目标平台')
    parser.add_argument('--output', '-o', help='输出目录')
    
    args = parser.parse_args()
    
    # 读取文章
    if args.text:
        splitter = ArticleSplitter(article_text=args.text)
    elif args.article:
        splitter = ArticleSplitter(article_path=args.article)
    else:
        # 示例文章
        sample_text = """# 如何用AI提高工作效率

## 什么是AI工具
AI工具是利用人工智能技术帮助我们完成各种任务的软件和应用。它们可以自动化重复性工作，提供智能建议，大大提高我们的工作效率。

## AI工具的分类
目前市面上的AI工具主要分为以下几类：
1. 文字处理类：如ChatGPT、Claude等，可以帮助写作、翻译、总结
2. 图像生成类：如Midjourney、Stable Diffusion等，可以生成各种图片
3. 数据分析类：可以帮助处理和分析大量数据
4. 自动化类：可以自动执行重复性任务

## 如何选择合适的AI工具
选择AI工具时需要考虑以下几点：
- 你的具体需求是什么
- 工具的易用性
- 价格是否合理
- 是否有良好的技术支持

## AI工具的实际应用场景
1. 内容创作：写文章、生成社交媒体内容
2. 客户服务：自动回复客户咨询
3. 数据分析：快速处理和分析业务数据
4. 设计辅助：快速生成设计稿

## 使用AI工具的注意事项
- AI只是辅助工具，不能完全替代人类
- 需要对AI生成的内容进行审核和调整
- 注意保护数据隐私和安全
- 持续学习新工具的使用方法

## 总结
AI工具正在改变我们的工作方式，掌握这些工具可以让我们在竞争中保持优势。建议从简单的工具开始，逐步深入学习和应用。
"""
        splitter = ArticleSplitter(article_text=sample_text)
    
    print(f"📖 标题: {splitter.title}")
    print(f"🔑 关键词: {', '.join(splitter.keywords)}")
    print()
    
    # 生成内容
    platforms = ['xiaohongshu', 'douyin', 'bilibili', 'wechat'] if args.platform == 'all' else [args.platform]
    
    all_results = []
    for platform in platforms:
        print(f"\n{'='*50}")
        print(f"📱 平台: {PLATFORM_CONFIGS[platform]['name']}")
        print(f"{'='*50}\n")
        
        results = splitter.generate_for_platform(platform)
        all_results.extend(results)
        
        for r in results:
            print(f"\n--- 第{r['index']}条 ---")
            print(f"标题: {r['title']}")
            print(f"内容: {r['content'][:200]}...")
            if r['hashtags']:
                print(f"标签: {' '.join(r['hashtags'])}")
    
    # 保存结果
    if args.output:
        os.makedirs(args.output, exist_ok=True)
        
        # 保存JSON
        json_path = os.path.join(args.output, f"content_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json")
        with open(json_path, 'w', encoding='utf-8') as f:
            json.dump({
                'source': {'title': splitter.title, 'keywords': splitter.keywords},
                'contents': all_results
            }, f, ensure_ascii=False, indent=2)
        
        # 保存各平台的Markdown文件
        for platform in platforms:
            results = [r for r in all_results if r['platform'] == platform]
            md_path = os.path.join(args.output, f"{platform}_content.md")
            with open(md_path, 'w', encoding='utf-8') as f:
                f.write(f"# {PLATFORM_CONFIGS[platform]['name']}内容矩阵\n\n")
                for r in results:
                    f.write(f"## {r['index']}. {r['title']}\n\n")
                    f.write(f"{r['content']}\n\n")
                    if r['hashtags']:
                        f.write(f"{' '.join(r['hashtags'])}\n\n")
                    f.write("---\n\n")
        
        print(f"\n✅ 结果已保存到: {args.output}")
        print(f"   - JSON: {json_path}")
        print(f"   - Markdown: 各平台内容已分别保存")

if __name__ == '__main__':
    main()
