# 案例4：财务月度报表处理流程

## 场景描述
某公司每月需要处理以下任务：
1. 收到供应商发票（PDF格式）
2. 提取发票信息到Excel
3. 合并所有发票数据
4. 清洗数据（去重、格式统一）
5. 生成月度财务汇总报告（Word）

## 工作流程

### 第1步：批量提取发票信息
```bash
python3 code/docauto.py pdf2excel demo_cases/case4_monthly_report/input_invoices/ demo_cases/case4_monthly_report/step1_extracted/
```

### 第2步：合并所有Excel数据
```bash
python3 code/merge_excel.py demo_cases/case4_monthly_report/step1_extracted/ demo_cases/case4_monthly_report/step2_merged.xlsx
```

### 第3步：数据清洗
```bash
python3 code/docauto.py clean demo_cases/case4_monthly_report/step2_merged.xlsx demo_cases/case4_monthly_report/step3_cleaned.xlsx
```

### 第4步：生成月度汇总报告
```bash
python3 code/generate_monthly_report.py demo_cases/case4_monthly_report/step3_cleaned.xlsx demo_cases/case4_monthly_report/template.docx demo_cases/case4_monthly_report/output/
```

## 输入文件
- `input_invoices/` - 10张模拟发票PDF
- `template.docx` - 月度汇总报告模板

## 输出文件
- `step1_extracted/` - 提取后的Excel文件
- `step2_merged.xlsx` - 合并后的Excel
- `step3_cleaned.xlsx` - 清洗后的Excel
- `output/monthly_report_2026-02.docx` - 最终汇总报告

## 预期结果
- 处理时间：约2分钟
- 数据准确率：100%
- 生成报告：自动填充所有关键指标

---
创建时间：2026-02-24
