// AI 分析模块 - 支持用户自定义多个 AI 服务商
// AI 服务商配置已移至 modules/ai-providers.js
// AI 响应解析已移至 modules/ai-response-parser.js
// AI→Notion 属性映射已移至 modules/ai-notion-mapper.js

/**
 * 调用 AI 分析播客
 */
async function analyzePodcast(podcastInfo, providerConfig, customFields = []) {
  // 构建自定义字段的 JSON 结构和要求
  let customFieldsJson = '';
  let customFieldsRequirements = '';

  if (customFields.length > 0) {
    customFieldsJson = customFields.map(f => `  "${f.key}": "根据提示词生成"`).join(',\n');
    customFieldsRequirements = customFields.map((f, i) =>
      `${8 + i}. ${f.key}: ${f.prompt}`
    ).join('\n');
  }

  // 如果有转录文本，使用转录文本进行深度分析；否则使用简介
  const hasTranscript = podcastInfo.transcript && podcastInfo.transcript.length > 0;

  let contentSource = '';
  let analysisInstructions = '';

  if (hasTranscript) {
    // 使用转录文本（限制长度避免超出token限制）
    const transcriptPreview = podcastInfo.transcript.slice(0, 8000);
    contentSource = `转录文本（前8000字）：
${transcriptPreview}

简介/Shownotes：${(podcastInfo.summary || '').slice(0, 500)}`;

    analysisInstructions = `基于完整的转录文本，请：
1. category_tags: 3-5个分类标签（如：科技、商业、心理、文化、社会、职场、创业、投资等）
2. content_type: 只能是"访谈"、"独白"、"圆桌"、"故事"其中之一
3. difficulty: 只能是"轻松"、"中等"、"深度"其中之一（表示内容深度）
4. target_audience: 从"大众"、"职场人士"、"创业者"、"学生"、"专业人士"中选择适合的（可多选）
5. key_points: 提取3-5个核心要点，每个20-30字，按讨论顺序排列
6. quotes: 从转录文本中提取2-5句精彩的金句或核心观点（原话）
7. summary: 100-200字的内容摘要，概括主要讨论内容
8. outline: 生成结构化大纲，格式为数组，每项包含：
   - title: 章节标题（5-10字）
   - content: 该章节的主要内容（20-40字）
   - 按内容逻辑顺序组织（3-6个章节）
9. extracted_guests: 从内容中识别出的嘉宾姓名（如果有的话），返回数组格式`;
  } else {
    // 仅使用简介
    contentSource = `简介/Shownotes：${(podcastInfo.summary || '').slice(0, 2000)}`;

    analysisInstructions = `基于简介信息，请：
1. category_tags: 3-5个分类标签（如：科技、商业、心理、文化、社会、职场、创业、投资等）
2. content_type: 只能是"访谈"、"独白"、"圆桌"、"故事"其中之一
3. difficulty: 只能是"轻松"、"中等"、"深度"其中之一（表示内容深度）
4. target_audience: 从"大众"、"职场人士"、"创业者"、"学生"、"专业人士"中选择适合的（可多选）
5. key_points: 2-4个内容要点，每个10-20字
6. quotes: 1-3句从简介中提取的金句或精彩观点（如果简介中有的话，没有就返回空数组）
7. summary: 50-100字的内容摘要
8. extracted_guests: 从简介中识别出的嘉宾姓名（如果有的话），返回数组格式`;
  }

  const prompt = `你是一个播客内容分析专家。请根据以下播客单集信息，分析内容并生成标签和摘要。

播客名称：${podcastInfo.podcastName || ''}
单集标题：${podcastInfo.title || ''}
主播：${podcastInfo.host || ''}
嘉宾：${podcastInfo.guests || ''}
时长：${podcastInfo.duration || ''}

${contentSource}

请分析这期播客，返回JSON格式结果：
{
  "category_tags": ["标签1", "标签2", "标签3"],
  "content_type": "访谈" 或 "独白" 或 "圆桌" 或 "故事",
  "difficulty": "轻松" 或 "中等" 或 "深度",
  "target_audience": ["适合的听众群1", "适合的听众群2"],
  "key_points": ["要点1", "要点2", "要点3"],
  "quotes": ["金句1", "金句2"],
  "summary": "一段话内容摘要",
  "extracted_guests": ["嘉宾1", "嘉宾2"]${hasTranscript ? ',\n  "outline": [{"title": "章节1", "content": "内容1"}, {"title": "章节2", "content": "内容2"}]' : ''}${customFieldsJson ? ',\n' + customFieldsJson : ''}
}

要求：
${analysisInstructions}
${customFieldsRequirements}
只返回JSON，不要其他解释`;

  try {
    let result;
    switch (providerConfig.apiType) {
      case 'anthropic':
        result = await callAnthropic(prompt, providerConfig);
        break;
      case 'gemini':
        result = await callGemini(prompt, providerConfig);
        break;
      case 'openai':
      default:
        result = await callOpenAICompatible(prompt, providerConfig);
        break;
    }

    return parsePodcastAIResponse(result, customFields);
  } catch (error) {
    console.error('AI podcast analysis error:', error);
    throw error;
  }
}

/**
 * 调用 AI 分析书籍
 */
async function analyzeBook(bookInfo, providerConfig, userPreference = null, customFields = []) {
  let prompt;

  // 构建自定义字段的 JSON 结构和要求
  let customFieldsJson = '';
  let customFieldsRequirements = '';

  if (customFields.length > 0) {
    customFieldsJson = customFields.map(f => `  "${f.key}": "根据提示词生成"`).join(',\n');
    customFieldsRequirements = customFields.map((f, i) =>
      `${9 + i}. ${f.key}: ${f.prompt}`
    ).join('\n');
  }

  if (userPreference) {
    prompt = `你是一个图书分类专家。请根据以下书籍信息和用户阅读偏好，分析这本书并生成标签和个性化推荐。

书名：${bookInfo.title || ''}
作者：${bookInfo.author || ''}
简介：${(bookInfo.summary || '').slice(0, 1500)}

用户阅读偏好：${userPreference}

请分析这本书，返回JSON格式结果：
{
  "category_tags": ["标签1", "标签2", "标签3"],
  "fiction_type": "虚构" 或 "非虚构",
  "difficulty": "入门" 或 "进阶" 或 "专业",
  "target_audience": ["适合的读者群1", "适合的读者群2"],
  "mood": ["基调1", "基调2"],
  "themes": ["主题1", "主题2"],
  "match_score": 1-5,
  "recommendation": "一句话推荐理由"${customFieldsJson ? ',\n' + customFieldsJson : ''}
}

要求：
1. category_tags: 3-5个分类标签
2. fiction_type: 只能是"虚构"或"非虚构"其中之一
3. difficulty: 只能是"入门"、"进阶"、"专业"其中之一
4. target_audience: 从"大众"、"青少年"、"专业人士"、"儿童"中选择（可多选）
5. mood: 从"轻松"、"严肃"、"治愈"、"沉重"、"励志"中选择（可多选）
6. themes: 2-3个主题关键词
7. match_score: 根据用户偏好，这本书的匹配度（1-5分，5分最匹配）
8. recommendation: 结合用户偏好，给出一句话推荐理由
${customFieldsRequirements}
只返回JSON，不要其他解释`;
  } else {
    prompt = `你是一个图书分类专家。请根据以下书籍信息，分析这本书并生成标签。

书名：${bookInfo.title || ''}
作者：${bookInfo.author || ''}
简介：${(bookInfo.summary || '').slice(0, 1500)}

请分析这本书，返回JSON格式结果：
{
  "category_tags": ["标签1", "标签2", "标签3"],
  "fiction_type": "虚构" 或 "非虚构",
  "difficulty": "入门" 或 "进阶" 或 "专业",
  "target_audience": ["适合的读者群1", "适合的读者群2"],
  "mood": ["基调1", "基调2"],
  "themes": ["主题1", "主题2"]${customFieldsJson ? ',\n' + customFieldsJson : ''}
}

要求：
1. category_tags: 3-5个分类标签（如：科普、天文学、物理学、历史、文学、哲学等）
2. fiction_type: 只能是"虚构"或"非虚构"其中之一
3. difficulty: 只能是"入门"、"进阶"、"专业"其中之一
4. target_audience: 从"大众"、"青少年"、"专业人士"、"儿童"中选择适合这本书的（可多选）
5. mood: 从"轻松"、"严肃"、"治愈"、"沉重"、"励志"中选择符合这本书的（可多选）
6. themes: 2-3个主题关键词
${customFieldsRequirements}
只返回JSON，不要其他解释`;
  }

  try {
    let result;
    switch (providerConfig.apiType) {
      case 'anthropic':
        result = await callAnthropic(prompt, providerConfig);
        break;
      case 'gemini':
        result = await callGemini(prompt, providerConfig);
        break;
      case 'openai':
      default:
        result = await callOpenAICompatible(prompt, providerConfig);
        break;
    }

    return parseAIResponse(result, customFields);
  } catch (error) {
    console.error('AI analysis error:', error);
    throw error;
  }
}

/**
 * 调用 OpenAI 兼容接口
 */
async function callOpenAICompatible(prompt, config) {
  // 构建请求体
  const body = {
    model: config.model,
    messages: [
      { role: 'system', content: '你是一个专业的图书分类助手。请直接返回JSON格式结果，不要解释。' },
      { role: 'user', content: prompt }
    ],
    temperature: 0.3,
    max_tokens: 1000
  };

  // GLM-4.7 等推理模型：禁用思维链，直接返回结果
  if (config.model && config.model.toLowerCase().includes('glm-4')) {
    body.do_sample = false;
  }

  const response = await chrome.runtime.sendMessage({
    type: 'API_REQUEST',
    data: {
      url: config.endpoint,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.apiKey}`
      },
      body: body
    }
  });

  console.log('AI response:', JSON.stringify(response).slice(0, 500));

  if (!response.success) {
    throw new Error(response.error || 'API 调用失败');
  }

  // 安全访问嵌套属性
  const choices = response.data?.choices;
  if (!choices || choices.length === 0) {
    throw new Error('API 返回无效：没有 choices');
  }
  const choice = choices[0];
  if (!choice.message) {
    throw new Error('API 返回无效：没有 message');
  }
  // GLM-4.7 可能把内容放在 reasoning_content 或 content 里
  let content = choice.message.content || '';

  // 如果 content 为空但有 reasoning_content，从中提取 JSON
  if (!content && choice.message.reasoning_content) {
    content = choice.message.reasoning_content;
  }

  console.log('AI content:', content?.slice(0, 300));
  return content;
}


/**
 * 调用 Anthropic Claude API
 */
async function callAnthropic(prompt, config) {
  const response = await chrome.runtime.sendMessage({
    type: 'API_REQUEST',
    data: {
      url: config.endpoint,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': config.apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: {
        model: config.model,
        max_tokens: 500,
        messages: [{ role: 'user', content: prompt }]
      }
    }
  });

  if (!response.success) {
    throw new Error(response.error || 'Claude API 调用失败');
  }

  // 安全访问嵌套属性
  const content = response.data?.content;
  if (!content || content.length === 0) {
    throw new Error('Claude API 返回无效：没有内容');
  }
  return content[0].text || '';
}

/**
 * 调用 Gemini API
 */
async function callGemini(prompt, config) {
  const endpoint = config.endpoint.replace('{model}', config.model);
  const url = `${endpoint}?key=${config.apiKey}`;

  console.log('Gemini request URL:', endpoint.replace(config.apiKey, '***'));
  console.log('Gemini model:', config.model);

  const response = await chrome.runtime.sendMessage({
    type: 'API_REQUEST',
    data: {
      url: url,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 2048
        }
      }
    }
  });

  console.log('Gemini raw response:', JSON.stringify(response).slice(0, 1000));

  if (!response.success) {
    throw new Error(response.error || 'Gemini API 调用失败');
  }

  // 检查是否有错误信息
  if (response.data?.error) {
    throw new Error(`Gemini API 错误: ${response.data.error.message || JSON.stringify(response.data.error)}`);
  }

  // 安全访问嵌套属性
  const candidates = response.data?.candidates;
  if (!candidates || candidates.length === 0) {
    // 可能是内容被过滤
    if (response.data?.promptFeedback?.blockReason) {
      throw new Error(`Gemini 内容被过滤: ${response.data.promptFeedback.blockReason}`);
    }
    throw new Error('Gemini API 返回无效：没有候选结果');
  }
  const parts = candidates[0]?.content?.parts;
  if (!parts || parts.length === 0) {
    throw new Error('Gemini API 返回无效：没有内容');
  }
  return parts[0].text;
}

/**
 * 测试 AI 连接
 */
async function testAIConnection(providerConfig) {
  const testPrompt = '请回复"连接成功"四个字';

  try {
    let result;
    switch (providerConfig.apiType) {
      case 'anthropic':
        result = await callAnthropic(testPrompt, providerConfig);
        break;
      case 'gemini':
        result = await callGemini(testPrompt, providerConfig);
        break;
      default:
        result = await callOpenAICompatible(testPrompt, providerConfig);
    }
    return { success: true, message: result.slice(0, 100) };
  } catch (error) {
    return { success: false, message: error.message };
  }
}

async function testAIConnectionFromPopup(providerConfig) {
  const testPrompt = '请回复"连接成功"四个字';

  try {
    let response;

    if (providerConfig.apiType === 'gemini') {
      const endpoint = providerConfig.endpoint.replace('{model}', providerConfig.model);
      const url = `${endpoint}?key=${providerConfig.apiKey}`;
      response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: testPrompt }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 100 }
        })
      });
    } else if (providerConfig.apiType === 'anthropic') {
      response = await fetch(providerConfig.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': providerConfig.apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
          model: providerConfig.model,
          max_tokens: 100,
          messages: [{ role: 'user', content: testPrompt }]
        })
      });
    } else {
      response = await fetch(providerConfig.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${providerConfig.apiKey}`
        },
        body: JSON.stringify({
          model: providerConfig.model,
          messages: [{ role: 'user', content: testPrompt }],
          temperature: 0.3,
          max_tokens: 100
        })
      });
    }

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error?.message || `HTTP ${response.status}`);
    }

    return { success: true, message: '连接成功' };
  } catch (error) {
    return { success: false, message: error.message };
  }
}

// 导出
window.AIAnalyzer = {
  AI_PROVIDER_PRESETS,
  analyzeBook,
  analyzePodcast,
  aiResultToNotionProperties,
  podcastAiResultToNotionProperties,
  testAIConnection,
  testAIConnectionFromPopup
};
