# 财务人必看：Python自动清洗Excel数据，告别加班

> 每天花2小时整理Excel？这篇文章帮你缩短到10秒。

## 财务人的日常噩梦

如果你是财务、会计、审计从业者，下面的场景一定不陌生：

- 从各部门收到的Excel，格式五花八门
- 同一个人名，有的带空格有的不带
- 重复数据到处都是，手动去重眼睛都花了
- 日期格式不统一，有的2026/02/22，有的2026-02-22，有的22/02/2026
- 合并多个Excel后，空行、乱码、格式错乱

我之前帮一家代理记账公司处理数据，他们每月要整理200多家客户的财务数据。一个会计每天花3小时做数据清洗，一个月就是60小时。

**用Python自动化后，同样的工作量只需要30秒。**

## 实战：5步搞定Excel数据清洗

### 第1步：读取Excel

```python
import pandas as pd

# 读取Excel文件
df = pd.read_excel("财务数据.xlsx")
print(f"原始数据：{df.shape[0]}行 × {df.shape[1]}列")
```

### 第2步：删除空行和重复数据

```python
# 删除全空行
original = len(df)
df = df.dropna(how='all')
print(f"删除空行：{original - len(df)}行")

# 去重
original = len(df)
df = df.drop_duplicates()
print(f"删除重复：{original - len(df)}行")
```

### 第3步：统一文本格式

```python
# 去除前后空格
for col in df.select_dtypes(include=['object']).columns:
    df[col] = df[col].str.strip()
    # 多个空格合并为一个
    df[col] = df[col].str.replace(r'\s+', ' ', regex=True)
```

这一步解决了"张 三"和"张三"不一致的问题。

### 第4步：标准化列名

```python
# 去除列名空格和特殊字符
df.columns = df.columns.str.strip()
df.columns = df.columns.str.replace(r'[^\w\u4e00-\u9fff]', '_', regex=True)
```

### 第5步：数据验证 + 保存

```python
# 检查空值
for col in df.columns:
    null_count = df[col].isnull().sum()
    if null_count > 0:
        pct = null_count / len(df) * 100
        print(f"⚠️ 列'{col}'有{null_count}个空值({pct:.1f}%)")

# 保存清洗后的数据
df.to_excel("清洗后_财务数据.xlsx", index=False)
print("✅ 清洗完成！")
```

## 完整脚本：一键清洗

把上面的步骤封装成一个函数，以后只需要一行命令：

```python
python excel_cleaner.py 财务数据.xlsx
```

输出：
```
读取成功：1500行 × 12列
删除空行：23行
去重：删除了 47 行重复数据
列名已标准化
文本格式已统一
数据验证通过
清洗后数据：1430行 × 12列
✅ 已保存：cleaned_财务数据.xlsx
```

## 进阶：批量处理多个Excel

如果你每月要处理几十个Excel文件：

```python
python excel_cleaner.py 本月数据/ 清洗结果/
```

自动扫描目录下所有.xlsx文件，逐个清洗，输出到指定目录。

## 真实案例

### 案例1：代理记账公司
- 每月200+客户的财务数据
- 之前：1个会计，每天3小时
- 现在：自动化脚本，每天30秒
- **月省60小时人工**

### 案例2：审计事务所
- 年审期间处理500+Excel报表
- 之前：3个人加班1周
- 现在：脚本跑30分钟
- **省了3人×5天=15人天**

### 案例3：招投标公司
- 整理供应商报价表
- 之前：手动对比，容易出错
- 现在：自动去重+格式统一，零出错

## 不想自己写代码？

我们提供现成的工具，开箱即用：

**免费试用：** 发送你的Excel样本，我们返回清洗结果。满意再谈合作。

**定价：**
- 按行收费：0.1-0.3元/行
- 包月服务：1000元起
- 定制开发：面议

**适用场景：**
- 代理记账公司
- 会计师事务所
- 招投标代理
- 任何需要批量处理Excel的企业

---

**工具开源地址：** [GitHub - 企业文档自动化](https://github.com/zhangyu0806/hudi)

**联系方式：** 评论留言或私信

---

*作者：专注企业文档自动化，帮企业省时间省人力。*
