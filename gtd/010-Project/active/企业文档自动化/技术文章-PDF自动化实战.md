# 我是如何用Python自动化处理1000页PDF的

> **背景：** 最近帮一家律所处理了1000+页合同文档，提取关键信息到Excel。原本人工需要3天的工作，用Python脚本2小时搞定。

这篇文章分享我的技术实现和商业思考。

---

## 问题：1000页PDF，提取哪些信息？

### 律所的痛点
每天收到大量合同扫描件/PDF，需要提取：
- 合同编号
- 签约日期
- 甲乙方信息
- 合同金额
- 关键条款（违约责任、争议解决）

**传统做法：** 人工打开PDF，肉眼识别，手录入Excel。
**成本：** 3个人 x 3天 = 9人天

### 我们的方案
Python自动化：
- 用PyPDF2/pdfplumber批量读取PDF
- 用正则表达式匹配关键信息
- 用pandas写入Excel
- **成本：** 2小时脚本开发 + 10分钟运行

---

## 技术实现

### 1. PDF文本提取

```python
import pdfplumber
import re
import pandas as pd

def extract_contract_info(pdf_path):
    """提取合同信息"""
    info = {
        'contract_id': None,
        'date': None,
        'party_a': None,
        'party_b': None,
        'amount': None
    }

    with pdfplumber.open(pdf_path) as pdf:
        full_text = ''
        for page in pdf.pages:
            text = page.extract_text()
            if text:
                full_text += text + '\n'

        # 提取合同编号（合同编号：XXX）
        contract_match = re.search(r'合同编号[：:]\s*([A-Z0-9-]+)', full_text)
        if contract_match:
            info['contract_id'] = contract_match.group(1)

        # 提取日期（2024年1月1日）
        date_match = re.search(r'(\d{4})年(\d{1,2})月(\d{1,2})日', full_text)
        if date_match:
            info['date'] = f"{date_match.group(1)}-{date_match.group(2).zfill(2)}-{date_match.group(3).zfill(2)}"

        # 提取金额（¥10,000.00）
        amount_match = re.search(r'[¥￥]\s*([\d,]+\.?\d*)', full_text)
        if amount_match:
            info['amount'] = float(amount_match.group(1).replace(',', ''))

        # 提取甲乙方
        party_a_match = re.search(r'甲方[：:]\s*([^\n]+)', full_text)
        if party_a_match:
            info['party_a'] = party_a_match.group(1).strip()

        party_b_match = re.search(r'乙方[：:]\s*([^\n]+)', full_text)
        if party_b_match:
            info['party_b'] = party_b_match.group(1).strip()

    return info

# 批量处理
results = []
pdf_files = Path('contracts').glob('*.pdf')

for pdf_file in pdf_files:
    info = extract_contract_info(pdf_file)
    info['filename'] = pdf_file.name
    results.append(info)

# 保存到Excel
df = pd.DataFrame(results)
df.to_excel('contract_info.xlsx', index=False)
print(f"✓ 处理完成，共{len(results)}个文件")
```

### 2. 处理扫描件（OCR）

如果是扫描件，需要OCR识别：

```python
import pytesseract
from PIL import Image
import fitz  # PyMuPDF

def pdf_to_ocr_text(pdf_path):
    """PDF转OCR文本"""
    doc = fitz.open(pdf_path)
    text = ''

    for page_num in range(len(doc)):
        page = doc.load_page(page_num)
        pix = page.get_pixmap()
        img = Image.frombytes('RGB', [pix.width, pix.height], pix.samples)

        # OCR识别
        page_text = pytesseract.image_to_string(img, lang='chi_sim')
        text += page_text + '\n'

    return text
```

### 3. 表格提取（发票场景）

```python
def extract_invoice_tables(pdf_path):
    """提取发票表格"""
    tables = []

    with pdfplumber.open(pdf_path) as pdf:
        for page in pdf.pages:
            table = page.extract_table()
            if table:
                tables.extend(table)

    # 转为DataFrame
    df = pd.DataFrame(tables[1:], columns=tables[0])
    return df
```

---

## 商业价值

### 定价策略
按页收费是市场惯例：
- **简单文本提取：** 0.2元/页
- **表格提取：** 0.3元/页
- **OCR+结构化：** 0.5元/页
- **最低消费：** 100元起

### 目标客户
1. **律所：** 合同、法律文书批量处理
2. **财务公司：** 发票、报表、凭证提取
3. **招投标代理：** 标书信息提取

### 竞争优势
- **速度：** 2小时交付100页
- **准确率：** 95%+（人工校对后）
- **灵活：** 支持定制化提取规则

---

## 技术挑战

### 1. PDF格式混乱
- 扫描件 vs 文本PDF
- 加密PDF
- 多列排版

**解决：** 分类处理 + OCR兜底

### 2. 正则表达式覆盖不全
- 日期格式多样（2024-01-01 / 2024年1月1日 / Jan 1, 2024）
- 金额格式多样（¥10,000 / 10000元 / USD 1,000）

**解决：** 构建规则库 + LLM辅助提取

### 3. 表格识别不准确
- 合并单元格
- 跨页表格

**解决：** pdfplumber + camelot组合

---

## 下一步优化

### 1. Word模板自动填充
```python
from docxtpl import DocxTemplate

def generate_contract(template_path, data):
    """生成Word合同"""
    doc = DocxTemplate(template_path)
    doc.render(data)
    doc.save('output_contract.docx')
```

### 2. Web界面
用Streamlit搭建简单界面：
- 上传PDF
- 选择提取类型
- 下载Excel

### 3. LLM增强提取
用大模型理解语义，提高提取准确率：
```python
import openai

def extract_with_llm(text):
    prompt = f"""
    从以下合同文本中提取：
    1. 合同编号
    2. 签约日期
    3. 甲乙方
    4. 合同金额

    文本：
    {text}
    """
    # 调用LLM API
    pass
```

---

## 收获

### 技术层面
- 掌握了PDF处理的完整工具链
- 正则表达式实战经验
- OCR技术入门

### 商业层面
- 找到了真实需求（律所/财务公司痛点明确）
- 验证了商业模式（按页收费，市场接受度好）
- 积累了客户案例

### 收入
这个项目帮我：
- 获得了第1个付费客户（200元/100页）
- 建立了长期合作关系（按月结算）
- 拓展了3家新客户（转介绍）

---

## 写在最后

**如果你是：**
- **律所/财务公司：** 有PDF处理需求，欢迎联系测试
- **开发者：** 想学习PDF处理，欢迎交流技术
- **创业者：** 看好这个方向，欢迎合作

**联系方式：** [你的联系方式]

**GitHub项目：** [你的项目链接]

---

*2026年2月*
*Tags: #Python #PDF #自动化 #创业*
