#!/usr/bin/env python3
"""
Anki卡片生成器 - Web界面
使用Streamlit搭建简单的Web工具
"""

import streamlit as st
import pandas as pd
from pathlib import Path
import sys
import json

# 添加项目路径
sys.path.insert(0, str(Path(__file__).parent))

from pdf_to_anki import PDFParser, AnkiCardGenerator

def main():
    st.set_page_config(
        page_title="Anki卡片生成器",
        page_icon="📚",
        layout="wide"
    )
    
    st.title("📚 PDF → Anki卡片生成器")
    st.markdown("---")
    
    # 侧边栏说明
    st.sidebar.header("使用说明")
    st.sidebar.markdown("""
    1. 上传PDF教材（支持中文）
    2. 选择卡片类型
    3. 点击生成按钮
    4. 下载Anki导入文件
    
    支持的卡片类型：
    - **问答卡**：问题和答案
    - **填空卡**：填空题
    - **概念卡**：重点概念
    """)
    
    st.sidebar.markdown("---")
    st.sidebar.markdown("**提示**：")
    st.sidebar.markdown("- 教材最好有明确的章节结构")
    st.sidebar.markdown("- 章节标题使用'第X章'或'X.X'格式")
    st.sidebar.markdown("- 提取效果取决于教材格式")
    
    # 主界面
    col1, col2 = st.columns([2, 1])
    
    with col1:
        st.header("上传PDF")
        
        uploaded_file = st.file_uploader(
            "选择PDF教材",
            type=['pdf'],
            help="上传要制作卡片的PDF教材"
        )
        
        if uploaded_file:
            st.success(f"已上传：{uploaded_file.name}")
            st.info(f"文件大小：{uploaded_file.size / 1024:.1f} KB")
    
    with col2:
        st.header("卡片设置")
        
        card_types = st.multiselect(
            "选择卡片类型",
            ["问答卡", "填空卡", "概念卡"],
            default=["问答卡", "填空卡"]
        )
        
        max_cards = st.slider(
            "每章最多卡片数",
            min_value=1,
            max_value=20,
            value=10
        )
        
        include_tags = st.checkbox("包含章节标签", value=True)
    
    st.markdown("---")
    
    # 生成按钮
    if uploaded_file and card_types:
        if st.button("🚀 生成Anki卡片", type="primary"):
            generate_cards(uploaded_file, card_types, max_cards, include_tags)
    else:
        st.warning("请先上传PDF并选择卡片类型")

def generate_cards(uploaded_file, card_types, max_cards, include_tags):
    """生成卡片"""
    st.header("生成进度")
    
    # 创建进度条
    progress_bar = st.progress(0)
    status_text = st.empty()
    
    try:
        # 保存上传的文件
        input_path = Path(f"temp_{uploaded_file.name}")
        with open(input_path, "wb") as f:
            f.write(uploaded_file.getbuffer())
        
        progress_bar.progress(20)
        status_text.text("正在解析PDF...")
        
        # 解析PDF
        parser = PDFParser(str(input_path))
        chapters = parser.extract_chapters()
        
        if not chapters:
            st.warning("未检测到章节结构，将使用全文档模式")
        
        progress_bar.progress(40)
        status_text.text("正在提取重点内容...")
        
        key_points = parser.extract_key_points()
        
        if not key_points:
            st.error("未能提取到重点内容")
            st.info("可能原因：")
            st.info("- PDF格式不支持（扫描版PDF）")
            st.info("- 教材没有明确的章节结构")
            st.info("- 文字编码问题")
            return
        
        progress_bar.progress(60)
        status_text.text(f"提取到 {len(key_points)} 个重点")
        
        # 生成卡片
        generator = AnkiCardGenerator()
        
        if "问答卡" in card_types:
            generator.generate_qa_cards(key_points)
        
        if "填空卡" in card_types:
            generator.generate_cloze_cards(key_points)
        
        if "概念卡" in card_types:
            # 概念卡使用重点内容直接
            for point in key_points:
                generator.cards.append({
                    'type': 'concept',
                    'front': point['content'][:50] + "...",
                    'back': point['content'],
                    'tags': [point['chapter']] if include_tags else [],
                    'deck': 'Default'
                })
        
        progress_bar.progress(80)
        status_text.text(f"生成了 {len(generator.cards)} 张卡片")
        
        # 保存到文件
        output_path = f"anki_cards_{uploaded_file.stem}.txt"
        generator.save_anki_format(output_path)
        
        progress_bar.progress(100)
        status_text.text("✓ 生成完成！")
        
        st.success(f"✓ 成功生成 {len(generator.cards)} 张Anki卡片")
        
        # 显示预览
        st.markdown("---")
        st.header("卡片预览")
        
        preview_df = pd.DataFrame([
            {
                '正面': card['front'][:50] + "...",
                '背面': card['back'][:50] + "...",
                '类型': card['type'],
                '标签': ', '.join(card['tags'])
            }
            for card in generator.cards[:10]
        ])
        
        st.dataframe(preview_df, use_container_width=True)
        
        if len(generator.cards) > 10:
            st.info(f"还有 {len(generator.cards) - 10} 张卡片未显示")
        
        # 下载按钮
        st.markdown("---")
        st.header("下载卡片")
        
        with open(output_path, 'r', encoding='utf-8') as f:
            st.download_button(
                label="📥 下载Anki导入文件",
                data=f,
                file_name=output_path,
                mime="text/plain",
                help="下载后，在Anki中选择'文件→导入'来导入卡片"
            )
        
        # 使用说明
        st.markdown("---")
        st.header("如何导入到Anki")
        st.markdown("""
        1. 在Anki中，选择 **文件 → 导入**
        2. 选择下载的 `.txt` 文件
        3. 导入模式选择 **制表符分隔**
        4. 点击 **导入**
        5. 卡片将出现在指定的牌组中
        """)
        
        # 清理临时文件
        input_path.unlink()
        
    except Exception as e:
        st.error(f"生成失败：{e}")
        st.info("请检查PDF文件格式是否正确")

if __name__ == "__main__":
    main()
