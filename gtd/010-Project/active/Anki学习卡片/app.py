#!/usr/bin/env python3
"""
PDF → Anki卡片生成器 MVP
Flask Web应用：上传PDF → 下载.apkg文件
支持：问答卡、填空卡、概念卡
"""

import os
import re
import hashlib
import tempfile
import random
from pathlib import Path

import pdfplumber
import genanki
from flask import Flask, request, send_file, render_template_string, jsonify

app = Flask(__name__)
app.config['MAX_CONTENT_LENGTH'] = 50 * 1024 * 1024  # 50MB max

# ─── Anki模型定义 ───

def _model_id(name):
    """生成稳定的模型ID"""
    return int(hashlib.md5(name.encode()).hexdigest()[:8], 16)

BASIC_MODEL = genanki.Model(
    _model_id('pdf2anki-basic-v1'),
    'PDF2Anki 问答卡',
    fields=[
        {'name': 'Question'},
        {'name': 'Answer'},
        {'name': 'Source'},
    ],
    templates=[{
        'name': 'Card 1',
        'qfmt': '<div class="question">{{Question}}</div><div class="source">{{Source}}</div>',
        'afmt': '{{FrontSide}}<hr id="answer"><div class="answer">{{Answer}}</div>',
    }],
    css='''
    .card { font-family: "Microsoft YaHei", "PingFang SC", sans-serif; font-size: 18px; text-align: left; padding: 20px; }
    .question { font-size: 20px; font-weight: bold; color: #333; margin-bottom: 10px; }
    .answer { color: #1a5276; line-height: 1.6; }
    .source { font-size: 12px; color: #999; margin-top: 8px; }
    '''
)

CLOZE_MODEL = genanki.Model(
    _model_id('pdf2anki-cloze-v1'),
    'PDF2Anki 填空卡',
    model_type=genanki.Model.CLOZE,
    fields=[
        {'name': 'Text'},
        {'name': 'Source'},
    ],
    templates=[{
        'name': 'Cloze',
        'qfmt': '{{cloze:Text}}<div class="source">{{Source}}</div>',
        'afmt': '{{cloze:Text}}<div class="source">{{Source}}</div>',
    }],
    css='''
    .card { font-family: "Microsoft YaHei", "PingFang SC", sans-serif; font-size: 18px; text-align: left; padding: 20px; }
    .cloze { font-weight: bold; color: #2980b9; }
    .source { font-size: 12px; color: #999; margin-top: 8px; }
    '''
)

# ─── PDF解析 ───

class PDFExtractor:
    """从PDF中提取结构化内容"""

    CHAPTER_RE = re.compile(
        r'^(第[一二三四五六七八九十百千\d]+[章节篇]|Chapter\s+\d+|CHAPTER\s+\d+|§\d+)',
        re.IGNORECASE
    )
    SECTION_RE = re.compile(r'^(\d+[\.\-]\d+[\.\-]?\d*|[一二三四五六七八九十]+[、．.])')
    DEFINITION_RE = re.compile(r'(.{4,30}?)(是指?|指的?是|定义为|即|所谓|意味着|称为)(.{8,})')
    ENUM_RE = re.compile(r'(.{4,30}?)(包括|包含|分为|可分为|有以下|主要有)[:：]?(.{8,})')

    IMPORTANCE_KW = [
        '重要', '关键', '核心', '注意', '必须', '应当', '原则',
        '特征', '特点', '区别', '联系', '作用', '意义', '本质',
        '条件', '要求', '步骤', '方法', '规律', '公式',
    ]

    def __init__(self, pdf_path):
        self.pdf_path = pdf_path
        self.sections = []   # [{page, title, level}]
        self.extracts = []   # [{section, content, kind}]

    def run(self):
        """完整提取流程"""
        with pdfplumber.open(self.pdf_path) as pdf:
            total = len(pdf.pages)
            all_lines = []  # (page_num, line_text)

            for idx, page in enumerate(pdf.pages):
                text = page.extract_text()
                if not text:
                    continue
                for line in text.split('\n'):
                    stripped = line.strip()
                    if stripped:
                        all_lines.append((idx + 1, stripped))

        # Pass 1: 识别章节结构
        self._find_sections(all_lines)

        # Pass 2: 提取知识点
        self._extract_knowledge(all_lines)

        return self.extracts

    def _find_sections(self, lines):
        for page, text in lines:
            if self.CHAPTER_RE.match(text):
                self.sections.append({'page': page, 'title': text[:60], 'level': 1})
            elif self.SECTION_RE.match(text) and len(text) < 80:
                self.sections.append({'page': page, 'title': text[:60], 'level': 2})

    def _current_section(self, page):
        """找到当前页所属的章节"""
        best = '未分类'
        for s in self.sections:
            if s['page'] <= page:
                best = s['title']
            else:
                break
        return best

    def _extract_knowledge(self, lines):
        for page, text in lines:
            if len(text) < 10 or len(text) > 300:
                continue
            section = self._current_section(page)

            # 定义句
            m = self.DEFINITION_RE.search(text)
            if m:
                self.extracts.append({
                    'section': section,
                    'content': text,
                    'kind': 'definition',
                    'term': m.group(1).strip(),
                    'connector': m.group(2),
                    'body': m.group(3).strip(),
                })
                continue

            # 枚举句
            m = self.ENUM_RE.search(text)
            if m:
                self.extracts.append({
                    'section': section,
                    'content': text,
                    'kind': 'enum',
                    'term': m.group(1).strip(),
                    'body': m.group(3).strip(),
                })
                continue

            # 重要知识点
            if any(kw in text for kw in self.IMPORTANCE_KW):
                self.extracts.append({
                    'section': section,
                    'content': text,
                    'kind': 'important',
                })

    @property
    def stats(self):
        from collections import Counter
        kinds = Counter(e['kind'] for e in self.extracts)
        return {
            'pages': 0,  # filled externally
            'sections': len(self.sections),
            'extracts': len(self.extracts),
            'definitions': kinds.get('definition', 0),
            'enums': kinds.get('enum', 0),
            'important': kinds.get('important', 0),
        }


# ─── 卡片生成 ───

class CardBuilder:
    """将提取结果转为genanki卡片"""

    def __init__(self, deck_name='PDF学习卡片'):
        self.deck = genanki.Deck(
            random.randrange(1 << 30, 1 << 31),
            deck_name
        )
        self.media = []
        self.card_count = 0

    def build(self, extracts, card_types=None):
        """
        card_types: set of {'qa', 'cloze', 'concept'}, None = all
        """
        if card_types is None:
            card_types = {'qa', 'cloze', 'concept'}

        for ex in extracts:
            kind = ex['kind']
            section = ex['section']
            content = ex['content']

            if kind == 'definition':
                if 'qa' in card_types:
                    self._add_definition_qa(ex, section)
                if 'cloze' in card_types:
                    self._add_cloze(content, section)

            elif kind == 'enum':
                if 'qa' in card_types:
                    self._add_enum_qa(ex, section)
                if 'cloze' in card_types:
                    self._add_cloze(content, section)

            elif kind == 'important':
                if 'concept' in card_types:
                    self._add_concept(content, section)
                if 'cloze' in card_types:
                    self._add_cloze(content, section)

        return self.deck

    def _add_definition_qa(self, ex, section):
        term = ex['term']
        q = f"什么是{term}？" if len(term) < 15 else f"{term}的定义是什么？"
        a = ex['content']
        self._add_basic(q, a, section, ['定义'])

    def _add_enum_qa(self, ex, section):
        term = ex['term']
        q = f"{term}包括哪些？"
        a = ex['content']
        self._add_basic(q, a, section, ['枚举'])

    def _add_concept(self, content, section):
        # 概念卡：正面是概念摘要，背面是完整内容
        short = content[:40] + '...' if len(content) > 40 else content
        q = f"解释以下概念：{short}"
        self._add_basic(q, content, section, ['概念'])

    def _add_cloze(self, content, section):
        """生成填空卡"""
        # 找2-6字的中文词作为填空
        words = re.findall(r'[\u4e00-\u9fff]{2,6}', content)
        if not words:
            return

        # 选择较长且不在开头的词
        candidates = [w for w in words if w not in content[:6]]
        if not candidates:
            candidates = words

        key_word = max(candidates, key=len)
        cloze_text = content.replace(key_word, '{{c1::' + key_word + '}}', 1)

        note = genanki.Note(
            model=CLOZE_MODEL,
            fields=[cloze_text, section],
            tags=[_sanitize_tag(section), '填空']
        )
        self.deck.add_note(note)
        self.card_count += 1

    def _add_basic(self, question, answer, section, extra_tags=None):
        tags = [_sanitize_tag(section)]
        if extra_tags:
            tags.extend(extra_tags)

        note = genanki.Note(
            model=BASIC_MODEL,
            fields=[question, answer, section],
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
    """Anki标签不能有空格"""
    return re.sub(r'\s+', '_', text.strip())[:30]


# ─── CLI入口 ───

def process_pdf(pdf_path, output_path=None, deck_name=None, card_types=None):
    """命令行处理入口"""
    pdf_path = Path(pdf_path)
    if not pdf_path.exists():
        print(f"文件不存在：{pdf_path}")
        return None

    if output_path is None:
        output_path = pdf_path.with_suffix('.apkg')
    else:
        output_path = Path(output_path)

    if deck_name is None:
        deck_name = pdf_path.stem

    print(f"📖 解析PDF：{pdf_path.name}")
    extractor = PDFExtractor(str(pdf_path))
    extracts = extractor.run()
    stats = extractor.stats

    print(f"   章节：{stats['sections']}  知识点：{stats['extracts']}")
    print(f"   定义：{stats['definitions']}  枚举：{stats['enums']}  重点：{stats['important']}")

    if not extracts:
        print("⚠️  未提取到知识点，请检查PDF格式")
        return None

    print(f"🎴 生成卡片...")
    builder = CardBuilder(deck_name)
    builder.build(extracts, card_types)

    print(f"   生成 {builder.card_count} 张卡片")

    builder.save_apkg(str(output_path))
    print(f"✅ 已保存：{output_path}  ({output_path.stat().st_size / 1024:.1f} KB)")
    return output_path


# ─── Web界面 ───

HTML_TEMPLATE = '''<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>PDF → Anki卡片生成器</title>
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: -apple-system, "Microsoft YaHei", sans-serif; background: #f5f7fa; min-height: 100vh; }
.container { max-width: 720px; margin: 0 auto; padding: 40px 20px; }
h1 { text-align: center; font-size: 28px; color: #2c3e50; margin-bottom: 8px; }
.subtitle { text-align: center; color: #7f8c8d; margin-bottom: 40px; font-size: 15px; }
.card { background: #fff; border-radius: 12px; padding: 32px; box-shadow: 0 2px 12px rgba(0,0,0,0.08); margin-bottom: 24px; }
.upload-area { border: 2px dashed #bdc3c7; border-radius: 8px; padding: 48px 20px; text-align: center; cursor: pointer; transition: all 0.2s; position: relative; }
.upload-area:hover, .upload-area.dragover { border-color: #3498db; background: #ebf5fb; }
.upload-area input[type="file"] { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
.upload-icon { font-size: 48px; margin-bottom: 12px; }
.upload-text { color: #7f8c8d; font-size: 15px; }
.upload-text strong { color: #2c3e50; }
.options { display: flex; gap: 12px; flex-wrap: wrap; margin: 20px 0; }
.option { display: flex; align-items: center; gap: 6px; }
.option input[type="checkbox"] { width: 18px; height: 18px; accent-color: #3498db; }
.option label { font-size: 14px; color: #555; cursor: pointer; }
input[type="text"] { width: 100%; padding: 10px 14px; border: 1px solid #ddd; border-radius: 6px; font-size: 15px; }
.btn { display: block; width: 100%; padding: 14px; border: none; border-radius: 8px; font-size: 17px; font-weight: 600; cursor: pointer; transition: all 0.2s; }
.btn-primary { background: #3498db; color: #fff; }
.btn-primary:hover { background: #2980b9; }
.btn-primary:disabled { background: #bdc3c7; cursor: not-allowed; }
.btn-success { background: #27ae60; color: #fff; text-decoration: none; text-align: center; }
.btn-success:hover { background: #219a52; }
.progress { display: none; margin: 20px 0; }
.progress-bar { height: 6px; background: #ecf0f1; border-radius: 3px; overflow: hidden; }
.progress-fill { height: 100%; background: #3498db; border-radius: 3px; transition: width 0.3s; width: 0%; }
.progress-text { font-size: 13px; color: #7f8c8d; margin-top: 8px; text-align: center; }
.result { display: none; }
.stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 16px 0; }
.stat { text-align: center; padding: 12px; background: #f8f9fa; border-radius: 8px; }
.stat-num { font-size: 24px; font-weight: 700; color: #2c3e50; }
.stat-label { font-size: 12px; color: #95a5a6; margin-top: 4px; }
.file-info { font-size: 13px; color: #95a5a6; margin-top: 8px; text-align: center; }
.error { color: #e74c3c; background: #fdf0ef; padding: 12px 16px; border-radius: 6px; display: none; margin-top: 12px; }
footer { text-align: center; color: #bdc3c7; font-size: 12px; margin-top: 40px; }
</style>
</head>
<body>
<div class="container">
  <h1>📚 PDF → Anki 卡片生成器</h1>
  <p class="subtitle">上传教材PDF，一键生成Anki学习卡片（.apkg）</p>

  <div class="card">
    <div class="upload-area" id="dropZone">
      <div class="upload-icon">📄</div>
      <div class="upload-text"><strong>点击上传</strong> 或拖拽PDF文件到这里</div>
      <div class="file-info" id="fileInfo"></div>
      <input type="file" id="fileInput" accept=".pdf">
    </div>

    <div style="margin-top: 20px;">
      <label style="font-size: 14px; color: #555; display: block; margin-bottom: 6px;">牌组名称</label>
      <input type="text" id="deckName" placeholder="留空则使用文件名">
    </div>

    <div style="margin-top: 16px;">
      <label style="font-size: 14px; color: #555; display: block; margin-bottom: 8px;">卡片类型</label>
      <div class="options">
        <div class="option"><input type="checkbox" id="typeQA" checked><label for="typeQA">问答卡</label></div>
        <div class="option"><input type="checkbox" id="typeCloze" checked><label for="typeCloze">填空卡</label></div>
        <div class="option"><input type="checkbox" id="typeConcept" checked><label for="typeConcept">概念卡</label></div>
      </div>
    </div>

    <button class="btn btn-primary" id="generateBtn" disabled onclick="generate()">🚀 生成Anki卡片</button>

    <div class="progress" id="progress">
      <div class="progress-bar"><div class="progress-fill" id="progressFill"></div></div>
      <div class="progress-text" id="progressText">正在处理...</div>
    </div>

    <div class="error" id="errorBox"></div>
  </div>

  <div class="card result" id="resultCard">
    <h2 style="font-size: 20px; margin-bottom: 16px;">✅ 生成完成</h2>
    <div class="stats">
      <div class="stat"><div class="stat-num" id="statSections">0</div><div class="stat-label">章节</div></div>
      <div class="stat"><div class="stat-num" id="statExtracts">0</div><div class="stat-label">知识点</div></div>
      <div class="stat"><div class="stat-num" id="statCards">0</div><div class="stat-label">卡片</div></div>
    </div>
    <a class="btn btn-success" id="downloadBtn" href="#">📥 下载 .apkg 文件</a>
    <p style="font-size: 13px; color: #95a5a6; margin-top: 12px; text-align: center;">
      下载后在Anki中选择「文件 → 导入」即可使用
    </p>
  </div>

  <footer>PDF → Anki 卡片生成器 · 让学习更高效</footer>
</div>

<script>
const fileInput = document.getElementById('fileInput');
const dropZone = document.getElementById('dropZone');
const generateBtn = document.getElementById('generateBtn');
const fileInfo = document.getElementById('fileInfo');
let selectedFile = null;

fileInput.addEventListener('change', e => {
  selectedFile = e.target.files[0];
  if (selectedFile) {
    fileInfo.textContent = selectedFile.name + ' (' + (selectedFile.size / 1024 / 1024).toFixed(1) + ' MB)';
    generateBtn.disabled = false;
  }
});

['dragover','dragenter'].forEach(ev => dropZone.addEventListener(ev, e => { e.preventDefault(); dropZone.classList.add('dragover'); }));
['dragleave','drop'].forEach(ev => dropZone.addEventListener(ev, e => { e.preventDefault(); dropZone.classList.remove('dragover'); }));
dropZone.addEventListener('drop', e => {
  const f = e.dataTransfer.files[0];
  if (f && f.name.endsWith('.pdf')) { selectedFile = f; fileInfo.textContent = f.name + ' (' + (f.size/1024/1024).toFixed(1) + ' MB)'; generateBtn.disabled = false; }
});

function generate() {
  if (!selectedFile) return;
  const types = [];
  if (document.getElementById('typeQA').checked) types.push('qa');
  if (document.getElementById('typeCloze').checked) types.push('cloze');
  if (document.getElementById('typeConcept').checked) types.push('concept');
  if (types.length === 0) { showError('请至少选择一种卡片类型'); return; }

  const deckName = document.getElementById('deckName').value.trim() || selectedFile.name.replace('.pdf','');
  const formData = new FormData();
  formData.append('file', selectedFile);
  formData.append('deck_name', deckName);
  formData.append('card_types', types.join(','));

  generateBtn.disabled = true;
  showProgress(true, 10, '正在上传PDF...');
  hideError();
  document.getElementById('resultCard').style.display = 'none';

  fetch('/api/generate', { method: 'POST', body: formData })
    .then(r => {
      showProgress(true, 60, '正在解析和生成卡片...');
      if (!r.ok) return r.json().then(j => { throw new Error(j.error || '生成失败'); });
      return r.json();
    })
    .then(data => {
      showProgress(true, 100, '完成！');
      document.getElementById('statSections').textContent = data.sections;
      document.getElementById('statExtracts').textContent = data.extracts;
      document.getElementById('statCards').textContent = data.cards;
      document.getElementById('downloadBtn').href = '/api/download/' + data.file_id;
      document.getElementById('resultCard').style.display = 'block';
      setTimeout(() => showProgress(false), 500);
    })
    .catch(err => { showError(err.message); showProgress(false); })
    .finally(() => { generateBtn.disabled = false; });
}

function showProgress(show, pct, text) {
  const el = document.getElementById('progress');
  el.style.display = show ? 'block' : 'none';
  if (pct !== undefined) document.getElementById('progressFill').style.width = pct + '%';
  if (text) document.getElementById('progressText').textContent = text;
}
function showError(msg) { const el = document.getElementById('errorBox'); el.textContent = msg; el.style.display = 'block'; }
function hideError() { document.getElementById('errorBox').style.display = 'none'; }
</script>
</body>
</html>'''


# ─── Flask路由 ───

UPLOAD_DIR = Path(tempfile.gettempdir()) / 'pdf2anki'
UPLOAD_DIR.mkdir(exist_ok=True)

@app.route('/')
def index():
    return render_template_string(HTML_TEMPLATE)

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

    # 保存上传文件
    file_id = hashlib.md5(f.filename.encode() + os.urandom(8)).hexdigest()[:12]
    pdf_path = UPLOAD_DIR / f'{file_id}.pdf'
    apkg_path = UPLOAD_DIR / f'{file_id}.apkg'
    f.save(str(pdf_path))

    try:
        # 解析
        extractor = PDFExtractor(str(pdf_path))
        extracts = extractor.run()

        if not extracts:
            return jsonify(error='未能从PDF中提取到知识点。请确认PDF是文字版（非扫描版），且包含章节结构。'), 400

        stats = extractor.stats

        # 生成卡片
        builder = CardBuilder(deck_name)
        builder.build(extracts, card_types)

        if builder.card_count == 0:
            return jsonify(error='提取到知识点但未能生成卡片，请尝试选择更多卡片类型。'), 400

        builder.save_apkg(str(apkg_path))

        # 清理PDF
        pdf_path.unlink(missing_ok=True)

        return jsonify(
            file_id=file_id,
            sections=stats['sections'],
            extracts=stats['extracts'],
            cards=builder.card_count,
            definitions=stats['definitions'],
            enums=stats['enums'],
            important=stats['important'],
        )

    except Exception as e:
        pdf_path.unlink(missing_ok=True)
        apkg_path.unlink(missing_ok=True)
        return jsonify(error=f'处理失败：{str(e)}'), 500

@app.route('/api/download/<file_id>')
def api_download(file_id):
    # 安全检查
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


# ─── 主入口 ───

if __name__ == '__main__':
    import sys

    if len(sys.argv) > 1 and sys.argv[1] != 'serve':
        # CLI模式
        pdf_file = sys.argv[1]
        output = sys.argv[2] if len(sys.argv) > 2 else None
        process_pdf(pdf_file, output)
    else:
        # Web模式
        port = int(os.environ.get('PORT', 5000))
        print(f"🚀 Anki卡片生成器启动：http://0.0.0.0:{port}")
        app.run(host='0.0.0.0', port=port, debug=False)
