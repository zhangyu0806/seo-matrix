async function dashscopeSttSubmit(apiKey, model, fileUrls) {
  const url = 'https://dashscope.aliyuncs.com/api/v1/services/audio/asr/transcription';
  
  const body = {
    model: model || 'paraformer-v2',
    input: {
      file_urls: fileUrls
    },
    parameters: {
      language_hints: ['zh', 'en']
    }
  };

  console.log('[DashScope STT] Submitting task:', { model, fileUrls, url });

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'X-DashScope-Async': 'enable'
      },
      body: JSON.stringify(body)
    });

    console.log('[DashScope STT] Response status:', response.status);
    console.log('[DashScope STT] Response headers:', [...response.headers.entries()]);

    const responseText = await response.text();
    console.log('[DashScope STT] Response text:', responseText);

    let result;
    try {
      result = JSON.parse(responseText);
    } catch (e) {
      throw new Error('Invalid JSON response: ' + responseText.substring(0, 200));
    }

    if (!response.ok || result.code) {
      throw new Error(result.message || `HTTP ${response.status}`);
    }

    return {
      taskId: result.output?.task_id,
      requestId: result.request_id
    };

  } catch (error) {
    console.error('[DashScope STT] Submit error:', error.name, error.message);
    console.error('[DashScope STT] Error stack:', error.stack);
    
    if (error.message === 'Failed to fetch') {
      throw new Error('网络请求失败。可能原因：1) 网络连接问题 2) 代理/VPN 干扰 3) 防火墙阻止。请检查网络后重试。');
    }
    throw error;
  }
}

async function dashscopeSttQuery(apiKey, taskId) {
  try {
    const url = `https://dashscope.aliyuncs.com/api/v1/tasks/${taskId}`;

    console.log('[DashScope STT] Querying task:', taskId);

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    });

    const result = await response.json();
    console.log('[DashScope STT] Query response:', result);

    if (!response.ok || result.code) {
      throw new Error(result.message || `HTTP ${response.status}`);
    }

    const output = result.output || {};
    const taskStatus = output.task_status;

    return {
      status: taskStatus,
      taskId: output.task_id,
      results: output.results || [],
      message: output.message
    };

  } catch (error) {
    console.error('[DashScope STT] Query error:', error);
    throw error;
  }
}

async function dashscopeSttGetResult(transcriptionUrl) {
  try {
    console.log('[DashScope STT] Fetching result from:', transcriptionUrl);

    const response = await fetch(transcriptionUrl);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const result = await response.json();
    console.log('[DashScope STT] Result:', result);

    return result;

  } catch (error) {
    console.error('[DashScope STT] Get result error:', error);
    throw error;
  }
}

async function testDashScopeNetwork(apiKey) {
  console.log('========== 测试 DashScope 网络连接 ==========');
  
  const testUrl = 'https://dashscope.aliyuncs.com/api/v1/services/audio/asr/transcription';
  
  try {
    console.log('1. 测试基本网络连接...');
    
    const testResponse = await fetch('https://dashscope.aliyuncs.com/', {
      method: 'HEAD'
    }).catch(e => ({ error: e.message }));
    
    if (testResponse.error) {
      console.error('基本网络连接失败:', testResponse.error);
      return { success: false, error: '无法连接到 dashscope.aliyuncs.com，请检查网络' };
    }
    
    console.log('2. 基本网络连接成功，测试 API 端点...');
    
    const apiResponse = await fetch(testUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'X-DashScope-Async': 'enable'
      },
      body: JSON.stringify({
        model: 'paraformer-v2',
        input: { file_urls: [] }
      })
    });
    
    const responseText = await apiResponse.text();
    console.log('3. API 响应状态:', apiResponse.status);
    console.log('4. API 响应内容:', responseText);
    
    return { 
      success: true, 
      status: apiResponse.status,
      response: responseText,
      message: '网络连接正常，API 可达'
    };
    
  } catch (error) {
    console.error('网络测试失败:', error);
    return { 
      success: false, 
      error: error.message,
      hint: '可能原因：1) 网络问题 2) 代理/VPN 干扰 3) 防火墙阻止'
    };
  }
}

self.testDashScopeNetwork = testDashScopeNetwork;
