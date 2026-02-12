# linux.do新闻 - 2026-02-12

抓取时间: 2026-02-12 07:22:07 UTC+8

---

## 1. [还有能用opus 4.6的公益站吗](https://linux.do/t/topic/1608424)

**来源**：linux.do

**摘要**：Enable JavaScript and cookies to continue...

## 2. [怎么用 gemini 创作出这样的图片，感觉很高级，自己有点落后了，但是还是想学一下！](https://linux.do/t/topic/1608411)

**来源**：linux.do

**摘要**：是有专门的某个工具？还是有一些大家都知道提示词我不知道？ 是有专门的某个工具？还是有一些大家都知道提示词我不知道？ 是有专门的某个工具？还是有一些大家都知道提示词我不知道？ 3 个帖子 - 3 位参与者 阅读完整话题

## 3. [快速回应GLM-5和GLM Coding Plan](https://linux.do/t/topic/1606719)

**来源**：linux.do

**摘要**：新模型发布工作刚刚告一段落， 高强度的一天，我脑子已经不转了…… 知道佬们都很关心GLM Coding Plan上面使用GLM-5， 赶紧爬上来回应一下！ 我们已经给GLM Coding Plan支持GLM-5， 但是发布首日只有Max用户可以使用到GLM-5。确实资源不够。。。 我们正在努力协调资源，争取 在2-3日内能够给Pro用户提供GLM-5！ 后续也会给Lite用户提供GLM-5！ 知道佬们肯定对于新模型、新套餐有诸多不满，我已经先给我们自己列了“几宗罪”！ 包括： 并发不足已持续1个月 已限购20天，每天都抢不到 新模型只支持Max（这是暂时状态！） …… 这些问题我们都在努力解决，算力资源紧张是核心问题，已经在协调更多的卡，年前和年后加上。 再过几个小时我还有发布要跟，还要组织销售培训，大家有什么问题可以本帖留言！！ 84 个帖子 - 72 位参与者 阅读完整话题

## 4. [不是，Seedance2.0 真的也太太太太太慢了。。。人等傻了](https://linux.do/t/topic/1608296)

**来源**：linux.do

**摘要**：Enable JavaScript and cookies to continue...

## 5. [GLM5,国产claude?](https://linux.do/t/topic/1606762)

**来源**：linux.do

**摘要**：Enable JavaScript and cookies to continue...

## 6. [踩坑了三天，国内云服务器安装Openclaw+配置飞书 Telegram教程](https://linux.do/t/topic/1608418)

**来源**：linux.do

**摘要**：国内云服务器安装Openclaw+配置飞书 Telegram教程 本来一直想买一台 Mac Mini 用来当成服务器跑项目，奈何Openclaw实在太火，把 Mac Mini 都给买涨价了。小弟囊中羞涩，只能掏出尘封多年的火山引擎的北京2c2g云服务器折腾一下。 一、安装Nodejs # 下载并安装 nvm：
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash

# 代替重启 shell
\. "$HOME/.nvm/nvm.sh"

# 下载并安装 Node.js：
nvm install 24

# 验证 Node.js 版本：
node -v # Should print "v24.13.1".

# 验证 npm 版本：
npm -v # Should print "11.8.0". 二、安装Openclaw 一键安装（推荐）： curl -fsSL https://openclaw.ai/install.sh | bash 手动安装（如果一键安装失败）： npm i -g openclaw 三、Openclaw初始配置 ## 运行
openclaw onboard 完成以下配置 你知道风险了吗？（Y） 配置模式（QuickStart） AI模型配置 选择你的模型提供商（Anthropic/OpenAI/Z.ai/MiniMax(官方推荐)） 根据提供商筛选模型（All providers） 默认模型（自己选一个） 选择 Channels（暂时跳过） Configure skills now?（yes） Show Homebrew install command?（yes） Preferred node manager for skill installs（npm） 安装Skills（先跳过以后让他自己安装） 配置谷歌的KEY（全部No跳过） 要不要启用hook（先跳过） How do you want to hatch your bot?（我选了TUI，你也可以选Web UI） 安装完成 四、创建飞书应用 登录 https://open.feishu.cn 点击 创建企业自建应用 填写应用名和应用描述 点击左侧添加应用能力 选择机器人 点击左侧权限管理 点击导入/导出权限 粘贴以下json {
  "scopes": {
    "tenant": [
      "aily:file:read",
      "aily:file:write",
      "application:application.app_message_stats.overview:readonly",
      "application:application:self_manage",
      "application:bot.menu:write",
      "contact:user.employee_id:readonly",
      "corehr:file:download",
      "event:ip_list",
      "im:chat.access_event.bot_p2p_chat:read",
      "im:chat.members:bot_access",
      "im:message",
      "im:message.group_at_msg:readonly",
      "im:message.p2p_msg:readonly",
      "im:message:readonly",
      "im:message:send_as_bot",
      "im:resource"
    ],
    "user": ["aily:file:read", "aily:file:write", "im:chat.access_event.bot_p2p_chat:read"]
  }
} 点击左侧版本管理与发布 填写版本号和更新说明 五、配置飞书 安装飞书插件 openclaw plugins install @m1heng-clawd/feishu 如果已经接入过第三方飞书插件，需要先删除旧配置： rm -rf ~/.openclaw/extensions/feishu 添加 Openclaw channel openclaw channels add 选择Feishu - China 选择Open - respond in all groups (requires mention) 在飞书开放平台的凭证与基础信息里，找到应用凭证里的 APP ID 和 APP Secret Finish 重启一下openclaw openclaw gateway restart 回到飞书开放平台 选择事件与回调 在事件配置里选择使用长连接接收事件 保存后点击铅笔 添加事件：im.message.receive_v1 点击顶部的创建版本 提交版本 在飞书手机APP里找到开发者小助手 点击打开应用 飞书配置完成 六、配置代理 由于用的是国内的云服务器，很多事情都不太方便 —— 包括配置Telegram，所以配置好飞书后第一件事让 openclaw 帮你去完成代理配置。 告诉他你想在这台服务器上挂梯子，把订阅链接交给他，让他来配置代理，并让 openclaw 设置成全局代理。 这一步很关键 ：配置完成后，现在本机是可以访问到外网了，但是openclaw还不能。让他验证 openclaw 的流量能不能访问google（这个时候肯定是不能的），然后让他用透明代理让所有流量自动走代理，并让他将配置持久化。 配置完成，openclaw 成功访问到 google。 七、配置Telegram 在Telegram里搜索 @BotFather 发送 /newbot 创建一个机器人，获取Token 回到终端输入： openclaw channels add 选择Telegram 粘贴Token，完成。 打开Telegram你刚刚创建的机器人 获取到Pairing Code 回到终端输入： openclaw pairing approve telegram 你的Pairing Code 配置完成 1 个帖子 - 1 位参与者 阅读完整话题

## 7. [高质量skill资源分享-第二期](https://linux.do/t/topic/1607525)

**来源**：linux.do

**摘要**：一、 Skills.sh Skills The Agent Skills Directory Discover and install skills for AI agents. Vercel官方推出的Skill资源平台，提供一键安装功能，支持多Agent平台。网站设有排行榜和趋势榜，可以快速发现热门Skill，适合需要快速获取高质量Skill的佬 二、 Awesome-Claude-Skills github.com GitHub - ComposioHQ/awesome-claude-skills: A curated list of awesome Claude Skills,... A curated list of awesome Claude Skills, resources, and tools for customizing Claude AI workflows 社区精选的Claude Skill合集，涵盖测试、调试、文档处理等多个领域，适合喜欢探索社区资源的佬 三、 SkillHub Club skillhub.club SkillHub - Agent Skills Marketplace 7,000+ AI-evaluated skills for Claude, Codex, Gemini & OpenCode. Try instantly in Playground. 提供LLM评分系统和分类过滤功能，可以快速筛选高质量Skill 四、 Obra/Superpowers github.com GitHub - obra/superpowers: An agentic skills framework & software development... An agentic skills framework & software development methodology that works. 专注于开发方法论的Skill框架，包含头脑风暴、测试驱动开发等流程化Skill，适合开发提升效率 36 个帖子 - 35 位参与者 阅读完整话题

## 8. [GLM5的限供暴露了国内大模型算力不足的劣势](https://linux.do/t/topic/1606710)

**来源**：linux.do

**摘要**：看到GLM5的套餐限制，综合近些日子的所思所想，与大家一同分享。 因为芯片制造设备制裁和芯片封锁，中国本就落后的芯片设计和制造业能提供的算力有限，中国和美国的算力差距越来越大。 训练算力直接关乎到模型能力，在相同条件下，拥有更多的训练算力可以尝试训练更多的模型，来选择出最优的那一个。推理算力则关乎到ai使用的价格，推理算力越多越廉价的情况下，ai使用价格也会更便宜。 在算力差距下，国内glm的套餐仍然扣扣搜搜，但是openai的codex，谷歌大善人之前的免费apikey和现在antigravity等都大肆挥霍token，英伟达和cerebras还有xai的算力几乎点击就送 最近的元宝千问大战，也充斥着幽默气息。美国的AI巨头卷能力卷白嫖套餐，中国的AI巨头在卷奶茶。反过来说，是不是资金买不到算力，只能去卷推广了呢。 之前有一种论调说，美国ai被电力限制，并将其中国ai被算力限制相比较，似乎双方都被卡住了。但是细究下来不难发现，电力行业是一个成熟的行业，没有太多技术壁垒，只要投资就可以补充产能，尽管可能耗费时间。而中国ai则是被芯片技术和ai芯片禁运卡住了脖子，暂时还看不到缩小差距的希望。 （解释一下，这里我并不是想说电力行业或者美国电力系统发电输电“容易”，而是想表达我国ai芯片制造更难，表达有误请见谅） 对于这场ai军备竞赛，我感到悲观。从模型来看，只有中国的ai模型可以跟上美国，但从算力来看，似乎已经没有国家能跟上美国了。之前老黄说过，中国ai产业在制裁和禁运下，会得到突飞猛进的发展，因此应该解除ai芯片禁运，达到倾销的效果。我希望老黄不是为了卖芯片夸大了中国的ai产业发展速度和潜力。 华为昇腾等国产ai芯片设计制造也在不断进步。然而，ai芯片需要7nm的先进制程，但据说中国芯片产业链完全设备自主只能到28nm，现有的先进制程是靠着之前进口的duv光刻机改良工艺实现的，面临良率和成本问题。既然如此，老黄说的这种突飞猛进的发展前景到底在哪里呢？我相信，ai不是泡沫，而是撼动未来的技术。中国ai普遍开源，即使是出于商业策略选择，也是在造福全人类。现在看来，国内的ai大模型能力还能跟得上美国。在算力紧缺的情况下，这种追赶是否是可持续的？考虑到推理算力的缺乏，即使模型能力能跟得上，在商业上还能继续为继吗？ 198 个帖子 - 120 位参与者 阅读完整话题

## 9. [有没有什么mcp可以定向爬取财新社，新华网，路透社新闻的呀](https://linux.do/t/topic/1608344)

**来源**：linux.do

**摘要**：Enable JavaScript and cookies to continue...

## 10. [claude code免费用op4.6？](https://linux.do/t/topic/1608307)

**来源**：linux.do

**摘要**：如图，我是小白，今天想尝试一下使用claudecode，然后去智谱官网拿了个key配置完之后，问他是什么模型，一开始是回答我说是4.5sonnet，之后我就去研究如何切换模型，就看到了还可以选择op4.6，想问问这个模型是真的吗还是有免费试用的？ 17 个帖子 - 12 位参与者 阅读完整话题

