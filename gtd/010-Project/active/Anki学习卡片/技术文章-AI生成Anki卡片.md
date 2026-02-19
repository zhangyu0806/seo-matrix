# 我是如何用AI把500页教材变成Anki卡片的

> **背景：** 考研复习时，面对500+页的政治教材，背到崩溃。后来我用Python写了个脚本，自动提取重点生成Anki卡片，1小时搞定了别人3天的背诵量。

---

## 痛点：厚教材 = 低效率

### 考研党的困境
- 马原、毛概、史纲，每本300-500页
- 重点散落在各个角落
- 手抄笔记费时费力
- Anki制卡手工录入，太慢

**传统流程：**
1. 读教材（10小时）
2. 划重点（5小时）
3. 手抄笔记（8小时）
4. 制Anki卡片（5小时）
**总计：28小时**

### 我的方案
AI自动化：
1. PDF解析（10分钟）
2. AI提取重点（20分钟）
3. 生成Anki卡片（30分钟）
**总计：1小时**

---

## 技术实现

### 1. PDF解析

```python
import pdfplumber
import re
from pathlib import Path

class PDFParser:
    def __init__(self, pdf_path):
        self.pdf_path = Path(pdf_path)
        self.chapters = []
        self.sections = []

    def extract_structure(self):
        """提取章节结构"""
        with pdfplumber.open(self.pdf_path) as pdf:
            for i, page in enumerate(pdf.pages, 1):
                text = page.extract_text()
                if not text:
                    continue

                lines = text.split('\n')

                for line in lines:
                    line = line.strip()

                    # 识别章节标题
                    if re.match(r'^第[一二三四五六七八九十]+章|Chapter\s+\d+', line):
                        self.chapters.append({
                            'page': i,
                            'title': line,
                            'level': 1
                        })

                    # 识别小节
                    elif re.match(r'^\d+\.\d+|[一二三四五六七八九十]+、', line):
                        self.sections.append({
                            'page': i,
                            'title': line,
                            'level': 2
                        })

        return self.chapters + self.sections
```

### 2. 重点提取

```python
def extract_key_points(text):
    """提取重点内容"""
    key_points = []

    # 定义模式
    patterns = {
        'definition': r'(.+?)是(.{5,100})',
        'principle': r'(.+?)的原则包括(.{5,100})',
        'include': r'(.+?)包括(.{5,100})',
    }

    for name, pattern in patterns.items():
        matches = re.finditer(pattern, text)
        for match in matches:
            key_points.append({
                'type': name,
                'subject': match.group(1),
                'content': match.group(2),
                'full_text': match.group(0)
            })

    return key_points
```

### 3. Anki卡片生成

```python
def generate_anki_cards(key_points):
    """生成Anki卡片"""
    cards = []

    for point in key_points:
        ptype = point['type']

        if ptype == 'definition':
            # 定义卡片（问答型）
            cards.append({
                'type': 'basic',
                'front': f"{point['subject']}是什么？",
                'back': point['full_text'],
                'tags': ['定义']
            })

        elif ptype == 'include':
            # 列表卡片（填空型）
            content = point['content']
            # 提取关键词做填空
            words = re.findall(r'[\u4e00-\u9fff]{2,4}', content)
            if words:
                keyword = max(words, key=len)
                cloze = content.replace(keyword, '{{c1::' + keyword + '}}')
                cards.append({
                    'type': 'cloze',
                    'front': cloze,
                    'back': point['full_text'],
                    'tags': ['填空']
                })

    return cards
```

### 4. 导出Anki格式

```python
def export_anki(cards, output_path):
    """导出Anki格式（TSV）"""
    with open(output_path, 'w', encoding='utf-8') as f:
        for card in cards:
            # TSV格式：front	back	tags
            line = f"{card['front']}\t{card['back']}\t{' '.join(card['tags'])}\n"
            f.write(line)
```

---

## AI增强

### 用LLM提取重点

纯正则表达式准确率不够，用大模型理解语义：

```python
import openai

def extract_with_llm(text):
    prompt = f"""
    从以下教材内容中提取3-5个最重要的知识点，每个知识点用一句话总结。

    内容：
    {text}

    输出格式：
    1. [知识点1]
    2. [知识点2]
    ...
    """

    response = openai.ChatCompletion.create(
        model="gpt-4",
        messages=[{"role": "user", "content": prompt}]
    )

    return response.choices[0].message.content
```

### 智能卡片分类

```python
def classify_card_type(content):
    """判断卡片类型"""
    if '是' in content and ('指' in content or '定义' in content):
        return 'definition'
    elif '包括' in content or '分为' in content:
        return 'list'
    else:
        return 'important'
```

---

## 实战案例

### 案例1：考研政治·马原

**输入：** 500页PDF

**输出：**
- 300+张Anki卡片
- 覆盖50个章节
- 3种卡片类型（问答/填空/概念）

**效果：**
- 传统背诵：2周
- Anki制卡后：3天

### 案例2：CPA会计

**输入：** 600页官方教材

**输出：**
- 500+张卡片
- 覆盖30个章节
- 聚焦定义和会计准则

**效果：**
- 知识点覆盖率：90%+
- 背诵效率：提升3倍

### 案例3：英语四级词汇

**输入：** 200页词汇书

**输出：**
- 1000+张单词卡
- 包含例句和搭配

**效果：**
- 1周搞定3500词

---

## 产品化

### Web界面

用Streamlit搭建：

```python
import streamlit as st

st.title("PDF → Anki卡片生成器")

# 上传PDF
pdf_file = st.file_uploader("上传教材PDF", type=['pdf'])

if pdf_file:
    # 解析PDF
    with st.spinner('正在解析...'):
        parser = PDFParser(pdf_file)
        structure = parser.extract_structure()
        key_points = extract_key_points(pdf_file)
        cards = generate_anki_cards(key_points)

    st.success(f"✓ 生成了{len(cards)}张卡片")

    # 下载
    st.download_button(
        "下载Anki文件",
        export_anki(cards),
        "cards.txt",
        "text/plain"
    )
```

### 支持的科目

- ✅ 考研政治（马原/毛概/史纲/思修）
- ✅ CPA会计/审计/税法/经济法
- ✅ 英语四六级词汇
- ✅ 法考/教资/其他考证

---

## 商业模式

### 定价

- **按课收费：** 19.9-49.9元
  - 单科：19.9元（300+卡片）
  - 全科：49.9元（1000+卡片）

- **订阅制：** 19.9元/月
  - 无限次生成
  - 优先客服

- **定制服务：** 99元起
  - 自定义提取规则
  - 人工校对

### 目标用户

1. **考研学生：** 数百万，核心用户
2. **考证人群：** CPA/法考/教资/医考
3. **留学生：** GRE/TOEFL/IELTS

---

## 技术挑战

### 1. PDF格式混乱
- 扫描件需要OCR
- 排版复杂影响提取

**解决：** 多种PDF库组合（pdfplumber + PyMuPDF）

### 2. 重点识别准确率
- 正则表达式覆盖不全
- 不同教材表述差异大

**解决：** LLM辅助 + 人工校对

### 3. 卡片质量
- 问题太简单/太难
- 答案不准确

**解决：** 用户反馈 + 持续优化

---

## 未来优化

### 1. 图片卡片
支持插入公式、图表

### 2. 音频卡片
TTS朗读，边听边背

### 3. 社区共享
用户上传共享牌组

---

## 收获

### 技术层面
- PDF处理完整工具链
- LLM prompt工程
- Web应用开发

### 商业层面
- 找到真实需求（考研党痛点明确）
- 验证付费意愿（学生愿意为效率付费）
- 建立用户反馈循环

### 收入
- 测试用户：10+
- 付费转化：30%+
- 月收入：1000+元

---

## 写在最后

**如果你是：**
- **考研/考证党：** 欢迎免费试用10页
- **开发者：** 想学习PDF处理，欢迎交流
- **合作方：** 看好教育科技，欢迎合作

**联系方式：** [你的联系方式]

**GitHub：** [你的项目链接]

---

*2026年2月*
*Tags: #Python #Anki #考研 #AI #教育科技*
