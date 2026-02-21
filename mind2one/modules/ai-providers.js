// AI 服务商配置预设
// 注意：模型名称可能会更新，建议查看各平台官方文档获取最新模型列表

const AI_PROVIDER_PRESETS = {
  openai: {
    name: 'OpenAI (ChatGPT)',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    defaultModel: 'gpt-4o-mini',
    placeholder: '如 gpt-4o, gpt-4o-mini',
    apiType: 'openai',
    helpUrl: 'https://platform.openai.com/api-keys',
    modelsUrl: 'https://platform.openai.com/docs/models'
  },
  claude: {
    name: 'Claude (Anthropic)',
    endpoint: 'https://api.anthropic.com/v1/messages',
    defaultModel: 'claude-sonnet-4-20250514',
    placeholder: '如 claude-sonnet-4-20250514',
    apiType: 'anthropic',
    helpUrl: 'https://console.anthropic.com/settings/keys',
    modelsUrl: 'https://docs.anthropic.com/en/docs/about-claude/models'
  },
  gemini: {
    name: 'Gemini (Google)',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent',
    defaultModel: 'gemini-2.0-flash',
    placeholder: '如 gemini-2.0-flash, gemini-1.5-pro',
    apiType: 'gemini',
    helpUrl: 'https://aistudio.google.com/app/apikey',
    modelsUrl: 'https://ai.google.dev/gemini-api/docs/models/gemini'
  },
  qwen: {
    name: '通义千问 (阿里)',
    endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
    defaultModel: 'qwen-plus',
    placeholder: '如 qwen-plus, qwen-turbo, qwen-max',
    apiType: 'openai',
    helpUrl: 'https://dashscope.console.aliyun.com/apiKey',
    modelsUrl: 'https://help.aliyun.com/zh/model-studio/getting-started/models'
  },
  glm: {
    name: 'GLM (智谱) - 按量付费',
    endpoint: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
    defaultModel: 'glm-4-flash',
    placeholder: '如 glm-4-flash, glm-4-plus, glm-z1-flash',
    apiType: 'openai',
    helpUrl: 'https://open.bigmodel.cn/usercenter/apikeys',
    modelsUrl: 'https://open.bigmodel.cn/dev/howuse/model',
    note: '按量付费模式，需要在 open.bigmodel.cn 充值'
  },
  'glm-coding': {
    name: 'GLM (智谱) - Coding资源包',
    endpoint: 'https://api.z.ai/api/coding/paas/v4/chat/completions',
    defaultModel: 'glm-4.7',
    placeholder: '如 glm-4.7, glm-4-flash',
    apiType: 'openai',
    helpUrl: 'https://z.ai/console/apikeys',
    modelsUrl: 'https://docs.z.ai/api-reference',
    note: 'Coding Plan 资源包模式，需要在 z.ai 订阅并获取 API Key'
  },
  doubao: {
    name: '豆包 (字节)',
    endpoint: 'https://ark.cn-beijing.volces.com/api/v3/chat/completions',
    defaultModel: '',
    placeholder: '填写 Endpoint ID，如 ep-xxx',
    apiType: 'openai',
    helpUrl: 'https://console.volcengine.com/ark',
    modelsUrl: 'https://www.volcengine.com/docs/82379/1263482',
    note: '模型填写 Endpoint ID，如 ep-xxx-xxx'
  },
  deepseek: {
    name: 'DeepSeek',
    endpoint: 'https://api.deepseek.com/chat/completions',
    defaultModel: 'deepseek-chat',
    placeholder: '如 deepseek-chat, deepseek-reasoner',
    apiType: 'openai',
    helpUrl: 'https://platform.deepseek.com/api_keys',
    modelsUrl: 'https://api-docs.deepseek.com/zh-cn/'
  },
  moonshot: {
    name: 'Moonshot (月之暗面)',
    endpoint: 'https://api.moonshot.cn/v1/chat/completions',
    defaultModel: 'moonshot-v1-auto',
    placeholder: '如 moonshot-v1-auto, moonshot-v1-32k',
    apiType: 'openai',
    helpUrl: 'https://platform.moonshot.cn/console/api-keys',
    modelsUrl: 'https://platform.moonshot.cn/docs/intro'
  },
  baichuan: {
    name: '百川',
    endpoint: 'https://api.baichuan-ai.com/v1/chat/completions',
    defaultModel: 'Baichuan4-Turbo',
    placeholder: '如 Baichuan4-Turbo, Baichuan4-Air',
    apiType: 'openai',
    helpUrl: 'https://platform.baichuan-ai.com/console/apikey',
    modelsUrl: 'https://platform.baichuan-ai.com/docs/api'
  },
  yi: {
    name: '零一万物 (Yi)',
    endpoint: 'https://api.lingyiwanwu.com/v1/chat/completions',
    defaultModel: 'yi-lightning',
    placeholder: '如 yi-lightning, yi-large',
    apiType: 'openai',
    helpUrl: 'https://platform.lingyiwanwu.com/apikeys',
    modelsUrl: 'https://platform.lingyiwanwu.com/docs/api-reference'
  },
  custom: {
    name: '自定义 API',
    endpoint: '',
    defaultModel: '',
    placeholder: '输入模型名称',
    apiType: 'openai',
    helpUrl: '',
    note: '支持任何 OpenAI 兼容的 API'
  }
};

// 导出配置
if (typeof window !== 'undefined') {
  window.AI_PROVIDER_PRESETS = AI_PROVIDER_PRESETS;
}
