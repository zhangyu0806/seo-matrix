importScripts(
  'shared/message-types.js',
  'services/api-proxy.js',
  'services/weread-auth.js',
  'services/weread-search.js',
  'services/weread-shelf.js',
  'services/weread-notes.js',
  'services/xyz-api.js',
  'services/dashscope-stt.js',
  'services/deepgram-stt.js',
  'services/groq-stt.js',
  'services/tingwu-stt.js',
  'services/tavily-api.js'
);

chrome.runtime.onInstalled.addListener(() => {
  console.log('聚念：Notion 书影音同步助手 扩展已安装');
  // 初始化自动新闻同步
  initNewsAutoSync();
});

// 监听定时器
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'daily-news-sync') {
    executeAutoNewsSync();
  }
});

// 初始化自动新闻同步
async function initNewsAutoSync() {
  const config = await chrome.storage.sync.get(['newsAutoSync', 'newsSyncTime']);
  if (config.newsAutoSync && config.newsSyncTime) {
    setupNewsAlarm(true, config.newsSyncTime);
  }
}

chrome.action.onClicked.addListener((tab) => {
  chrome.sidePanel.open({ windowId: tab.windowId });
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === MSG.PING) {
    sendResponse({ success: true, pong: true });
    return false;
  }

  if (request.type === MSG.API_REQUEST) {
    handleApiRequest(request.data)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
  
  if (request.type === MSG.FETCH_HTML) {
    fetchHtml(request.data.url)
      .then(html => sendResponse({ success: true, data: html }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
  
  if (request.type === MSG.WEREAD_SEARCH) {
    searchWeReadBook(request.data.title, request.data.author)
      .then(url => sendResponse({ success: true, data: url }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
  
  if (request.type === MSG.WEREAD_CHECK_LOGIN) {
    checkWeReadLoginStatus()
      .then(userInfo => sendResponse({ success: !!userInfo, data: userInfo }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
  
  if (request.type === MSG.WEREAD_LOGOUT) {
    logoutWeRead()
      .then(() => sendResponse({ success: true }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
  
  if (request.type === MSG.WEREAD_SEARCH_BOOKS) {
    searchWeReadBooks(request.data.keyword)
      .then(books => sendResponse({ success: true, data: books }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
  
  if (request.type === MSG.WEREAD_GET_SHELF) {
    console.log('========== 开始获取微信读书书架 ==========');
    getWeReadShelf()
      .then(books => {
        console.log('========== 书架获取完成 ==========');
        console.log('获取到书籍数量:', books.length);
        sendResponse({ success: true, data: books });
      })
      .catch(error => {
        console.error('========== 书架获取失败 ==========');
        console.error('错误信息:', error);
        sendResponse({ success: false, error: error.message });
      });
    return true;
  }
  
  if (request.type === MSG.WEREAD_GET_NOTES) {
    getWeReadBookNotes(request.data.bookId)
      .then(notes => sendResponse({ success: true, data: notes }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
  
  if (request.type === MSG.GET_CONFIG) {
    chrome.storage.sync.get([
      'notionToken', 'movieDatabaseId', 'bookDatabaseId', 'podcastDatabaseId',
      'movieFieldMapping', 'bookFieldMapping', 'podcastFieldMapping',
      'aiProvider', 'aiApiKey', 'aiModel', 'aiEndpoint', 'aiFieldMapping',
      'podcastAiFieldMapping', 'bookPreference', 'moviePreference'
    ], (config) => {
      sendResponse(config);
    });
    return true;
  }

  if (request.type === MSG.XYZ_SEARCH) {
    xyzSearch(request.data.keyword, request.data.searchType)
      .then(results => sendResponse({ success: true, data: results }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.type === MSG.XYZ_GET_EPISODE) {
    xyzGetEpisode(request.data.episodeId)
      .then(episode => sendResponse({ success: true, data: episode }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.type === MSG.XYZ_GET_PODCAST_EPISODES) {
    xyzGetPodcastEpisodes(request.data.podcastId)
      .then(episodes => sendResponse({ success: true, data: episodes }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.type === MSG.XYZ_REFRESH_TOKEN) {
    xyzRefreshToken(request.data.refreshToken)
      .then(accessToken => sendResponse({ success: !!accessToken, data: accessToken }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.type === MSG.XYZ_SEND_CODE) {
    xyzSendCode(request.data.phone)
      .then(result => sendResponse(result))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.type === MSG.XYZ_LOGIN) {
    xyzLogin(request.data.phone, request.data.code)
      .then(result => sendResponse(result))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.type === MSG.DASHSCOPE_STT_SUBMIT) {
    dashscopeSttSubmit(request.data.apiKey, request.data.model, request.data.fileUrls)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.type === MSG.DASHSCOPE_STT_QUERY) {
    dashscopeSttQuery(request.data.apiKey, request.data.taskId)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.type === MSG.DASHSCOPE_STT_GET_RESULT) {
    dashscopeSttGetResult(request.data.transcriptionUrl)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.type === MSG.DEEPGRAM_STT_TRANSCRIBE) {
    deepgramSttTranscribe(request.data.apiKey, request.data.audioUrl, request.data.model)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.type === MSG.DEEPGRAM_STT_TEST) {
    testDeepgramConnection(request.data.apiKey)
      .then(result => sendResponse(result))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.type === MSG.GROQ_STT_TRANSCRIBE) {
    groqSttTranscribe(request.data.apiKey, request.data.audioUrl, request.data.model)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.type === MSG.GROQ_STT_TEST) {
    testGroqConnection(request.data.apiKey)
      .then(result => sendResponse(result))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.type === MSG.TINGWU_STT_SUBMIT) {
    tingwuSttSubmit(request.data.accessKeyId, request.data.accessKeySecret, request.data.audioUrl, request.data.appKey)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.type === MSG.TINGWU_STT_QUERY) {
    tingwuSttQuery(request.data.accessKeyId, request.data.accessKeySecret, request.data.taskId)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.type === MSG.TINGWU_STT_GET_RESULT) {
    tingwuSttGetResult(request.data.transcriptionUrl)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.type === MSG.TINGWU_STT_TEST) {
    testTingwuConnection(request.data.accessKeyId, request.data.accessKeySecret)
      .then(result => sendResponse(result))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.type === MSG.TAVILY_FETCH_NEWS) {
    fetchDailyNews(request.data.apiKey, request.data.newsType, request.data.language)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.type === MSG.TAVILY_TEST) {
    testTavilyConnection(request.data.apiKey)
      .then(() => sendResponse({ success: true }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.type === MSG.NEWS_SETUP_AUTO_SYNC) {
    setupNewsAlarm(request.data.enabled, request.data.time)
      .then(() => sendResponse({ success: true }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.type === MSG.NEWS_GET_SYNC_STATUS) {
    chrome.storage.local.get(['lastNewsSyncTime', 'lastNewsSyncResult'])
      .then(data => sendResponse({ success: true, data }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.type === MSG.DOUBAN_FETCH_SUBJECTS) {
    fetchDoubanSubjectsViaWorker(request.data)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
});

async function fetchDoubanSubjectsViaWorker({ authToken, username, type, status, start, count }) {
  const config = await chrome.storage.sync.get(['workerUrl']);
  const workerUrl = config.workerUrl || 'https://xyz-proxy.zhangyu0806.workers.dev';
  
  const response = await fetch(`${workerUrl}/api/douban/interests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ authToken, username, type, status, start, count })
  });

  const result = await response.json();
  
  if (!result.success) {
    throw new Error(result.error || 'Worker 请求失败');
  }

  return result.data;
}
