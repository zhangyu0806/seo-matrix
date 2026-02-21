// ==================== 小宇宙同步到 Notion ====================

/**
 * 直接保存单集到 Notion（从搜索结果）
 */
async function saveXyzEpisodeToNotion(episode, btn) {
  const originalText = btn.textContent;

  const config = await chrome.storage.sync.get([
    'notionToken', 'podcastDatabaseId', 'podcastFieldMapping',
    'aiProvider', 'aiApiKey', 'aiModel', 'aiEndpoint', 'podcastAiFieldMapping',
    'sttEnabled', 'sttApiKey', 'sttModel'
  ]);

  // 使用统一的配置验证
  try {
    assertConfig(config, ['notionToken', 'podcastDatabaseId'], {
      notionToken: '请先配置 Notion Token',
      podcastDatabaseId: '请先配置播客数据库'
    });
  } catch (error) {
    ErrorHandler.handle(error);
    return;
  }

  btn.disabled = true;
  btn.textContent = '保存中...';

  try {
    let episodeData = episode;
    if (!episodeData.description || !episodeData.pubDate) {
      const response = await chrome.runtime.sendMessage({
        type: 'XYZ_GET_EPISODE',
        data: { episodeId: episodeData.id }
      });

      if (response.success && response.data) {
        episodeData = { ...episodeData, ...response.data };
      }
    }

    const fieldMapping = config.podcastFieldMapping || {};
    let properties = buildXyzProperties(episodeData, fieldMapping);

    // 语音转文字
    let transcriptText = '';
    if (config.sttEnabled && config.sttApiKey && episodeData.audioUrl) {
      btn.textContent = '语音转文字...';
      transcriptText = await tryTranscribe(episodeData.audioUrl, config, (progress) => {
        btn.textContent = '转录中... ' + progress;
      });
    }

    // AI 分析
    if (config.aiProvider && config.aiApiKey && config.podcastAiFieldMapping) {
      btn.textContent = 'AI分析...';
      properties = await addAiFields(properties, episodeData, transcriptText, config);
    }

    btn.textContent = '保存中...';

    // 验证并过滤属性
    properties = await validateAndFilterProperties(properties, config);

    // 创建页面
    const pageBody = {
      parent: { database_id: config.podcastDatabaseId },
      properties: properties
    };

    if (transcriptText) {
      pageBody.children = buildTranscriptBlocks(transcriptText, episodeData.title);
    }

    const response = await chrome.runtime.sendMessage({
      type: 'API_REQUEST',
      data: {
        url: 'https://api.notion.com/v1/pages',
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + config.notionToken,
          'Content-Type': 'application/json',
          'Notion-Version': '2022-06-28'
        },
        body: pageBody
      }
    });

    if (!response.success) {
      throw createError.api(response.error || '创建失败', { episodeId: episode.id });
    }

    btn.textContent = '✓ 已保存';
    showToast('已保存到 Notion！', 'success');

    setTimeout(() => {
      btn.textContent = originalText;
      btn.disabled = false;
    }, 3000);

  } catch (error) {
    ErrorHandler.handle(error, { context: 'XYZ Save', fallbackMessage: '保存失败' });
    btn.textContent = originalText;
    btn.disabled = false;
  }
}

/**
 * 同步当前播放的播客单集到 Notion
 */
async function syncXyzToNotion() {
  const btn = document.getElementById('xyz-sync-notion');
  const currentEpisode = getCurrentEpisode();

  if (!currentEpisode) {
    ErrorHandler.handle(createError.validation('请先播放一个单集'));
    return;
  }

  const config = await chrome.storage.sync.get([
    'notionToken', 'podcastDatabaseId', 'podcastFieldMapping',
    'aiProvider', 'aiApiKey', 'aiModel', 'aiEndpoint', 'podcastAiFieldMapping',
    'sttEnabled', 'sttApiKey', 'sttModel'
  ]);

  // 使用统一的配置验证
  try {
    assertConfig(config, ['notionToken', 'podcastDatabaseId'], {
      notionToken: '请先配置 Notion Token',
      podcastDatabaseId: '请先配置播客数据库'
    });
  } catch (error) {
    ErrorHandler.handle(error);
    return;
  }

  btn.disabled = true;
  btn.textContent = '同步中...';

  try {
    let episodeData = currentEpisode;

    if (!episodeData.description || !episodeData.pubDate) {
      const response = await chrome.runtime.sendMessage({
        type: 'XYZ_GET_EPISODE',
        data: { episodeId: episodeData.id }
      });

      if (response.success && response.data) {
        episodeData = { ...episodeData, ...response.data };
      }
    }

    const fieldMapping = config.podcastFieldMapping || {};
    let properties = buildXyzProperties(episodeData, fieldMapping);

    // 语音转文字
    let transcriptText = '';
    if (config.sttEnabled && config.sttApiKey && episodeData.audioUrl) {
      btn.textContent = '语音转文字...';
      transcriptText = await tryTranscribe(episodeData.audioUrl, config, (progress) => {
        btn.textContent = '转录中... ' + progress;
      });
    }

    // AI 分析
    if (config.aiProvider && config.aiApiKey && config.podcastAiFieldMapping) {
      btn.textContent = 'AI 分析中...';
      properties = await addAiFields(properties, episodeData, transcriptText, config);
    }

    btn.textContent = '保存到 Notion...';

    // 验证并过滤属性
    properties = await validateAndFilterProperties(properties, config);

    // 创建页面
    const pageBody = {
      parent: { database_id: config.podcastDatabaseId },
      properties: properties
    };

    if (transcriptText) {
      pageBody.children = buildTranscriptBlocks(transcriptText, episodeData.title);
    }

    const response = await chrome.runtime.sendMessage({
      type: 'API_REQUEST',
      data: {
        url: 'https://api.notion.com/v1/pages',
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + config.notionToken,
          'Content-Type': 'application/json',
          'Notion-Version': '2022-06-28'
        },
        body: pageBody
      }
    });

    if (!response.success) {
      throw createError.api(response.error || '创建失败');
    }

    showToast('已同步到 Notion！', 'success');

  } catch (error) {
    ErrorHandler.handle(error, { context: 'XYZ Sync', fallbackMessage: '同步失败' });
  } finally {
    btn.disabled = false;
    btn.textContent = '📤 同步到 Notion';
  }
}

/**
 * 构建播客属性
 */
function buildXyzProperties(episodeData, fieldMapping) {
  const properties = {};
  const episodeUrl = 'https://www.xiaoyuzhoufm.com/episode/' + episodeData.id;

  const fieldValues = {
    '标题': { value: episodeData.title || '', url: episodeUrl },
    '播客名称': episodeData.podcastName || episodeData.podcast || '',
    '主播': episodeData.author || '',
    '嘉宾': episodeData.guests || '',
    '发布时间': episodeData.pubDate ? new Date(episodeData.pubDate).toISOString().split('T')[0] : '',
    '时长': formatDuration(episodeData.duration),
    '简介': (episodeData.description || episodeData.shownotes || '').substring(0, 2000),
    '封面': episodeData.cover || '',
    '播放量': episodeData.playCount || 0,
    '评论数': episodeData.commentCount || 0,
    '点赞数': episodeData.likeCount || 0,
    '入库日期': new Date().toISOString().split('T')[0]
  };

  for (const [fieldKey, fieldConfig] of Object.entries(fieldMapping)) {
    const notionName = fieldConfig.name;
    if (!notionName) continue;

    const fieldType = fieldConfig.type || 'text';
    const value = fieldValues[fieldKey];

    if (value === undefined || value === null) continue;
    if (value === '' && fieldType !== 'number') continue;

    const prop = buildNotionProperty(fieldKey, fieldType, value);
    if (prop) {
      properties[notionName] = prop;
    }
  }

  if (Object.keys(properties).length === 0) {
    properties['标题'] = {
      title: [{
        text: { content: episodeData.title || '未知标题' },
        href: episodeUrl
      }]
    };
  }

  return properties;
}

/**
 * 尝试语音转文字
 */
async function tryTranscribe(audioUrl, config, onProgress) {
  if (!audioUrl.startsWith('http')) {
    console.warn('[XYZ] 音频URL格式无效:', audioUrl);
    showToast('音频URL格式无效，跳过语音转文字', 'warning');
    return '';
  }

  try {
    return await transcribePodcastAudio(
      audioUrl,
      config.sttApiKey,
      config.sttModel || 'paraformer-v2',
      onProgress
    );
  } catch (sttError) {
    console.error('[XYZ] 语音转文字失败:', sttError);
    showToast('语音转文字失败: ' + sttError.message, 'warning');
    return '';
  }
}

/**
 * 添加 AI 分析字段
 */
async function addAiFields(properties, episodeData, transcriptText, config) {
  try {
    const episodeWithTranscript = { ...episodeData, transcript: transcriptText };
    const aiFields = await analyzePodcastWithAI(episodeWithTranscript, config);

    for (const [fieldKey, fieldConfig] of Object.entries(config.podcastAiFieldMapping)) {
      const notionName = fieldConfig.name;
      if (!notionName || !aiFields[fieldKey]) continue;

      const fieldType = fieldConfig.type || 'text';
      const prop = buildNotionProperty(fieldKey, fieldType, aiFields[fieldKey]);
      if (prop) {
        properties[notionName] = prop;
      }
    }
  } catch (aiError) {
    console.error('AI 分析失败:', aiError);
  }

  return properties;
}

/**
 * 验证并过滤属性
 */
async function validateAndFilterProperties(properties, config) {
  try {
    const schemaResponse = await chrome.runtime.sendMessage({
      type: 'API_REQUEST',
      data: {
        url: 'https://api.notion.com/v1/databases/' + config.podcastDatabaseId,
        method: 'GET',
        headers: {
          'Authorization': 'Bearer ' + config.notionToken,
          'Notion-Version': '2022-06-28'
        }
      }
    });

    if (!schemaResponse.success) {
      return properties;
    }

    const dbSchema = schemaResponse.data.properties;
    const filteredProperties = {};
    const skippedFields = [];

    for (const [notionName, propValue] of Object.entries(properties)) {
      if (dbSchema[notionName]) {
        const dbType = dbSchema[notionName].type;
        const propType = Object.keys(propValue)[0];

        const typeMatch = (
          (dbType === 'title' && propType === 'title') ||
          (dbType === 'rich_text' && propType === 'rich_text') ||
          (dbType === 'url' && propType === 'url') ||
          (dbType === 'select' && propType === 'select') ||
          (dbType === 'multi_select' && propType === 'multi_select') ||
          (dbType === 'number' && propType === 'number') ||
          (dbType === 'date' && propType === 'date') ||
          (dbType === 'files' && propType === 'files')
        );

        if (typeMatch) {
          filteredProperties[notionName] = propValue;
        } else {
          skippedFields.push(notionName + '(期望' + dbType + ',实际' + propType + ')');
        }
      } else {
        skippedFields.push(notionName + '(不存在)');
      }
    }

    if (skippedFields.length > 0) {
      console.warn('[XYZ] 跳过的字段:', skippedFields);
    }

    return Object.keys(filteredProperties).length > 0 ? filteredProperties : properties;
  } catch (e) {
    console.warn('[XYZ] 获取数据库 schema 失败:', e);
    return properties;
  }
}
