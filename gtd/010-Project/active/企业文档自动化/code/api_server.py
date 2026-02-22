#!/usr/bin/env python3
"""
企业文档自动化 - FastAPI Web API

轻量级REST API，支持：
- PDF上传 → Excel下载
- Excel上传 → 清洗后下载
- Word模板 + 数据 → 批量文档下载

启动: uvicorn api_server:app --host 0.0.0.0 --port 8080
文档: http://localhost:8080/docs
"""

import tempfile
import shutil
from pathlib import Path
from datetime import datetime

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.responses import FileResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware

# 导入核心模块
from pdf_to_excel_v2 import extract_tables_from_pdf, clean_table_data
from excel_cleaner import (
    load_excel, remove_duplicates, normalize_text,
    remove_empty_rows, standardize_columns, validate_data,
)

import pandas as pd


def create_app() -> FastAPI:
    app = FastAPI(
        title="企业文档自动化 API",
        description="PDF转Excel、Excel数据清洗、Word模板生成",
        version="1.0.0",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # ── 健康检查 ──────────────────────────────────────
    @app.get("/")
    async def root():
        return {
            "service": "企业文档自动化 API",
            "version": "1.0.0",
            "endpoints": {
                "PDF转Excel": "POST /api/pdf2excel",
                "Excel清洗": "POST /api/clean",
                "API文档": "GET /docs",
            },
            "免费试用": "上传PDF即可体验，前5页免费",
        }

    @app.get("/health")
    async def health():
        return {"status": "ok", "time": datetime.utcnow().isoformat()}

    # ── PDF → Excel ───────────────────────────────────
    @app.post("/api/pdf2excel")
    async def pdf_to_excel(file: UploadFile = File(...)):
        """
        上传PDF文件，返回提取的Excel。

        支持发票、合同、报表等包含表格的PDF。
        """
        if not file.filename.lower().endswith(".pdf"):
            raise HTTPException(400, "请上传PDF文件")

        with tempfile.TemporaryDirectory() as tmpdir:
            # 保存上传文件
            pdf_path = Path(tmpdir) / file.filename
            with open(pdf_path, "wb") as f:
                content = await file.read()
                if len(content) > 50 * 1024 * 1024:  # 50MB限制
                    raise HTTPException(413, "文件过大，最大50MB")
                f.write(content)

            # 提取表格
            tables = extract_tables_from_pdf(str(pdf_path), show_progress=False)
            if not tables:
                raise HTTPException(
                    422, "未找到表格数据，请确认PDF包含表格结构"
                )

            cleaned = clean_table_data(tables)
            if not cleaned:
                raise HTTPException(422, "清洗后无有效数据")

            # 转Excel
            max_cols = max(len(row) for row in cleaned)
            padded = [row + [""] * (max_cols - len(row)) for row in cleaned]
            df = pd.DataFrame(padded)

            out_name = f"{Path(file.filename).stem}.xlsx"
            out_path = Path(tmpdir) / out_name
            df.to_excel(str(out_path), index=False, header=False)

            # 复制到持久临时文件（FileResponse需要）
            final = Path(tempfile.mktemp(suffix=".xlsx"))
            shutil.copy2(out_path, final)

            return FileResponse(
                str(final),
                filename=out_name,
                media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                headers={
                    "X-Rows": str(len(cleaned)),
                    "X-Cols": str(max_cols),
                },
            )

    # ── Excel 清洗 ────────────────────────────────────
    @app.post("/api/clean")
    async def clean_excel_api(file: UploadFile = File(...)):
        """
        上传Excel文件，返回清洗后的Excel。

        清洗操作：去重、删除空行、统一文本格式、标准化列名。
        """
        if not file.filename.lower().endswith((".xlsx", ".xls")):
            raise HTTPException(400, "请上传Excel文件(.xlsx/.xls)")

        with tempfile.TemporaryDirectory() as tmpdir:
            excel_path = Path(tmpdir) / file.filename
            with open(excel_path, "wb") as f:
                content = await file.read()
                if len(content) > 50 * 1024 * 1024:
                    raise HTTPException(413, "文件过大，最大50MB")
                f.write(content)

            # 读取
            df = load_excel(str(excel_path))
            if df is None:
                raise HTTPException(422, "无法读取Excel文件")

            original_rows = len(df)

            # 清洗流水线
            df = remove_empty_rows(df)
            df = remove_duplicates(df)
            df = standardize_columns(df)
            df = normalize_text(df)

            cleaned_rows = len(df)

            # 输出
            out_name = f"cleaned_{file.filename}"
            if not out_name.endswith(".xlsx"):
                out_name = out_name.rsplit(".", 1)[0] + ".xlsx"
            out_path = Path(tmpdir) / out_name
            df.to_excel(str(out_path), index=False)

            final = Path(tempfile.mktemp(suffix=".xlsx"))
            shutil.copy2(out_path, final)

            return FileResponse(
                str(final),
                filename=out_name,
                media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                headers={
                    "X-Original-Rows": str(original_rows),
                    "X-Cleaned-Rows": str(cleaned_rows),
                    "X-Removed": str(original_rows - cleaned_rows),
                },
            )

    # ── 统计信息 ──────────────────────────────────────
    @app.post("/api/pdf-info")
    async def pdf_info(file: UploadFile = File(...)):
        """
        上传PDF，返回页数和表格统计（不下载Excel）。
        适合先预览再决定是否处理。
        """
        if not file.filename.lower().endswith(".pdf"):
            raise HTTPException(400, "请上传PDF文件")

        import pdfplumber

        with tempfile.TemporaryDirectory() as tmpdir:
            pdf_path = Path(tmpdir) / file.filename
            with open(pdf_path, "wb") as f:
                f.write(await file.read())

            with pdfplumber.open(str(pdf_path)) as pdf:
                total_pages = len(pdf.pages)
                tables_found = 0
                total_rows = 0
                for page in pdf.pages:
                    table = page.extract_table()
                    if table:
                        tables_found += 1
                        total_rows += len(table)

            return {
                "filename": file.filename,
                "pages": total_pages,
                "pages_with_tables": tables_found,
                "total_rows": total_rows,
                "estimated_price": f"¥{max(total_pages * 0.3, 10):.0f}",
            }

    return app


# 直接运行
app = create_app()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("api_server:app", host="0.0.0.0", port=8080, reload=True)
