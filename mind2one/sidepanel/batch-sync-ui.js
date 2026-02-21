let batchSyncRunning = false;
let batchSyncAbortController = null;

async function initBatchSyncUI() {
  const config = await chrome.storage.sync.get(['doubanAuthToken', 'doubanBatchUsername']);
  const statusBadge = document.getElementById('batch-sync-status');
  const notConfigured = document.getElementById('batch-sync-not-configured');
  const controls = document.getElementById('batch-sync-controls');

  if (config.doubanAuthToken && config.doubanBatchUsername) {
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

async function startBatchSync() {
  if (batchSyncRunning) return;

  const config = await chrome.storage.sync.get([
    'doubanAuthToken', 'doubanBatchUsername',
    'notionToken', 'movieDatabaseId', 'bookDatabaseId',
    'movieFieldMapping', 'bookFieldMapping',
    'aiProvider', 'aiApiKey', 'aiModel', 'aiEndpoint', 'aiFieldMapping', 'bookPreference'
  ]);

  if (!config.doubanAuthToken || !config.doubanBatchUsername) {
    showToast('请先配置豆瓣 AUTH_TOKEN 和用户名', 'error');
    return;
  }

  if (!config.notionToken) {
    showToast('请先配置 Notion Token', 'error');
    return;
  }

  const syncMovie = document.getElementById('batch-sync-movie').checked;
  const syncBook = document.getElementById('batch-sync-book').checked;
  const fixMissingIcon = Boolean(document.getElementById('batch-sync-fix-icon')?.checked);
  const fastMode = Boolean(document.getElementById('batch-sync-fast-mode')?.checked);
  const skipExisting = Boolean(document.getElementById('batch-sync-skip-existing')?.checked);

  if (!syncMovie && !syncBook) {
    showToast('请至少选择一种同步类型', 'error');
    return;
  }

  if (syncMovie && !config.movieDatabaseId) {
    showToast('请先配置电影数据库 ID', 'error');
    return;
  }

  if (syncBook && !config.bookDatabaseId) {
    showToast('请先配置图书数据库 ID', 'error');
    return;
  }

  batchSyncRunning = true;
  batchSyncAbortController = new AbortController();

  const startBtn = document.getElementById('batch-sync-start');
  const stopBtn = document.getElementById('batch-sync-stop');
  const progressArea = document.getElementById('batch-sync-progress');
  const progressText = document.getElementById('batch-sync-text');
  const progressCount = document.getElementById('batch-sync-count');
  const progressBar = document.getElementById('batch-sync-bar');

  startBtn.classList.add('hidden');
  stopBtn.classList.remove('hidden');
  progressArea.classList.remove('hidden');

  const types = [];
  if (syncMovie) types.push('movie');
  if (syncBook) types.push('book');

  let totalSynced = 0;
  let totalErrors = 0;

  try {
    for (const type of types) {
      if (!batchSyncRunning) break;

      const databaseId = type === 'movie' ? config.movieDatabaseId : config.bookDatabaseId;
      const fieldMapping = type === 'movie' ? config.movieFieldMapping : config.bookFieldMapping;

      const urlFieldName = fieldMapping?.['豆瓣链接']?.name || '豆瓣链接';
      const titleFieldName = fieldMapping?.[type === 'movie' ? '电影名' : '书名']?.name || (type === 'movie' ? '电影名' : '书名');

      progressText.textContent = `正在扫描 Notion（用于去重）：${type === 'movie' ? '电影' : '图书'}...`;
      progressCount.textContent = '';
      progressBar.style.width = '0%';

      const existingIndex = await buildExistingIndex(config.notionToken, databaseId, {
        urlFieldName,
        titleFieldName
      }, (p) => {
        progressCount.textContent = `已扫描 ${p.scanned} 条`;
      });

      const result = await window.DoubanBatchAPI.batchSyncToNotion(
        config.doubanAuthToken,
        config.doubanBatchUsername,
        type,
        { notionToken: config.notionToken, databaseId, fieldMapping },
        (progress) => {
          if (progress.phase === 'fetching') {
            progressText.textContent = `正在获取${type === 'movie' ? '电影' : '图书'}（${progress.status}）...`;
            progressCount.textContent = progress.fetched ? `已获取 ${progress.fetched} 条` : '';
            progressBar.style.width = '0%';
          } else if (progress.phase === 'syncing') {
            const percent = progress.total > 0 ? Math.round((progress.synced / progress.total) * 100) : 0;
            progressText.textContent = `正在同步: ${progress.current || ''}`;
            progressCount.textContent = `${progress.synced}/${progress.total}`;
            progressBar.style.width = `${percent}%`;
          }
        },
        async (data, itemType) => {
          if (!batchSyncRunning) throw new Error('用户取消');
          await syncItemToNotion(data, itemType, config, fixMissingIcon, fastMode, skipExisting, existingIndex, {
            urlFieldName,
            titleFieldName
          });
        }
      );

      totalSynced += result.synced;
      totalErrors += result.errors;
    }

    progressText.textContent = '同步完成！';
    progressCount.textContent = `成功 ${totalSynced} 条，失败 ${totalErrors} 条`;
    progressBar.style.width = '100%';
    showToast(`批量同步完成！成功 ${totalSynced} 条`, 'success');

  } catch (error) {
    if (error.message !== '用户取消') {
      console.error('[BatchSync] Error:', error);
      showToast('批量同步失败: ' + error.message, 'error');
      progressText.textContent = '同步失败';
      progressCount.textContent = error.message;
    }
  } finally {
    batchSyncRunning = false;
    batchSyncAbortController = null;
    startBtn.classList.remove('hidden');
    stopBtn.classList.add('hidden');
  }
}

function stopBatchSync() {
  batchSyncRunning = false;
  if (batchSyncAbortController) {
    batchSyncAbortController.abort();
  }
  
  const progressText = document.getElementById('batch-sync-text');
  progressText.textContent = '已停止';
  showToast('批量同步已停止', 'warning');
}

async function syncItemToNotion(data, type, config, fixMissingIcon, fastMode, skipExisting, existingIndex, indexFields) {
  const databaseId = type === 'movie' ? config.movieDatabaseId : config.bookDatabaseId;
  const fieldMapping = type === 'movie' ? (config.movieFieldMapping || {}) : (config.bookFieldMapping || {});

  const existing = data.url ? existingIndex.byUrl.get(data.url) : null;
  const existingByTitle = existing || (data.title ? existingIndex.byTitle.get(data.title) : null);
  const existingPage = existingByTitle ? { id: existingByTitle.id, icon: existingByTitle.hasIcon ? { type: 'external' } : null } : null;

  if (skipExisting && existingPage) {
    return;
  }

  let properties = buildNotionProperties(data, type, fieldMapping);

  if (!fastMode && type === 'book') {
    try {
      const readingLinkMapping = config.aiFieldMapping?.['阅读链接'];
      const sourceMapping = config.aiFieldMapping?.['书籍来源'];
      const hasAnyTarget = Boolean(readingLinkMapping?.name || sourceMapping?.name);

      if (hasAnyTarget) {
        const readingSource = await searchReadingSourceBatch(data.title, data.author);
        if (readingSource.url) {
          if (readingLinkMapping?.name) {
            properties[readingLinkMapping.name] = { url: readingSource.url };
          }
          if (sourceMapping?.name) {
            properties[sourceMapping.name] = { select: { name: readingSource.source } };
          }
        } else {
          if (sourceMapping?.name) {
            properties[sourceMapping.name] = { select: { name: readingSource.source } };
          }
        }
      }
    } catch (e) {
      console.warn('[BatchSync] Search reading link failed:', e);
    }
  }

  if (!fastMode && type === 'book' && config.aiProvider && config.aiApiKey && window.AIAnalyzer) {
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
      console.warn('[BatchSync] AI analysis failed:', aiError);
    }
  }

  if (existingPage) {
    const shouldSetIcon = Boolean(fixMissingIcon && !existingByTitle?.hasIcon && data.cover);
    await updateNotionPage(config.notionToken, existingPage.id, properties, shouldSetIcon ? data.cover : null);

    if (data.url) {
      existingIndex.byUrl.set(data.url, { id: existingPage.id, hasIcon: existingByTitle?.hasIcon || shouldSetIcon });
    }
    if (data.title) {
      existingIndex.byTitle.set(data.title, { id: existingPage.id, hasIcon: existingByTitle?.hasIcon || shouldSetIcon });
    }
  } else {
    const created = await createNotionPage(config.notionToken, databaseId, properties, data.cover);
    const pageId = created?.id;
    if (pageId) {
      if (data.url) {
        existingIndex.byUrl.set(data.url, { id: pageId, hasIcon: Boolean(data.cover) });
      }
      if (data.title) {
        existingIndex.byTitle.set(data.title, { id: pageId, hasIcon: Boolean(data.cover) });
      }
    }
  }
}

async function searchReadingSourceBatch(title, author) {
  if (!title) return null;

  try {
    const wereadResponse = await chrome.runtime.sendMessage({
      type: MSG.WEREAD_SEARCH,
      data: { title, author: author || '' }
    });

    if (wereadResponse && wereadResponse.success && wereadResponse.data) {
      return { url: wereadResponse.data, source: '微信读书' };
    }
  } catch (e) {
    // WeRead search failed - fallback to paper book
  }

  return { url: null, source: '纸质书' };
}

async function buildExistingIndex(token, databaseId, { urlFieldName, titleFieldName }, onProgress) {
  const byUrl = new Map();
  const byTitle = new Map();

  let cursor = undefined;
  let hasMore = true;
  let scanned = 0;

  while (hasMore) {
    const body = { page_size: 100 };
    if (cursor) body.start_cursor = cursor;

    const response = await notionFetchWithRetry(`https://api.notion.com/v1/databases/${databaseId}/query`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });

    const data = await response.json();
    const results = data.results || [];

    for (const page of results) {
      scanned += 1;

      const icon = page.icon;
      const hasIcon = Boolean(icon);

      const props = page.properties || {};
      const urlProp = props[urlFieldName];
      const url = urlProp && urlProp.type === 'url' ? urlProp.url : urlProp?.url;
      if (url && !byUrl.has(url)) {
        byUrl.set(url, { id: page.id, hasIcon });
      }

      const titleProp = props[titleFieldName];
      const plainTitle = titleProp && titleProp.type === 'title'
        ? (titleProp.title?.[0]?.plain_text || '')
        : '';
      if (plainTitle && !byTitle.has(plainTitle)) {
        byTitle.set(plainTitle, { id: page.id, hasIcon });
      }
    }

    cursor = data.next_cursor;
    hasMore = Boolean(data.has_more);

    if (onProgress) onProgress({ scanned });
  }

  return { byUrl, byTitle };
}

function buildNotionProperties(data, type, mapping) {
  const props = {};
  const titleInternalField = type === 'movie' ? '电影名' : '书名';

  let dataMap;
  if (type === 'movie') {
    dataMap = {
      '电影名': data.title,
      '豆瓣链接': data.url,
      '导演': data.director,
      '演员': data.actors,
      '类型': data.genres,
      '豆瓣评分': data.doubanRating,
      '简介': data.summary,
      'IMDB': data.imdb,
      '封面': data.cover,
      '入库日期': data.date,
      '评分': data.rating,
      '短评': data.comment
    };
  } else {
    dataMap = {
      '书名': data.title,
      '豆瓣链接': data.url,
      '作者': data.author,
      '出版社': data.publisher,
      '出版年': data.pubDate,
      '页数': data.pages ? parseInt(data.pages, 10) : null,
      '定价': data.price,
      'ISBN': data.isbn,
      '装帧': data.binding,
      '副标题': data.subtitle,
      '原作名': data.originalTitle,
      '译者': data.translator,
      '豆瓣评分': data.doubanRating,
      '简介': data.summary,
      '分类': data.tags,
      '封面': data.cover,
      '入库日期': data.date,
      '短评': data.comment
    };
  }

  for (const [internalField, config] of Object.entries(mapping || {})) {
    if (!config || !config.name) continue;

    const value = dataMap[internalField];
    if (value === undefined || value === null || value === '') continue;

    const prop = internalField === titleInternalField
      ? buildNotionProp(value, config.type || 'title', data.url)
      : buildNotionProp(value, config.type || 'text');

    if (prop) {
      props[config.name] = prop;
    }
  }

  return props;
}

document.addEventListener('DOMContentLoaded', () => {
  initBatchSyncUI();

  const startBtn = document.getElementById('batch-sync-start');
  const stopBtn = document.getElementById('batch-sync-stop');

  if (startBtn) {
    startBtn.addEventListener('click', startBatchSync);
  }

  if (stopBtn) {
    stopBtn.addEventListener('click', stopBatchSync);
  }

  const aiFillBtn = document.getElementById('batch-ai-fill');
  const aiFillModal = document.getElementById('ai-fill-modal');
  const aiFillClose = document.getElementById('ai-fill-close');
  const aiFillStart = document.getElementById('ai-fill-start');
  const aiFillStop = document.getElementById('ai-fill-stop');

  if (aiFillBtn) {
    aiFillBtn.addEventListener('click', () => {
      aiFillModal?.classList.remove('hidden');
    });
  }

  if (aiFillClose) {
    aiFillClose.addEventListener('click', () => {
      aiFillModal?.classList.add('hidden');
    });
  }

  if (aiFillStart) {
    aiFillStart.addEventListener('click', startAiFill);
  }

  if (aiFillStop) {
    aiFillStop.addEventListener('click', stopAiFill);
  }

  chrome.storage.onChanged.addListener((changes) => {
    if (changes.doubanAuthToken || changes.doubanBatchUsername) {
      initBatchSyncUI();
    }
  });
});

let aiFillRunning = false;

async function startAiFill() {
  if (aiFillRunning) return;

  const config = await chrome.storage.sync.get([
    'notionToken', 'bookDatabaseId', 'movieDatabaseId',
    'bookFieldMapping', 'movieFieldMapping',
    'aiProvider', 'aiApiKey', 'aiModel', 'aiEndpoint', 'aiFieldMapping', 'bookPreference'
  ]);

  if (!config.notionToken) {
    showToast('请先配置 Notion Token', 'error');
    return;
  }

  if (!config.aiProvider || !config.aiApiKey) {
    showToast('请先配置 AI 服务', 'error');
    return;
  }

  const type = document.getElementById('ai-fill-type').value;
  const checkField = document.getElementById('ai-fill-check-field').value.trim();
  const databaseId = type === 'movie' ? config.movieDatabaseId : config.bookDatabaseId;
  const fieldMapping = type === 'movie' ? config.movieFieldMapping : config.bookFieldMapping;

  if (!databaseId) {
    showToast(`请先配置${type === 'movie' ? '电影' : '图书'}数据库 ID`, 'error');
    return;
  }

  aiFillRunning = true;

  const startBtn = document.getElementById('ai-fill-start');
  const stopBtn = document.getElementById('ai-fill-stop');
  const progressArea = document.getElementById('ai-fill-progress');
  const progressText = document.getElementById('ai-fill-text');
  const progressCount = document.getElementById('ai-fill-count');
  const progressBar = document.getElementById('ai-fill-bar');

  startBtn.classList.add('hidden');
  stopBtn.classList.remove('hidden');
  progressArea.classList.remove('hidden');

  try {
    progressText.textContent = '扫描数据库...';
    progressCount.textContent = '';
    progressBar.style.width = '0%';

    const titleFieldName = fieldMapping?.[type === 'movie' ? '电影名' : '书名']?.name || (type === 'movie' ? '电影名' : '书名');
    const aiCheckFieldName = checkField || config.aiFieldMapping?.['AI标签']?.name || 'AI标签';

    const pagesToFill = await scanPagesNeedingAi(config.notionToken, databaseId, titleFieldName, aiCheckFieldName, (p) => {
      progressCount.textContent = `已扫描 ${p.scanned} 条，待补全 ${p.needFill} 条`;
    });

    if (pagesToFill.length === 0) {
      progressText.textContent = '没有需要补全的条目';
      showToast('所有条目已有 AI 字段', 'success');
      return;
    }

    progressText.textContent = `开始补全 ${pagesToFill.length} 条...`;
    let filled = 0;
    let errors = 0;

    for (const page of pagesToFill) {
      if (!aiFillRunning) break;

      try {
        progressText.textContent = `AI 分析: ${page.title}`;

        const aiProps = await analyzeAndBuildAiProps(page, type, config);

        if (Object.keys(aiProps).length > 0) {
          await updateNotionPage(config.notionToken, page.id, aiProps, null);
        }

        filled++;
        const percent = Math.round((filled / pagesToFill.length) * 100);
        progressCount.textContent = `${filled}/${pagesToFill.length}`;
        progressBar.style.width = `${percent}%`;

      } catch (e) {
        console.warn('[AiFill] Error:', e);
        errors++;
      }
    }

    progressText.textContent = '补全完成！';
    progressCount.textContent = `成功 ${filled} 条，失败 ${errors} 条`;
    progressBar.style.width = '100%';
    showToast(`AI 补全完成！成功 ${filled} 条`, 'success');

  } catch (error) {
    console.error('[AiFill] Error:', error);
    showToast('AI 补全失败: ' + error.message, 'error');
    progressText.textContent = '补全失败';
  } finally {
    aiFillRunning = false;
    startBtn.classList.remove('hidden');
    stopBtn.classList.add('hidden');
  }
}

function stopAiFill() {
  aiFillRunning = false;
  const progressText = document.getElementById('ai-fill-text');
  if (progressText) progressText.textContent = '已停止';
  showToast('AI 补全已停止', 'warning');
}

async function scanPagesNeedingAi(token, databaseId, titleFieldName, aiCheckFieldName, onProgress) {
  const pagesToFill = [];
  let cursor = undefined;
  let hasMore = true;
  let scanned = 0;

  while (hasMore) {
    const body = { page_size: 100 };
    if (cursor) body.start_cursor = cursor;

    const response = await notionFetchWithRetry(`https://api.notion.com/v1/databases/${databaseId}/query`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });

    const data = await response.json();
    const results = data.results || [];

    for (const page of results) {
      scanned++;
      const props = page.properties || {};

      const titleProp = props[titleFieldName];
      const title = titleProp?.title?.[0]?.plain_text || '';

      const authorProp = props['作者'] || props['导演'];
      const author = authorProp?.rich_text?.[0]?.plain_text || '';

      const summaryProp = props['简介'];
      const summary = summaryProp?.rich_text?.[0]?.plain_text || '';

      const aiCheckProp = props[aiCheckFieldName];
      const hasAiField = aiCheckProp && (
        (aiCheckProp.type === 'multi_select' && aiCheckProp.multi_select?.length > 0) ||
        (aiCheckProp.type === 'select' && aiCheckProp.select) ||
        (aiCheckProp.type === 'rich_text' && aiCheckProp.rich_text?.length > 0) ||
        (aiCheckProp.type === 'number' && aiCheckProp.number !== null)
      );

      if (title && !hasAiField) {
        pagesToFill.push({ id: page.id, title, author, summary });
      }

      if (onProgress) {
        onProgress({ scanned, needFill: pagesToFill.length });
      }
    }

    cursor = data.next_cursor;
    hasMore = Boolean(data.has_more);
  }

  return pagesToFill;
}

async function analyzeAndBuildAiProps(page, type, config) {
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
    title: page.title,
    author: page.author,
    summary: page.summary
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

  return window.AIAnalyzer.aiResultToNotionProperties(aiResult, aiFieldMapping);
}
