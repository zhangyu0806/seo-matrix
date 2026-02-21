// 初始化
document.addEventListener('DOMContentLoaded', async () => {
  // ==================== 新增：双视图切换逻辑 ====================

  // 视图切换：主视图 <-> 设置视图
  document.getElementById('settings-btn').addEventListener('click', () => {
    document.getElementById('main-view').classList.add('hidden');
    document.getElementById('settings-view').classList.remove('hidden');
  });

  document.getElementById('back-btn').addEventListener('click', () => {
    document.getElementById('settings-view').classList.add('hidden');
    document.getElementById('main-view').classList.remove('hidden');
  });

  // 设置标签页切换
  document.querySelectorAll('.settings-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.settings-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.settings-content').forEach(c => c.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`settings-${tab.dataset.tab}`).classList.add('active');
    });
  });

  // 字段类型子标签切换
  document.querySelectorAll('.field-type-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.field-type-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.field-type-content').forEach(c => c.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`field-type-${tab.dataset.fieldType}`).classList.add('active');
    });
  });

  // ==================== 新增：Auth UI 初始化 ====================
  if (window.AuthUI) {
    const authUI = new AuthUI('auth-container');
    authUI.onLoginSuccess = (user) => {
      const badge = document.getElementById('auth-status-badge');
      if (badge) {
        badge.textContent = user.plan === 'pro' ? 'Pro' : 'Free';
        badge.className = 'status-badge ' + (user.plan === 'pro' ? 'success' : '');
      }
    };
    authUI.onLogout = () => {
      const badge = document.getElementById('auth-status-badge');
      if (badge) {
        badge.textContent = '未登录';
        badge.className = 'status-badge error';
      }
    };
    authUI.init();
  }

  // Auth section toggle
  document.getElementById('auth-toggle')?.addEventListener('click', () => {
    const section = document.querySelector('.auth-section');
    const arrow = section.querySelector('.auth-arrow');
    section.classList.toggle('collapsed');
    if (arrow) {
      arrow.textContent = section.classList.contains('collapsed') ? '▶' : '▼';
    }
  });

  // 微信登录状态检查
  checkWeReadLogin();

  // 微信登录按钮点击
  document.getElementById('weread-login-btn').addEventListener('click', () => {
    chrome.tabs.create({ url: 'https://weread.qq.com/' });
  });

  // 点击头像也打开微信读书
  document.getElementById('weread-avatar-area').addEventListener('click', () => {
    chrome.tabs.create({ url: 'https://weread.qq.com/' });
  });

  // 豆瓣读书按钮
  document.getElementById('douban-btn').addEventListener('click', () => {
    chrome.tabs.create({ url: 'https://book.douban.com' });
  });

  // 豆瓣页面检测
  checkDoubanPage();

  // 介绍区域折叠功能（已移至设置页面）
  const introToggle = document.getElementById('intro-toggle');
  const introSection = document.querySelector('.intro-section');

  if (introToggle && introSection) {
    introToggle.addEventListener('click', () => {
      introSection.classList.toggle('collapsed');
    });
  }

  const tokenTutorialToggle = document.getElementById('token-tutorial-toggle');
  const tokenTutorialSection = document.getElementById('token-tutorial-section');

  if (tokenTutorialToggle && tokenTutorialSection) {
    tokenTutorialToggle.addEventListener('click', () => {
      tokenTutorialSection.classList.toggle('expanded');
    });
  }

  const altTutorialToggle = document.getElementById('alt-tutorial-toggle');
  const altTutorialSection = document.getElementById('alt-tutorial-section');

  if (altTutorialToggle && altTutorialSection) {
    altTutorialToggle.addEventListener('click', () => {
      altTutorialSection.classList.toggle('expanded');
    });
  }

  const xyzTokenTutorialToggle = document.getElementById('xyz-token-tutorial-toggle');
  const xyzTokenTutorialSection = document.getElementById('xyz-token-tutorial-section');

  if (xyzTokenTutorialToggle && xyzTokenTutorialSection) {
    xyzTokenTutorialToggle.addEventListener('click', () => {
      xyzTokenTutorialSection.classList.toggle('expanded');
    });
  }

  // 手动解析豆瓣链接功能已移除

  // ==================== 保持原有逻辑 ====================

  // 加载配置
  const config = await chrome.storage.sync.get([
    'notionToken', 'movieDatabaseId', 'bookDatabaseId', 'podcastDatabaseId', 'newsDatabaseId',
    'movieFieldMapping', 'bookFieldMapping', 'podcastFieldMapping',
    'aiProvider', 'aiApiKey', 'aiModel', 'aiEndpoint', 'aiFieldMapping',
    'podcastAiFieldMapping',
    'sttEnabled', 'sttProvider', 'sttApiKey', 'sttModel',
    'sttDeepgramKey', 'sttDeepgramModel',
    'sttGroqKey', 'sttGroqModel',
    'sttTingwuAccessKeyId', 'sttTingwuAccessKeySecret', 'sttTingwuAppKey',
    'tavilyApiKey', 'newsLanguage',
    'autoSyncEnabled'
  ]);

  // Notion 配置
  if (config.notionToken) document.getElementById('notion-token').value = config.notionToken;
  if (config.bookDatabaseId) document.getElementById('book-database').value = config.bookDatabaseId;
  if (config.movieDatabaseId) document.getElementById('movie-database').value = config.movieDatabaseId;
  if (config.podcastDatabaseId) document.getElementById('podcast-database').value = config.podcastDatabaseId;
  if (config.newsDatabaseId) document.getElementById('news-database').value = config.newsDatabaseId;
  updateConnectionStatus(config);

  // 字段映射（使用固定的豆瓣字段）
  initFieldMapping('book-mapping', DOUBAN_BOOK_FIELDS, config.bookFieldMapping || {}, false);
  initFieldMapping('movie-mapping', DOUBAN_MOVIE_FIELDS, config.movieFieldMapping || {}, false);
  initFieldMapping('podcast-mapping', PODCAST_FIELDS, config.podcastFieldMapping || {}, false);
  initAiFieldMapping('ai-mapping', DEFAULT_AI_FIELDS, config.aiFieldMapping || {});
  initAiFieldMapping('podcast-ai-mapping', DEFAULT_PODCAST_AI_FIELDS, config.podcastAiFieldMapping || {});

  // AI 配置
  if (config.aiProvider) {
    document.getElementById('ai-provider').value = config.aiProvider;
    onProviderChange(config.aiProvider);
    if (config.aiApiKey) document.getElementById('ai-api-key').value = config.aiApiKey;
    if (config.aiModel) {
      document.getElementById('ai-model').value = config.aiModel;
    }
    if (config.aiEndpoint) document.getElementById('ai-endpoint').value = config.aiEndpoint;
  }

  // STT (语音转文字) 配置
  if (config.sttEnabled !== undefined) {
    document.getElementById('stt-enabled').checked = config.sttEnabled;
    document.getElementById('stt-config-fields').classList.toggle('hidden', !config.sttEnabled);
  }
  const sttProvider = config.sttProvider || 'dashscope';
  document.getElementById('stt-provider').value = sttProvider;
  onSTTProviderChange(sttProvider);
  
  if (config.sttApiKey) document.getElementById('stt-dashscope-key').value = config.sttApiKey;
  if (config.sttModel) document.getElementById('stt-dashscope-model').value = config.sttModel;
  if (config.sttDeepgramKey) document.getElementById('stt-deepgram-key').value = config.sttDeepgramKey;
  if (config.sttDeepgramModel) document.getElementById('stt-deepgram-model').value = config.sttDeepgramModel;
  if (config.sttGroqKey) document.getElementById('stt-groq-key').value = config.sttGroqKey;
  if (config.sttGroqModel) document.getElementById('stt-groq-model').value = config.sttGroqModel;
  if (config.sttTingwuAccessKeyId) document.getElementById('stt-tingwu-access-key-id').value = config.sttTingwuAccessKeyId;
  if (config.sttTingwuAccessKeySecret) document.getElementById('stt-tingwu-access-key-secret').value = config.sttTingwuAccessKeySecret;
  if (config.sttTingwuAppKey) document.getElementById('stt-tingwu-app-key').value = config.sttTingwuAppKey;

  // 智能同步提醒配置
  if (config.autoSyncEnabled !== false) {
    document.getElementById('auto-sync-enabled').checked = true;
  } else {
    document.getElementById('auto-sync-enabled').checked = false;
  }

  // 事件绑定
  document.getElementById('save-config').addEventListener('click', saveNotionConfig);
  document.getElementById('test-connection').addEventListener('click', testNotionConnection);
  document.getElementById('ai-provider').addEventListener('change', (e) => onProviderChange(e.target.value));
  document.getElementById('save-ai').addEventListener('click', saveAIConfig);
  document.getElementById('test-ai').addEventListener('click', testAI);
  document.getElementById('save-ai-mapping').addEventListener('click', saveAiFieldMapping);
  document.getElementById('save-book-mapping').addEventListener('click', () => saveFieldMapping('book'));
  document.getElementById('save-movie-mapping').addEventListener('click', () => saveFieldMapping('movie'));
  document.getElementById('save-podcast-mapping').addEventListener('click', () => saveFieldMapping('podcast'));

  // STT (语音转文字) 配置
  document.getElementById('stt-enabled').addEventListener('change', (e) => {
    document.getElementById('stt-config-fields').classList.toggle('hidden', !e.target.checked);
  });
  document.getElementById('stt-provider').addEventListener('change', (e) => {
    onSTTProviderChange(e.target.value);
  });
  document.getElementById('save-stt').addEventListener('click', saveSTTConfig);
  document.getElementById('test-stt').addEventListener('click', testSTT);

  // STT 密码显示切换
  document.getElementById('toggle-stt-dashscope-key')?.addEventListener('click', () => togglePassword('stt-dashscope-key'));
  document.getElementById('toggle-stt-deepgram-key')?.addEventListener('click', () => togglePassword('stt-deepgram-key'));
  document.getElementById('toggle-stt-groq-key')?.addEventListener('click', () => togglePassword('stt-groq-key'));
  document.getElementById('toggle-stt-tingwu-access-key-id')?.addEventListener('click', () => togglePassword('stt-tingwu-access-key-id'));
  document.getElementById('toggle-stt-tingwu-access-key-secret')?.addEventListener('click', () => togglePassword('stt-tingwu-access-key-secret'));

  // 自动同步配置
  document.getElementById('save-auto-sync').addEventListener('click', saveAutoSyncConfig);

  // 密码显示切换
  document.getElementById('toggle-notion-token').addEventListener('click', () => togglePassword('notion-token'));
  document.getElementById('toggle-ai-api-key').addEventListener('click', () => togglePassword('ai-api-key'));
  
  // 添加 AI 自定义字段
  document.getElementById('add-ai-field').addEventListener('click', addCustomAiField);

  // 播客 AI 字段配置
  document.getElementById('save-podcast-ai-mapping').addEventListener('click', savePodcastAiFieldMapping);
  document.getElementById('add-podcast-ai-field').addEventListener('click', addCustomPodcastAiField);

  // 电影 AI 字段配置
  document.getElementById('save-movie-ai-mapping')?.addEventListener('click', saveMovieAiFieldMapping);
  document.getElementById('add-movie-ai-field')?.addEventListener('click', addCustomMovieAiField);

  // 音乐字段配置
  document.getElementById('save-music-mapping')?.addEventListener('click', () => saveFieldMapping('music'));
  document.getElementById('save-music-ai-mapping')?.addEventListener('click', saveMusicAiFieldMapping);
  document.getElementById('add-music-ai-field')?.addEventListener('click', addCustomMusicAiField);
});




// 偏好分析功能
// 偏好分析功能 → 已移至 sidepanel/preference-analyzer.js

// 微信读书功能 → 已移至 sidepanel/weread-ui.js

// 小宇宙播客功能 → 已移至 sidepanel/xyz-player.js

// AI 智能推荐功能 → 已移至 sidepanel/ai-recommendation.js

// ==================== 新增：微信登录状态检查 ====================

async function checkWeReadLogin() {
  try {
    const response = await chrome.runtime.sendMessage({
      type: 'WEREAD_CHECK_LOGIN'
    });

    if (response && response.success && response.data) {
      const avatarArea = document.getElementById('weread-avatar-area');
      const loginBtn = document.getElementById('weread-login-btn');
      const avatar = document.getElementById('weread-avatar');

      if (response.data.avatar) {
        avatar.src = response.data.avatar;
        loginBtn.classList.add('hidden');
        avatarArea.classList.remove('hidden');
      }
    }
  } catch (error) {
    console.log('微信登录状态检查失败:', error);
  }
}

// ==================== 新增：豆瓣页面检测 ====================

async function checkDoubanPage() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.url) return;

    const url = tab.url;
    const isDoubanMovie = url.includes('movie.douban.com/subject/');
    const isDoubanBook = url.includes('book.douban.com/subject/');

    const statusBadge = document.getElementById('douban-status');
    const doubanInfo = document.getElementById('douban-info');
    const placeholder = document.getElementById('douban-placeholder');

    if (isDoubanMovie || isDoubanBook) {
      statusBadge.textContent = '已检测';
      statusBadge.style.background = '#10b981';

      const response = await chrome.runtime.sendMessage({
        type: isDoubanMovie ? 'EXTRACT_DOUBAN_MOVIE' : 'EXTRACT_DOUBAN_BOOK',
        tabId: tab.id
      });

      if (response && response.success && response.data) {
        const data = response.data;

        document.getElementById('douban-cover').src = data.cover || '';
        document.getElementById('douban-title').textContent = data.title || data.name || '-';

        let meta = '';
        if (isDoubanMovie) {
          meta = (data.director || '') + ' / ' + (data.year || '') + ' / ' + (data.rating || '') + '分';
        } else {
          meta = (data.author || '') + ' / ' + (data.press || '') + ' / ' + (data.rating || '') + '分';
        }
        document.getElementById('douban-meta').textContent = meta;

        const sourceEl = document.getElementById('douban-source');
        if (sourceEl) sourceEl.textContent = '来源：当前标签页';

        if (placeholder) placeholder.classList.add('hidden');
        doubanInfo.classList.remove('hidden');

        document.getElementById('sync-to-notion').onclick = async () => {
          try {
            const btn = document.getElementById('sync-to-notion');
            btn.disabled = true;
            btn.textContent = '同步中...';

            const syncResponse = await chrome.runtime.sendMessage({
              type: isDoubanMovie ? 'SYNC_MOVIE' : 'SYNC_BOOK',
              data: data
            });

            if (syncResponse && syncResponse.success) {
              showToast('同步成功！', 'success');
            } else {
              throw new Error(syncResponse.error || '同步失败');
            }
          } catch (error) {
            showToast(error.message, 'error');
          } finally {
            const btn = document.getElementById('sync-to-notion');
            btn.disabled = false;
            btn.textContent = '📤 同步到 Notion';
          }
        };
      }
    } else {
      statusBadge.textContent = '未检测';
      statusBadge.style.background = '#94a3b8';
      doubanInfo.classList.add('hidden');
      if (placeholder) placeholder.classList.remove('hidden');
    }
  } catch (error) {
    console.log('豆瓣页面检测失败:', error);
  }
}

// 每隔2秒检查一次当前标签页
setInterval(checkDoubanPage, 2000);

async function saveAutoSyncConfig() {
  const autoSyncEnabled = document.getElementById('auto-sync-enabled').checked;

  await chrome.storage.sync.set({ autoSyncEnabled });

  showToast('自动同步设置已保存', 'success');
}
