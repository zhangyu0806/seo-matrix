async function loadSavedPreferences() {
  const config = await chrome.storage.sync.get(['bookPreference', 'moviePreference', 'doubanUsername']);
  
  if (config.doubanUsername) {
    document.getElementById('douban-username').value = config.doubanUsername;
  }
  
  if (config.bookPreference) {
    document.getElementById('saved-book-pref').textContent = config.bookPreference;
  }
  
  if (config.moviePreference) {
    document.getElementById('saved-movie-pref').textContent = config.moviePreference;
  }
}

async function analyzePreference(type) {
  const btn = document.getElementById('analyze-' + type + '-pref');
  const resultDiv = document.getElementById(type + '-pref-result');
  const textarea = document.getElementById(type + '-preference');
  
  const username = document.getElementById('douban-username').value.trim();
  if (!username) {
    showToast('请先输入豆瓣用户名', 'error');
    return;
  }
  
  await chrome.storage.sync.set({ doubanUsername: username });
  
  const config = await chrome.storage.sync.get(['aiProvider', 'aiApiKey', 'aiModel', 'aiEndpoint']);
  if (!config.aiProvider || !config.aiApiKey) {
    showToast('请先配置 AI 服务', 'error');
    return;
  }
  
  btn.disabled = true;
  btn.textContent = '获取数据中...';
  
  try {
    const history = await fetchDoubanHistory(username, type);
    
    if (history.length === 0) {
      showToast('未找到' + (type === 'book' ? '阅读' : '观影') + '记录', 'error');
      return;
    }
    
    btn.textContent = 'AI 分析中...';
    
    const preference = await analyzeWithAI(history, type, config);
    
    textarea.value = preference;
    resultDiv.classList.remove('hidden');
    showToast('分析完成！', 'success');
    
  } catch (error) {
    console.error('Analyze error:', error);
    showToast('分析失败: ' + error.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '分析' + (type === 'book' ? '阅读' : '观影') + '偏好';
  }
}

async function fetchDoubanHistory(username, type) {
  const baseUrl = type === 'book' 
    ? 'https://book.douban.com/people/' + username + '/collect'
    : 'https://movie.douban.com/people/' + username + '/collect';
  
  const response = await chrome.runtime.sendMessage({
    type: 'FETCH_HTML',
    data: { url: baseUrl }
  });
  
  if (!response.success) {
    throw new Error('无法获取豆瓣数据，请检查用户名是否正确');
  }
  
  const parser = new DOMParser();
  const doc = parser.parseFromString(response.data, 'text/html');
  
  const items = [];
  const selector = type === 'book' ? '.subject-item' : '.item';
  
  doc.querySelectorAll(selector).forEach(function(item) {
    const titleEl = item.querySelector('a[title]') || item.querySelector('.title a');
    const ratingEl = item.querySelector('[class*="rating"]');
    const tagsEl = item.querySelector('.tags') || item.querySelector('.intro');
    
    if (titleEl) {
      const title = titleEl.getAttribute('title') || titleEl.textContent.trim();
      let rating = '';
      
      if (ratingEl) {
        const ratingClass = ratingEl.className;
        const match = ratingClass.match(/rating(\d)/);
        if (match) {
          rating = match[1] + '星';
        }
      }
      
      const tags = tagsEl ? tagsEl.textContent.trim() : '';
      
      items.push({ title: title, rating: rating, tags: tags });
    }
  });
  
  return items.slice(0, 30);
}

async function analyzeWithAI(history, type, config) {
  const preset = window.AIAnalyzer?.AI_PROVIDER_PRESETS[config.aiProvider] || {};
  const apiType = preset.apiType || 'openai';

  const historyText = history.map(function(item) {
    let text = item.title;
    if (item.rating) text += ' (' + item.rating + ')';
    if (item.tags) text += ' [' + item.tags + ']';
    return text;
  }).join('\n');

  const prompt = type === 'book'
    ? '以下是一个用户的阅读记录（书名、评分、标签）：\n\n' + historyText + '\n\n请分析这个用户的阅读偏好，用2-3句话总结：\n1. 喜欢什么类型/主题的书\n2. 不喜欢或较少涉及什么类型\n3. 阅读深度偏好（通俗/专业）\n\n只返回总结，不要其他内容。'
    : '以下是一个用户的观影记录（片名、评分、标签）：\n\n' + historyText + '\n\n请分析这个用户的观影偏好，用2-3句话总结：\n1. 喜欢什么类型/风格的电影\n2. 不喜欢或较少涉及什么类型\n3. 偏好的电影特点（商业片/文艺片、国产/外国等）\n\n只返回总结，不要其他内容。';

  let response;

  if (apiType === 'gemini') {
    const endpoint = (config.aiEndpoint || preset.endpoint).replace('{model}', config.aiModel || preset.defaultModel);
    const url = endpoint + '?key=' + config.aiApiKey;

    response = await chrome.runtime.sendMessage({
      type: 'API_REQUEST',
      data: {
        url: url,
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: {
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.5, maxOutputTokens: 4096 }
        }
      }
    });

    if (!response.success) throw new Error(response.error || 'Gemini API 调用失败');
    if (response.data?.error) throw new Error(response.data.error.message || 'Gemini API 错误');

    const candidates = response.data?.candidates;
    if (!candidates || candidates.length === 0) throw new Error('Gemini 返回无效');

    const parts = candidates[0]?.content?.parts;
    if (!parts || parts.length === 0) throw new Error('Gemini 返回内容为空');

    return parts[0].text;

  } else if (apiType === 'anthropic') {
    response = await chrome.runtime.sendMessage({
      type: 'API_REQUEST',
      data: {
        url: config.aiEndpoint || preset.endpoint,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': config.aiApiKey,
          'anthropic-version': '2023-06-01'
        },
        body: {
          model: config.aiModel || preset.defaultModel,
          max_tokens: 500,
          messages: [{ role: 'user', content: prompt }]
        }
      }
    });

    if (!response.success) throw new Error(response.error || 'Claude API 调用失败');

    const content = response.data?.content;
    if (!content || content.length === 0) throw new Error('Claude 返回内容为空');

    return content[0].text || '';

  } else {
    response = await chrome.runtime.sendMessage({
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
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.5,
          max_tokens: 500
        }
      }
    });

    if (!response.success) throw new Error(response.error || 'AI 调用失败');

    const choices = response.data?.choices;
    if (!choices || choices.length === 0) throw new Error('API 返回无效');

    const choice = choices[0];
    return choice.message?.content || choice.message?.reasoning_content || '';
  }
}

async function savePreference(type) {
  const textarea = document.getElementById(type + '-preference');
  const savedDiv = document.getElementById('saved-' + type + '-pref');
  const key = type === 'book' ? 'bookPreference' : 'moviePreference';
  
  const value = textarea.value.trim();
  if (!value) {
    showToast('偏好内容为空', 'error');
    return;
  }
  
  const obj = {};
  obj[key] = value;
  await chrome.storage.sync.set(obj);
  savedDiv.textContent = value;
  showToast('偏好已保存', 'success');
}

async function clearPreferences() {
  await chrome.storage.sync.remove(['bookPreference', 'moviePreference']);
  document.getElementById('saved-book-pref').textContent = '未设置';
  document.getElementById('saved-movie-pref').textContent = '未设置';
  showToast('偏好已清除', 'success');
}

document.addEventListener('DOMContentLoaded', function() {
  loadSavedPreferences();
  
  const analyzeBookBtn = document.getElementById('analyze-book-pref');
  if (analyzeBookBtn) analyzeBookBtn.addEventListener('click', function() { analyzePreference('book'); });
  
  const analyzeMovieBtn = document.getElementById('analyze-movie-pref');
  if (analyzeMovieBtn) analyzeMovieBtn.addEventListener('click', function() { analyzePreference('movie'); });
  
  const saveBookBtn = document.getElementById('save-book-pref');
  if (saveBookBtn) saveBookBtn.addEventListener('click', function() { savePreference('book'); });
  
  const saveMovieBtn = document.getElementById('save-movie-pref');
  if (saveMovieBtn) saveMovieBtn.addEventListener('click', function() { savePreference('movie'); });
  
  const clearBtn = document.getElementById('clear-prefs');
  if (clearBtn) clearBtn.addEventListener('click', clearPreferences);

  const generateHeatmapBtn = document.getElementById('generate-heatmap-url');
  if (generateHeatmapBtn) generateHeatmapBtn.addEventListener('click', generateHeatmapUrl);

  const copyHeatmapBtn = document.getElementById('copy-heatmap-url');
  if (copyHeatmapBtn) copyHeatmapBtn.addEventListener('click', copyHeatmapUrl);

  const heatmapTypeSelect = document.getElementById('heatmap-type');
  if (heatmapTypeSelect) {
    heatmapTypeSelect.addEventListener('change', updateHeatmapTitle);
    updateHeatmapTitle();
  }

  const heatmapYearInput = document.getElementById('heatmap-year');
  if (heatmapYearInput) {
    heatmapYearInput.value = new Date().getFullYear();
  }
});

function updateHeatmapTitle() {
  const type = document.getElementById('heatmap-type').value;
  const titleInput = document.getElementById('heatmap-title');
  const titles = { book: '我的阅读记录', movie: '我的观影记录', podcast: '我的播客记录' };
  if (!titleInput.value || Object.values(titles).includes(titleInput.value)) {
    titleInput.value = titles[type] || '我的记录';
  }
}

async function generateHeatmapUrl() {
  const btn = document.getElementById('generate-heatmap-url');
  btn.disabled = true;
  btn.textContent = '生成中...';

  try {
    const config = await chrome.storage.sync.get([
      'notionToken', 'bookDatabaseId', 'movieDatabaseId', 'podcastDatabaseId', 'workerUrl'
    ]);

    const type = document.getElementById('heatmap-type').value;
    const year = document.getElementById('heatmap-year').value;
    const title = document.getElementById('heatmap-title').value || '我的记录';
    const dateField = document.getElementById('heatmap-date-field').value || '入库日期';

    if (!config.notionToken) {
      showToast('请先配置 Notion Token', 'error');
      return;
    }

    let databaseId;
    if (type === 'book') databaseId = config.bookDatabaseId;
    else if (type === 'movie') databaseId = config.movieDatabaseId;
    else if (type === 'podcast') databaseId = config.podcastDatabaseId;

    if (!databaseId) {
      showToast('请先配置对应的数据库 ID', 'error');
      return;
    }

    const workerUrl = config.workerUrl || 'https://xyz-proxy.zhangyu0806.workers.dev';
    const params = new URLSearchParams({
      token: config.notionToken,
      db: databaseId,
      year: year,
      type: type,
      title: title,
      dateField: dateField
    });

    const heatmapUrl = `${workerUrl}/heatmap?${params.toString()}`;

    document.getElementById('heatmap-url').value = heatmapUrl;
    document.getElementById('heatmap-preview').src = heatmapUrl;
    document.getElementById('heatmap-result').classList.remove('hidden');

    showToast('热力图链接已生成', 'success');

  } catch (error) {
    showToast('生成失败: ' + error.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '🔗 生成热力图链接';
  }
}

function copyHeatmapUrl() {
  const urlInput = document.getElementById('heatmap-url');
  urlInput.select();
  document.execCommand('copy');
  showToast('链接已复制', 'success');
}
