// ==================== 语音转文字功能 ====================

/**
 * 转录播客音频
 */
async function transcribePodcastAudio(audioUrl, sttConfig, onProgress) {
  const provider = sttConfig.provider || 'dashscope';
  console.log('[STT] 开始转录:', { audioUrl, provider });

  switch (provider) {
    case 'dashscope':
      return await transcribeWithDashscope(audioUrl, sttConfig, onProgress);
    case 'deepgram':
      return await transcribeWithDeepgram(audioUrl, sttConfig, onProgress);
    case 'groq':
      return await transcribeWithGroq(audioUrl, sttConfig, onProgress);
    case 'tingwu':
      return await transcribeWithTingwu(audioUrl, sttConfig, onProgress);
    default:
      throw new Error('未知的 STT 服务商: ' + provider);
  }
}

async function transcribeWithDashscope(audioUrl, sttConfig, onProgress) {
  const { apiKey, model } = sttConfig;
  
  if (onProgress) onProgress('提交任务到百炼...');

  const submitResponse = await chrome.runtime.sendMessage({
    type: 'DASHSCOPE_STT_SUBMIT',
    data: { apiKey, model: model || 'paraformer-v2', fileUrls: [audioUrl] }
  });

  if (!submitResponse.success) {
    throw new Error(submitResponse.error || '提交转录任务失败');
  }

  const taskId = submitResponse.data.taskId;
  console.log('[STT] 百炼任务已提交:', taskId);

  const maxWaitTime = 30 * 60 * 1000;
  const pollInterval = 3000;
  const startTime = Date.now();

  while (Date.now() - startTime < maxWaitTime) {
    await new Promise(r => setTimeout(r, pollInterval));

    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    if (onProgress) onProgress('百炼识别中... ' + elapsed + 's');

    const queryResponse = await chrome.runtime.sendMessage({
      type: 'DASHSCOPE_STT_QUERY',
      data: { apiKey, taskId }
    });

    if (!queryResponse.success) {
      throw new Error(queryResponse.error || '查询任务状态失败');
    }

    const status = queryResponse.data.status;

    if (status === 'SUCCEEDED') {
      if (onProgress) onProgress('获取结果...');

      const results = queryResponse.data.results || [];
      if (results.length === 0) throw new Error('没有转录结果');

      const transcriptionUrl = results[0].transcription_url;
      if (!transcriptionUrl) throw new Error('没有转录结果URL');

      const resultResponse = await chrome.runtime.sendMessage({
        type: 'DASHSCOPE_STT_GET_RESULT',
        data: { transcriptionUrl }
      });

      if (!resultResponse.success) {
        throw new Error(resultResponse.error || '获取转录结果失败');
      }

      const transcriptData = resultResponse.data;
      let fullText = '';

      if (transcriptData.transcripts && transcriptData.transcripts.length > 0) {
        for (const transcript of transcriptData.transcripts) {
          if (transcript.text) {
            fullText += transcript.text + '\n';
          } else if (transcript.sentences) {
            for (const sentence of transcript.sentences) {
              fullText += (sentence.text || '') + '\n';
            }
          }
        }
      }

      console.log('[STT] 百炼转录完成，文本长度:', fullText.length);
      return fullText.trim();

    } else if (status === 'FAILED') {
      throw new Error('转录任务失败: ' + (queryResponse.data.message || '未知错误'));
    }
  }

  throw new Error('转录超时，请稍后重试');
}

async function transcribeWithDeepgram(audioUrl, sttConfig, onProgress) {
  const { deepgramKey, deepgramModel } = sttConfig;
  
  if (onProgress) onProgress('Deepgram 转录中...');

  const response = await chrome.runtime.sendMessage({
    type: 'DEEPGRAM_STT_TRANSCRIBE',
    data: { 
      apiKey: deepgramKey, 
      audioUrl, 
      model: deepgramModel || 'nova-2' 
    }
  });

  if (!response.success) {
    throw new Error(response.error || 'Deepgram 转录失败');
  }

  console.log('[STT] Deepgram 转录完成，文本长度:', response.data.fullText?.length);
  return response.data.fullText || '';
}

async function transcribeWithGroq(audioUrl, sttConfig, onProgress) {
  const { groqKey, groqModel } = sttConfig;
  
  if (onProgress) onProgress('下载音频文件...');

  const response = await chrome.runtime.sendMessage({
    type: 'GROQ_STT_TRANSCRIBE',
    data: { 
      apiKey: groqKey, 
      audioUrl, 
      model: groqModel || 'whisper-large-v3' 
    }
  });

  if (!response.success) {
    throw new Error(response.error || 'Groq Whisper 转录失败');
  }

  console.log('[STT] Groq 转录完成，文本长度:', response.data.fullText?.length);
  return response.data.fullText || '';
}

async function transcribeWithTingwu(audioUrl, sttConfig, onProgress) {
  const { tingwuAccessKeyId, tingwuAccessKeySecret, tingwuAppKey } = sttConfig;
  
  if (onProgress) onProgress('提交任务到通义听悟...');

  const submitResponse = await chrome.runtime.sendMessage({
    type: 'TINGWU_STT_SUBMIT',
    data: { accessKeyId: tingwuAccessKeyId, accessKeySecret: tingwuAccessKeySecret, audioUrl, appKey: tingwuAppKey }
  });

  if (!submitResponse.success) {
    throw new Error(submitResponse.error || '提交听悟任务失败');
  }

  const taskId = submitResponse.data.taskId;
  console.log('[STT] 听悟任务已提交:', taskId);

  const maxWaitTime = 30 * 60 * 1000;
  const pollInterval = 3000;
  const startTime = Date.now();

  while (Date.now() - startTime < maxWaitTime) {
    await new Promise(r => setTimeout(r, pollInterval));

    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    if (onProgress) onProgress('听悟识别中... ' + elapsed + 's');

    const queryResponse = await chrome.runtime.sendMessage({
      type: 'TINGWU_STT_QUERY',
      data: { accessKeyId: tingwuAccessKeyId, accessKeySecret: tingwuAccessKeySecret, taskId }
    });

    if (!queryResponse.success) {
      throw new Error(queryResponse.error || '查询任务状态失败');
    }

    const status = queryResponse.data.status;

    if (status === 'SUCCEEDED') {
      if (onProgress) onProgress('获取结果...');

      const transcriptionUrl = queryResponse.data.result?.Transcription;
      if (!transcriptionUrl) throw new Error('没有转录结果URL');

      const resultResponse = await chrome.runtime.sendMessage({
        type: 'TINGWU_STT_GET_RESULT',
        data: { transcriptionUrl }
      });

      if (!resultResponse.success) {
        throw new Error(resultResponse.error || '获取转录结果失败');
      }

      console.log('[STT] 听悟转录完成，文本长度:', resultResponse.data.fullText?.length);
      return resultResponse.data.fullText || '';

    } else if (status === 'FAILED') {
      throw new Error('听悟任务失败: ' + (queryResponse.data.errorMessage || '未知错误'));
    }
  }

  throw new Error('转录超时，请稍后重试');
}

async function formatTranscriptWithAI(rawText, podcastInfo, aiConfig, onProgress) {
  if (!rawText || rawText.length < 100) {
    return rawText;
  }

  if (onProgress) onProgress('AI 整理转录文本...');

  const textPreview = rawText.slice(0, 12000);

  const prompt = `你是一个播客转录文本整理专家。请将以下语音转录的原始文本整理成结构清晰、易于阅读的格式。

播客信息：
- 标题：${podcastInfo.title || ''}
- 播客名称：${podcastInfo.podcastName || ''}
- 主播：${podcastInfo.host || ''}

原始转录文本（前12000字）：
${textPreview}

请按以下要求整理：
1. 根据话题变化分成3-6个章节，每个章节加上简短的小标题（用 ## 标记）
2. 在每个章节内，按语义将内容分成合理的段落
3. 保留原文内容，不要删减或改写，只做排版整理
4. 如果有明显的对话，可以用"主播："、"嘉宾："等标记区分
5. 修正明显的语音识别错误（如"那个"重复过多可适当删减）

直接返回整理后的文本，不要加任何解释。`;

  try {
    let result;
    if (aiConfig.apiType === 'anthropic') {
      result = await callAnthropicForFormat(prompt, aiConfig);
    } else if (aiConfig.apiType === 'gemini') {
      result = await callGeminiForFormat(prompt, aiConfig);
    } else {
      result = await callOpenAIForFormat(prompt, aiConfig);
    }

    if (result && result.length > 100) {
      console.log('[STT] AI 整理完成，文本长度:', result.length);
      return result;
    }
  } catch (error) {
    console.warn('[STT] AI 整理失败，使用原始文本:', error);
  }

  return rawText;
}

async function callOpenAIForFormat(prompt, config) {
  const response = await chrome.runtime.sendMessage({
    type: 'API_REQUEST',
    data: {
      url: config.endpoint,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.apiKey}`
      },
      body: {
        model: config.model,
        messages: [
          { role: 'system', content: '你是一个专业的文本整理助手，擅长将语音转录文本整理成结构清晰的格式。' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.3,
        max_tokens: 8000
      }
    }
  });

  if (!response.success) {
    throw new Error(response.error || 'API 调用失败');
  }

  return response.data?.choices?.[0]?.message?.content || '';
}

async function callAnthropicForFormat(prompt, config) {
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
        max_tokens: 8000,
        messages: [{ role: 'user', content: prompt }]
      }
    }
  });

  if (!response.success) {
    throw new Error(response.error || 'Claude API 调用失败');
  }

  return response.data?.content?.[0]?.text || '';
}

async function callGeminiForFormat(prompt, config) {
  const endpoint = config.endpoint.replace('{model}', config.model);
  const url = `${endpoint}?key=${config.apiKey}`;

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
          maxOutputTokens: 8000
        }
      }
    }
  });

  if (!response.success) {
    throw new Error(response.error || 'Gemini API 调用失败');
  }

  return response.data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

function buildTranscriptBlocks(text, _title) {
  const blocks = [];

  blocks.push({
    object: 'block',
    type: 'heading_2',
    heading_2: {
      rich_text: [{ type: 'text', text: { content: '📝 语音转录' } }]
    }
  });

  blocks.push({
    object: 'block',
    type: 'divider',
    divider: {}
  });

  const lines = text.split(/\n/).filter(line => line.trim());

  for (const line of lines) {
    const trimmedLine = line.trim();

    if (trimmedLine.startsWith('## ')) {
      const headingText = trimmedLine.replace(/^## /, '');
      blocks.push({
        object: 'block',
        type: 'heading_3',
        heading_3: {
          rich_text: [{ type: 'text', text: { content: headingText } }]
        }
      });
    } else if (trimmedLine.startsWith('### ')) {
      const headingText = trimmedLine.replace(/^### /, '');
      blocks.push({
        object: 'block',
        type: 'heading_3',
        heading_3: {
          rich_text: [{ type: 'text', text: { content: headingText } }]
        }
      });
    } else if (trimmedLine.startsWith('主播：') || trimmedLine.startsWith('嘉宾：') || trimmedLine.match(/^[A-Za-z\u4e00-\u9fa5]+：/)) {
      const colonIndex = trimmedLine.indexOf('：');
      const speaker = trimmedLine.substring(0, colonIndex + 1);
      const content = trimmedLine.substring(colonIndex + 1).trim();
      
      const chunks = splitTextIntoChunks(content, 1800);
      for (let i = 0; i < chunks.length; i++) {
        const chunkContent = i === 0 ? speaker + ' ' + chunks[i] : chunks[i];
        blocks.push({
          object: 'block',
          type: 'paragraph',
          paragraph: {
            rich_text: [
              i === 0 ? { type: 'text', text: { content: speaker + ' ' }, annotations: { bold: true } } : null,
              { type: 'text', text: { content: i === 0 ? chunks[i] : chunkContent } }
            ].filter(Boolean)
          }
        });
      }
    } else {
      const chunks = splitTextIntoChunks(trimmedLine, 1900);
      for (const chunk of chunks) {
        blocks.push({
          object: 'block',
          type: 'paragraph',
          paragraph: {
            rich_text: [{ type: 'text', text: { content: chunk } }]
          }
        });
      }
    }

    if (blocks.length >= 98) {
      blocks.push({
        object: 'block',
        type: 'paragraph',
        paragraph: {
          rich_text: [{ type: 'text', text: { content: '... (内容过长，已截断)' } }]
        }
      });
      break;
    }
  }

  return blocks;
}

function splitTextIntoChunks(text, maxLength) {
  const chunks = [];
  let remaining = text;

  while (remaining.length > 0) {
    if (remaining.length <= maxLength) {
      chunks.push(remaining);
      break;
    }

    let splitIndex = -1;
    for (let i = maxLength - 1; i >= maxLength - 200 && i >= 0; i--) {
      if ('。？！.?!'.includes(remaining[i])) {
        splitIndex = i + 1;
        break;
      }
    }

    if (splitIndex === -1) {
      splitIndex = maxLength;
    }

    chunks.push(remaining.substring(0, splitIndex));
    remaining = remaining.substring(splitIndex);
  }

  return chunks;
}
