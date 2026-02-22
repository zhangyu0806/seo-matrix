#!/usr/bin/env python3
"""
PDF到Anki卡片生成工具 v2
改进版：更智能的提取和卡片生成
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
        self.sections = []  # 小节

    def extract_structure(self):
        """提取文档结构（章节+小节）"""
        print(f"正在解析：{self.pdf_path.name}")

        try:
            with pdfplumber.open(self.pdf_path) as pdf:
                print(f"总页数：{len(pdf.pages)}")

                for i, page in enumerate(pdf.pages, 1):
                    text = page.extract_text()
                    if not text:
                        continue

                    lines = text.split('\n')

                    for line in lines:
                        line = line.strip()
                        if not line:
                            continue

                        # 识别章节标题（扩展格式）
                        if re.match(r'^(第[一二三四五六七八九十\d]+章|Chapter\s+\d+|第[一二三四五六七八九十\d]+节|§\d+|\d+\.\s+)', line):
                            self.chapters.append({
                                'page': i,
                                'title': line,
                                'level': self._get_level(line)
                            })

                        # 识别小节
                        elif re.match(r'^(\d+\.\d+|\d+\.\d+\.\d+|[一二三四五六七八九十]+、)', line):
                            self.sections.append({
                                'page': i,
                                'title': line,
                                'level': self._get_level(line)
                            })

            print(f"✓ 找到 {len(self.chapters)} 个章节，{len(self.sections)} 个小节")
            return self.chapters + self.sections

        except Exception as e:
            print(f"错误：{e}")
            return []

    def _get_level(self, title):
        """判断章节级别"""
        if re.match(r'^第[一二三四五六七八九十\d]+章|Chapter\s+\d+', title):
            return 1
        elif re.match(r'^\d+\.\d+\.\d+', title):
            return 3
        else:
            return 2

    def extract_key_points_v2(self):
        """改进的重点提取算法"""
        print("\n正在提取重点内容（v2算法）...")

        try:
            with pdfplumber.open(self.pdf_path) as pdf:
                current_section = None
                page_buffer = []

                for i, page in enumerate(pdf.pages, 1):
                    text = page.extract_text()
                    if not text:
                        continue

                    # 检查是否是新章节
                    all_sections = self.chapters + self.sections
                    for section in all_sections:
                        if section['page'] == i and section['title'] in text:
                            # 保存前一节的内容（用旧的section标签）
                            if page_buffer and current_section:
                                self._process_page_buffer(page_buffer, current_section)
                                page_buffer = []
                            current_section = section

                    page_buffer.append(text)

                # 处理最后一节
                if page_buffer and current_section:
                    self._process_page_buffer(page_buffer, current_section)

            print(f"✓ 提取了 {len(self.key_points)} 个重点")
            return self.key_points

        except Exception as e:
            print(f"错误：{e}")
            return []

    def _process_page_buffer(self, page_buffer, section):
        """处理一节的内容"""
        text = '\n'.join(page_buffer)
        lines = text.split('\n')

        for line in lines:
            line = line.strip()
            if not line or len(line) < 8:
                continue

            # 扩展的关键词识别
            importance_keywords = [
                '重要', '关键', '核心', '注意', '必须', '应该',
                '记住', '特别是', '尤其', '重点', '要点',
                '主要', '基本', '基础', '定义', '概念'
            ]

            definition_patterns = [
                r'.+(是|指|定义为|所谓|意味着|即).+',
                r'.+(包括|包含|分为|可分为).+',
            ]

            # 识别重要内容
            is_important = any(kw in line for kw in importance_keywords)
            is_definition = any(re.search(pattern, line) for pattern in definition_patterns)
            is_list = re.match(r'^[\d\-\•\●○◆]\s+', line)

            if is_important or is_definition or is_list:
                self.key_points.append({
                    'section': section['title'],
                    'content': line,
                    'type': 'important' if is_important else ('definition' if is_definition else 'list')
                })

class AnkiCardGenerator:
    """Anki卡片生成器 v2"""

    def __init__(self):
        self.cards = []

    def generate_cards_v2(self, key_points):
        """改进的卡片生成算法"""
        print("\n生成Anki卡片（v2算法）...")

        for point in key_points:
            content = point['content']
            section = point['section']
            ptype = point['type']

            if ptype == 'definition':
                # 定义 → 正反两面卡片
                self._create_definition_card(content, section)
            elif ptype == 'important':
                # 重点 → 填空题
                self._create_cloze_card(content, section)
            elif ptype == 'list':
                # 列表 → 分类题
                self._create_list_card(content, section)

        print(f"✓ 生成了 {len(self.cards)} 张卡片")
        return self.cards

    def _create_definition_card(self, content, section):
        """创建定义卡片"""
        # 尝试分割定义
        for separator in ['是', '指', '定义为', '即']:
            if separator in content:
                parts = content.split(separator, 1)
                if len(parts) == 2:
                    term = parts[0].strip()
                    definition = parts[1].strip()

                    self.cards.append({
                        'type': 'basic',
                        'front': f"{term}是什么？",
                        'back': f"{term}{separator}{definition}",
                        'tags': [section, '定义'],
                        'deck': 'Default'
                    })
                    return

    def _create_cloze_card(self, content, section):
        """创建填空卡片"""
        # 找关键词（2-4个字的词）
        words = re.findall(r'[\u4e00-\u9fff]{2,4}', content)

        if words:
            # 选择最长的词作为空
            key_word = max(words, key=len)

            self.cards.append({
                'type': 'cloze',
                'front': content.replace(key_word, '{{c1::' + key_word + '}}'),
                'back': content,
                'tags': [section, '填空'],
                'deck': 'Default'
            })

    def _create_list_card(self, content, section):
        """创建列表卡片"""
        # 移除列表符号
        clean_content = re.sub(r'^[\d\-\•\●○◆]\s+', '', content)

        if len(clean_content) < 100:
            self.cards.append({
                'type': 'basic',
                'front': f"以下属于哪一类？\n{clean_content}",
                'back': clean_content,
                'tags': [section, '分类'],
                'deck': 'Default'
            })

    def save_anki_format(self, output_path):
        """保存为Anki导入格式"""
        output_path = Path(output_path)
        output_path.parent.mkdir(parents=True, exist_ok=True)

        try:
            with open(output_path, 'w', encoding='utf-8') as f:
                for card in self.cards:
                    front = card['front'].replace('\t', ' ').replace('\n', ' ')
                    back = card['back'].replace('\t', ' ').replace('\n', ' ')
                    tags = ' '.join(card['tags'])

                    f.write(f"{front}\t{back}\t{tags}\n")

            print(f"\n✓ 已保存Anki卡片：{output_path}")
            print(f"  卡片数：{len(self.cards)}")

            # 统计卡片类型
            card_types = {}
            for card in self.cards:
                ctype = card['type']
                card_types[ctype] = card_types.get(ctype, 0) + 1

            print(f"  类型分布：{card_types}")
            return True

        except Exception as e:
            print(f"保存失败：{e}")
            return False

    def preview_cards(self, limit=5):
        """预览前N张卡片"""
        print(f"\n预览前{min(limit, len(self.cards))}张卡片：")
        print("=" * 60)

        for i, card in enumerate(self.cards[:limit], 1):
            print(f"\n【卡片 {i}】({card['type']})")
            print(f"问题：{card['front'][:80]}...")
            print(f"答案：{card['back'][:80]}...")
            print(f"标签：{card['tags']}")

def process_pdf_to_anki_v2(pdf_path, output_path):
    """完整的处理流程（v2）"""
    print(f"\n{'='*60}")
    print(f"PDF → Anki卡片生成 v2")
    print(f"{'='*60}")

    # 解析结构
    parser = PDFParser(pdf_path)
    structure = parser.extract_structure()

    if not structure:
        print("警告：未找到文档结构，使用全文档模式")

    # 提取重点
    key_points = parser.extract_key_points_v2()

    if not key_points:
        print("警告：未提取到重点内容")
        return False

    # 生成卡片
    generator = AnkiCardGenerator()
    generator.generate_cards_v2(key_points)

    # 预览
    generator.preview_cards(limit=3)

    # 保存
    success = generator.save_anki_format(output_path)

    if success:
        print(f"\n{'='*60}")
        print(f"✓ 处理完成！")
        print(f"  输入：{pdf_path}")
        print(f"  输出：{output_path}")
        print(f"  卡片数：{len(generator.cards)}")
        print(f"{'='*60}")

    return success

def main():
    if len(sys.argv) < 2:
        print("用法：python anki_generator_v2.py input.pdf [output.txt]")
        print("\n示例：")
        print("  python anki_generator_v2.py textbook.pdf")
        print("  python anki_generator_v2.py textbook.pdf cards.txt")
        sys.exit(1)

    input_pdf = sys.argv[1]

    if len(sys.argv) >= 3:
        output_txt = sys.argv[2]
    else:
        output_txt = Path(input_pdf).stem + "_anki.txt"

    process_pdf_to_anki_v2(input_pdf, output_txt)

if __name__ == "__main__":
    main()
