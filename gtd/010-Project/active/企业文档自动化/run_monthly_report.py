#!/usr/bin/env python3
"""
一键运行财务月度报表处理流程
将所有步骤整合为一个脚本
"""

import sys
import subprocess
from pathlib import Path
import time

def run_command(cmd, description):
    """运行命令并显示进度"""
    print(f"\n{'='*60}")
    print(f"🔄 {description}")
    print(f"{'='*60}")
    result = subprocess.run(cmd, shell=True, capture_output=False, text=True)
    if result.returncode != 0:
        print(f"❌ {description} 失败")
        return False
    print(f"✅ {description} 完成")
    return True

def main():
    """主流程"""
    if len(sys.argv) < 2:
        print("用法: python3 run_monthly_report.py <发票目录> [输出目录]")
        print("示例: python3 run_monthly_report.py input_invoices/ output/")
        sys.exit(1)

    # 获取项目根目录
    project_root = Path(__file__).parent
    code_dir = project_root / "code"

    input_dir = Path(sys.argv[1])
    output_dir = Path(sys.argv[2]) if len(sys.argv) > 2 else Path("output")

    if not input_dir.exists():
        print(f"❌ 输入目录不存在: {input_dir}")
        sys.exit(1)

    # 创建工作目录
    work_dir = input_dir.parent
    step1_dir = work_dir / "step1_extracted"
    step2_file = work_dir / "step2_merged.xlsx"
    step3_file = work_dir / "step3_cleaned.xlsx"
    template_file = work_dir / "template.docx"

    start_time = time.time()

    print("""
╔════════════════════════════════════════════════════════╗
║   财务月度报表处理 - 自动化流程                        ║
║   PDF提取 → Excel合并 → 数据清洗 → 生成报告           ║
╚════════════════════════════════════════════════════════╝
    """)

    # 第1步：PDF批量提取
    cmd1 = f"cd {project_root} && python3 {code_dir}/docauto.py pdf2excel {input_dir}/ {step1_dir}/"
    if not run_command(cmd1, "第1步：PDF发票批量提取"):
        sys.exit(1)

    # 第2步：合并Excel
    cmd2 = f"cd {project_root} && python3 {code_dir}/merge_excel.py {step1_dir}/ {step2_file}"
    if not run_command(cmd2, "第2步：合并Excel文件"):
        sys.exit(1)

    # 第3步：数据清洗
    cmd3 = f"cd {project_root} && python3 {code_dir}/docauto.py clean {step2_file} {step3_file}"
    if not run_command(cmd3, "第3步：数据清洗"):
        sys.exit(1)

    # 第4步：生成报告（需要模板）
    if not template_file.exists():
        print(f"\n⚠️  警告：模板文件不存在: {template_file}")
        print("📝 正在创建默认模板...")

        cmd_create_template = f"cd {project_root} && python3 {code_dir}/create_report_template.py"
        # 创建模板到指定位置
        result = subprocess.run(cmd_create_template, shell=True, capture_output=True, text=True)
        if result.returncode == 0:
            print("✅ 默认模板已创建")
        else:
            print("❌ 无法创建模板，跳过报告生成")
            sys.exit(1)

    cmd4 = f"cd {project_root} && python3 {code_dir}/generate_monthly_report.py {step3_file} {template_file} {output_dir}/"
    if not run_command(cmd4, "第4步：生成月度汇总报告"):
        sys.exit(1)

    # 完成
    elapsed = time.time() - start_time
    print(f"""
╔════════════════════════════════════════════════════════╗
║   ✅ 全部完成！                                         ║
║   处理时间: {elapsed:.1f}秒                                    ║
║   输出目录: {output_dir}                          ║
╚════════════════════════════════════════════════════════╝

📊 处理摘要：
   - PDF发票 → Excel: {len(list(step1_dir.glob('*.xlsx')))} 个文件
   - 合并数据: {step2_file.stat().st_size if step2_file.exists() else 0:,} 字节
   - 清洗数据: {step3_file.stat().st_size if step3_file.exists() else 0:,} 字节
   - 汇总报告: {len(list(output_dir.glob('*.docx'))) if output_dir.exists() else 0} 个文件

💡 提示：打开 {output_dir}/monthly_report_*.docx 查看报告
    """)

if __name__ == "__main__":
    main()
