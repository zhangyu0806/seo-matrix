function extractDatabaseId(input) {
  const match = input.match(/([a-f0-9]{32}|[a-f0-9-]{36})/i);
  return match ? match[1].replace(/-/g, '') : input;
}

async function saveNotionConfig() {
  const token = document.getElementById('notion-token').value.trim();
  const bookDb = document.getElementById('book-database').value.trim();
  const movieDb = document.getElementById('movie-database').value.trim();
  const podcastDb = document.getElementById('podcast-database').value.trim();
  const newsDb = document.getElementById('news-database').value.trim();

  if (!token) {
    showToast('请输入 Notion Token', 'error');
    return;
  }

  await chrome.storage.sync.set({
    notionToken: token,
    bookDatabaseId: extractDatabaseId(bookDb),
    movieDatabaseId: extractDatabaseId(movieDb),
    podcastDatabaseId: extractDatabaseId(podcastDb),
    newsDatabaseId: extractDatabaseId(newsDb)
  });

  showToast('配置已保存', 'success');
  updateConnectionStatus({ notionToken: token, bookDatabaseId: bookDb, movieDatabaseId: movieDb, podcastDatabaseId: podcastDb, newsDatabaseId: newsDb });
}

async function testNotionConnection() {
  const btn = document.getElementById('test-connection');
  btn.disabled = true;
  btn.textContent = '测试中...';

  try {
    const config = await chrome.storage.sync.get(['notionToken']);
    if (!config.notionToken) throw new Error('请先保存 Token');

    // 添加超时控制，防止请求挂起
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10秒超时

    const response = await fetch('https://api.notion.com/v1/users/me', {
      headers: {
        'Authorization': 'Bearer ' + config.notionToken,
        'Notion-Version': '2022-06-28'
      },
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (response.ok) {
      const user = await response.json();
      showToast('连接成功！' + (user.name || ''), 'success');
      document.getElementById('connection-status').textContent = '已连接';
      document.getElementById('connection-status').className = 'badge badge-success';
    } else {
      throw new Error('Token 无效');
    }
  } catch (error) {
    if (error.name === 'AbortError') {
      showToast('连接超时，请检查网络', 'error');
    } else {
      showToast('连接失败: ' + error.message, 'error');
    }
  } finally {
    btn.disabled = false;
    btn.textContent = '测试连接';
  }
}

async function saveAIConfig() {
  const provider = document.getElementById('ai-provider').value;
  const apiKey = document.getElementById('ai-api-key').value.trim();
  const model = document.getElementById('ai-model').value.trim();
  const endpoint = document.getElementById('ai-endpoint').value.trim();

  if (provider && !apiKey) {
    showToast('请输入 API Key', 'error');
    return;
  }

  await chrome.storage.sync.set({
    aiProvider: provider,
    aiApiKey: apiKey,
    aiModel: model,
    aiEndpoint: endpoint
  });

  showToast('AI 配置已保存', 'success');
}

async function testAI() {
  const btn = document.getElementById('test-ai');
  btn.disabled = true;
  btn.textContent = '测试中...';

  try {
    const provider = document.getElementById('ai-provider').value;
    if (!provider) throw new Error('请选择 AI 服务商');

    const preset = window.AIAnalyzer?.AI_PROVIDER_PRESETS[provider] || {};
    const config = {
      apiKey: document.getElementById('ai-api-key').value.trim(),
      model: document.getElementById('ai-model').value.trim(),
      endpoint: document.getElementById('ai-endpoint').value.trim() || preset.endpoint,
      apiType: preset.apiType || 'openai'
    };

    if (!config.apiKey) throw new Error('请输入 API Key');

    const result = await window.AIAnalyzer.testAIConnectionFromPopup(config);

    if (result.success) {
      showToast('AI 连接成功！', 'success');
    } else {
      throw new Error(result.message);
    }
  } catch (error) {
    showToast('测试失败: ' + error.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '测试 AI';
  }
}

async function saveSTTConfig() {
  const enabled = document.getElementById('stt-enabled').checked;
  const provider = document.getElementById('stt-provider').value;

  if (!enabled) {
    await chrome.storage.sync.set({ sttEnabled: false });
    showToast('语音转文字已禁用', 'success');
    return;
  }

  let config = { sttEnabled: enabled, sttProvider: provider };

  if (provider === 'dashscope') {
    const apiKey = document.getElementById('stt-dashscope-key').value.trim();
    const model = document.getElementById('stt-dashscope-model').value;
    if (!apiKey) {
      showToast('请输入百炼 API Key', 'error');
      return;
    }
    config.sttApiKey = apiKey;
    config.sttModel = model;
  } else if (provider === 'tingwu') {
    const accessKeyId = document.getElementById('stt-tingwu-access-key-id').value.trim();
    const accessKeySecret = document.getElementById('stt-tingwu-access-key-secret').value.trim();
    const appKey = document.getElementById('stt-tingwu-app-key').value.trim();
    if (!accessKeyId || !accessKeySecret) {
      showToast('请输入 AccessKey ID 和 Secret', 'error');
      return;
    }
    config.sttTingwuAccessKeyId = accessKeyId;
    config.sttTingwuAccessKeySecret = accessKeySecret;
    config.sttTingwuAppKey = appKey;
  } else if (provider === 'deepgram') {
    const apiKey = document.getElementById('stt-deepgram-key').value.trim();
    const model = document.getElementById('stt-deepgram-model').value;
    if (!apiKey) {
      showToast('请输入 Deepgram API Key', 'error');
      return;
    }
    config.sttDeepgramKey = apiKey;
    config.sttDeepgramModel = model;
  } else if (provider === 'groq') {
    const apiKey = document.getElementById('stt-groq-key').value.trim();
    const model = document.getElementById('stt-groq-model').value;
    if (!apiKey) {
      showToast('请输入 Groq API Key', 'error');
      return;
    }
    config.sttGroqKey = apiKey;
    config.sttGroqModel = model;
  }

  await chrome.storage.sync.set(config);
  showToast('语音转文字配置已保存', 'success');
}

async function testSTT() {
  const btn = document.getElementById('test-stt');
  btn.disabled = true;
  btn.textContent = '测试中...';

  try {
    const provider = document.getElementById('stt-provider').value;

    if (provider === 'dashscope') {
      await testDashscopeSTT(btn);
    } else if (provider === 'tingwu') {
      await testTingwuSTT(btn);
    } else if (provider === 'deepgram') {
      await testDeepgramSTT(btn);
    } else if (provider === 'groq') {
      await testGroqSTT(btn);
    }
  } catch (error) {
    console.error('STT test error:', error);
    showToast('测试失败: ' + error.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '测试';
  }
}

async function testDashscopeSTT(btn) {
  const apiKey = document.getElementById('stt-dashscope-key').value.trim();
  const model = document.getElementById('stt-dashscope-model').value;

  if (!apiKey) throw new Error('请输入百炼 API Key');
  if (!apiKey.startsWith('sk-')) throw new Error('API Key 格式不正确，应以 sk- 开头');

  const testAudioUrl = 'https://dashscope.oss-cn-beijing.aliyuncs.com/samples/audio/paraformer/hello_world_female2.wav';
  
  btn.textContent = '提交测试任务...';
  
  const submitResponse = await chrome.runtime.sendMessage({
    type: 'DASHSCOPE_STT_SUBMIT',
    data: { apiKey, model, fileUrls: [testAudioUrl] }
  });

  if (!submitResponse.success) throw new Error(submitResponse.error || '提交任务失败');

  const taskId = submitResponse.data.taskId;
  btn.textContent = '等待识别完成...';

  for (let attempts = 0; attempts < 30; attempts++) {
    await new Promise(r => setTimeout(r, 1000));
    
    const queryResponse = await chrome.runtime.sendMessage({
      type: 'DASHSCOPE_STT_QUERY',
      data: { apiKey, taskId }
    });

    if (!queryResponse.success) throw new Error(queryResponse.error || '查询任务失败');

    if (queryResponse.data.status === 'SUCCEEDED') {
      showToast('百炼 API 测试成功！', 'success');
      return;
    } else if (queryResponse.data.status === 'FAILED') {
      throw new Error('识别任务失败: ' + (queryResponse.data.message || '未知错误'));
    }
    
    btn.textContent = '等待识别完成... (' + (attempts + 1) + 's)';
  }
  
  showToast('测试任务已提交，但等待超时。API 配置应该是正确的。', 'warning');
}

async function testTingwuSTT(btn) {
  const accessKeyId = document.getElementById('stt-tingwu-access-key-id').value.trim();
  const accessKeySecret = document.getElementById('stt-tingwu-access-key-secret').value.trim();

  if (!accessKeyId || !accessKeySecret) throw new Error('请输入 AccessKey ID 和 Secret');

  btn.textContent = '测试连接...';
  
  const response = await chrome.runtime.sendMessage({
    type: 'TINGWU_STT_TEST',
    data: { accessKeyId, accessKeySecret }
  });

  if (response.success) {
    showToast('通义听悟连接成功！', 'success');
  } else {
    showToast(response.error || '测试失败', 'warning');
  }
}

async function testDeepgramSTT(btn) {
  const apiKey = document.getElementById('stt-deepgram-key').value.trim();

  if (!apiKey) throw new Error('请输入 Deepgram API Key');

  btn.textContent = '测试连接...';
  
  const response = await chrome.runtime.sendMessage({
    type: 'DEEPGRAM_STT_TEST',
    data: { apiKey }
  });

  if (response.success) {
    showToast('Deepgram 连接成功！', 'success');
  } else {
    throw new Error(response.error || '连接失败');
  }
}

async function testGroqSTT(btn) {
  const apiKey = document.getElementById('stt-groq-key').value.trim();

  if (!apiKey) throw new Error('请输入 Groq API Key');

  btn.textContent = '测试连接...';
  
  const response = await chrome.runtime.sendMessage({
    type: 'GROQ_STT_TEST',
    data: { apiKey }
  });

  if (response.success) {
    showToast('Groq 连接成功！可用模型: ' + (response.models?.join(', ') || 'whisper'), 'success');
  } else {
    throw new Error(response.error || '连接失败');
  }
}

function onSTTProviderChange(provider) {
  document.querySelectorAll('.stt-provider-config').forEach(el => el.classList.add('hidden'));
  
  const configEl = document.getElementById('stt-' + provider + '-config');
  if (configEl) configEl.classList.remove('hidden');
}

function onProviderChange(provider) {
  const configFields = document.getElementById('ai-config-fields');
  const customEndpoint = document.getElementById('custom-endpoint-group');
  const noteEl = document.getElementById('ai-note');
  const modelInput = document.getElementById('ai-model');
  const modelHint = document.getElementById('ai-model-hint');
  const helpLink = document.getElementById('ai-help-link');
  const modelsLink = document.getElementById('ai-models-link');

  if (!provider) {
    configFields.classList.add('hidden');
    return;
  }

  configFields.classList.remove('hidden');
  const preset = window.AIAnalyzer?.AI_PROVIDER_PRESETS[provider] || {};

  modelInput.placeholder = preset.placeholder || '输入模型名称';
  if (!modelInput.value && preset.defaultModel) {
    modelInput.value = preset.defaultModel;
  }
  
  if (preset.placeholder) {
    modelHint.textContent = preset.placeholder;
    modelHint.style.display = 'block';
  } else {
    modelHint.style.display = 'none';
  }

  helpLink.href = preset.helpUrl || '#';
  helpLink.style.display = preset.helpUrl ? 'inline' : 'none';
  
  if (modelsLink) {
    modelsLink.href = preset.modelsUrl || '#';
    modelsLink.style.display = preset.modelsUrl ? 'inline' : 'none';
  }

  if (provider === 'custom') {
    customEndpoint.classList.remove('hidden');
  } else {
    customEndpoint.classList.add('hidden');
    document.getElementById('ai-endpoint').value = preset.endpoint || '';
  }

  if (preset.note) {
    noteEl.textContent = preset.note;
    noteEl.classList.remove('hidden');
  } else {
    noteEl.classList.add('hidden');
  }
}

async function loadWeReadNotesConfig() {
  const config = await chrome.storage.sync.get(['wereadNotesDatabaseId']);
  if (config.wereadNotesDatabaseId) {
    document.getElementById('weread-notes-database').value = config.wereadNotesDatabaseId;
  }
}

async function saveWeReadNotesConfig() {
  const dbId = document.getElementById('weread-notes-database').value.trim();
  
  if (!dbId) {
    showToast('请输入笔记数据库 ID', 'error');
    return;
  }
  
  const match = dbId.match(/([a-f0-9]{32}|[a-f0-9-]{36})/i);
  const databaseId = match ? match[1].replace(/-/g, '') : dbId;
  
  await chrome.storage.sync.set({ wereadNotesDatabaseId: databaseId });
  showToast('笔记数据库配置已保存', 'success');
}

document.addEventListener('DOMContentLoaded', function() {
  loadWeReadNotesConfig();
  loadBatchSyncConfig();
  loadXyzBatchSyncConfig();
  
  const saveBtn = document.getElementById('save-weread-notes-config');
  if (saveBtn) {
    saveBtn.addEventListener('click', saveWeReadNotesConfig);
  }

  const saveBatchBtn = document.getElementById('save-batch-config');
  if (saveBatchBtn) {
    saveBatchBtn.addEventListener('click', saveBatchSyncConfig);
  }

  const toggleDoubanToken = document.getElementById('toggle-douban-token');
  if (toggleDoubanToken) {
    toggleDoubanToken.addEventListener('click', () => togglePassword('douban-auth-token'));
  }

  const saveXyzBatchBtn = document.getElementById('save-xyz-batch-config');
  if (saveXyzBatchBtn) {
    saveXyzBatchBtn.addEventListener('click', saveXyzBatchSyncConfig);
  }

  const toggleXyzRefreshToken = document.getElementById('toggle-xyz-refresh-token');
  if (toggleXyzRefreshToken) {
    toggleXyzRefreshToken.addEventListener('click', () => togglePassword('xyz-refresh-token'));
  }

  const generateXyzDeviceId = document.getElementById('generate-xyz-device-id');
  if (generateXyzDeviceId) {
    generateXyzDeviceId.addEventListener('click', () => {
      const uuid = crypto.randomUUID();
      document.getElementById('xyz-device-id').value = uuid;
    });
  }
});

async function loadBatchSyncConfig() {
  const config = await chrome.storage.sync.get(['doubanAuthToken', 'doubanBatchUsername', 'workerUrl']);
  if (config.doubanAuthToken) {
    const tokenInput = document.getElementById('douban-auth-token');
    if (tokenInput) tokenInput.value = config.doubanAuthToken;
  }
  if (config.doubanBatchUsername) {
    const usernameInput = document.getElementById('douban-batch-username');
    if (usernameInput) usernameInput.value = config.doubanBatchUsername;
  }
  if (config.workerUrl) {
    const workerUrlInput = document.getElementById('worker-url');
    if (workerUrlInput) workerUrlInput.value = config.workerUrl;
  }
}

async function saveBatchSyncConfig() {
  const authToken = document.getElementById('douban-auth-token').value.trim();
  const username = document.getElementById('douban-batch-username').value.trim();
  const workerUrlInput = document.getElementById('worker-url');
  const workerUrl = workerUrlInput ? workerUrlInput.value.trim() : '';

  if (!authToken) {
    showToast('请输入豆瓣 AUTH_TOKEN', 'error');
    return;
  }

  if (!username) {
    showToast('请输入豆瓣用户名', 'error');
    return;
  }

  await chrome.storage.sync.set({
    doubanAuthToken: authToken,
    doubanBatchUsername: username,
    workerUrl
  });

  showToast('批量同步配置已保存', 'success');
}

async function loadXyzBatchSyncConfig() {
  const config = await chrome.storage.sync.get(['xyzRefreshToken', 'xyzDeviceId']);
  if (config.xyzRefreshToken) {
    const refreshInput = document.getElementById('xyz-refresh-token');
    if (refreshInput) refreshInput.value = config.xyzRefreshToken;
  }
  if (config.xyzDeviceId) {
    const deviceIdInput = document.getElementById('xyz-device-id');
    if (deviceIdInput) deviceIdInput.value = config.xyzDeviceId;
  }
}

async function saveXyzBatchSyncConfig() {
  const refreshToken = document.getElementById('xyz-refresh-token').value.trim();
  const deviceId = document.getElementById('xyz-device-id').value.trim();

  if (!refreshToken) {
    showToast('请输入小宇宙 Refresh Token', 'error');
    return;
  }

  if (!deviceId) {
    showToast('请输入或生成 Device ID', 'error');
    return;
  }

  const uuidRegex = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
  if (!uuidRegex.test(deviceId)) {
    showToast('Device ID 格式不正确，应为 UUID 格式', 'error');
    return;
  }

  await chrome.storage.sync.set({
    xyzRefreshToken: refreshToken,
    xyzDeviceId: deviceId,
    xyzAccessToken: ''
  });

  showToast('小宇宙配置已保存', 'success');
  
  if (typeof initXyzBatchSyncUI === 'function') {
    initXyzBatchSyncUI();
  }
}
