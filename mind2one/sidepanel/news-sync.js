/**
 * 每日新闻同步 UI 模块
 */

// 初始化新闻模块
async function initNewsModule() {
  // 加载配置
  const config = await chrome.storage.sync.get([
    'tavilyApiKey', 'newsDatabaseId', 'newsLanguage', 'newsAutoSync', 'newsSyncTime'
  ]);

  if (config.tavilyApiKey) {
    document.getElementById('tavily-api-key').value = config.tavilyApiKey;
  }
  if (config.newsDatabaseId) {
    document.getElementById('news-database').value = config.newsDatabaseId;
  }
  if (config.newsLanguage) {
    document.getElementById('news-language').value = config.newsLanguage;
  }
  if (config.newsAutoSync) {
    document.getElementById('news-auto-sync').checked = true;
    document.getElementById('news-auto-sync-config').classList.remove('hidden');
  }
  if (config.newsSyncTime) {
    document.getElementById('news-sync-time').value = config.newsSyncTime;
  }

  // 绑定事件
  document.getElementById('save-news-config').addEventListener('click', saveNewsConfig);
  document.getElementById('test-tavily').addEventListener('click', testTavilyApi);
  document.getElementById('fetch-news-btn').addEventListener('click', fetchAndDisplayNews);
  document.getElementById('sync-news-btn').addEventListener('click', syncNewsToNotion);
  document.getElementById('toggle-tavily-key').addEventListener('click', () => togglePassword('tavily-api-key'));

  // 自动同步开关
  document.getElementById('news-auto-sync').addEventListener('change', (e) => {
    document.getElementById('news-auto-sync-config').classList.toggle('hidden', !e.target.checked);
  });

  // 加载上次同步状态
  loadLastSyncStatus();
}

// 保存新闻配置
async function saveNewsConfig() {
  const tavilyApiKey = document.getElementById('tavily-api-key').value.trim();
  const newsDatabaseId = extractDatabaseId(document.getElementById('news-database').value.trim());
  const newsLanguage = document.getElementById('news-language').value;
  const newsAutoSync = document.getElementById('news-auto-sync').checked;
  const newsSyncTime = document.getElementById('news-sync-time').value;

  await chrome.storage.sync.set({
    tavilyApiKey,
    newsDatabaseId,
    newsLanguage,
    newsAutoSync,
    newsSyncTime
  });

  // 设置或取消自动同步定时器
  await chrome.runtime.sendMessage({
    type: MSG.NEWS_SETUP_AUTO_SYNC,
    data: {
      enabled: newsAutoSync,
      time: newsSyncTime
    }
  });

  showToast('新闻配置已保存', 'success');
}

// 测试 Tavily API
async function testTavilyApi() {
  const apiKey = document.getElementById('tavily-api-key').value.trim();
  if (!apiKey) {
    showToast('请输入 Tavily API Key', 'error');
    return;
  }

  const btn = document.getElementById('test-tavily');
  btn.disabled = true;
  btn.textContent = '测试中...';

  try {
    const response = await chrome.runtime.sendMessage({
      type: MSG.TAVILY_TEST,
      data: { apiKey }
    });

    if (response.success) {
      showToast('Tavily API 连接成功', 'success');
    } else {
      throw new Error(response.error);
    }
  } catch (error) {
    showToast('连接失败: ' + error.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '🧪 测试';
  }
}

// 获取并显示新闻
async function fetchAndDisplayNews() {
  const config = await chrome.storage.sync.get(['tavilyApiKey', 'newsLanguage']);

  if (!config.tavilyApiKey) {
    showToast('请先配置 Tavily API Key', 'error');
    return;
  }

  const btn = document.getElementById('fetch-news-btn');
  const newsPreview = document.getElementById('news-preview');
  const newsList = document.getElementById('news-list');

  btn.disabled = true;
  btn.textContent = '获取中...';
  newsList.innerHTML = '<div class="loading">正在搜索最新新闻...</div>';
  newsPreview.classList.remove('hidden');

  try {
    const response = await chrome.runtime.sendMessage({
      type: MSG.TAVILY_FETCH_NEWS,
      data: {
        apiKey: config.tavilyApiKey,
        newsType: 'all',
        language: config.newsLanguage || 'zh'
      }
    });

    if (!response.success) {
      throw new Error(response.error);
    }

    // 渲染新闻列表
    renderNewsList(response.data);

    // 显示同步按钮
    document.getElementById('sync-news-btn').classList.remove('hidden');

    // 保存到临时存储供同步使用
    window._fetchedNews = response.data;

  } catch (error) {
    newsList.innerHTML = `<div class="error">获取失败: ${error.message}</div>`;
    showToast('获取新闻失败: ' + error.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '📰 获取今日新闻';
  }
}

// 渲染新闻列表（使用安全的 DOM 操作防止 XSS）
function renderNewsList(newsData) {
  const newsList = document.getElementById('news-list');
  newsList.innerHTML = '';

  for (const [type, data] of Object.entries(newsData)) {
    const categoryDiv = document.createElement('div');
    categoryDiv.className = 'news-category';

    if (data.error) {
      categoryDiv.classList.add('error');
      const h4 = document.createElement('h4');
      h4.textContent = data.category;
      const p = document.createElement('p');
      p.textContent = '获取失败: ' + data.error;
      categoryDiv.appendChild(h4);
      categoryDiv.appendChild(p);
      newsList.appendChild(categoryDiv);
      continue;
    }

    const h4 = document.createElement('h4');
    h4.textContent = data.category + ' (' + data.news.length + '条)';
    categoryDiv.appendChild(h4);

    const itemsDiv = document.createElement('div');
    itemsDiv.className = 'news-items';

    for (const news of data.news) {
      const itemDiv = document.createElement('div');
      itemDiv.className = 'news-item';

      const label = document.createElement('label');
      label.className = 'news-checkbox';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = true;
      checkbox.dataset.url = news.url;

      const titleSpan = document.createElement('span');
      titleSpan.className = 'news-title';
      titleSpan.textContent = news.title;

      label.appendChild(checkbox);
      label.appendChild(titleSpan);

      const sourceSpan = document.createElement('span');
      sourceSpan.className = 'news-source';
      sourceSpan.textContent = news.source;

      itemDiv.appendChild(label);
      itemDiv.appendChild(sourceSpan);
      itemsDiv.appendChild(itemDiv);
    }

    categoryDiv.appendChild(itemsDiv);
    newsList.appendChild(categoryDiv);
  }
}

// 同步新闻到 Notion
async function syncNewsToNotion() {
  const config = await chrome.storage.sync.get(['notionToken', 'newsDatabaseId']);

  if (!config.notionToken) {
    showToast('请先配置 Notion Token', 'error');
    return;
  }

  if (!config.newsDatabaseId) {
    showToast('请先配置新闻数据库 ID', 'error');
    return;
  }

  if (!window._fetchedNews) {
    showToast('请先获取新闻', 'error');
    return;
  }

  const btn = document.getElementById('sync-news-btn');
  btn.disabled = true;
  btn.textContent = '同步中...';

  // 获取选中的新闻
  const selectedUrls = new Set();
  document.querySelectorAll('#news-list input[type="checkbox"]:checked').forEach(cb => {
    selectedUrls.add(cb.dataset.url);
  });

  let synced = 0;
  let skipped = 0;
  let failed = 0;

  try {
    for (const [type, data] of Object.entries(window._fetchedNews)) {
      if (data.error || !data.news) continue;

      for (const news of data.news) {
        if (!selectedUrls.has(news.url)) {
          skipped++;
          continue;
        }

        try {
          // 检查是否已存在
          const exists = await checkNewsExists(config.notionToken, config.newsDatabaseId, news.url);
          if (exists) {
            skipped++;
            continue;
          }

          // 创建新闻页面
          await createNewsPage(config.notionToken, config.newsDatabaseId, news);
          synced++;

          // 更新进度
          btn.textContent = `同步中... (${synced}/${selectedUrls.size})`;
        } catch (error) {
          console.error('同步新闻失败:', news.title, error);
          failed++;
        }
      }
    }

    showToast(`同步完成: 新增 ${synced} 条, 跳过 ${skipped} 条, 失败 ${failed} 条`, 'success');
  } catch (error) {
    showToast('同步失败: ' + error.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '📤 同步到 Notion';
  }
}

// 检查新闻是否已存在
async function checkNewsExists(token, databaseId, url) {
  const response = await chrome.runtime.sendMessage({
    type: MSG.API_REQUEST,
    data: {
      url: `https://api.notion.com/v1/databases/${databaseId}/query`,
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        filter: {
          property: '链接',
          url: { equals: url }
        }
      })
    }
  });

  if (!response.success) {
    throw new Error(response.error);
  }

  return response.data.results && response.data.results.length > 0;
}

// 创建新闻页面
async function createNewsPage(token, databaseId, news) {
  const today = new Date().toISOString().split('T')[0];

  const properties = {
    '标题': {
      title: [{ type: 'text', text: { content: news.title.substring(0, 2000) } }]
    },
    '链接': { url: news.url },
    '来源': {
      rich_text: [{ type: 'text', text: { content: news.source.substring(0, 2000) } }]
    },
    '分类': { select: { name: news.category } },
    '摘要': {
      rich_text: [{ type: 'text', text: { content: (news.content || '').substring(0, 2000) } }]
    },
    '同步日期': {
      date: { start: today, time_zone: 'Asia/Shanghai' }
    }
  };

  const response = await chrome.runtime.sendMessage({
    type: MSG.API_REQUEST,
    data: {
      url: 'https://api.notion.com/v1/pages',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        parent: { database_id: databaseId },
        properties: properties
      })
    }
  });

  if (!response.success) {
    throw new Error(response.error);
  }

  return response.data;
}

// 提取数据库 ID
function extractDatabaseId(input) {
  if (!input) return '';

  // 如果是 URL，提取 ID
  const match = input.match(/([a-f0-9]{32}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})/i);
  if (match) {
    return match[1].replace(/-/g, '');
  }

  return input;
}

// 加载上次同步状态
async function loadLastSyncStatus() {
  try {
    const response = await chrome.runtime.sendMessage({
      type: MSG.NEWS_GET_SYNC_STATUS
    });

    if (response.success && response.data) {
      const { lastNewsSyncTime, lastNewsSyncResult } = response.data;

      if (lastNewsSyncTime) {
        const date = new Date(lastNewsSyncTime);
        const timeStr = date.toLocaleString('zh-CN');
        let statusText = `上次同步: ${timeStr}`;

        if (lastNewsSyncResult) {
          statusText += ` (新增 ${lastNewsSyncResult.synced} 条, 跳过 ${lastNewsSyncResult.skipped} 条)`;
        }

        document.getElementById('news-last-sync').textContent = statusText;
      }
    }
  } catch (error) {
    console.log('加载同步状态失败:', error);
  }
}

// 页面加载时初始化
document.addEventListener('DOMContentLoaded', initNewsModule);
