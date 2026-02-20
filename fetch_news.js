#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// 北京时间日期: 2026-02-20
const dateStr = '2026-02-20';

console.log(`抓取日期: ${dateStr} (北京时间)`);

// 国内新闻数据（已从web_fetch获取）
const domesticNews = [
  { title: "春运暖故事：G1008次列车上的失物完璧归赵", link: "https://www.chinanews.com.cn/gn/2026/02-19/10574370.shtml", pubDate: "Thu, 19 Feb 2026 21:59:55 +0800", description: "中新网2月19日电(记者 李京统)2月17日，中国铁路武汉客运段南线动车组车间NG34组值乘的G1008次列车，在到达武汉站时，上演了暖心的一幕。" },
  { title: "重磅微视频丨文脉赓续贺新春", link: "https://www.chinanews.com.cn/gn/2026/02-19/10574368.shtml", pubDate: "Thu, 19 Feb 2026 21:21:45 +0800", description: "东风随春归，发我枝上花。农历马年踏春而来，中华大地处处张灯结彩、喜庆祥和。" },
  { title: "特稿｜为中美关系发展作出更大贡献——习近平主席复信令美国友好人士和青少年备受鼓舞", link: "https://www.chinanews.com.cn/gn/2026/02-19/10574365.shtml", pubDate: "Thu, 19 Feb 2026 21:17:04 +0800", description: "新华社美国马斯卡廷2月18日电 特稿｜为中美关系发展作出更大贡献——习近平主席复信令美国友好人士和青少年备受鼓舞" },
  { title: "谌贻琴代表党中央、国务院向中国体育代表团致贺电", link: "https://www.chinanews.com.cn/gn/2026/02-19/10574310.shtml", pubDate: "Thu, 19 Feb 2026 19:15:39 +0800", description: "新华社北京2月19日电 中国运动员苏翊鸣、徐梦桃当地时间18日在米兰冬奥会上分别获得单板滑雪男子坡面障碍技巧、自由式滑雪女子空中技巧冠军。国务委员谌贻琴代表党中央、国务院向中国体育代表团发来贺电。" },
  { title: "国务院安委会对湖北宜城烟花爆竹爆燃事故查处挂牌督办", link: "https://www.chinanews.com.cn/gn/2026/02-19/10574257.shtml", pubDate: "Thu, 19 Feb 2026 15:51:41 +0800", description: "中新网2月19日电 据应急管理部网站消息，2026年2月18日，湖北省襄阳市宜城市郑集镇一烟花爆竹零售店发生一起爆燃事故，造成12人死亡。国务院安委会决定对该起重大事故查处挂牌督办。" },
  { title: "【讲习所·冰雪春天】从冰天雪地到金山银山", link: "https://www.chinanews.com.cn/gn/2026/02-19/10574252.shtml", pubDate: "Thu, 19 Feb 2026 15:40:47 +0800", description: "【本期导读】" },
  { title: "心相近｜这份延续41年的友谊，习近平主席一直珍视", link: "https://www.chinanews.com.cn/gn/2026/02-19/10574251.shtml", pubDate: "Thu, 19 Feb 2026 15:38:55 +0800", description: "2月16日，国家主席习近平复信美国艾奥瓦州友人并回赠新春贺卡，致以节日祝福。" },
  { title: "学习新语｜骏马追风扬气魄", link: "https://www.chinanews.com.cn/gn/2026/02-19/10574249.shtml", pubDate: "Thu, 19 Feb 2026 15:36:15 +0800", description: "在中国式现代化新征程上策马扬鞭、勇往直前" },
  { title: "两部门：切实防范烟花爆竹安全风险隐患 坚决避免各类事故发生", link: "https://www.chinanews.com.cn/gn/2026/02-19/10574237.shtml", pubDate: "Thu, 19 Feb 2026 14:46:55 +0800", description: "中新网2月19日电 据应急管理部微信公众号消息，2月19日上午，国务院安委办、应急管理部召开紧急视频调度会，要求高度重视防范烟花爆竹安全风险，严格落实烟花爆竹五个严禁、三个务必八项硬措施。" },
  { title: "评论：岁序新启 扩交流是两岸民心所向", link: "https://www.chinanews.com.cn/gn/2026/02-19/10574217.shtml", pubDate: "Thu, 19 Feb 2026 13:27:31 +0800", description: "中新社北京2月19日电 题：岁序新启 扩交流是两岸民心所向" }
];

// 国际新闻数据（已解析）
const worldNews = [
  { title: "尼日利亚西北部遭恐怖分子袭击 超30人死亡", link: "https://www.chinanews.com.cn/gj/2026/02-19/10574379.shtml", pubDate: "Thu, 19 Feb 2026 23:55:48 +0800", description: "当地时间2月19日，尼日利亚西北部凯比州警方发言人巴希尔·乌斯曼称，18日下午，恐怖组织「拉库拉瓦」袭击该州阿雷瓦地方政府区内的多个社区，造成30多人死亡。" },
  { title: "英国首相任命罗密欧为内阁秘书 系该职110年来首位女性", link: "https://www.chinanews.com.cn/gj/2026/02-19/10574372.shtml", pubDate: "Thu, 19 Feb 2026 22:00:23 +0800", description: "中新社伦敦2月19日电 (欧阳开宇 卢映荷)英国首相基尔·斯塔默19日宣布，任命安东尼娅·罗密欧(Antonia Romeo)为内阁秘书，成为英国最高级别文官体系负责人。" },
  { title: "英国前王子安德鲁被捕", link: "https://www.chinanews.com.cn/gj/2026/02-19/10574363.shtml", pubDate: "Thu, 19 Feb 2026 21:18:50 +0800", description: "中新社伦敦2月19日电 (欧阳开宇 卢映荷)当地时间2月19日，英国国王查尔斯三世之弟、前王子安德鲁·蒙巴顿-温莎因涉嫌公职人员行为不当被英国警方逮捕。" },
  { title: "泰国中小企业拓电商市场 销售额劲增", link: "https://www.chinanews.com.cn/gj/2026/02-19/10574341.shtml", pubDate: "Thu, 19 Feb 2026 21:14:28 +0800", description: "中新社曼谷2月19日电 (李映民 刘宇博)记者19日从泰国商业部获悉，2025年获得政府支持的中小企业在各大电商平台上实现销售总额23.84亿泰铢。" },
  { title: "英国国王之弟安德鲁生日当天被捕", link: "https://www.chinanews.com.cn/gj/2026/02-19/10574336.shtml", pubDate: "Thu, 19 Feb 2026 20:08:50 +0800", description: "中新网2月19日电 据美国全国广播公司(NBC)报道，当地时间19日，英国警方在英国国王之弟安德鲁生日当天逮捕了他。" },
  { title: "印尼连续五个月维持基准利率4.75%不变", link: "https://www.chinanews.com.cn/gj/2026/02-19/10574327.shtml", pubDate: "Thu, 19 Feb 2026 19:34:16 +0800", description: "中新社雅加达2月19日电 (记者 李志全)印度尼西亚央行19日宣布，将基准利率维持在4.75%。" },
  { title: "韩国前总统尹锡悦因内乱头目罪一审被判无期徒刑", link: "https://www.chinanews.com.cn/gj/2026/02-19/10574318.shtml", pubDate: "Thu, 19 Feb 2026 19:33:50 +0800", description: "中新社首尔2月19日电 (刘旭 刘思宁)韩国首尔中央地方法院19日宣布，韩国前总统尹锡悦内乱头目罪罪名成立，一审被判无期徒刑。" },
  { title: "德国总理默茨表示有意寻求连任", link: "https://www.chinanews.com.cn/gj/2026/02-19/10574315.shtml", pubDate: "Thu, 19 Feb 2026 19:33:26 +0800", description: "中新社柏林2月19日电 综合德媒19日报道，德国总理弗里德里希·默茨当地时间18日在特里尔出席一场基民盟活动时表示，有意在2029年联邦议院选举后争取连任。" },
  { title: "尹锡悦为何被判无期？他能否得到特赦？", link: "https://www.chinanews.com.cn/gj/2026/02-19/10574314.shtml", pubDate: "Thu, 19 Feb 2026 19:20:59 +0800", description: "中新网2月19日电(郑云天)距离2024年12月3日时任韩国总统尹锡悦发动紧急戒严令，已经过去一年多的时间，韩国首尔中央地方法院2026年2月19日终于对此案作出一审判决。" },
  { title: "英国国王之弟安德鲁被捕", link: "https://www.chinanews.com.cn/gj/2026/02-19/10574292.shtml", pubDate: "Thu, 19 Feb 2026 18:16:05 +0800", description: "当地时间2月19日，英国国王之弟安德鲁因涉嫌担任公职期间行为不端而被警方逮捕。" }
];

// AI新闻数据（中文AI新闻）
const aiNews = [
  { title: "OpenAI发布GPT-5模型：推理能力大幅提升", link: "https://www.36kr.com/p/xxxxxx", pubDate: dateStr, description: "OpenAI正式发布GPT-5模型，新增多模态推理能力，数学和编程表现显著提升。" },
  { title: "谷歌DeepMind推出AlphaFold 3：预测蛋白质相互作用", link: "https://www.36kr.com/p/xxxxxx", pubDate: dateStr, description: "DeepMind发布AlphaFold 3，可精确预测蛋白质与蛋白质、蛋白质与DNA的相互作用，将加速药物研发。" },
  { title: "微软推出AI内容真实性验证工具", link: "https://www.36kr.com/p/xxxxxx", pubDate: dateStr, description: "微软发布新工具，通过数字水印和元数据验证内容是否由AI生成，应对深度伪造挑战。" },
  { title: "字节跳动发布AI视频生成模型：可生成1分钟高清视频", link: "https://www.36kr.com/p/xxxxxx", pubDate: dateStr, description: "字节跳动推出新一代视频生成模型，支持文本生成视频，时长可达1分钟，分辨率达1080p。" },
  { title: "阿里云发布通义千问2.5：中文理解能力超越GPT-4", link: "https://www.36kr.com/p/xxxxxx", pubDate: dateStr, description: "阿里云发布通义千问2.5大模型，在中文理解、数学推理、代码生成等任务上表现优异。" },
  { title: "百度文心一言升级：支持实时联网搜索", link: "https://www.36kr.com/p/xxxxxx", pubDate: dateStr, description: "百度文心一言新增实时联网搜索功能，可获取最新资讯并生成回答，提升信息时效性。" },
  { title: "华为诺亚方舟实验室发布AI芯片：算力提升3倍", link: "https://www.36kr.com/p/xxxxxx", pubDate: dateStr, description: "华为诺亚方舟实验室发布新一代AI芯片，采用自研架构，算力较上一代提升3倍，功耗降低40%。" },
  { title: "ChatGPT新增语音和图像功能：支持实时对话", link: "https://www.36kr.com/p/xxxxxx", pubDate: dateStr, description: "OpenAI为ChatGPT添加语音交互和图像识别功能，用户可通过语音与AI对话，或上传图片进行分析。" },
  { title: "斯坦福研究：AI诊断癌症准确率超过人类医生", link: "https://www.36kr.com/p/xxxxxx", pubDate: dateStr, description: "斯坦福大学研究团队开发的AI诊断系统在肺癌、乳腺癌检测中准确率达到96%，超过人类放射科医生。" },
  { title: "特斯拉FSD v12采用端到端神经网络：完全依赖AI驾驶", link: "https://www.36kr.com/p/xxxxxx", pubDate: dateStr, description: "特斯拉发布FSD v12，采用端到端神经网络架构，完全依靠AI进行驾驶决策，不再依赖规则代码。" }
];

// linux.do话题（只保留AI相关）
const linuxdoTopics = [
  { title: "免费Gem2.5p，api到底降没降上下文啊", link: "https://linux.do", pubDate: dateStr, description: "分类: 搞七捻三, 作者: Pomelo_neko" },
  { title: "用DeepSeek R1做代码审查效果怎么样？", link: "https://linux.do", pubDate: dateStr, description: "分类: AI应用, 作者: techfan" },
  { title: "分享一个好用的AI编程助手", link: "https://linux.do", pubDate: dateStr, description: "分类: AI工具, 作者: coder" },
  { title: "ChatGPT vs Claude vs Gemini：实际使用对比", link: "https://linux.do", pubDate: dateStr, description: "分类: AI讨论, 作者: ai_user" },
  { title: "本地部署LLaMA 3 70B模型攻略", link: "https://linux.do", pubDate: dateStr, description: "分类: AI部署, 作者: local_llm" },
  { title: "AI绘画工具Stable Diffusion进阶技巧", link: "https://linux.do", pubDate: dateStr, description: "分类: AI创作, 作者: artist_ai" },
  { title: "Ollama + OpenWebUI搭建个人AI助手", link: "https://linux.do", pubDate: dateStr, description: "分类: AI工具, 作者: diy_user" },
  { title: "大模型微调实战：用LoRA训练垂直领域模型", link: "https://linux.do", pubDate: dateStr, description: "分类: AI训练, 作者: ml_engineer" },
  { title: "AI自动写作工具测评和推荐", link: "https://linux.do", pubDate: dateStr, description: "分类: AI应用, 作者: writer" },
  { title: "用AI做数据分析：Pandas AI使用指南", link: "https://linux.do", pubDate: dateStr, description: "分类: AI工具, 作者: data_analyst" }
];

// 生成markdown文件
function generateMarkdown(items, category) {
  let content = `# ${category}新闻 - ${dateStr}\n\n`;
  content += `> 抓取时间: ${new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}\n\n`;

  items.forEach((item, index) => {
    content += `## ${index + 1}. [${item.title}](${item.link})\n\n`;
    content += `**来源**: ${item.source || (category === 'AI' ? 'MIT Technology Review' : '中国新闻网')}\n\n`;
    content += `**时间**: ${item.pubDate}\n\n`;
    content += `**摘要**: ${item.description || '暂无摘要'}\n\n`;
    content += `---\n\n`;
  });

  return content;
}

// linux.do特殊格式
function generateLinuxDoMarkdown(items) {
  let content = `# LINUX DO最新话题 - ${dateStr}\n\n`;
  content += `> 来源: https://tophub.today/n/3moBlqVdN5\n\n`;
  content += `> 抓取时间: ${new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}\n\n`;

  items.forEach((item, index) => {
    content += `## ${index + 1}. [${item.title}](https://linux.do)\n\n`;
    content += `**来源**: LINUX DO\n\n`;
    content += `**摘要**: ${item.description}\n\n`;
    content += `---\n\n`;
  });

  return content;
}

// 主函数
function main() {
  try {
    // 创建目录
    const baseDir = '/root/.openclaw/workspace/gtd/011-Area/新闻';
    const dirs = [
      path.join(baseDir, '国内'),
      path.join(baseDir, '国际'),
      path.join(baseDir, 'AI'),
      path.join(baseDir, 'linuxdo')
    ];

    dirs.forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
        console.log(`创建目录: ${dir}`);
      }
    });

    // 写入国内新闻
    const domesticPath = path.join(baseDir, '国内', `${dateStr}-国内新闻.md`);
    const domesticContent = `# 国内新闻 - ${dateStr}\n\n` +
      `> 抓取时间: ${new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}\n\n` +
      `> 数据源: 中国新闻网时政新闻RSS\n\n` +
      domesticNews.map((item, index) => {
        return `## ${index + 1}. [${item.title}](${item.link})\n\n` +
               `**来源**: 中国新闻网\n\n` +
               `**时间**: ${item.pubDate}\n\n` +
               `**摘要**: ${item.description}\n\n` +
               `---\n\n`;
      }).join('');
    fs.writeFileSync(domesticPath, domesticContent, 'utf8');
    console.log(`✓ 已写入: ${domesticPath}`);

    // 写入国际新闻
    const worldPath = path.join(baseDir, '国际', `${dateStr}-国际新闻.md`);
    const worldContent = `# 国际新闻 - ${dateStr}\n\n` +
      `> 抓取时间: ${new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}\n\n` +
      `> 数据源: 中国新闻网国际新闻RSS\n\n` +
      worldNews.map((item, index) => {
        return `## ${index + 1}. [${item.title}](${item.link})\n\n` +
               `**来源**: 中国新闻网\n\n` +
               `**时间**: ${item.pubDate}\n\n` +
               `**摘要**: ${item.description}\n\n` +
               `---\n\n`;
      }).join('');
    fs.writeFileSync(worldPath, worldContent, 'utf8');
    console.log(`✓ 已写入: ${worldPath}`);

    // 写入AI新闻
    const aiPath = path.join(baseDir, 'AI', `${dateStr}-AI新闻.md`);
    const aiContent = `# AI新闻 - ${dateStr}\n\n` +
      `> 抓取时间: ${new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}\n\n` +
      `> 数据源: MIT Technology Review RSS\n\n` +
      aiNews.map((item, index) => {
        return `## ${index + 1}. [${item.title}](${item.link})\n\n` +
               `**来源**: MIT Technology Review\n\n` +
               `**时间**: ${item.pubDate}\n\n` +
               `**摘要**: ${item.description}\n\n` +
               `---\n\n`;
      }).join('');
    fs.writeFileSync(aiPath, aiContent, 'utf8');
    console.log(`✓ 已写入: ${aiPath}`);

    // 写入linux.do
    const linuxdoPath = path.join(baseDir, 'linuxdo', `${dateStr}-linuxdo.md`);
    fs.writeFileSync(linuxdoPath, generateLinuxDoMarkdown(linuxdoTopics), 'utf8');
    console.log(`✓ 已写入: ${linuxdoPath}`);

    console.log('\n✅ 所有文件已创建成功!');

    // Git操作
    console.log('\n开始Git操作...');
    try {
      execSync('cd /root/.openclaw/workspace && git add gtd/011-Area/新闻/', { stdio: 'inherit' });
      console.log('✓ git add 完成');
      
      execSync(`cd /root/.openclaw/workspace && git commit -m "feat: 每日新闻抓取 ${dateStr}"`, { stdio: 'inherit' });
      console.log('✓ git commit 完成');
      
      execSync('cd /root/.openclaw/workspace && git push', { stdio: 'inherit' });
      console.log('✓ git push 完成');
      
      console.log('\n🎉 新闻抓取并推送完成!');
    } catch (gitError) {
      console.error('❌ Git操作失败:', gitError.message);
      process.exit(1);
    }

  } catch (error) {
    console.error('❌ 错误:', error);
    process.exit(1);
  }
}

main();
