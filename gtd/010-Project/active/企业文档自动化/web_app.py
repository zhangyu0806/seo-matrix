#!/usr/bin/env python3
"""
企业文档自动化工具 - Web界面
使用Streamlit提供简单的Web界面
"""

import streamlit as st
import pandas as pd
from pathlib import Path
import sys
import json

# 添加code目录到路径
sys.path.insert(0, str(Path(__file__).parent / "code"))

from pdf_to_excel import extract_tables_from_pdf, clean_table_data, tables_to_excel
from excel_cleaner import clean_excel
from word_generator import load_template, load_data, batch_generate

# 页面配置
st.set_page_config(
    page_title="企业文档自动化工具",
    page_icon="📄",
    layout="wide"
)

# 自定义CSS
st.markdown("""
    <style>
        .main-header {
            font-size: 2.5rem;
            font-weight: bold;
            color: #1f77b4;
            margin-bottom: 1rem;
        }
        .feature-box {
            padding: 1rem;
            border-radius: 0.5rem;
            background-color: #f0f2f6;
            margin: 1rem 0;
        }
        .success-box {
            padding: 1rem;
            border-radius: 0.5rem;
            background-color: #d4edda;
            border: 1px solid #c3e6cb;
            color: #155724;
        }
    </style>
""", unsafe_allow_html=True)

# 主标题
st.markdown('<div class="main-header">📄 企业文档自动化工具</div>', unsafe_allow_html=True)

st.markdown("""
**批量处理PDF发票/合同，自动提取表格数据到Excel，智能清洗数据，批量生成Word文档。**

---
""")

# 侧边栏
st.sidebar.title("🔧 功能选择")

# 选择功能
function = st.sidebar.radio(
    "选择功能",
    ["📊 PDF → Excel", "🧹 Excel数据清洗", "📝 Word模板生成", "💰 定价说明"]
)

# ==================== PDF → Excel ====================
if function == "📊 PDF → Excel":
    st.header("📊 PDF表格提取到Excel")

    st.markdown("""
    **功能说明：**
    - 自动识别PDF中的表格结构
    - 支持多页PDF批量处理
    - 保留原始格式，无需手动调整

    **适用场景：**
    - 发票批量处理
    - 财务报表提取
    - 合同条款整理
    """)

    # 上传文件
    uploaded_file = st.file_uploader(
        "上传PDF文件",
        type=['pdf'],
        help="支持单个PDF文件或多个PDF文件"
    )

    if uploaded_file:
        st.success(f"✓ 已上传：{uploaded_file.name}")

        # 处理按钮
        if st.button("🚀 开始处理", type="primary"):
            with st.spinner("正在处理PDF..."):
                # 保存上传的文件
                temp_pdf = f"/tmp/{uploaded_file.name}"
                with open(temp_pdf, "wb") as f:
                    f.write(uploaded_file.getbuffer())

                # 提取表格
                tables = extract_tables_from_pdf(temp_pdf)

                if tables:
                    # 清洗数据
                    cleaned_tables = clean_table_data(tables)

                    if cleaned_tables:
                        # 转换为DataFrame
                        max_cols = max(len(row) for row in cleaned_tables)
                        padded_tables = []
                        for row in cleaned_tables:
                            padded_row = row + [""] * (max_cols - len(row))
                            padded_tables.append(padded_row)

                        df = pd.DataFrame(padded_tables)

                        # 显示结果
                        st.success("✓ 处理完成！")
                        st.write(f"**提取数据：** {len(cleaned_tables)} 行 × {len(df.columns)} 列")

                        st.dataframe(df.head(20), use_container_width=True)

                        # 下载按钮
                        output_file = f"/tmp/{uploaded_file.stem}.xlsx"
                        df.to_excel(output_file, index=False, header=False)

                        with open(output_file, "rb") as f:
                            st.download_button(
                                label="📥 下载Excel文件",
                                data=f,
                                file_name=f"{uploaded_file.stem}.xlsx",
                                mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                            )
                    else:
                        st.error("❌ 清洗后无有效数据")
                else:
                    st.error("❌ 未找到表格数据，请确认PDF包含表格")

    # 演示样本
    st.markdown("---")
    st.subheader("🎯 演示样本")

    if st.button("加载演示样本"):
        sample_path = Path("code/samples")
        if sample_path.exists():
            samples = list(sample_path.glob("*.pdf"))
            if samples:
                st.write(f"找到 {len(samples)} 个演示样本：")
                for sample in samples:
                    st.write(f"- {sample.name}")
            else:
                st.info("暂无演示样本")
        else:
            st.info("暂无演示样本")

# ==================== Excel数据清洗 ====================
elif function == "🧹 Excel数据清洗":
    st.header("🧹 Excel数据智能清洗")

    st.markdown("""
    **功能说明：**
    - 自动去重、删除空行
    - 统一文本格式（去除空格）
    - 数据验证（提示空值、类型错误）
    - 标准化列名

    **适用场景：**
    - 手动录入的数据整理
    - 从多个来源合并的数据
    - 需要标准化格式的数据
    """)

    # 上传文件
    uploaded_file = st.file_uploader(
        "上传Excel文件",
        type=['xlsx', 'xls'],
        help="支持.xlsx和.xls格式"
    )

    if uploaded_file:
        st.success(f"✓ 已上传：{uploaded_file.name}")

        # 读取并显示原始数据
        df_original = pd.read_excel(uploaded_file)

        st.subheader("原始数据")
        st.write(f"**大小：** {df_original.shape[0]} 行 × {df_original.shape[1]} 列")
        st.dataframe(df_original.head(10), use_container_width=True)

        # 清洗选项
        st.subheader("清洗选项")

        remove_dup = st.checkbox("去除重复行", value=True)
        remove_empty = st.checkbox("删除空行", value=True)
        normalize_txt = st.checkbox("统一文本格式", value=True)
        standard_col = st.checkbox("标准化列名", value=True)

        # 处理按钮
        if st.button("🧹 开始清洗", type="primary"):
            with st.spinner("正在清洗数据..."):
                df_cleaned = df_original.copy()

                # 删除空行
                if remove_empty:
                    original_count = len(df_cleaned)
                    df_cleaned = df_cleaned.dropna(how='all')
                    removed = original_count - len(df_cleaned)
                    if removed > 0:
                        st.info(f"删除了 {removed} 行空数据")

                # 去重
                if remove_dup:
                    original_count = len(df_cleaned)
                    df_cleaned = df_cleaned.drop_duplicates()
                    removed = original_count - len(df_cleaned)
                    if removed > 0:
                        st.info(f"删除了 {removed} 行重复数据")

                # 标准化列名
                if standard_col:
                    df_cleaned.columns = df_cleaned.columns.str.strip()
                    df_cleaned.columns = df_cleaned.columns.str.replace(r'[^\w\u4e00-\u9fff]', '_', regex=True)
                    st.success("✓ 列名已标准化")

                # 统一文本格式
                if normalize_txt:
                    for col in df_cleaned.select_dtypes(include=['object']).columns:
                        df_cleaned[col] = df_cleaned[col].str.strip()
                        df_cleaned[col] = df_cleaned[col].str.replace(r'\s+', ' ', regex=True)
                    st.success("✓ 文本格式已统一")

                # 显示结果
                st.success("✓ 清洗完成！")
                st.write(f"**清洗后：** {df_cleaned.shape[0]} 行 × {df_cleaned.shape[1]} 列")

                st.dataframe(df_cleaned.head(10), use_container_width=True)

                # 下载按钮
                output_file = f"/tmp/cleaned_{uploaded_file.name}"
                df_cleaned.to_excel(output_file, index=False)

                with open(output_file, "rb") as f:
                    st.download_button(
                        label="📥 下载清洗后的Excel",
                        data=f,
                        file_name=f"cleaned_{uploaded_file.name}",
                        mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                    )

# ==================== Word模板生成 ====================
elif function == "📝 Word模板生成":
    st.header("📝 Word模板批量生成")

    st.markdown("""
    **功能说明：**
    - 支持Jinja2模板语法
    - 批量生成合同、标书等文档
    - 自动填充数据，零出错

    **适用场景：**
    - 批量生成合同
    - 标书文档生成
    - 证书批量制作
    - 报告自动生成
    """)

    # 上传模板和数据
    col1, col2 = st.columns(2)

    with col1:
        template_file = st.file_uploader(
            "上传Word模板",
            type=['docx'],
            key="template"
        )

    with col2:
        data_file = st.file_uploader(
            "上传数据文件（JSON或Excel）",
            type=['json', 'xlsx', 'xls'],
            key="data"
        )

    if template_file and data_file:
        st.success("✓ 文件已上传")

        # 显示说明
        st.info("""
        **模板语法示例：**
        - `{{公司名称}}` - 公司名称
        - `{{日期}}` - 日期
        - `{% for item in items %}` - 循环
        """)

        # 处理按钮
        if st.button("📝 生成文档", type="primary"):
            with st.spinner("正在生成文档..."):
                st.info("此功能需要进一步开发，目前请使用命令行版本")
                st.code("python code/word_generator.py template.docx data.json output/")

# ==================== 定价说明 ====================
elif function == "💰 定价说明":
    st.header("💰 服务定价")

    st.markdown("""
    ### 按需付费

    | 服务类型 | 价格 | 说明 |
    |---------|------|------|
    | PDF处理 | 0.2-0.5元/页 | 根据复杂度定价 |
    | Excel清洗 | 0.1-0.3元/行 | 根据数据量定价 |
    | Word生成 | 1-5元/份 | 根据模板复杂度 |
    | 定制开发 | 面议 | 根据需求评估 |

    ### 包月服务

    | 套餐 | 价格 | 适用场景 |
    |------|------|----------|
    | 基础版 | 1000元/月 | 月处理1000页PDF |
    | 专业版 | 3000元/月 | 月处理5000页PDF |
    | 企业版 | 5000元/月 | 无限制 + 定制开发 |

    ### 免费试用

    🎁 **新客户免费测试5页**

    发送您的PDF样本，我们将返回处理结果供您评估。

    ---
    **联系方式：**
    - 评论留言
    - 私信咨询
    - 免费测试5页
    """)

# ==================== 页脚 ====================
st.markdown("---")
st.markdown("""
<div class="feature-box">
<strong>🎯 免费试用</strong><br>
先免费测试5页，满意再谈合作。<br>
发送您的PDF样本，我们将返回处理结果供您评估。
</div>

<div class="feature-box">
<strong>💼 适用行业</strong><br>
• 律所 - 合同条款提取、案件文档整理<br>
• 财务公司 - 发票批量处理、报表自动化<br>
• 招投标 - 标书文档生成、格式统一<br>
• 制造业 - 订单处理、合同生成
</div>
""", unsafe_allow_html=True)

st.markdown("""
---

**技术支持** | 企业文档自动化团队 | 专注AI自动化 + B2B服务
""")
