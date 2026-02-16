#!/usr/bin/env python3
"""
Word模板自动填充工具
使用docxtpl库批量生成Word文档
"""

from docx import Document
from docxtpl import DocxTemplate
import json
from pathlib import Path
import sys

def load_template(template_path):
    """加载Word模板"""
    try:
        template = DocxTemplate(template_path)
        print(f"✓ 模板加载成功：{template_path}")
        return template
    except Exception as e:
        print(f"模板加载失败：{e}")
        return None

def load_data(data_file):
    """加载填充数据"""
    data_path = Path(data_file)
    
    if not data_path.exists():
        print(f"数据文件不存在：{data_file}")
        return None
    
    # 根据文件类型加载
    if data_path.suffix == '.json':
        try:
            with open(data_path, 'r', encoding='utf-8') as f:
                data = json.load(f)
            print(f"✓ 数据加载成功（JSON）")
            return data
        except Exception as e:
            print(f"JSON加载失败：{e}")
            return None
    elif data_path.suffix in ['.xlsx', '.xls']:
        try:
            import pandas as pd
            df = pd.read_excel(data_file)
            data = df.to_dict('records')
            print(f"✓ 数据加载成功（Excel）：{len(data)}条记录")
            return data
        except Exception as e:
            print(f"Excel加载失败：{e}")
            return None
    else:
        print(f"不支持的数据格式：{data_path.suffix}")
        return None

def generate_document(template, data, output_path):
    """生成单个文档"""
    try:
        # 填充模板
        template.render(data)
        
        # 保存
        output_path = Path(output_path)
        output_path.parent.mkdir(parents=True, exist_ok=True)
        
        template.save(output_path)
        print(f"✓ 文档已生成：{output_path}")
        return True
        
    except Exception as e:
        print(f"文档生成失败：{e}")
        return False

def batch_generate(template_path, data_path, output_dir):
    """批量生成文档"""
    print(f"\n{'='*50}")
    print(f"Word模板批量生成")
    print(f"{'='*50}")
    print(f"模板：{template_path}")
    print(f"数据：{data_path}")
    print(f"输出：{output_dir}")
    
    # 加载模板
    template = load_template(template_path)
    if not template:
        return
    
    # 加载数据
    data = load_data(data_path)
    if not data:
        return
    
    # 判断数据是单个字典还是列表
    if isinstance(data, dict):
        data = [data]
    
    # 创建输出目录
    output_path = Path(output_dir)
    output_path.mkdir(parents=True, exist_ok=True)
    
    # 批量生成
    success_count = 0
    for i, item in enumerate(data, 1):
        print(f"\n[{i}/{len(data)}] 处理中...")
        
        # 如果有字段指定输出文件名
        if 'filename' in item:
            filename = f"{item['filename']}.docx"
        elif 'name' in item:
            filename = f"{item['name']}.docx"
        elif '标题' in item:
            filename = f"{item['标题']}.docx"
        else:
            filename = f"document_{i}.docx"
        
        output_file = output_path / filename
        
        if generate_document(template, item, output_file):
            success_count += 1
    
    print(f"\n{'='*50}")
    print(f"批量生成完成！")
    print(f"成功：{success_count}/{len(data)}")
    print(f"输出目录：{output_dir}")

def create_sample_template(output_path):
    """创建示例模板"""
    doc = Document()
    
    # 添加内容
    doc.add_heading('文档标题：{{标题}}', 0)
    
    doc.add_heading('基本信息', 1)
    doc.add_paragraph('日期：{{日期}}')
    doc.add_paragraph('编号：{{编号}}')
    
    doc.add_heading('客户信息', 1)
    doc.add_paragraph('公司名称：{{公司名称}}')
    doc.add_paragraph('联系人：{{联系人}}')
    doc.add_paragraph('电话：{{电话}}')
    doc.add_paragraph('邮箱：{{邮箱}}')
    
    doc.add_heading('内容详情', 1)
    doc.add_paragraph('{{详情}}')
    
    # 保存
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    doc.save(output_path)
    
    print(f"✓ 示例模板已创建：{output_path}")
    print("\n模板变量说明：")
    print("  {{标题}} - 文档标题")
    print("  {{日期}} - 日期")
    print("  {{编号}} - 编号")
    print("  {{公司名称}} - 公司名称")
    print("  {{联系人}} - 联系人")
    print("  {{电话}} - 电话")
    print("  {{邮箱}} - 邮箱")
    print("  {{详情}} - 详细内容")

def create_sample_data(output_path):
    """创建示例数据"""
    data = {
        "标题": "项目报价单",
        "日期": "2026年2月16日",
        "编号": "QT-2026-0216-001",
        "公司名称": "示例科技有限公司",
        "联系人": "张三",
        "电话": "138-0000-0000",
        "邮箱": "zhangsan@example.com",
        "详情": "这是一个示例文档，展示了Word模板自动填充的功能。"
    }
    
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    
    print(f"✓ 示例数据已创建：{output_path}")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("用法：")
        print("  生成文档：python word_generator.py template.docx data.json output_dir/")
        print("  创建示例：python word_generator.py --sample")
        sys.exit(1)
    
    if sys.argv[1] == "--sample":
        print("\n创建示例模板和数据...")
        create_sample_template("templates/sample_template.docx")
        create_sample_data("templates/sample_data.json")
        print("\n现在可以运行：")
        print("  python word_generator.py templates/sample_template.docx templates/sample_data.json output/")
    else:
        if len(sys.argv) >= 4:
            template_path = sys.argv[1]
            data_path = sys.argv[2]
            output_dir = sys.argv[3]
            batch_generate(template_path, data_path, output_dir)
        else:
            print("错误：需要提供模板、数据和输出目录")
            sys.exit(1)
