#!/bin/bash
# 部署脚本：将三个项目的干净代码推送到新的Public仓库
# 使用方法：bash deploy_repos.sh
# 前提：子宇已创建 docauto / anki-card-generator / ai-content-matrix 三个仓库

set -e
GITHUB_USER="zhangyu0806"
BASE_DIR="/root/.openclaw/workspace/gtd/010-Project/active"

echo "=== 部署三个项目到GitHub ==="

# --- 项目1: docauto（企业文档自动化）---
echo ""
echo ">>> 1/3 部署 docauto..."
REPO1="docauto"
TMP1=$(mktemp -d)
cd "$TMP1"
git init
git remote add origin "https://github.com/$GITHUB_USER/$REPO1.git"

# 复制干净文件
cp "$BASE_DIR/企业文档自动化/README.md" .
cp "$BASE_DIR/企业文档自动化/requirements.txt" .
mkdir -p code
for f in docauto.py api_server.py pdf_to_excel_v2.py excel_cleaner.py word_generator.py ofd_processor.py; do
  [ -f "$BASE_DIR/企业文档自动化/code/$f" ] && cp "$BASE_DIR/企业文档自动化/code/$f" code/
done
[ -d "$BASE_DIR/企业文档自动化/code/templates" ] && cp -r "$BASE_DIR/企业文档自动化/code/templates" code/
[ -d "$BASE_DIR/企业文档自动化/code/samples" ] && cp -r "$BASE_DIR/企业文档自动化/code/samples" code/
[ -d "$BASE_DIR/企业文档自动化/docs" ] && cp -r "$BASE_DIR/企业文档自动化/docs" .

cat > .gitignore << 'EOF'
__pycache__/
*.pyc
venv/
.env
output/
demo_output/
test_output*
cleaned_output*
*.tar.gz
EOF

git add -A
git commit -m "初始提交：企业文档自动化工具"
git branch -M main
git push -u origin main --force
echo "✅ docauto 部署完成"

# --- 项目2: anki-card-generator ---
echo ""
echo ">>> 2/3 部署 anki-card-generator..."
REPO2="anki-card-generator"
TMP2=$(mktemp -d)
cd "$TMP2"
git init
git remote add origin "https://github.com/$GITHUB_USER/$REPO2.git"

cp "$BASE_DIR/Anki学习卡片/README.md" .
cp "$BASE_DIR/Anki学习卡片/requirements.txt" .
cp "$BASE_DIR/Anki学习卡片/app.py" .
[ -d "$BASE_DIR/Anki学习卡片/code" ] && cp -r "$BASE_DIR/Anki学习卡片/code" .
[ -d "$BASE_DIR/Anki学习卡片/demo" ] && cp -r "$BASE_DIR/Anki学习卡片/demo" .

cat > .gitignore << 'EOF'
__pycache__/
*.pyc
venv/
.env
*.pdf
*.apkg
EOF

git add -A
git commit -m "初始提交：PDF转Anki卡片自动生成器"
git branch -M main
git push -u origin main --force
echo "✅ anki-card-generator 部署完成"

# --- 项目3: ai-content-matrix ---
echo ""
echo ">>> 3/3 部署 ai-content-matrix..."
REPO3="ai-content-matrix"
TMP3=$(mktemp -d)
cd "$TMP3"
git init
git remote add origin "https://github.com/$GITHUB_USER/$REPO3.git"

cp "$BASE_DIR/SEO内容矩阵/README.md" .
cp "$BASE_DIR/SEO内容矩阵/requirements.txt" .
cp "$BASE_DIR/SEO内容矩阵/app.py" .
cp "$BASE_DIR/SEO内容矩阵/content_splitter.py" .
[ -d "$BASE_DIR/SEO内容矩阵/docs" ] && cp -r "$BASE_DIR/SEO内容矩阵/docs" .
[ -d "$BASE_DIR/SEO内容矩阵/output" ] && mkdir -p output && echo "输出目录" > output/.gitkeep

cat > .gitignore << 'EOF'
__pycache__/
*.pyc
venv/
.env
output/*.json
output/*.md
!output/.gitkeep
EOF

git add -A
git commit -m "初始提交：AI内容矩阵生成器"
git branch -M main
git push -u origin main --force
echo "✅ ai-content-matrix 部署完成"

# 清理
rm -rf "$TMP1" "$TMP2" "$TMP3"

echo ""
echo "=== 全部完成！三个仓库已部署 ==="
echo "https://github.com/$GITHUB_USER/docauto"
echo "https://github.com/$GITHUB_USER/anki-card-generator"
echo "https://github.com/$GITHUB_USER/ai-content-matrix"
