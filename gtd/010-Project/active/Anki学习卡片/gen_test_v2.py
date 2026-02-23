#!/usr/bin/env python3
"""生成更丰富的测试PDF，覆盖v2的所有8种知识模式"""

from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.units import cm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
import os

# 尝试注册中文字体
FONT = 'Helvetica'
for path in ['/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',
             '/usr/share/fonts/truetype/wqy/wqy-microhei.ttc',
             '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc']:
    if os.path.exists(path):
        try:
            pdfmetrics.registerFont(TTFont('Chinese', path))
            FONT = 'Chinese'
            break
        except:
            pass

def write_text(c, text, x, y, size=11, bold=False):
    c.setFont(FONT, size)
    c.drawString(x, y, text)
    return y - size - 6

def new_page(c, title, y):
    if y < 4*cm:
        c.showPage()
        y = 27*cm
    return y

output = '/root/.openclaw/workspace/gtd/010-Project/active/Anki学习卡片/test_v2_textbook.pdf'
c = canvas.Canvas(output, pagesize=A4)
w, h = A4
y = 27*cm
margin = 2.5*cm

# 封面
y = write_text(c, "经济学原理（第三版）", margin, y, 22)
y = write_text(c, "测试教材 - 用于验证PDF to Anki卡片生成器", margin, y, 12)
y -= 1*cm

# 第一章
y = write_text(c, "第一章 微观经济学基础", margin, y, 18)
y -= 0.5*cm

# 定义类
y = write_text(c, "1.1 基本概念", margin, y, 14)
y -= 0.3*cm

definitions = [
    "经济学是指研究人类社会在各个发展阶段上的各种经济活动和各种相应的经济关系及其运行、发展的规律的学科。",
    "微观经济学是指以个体经济单位为研究对象，通过研究单个经济单位的经济行为和相应的经济变量来说明价格机制如何解决社会的资源配置问题。",
    "需求是指消费者在某一特定时期内，在各种可能的价格水平上愿意并且能够购买的商品数量。",
    "供给是指生产者在某一特定时期内，在各种可能的价格水平上愿意并且能够提供的商品数量。",
    "均衡价格是指一种商品的需求量与供给量相等时的价格，此时市场处于出清状态。",
    "弹性是指经济变量之间存在函数关系时，因变量对自变量变化的反应程度，通常用百分比变化的比率来衡量。",
    "边际效用是指消费者在一定时间内增加一单位商品的消费所得到的效用量的增量。",
    "机会成本是指为了得到某种东西而所要放弃另一些东西的最大价值。",
]

for d in definitions:
    y = new_page(c, "", y)
    y = write_text(c, d, margin, y, 11)
    y -= 0.2*cm

y -= 0.5*cm

# 枚举类
y = write_text(c, "1.2 市场结构分类", margin, y, 14)
y -= 0.3*cm

enums = [
    "市场结构分为四种类型：完全竞争市场、垄断竞争市场、寡头垄断市场和完全垄断市场。",
    "影响需求的因素包括：商品本身的价格、消费者的收入水平、相关商品的价格、消费者的偏好和预期。",
    "生产要素主要有四种：土地、劳动、资本和企业家才能。",
]

for e in enums:
    y = new_page(c, "", y)
    y = write_text(c, e, margin, y, 11)
    y -= 0.2*cm

# 对比类
y -= 0.5*cm
y = write_text(c, "1.3 概念辨析", margin, y, 14)
y -= 0.3*cm

compares = [
    "需求与需要的区别在于：需求是有支付能力的需要，而需要仅仅是一种主观愿望，不一定有购买能力。",
    "正常品与劣等品的不同之处在于：正常品的需求量随收入增加而增加，劣等品的需求量随收入增加而减少。",
    "短期与长期的区别在于：短期内至少有一种生产要素的数量是固定不变的，而长期内所有生产要素都可以调整。",
]

for comp in compares:
    y = new_page(c, "", y)
    y = write_text(c, comp, margin, y, 11)
    y -= 0.2*cm

# 第二章
c.showPage()
y = 27*cm
y = write_text(c, "第二章 宏观经济学基础", margin, y, 18)
y -= 0.5*cm

# 因果类
y = write_text(c, "2.1 经济波动", margin, y, 14)
y -= 0.3*cm

causes = [
    "通货膨胀的原因是货币供给量的增长速度超过了实际产出的增长速度，导致物价水平持续上升。",
    "经济衰退的原因是总需求不足，企业减少生产和投资，失业率上升，形成恶性循环。",
    "汇率波动的原因是国际收支状况、利率差异、通胀率差异和市场预期等因素的综合作用。",
]

for ca in causes:
    y = new_page(c, "", y)
    y = write_text(c, ca, margin, y, 11)
    y -= 0.2*cm

# 作用/影响类
y -= 0.5*cm
y = write_text(c, "2.2 政策工具", margin, y, 14)
y -= 0.3*cm

effects = [
    "财政政策的作用是通过政府支出和税收的变化来影响总需求，从而调节经济运行。",
    "货币政策的影响是通过调节货币供给量和利率水平来影响投资和消费，进而影响总产出和就业。",
    "国际贸易的意义是促进资源在全球范围内的优化配置，提高各国的经济效率和福利水平。",
]

for ef in effects:
    y = new_page(c, "", y)
    y = write_text(c, ef, margin, y, 11)
    y -= 0.2*cm

# 公式类
y -= 0.5*cm
y = write_text(c, "2.3 核心公式", margin, y, 14)
y -= 0.3*cm

formulas = [
    "GDP = C + I + G + (X - M)，其中C为消费、I为投资、G为政府支出、X为出口、M为进口。",
    "货币乘数 = 1 / 法定准备金率，表示基础货币通过银行体系创造货币的倍数。",
    "通货膨胀率 = (本期价格指数 - 上期价格指数) / 上期价格指数 * 100%。",
]

for f in formulas:
    y = new_page(c, "", y)
    y = write_text(c, f, margin, y, 11)
    y -= 0.2*cm

# 原理类
y -= 0.5*cm
y = write_text(c, "2.4 基本原理", margin, y, 14)
y -= 0.3*cm

principles = [
    "比较优势原理是指即使一个国家在所有商品的生产上都不具有绝对优势，它仍然可以通过专门生产其机会成本较低的商品来从贸易中获益。",
    "边际效用递减规律是指在一定时间内，在其他商品的消费数量保持不变的条件下，随着消费者对某种商品消费量的增加，消费者从该商品连续增加的每一消费单位中所得到的效用增量即边际效用是递减的。",
    "供求定律是指在其他条件不变时，需求量与价格成反方向变动，供给量与价格成同方向变动。",
]

for p in principles:
    y = new_page(c, "", y)
    y = write_text(c, p, margin, y, 11)
    y -= 0.2*cm

# 第三章 - 重要知识点
c.showPage()
y = 27*cm
y = write_text(c, "第三章 国际经济学", margin, y, 18)
y -= 0.5*cm

y = write_text(c, "3.1 国际贸易理论", margin, y, 14)
y -= 0.3*cm

important = [
    "国际贸易的核心特征是跨越国界的商品和服务交换，受到关税、配额等贸易壁垒的影响。",
    "自由贸易的基础条件是各国之间不存在贸易壁垒，商品和生产要素可以自由流动。",
    "贸易保护主义的本质是通过关税和非关税壁垒限制进口，保护国内产业免受外国竞争。",
    "汇率制度的关键区别在于固定汇率制度由政府维持汇率稳定，浮动汇率制度由市场供求决定汇率。",
    "国际收支平衡的重要意义是反映一国与其他国家之间经济交往的全面情况，是制定经济政策的重要依据。",
    "外汇储备的根本作用是维护国际支付能力、稳定汇率和增强国际信用。",
]

for imp in important:
    y = new_page(c, "", y)
    y = write_text(c, imp, margin, y, 11)
    y -= 0.2*cm

# 条件类
y -= 0.5*cm
y = write_text(c, "3.2 经济一体化", margin, y, 14)
y -= 0.3*cm

conditions = [
    "加入WTO的条件是成员国必须满足市场准入、国民待遇、最惠国待遇等基本原则。",
    "建立自由贸易区的前提是参与国之间达成协议，逐步取消关税和非关税壁垒。",
]

for cond in conditions:
    y = new_page(c, "", y)
    y = write_text(c, cond, margin, y, 11)
    y -= 0.2*cm

c.save()
print(f"✅ 测试PDF已生成：{output}")
print(f"   大小：{os.path.getsize(output)/1024:.1f} KB")
