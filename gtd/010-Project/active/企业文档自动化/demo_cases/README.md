# Demo Cases - Enterprise Document Automation

## Case 1: Invoice PDF Batch Processing
- Input: 5 sample invoices (PDF)
- Process: Extract tables → Clean data → Export to Excel
- Run: `python code/docauto.py pdf2excel demo_cases/case1_invoices/input_pdfs/ demo_cases/case1_invoices/output/`

## Case 2: Financial Data Cleaning
- Input: messy_financial_data.xlsx (20 rows, with duplicates, empty rows, inconsistent formatting)
- Process: Remove duplicates → Clean formatting → Validate data → Export
- Run: `python code/docauto.py clean demo_cases/case2_data_cleaning/messy_financial_data.xlsx`

## Case 3: Contract Batch Generation
- Input: contract_template.docx + contract_data.json (3 clients)
- Process: Load template → Fill data → Generate 3 contracts
- Run: `python code/docauto.py wordgen demo_cases/case3_contracts/contract_template.docx demo_cases/case3_contracts/contract_data.json demo_cases/case3_contracts/output/`

---
Generated: 2026-02-23 10:22
