#!/usr/bin/env python3
"""
PDF到Anki卡片生成工具
功能：从PDF教材中提取重点，生成Anki学习卡片
"""

import pdfplumber
import re
from pathlib import Path
import json
import sys

class PDFParser:
    """PDF解析器"""
    
    def __init__(self, pdf_path):
        self.pdf_path = Path(pdf_path)
        self.chapters = []
        self.key_points = []
    
    def extract_chapters(self):
        """提取章节结构"""
        print(f"正在解析：{self.pdf_path.name}")
        
        try:
            with pdfplumber.open(self.pdf_path) as pdf:
                print(f"总页数：{len(pdf.pages)}")
                
                for i, page in enumerate(pdf.pages, 1):
                    text = page.extract_text()
                    if not text:
                        continue
                    
                    # 查找章节标题（常见格式）
                    # 第X章、Chapter X、1.1、1.1.1等
                    lines = text.split('\n')
                    
                    for line in lines:
                        line = line.strip()
                        if not line:
                            continue
                        
                        # 识别章节标题
                        if re.match(r'^(第[一二三四五六七八九十\d]+章|Chapter\s+\d+|\d+\.\d+)', line):
                            self.chapters.append({
                                'page': i,
                                'title': line,
                                'level': self._get_chapter_level(line)
                            })
            
            print(f"✓ 找到 {len(self.chapters)} 个章节")
            return self.chapters
            
        except Exception as e:
            print(f"错误：{e}")
            return []
    
    def _get_chapter_level(self, title):
        """判断章节级别"""
        if re.match(r'^第[一二三四五六七八九十\d]+章', title):
            return 1
        elif re.match(r'^\d+\.\d+\.\d+', title):
            return 3
        else:
            return 2
    
    def extract_key_points(self, max_points_per_chapter=10):
        """提取重点内容"""
        print("\n正在提取重点内容...")
        
        try:
            with pdfplumber.open(self.pdf_path) as pdf:
                current_chapter = None
                
                for i, page in enumerate(pdf.pages, 1):
                    text = page.extract_text()
                    if not text:
                        continue
                    
                    # 检查是否是新一章
                    for chapter in self.chapters:
                        if chapter['page'] == i:
                            current_chapter = chapter
                    
                    if not current_chapter:
                        continue
                    
                    # 提取重点（简单启发式算法）
                    lines = text.split('\n')
                    points = self._extract_points_from_page(lines, current_chapter)
                    
                    if points:
                        self.key_points.extend(points)
                
            print(f"✓ 提取了 {len(self.key_points)} 个重点")
            return self.key_points
            
        except Exception as e:
            print(f"错误：{e}")
            return []
    
    def _extract_points_from_page(self, lines, chapter):
        """从单页提取重点（启发式算法）"""
        points = []
        
        for line in lines:
            line = line.strip()
            if not line or len(line) < 10:
                continue
            
            # 跳过标题
            if re.match(r'^第[一二三四五六七八九十\d]+章', line):
                continue
            
            # 识别重点标记
            if any(keyword in line for keyword in ['重要', '关键', '核心', '注意', '必须', '应该', '例如', '比如']):
                points.append({
                    'chapter': chapter['title'],
                    'content': line,
                    'type': 'concept'
                })
            
            # 识别定义
            if re.search(r'.+(是|指|定义为|所谓).+', line):
                points.append({
                    'chapter': chapter['title'],
                    'content': line,
                    'type': 'definition'
                })
            
            # 识别列表项
            if re.match(r'^[\d\-\•\●]\s+', line):
                points.append({
                    'chapter': chapter['title'],
                    'content': line,
                    'type': 'list'
                })
        
        return points[:10]  # 每页最多10个重点

class AnkiCardGenerator:
    """Anki卡片生成器"""
    
    def __init__(self):
        self.cards = []
    
    def generate_qa_cards(self, key_points):
        """生成问答卡片"""
        print("\n生成问答卡片...")
        
        for point in key_points:
            content = point['content']
            chapter = point['chapter']
            
            # 简单的问答生成规则
            if '是' in content or '指' in content:
                # 定义类 → 生成填空题
                question = content.replace('是', '_____')
                question = question.replace('指', '_____')
                
                self.cards.append({
                    'type': 'qa',
                    'front': question,
                    'back': content,
                    'tags': [chapter, '定义'],
                    'deck': 'Default'
                })
            
            elif len(content) < 100:
                # 短句 → 生成概念题
                words = content.split()
                if len(words) > 3:
                    # 隐藏关键词
                    key_word = words[len(words)//2]
                    question = content.replace(key_word, '_____')
                    
                    self.cards.append({
                        'type': 'qa',
                        'front': question,
                        'back': content,
                        'tags': [chapter, '概念'],
                        'deck': 'Default'
                    })
        
        print(f"✓ 生成了 {len(self.cards)} 张卡片")
        return self.cards
    
    def generate_cloze_cards(self, key_points):
        """生成填空卡片"""
        print("\n生成填空卡片...")
        
        for point in key_points:
            content = point['content']
            chapter = point['chapter']
            
            if len(content) < 50:
                continue
            
            # 找关键词（简单的启发式）
            words = re.findall(r'[\u4e00-\u9fff]{2,4}', content)
            
            if words:
                # 隐藏最长的词
                key_word = max(words, key=len)
                
                self.cards.append({
                    'type': 'cloze',
                    'front': content.replace(key_word, '{{c1::' + key_word + '}}'),
                    'back': content,
                    'tags': [chapter, '填空'],
                    'deck': 'Default'
                })
        
        print(f"✓ 生成了 {len(self.cards)} 张填空卡片")
        return self.cards
    
    def save_anki_format(self, output_path):
        """保存为Anki导入格式（TSV）"""
        output_path = Path(output_path)
        output_path.parent.mkdir(parents=True, exist_ok=True)
        
        try:
            with open(output_path, 'w', encoding='utf-8') as f:
                for card in self.cards:
                    # Anki TSV格式：front\tback\ttags
                    front = card['front'].replace('\t', ' ')
                    back = card['back'].replace('\t', ' ')
                    tags = ' '.join(card['tags'])
                    
                    f.write(f"{front}\t{back}\t{tags}\n")
            
            print(f"\n✓ 已保存Anki卡片：{output_path}")
            print(f"  卡片数：{len(self.cards)}")
            return True
            
        except Exception as e:
            print(f"保存失败：{e}")
            return False

def process_pdf_to_anki(pdf_path, output_path):
    """完整的处理流程"""
    print(f"\n{'='*50}")
    print(f"PDF → Anki卡片生成")
    print(f"{'='*50}")
    
    # 解析PDF
    parser = PDFParser(pdf_path)
    chapters = parser.extract_chapters()
    
    if not chapters:
        print("警告：未找到章节结构，使用全文档模式")
    
    # 提取重点
    key_points = parser.extract_key_points()
    
    if not key_points:
        print("警告：未提取到重点内容")
        return False
    
    # 生成卡片
    generator = AnkiCardGenerator()
    generator.generate_qa_cards(key_points)
    generator.generate_cloze_cards(key_points)
    
    # 保存
    success = generator.save_anki_format(output_path)
    
    if success:
        print(f"\n{'='*50}")
        print(f"✓ 处理完成！")
        print(f"  输入：{pdf_path}")
        print(f"  输出：{output_path}")
        print(f"  卡片数：{len(generator.cards)}")
        print(f"{'='*50}")
    
    return success

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("用法：python pdf_to_anki.py input.pdf output.txt")
        sys.exit(1)
    
    input_pdf = sys.argv[1]
    
    if len(sys.argv) >= 3:
        output_txt = sys.argv[2]
    else:
        output_txt = Path(input_pdf).stem + "_anki.txt"
    
    process_pdf_to_anki(input_pdf, output_txt)
