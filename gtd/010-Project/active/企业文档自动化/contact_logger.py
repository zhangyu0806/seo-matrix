#!/usr/bin/env python3
"""
客户联系日志记录器
用于跟踪电话/邮件/官网留言的客户联系情况
"""

import json
from datetime import datetime
from pathlib import_path

CONTACT_LOG_FILE = "/root/.openclaw/workspace/gtd/010-Project/active/企业文档自动化/contact_log.json"

def load_contacts():
    """加载联系日志"""
    try:
        with open(CONTACT_LOG_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    except FileNotFoundError:
        return []

def save_contacts(contacts):
    """保存联系日志"""
    with open(CONTACT_LOG_FILE, 'w', encoding='utf-8') as f:
        json.dump(contacts, f, ensure_ascii=False, indent=2)

def log_contact(company_name, contact_type, method, result, notes="", next_action=""):
    """
    记录一次客户联系

    Args:
        company_name: 公司名称
        contact_type: 客户类型（律所/财务/招投标）
        method: 联系方式（电话/邮件/官网留言）
        result: 联系结果（未接通/已接通/有兴趣/拒绝/需跟进）
        notes: 备注信息
        next_action: 下一步行动
    """
    contacts = load_contacts()

    contact = {
        "timestamp": datetime.now().isoformat(),
        "company": company_name,
        "type": contact_type,
        "method": method,
        "result": result,
        "notes": notes,
        "next_action": next_action
    }

    contacts.append(contact)
    save_contacts(contacts)

    print(f"✅ 已记录联系：{company_name} | {method} | {result}")
    return contact

def get_contacts_by_result(result):
    """获取特定结果的所有联系记录"""
    contacts = load_contacts()
    return [c for c in contacts if c['result'] == result]

def get_contacts_by_type(contact_type):
    """获取特定类型的所有联系记录"""
    contacts = load_contacts()
    return [c for c in contacts if c['type'] == contact_type]

def get_summary():
    """获取联系统计摘要"""
    contacts = load_contacts()

    total = len(contacts)
    if total == 0:
        print("📊 暂无联系记录")
        return

    # 按结果统计
    result_counts = {}
    for c in contacts:
        result = c['result']
        result_counts[result] = result_counts.get(result, 0) + 1

    # 按方式统计
    method_counts = {}
    for c in contacts:
        method = c['method']
        method_counts[method] = method_counts.get(method, 0) + 1

    print(f"""
📊 联系统计摘要
{'='*40}
总联系次数：{total}

按结果分类：
""")
    for result, count in sorted(result_counts.items(), key=lambda x: -x[1]):
        print(f"  {result}: {count}")

    print(f"\n按联系方式分类：")
    for method, count in sorted(method_counts.items(), key=lambda x: -x[1]):
        print(f"  {method}: {count}")

    print(f"\n最近5次联系：")
    for c in contacts[-5:]:
        print(f"  {c['timestamp'][:10]} | {c['company']} | {c['method']} | {c['result']}")

if __name__ == "__main__":
    import sys

    if len(sys.argv) > 1:
        command = sys.argv[1]

        if command == "summary":
            get_summary()
        elif command == "log":
            # Example: python contact_logger.py log "京师律所" "律所" "电话" "已接通" "加微信" "明天发送资料"
            if len(sys.argv) >= 6:
                log_contact(
                    company_name=sys.argv[2],
                    contact_type=sys.argv[3],
                    method=sys.argv[4],
                    result=sys.argv[5],
                    notes=sys.argv[6] if len(sys.argv) > 6 else "",
                    next_action=sys.argv[7] if len(sys.argv) > 7 else ""
                )
            else:
                print("❌ 参数不足")
                print("用法: python contact_logger.py log <公司名> <类型> <方式> <结果> [备注] [下一步]")
        else:
            print("❌ 未知命令")
            print("可用命令: summary, log")
    else:
        get_summary()
