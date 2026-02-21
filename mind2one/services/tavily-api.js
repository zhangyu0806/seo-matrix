/**
 * Tavily API 服务 - 每日新闻搜索
 *
 * Tavily 是专为 AI Agent 设计的搜索 API
 * 免费额度：1000 次/月
 * 文档：https://docs.tavily.com/
 */

const TAVILY_API_URL = 'https://api.tavily.com/search';
const NEWS_ALARM_NAME = 'daily-news-sync';

// 新闻搜索配置
const NEWS_CONFIGS = {
  ai: {
    query_zh: 'AI 人工智能 最新新闻 今日',
    query_en: 'AI artificial intelligence news today',
    category: 'AI新闻',
    count: 10
  },
  world: {
    query_zh: '国内国际新闻 今日要闻 时事',
    query_en: 'China world news today international',
    category: '国内国际',
    count: 10
  }
};

/**
 * 使用 Tavily API 搜索新闻
 * @param {string} apiKey - Tavily API Key
 * @param {string} query - 搜索关键词
 * @param {number} maxResults - 最大结果数
 * @param {number} days - 搜索最近几天
 * @returns {Promise<Array>} 新闻列表
 */
async function tavilySearch(apiKey, query, maxResults = 10, days = 1) {
  const response = await fetch(TAVILY_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      api_key: apiKey,
      query: query,
      max_results: maxResults,
      search_depth: 'advanced',
      include_answer: false,
      days: days
    })
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Tavily API 错误: ${response.status} - ${error}`);
  }

  const data = await response.json();
  return data.results || [];
}

/**
 * 从 URL 提取来源域名
 */
function extractSource(url) {
  try {
    const parsed = new URL(url);
    let domain = parsed.hostname;
    if (domain.startsWith('www.')) {
      domain = domain.substring(4);
    }
    return domain;
  } catch {
    return '未知';
  }
}

/**
 * 获取每日新闻
 * @param {string} apiKey - Tavily API Key
 * @param {string} newsType - 新闻类型: 'ai' | 'world' | 'all'
 * @param {string} language - 搜索语言: 'zh' | 'en'
 * @returns {Promise<Object>} 分类的新闻列表
 */
async function fetchDailyNews(apiKey, newsType = 'all', language = 'zh') {
  const results = {};
  const types = newsType === 'all' ? ['ai', 'world'] : [newsType];

  for (const type of types) {
    const config = NEWS_CONFIGS[type];
    if (!config) continue;

    const query = language === 'zh' ? config.query_zh : config.query_en;

    try {
      const rawResults = await tavilySearch(apiKey, query, config.count + 5, 1);

      // 处理结果
      const news = rawResults.slice(0, config.count).map(item => ({
        title: item.title || '',
        url: item.url || '',
        content: item.content || '',
        source: extractSource(item.url || ''),
        category: config.category
      }));

      results[type] = {
        category: config.category,
        news: news
      };
    } catch (error) {
      console.error(`获取 ${config.category} 失败:`, error);
      results[type] = {
        category: config.category,
        news: [],
        error: error.message
      };
    }
  }

  return results;
}

/**
 * 测试 Tavily API 连接
 * @param {string} apiKey - Tavily API Key
 * @returns {Promise<boolean>}
 */
async function testTavilyConnection(apiKey) {
  try {
    const results = await tavilySearch(apiKey, 'test', 1, 1);
    return true;
  } catch (error) {
    throw error;
  }
}

/**
 * 设置每日新闻自动同步定时器
 * @param {boolean} enabled - 是否启用
 * @param {string} time - 同步时间 (HH:MM 格式)
 */
async function setupNewsAlarm(enabled, time) {
  // 先清除现有的定时器
  await chrome.alarms.clear(NEWS_ALARM_NAME);

  if (!enabled || !time) {
    console.log('[News] 自动同步已禁用');
    return;
  }

  const [hours, minutes] = time.split(':').map(Number);
  const now = new Date();
  const scheduledTime = new Date();
  scheduledTime.setHours(hours, minutes, 0, 0);

  // 如果今天的时间已过，设置为明天
  if (scheduledTime <= now) {
    scheduledTime.setDate(scheduledTime.getDate() + 1);
  }

  const delayInMinutes = (scheduledTime.getTime() - now.getTime()) / (1000 * 60);

  await chrome.alarms.create(NEWS_ALARM_NAME, {
    delayInMinutes: delayInMinutes,
    periodInMinutes: 24 * 60 // 每24小时重复
  });

  console.log(`[News] 自动同步已设置，下次执行: ${scheduledTime.toLocaleString()}`);
}

/**
 * 执行自动新闻同步
 */
async function executeAutoNewsSync() {
  console.log('[News] 开始自动同步...');

  try {
    const config = await chrome.storage.sync.get([
      'tavilyApiKey', 'newsLanguage', 'notionToken', 'newsDatabaseId'
    ]);

    if (!config.tavilyApiKey || !config.notionToken || !config.newsDatabaseId) {
      console.log('[News] 配置不完整，跳过自动同步');
      return;
    }

    // 获取新闻
    const newsData = await fetchDailyNews(
      config.tavilyApiKey,
      'all',
      config.newsLanguage || 'zh'
    );

    let synced = 0;
    let skipped = 0;

    // 同步到 Notion
    for (const [type, data] of Object.entries(newsData)) {
      if (data.error || !data.news) continue;

      for (const news of data.news) {
        try {
          // 检查是否已存在
          const exists = await checkNewsExistsInNotion(
            config.notionToken,
            config.newsDatabaseId,
            news.url
          );

          if (exists) {
            skipped++;
            continue;
          }

          // 创建新闻页面
          await createNewsPageInNotion(
            config.notionToken,
            config.newsDatabaseId,
            news
          );
          synced++;
        } catch (error) {
          console.error('[News] 同步失败:', news.title, error);
        }
      }
    }

    console.log(`[News] 自动同步完成: 新增 ${synced} 条, 跳过 ${skipped} 条`);

    // 保存最后同步时间
    await chrome.storage.local.set({
      lastNewsSyncTime: Date.now(),
      lastNewsSyncResult: { synced, skipped }
    });

  } catch (error) {
    console.error('[News] 自动同步失败:', error);
  }
}

/**
 * 检查新闻是否已存在于 Notion
 */
async function checkNewsExistsInNotion(token, databaseId, url) {
  const response = await fetch(`https://api.notion.com/v1/databases/${databaseId}/query`, {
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
  });

  if (!response.ok) {
    throw new Error(`Notion API 错误: ${response.status}`);
  }

  const data = await response.json();
  return data.results && data.results.length > 0;
}

/**
 * 在 Notion 创建新闻页面
 */
async function createNewsPageInNotion(token, databaseId, news) {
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

  const response = await fetch('https://api.notion.com/v1/pages', {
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
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`创建页面失败: ${error}`);
  }

  return response.json();
}
