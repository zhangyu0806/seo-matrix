# 企业文档自动化工具 - 快速开始指南

> 一分钟上手，解决企业文档处理的重复性工作

## 安装

```bash
# 克隆项目
git clone https://github.com/yourusername/docauto.git
cd docauto

# 安装依赖
pip install -r requirements.txt
```

## 快速演示

### 1. PDF发票批量处理

```bash
# 处理单个发票
python3 code/docauto.py pdf2excel invoice.pdf output.xlsx

# 批量处理整个文件夹
python3 code/docauto.py pdf2excel invoices/ output/
```

### 2. Excel数据清洗

```bash
# 清洗单个Excel文件
python3 code/docauto.py clean messy_data.xlsx cleaned_data.xlsx

# 批量清洗
python3 code/docauto.py clean data_dir/ cleaned_dir/
```

### 3. Word批量生成

```bash
# 从模板和数据批量生成
python3 code/docauto.py wordgen template.docx data.json output/
```

### 4. 财务月度报表（一键完成）

```bash
# 端到端自动化：PDF提取→合并→清洗→生成报告
python3 run_monthly_report.py invoices/ output/
```

### 5. PDF批量重命名

```bash
# 预览重命名
python3 code/rename_pdfs.py invoices/ --dry-run

# 执行重命名
python3 code/rename_pdfs.py invoices/ --execute
```

### 6. 生成报价单

```bash
# 生成报价单
python3 code/quote_generator.py
```

## 演示案例

项目包含4个完整的演示案例：

### 案例1：PDF发票批量处理
```bash
python3 code/docauto.py pdf2excel demo_cases/case1_invoices/input_pdfs/ demo_cases/case1_invoices/output/
```

### 案例2：Excel数据清洗
```bash
python3 code/docauto.py clean demo_cases/case2_data_cleaning/messy_financial_data.xlsx
```

### 案例3：合同批量生成
```bash
python3 code/docauto.py wordgen demo_cases/case3_contracts/contract_template.docx demo_cases/case3_contracts/contract_data.json demo_cases/case3_contracts/output/
```

### 案例4：财务月度报表处理
```bash
python3 run_monthly_report.py demo_cases/case4_monthly_report/input_invoices/ demo_cases/case4_monthly_report/output/
```

## Web API服务

启动Web服务：

```bash
python3 code/docauto.py serve --port 8080
```

访问 API 文档：http://localhost:8080/docs

## 依赖说明

**必需：**
- pdfplumber - PDF表格提取
- pandas - 数据处理
- openpyxl - Excel读写
- docxtpl - Word模板

**可选：**
- fastapi + uvicorn - Web API服务
- tqdm - 进度条显示
- easyofd - OFD格式支持（国产发票格式）

## 常见问题

### Q: 如何处理中文PDF？
A: pdfplumber自动支持中文，无需额外配置。

### Q: 如何自定义Word模板？
A: 使用Jinja2语法在Word中添加变量：
```
亲爱的{{name}}：
您的订单{{order_no}}已发货...
```

### Q: 如何处理OFD格式的发票？
A: 安装easyofd：`pip install easyofd`

### Q: 处理速度如何？
A: 单页PDF约1秒，批量处理支持并行。

## 技术支持

- GitHub Issues：https://github.com/yourusername/docauto/issues
- 邮箱：[待填写]
- 微信：[待填写]

## 定价

**开源版（免费）：**
- CLI命令行工具
- 所有核心功能
- 社区支持

**商业版（联系获取）：**
- Web图形界面
- 定制开发
- 优先技术支持
- 部署服务

---

**开始使用：** `git clone https://github.com/yourusername/docauto.git`

**演示视频：** [待上传]
