# SEO内容矩阵工具

## 项目目标
将1篇长文章自动拆解为10条短内容，适配多平台发布。

## 支持平台
- 小红书
- 抖音
- B站（专栏）
- 公众号

## 核心功能
1. **文章拆解**：1篇长文 → 10条短内容
2. **SEO优化**：关键词提取、标题优化
3. **多平台适配**：自动调整格式和风格
4. **批量生成**：支持批量处理多篇文章

## 技术栈
- Python 3.10+
- OpenAI API（或兼容API）
- Streamlit（演示界面）
- GitHub Pages（静态展示）

## 定价策略
- 100条内容/月 = 5000-10000元/月
- 按需定制：50-100元/篇

## 使用方式
```bash
# CLI方式
python src/split_article.py --article input.txt --platform xiaohongshu

# Web界面
streamlit run src/app.py
```

## 进展记录
- 2026-03-01 10:30: 项目启动，创建目录结构
