#!/usr/bin/env python3
"""
AI增强知识点提取器
使用OpenAI兼容API（GLM-4.7/GPT等）从PDF文本中提取高质量知识点并生成卡片
"""

import json
import re
import os
from typing import Optional

try:
    from openai import OpenAI
except ImportError:
    OpenAI = None

# ─── 默认配置 ───

DEFAULT_BASE_URL = "https://open.bigmodel.cn/api/paas/v4"
DEFAULT_MODEL = "glm-4-flash"  # 免费模型

SYSTEM_PROMPT = """你是一个专业的学习卡片生成助手。你的任务是从教材文本中提取知识点，并生成高质量的Anki学习卡片。

规则：
1. 每个知识点生成1-3张卡片
2. 卡片类型包括：qa（问答）、cloze（填空）、concept（概念）
3. 问答卡要求问题精准、答案完整
4. 填空卡用{{c1::关键词}}标记需要填空的部分，选择最核心的概念词
5. 概念卡用于解释复杂概念，正面是概念名，背面是详细解释
6. 保持学术准确性，不要编造内容
7. 每张卡片标注所属章节

输出JSON数组格式：
[
  {"type": "qa", "question": "...", "answer": "...", "section": "...", "tags": ["定义"]},
  {"type": "cloze", "text": "...{{c1::关键词}}...", "section": "...", "tags": ["填空"]},
  {"type": "concept", "front": "概念名", "back": "详细解释", "section": "...", "tags": ["概念"]}
]

只输出JSON，不要其他内容。"""

CHUNK_PROMPT = """以下是教材"{book_name}"中"{section}"部分的内容。请提取所有重要知识点并生成Anki学习卡片。

要求：
- 定义类知识 → 生成问答卡 + 填空卡
- 枚举/分类 → 生成问答卡（问"包括哪些"）
- 对比/区别 → 生成问答卡（问"区别是什么"）
- 公式/规律 → 生成填空卡
- 重要概念 → 生成概念卡
- 因果关系 → 生成问答卡（问"为什么"）

文本内容：
{text}"""


class AIExtractor:
    """AI增强的知识点提取器"""

    def __init__(self, api_key: Optional[str] = None, base_url: Optional[str] = None,
                 model: Optional[str] = None):
        if OpenAI is None:
            raise ImportError("需要安装openai库: pip install openai")

        self.api_key = api_key or os.environ.get("ZHIPU_API_KEY") or os.environ.get("OPENAI_API_KEY", "")
        self.base_url = base_url or os.environ.get("AI_BASE_URL", DEFAULT_BASE_URL)
        self.model = model or os.environ.get("AI_MODEL", DEFAULT_MODEL)

        self.client = OpenAI(api_key=self.api_key, base_url=self.base_url)

    def extract_cards(self, text: str, section: str = "未分类",
                      book_name: str = "教材", max_retries: int = 2) -> list:
        """从文本块中提取卡片"""
        if not text.strip() or len(text.strip()) < 20:
            return []

        prompt = CHUNK_PROMPT.format(
            book_name=book_name,
            section=section,
            text=text[:3000]  # 限制长度避免超token
        )

        for attempt in range(max_retries + 1):
            try:
                resp = self.client.chat.completions.create(
                    model=self.model,
                    messages=[
                        {"role": "system", "content": SYSTEM_PROMPT},
                        {"role": "user", "content": prompt},
                    ],
                    temperature=0.3,
                    max_tokens=2000,
                )
                content = resp.choices[0].message.content.strip()
                cards = self._parse_response(content)
                if cards:
                    return cards
            except Exception as e:
                if attempt == max_retries:
                    print(f"  ⚠️ AI提取失败({section}): {e}")
                    return []

        return []

    def _parse_response(self, content: str) -> list:
        """解析AI返回的JSON"""
        # 尝试直接解析
        try:
            return json.loads(content)
        except json.JSONDecodeError:
            pass

        # 尝试提取```json```块
        m = re.search(r'```(?:json)?\s*\n?(.*?)\n?```', content, re.DOTALL)
        if m:
            try:
                return json.loads(m.group(1))
            except json.JSONDecodeError:
                pass

        # 尝试找到第一个[...]
        m = re.search(r'\[.*\]', content, re.DOTALL)
        if m:
            try:
                return json.loads(m.group(0))
            except json.JSONDecodeError:
                pass

        return []


def chunk_text_by_sections(lines_with_pages, sections, max_chars=2500):
    """将文本按章节分块，每块不超过max_chars"""
    if not sections:
        # 没有章节结构，按字数分块
        all_text = "\n".join(text for _, text in lines_with_pages)
        chunks = []
        for i in range(0, len(all_text), max_chars):
            chunks.append(("未分类", all_text[i:i + max_chars]))
        return chunks

    chunks = []
    current_section = sections[0]['title'] if sections else "未分类"
    current_text = []
    current_len = 0

    section_pages = {s['page']: s['title'] for s in sections}

    for page, text in lines_with_pages:
        if page in section_pages:
            # 保存当前块
            if current_text:
                combined = "\n".join(current_text)
                if len(combined.strip()) > 30:
                    chunks.append((current_section, combined))
            current_section = section_pages[page]
            current_text = []
            current_len = 0

        current_text.append(text)
        current_len += len(text)

        if current_len >= max_chars:
            combined = "\n".join(current_text)
            chunks.append((current_section, combined))
            current_text = []
            current_len = 0

    # 最后一块
    if current_text:
        combined = "\n".join(current_text)
        if len(combined.strip()) > 30:
            chunks.append((current_section, combined))

    return chunks
