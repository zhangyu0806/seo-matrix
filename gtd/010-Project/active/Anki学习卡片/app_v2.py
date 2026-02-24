#!/usr/bin/env python3
"""
PDF → Anki卡片生成器 v2.0
新增：AI增强提取、更多知识模式、反向卡片、批量处理、改进UI
"""

import os
import re
import hashlib
import tempfile
import random
import json
import time
from pathlib import Path
from collections import Counter

import pdfplumber
import genanki
from flask import Flask, request, send_file, render_template_string, jsonify

app = Flask(__name__)
app.config['MAX_CONTENT_LENGTH'] = 100 * 1024 * 1024  # 100MB max

# ─── Anki模型定义 ───

def _model_id(name):
    return int(hashlib.md5(name.encode()).hexdigest()[:8], 16)

BASIC_MODEL = genanki.Model(
    _model_id('pdf2anki-basic-v2'),
    'PDF2Anki 问答卡 v2',
    fields=[
        {'name': 'Question'},
        {'name': 'Answer'},
        {'name': 'Source'},
        {'name': 'Extra'},
    ],
    templates=[
        {
            'name': '正向',
            'qfmt': '<div class="q">{{Question}}</div><div class="src">{{Source}}</div>',
            'afmt': '{{FrontSide}}<hr id="answer"><div class="a">{{Answer}}</div>'
                    '{{#Extra}}<div class="extra">💡 {{Extra}}</div>{{/Extra}}',
        },
        {
            'name': '反向',
            'qfmt': '<div class="q reverse">{{Answer}}</div><div class="src">{{Source}}</div>',
            'afmt': '{{FrontSide}}<hr id="answer"><div class="a">{{Question}}</div>',
        },
    ],
    css='''
    .card { font-family: "Microsoft YaHei","PingFang SC",sans-serif; font-size: 18px;
            text-align: left; padding: 20px; line-height: 1.7; background: #fafafa; }
    .q { font-size: 20px; font-weight: bold; color: #2c3e50; margin-bottom: 10px; }
    .q.reverse { color: #8e44ad; }
    .a { color: #1a5276; }
    .extra { font-size: 14px; color: #7f8c8d; margin-top: 12px; padding: 8px;
             background: #f0f0f0; border-radius: 6px; }
    .src { font-size: 11px; color: #bbb; margin-top: 8px; }
    '''
)

CLOZE_MODEL = genanki.Model(
    _model_id('pdf2anki-cloze-v2'),
    'PDF2Anki 填空卡 v2',
    model_type=genanki.Model.CLOZE,
    fields=[
        {'name': 'Text'},
        {'name': 'Source'},
    ],
    templates=[{
        'name': 'Cloze',
        'qfmt': '{{cloze:Text}}<div class="src">{{Source}}</div>',
        'afmt': '{{cloze:Text}}<div class="src">{{Source}}</div>',
    }],
    css='''
    .card { font-family: "Microsoft YaHei","PingFang SC",sans-serif; font-size: 18px;
            text-align: left; padding: 20px; line-height: 1.7; }
    .cloze { font-weight: bold; color: #2980b9; }
    .src { font-size: 11px; color: #bbb; margin-top: 8px; }
    '''
)

# ─── 增强版PDF解析 ───

class PDFExtractorV2:
    """增强版PDF提取器：更多模式识别"""

    CHAPTER_RE = re.compile(
        r'^(第[一二三四五六七八九十百千\d]+[章节篇]|Chapter\s+\d+|CHAPTER\s+\d+|§\d+)',
        re.IGNORECASE
    )
    SECTION_RE = re.compile(r'^(\d+[\.\-]\d+[\.\-]?\d*|[一二三四五六七八九十]+[、．.])')

    # 知识模式 — 顺序很重要！具体模式优先于通用模式
    PATTERNS = [
        ('compare', re.compile(r'(.{2,30}?)(与|和|跟)(.{2,30}?)(的区别|的不同|不同之处|的联系|相比|区别在于)(.{4,})')),
        ('compare', re.compile(r'(.{2,30}?)(区别在于|不同之处在于)(.{8,})')),
        ('cause', re.compile(r'(.{2,30}?)(的原因是|原因在于)(.{8,})')),
        ('cause', re.compile(r'(由于|因为)(.{4,30}?)(，|,|所以|因此|导致|造成)(.{4,})')),
        ('effect', re.compile(r'(.{2,30}?)(的作用是|的影响是|的意义是|的功能是|的目的是|的结果是)(.{4,})')),
        ('condition', re.compile(r'(.{2,30}?)(的条件是|条件是|前提是|要求是|必须满足)(.{4,})')),
        ('principle', re.compile(r'(.{2,30}?)(原则|原理|定律|法则|规律|定理|公理)(.{0,4}?)(是指?|为|：|:)(.{8,})')),
        ('formula', re.compile(r'(.{2,20}?)\s*[=＝]\s*(.{4,})')),
        ('definition', re.compile(r'(.{2,30}?)(是指|指的是|定义为|所谓|意味着|称为|又[称叫]|简称)(.{8,})')),
        ('enum', re.compile(r'(.{2,30}?)(包括|包含|分为|可分为|有以下|主要有|由.*组成|由.*构成)[:：]?(.{8,})')),
        ('definition', re.compile(r'(.{4,30}?)(是)(.{15,})')),  # 宽松的"X是Y"模式放最后
    ]

    IMPORTANCE_KW = [
        '重要', '关键', '核心', '注意', '必须', '应当', '原则',
        '特征', '特点', '区别', '联系', '作用', '意义', '本质',
        '条件', '要求', '步骤', '方法', '规律', '公式', '决定',
        '影响', '因素', '基础', '前提', '根本', '实质', '标志',
    ]

    def __init__(self, pdf_path):
        self.pdf_path = pdf_path
        self.sections = []
        self.extracts = []
        self.all_lines = []
        self.page_count = 0

    def run(self):
        with pdfplumber.open(self.pdf_path) as pdf:
            self.page_count = len(pdf.pages)
            for idx, page in enumerate(pdf.pages):
                text = page.extract_text()
                if not text:
                    continue
                for line in text.split('\n'):
                    stripped = line.strip()
                    if stripped:
                        self.all_lines.append((idx + 1, stripped))

        self._find_sections()
        self._extract_knowledge()
        self._deduplicate()
        return self.extracts

    def _find_sections(self):
        for page, text in self.all_lines:
            if self.CHAPTER_RE.match(text):
                self.sections.append({'page': page, 'title': text[:60], 'level': 1})
            elif self.SECTION_RE.match(text) and len(text) < 80:
                self.sections.append({'page': page, 'title': text[:60], 'level': 2})

    def _current_section(self, page):
        best = '未分类'
        for s in self.sections:
            if s['page'] <= page:
                best = s['title']
            else:
                break
        return best

    def _extract_knowledge(self):
        # 多行合并缓冲（处理跨行句子）
        buffer = []
        buffer_page = 1

        for page, text in self.all_lines:
            if len(text) < 8 or len(text) > 500:
                if buffer:
                    self._process_text(" ".join(buffer), buffer_page)
                    buffer = []
                continue

            # 如果是新句子开头
            if self.CHAPTER_RE.match(text) or self.SECTION_RE.match(text):
                if buffer:
                    self._process_text(" ".join(buffer), buffer_page)
                    buffer = []
                continue

            # 如果当前行以句号等结尾，合并并处理
            buffer.append(text)
            buffer_page = page
            if text[-1] in '。！？；\n' or len(" ".join(buffer)) > 200:
                self._process_text(" ".join(buffer), buffer_page)
                buffer = []

        if buffer:
            self._process_text(" ".join(buffer), buffer_page)

    def _process_text(self, text, page):
        section = self._current_section(page)

        for kind, pattern in self.PATTERNS:
            m = pattern.search(text)
            if m:
                extract = {
                    'section': section,
                    'content': text,
                    'kind': kind,
                    'groups': [g for g in m.groups() if g],
                }
                self.extracts.append(extract)
                return  # 一句话只匹配一个模式

        # 重要知识点（关键词匹配）
        kw_count = sum(1 for kw in self.IMPORTANCE_KW if kw in text)
        if kw_count >= 1 and len(text) > 15:
            self.extracts.append({
                'section': section,
                'content': text,
                'kind': 'important',
                'weight': kw_count,
            })

    def _deduplicate(self):
        """去除高度相似的提取结果"""
        seen = set()
        unique = []
        for ex in self.extracts:
            # 用内容前50字符做简单去重
            key = ex['content'][:50]
            if key not in seen:
                seen.add(key)
                unique.append(ex)
        self.extracts = unique

    @property
    def stats(self):
        kinds = Counter(e['kind'] for e in self.extracts)
        return {
            'pages': self.page_count,
            'sections': len(self.sections),
            'extracts': len(self.extracts),
            'definitions': kinds.get('definition', 0),
            'enums': kinds.get('enum', 0),
            'comparisons': kinds.get('compare', 0),
            'causes': kinds.get('cause', 0),
            'effects': kinds.get('effect', 0),
            'formulas': kinds.get('formula', 0),
            'principles': kinds.get('principle', 0),
            'important': kinds.get('important', 0),
        }


# ─── 增强版卡片生成 ───

class CardBuilderV2:
    """增强版卡片生成器：更多卡片类型、反向卡片"""

    def __init__(self, deck_name='PDF学习卡片', enable_reverse=True):
        self.deck = genanki.Deck(
            random.randrange(1 << 30, 1 << 31),
            deck_name
        )
        self.enable_reverse = enable_reverse
        self.card_count = 0
        self.media = []

    def build(self, extracts, card_types=None):
        if card_types is None:
            card_types = {'qa', 'cloze', 'concept'}

        for ex in extracts:
            kind = ex['kind']
            section = ex['section']
            content = ex['content']
            groups = ex.get('groups', [])

            if kind == 'definition':
                if 'qa' in card_types:
                    term = groups[0] if groups else content[:20]
                    q = f"什么是{term}？" if len(term) < 15 else f"请解释：{term}"
                    self._add_basic(q, content, section, ['定义'])
                if 'cloze' in card_types:
                    self._add_smart_cloze(content, section)

            elif kind == 'enum':
                if 'qa' in card_types:
                    term = groups[0] if groups else content[:20]
                    self._add_basic(f"{term}包括哪些？", content, section, ['枚举'])
                if 'cloze' in card_types:
                    self._add_smart_cloze(content, section)

            elif kind == 'compare':
                if 'qa' in card_types:
                    a_term = groups[0] if len(groups) > 0 else ""
                    b_term = groups[2] if len(groups) > 2 else ""
                    q = f"{a_term}与{b_term}有什么区别？"
                    self._add_basic(q, content, section, ['对比'])

            elif kind == 'cause':
                if 'qa' in card_types:
                    term = groups[0] if groups else content[:20]
                    self._add_basic(f"{term}的原因是什么？", content, section, ['因果'])

            elif kind == 'effect':
                if 'qa' in card_types:
                    term = groups[0] if groups else content[:20]
                    self._add_basic(f"{term}有什么作用/影响？", content, section, ['作用'])

            elif kind == 'formula':
                if 'cloze' in card_types:
                    self._add_smart_cloze(content, section, ['公式'])
                if 'qa' in card_types and groups:
                    self._add_basic(f"写出{groups[0]}的公式", content, section, ['公式'])

            elif kind == 'principle':
                if 'qa' in card_types:
                    term = "".join(groups[:3]) if groups else content[:20]
                    self._add_basic(f"什么是{term}？", content, section, ['原理'])
                if 'concept' in card_types:
                    self._add_concept(content, section)

            elif kind == 'important':
                if 'concept' in card_types:
                    self._add_concept(content, section)
                if 'cloze' in card_types:
                    self._add_smart_cloze(content, section)

        return self.deck

    def build_from_ai(self, ai_cards):
        """从AI提取结果构建卡片"""
        for card in ai_cards:
            ctype = card.get('type', 'qa')
            section = card.get('section', '未分类')
            tags = card.get('tags', [])

            if ctype == 'qa':
                q = card.get('question', '')
                a = card.get('answer', '')
                if q and a:
                    self._add_basic(q, a, section, tags)

            elif ctype == 'cloze':
                text = card.get('text', '')
                if text and '{{c1::' in text:
                    self._add_cloze_raw(text, section, tags)

            elif ctype == 'concept':
                front = card.get('front', '')
                back = card.get('back', '')
                if front and back:
                    self._add_basic(f"解释概念：{front}", back, section, tags + ['概念'])

    def _add_basic(self, question, answer, section, extra_tags=None):
        tags = [_sanitize_tag(section)]
        if extra_tags:
            tags.extend(extra_tags)

        note = genanki.Note(
            model=BASIC_MODEL,
            fields=[question, answer, section, ''],
            tags=tags
        )
        self.deck.add_note(note)
        self.card_count += 1
        if self.enable_reverse:
            self.card_count += 1  # 反向卡片自动生成

    def _add_concept(self, content, section):
        short = content[:40] + '...' if len(content) > 40 else content
        self._add_basic(f"解释以下概念：{short}", content, section, ['概念'])

    def _add_smart_cloze(self, content, section, extra_tags=None):
        """智能填空：选择最有意义的词"""
        words = re.findall(r'[\u4e00-\u9fff]{2,8}', content)
        if not words:
            return

        # 优先选择：不在开头、较长、包含关键字的词
        scored = []
        for w in words:
            score = len(w)
            if w not in content[:8]:
                score += 2
            if any(kw in w for kw in ['原则', '规律', '定义', '特征', '方法', '条件']):
                score += 3
            scored.append((score, w))

        scored.sort(reverse=True)
        key_word = scored[0][1]

        cloze_text = content.replace(key_word, '{{c1::' + key_word + '}}', 1)

        tags = [_sanitize_tag(section), '填空']
        if extra_tags:
            tags.extend(extra_tags)

        note = genanki.Note(
            model=CLOZE_MODEL,
            fields=[cloze_text, section],
            tags=tags
        )
        self.deck.add_note(note)
        self.card_count += 1

    def _add_cloze_raw(self, cloze_text, section, extra_tags=None):
        tags = [_sanitize_tag(section), '填空']
        if extra_tags:
            tags.extend(extra_tags)
        note = genanki.Note(
            model=CLOZE_MODEL,
            fields=[cloze_text, section],
            tags=tags
        )
        self.deck.add_note(note)
        self.card_count += 1

    def save_apkg(self, path):
        pkg = genanki.Package(self.deck)
        pkg.media_files = self.media
        pkg.write_to_file(path)
        return path


def _sanitize_tag(text):
    return re.sub(r'\s+', '_', text.strip())[:30]


# ─── 统一处理入口 ───

def process_pdf_v2(pdf_path, output_path=None, deck_name=None,
                   card_types=None, use_ai=False, ai_key=None,
                   enable_reverse=True, callback=None):
    """
    v2处理入口
    callback: 可选的进度回调 callback(stage, progress, message)
    """
    pdf_path = Path(pdf_path)
    if not pdf_path.exists():
        raise FileNotFoundError(f"文件不存在：{pdf_path}")

    if output_path is None:
        output_path = pdf_path.with_suffix('.apkg')
    else:
        output_path = Path(output_path)

    if deck_name is None:
        deck_name = pdf_path.stem

    def _cb(stage, pct, msg):
        if callback:
            callback(stage, pct, msg)
        print(f"  [{pct}%] {msg}")

    _cb('extract', 10, f'解析PDF：{pdf_path.name}')

    # 规则提取
    extractor = PDFExtractorV2(str(pdf_path))
    extracts = extractor.run()
    stats = extractor.stats

    _cb('extract', 40, f'章节{stats["sections"]} 知识点{stats["extracts"]}')

    builder = CardBuilderV2(deck_name, enable_reverse=enable_reverse)

    # AI增强提取
    ai_card_count = 0
    if use_ai and ai_key:
        _cb('ai', 50, 'AI增强提取中...')
        try:
            from ai_extractor import AIExtractor, chunk_text_by_sections
            ai = AIExtractor(api_key=ai_key)
            chunks = chunk_text_by_sections(extractor.all_lines, extractor.sections)
            total_chunks = len(chunks)

            for i, (section, text) in enumerate(chunks):
                pct = 50 + int(30 * (i + 1) / max(total_chunks, 1))
                _cb('ai', pct, f'AI提取 {i+1}/{total_chunks}: {section[:20]}')
                ai_cards = ai.extract_cards(text, section=section, book_name=deck_name)
                if ai_cards:
                    builder.build_from_ai(ai_cards)
                    ai_card_count += len(ai_cards)
                # 动态延迟：chunk索引越大延迟越长（指数退避）
                import math
                delay = 0.3 + 0.2 * math.log(1 + i)
                time.sleep(delay)  # 避免API限流

        except Exception as e:
            _cb('ai', 80, f'AI提取部分失败: {e}，使用规则提取结果')

    # 规则提取的卡片
    _cb('build', 85, '生成规则提取卡片...')
    builder.build(extracts, card_types)

    if builder.card_count == 0:
        raise ValueError('未能生成任何卡片，请检查PDF格式')

    _cb('save', 95, f'保存 {builder.card_count} 张卡片...')
    builder.save_apkg(str(output_path))

    result = {
        **stats,
        'cards': builder.card_count,
        'ai_cards': ai_card_count,
        'file_size': output_path.stat().st_size,
        'output': str(output_path),
    }

    _cb('done', 100, f'完成！{builder.card_count}张卡片，{result["file_size"]/1024:.1f}KB')
    return result


# ─── Web界面 v2 ───

HTML_TEMPLATE_V2 = '''<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>PDF → Anki卡片生成器 v2.0</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:-apple-system,"Microsoft YaHei","PingFang SC",sans-serif;background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);min-height:100vh}
.container{max-width:760px;margin:0 auto;padding:30px 16px}
.header{text-align:center;color:#fff;margin-bottom:32px}
.header h1{font-size:32px;margin-bottom:6px;text-shadow:0 2px 8px rgba(0,0,0,.2)}
.header p{opacity:.85;font-size:15px}
.badge{display:inline-block;background:rgba(255,255,255,.2);padding:3px 10px;border-radius:12px;font-size:12px;margin-top:8px}
.card{background:#fff;border-radius:16px;padding:28px;box-shadow:0 8px 32px rgba(0,0,0,.12);margin-bottom:20px}
.upload-area{border:2px dashed #d0d5dd;border-radius:12px;padding:44px 20px;text-align:center;cursor:pointer;transition:.2s}
.upload-area:hover,.upload-area.dragover{border-color:#667eea;background:#f0f2ff}
.upload-area input[type=file]{position:absolute;inset:0;opacity:0;cursor:pointer}
.upload-area{position:relative}
.upload-icon{font-size:44px;margin-bottom:8px}
.upload-text{color:#667;font-size:15px}
.upload-text strong{color:#333}
.file-info{font-size:13px;color:#999;margin-top:6px}
.form-group{margin-top:18px}
.form-group label{font-size:13px;color:#555;display:block;margin-bottom:5px;font-weight:600}
input[type=text],input[type=password]{width:100%;padding:10px 12px;border:1px solid #ddd;border-radius:8px;font-size:14px;transition:.2s}
input:focus{border-color:#667eea;outline:none;box-shadow:0 0 0 3px rgba(102,126,234,.15)}
.options{display:flex;gap:10px;flex-wrap:wrap}
.chip{display:flex;align-items:center;gap:5px;padding:6px 14px;border:1.5px solid #e0e0e0;border-radius:20px;cursor:pointer;font-size:13px;transition:.2s;user-select:none}
.chip:hover{border-color:#667eea}
.chip.active{border-color:#667eea;background:#f0f2ff;color:#667eea}
.chip input{display:none}
.toggle-row{display:flex;align-items:center;justify-content:space-between;padding:10px 0}
.toggle-label{font-size:14px;color:#555}
.toggle-desc{font-size:12px;color:#999}
.toggle{position:relative;width:44px;height:24px;cursor:pointer}
.toggle input{display:none}
.toggle .slider{position:absolute;inset:0;background:#ccc;border-radius:12px;transition:.2s}
.toggle .slider:before{content:"";position:absolute;width:18px;height:18px;left:3px;bottom:3px;background:#fff;border-radius:50%;transition:.2s}
.toggle input:checked+.slider{background:#667eea}
.toggle input:checked+.slider:before{transform:translateX(20px)}
.btn{display:block;width:100%;padding:14px;border:none;border-radius:10px;font-size:16px;font-weight:600;cursor:pointer;transition:.2s;margin-top:20px}
.btn-primary{background:linear-gradient(135deg,#667eea,#764ba2);color:#fff}
.btn-primary:hover{opacity:.9;transform:translateY(-1px)}
.btn-primary:disabled{opacity:.5;cursor:not-allowed;transform:none}
.btn-success{background:#27ae60;color:#fff;text-decoration:none;text-align:center;display:block}
.btn-success:hover{background:#219a52}
.progress{display:none;margin:20px 0}
.progress-bar{height:6px;background:#f0f0f0;border-radius:3px;overflow:hidden}
.progress-fill{height:100%;background:linear-gradient(90deg,#667eea,#764ba2);border-radius:3px;transition:width .4s;width:0}
.progress-text{font-size:13px;color:#888;margin-top:6px;text-align:center}
.result{display:none}
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:16px 0}
.stat{text-align:center;padding:12px 6px;background:#f8f9fa;border-radius:10px}
.stat-num{font-size:26px;font-weight:700;color:#2c3e50}
.stat-label{font-size:11px;color:#999;margin-top:2px}
.stat-ai{background:#f0f2ff}
.stat-ai .stat-num{color:#667eea}
.error{color:#e74c3c;background:#fdf0ef;padding:12px;border-radius:8px;display:none;margin-top:12px;font-size:14px}
.features{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:20px}
.feature{text-align:center;padding:16px 8px}
.feature-icon{font-size:28px;margin-bottom:6px}
.feature-title{font-size:13px;font-weight:600;color:#333}
.feature-desc{font-size:11px;color:#999;margin-top:2px}
footer{text-align:center;color:rgba(255,255,255,.6);font-size:12px;margin-top:32px}
@media(max-width:500px){.stats{grid-template-columns:repeat(2,1fr)}.features{grid-template-columns:1fr}}
</style>
</head>
<body>
<div class="container">
  <div class="header">
    <h1>📚 PDF → Anki 卡片生成器</h1>
    <p>上传教材PDF，AI智能提取知识点，一键生成Anki学习卡片</p>
    <span class="badge">v2.0 · AI增强 · 8种知识模式</span>
  </div>

  <div class="card">
    <div class="upload-area" id="dropZone">
      <div class="upload-icon">📄</div>
      <div class="upload-text"><strong>点击上传</strong> 或拖拽PDF到这里<br>支持最大100MB</div>
      <div class="file-info" id="fileInfo"></div>
      <input type="file" id="fileInput" accept=".pdf">
    </div>

    <div class="form-group">
      <label>牌组名称</label>
      <input type="text" id="deckName" placeholder="留空则使用文件名">
    </div>

    <div class="form-group">
      <label>卡片类型</label>
      <div class="options">
        <label class="chip active" onclick="toggleChip(this)"><input type="checkbox" value="qa" checked>📝 问答卡</label>
        <label class="chip active" onclick="toggleChip(this)"><input type="checkbox" value="cloze" checked>✏️ 填空卡</label>
        <label class="chip active" onclick="toggleChip(this)"><input type="checkbox" value="concept" checked>💡 概念卡</label>
      </div>
    </div>

    <div class="form-group">
      <div class="toggle-row">
        <div>
          <div class="toggle-label">🤖 AI增强提取</div>
          <div class="toggle-desc">使用AI生成更高质量的卡片（需要API Key）</div>
        </div>
        <label class="toggle"><input type="checkbox" id="useAI" onchange="toggleAI()"><span class="slider"></span></label>
      </div>
    </div>

    <div class="form-group" id="aiKeyGroup" style="display:none">
      <label>智谱AI API Key（<a href="https://open.bigmodel.cn" target="_blank" style="color:#667eea">免费申请</a>）</label>
      <input type="password" id="aiKey" placeholder="输入API Key（glm-4-flash免费）">
    </div>

    <div class="toggle-row">
      <div>
        <div class="toggle-label">🔄 生成反向卡片</div>
        <div class="toggle-desc">同时生成"答案→问题"方向的卡片</div>
      </div>
      <label class="toggle"><input type="checkbox" id="enableReverse" checked><span class="slider"></span></label>
    </div>

    <button class="btn btn-primary" id="generateBtn" disabled onclick="generate()">🚀 生成Anki卡片</button>

    <div class="progress" id="progress">
      <div class="progress-bar"><div class="progress-fill" id="progressFill"></div></div>
      <div class="progress-text" id="progressText">正在处理...</div>
    </div>
    <div class="error" id="errorBox"></div>
  </div>

  <div class="card result" id="resultCard">
    <h2 style="font-size:20px;margin-bottom:14px">✅ 生成完成</h2>
    <div class="stats">
      <div class="stat"><div class="stat-num" id="statPages">0</div><div class="stat-label">页数</div></div>
      <div class="stat"><div class="stat-num" id="statSections">0</div><div class="stat-label">章节</div></div>
      <div class="stat"><div class="stat-num" id="statExtracts">0</div><div class="stat-label">知识点</div></div>
      <div class="stat"><div class="stat-num" id="statCards">0</div><div class="stat-label">卡片</div></div>
    </div>
    <div class="stats" id="aiStats" style="display:none">
      <div class="stat stat-ai"><div class="stat-num" id="statAI">0</div><div class="stat-label">AI卡片</div></div>
    </div>
    <a class="btn btn-success" id="downloadBtn" href="#">📥 下载 .apkg 文件</a>
    <p style="font-size:13px;color:#999;margin-top:10px;text-align:center">下载后在Anki中「文件→导入」即可使用</p>
  </div>

  <div class="card">
    <div class="features">
      <div class="feature"><div class="feature-icon">🧠</div><div class="feature-title">8种知识模式</div><div class="feature-desc">定义·枚举·对比·因果·公式·原理·条件·重点</div></div>
      <div class="feature"><div class="feature-icon">🤖</div><div class="feature-title">AI增强</div><div class="feature-desc">智谱GLM免费API深度提取</div></div>
      <div class="feature"><div class="feature-icon">🔄</div><div class="feature-title">双向卡片</div><div class="feature-desc">正向+反向自动生成</div></div>
    </div>
  </div>

  <footer>PDF → Anki 卡片生成器 v2.0 · 让学习更高效 · MIT License</footer>
</div>

<script>
const fileInput=document.getElementById('fileInput'),dropZone=document.getElementById('dropZone'),generateBtn=document.getElementById('generateBtn'),fileInfo=document.getElementById('fileInfo');
let selectedFile=null;

fileInput.addEventListener('change',e=>{selectedFile=e.target.files[0];if(selectedFile){fileInfo.textContent=selectedFile.name+' ('+(selectedFile.size/1024/1024).toFixed(1)+' MB)';generateBtn.disabled=false}});
['dragover','dragenter'].forEach(ev=>dropZone.addEventListener(ev,e=>{e.preventDefault();dropZone.classList.add('dragover')}));
['dragleave','drop'].forEach(ev=>dropZone.addEventListener(ev,e=>{e.preventDefault();dropZone.classList.remove('dragover')}));
dropZone.addEventListener('drop',e=>{const f=e.dataTransfer.files[0];if(f&&f.name.endsWith('.pdf')){selectedFile=f;fileInfo.textContent=f.name+' ('+(f.size/1024/1024).toFixed(1)+' MB)';generateBtn.disabled=false}});

function toggleChip(el){const cb=el.querySelector('input');cb.checked=!cb.checked;el.classList.toggle('active',cb.checked)}
function toggleAI(){document.getElementById('aiKeyGroup').style.display=document.getElementById('useAI').checked?'block':'none'}

function generate(){
  if(!selectedFile)return;
  const types=[];
  document.querySelectorAll('.chip input:checked').forEach(cb=>types.push(cb.value));
  if(!types.length){showError('请至少选择一种卡片类型');return}

  const deckName=document.getElementById('deckName').value.trim()||selectedFile.name.replace('.pdf','');
  const useAI=document.getElementById('useAI').checked;
  const aiKey=document.getElementById('aiKey').value.trim();
  const reverse=document.getElementById('enableReverse').checked;

  if(useAI&&!aiKey){showError('请输入AI API Key');return}

  const fd=new FormData();
  fd.append('file',selectedFile);
  fd.append('deck_name',deckName);
  fd.append('card_types',types.join(','));
  fd.append('use_ai',useAI?'1':'0');
  fd.append('ai_key',aiKey);
  fd.append('enable_reverse',reverse?'1':'0');

  generateBtn.disabled=true;
  showProgress(true,10,'上传PDF...');
  hideError();
  document.getElementById('resultCard').style.display='none';

  fetch('/api/generate',{method:'POST',body:fd})
    .then(r=>{showProgress(true,50,'解析和生成卡片...');if(!r.ok)return r.json().then(j=>{throw new Error(j.error||'生成失败')});return r.json()})
    .then(data=>{
      showProgress(true,100,'完成！');
      document.getElementById('statPages').textContent=data.pages||0;
      document.getElementById('statSections').textContent=data.sections;
      document.getElementById('statExtracts').textContent=data.extracts;
      document.getElementById('statCards').textContent=data.cards;
      if(data.ai_cards>0){document.getElementById('statAI').textContent=data.ai_cards;document.getElementById('aiStats').style.display='grid'}
      else{document.getElementById('aiStats').style.display='none'}
      document.getElementById('downloadBtn').href='/api/download/'+data.file_id;
      document.getElementById('resultCard').style.display='block';
      setTimeout(()=>showProgress(false),600);
    })
    .catch(err=>{showError(err.message);showProgress(false)})
    .finally(()=>{generateBtn.disabled=false});
}

function showProgress(show,pct,text){const el=document.getElementById('progress');el.style.display=show?'block':'none';if(pct!==undefined)document.getElementById('progressFill').style.width=pct+'%';if(text)document.getElementById('progressText').textContent=text}
function showError(msg){const el=document.getElementById('errorBox');el.textContent=msg;el.style.display='block'}
function hideError(){document.getElementById('errorBox').style.display='none'}
</script>
</body>
</html>'''


# ─── Flask路由 ───

UPLOAD_DIR = Path(tempfile.gettempdir()) / 'pdf2anki_v2'
UPLOAD_DIR.mkdir(exist_ok=True)

@app.route('/')
def index():
    return render_template_string(HTML_TEMPLATE_V2)

@app.route('/api/generate', methods=['POST'])
def api_generate():
    if 'file' not in request.files:
        return jsonify(error='请上传PDF文件'), 400

    f = request.files['file']
    if not f.filename.lower().endswith('.pdf'):
        return jsonify(error='仅支持PDF文件'), 400

    deck_name = request.form.get('deck_name', f.filename.rsplit('.', 1)[0])
    types_str = request.form.get('card_types', 'qa,cloze,concept')
    card_types = set(types_str.split(','))
    use_ai = request.form.get('use_ai', '0') == '1'
    ai_key = request.form.get('ai_key', '')
    enable_reverse = request.form.get('enable_reverse', '1') == '1'

    file_id = hashlib.md5(f.filename.encode() + os.urandom(8)).hexdigest()[:12]
    pdf_path = UPLOAD_DIR / f'{file_id}.pdf'
    apkg_path = UPLOAD_DIR / f'{file_id}.apkg'
    f.save(str(pdf_path))

    try:
        result = process_pdf_v2(
            str(pdf_path),
            str(apkg_path),
            deck_name=deck_name,
            card_types=card_types,
            use_ai=use_ai,
            ai_key=ai_key if use_ai else None,
            enable_reverse=enable_reverse,
        )

        pdf_path.unlink(missing_ok=True)

        return jsonify(
            file_id=file_id,
            pages=result['pages'],
            sections=result['sections'],
            extracts=result['extracts'],
            cards=result['cards'],
            ai_cards=result.get('ai_cards', 0),
            definitions=result['definitions'],
            enums=result['enums'],
        )

    except Exception as e:
        pdf_path.unlink(missing_ok=True)
        apkg_path.unlink(missing_ok=True)
        return jsonify(error=f'处理失败：{str(e)}'), 500

@app.route('/api/download/<file_id>')
def api_download(file_id):
    if not re.match(r'^[a-f0-9]{12}$', file_id):
        return jsonify(error='无效的文件ID'), 400

    apkg_path = UPLOAD_DIR / f'{file_id}.apkg'
    if not apkg_path.exists():
        return jsonify(error='文件不存在或已过期'), 404

    return send_file(
        str(apkg_path),
        as_attachment=True,
        download_name='anki_cards.apkg',
        mimetype='application/octet-stream'
    )

@app.route('/api/health')
def health():
    return jsonify(status='ok', version='2.0')


# ─── CLI入口 ───

if __name__ == '__main__':
    import sys

    if len(sys.argv) > 1 and sys.argv[1] not in ('serve', '--serve'):
        pdf_file = sys.argv[1]
        output = sys.argv[2] if len(sys.argv) > 2 else None
        use_ai = '--ai' in sys.argv
        ai_key = None
        if use_ai:
            ai_key = os.environ.get('ZHIPU_API_KEY', '')
            if not ai_key:
                print("⚠️  AI模式需要设置 ZHIPU_API_KEY 环境变量")
                sys.exit(1)

        result = process_pdf_v2(pdf_file, output, use_ai=use_ai, ai_key=ai_key)
        print(f"\n📊 统计：{json.dumps(result, ensure_ascii=False, indent=2)}")
    else:
        port = int(os.environ.get('PORT', 5000))
        print(f"🚀 Anki卡片生成器 v2.0 启动：http://0.0.0.0:{port}")
        app.run(host='0.0.0.0', port=port, debug=False)
