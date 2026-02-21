let xyzBatchSyncRunning = false;
let xyzBatchSyncAbortController = null;

function buildSttConfig(config) {
  const provider = config.sttProvider || 'dashscope';
  
  if (provider === 'dashscope' && config.sttApiKey) {
    return {
      provider: 'dashscope',
      apiKey: config.sttApiKey,
      model: config.sttModel || 'paraformer-v2'
    };
  } else if (provider === 'deepgram' && config.sttDeepgramKey) {
    return {
      provider: 'deepgram',
      deepgramKey: config.sttDeepgramKey,
      deepgramModel: config.sttDeepgramModel || 'nova-2'
    };
  } else if (provider === 'groq' && config.sttGroqKey) {
    return {
      provider: 'groq',
      groqKey: config.sttGroqKey,
      groqModel: config.sttGroqModel || 'whisper-large-v3'
    };
  } else if (provider === 'tingwu' && config.sttTingwuAccessKeyId && config.sttTingwuAccessKeySecret) {
    return {
      provider: 'tingwu',
      tingwuAccessKeyId: config.sttTingwuAccessKeyId,
      tingwuAccessKeySecret: config.sttTingwuAccessKeySecret,
      tingwuAppKey: config.sttTingwuAppKey
    };
  }
  
  return null;
}

async function initXyzBatchSyncUI() {
  const config = await chrome.storage.sync.get(['xyzAccessToken', 'xyzRefreshToken', 'xyzDeviceId']);
  const statusBadge = document.getElementById('xyz-batch-sync-status');
  const notConfigured = document.getElementById('xyz-batch-sync-not-configured');
  const controls = document.getElementById('xyz-batch-sync-controls');

  if (!statusBadge || !notConfigured || !controls) return;

  if ((config.xyzRefreshToken || config.xyzAccessToken) && config.xyzDeviceId) {
    statusBadge.textContent = '已配置';
    statusBadge.style.background = '#10b981';
    notConfigured.classList.add('hidden');
    controls.classList.remove('hidden');
  } else {
    statusBadge.textContent = '未配置';
    statusBadge.style.background = '#94a3b8';
    notConfigured.classList.remove('hidden');
    controls.classList.add('hidden');
  }
}

async function startXyzBatchSync() {
  if (xyzBatchSyncRunning) return;

  const config = await chrome.storage.sync.get([
    'xyzAccessToken', 'xyzRefreshToken', 'xyzDeviceId',
    'notionToken', 'podcastDatabaseId', 'podcastFieldMapping',
    'aiProvider', 'aiApiKey', 'aiModel', 'aiEndpoint', 'podcastAiFieldMapping',
    'sttEnabled', 'sttProvider', 'sttApiKey', 'sttModel',
    'sttDeepgramKey', 'sttDeepgramModel',
    'sttGroqKey', 'sttGroqModel',
    'sttTingwuAccessKeyId', 'sttTingwuAccessKeySecret', 'sttTingwuAppKey'
  ]);

  if (!config.xyzRefreshToken && !config.xyzAccessToken) {
    showToast('请先配置小宇宙 Refresh Token', 'error');
    return;
  }

  if (!config.xyzDeviceId) {
    showToast('请先配置小宇宙 Device ID', 'error');
    return;
  }

  if (!config.notionToken) {
    showToast('请先配置 Notion Token', 'error');
    return;
  }

  if (!config.podcastDatabaseId) {
    showToast('请先配置播客数据库 ID', 'error');
    return;
  }

  const syncSubscription = document.getElementById('xyz-batch-sync-subscription')?.checked;
  const syncHistory = document.getElementById('xyz-batch-sync-history')?.checked;
  const syncFavorite = document.getElementById('xyz-batch-sync-favorite')?.checked;

  if (!syncSubscription && !syncHistory && !syncFavorite) {
    showToast('请至少选择一种同步类型', 'error');
    return;
  }

  xyzBatchSyncRunning = true;
  xyzBatchSyncAbortController = new AbortController();

  const startBtn = document.getElementById('xyz-batch-sync-start');
  const stopBtn = document.getElementById('xyz-batch-sync-stop');
  const progressArea = document.getElementById('xyz-batch-sync-progress');
  const progressText = document.getElementById('xyz-batch-sync-text');
  const progressCount = document.getElementById('xyz-batch-sync-count');
  const progressBar = document.getElementById('xyz-batch-sync-bar');

  startBtn.classList.add('hidden');
  stopBtn.classList.remove('hidden');
  progressArea.classList.remove('hidden');

  const types = [];
  if (syncSubscription) types.push('subscription');
  if (syncHistory) types.push('history');
  if (syncFavorite) types.push('favorite');

  let totalSynced = 0;
  let totalSkipped = 0;
  let totalErrors = 0;
  let currentAccessToken = config.xyzAccessToken;

  try {
    if (config.xyzRefreshToken) {
      progressText.textContent = '正在刷新 Access Token...';
      const newToken = await window.XyzBatchAPI.refreshXyzToken(config.xyzRefreshToken, config.xyzDeviceId);
      if (newToken) {
        currentAccessToken = newToken;
        await chrome.storage.sync.set({ xyzAccessToken: newToken });
        console.log('[XyzBatchSync] Access token refreshed and saved');
      } else if (!currentAccessToken) {
        throw new Error('无法获取 Access Token，请检查 Refresh Token 是否有效');
      }
    }

    if (!currentAccessToken) {
      throw new Error('请先配置小宇宙 Token');
    }

    for (const type of types) {
      if (!xyzBatchSyncRunning) break;

      const result = await window.XyzBatchAPI.batchSyncXyzToNotion(
        currentAccessToken,
        type,
        { notionToken: config.notionToken, databaseId: config.podcastDatabaseId, fieldMapping: config.podcastFieldMapping },
        (progress) => {
          const typeLabel = window.XyzBatchAPI.XYZ_TYPE_MAP[type];
          if (progress.phase === 'fetching') {
            progressText.textContent = `正在获取${typeLabel}...`;
            progressCount.textContent = progress.fetched ? `已获取 ${progress.fetched} 条` : '';
            progressBar.style.width = '0%';
          } else if (progress.phase === 'fetching-episodes') {
            progressText.textContent = `获取单集: ${progress.podcastName || ''}`;
            progressCount.textContent = `${progress.current}/${progress.podcastCount} 播客`;
            progressBar.style.width = '0%';
          } else if (progress.phase === 'syncing') {
            const percent = progress.total > 0 ? Math.round((progress.synced / progress.total) * 100) : 0;
            progressText.textContent = `正在同步: ${progress.current || ''}`;
            const skippedText = progress.skipped ? ` (跳过 ${progress.skipped})` : '';
            progressCount.textContent = `${progress.synced}/${progress.total}${skippedText}`;
            progressBar.style.width = `${percent}%`;
          }
        },
        async (data, itemType) => {
          if (!xyzBatchSyncRunning) throw new Error('用户取消');
          const enableStt = (type === 'favorite');
          const skipExisting = (type === 'subscription' || type === 'history');
          return await syncXyzBatchItemToNotion(data, itemType, config, enableStt, (sttProgress) => {
            progressText.textContent = sttProgress;
          }, skipExisting);
        },
        config.xyzRefreshToken,
        config.xyzDeviceId
      );

      if (result.newAccessToken) {
        currentAccessToken = result.newAccessToken;
        await chrome.storage.sync.set({ xyzAccessToken: result.newAccessToken });
        console.log('[XyzBatchSync] Access token refreshed and saved');
      }

      totalSynced += result.synced;
      totalSkipped += (result.skipped || 0);
      totalErrors += result.errors;

      if (result.cancelled) {
        break;
      }
    }

    if (!xyzBatchSyncRunning) {
      progressText.textContent = '已停止';
      const skippedText = totalSkipped ? `，跳过 ${totalSkipped} 条` : '';
      progressCount.textContent = `已同步 ${totalSynced} 条${skippedText}`;
    } else {
      progressText.textContent = '同步完成！';
      const skippedText = totalSkipped ? `，跳过 ${totalSkipped} 条` : '';
      progressCount.textContent = `成功 ${totalSynced} 条${skippedText}，失败 ${totalErrors} 条`;
      progressBar.style.width = '100%';
      showToast(`批量同步完成！成功 ${totalSynced} 条`, 'success');
    }

  } catch (error) {
    if (error.message !== '用户取消') {
      console.error('[XyzBatchSync] Error:', error);
      showToast('批量同步失败: ' + error.message, 'error');
      progressText.textContent = '同步失败';
      progressCount.textContent = error.message;
    }
  } finally {
    xyzBatchSyncRunning = false;
    xyzBatchSyncAbortController = null;
    startBtn.classList.remove('hidden');
    stopBtn.classList.add('hidden');
  }
}

function stopXyzBatchSync() {
  xyzBatchSyncRunning = false;
  if (xyzBatchSyncAbortController) {
    xyzBatchSyncAbortController.abort();
  }

  const progressText = document.getElementById('xyz-batch-sync-text');
  if (progressText) progressText.textContent = '已停止';
  showToast('批量同步已停止', 'warning');
}

async function syncXyzBatchItemToNotion(data, type, config, enableStt = false, onSttProgress = null, skipExisting = false) {
  const fieldMapping = config.podcastFieldMapping || {};
  
  const titleFieldConfig = fieldMapping['标题'];
  const titleFieldName = titleFieldConfig && titleFieldConfig.name ? titleFieldConfig.name : '标题';
  const existingPage = await findNotionPageByTitle(config.notionToken, config.podcastDatabaseId, data.title, titleFieldName);

  if (existingPage && skipExisting) {
    console.log('[XyzBatchSync] Skipping existing:', data.title);
    return { skipped: true };
  }

  let properties = buildXyzBatchNotionProperties(data, fieldMapping, type);
  let transcriptText = '';
  let formattedTranscript = '';
  let transcriptBlocks = null;

  const aiConfig = config.aiProvider && config.aiApiKey ? (() => {
    const preset = window.AIAnalyzer?.AI_PROVIDER_PRESETS?.[config.aiProvider] || {};
    return {
      apiKey: config.aiApiKey,
      model: config.aiModel || preset.defaultModel,
      endpoint: config.aiEndpoint || preset.endpoint,
      apiType: preset.apiType || 'openai'
    };
  })() : null;

  if (enableStt && data.type === 'episode' && config.sttEnabled && data.audioUrl) {
    const sttConfig = buildSttConfig(config);
    if (!sttConfig) {
      console.warn('[XyzBatchSync] STT enabled but no valid config');
    } else {
      if (!xyzBatchSyncRunning) throw new Error('用户取消');
      try {
        if (onSttProgress) onSttProgress(`语音转文字: ${data.title.slice(0, 20)}...`);
        transcriptText = await transcribePodcastAudio(data.audioUrl, sttConfig, onSttProgress);
      
        if (transcriptText && aiConfig) {
          if (!xyzBatchSyncRunning) throw new Error('用户取消');
          formattedTranscript = await formatTranscriptWithAI(transcriptText, {
            title: data.title,
            podcastName: data.podcastName,
            host: data.author
          }, aiConfig, onSttProgress);
        } else {
          formattedTranscript = transcriptText;
        }
        
        if (formattedTranscript) {
          transcriptBlocks = buildTranscriptBlocks(formattedTranscript, data.title);
        }
      } catch (sttError) {
        if (sttError.message === '用户取消') throw sttError;
        console.warn('[XyzBatchSync] STT failed:', sttError);
      }
    }
  }

  if (!xyzBatchSyncRunning) throw new Error('用户取消');

  if (data.type === 'episode' && aiConfig && window.AIAnalyzer) {
    try {
      if (onSttProgress) onSttProgress(`AI 分析: ${data.title.slice(0, 20)}...`);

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

      const aiResult = await window.AIAnalyzer.analyzePodcast({
        title: data.title,
        podcastName: data.podcastName,
        host: data.author,
        guests: data.guests,
        duration: data.duration,
        summary: data.description,
        transcript: transcriptText
      }, aiConfig, customFields);

      console.log('[XyzBatchSync] AI analysis result:', aiResult);

      if (aiResult.extractedGuests && aiResult.extractedGuests.length > 0 && !data.guests) {
        const guestFieldConfig = fieldMapping['嘉宾'];
        if (guestFieldConfig && guestFieldConfig.name) {
          const guestsText = aiResult.extractedGuests.join(', ');
          properties[guestFieldConfig.name] = { rich_text: [{ text: { content: guestsText.slice(0, 2000) } }] };
          console.log('[XyzBatchSync] Using AI-extracted guests:', guestsText);
        }
      }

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
      console.log('[XyzBatchSync] AI props for Notion:', aiProps);
      properties = { ...properties, ...aiProps };
    } catch (aiError) {
      if (aiError.message === '用户取消') throw aiError;
      console.warn('[XyzBatchSync] AI analysis failed:', aiError);
    }
  }

  if (!xyzBatchSyncRunning) throw new Error('用户取消');

  if (existingPage) {
    await updateNotionPage(config.notionToken, existingPage.id, properties);
    if (transcriptBlocks && transcriptBlocks.length > 0) {
      await appendNotionBlocks(config.notionToken, existingPage.id, transcriptBlocks);
    }
    return { skipped: false };
  } else {
    await createNotionPage(config.notionToken, config.podcastDatabaseId, properties, data.cover, transcriptBlocks);
    return { skipped: false };
  }
}

function buildXyzBatchNotionProperties(data, mapping, syncType) {
  const props = {};

  const defaultMapping = {
    '标题': { name: '标题', type: 'title' },
    '播客名称': { name: '播客名称', type: 'text' },
    '主播': { name: '主播', type: 'text' },
    '嘉宾': { name: '嘉宾', type: 'text' },
    '发布时间': { name: '发布时间', type: 'date' },
    '时长': { name: '时长', type: 'number' },
    '简介': { name: '简介', type: 'text' },
    '封面': { name: '封面', type: 'files' },
    '入库日期': { name: '入库日期', type: 'date' },
    '链接': { name: '链接', type: 'url' },
    '播放量': { name: '播放量', type: 'number' },
    '评论数': { name: '评论数', type: 'number' },
    '点赞数': { name: '点赞数', type: 'number' },
    '评分': { name: '评分', type: 'select' },
    '状态': { name: '状态', type: 'status' },
    '收听日期': { name: '收听日期', type: 'date' }
  };

  const effectiveMapping = { ...defaultMapping };
  for (const [key, config] of Object.entries(mapping || {})) {
    if (config && config.name) {
      effectiveMapping[key] = config;
    }
  }

  const getStatusByType = (type) => {
    switch (type) {
      case 'subscription': return '想听';
      case 'history': return '已听';
      case 'favorite': return '收藏';
      default: return '';
    }
  };

  const nowDate = new Date().toISOString().split('T')[0];
  const pubDate = data.pubDate ? new Date(data.pubDate).toISOString().split('T')[0] : '';
  const playedDate = data.playedAt ? new Date(data.playedAt).toISOString().split('T')[0] : nowDate;

  for (const [internalField, config] of Object.entries(effectiveMapping)) {
    if (!config || !config.name) continue;

    let value;
    switch (internalField) {
      case '标题':
        value = data.title;
        break;
      case '播客名称':
        value = data.podcastName || data.title;
        break;
      case '主播':
        value = data.author;
        break;
      case '嘉宾':
        value = data.guests;
        break;
      case '发布时间':
        value = pubDate;
        break;
      case '时长':
        if (effectiveMapping['时长']?.type === 'number') {
          value = Math.round((data.duration || 0) / 60);
        } else {
          value = window.XyzBatchAPI?.formatXyzDuration?.(data.duration || 0) || '';
        }
        break;
      case '简介':
        value = data.description;
        break;
      case '封面':
        value = data.cover;
        break;
      case '入库日期':
        value = nowDate;
        break;
      case '链接':
        value = data.url;
        break;
      case '播放量':
        value = data.playCount;
        break;
      case '评论数':
        value = data.commentCount;
        break;
      case '点赞数':
        value = data.likeCount;
        break;
      case '评分':
        value = data.rating;
        break;
      case '状态':
        value = getStatusByType(syncType);
        break;
      case '收听日期':
        value = (syncType === 'history' || syncType === 'favorite') ? playedDate : '';
        break;
      default:
        value = null;
    }

    if (value === undefined || value === null || value === '') continue;

    const prop = internalField === '标题'
      ? buildNotionProp(value, config.type || 'title', data.url)
      : buildNotionProp(value, config.type || 'text');

    if (prop) {
      props[config.name] = prop;
    }
  }

  return props;
}

document.addEventListener('DOMContentLoaded', () => {
  initXyzBatchSyncUI();

  const startBtn = document.getElementById('xyz-batch-sync-start');
  const stopBtn = document.getElementById('xyz-batch-sync-stop');

  if (startBtn) {
    startBtn.addEventListener('click', startXyzBatchSync);
  }

  if (stopBtn) {
    stopBtn.addEventListener('click', stopXyzBatchSync);
  }

  chrome.storage.onChanged.addListener((changes) => {
    if (changes.xyzAccessToken || changes.xyzRefreshToken || changes.xyzDeviceId) {
      initXyzBatchSyncUI();
    }
  });
});
