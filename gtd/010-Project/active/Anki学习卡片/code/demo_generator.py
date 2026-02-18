#!/usr/bin/env python3
"""
演示数据生成器 - 生成模拟的教材内容和Anki卡片
用于推广展示和产品演示
"""

import json
from pathlib import Path

class DemoDataGenerator:
    """演示数据生成器"""

    def __init__(self):
        self.subjects = {
            "考研政治": {
                "chapters": [
                    "第一章 马克思主义是关于无产阶级和人类解放的科学",
                    "第二章 世界的物质性及发展规律",
                    "第三章 实践与认识及其发展规律"
                ],
                "key_points": [
                    {
                        "section": "第一章",
                        "content": "马克思主义是关于无产阶级和人类解放的科学",
                        "type": "definition"
                    },
                    {
                        "section": "第一章",
                        "content": "马克思主义的三个主要组成部分：马克思主义哲学、马克思主义政治经济学、科学社会主义",
                        "type": "important"
                    },
                    {
                        "section": "第二章",
                        "content": "物质是标志客观实在的哲学范畴",
                        "type": "definition"
                    },
                    {
                        "section": "第二章",
                        "content": "运动是物质的存在方式，是物质的根本属性",
                        "type": "important"
                    },
                    {
                        "section": "第三章",
                        "content": "实践是认识的基础，实践决定认识",
                        "type": "definition"
                    },
                    {
                        "section": "第三章",
                        "content": "认识的过程是实践、认识、再实践、再认识的循环往复",
                        "type": "important"
                    }
                ]
            },
            "CPA会计": {
                "chapters": [
                    "第一章 总论",
                    "第二章 存货",
                    "第三章 固定资产"
                ],
                "key_points": [
                    {
                        "section": "第一章",
                        "content": "财务报告的目标是向财务报告使用者提供与企业财务状况、经营成果和现金流量等有关的会计信息",
                        "type": "definition"
                    },
                    {
                        "section": "第一章",
                        "content": "会计基本假设包括会计主体、持续经营、会计分期、货币计量",
                        "type": "important"
                    },
                    {
                        "section": "第二章",
                        "content": "存货是指企业在日常活动中持有以备出售的产成品或商品、处在生产过程中的在产品、在生产过程或提供劳务过程中耗用的材料和物料等",
                        "type": "definition"
                    },
                    {
                        "section": "第二章",
                        "content": "存货应当按照成本进行初始计量",
                        "type": "important"
                    },
                    {
                        "section": "第三章",
                        "content": "固定资产是指同时具有下列特征的有形资产：为生产商品、提供劳务、出租或经营管理而持有的；使用寿命超过一个会计年度",
                        "type": "definition"
                    },
                    {
                        "section": "第三章",
                        "content": "固定资产折旧方法包括年限平均法、工作量法、双倍余额递减法、年数总和法",
                        "type": "list"
                    }
                ]
            },
            "英语四级": {
                "chapters": [
                    "第一章 词汇",
                    "第二章 阅读理解",
                    "第三章 写作"
                ],
                "key_points": [
                    {
                        "section": "第一章",
                        "content": "abandon vt.放弃，抛弃",
                        "type": "definition"
                    },
                    {
                        "section": "第一章",
                        "content": "ability n.能力，本领",
                        "type": "definition"
                    },
                    {
                        "section": "第二章",
                        "content": "阅读理解题型的解题步骤：先看题干，再回原文定位，最后对比选项",
                        "type": "important"
                    },
                    {
                        "section": "第二章",
                        "content": "同义替换是四级阅读的核心考点",
                        "type": "important"
                    },
                    {
                        "section": "第三章",
                        "content": "作文三段式结构：开头引入，中间论证，结尾总结",
                        "type": "list"
                    },
                    {
                        "section": "第三章",
                        "content": "作文加分句型：It is universally acknowledged that...",
                        "type": "important"
                    }
                ]
            }
        }

    def generate_anki_cards(self, subject_name):
        """生成Anki卡片"""
        if subject_name not in self.subjects:
            print(f"错误：不支持的科目 {subject_name}")
            return []

        subject = self.subjects[subject_name]
        cards = []

        for point in subject["key_points"]:
            content = point["content"]
            section = point["section"]
            ptype = point["type"]

            if ptype == "definition":
                # 定义卡片
                if "是" in content or "指" in content or "包括" in content:
                    for sep in ["是", "指", "包括"]:
                        if sep in content:
                            parts = content.split(sep, 1)
                            cards.append({
                                "type": "basic",
                                "front": f"{parts[0].strip()}是什么？",
                                "back": content,
                                "tags": [section, "定义"],
                                "deck": subject_name
                            })
                            break

            elif ptype == "important":
                # 填空卡片
                import re
                words = re.findall(r'[\u4e00-\u9fff]{2,4}', content)
                if words:
                    key_word = max(words, key=len)
                    cards.append({
                        "type": "cloze",
                        "front": content.replace(key_word, "{{c1::" + key_word + "}}"),
                        "back": content,
                        "tags": [section, "填空"],
                        "deck": subject_name
                    })

            elif ptype == "list":
                # 分类卡片
                cards.append({
                    "type": "basic",
                    "front": f"以下属于{section}的哪个知识点？\n{content}",
                    "back": content,
                    "tags": [section, "分类"],
                    "deck": subject_name
                })

        return cards

    def save_anki_format(self, cards, output_path):
        """保存为Anki格式"""
        output_path = Path(output_path)
        output_path.parent.mkdir(parents=True, exist_ok=True)

        with open(output_path, 'w', encoding='utf-8') as f:
            for card in cards:
                front = card['front'].replace('\t', ' ').replace('\n', ' ')
                back = card['back'].replace('\t', ' ').replace('\n', ' ')
                tags = ' '.join(card['tags'])
                f.write(f"{front}\t{back}\t{tags}\n")

        print(f"✓ 已保存 {len(cards)} 张卡片到 {output_path}")

    def generate_demo_report(self, output_path):
        """生成演示报告"""
        report = []
        report.append("# Anki学习卡片生成器 - 演示报告\n")
        report.append(f"生成时间：2026-02-18\n")
        report.append("---\n\n")

        for subject_name in self.subjects.keys():
            cards = self.generate_anki_cards(subject_name)
            subject = self.subjects[subject_name]

            report.append(f"## {subject_name}\n\n")
            report.append(f"**章节数**：{len(subject['chapters'])}\n")
            report.append(f"**重点数**：{len(subject['key_points'])}\n")
            report.append(f"**生成卡片**：{len(cards)} 张\n\n")

            report.append("### 卡片预览\n\n")
            for i, card in enumerate(cards[:3], 1):
                report.append(f"**卡片 {i}** ({card['type']})\n")
                report.append(f"- 问题：{card['front'][:60]}...\n")
                report.append(f"- 答案：{card['back'][:60]}...\n")
                report.append(f"- 标签：{card['tags']}\n\n")

            report.append("---\n\n")

        # 保存报告
        report_path = Path(output_path)
        report_path.parent.mkdir(parents=True, exist_ok=True)

        with open(report_path, 'w', encoding='utf-8') as f:
            f.writelines(report)

        print(f"✓ 已保存演示报告：{report_path}")

        # 同时生成JSON格式
        json_path = report_path.with_suffix('.json')
        with open(json_path, 'w', encoding='utf-8') as f:
            json.dump({
                "generated_at": "2026-02-18",
                "subjects": {
                    name: {
                        "chapters": len(data["chapters"]),
                        "key_points": len(data["key_points"]),
                        "cards": len(self.generate_anki_cards(name))
                    }
                    for name, data in self.subjects.items()
                }
            }, f, ensure_ascii=False, indent=2)

        print(f"✓ 已保存JSON数据：{json_path}")

def main():
    generator = DemoDataGenerator()

    print("="*60)
    print("生成演示数据")
    print("="*60)

    # 为每个科目生成卡片
    output_dir = Path("/root/.openclaw/workspace/gtd/010-Project/active/Anki学习卡片/demo")

    for subject_name in generator.subjects.keys():
        print(f"\n处理科目：{subject_name}")
        cards = generator.generate_anki_cards(subject_name)

        # 保存Anki格式
        output_file = output_dir / f"{subject_name}_cards.txt"
        generator.save_anki_format(cards, output_file)

    # 生成演示报告
    print("\n生成演示报告...")
    generator.generate_demo_report(output_dir / "demo_report.md")

    print("\n" + "="*60)
    print("✓ 演示数据生成完成！")
    print(f"  输出目录：{output_dir}")
    print("="*60)

if __name__ == "__main__":
    main()
