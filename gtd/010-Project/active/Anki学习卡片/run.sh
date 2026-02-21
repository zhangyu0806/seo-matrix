#!/bin/bash
# Anki卡片生成器 - 快速启动脚本

echo "🎴 Anki卡片生成器 - 命令行工具"
echo "================================"
echo ""

# 检查Python版本
python_version=$(python3 --version 2>&1 | awk '{print $2}')
echo "✓ Python版本: $python_version"

# 检查是否安装了依赖
echo ""
echo "📦 检查依赖..."

if ! python3 -c "import pdfplumber" 2>/dev/null; then
    echo "⚠️  未检测到pdfplumber，正在安装依赖..."
    pip3 install -r requirements.txt
    echo "✓ 依赖安装完成"
else
    echo "✓ 依赖已安装"
fi

echo ""
echo "🎯 使用方法："
echo ""
echo "基础用法："
echo "  python3 code/anki_generator_v2.py input.pdf output.apkg"
echo ""
echo "示例："
echo "  python3 code/anki_generator_v2.py 教材.pdf 我的卡片.apkg"
echo ""
echo "Web界面（可选）："
echo "  streamlit run code/web_ui.py"
echo ""

# 如果提供了命令行参数，执行生成
if [ $# -ge 2 ]; then
    echo "🚀 开始生成Anki卡片..."
    python3 code/anki_generator_v2.py "$1" "$2"
else
    echo "💡 提示：运行 'bash run.sh input.pdf output.apkg' 开始生成"
fi
