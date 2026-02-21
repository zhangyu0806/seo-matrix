// ==================== 播客 AI 分析 ====================

/**
 * 使用 AI 分析播客内容
 */
async function analyzePodcastWithAI(episode, config) {
  const preset = window.AIAnalyzer?.AI_PROVIDER_PRESETS[config.aiProvider] || {};
  const aiFieldMapping = config.podcastAiFieldMapping || {};

  const fieldsToAnalyze = [];
  for (const [key, fieldConfig] of Object.entries(aiFieldMapping)) {
    if (fieldConfig.name && fieldConfig.prompt) {
      fieldsToAnalyze.push({
        key,
        type: fieldConfig.type,
        prompt: fieldConfig.prompt
      });
    }
  }

  if (fieldsToAnalyze.length === 0) {
    return {};
  }

  const fieldPrompts = fieldsToAnalyze.map(f => '- ' + f.key + ': ' + f.prompt).join('\n');

  const hasTranscript = episode.transcript && episode.transcript.length > 0;

  let contentSection = '';
  let analysisHint = '';

  if (hasTranscript) {
    const transcriptPreview = episode.transcript.substring(0, 8000);
    contentSection = '转录文本（完整内容）：\n' + transcriptPreview +
      (episode.transcript.length > 8000 ? '\n...(内容过长已截断)' : '') +
      '\n\n简介/Shownotes：\n' + (episode.description || episode.shownotes || '').substring(0, 500);

    analysisHint = '请基于完整的转录文本进行深度分析，提取核心观点和要点。';
  } else {
    contentSection = '简介/Shownotes：\n' + (episode.description || episode.shownotes || '').substring(0, 3000);

    analysisHint = '请基于简介信息进行分析。';
  }

  const prompt = '请分析以下播客单集信息，并按要求填写各字段：\n\n' +
    '播客名称：' + (episode.podcastName || episode.podcast || '') + '\n' +
    '单集标题：' + (episode.title || '') + '\n' +
    '主播：' + (episode.author || '') + '\n' +
    '嘉宾：' + (episode.guests || '') + '\n\n' +
    contentSection + '\n\n' +
    analysisHint + '\n\n' +
    '请分析并返回以下字段（JSON 格式）：\n' + fieldPrompts + '\n\n' +
    '只返回 JSON，不要其他内容。格式示例：\n' +
    '{\n  "AI标签": ["标签1", "标签2"],\n  "内容类型": "访谈",\n  "AI摘要": "这期播客讨论了..."\n}';

  console.log('[AI Analysis] 使用转录文本:', hasTranscript, '提示词长度:', prompt.length);

  try {
    const response = await chrome.runtime.sendMessage({
      type: 'API_REQUEST',
      data: {
        url: config.aiEndpoint || preset.endpoint,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + config.aiApiKey
        },
        body: {
          model: config.aiModel || preset.defaultModel,
          messages: [
            { role: 'user', content: prompt }
          ],
          temperature: 0.3,
          max_tokens: 2000
        }
      }
    });

    if (!response.success) {
      throw new Error(response.error || 'AI 调用失败');
    }

    const choice = response.data.choices[0];
    const content = choice.message.content || choice.message.reasoning_content || '';

    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }

    return {};
  } catch (error) {
    console.error('AI analysis error:', error);
    return {};
  }
}
