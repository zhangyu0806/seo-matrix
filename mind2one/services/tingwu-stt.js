async function tingwuSttSubmit(accessKeyId, accessKeySecret, audioUrl, appKey) {
  console.log('[Tingwu STT] Submitting task:', { audioUrl, appKey });

  const body = {
    Input: {
      SourceLanguage: 'cn',
      FileUrl: audioUrl
    },
    Parameters: {
      Transcription: {
        DiarizationEnabled: true,
        Diarization: { SpeakerCount: 0 }
      }
    }
  };

  if (appKey) {
    body.AppKey = appKey;
  }

  try {
    const result = await tingwuApiRequest(
      accessKeyId, 
      accessKeySecret, 
      'PUT', 
      '/openapi/tingwu/v2/tasks',
      { type: 'offline' },
      body
    );

    return {
      taskId: result.Data?.TaskId,
      taskKey: result.Data?.TaskKey,
      status: result.Data?.TaskStatus,
      requestId: result.RequestId
    };

  } catch (error) {
    console.error('[Tingwu STT] Submit error:', error);
    throw error;
  }
}

async function tingwuSttQuery(accessKeyId, accessKeySecret, taskId) {
  console.log('[Tingwu STT] Querying task:', taskId);

  try {
    const result = await tingwuApiRequest(
      accessKeyId,
      accessKeySecret,
      'GET',
      `/openapi/tingwu/v2/tasks/${taskId}`,
      {},
      null
    );

    return {
      taskId: result.Data?.TaskId,
      status: result.Data?.TaskStatus,
      result: result.Data?.Result,
      errorCode: result.Data?.ErrorCode,
      errorMessage: result.Data?.ErrorMessage,
      requestId: result.RequestId
    };

  } catch (error) {
    console.error('[Tingwu STT] Query error:', error);
    throw error;
  }
}

async function tingwuSttGetResult(transcriptionUrl) {
  console.log('[Tingwu STT] Fetching result from:', transcriptionUrl);

  try {
    const response = await fetch(transcriptionUrl);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const result = await response.json();

    let fullText = '';
    const paragraphs = result.Transcription?.Paragraphs || [];
    
    for (const para of paragraphs) {
      if (para.Words) {
        for (const word of para.Words) {
          fullText += word.Text || '';
        }
        fullText += '\n';
      }
    }

    if (!fullText && result.Transcription?.Text) {
      fullText = result.Transcription.Text;
    }

    return {
      fullText: fullText.trim(),
      paragraphs: paragraphs,
      raw: result
    };

  } catch (error) {
    console.error('[Tingwu STT] Get result error:', error);
    throw error;
  }
}

async function testTingwuConnection(accessKeyId, accessKeySecret) {
  console.log('[Tingwu STT] Testing connection...');
  
  if (!accessKeyId || !accessKeySecret) {
    return { success: false, error: '请输入 AccessKey ID 和 Secret' };
  }

  try {
    const testAudioUrl = 'https://dashscope.oss-cn-beijing.aliyuncs.com/samples/audio/paraformer/hello_world_female2.wav';
    
    const submitResult = await tingwuSttSubmit(accessKeyId, accessKeySecret, testAudioUrl);
    
    if (submitResult.taskId) {
      return { 
        success: true, 
        message: '连接成功，任务已提交',
        taskId: submitResult.taskId
      };
    }
    
    return { success: false, error: '提交任务失败' };

  } catch (error) {
    console.error('[Tingwu STT] Test error:', error);
    return { 
      success: false, 
      error: error.message 
    };
  }
}

async function tingwuApiRequest(accessKeyId, accessKeySecret, method, path, queryParams, body) {
  const host = 'tingwu.cn-beijing.aliyuncs.com';
  const version = '2023-09-30';
  
  const timestamp = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const nonce = crypto.randomUUID();

  const params = {
    ...queryParams,
    'Format': 'JSON',
    'Version': version,
    'AccessKeyId': accessKeyId,
    'SignatureMethod': 'HMAC-SHA1',
    'Timestamp': timestamp,
    'SignatureVersion': '1.0',
    'SignatureNonce': nonce
  };

  const sortedKeys = Object.keys(params).sort();
  const canonicalizedQueryString = sortedKeys
    .map(key => `${percentEncode(key)}=${percentEncode(params[key])}`)
    .join('&');

  const stringToSign = `${method}&${percentEncode('/')}&${percentEncode(canonicalizedQueryString)}`;
  
  const signature = await hmacSha1Base64(accessKeySecret + '&', stringToSign);
  params['Signature'] = signature;

  const queryString = Object.keys(params)
    .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
    .join('&');

  const url = `https://${host}${path}?${queryString}`;
  console.log('[Tingwu STT] Request:', method, path);

  const fetchOptions = {
    method: method,
    headers: {}
  };

  if (body) {
    fetchOptions.headers['Content-Type'] = 'application/json';
    fetchOptions.body = JSON.stringify(body);
  }

  const response = await fetch(url, fetchOptions);
  const responseText = await response.text();
  
  console.log('[Tingwu STT] Response status:', response.status);

  let result;
  try {
    result = JSON.parse(responseText);
  } catch (e) {
    throw new Error('Invalid JSON response: ' + responseText.substring(0, 200));
  }

  if (result.Code && result.Code !== '0' && result.Code !== 0) {
    throw new Error(result.Message || `Error code: ${result.Code}`);
  }

  return result;
}

function percentEncode(str) {
  return encodeURIComponent(str)
    .replace(/\+/g, '%20')
    .replace(/\*/g, '%2A')
    .replace(/%7E/g, '~');
}

async function hmacSha1Base64(key, message) {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(key);
  const messageData = encoder.encode(message);

  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign('HMAC', cryptoKey, messageData);
  return btoa(String.fromCharCode(...new Uint8Array(signature)));
}

self.tingwuSttSubmit = tingwuSttSubmit;
self.tingwuSttQuery = tingwuSttQuery;
self.tingwuSttGetResult = tingwuSttGetResult;
self.testTingwuConnection = testTingwuConnection;
