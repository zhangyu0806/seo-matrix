// Main sync orchestrator for content script
// Extracted from content.js - contains syncToNotion main flow

async function syncToNotion(isMovie, isPodcast = false, isAutoSync = false) {
  try {
    await safeSendMessage({ type: 'PING' });
  } catch (e) {
    if (!isAutoSync) alert('扩展已更新，请刷新页面后重试');
    throw e;
  }

  const btn = document.getElementById('notion-sync-btn');
  if (btn && !isAutoSync) {
    btn.disabled = true;
    setButtonContent(btn, '同步中...');
  }

  try {
    const config = await chrome.storage.sync.get([
      'notionToken', 'movieDatabaseId', 'bookDatabaseId', 'podcastDatabaseId',
      'movieFieldMapping', 'bookFieldMapping', 'podcastFieldMapping',
      'aiProvider', 'aiApiKey', 'aiModel', 'aiEndpoint', 'aiFieldMapping',
      'podcastAiFieldMapping', 'bookPreference', 'moviePreference',
      'sttEnabled', 'sttProvider', 'sttApiKey', 'sttModel',
      'sttDeepgramKey', 'sttDeepgramModel',
      'sttGroqKey', 'sttGroqModel',
      'sttTingwuAccessKeyId', 'sttTingwuAccessKeySecret', 'sttTingwuAppKey'
    ]);

    if (!config.notionToken) {
      throw new Error('请先在扩展中配置 Notion Token');
    }

    let databaseId, data, defaultMapping, savedMapping, contentType;

    if (isPodcast) {
      databaseId = config.podcastDatabaseId;
      contentType = '播客';
      if (!databaseId) {
        throw new Error('请先配置播客数据库 ID');
      }
      data = parsePodcastPage();
      defaultMapping = getDefaultPodcastMapping();
      savedMapping = config.podcastFieldMapping || {};
    } else if (isMovie) {
      databaseId = config.movieDatabaseId;
      contentType = '电影';
      if (!databaseId) {
        throw new Error('请先配置电影数据库 ID');
      }
      data = parseMoviePage();
      defaultMapping = getDefaultMovieMapping();
      savedMapping = config.movieFieldMapping || {};
    } else {
      databaseId = config.bookDatabaseId;
      contentType = '图书';
      if (!databaseId) {
        throw new Error('请先配置图书数据库 ID');
      }
      data = parseBookPage();
      defaultMapping = getDefaultBookMapping();
      savedMapping = config.bookFieldMapping || {};
    }

    const fieldMapping = {};
    for (const key of Object.keys(defaultMapping)) {
      if (savedMapping.hasOwnProperty(key)) {
        fieldMapping[key] = savedMapping[key];
      } else {
        fieldMapping[key] = defaultMapping[key];
      }
    }

    console.log('[Sync] Field mapping:', fieldMapping);

    let properties = buildNotionProperties(data, fieldMapping, contentType);

    if (!isMovie && !isPodcast && config.aiProvider && config.aiApiKey && window.AIAnalyzer) {
      if (isAutoSync) {
        updateSyncIndicator('AI 分析中...');
      } else if (btn) {
        setButtonContent(btn, 'AI 分析中...', false);
      }
      try {
        const preset = window.AIAnalyzer.AI_PROVIDER_PRESETS[config.aiProvider] || {};
        const aiConfig = {
          apiKey: config.aiApiKey,
          model: config.aiModel || preset.defaultModel,
          endpoint: config.aiEndpoint || preset.endpoint,
          apiType: preset.apiType || 'openai'
        };

        const userPreference = config.bookPreference || null;

        const builtinFields = ['AI标签', '虚构类型', '难度', '目标读者', '基调', '主题', '阅读链接', '书籍来源', '匹配度', 'AI推荐'];
        const customFields = [];
        const savedAiMapping = config.aiFieldMapping || {};

        for (const [key, fieldConfig] of Object.entries(savedAiMapping)) {
          if (!builtinFields.includes(key) && fieldConfig.name && fieldConfig.prompt) {
            customFields.push({
              key,
              name: fieldConfig.name,
              type: fieldConfig.type,
              prompt: fieldConfig.prompt
            });
          }
        }

        const aiResult = await window.AIAnalyzer.analyzeBook({
          title: data.title,
          author: data.author,
          summary: data.summary
        }, aiConfig, userPreference, customFields);

        const defaultAiMapping = {
          'AI标签': { name: 'AI标签', type: 'multi_select' },
          '虚构类型': { name: '虚构类型', type: 'select' },
          '难度': { name: '难度', type: 'select' },
          '目标读者': { name: '目标读者', type: 'multi_select' },
          '基调': { name: '基调', type: 'multi_select' },
          '主题': { name: '主题', type: 'multi_select' },
          '匹配度': { name: '匹配度', type: 'number' },
          'AI推荐': { name: 'AI推荐', type: 'text' }
        };

        const aiFieldMapping = { ...defaultAiMapping };

        for (const key of Object.keys(savedAiMapping)) {
          if (savedAiMapping[key] && savedAiMapping[key].name) {
            aiFieldMapping[key] = savedAiMapping[key];
          }
        }

        const aiProps = window.AIAnalyzer.aiResultToNotionProperties(aiResult, aiFieldMapping);
        properties = { ...properties, ...aiProps };
      } catch (aiError) {
        console.warn('[Sync] AI analysis failed:', aiError);
      }
    }

    let transcriptText = '';
    if (isPodcast && config.sttEnabled && data.audioUrl) {
      const sttProvider = config.sttProvider || 'dashscope';
      let hasValidSttConfig = false;

      if (sttProvider === 'dashscope' && config.sttApiKey) hasValidSttConfig = true;
      else if (sttProvider === 'deepgram' && config.sttDeepgramKey) hasValidSttConfig = true;
      else if (sttProvider === 'groq' && config.sttGroqKey) hasValidSttConfig = true;
      else if (sttProvider === 'tingwu' && config.sttTingwuAccessKeyId && config.sttTingwuAccessKeySecret) hasValidSttConfig = true;

      if (hasValidSttConfig) {
        if (btn) setButtonContent(btn, '语音转文字中...', false);
        try {
          const sttResult = await transcribeAudioByProvider(sttProvider, config, data.audioUrl, btn);
          if (sttResult) {
            transcriptText = sttResult.fullText;
            data.transcript = transcriptText;
            data.transcriptSentences = sttResult.sentences;
          }
        } catch (sttError) {
          console.warn('[Sync] STT failed:', sttError);
        }
      }
    }

    let aiResult = null;
    if (isPodcast && config.aiProvider && config.aiApiKey && window.AIAnalyzer) {
      if (btn) setButtonContent(btn, 'AI 分析中...', false);
      try {
        const preset = window.AIAnalyzer.AI_PROVIDER_PRESETS[config.aiProvider] || {};
        const aiConfig = {
          apiKey: config.aiApiKey,
          model: config.aiModel || preset.defaultModel,
          endpoint: config.aiEndpoint || preset.endpoint,
          apiType: preset.apiType || 'openai'
        };

        const builtinFields = ['AI标签', '内容类型', '内容深度', '目标听众', '内容要点', '金句', 'AI摘要'];
        const customFields = [];
        const savedPodcastAiMapping = config.podcastAiFieldMapping || {};

        for (const [key, fieldConfig] of Object.entries(savedPodcastAiMapping)) {
          if (!builtinFields.includes(key) && fieldConfig.name && fieldConfig.prompt) {
            customFields.push({
              key,
              name: fieldConfig.name,
              type: fieldConfig.type,
              prompt: fieldConfig.prompt
            });
          }
        }

        aiResult = await window.AIAnalyzer.analyzePodcast({
          title: data.title,
          podcastName: data.podcastName,
          host: data.host,
          guests: data.guests,
          duration: data.duration,
          summary: data.summary,
          transcript: transcriptText || ''
        }, aiConfig, customFields);

        const defaultPodcastAiMapping = {
          'AI标签': { name: 'AI标签', type: 'multi_select' },
          '内容类型': { name: '内容类型', type: 'select' },
          '内容深度': { name: '内容深度', type: 'select' },
          '目标听众': { name: '目标听众', type: 'multi_select' },
          '内容要点': { name: '内容要点', type: 'text' },
          '金句': { name: '金句', type: 'text' },
          'AI摘要': { name: 'AI摘要', type: 'text' }
        };

        const podcastAiFieldMapping = { ...defaultPodcastAiMapping };

        for (const key of Object.keys(savedPodcastAiMapping)) {
          if (savedPodcastAiMapping[key] && savedPodcastAiMapping[key].name) {
            podcastAiFieldMapping[key] = savedPodcastAiMapping[key];
          }
        }

        const aiProps = window.AIAnalyzer.podcastAiResultToNotionProperties(aiResult, podcastAiFieldMapping);
        properties = { ...properties, ...aiProps };
      } catch (aiError) {
        console.warn('[Sync] Podcast AI analysis failed:', aiError);
      }
    }

    if (!isMovie && !isPodcast) {
      if (isAutoSync) {
        updateSyncIndicator('搜索阅读链接...');
      } else if (btn) {
        setButtonContent(btn, '搜索阅读链接...', false);
      }
      try {
        const readingSource = await searchReadingSource(data.title, data.author);

        const aiMapping = config.aiFieldMapping || {};

        if (readingSource.url) {
          const readingLinkMapping = aiMapping['阅读链接'];
          if (readingLinkMapping && readingLinkMapping.name) {
            properties[readingLinkMapping.name] = { url: readingSource.url };
          }
        }

        const sourceMapping = aiMapping['书籍来源'];
        if (sourceMapping && sourceMapping.name) {
          properties[sourceMapping.name] = { select: { name: readingSource.source } };
        }
      } catch (e) {
        console.warn('[Sync] Search reading source failed:', e);
      }
    }

    let titleFieldKey;
    if (isPodcast) {
      titleFieldKey = '标题';
    } else if (isMovie) {
      titleFieldKey = '电影名';
    } else {
      titleFieldKey = '书名';
    }
    const titleFieldConfig = fieldMapping[titleFieldKey];
    const titleFieldName = titleFieldConfig?.name || titleFieldKey;

    let existing;
    const doubanUrlConfig = !isPodcast ? fieldMapping['豆瓣链接'] : null;
    const doubanUrlFieldName = doubanUrlConfig?.name;
    if (!isPodcast && doubanUrlFieldName && data.url) {
      try {
        existing = await findExistingPageByUrl(config.notionToken, databaseId, data.url, doubanUrlFieldName);
      } catch (e) {
        existing = await findExistingPageByTitle(config.notionToken, databaseId, data.title, titleFieldName);
      }
    } else {
      existing = await findExistingPageByTitle(config.notionToken, databaseId, data.title, titleFieldName);
    }

    let pageId;
    let resultMessage;
    if (existing) {
      await updateNotionPage(config.notionToken, existing.id, properties);
      pageId = existing.id;
      resultMessage = `✓ 已更新「${data.title}」`;
    } else {
      const newPage = await createNotionPage(config.notionToken, databaseId, properties, data.cover);
      pageId = newPage.id;
      resultMessage = `✓ 已同步「${data.title}」`;
    }

    if (isAutoSync) {
      hideSyncIndicator();
      showToast(resultMessage, 'success');
    } else {
      showToast(existing ? '更新成功！' : '同步成功！', 'success');
    }

    if (isPodcast && data.transcript) {
      if (btn) setButtonContent(btn, '创建转录子页面...', false);
      try {
        await createTranscriptSubpage(config.notionToken, pageId, {
          title: data.title,
          transcript: data.transcript,
          outline: aiResult?.outline || [],
          quotes: aiResult?.quotes || [],
          summary: aiResult?.summary || ''
        });
      } catch (subpageError) {
        console.warn('[Sync] Failed to create transcript subpage:', subpageError);
      }
    }

  } catch (error) {
    console.error('[Sync] Error:', error);
    if (isAutoSync) {
      hideSyncIndicator();
      if (error.message.includes('配置')) {
        showToast('⚠️ ' + error.message, 'error');
      }
    } else {
      showToast(error.message, 'error');
    }
    throw error;
  } finally {
    if (btn && !isAutoSync) {
      btn.disabled = false;
      setButtonContent(btn, '同步到 Notion');
    }
  }
}
