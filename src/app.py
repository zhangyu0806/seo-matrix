#!/usr/bin/env python3
"""
SEO内容矩阵工具 - Streamlit演示界面
"""

import streamlit as st
import sys
import os
import json
from datetime import datetime

# 添加src目录到路径
sys.path.insert(0, os.path.dirname(__file__))
from split_article import ArticleSplitter, PLATFORM_CONFIGS

st.set_page_config(
    page_title="SEO内容矩阵工具",
    page_icon="📊",
    layout="wide"
)

st.title("📊 SEO内容矩阵工具")
st.markdown("**一键将1篇长文章拆解为10条短内容，适配多平台发布**")

# 侧边栏
st.sidebar.header("⚙️ 设置")

# 平台选择
platform = st.sidebar.selectbox(
    "选择目标平台",
    options=["xiaohongshu", "douyin", "bilibili", "wechat", "all"],
    format_func=lambda x: {
        "xiaohongshu": "📱 小红书",
        "douyin": "🎵 抖音", 
        "bilibili": "🎮 B站专栏",
        "wechat": "💬 公众号",
        "all": "🌟 全部平台"
    }[x]
)

# 内容数量
num_parts = st.sidebar.slider("拆分数量", min_value=5, max_value=20, value=10)

# 主界面
col1, col2 = st.columns([1, 1])

with col1:
    st.header("📝 输入文章")
    
    input_method = st.radio("输入方式", ["粘贴文本", "上传文件"])
    
    if input_method == "粘贴文本":
        article_text = st.text_area(
            "粘贴您的长文章内容",
            height=400,
            placeholder="在此粘贴您的文章内容..."
        )
    else:
        uploaded_file = st.file_uploader("上传TXT文件", type=['txt'])
        if uploaded_file:
            article_text = uploaded_file.getvalue().decode('utf-8')
        else:
            article_text = ""

# 生成按钮
generate_btn = st.button("🚀 生成内容矩阵", type="primary", use_container_width=True)

# 结果展示
if generate_btn and article_text.strip():
    try:
        with st.spinner("正在生成内容矩阵..."):
            splitter = ArticleSplitter(article_text=article_text)
            
            # 显示文章信息
            with col2:
                st.header("📊 文章分析")
                st.info(f"**标题**: {splitter.title}")
                st.info(f"**关键词**: {', '.join(splitter.keywords[:5])}")
                st.metric("字数", f"{len(article_text)} 字")
            
            # 生成内容
            platforms = ['xiaohongshu', 'douyin', 'bilibili', 'wechat'] if platform == 'all' else [platform]
            
            for plat in platforms:
                config = PLATFORM_CONFIGS[plat]
                st.header(f"📱 {config['name']}")
                
                results = splitter.generate_for_platform(plat)
                
                # 显示结果
                for r in results:
                    with st.expander(f"#{r['index']} {r['title']}", expanded=False):
                        st.markdown(f"**标题**: {r['title']}")
                        st.markdown(f"**内容**:\n{r['content']}")
                        if r['hashtags']:
                            st.markdown(f"**标签**: {' '.join(r['hashtags'])}")
                        st.caption(f"字数: {r['word_count']} | 平台: {r['platform_name']}")
                        
                        # 复制按钮
                        copy_text = f"{r['title']}\n\n{r['content']}\n\n{' '.join(r['hashtags'])}"
                        st.code(copy_text, language=None)
                
                # 下载按钮
                data_str = json.dumps(results, ensure_ascii=False, indent=2)
                st.download_button(
                    label=f"⬇️ 下载{config['name']}内容",
                    data=data_str,
                    file_name=f"{plat}_content_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json",
                    mime="application/json"
                )
                
    except Exception as e:
        st.error(f"生成失败: {str(e)}")

# 底部信息
st.divider()
st.markdown("""
### 💡 使用说明
1. 粘贴或上传您的长文章内容
2. 选择目标平台
3. 点击"生成内容矩阵"
4. 查看并复制生成的内容

### 🎯 定价
- **试用**: 5篇文章免费体验
- **包月**: 100条内容/月 = ¥5,000-10,000/月
- **按需**: ¥50-100/篇

### 📞 联系我们
- 微信: 待填写
- 邮箱: 待填写
""")

# 示例文章
with st.expander("📖 查看示例文章"):
    st.markdown("""
    # 如何用AI提高工作效率
    
    ## 什么是AI工具
    AI工具是利用人工智能技术帮助我们完成各种任务的软件和应用。它们可以自动化重复性工作，提供智能建议，大大提高我们的工作效率。
    
    ## AI工具的分类
    目前市面上的AI工具主要分为以下几类：
    1. 文字处理类：如ChatGPT、Claude等，可以帮助写作、翻译、总结
    2. 图像生成类：如Midjourney、Stable Diffusion等，可以生成各种图片
    3. 数据分析类：可以帮助处理和分析大量数据
    4. 自动化类：可以自动执行重复性任务
    
    ## 如何选择合适的AI工具
    选择AI工具时需要考虑以下几点：
    - 你的具体需求是什么
    - 工具的易用性
    - 价格是否合理
    - 是否有良好的技术支持
    
    ## AI工具的实际应用场景
    1. 内容创作：写文章、生成社交媒体内容
    2. 客户服务：自动回复客户咨询
    3. 数据分析：快速处理和分析业务数据
    4. 设计辅助：快速生成设计稿
    
    ## 使用AI工具的注意事项
    - AI只是辅助工具，不能完全替代人类
    - 需要对AI生成的内容进行审核和调整
    - 注意保护数据隐私和安全
    - 持续学习新工具的使用方法
    
    ## 总结
    AI工具正在改变我们的工作方式，掌握这些工具可以让我们在竞争中保持优势。建议从简单的工具开始，逐步深入学习和应用。
    """)
