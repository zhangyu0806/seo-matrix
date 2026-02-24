#!/usr/bin/env python3
"""
生成企业文档自动化服务报价单
"""

from datetime import datetime
from pathlib import Path

class QuoteGenerator:
    """报价单生成器"""

    def __init__(self):
        self.services = {
            "pdf_to_excel": {
                "name": "PDF批量处理（提取到Excel）",
                "unit": "页",
                "price_range": "0.2-0.5",
                "description": "从PDF发票中提取表格数据到Excel，支持批量处理"
            },
            "excel_clean": {
                "name": "Excel数据清洗",
                "unit": "行",
                "price_range": "0.01-0.05",
                "description": "去重、格式统一、数据验证"
            },
            "word_batch": {
                "name": "Word批量生成",
                "unit": "份",
                "price_range": "1-5",
                "description": "从模板批量生成个性化Word文档"
            },
            "monthly_report": {
                "name": "财务月度报表自动化",
                "unit": "次",
                "price_range": "100-300",
                "description": "PDF提取→Excel合并→数据清洗→生成报告"
            },
            "custom": {
                "name": "定制开发",
                "unit": "项目",
                "price_range": "面议",
                "description": "根据企业需求定制自动化解决方案"
            }
        }

    def generate_quote(self, items, client_name="客户公司", discount=0):
        """
        生成报价单

        Args:
            items: List[dict] - 服务项目列表，每个item包含：
                - service_id: 服务ID
                - quantity: 数量
                - unit_price: 单价
            client_name: 客户名称
            discount: 折扣（0-1，0.1表示9折）
        """
        today = datetime.now().strftime("%Y年%m月%d日")

        quote = f"""
{'='*60}
{'企业文档自动化服务报价单':^60}
{'='*60}

客户名称：{client_name}
报价日期：{today}
报价编号：QT{datetime.now().strftime('%Y%m%d%H%M')}

{'='*60}
{'服务项目':<30} {'数量':>10} {'单价':>10} {'小计':>10}
{'='*60}
"""

        total = 0
        for item in items:
            service_id = item['service_id']
            quantity = item['quantity']
            unit_price = item['unit_price']

            if service_id not in self.services:
                continue

            service = self.services[service_id]
            subtotal = quantity * unit_price
            total += subtotal

            quote += f"{service['name']:<30} {quantity:>10} {unit_price:>10.2f} {subtotal:>10.2f}\n"
            quote += f"  ({service['description']})\n"

        # 折扣
        if discount > 0:
            discount_amount = total * discount
            total -= discount_amount
            quote += f"{'='*60}\n"
            quote += f"{'折扣':<50} {'':>10} {'':>10} {-discount_amount:>10.2f}\n"

        quote += f"{'='*60}\n"
        quote += f"{'合计':<50} {'':>10} {'':>10} {total:>10.2f}\n"
        quote += f"{'='*60}\n"

        quote += f"""
备注：
1. 以上报价含税
2. 交付时间：根据项目规模，通常1-3个工作日
3. 付款方式：50%预付，50%验收后支付
4. 支持：提供3个月免费技术支持

联系方式：
- 微信：[待填写]
- 邮箱：[待填写]
- GitHub：https://github.com/yourusername/docauto

{'='*60}
本报价单自开具之日起30天内有效
{'='*60}
"""

        return quote

    def save_quote(self, quote, output_path):
        """保存报价单到文件"""
        output_path = Path(output_path)
        output_path.parent.mkdir(parents=True, exist_ok=True)
        output_path.write_text(quote, encoding='utf-8')
        print(f"✅ 报价单已保存: {output_path}")


def main():
    """示例用法"""
    generator = QuoteGenerator()

    # 示例1：PDF批量处理报价
    items = [
        {"service_id": "pdf_to_excel", "quantity": 100, "unit_price": 0.3},
    ]
    quote1 = generator.generate_quote(items, "某某律师事务所")
    generator.save_quote(quote1, "quote_example_law.txt")

    # 示例2：财务月度报表自动化报价
    items = [
        {"service_id": "monthly_report", "quantity": 1, "unit_price": 200},
    ]
    quote2 = generator.generate_quote(items, "某某财务公司")
    generator.save_quote(quote2, "quote_example_finance.txt")

    # 示例3：综合服务报价
    items = [
        {"service_id": "pdf_to_excel", "quantity": 500, "unit_price": 0.25},
        {"service_id": "excel_clean", "quantity": 5000, "unit_price": 0.02},
        {"service_id": "monthly_report", "quantity": 1, "unit_price": 150},
    ]
    quote3 = generator.generate_quote(items, "某某企业集团", discount=0.1)
    generator.save_quote(quote3, "quote_example_enterprise.txt")

    print("\n" + "="*60)
    print("示例报价单：")
    print("="*60)
    print(quote1)


if __name__ == "__main__":
    main()
