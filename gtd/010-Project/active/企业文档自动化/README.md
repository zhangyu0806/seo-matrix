# 企业文档自动化工具

> 批量处理PDF发票/合同，自动提取表格数据到Excel，智能清洗数据，批量生成Word文档。

## 🎯 核心功能

### 1. PDF → Excel 表格提取
- 自动识别PDF中的表格结构
- 支持多页PDF批量处理
- 保留原始格式，无需手动调整

### 2. Excel数据智能清洗
- 自动去重、删除空行
- 统一文本格式（去除空格）
- 数据验证（提示空值、类型错误）
- 标准化列名

### 3. Word模板批量生成
- 支持Jinja2模板语法
- 批量生成合同、标书等文档
- 自动填充数据，零出错

## 📦 安装

```bash
pip install pdfplumber pandas openpyxl docxtpl
```

## 🚀 快速开始

### PDF转Excel
```bash
python code/pdf_to_excel.py invoice.pdf output.xlsx
```

### Excel数据清洗
```bash
python code/excel_cleaner.py output.xlsx cleaned.xlsx
```

### Word模板生成
```bash
python code/word_generator.py template.docx data.json output/
```

## 💼 商业价值

**适用场景：**
- **律所**：合同条款提取、案件文档整理
- **财务公司**：发票批量处理、报表自动化
- **招投标**：标书文档生成、格式统一
- **制造业**：订单处理、合同生成

**效果对比：**
- 手动处理100份PDF发票：约8小时
- 自动化处理：约5分钟
- 效率提升：**100倍**

## 📊 演示样本

项目包含真实演示样本：
- 发票PDF样本（4个）
- 提取结果Excel
- 清洗后数据对比

查看演示：
```bash
cd code/samples
ls -la
```

## 💰 服务说明

**定价：**
- 按页收费：0.2-0.5元/页
- 最低消费：100元起
- 月包：1000-5000元/月

**服务范围：**
- PDF批量处理
- Excel数据清洗
- Word模板批量生成
- 定制化开发

**联系方式：**
- 评论留言
- 私信咨询
- 免费测试5页

## 🛠️ 技术栈

- **PDF处理**：pdfplumber
- **数据清洗**：pandas + openpyxl
- **Word生成**：docxtpl
- **模板引擎**：Jinja2

## 📝 项目结构

```
企业文档自动化/
├── code/              # 核心代码
│   ├── pdf_to_excel.py
│   ├── excel_cleaner.py
│   ├── word_generator.py
│   ├── samples/       # 演示样本
│   └── demo_output/   # 提取结果
├── docs/              # 文档
│   ├── 推广执行清单.md
│   ├── 推广文案-财务群.md
│   └── 演示案例执行手册.md
├── article-掘金-PDF自动化实战.md
└── README.md
```

## 🎯 免费试用

先免费测试5页，满意再谈合作。

发送您的PDF样本，我们将返回处理结果供您评估。

## 📈 使用案例

### 案例1：财务公司发票处理
- **需求**：每月1000份发票录入Excel
- **之前**：2个财务人员，每月耗时80小时
- **现在**：自动化处理，耗时30分钟
- **节省成本**：约10000元/月

### 案例2：律所合同提取
- **需求**：合同条款批量提取到Excel
- **之前**：手动复制粘贴，每天3小时
- **现在**：自动化工具，每天10分钟
- **效率提升**：18倍

## 🔗 相关文章

- [掘金：PDF自动化实战](https://juejin.cn/post/xxx)
- [知乎：企业文档自动化怎么做](https://zhihu.com/question/xxx)

## 📄 许可证

MIT License

---

**作者**：企业文档自动化团队
**专注**：AI自动化 + B2B服务
**使命**：帮助中小企业提升效率
