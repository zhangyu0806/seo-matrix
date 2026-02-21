async function handleApiRequest(data) {
  const { url, method, headers, body } = data;

  const options = {
    method: method || 'GET',
    headers: headers || {}
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(url, options);

  // 检查响应类型，避免非 JSON 响应导致解析失败
  const contentType = response.headers.get('content-type') || '';
  let responseData;

  if (contentType.includes('application/json')) {
    responseData = await response.json();
  } else {
    // 非 JSON 响应，尝试获取文本
    const text = await response.text();
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${text.substring(0, 200)}`);
    }
    // 尝试解析为 JSON（某些 API 不设置正确的 content-type）
    try {
      responseData = JSON.parse(text);
    } catch {
      throw new Error(`非 JSON 响应: ${text.substring(0, 200)}`);
    }
  }

  if (!response.ok) {
    let errorMsg = responseData.message || responseData.error?.message || `HTTP ${response.status}`;

    if (responseData.code === 'validation_error' && responseData.message) {
      errorMsg = `验证错误: ${responseData.message}`;
      console.error('[Notion API] 验证错误详情:', JSON.stringify(responseData, null, 2));
    }

    throw new Error(errorMsg);
  }

  return responseData;
}

async function fetchHtml(url) {
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8'
    }
  });
  
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  
  return await response.text();
}
