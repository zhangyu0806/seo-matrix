async function deepgramSttTranscribe(apiKey, audioUrl, model = 'nova-2') {
  const url = `https://api.deepgram.com/v1/listen?model=${model}&language=zh&punctuate=true&smart_format=true`;

  console.log('[Deepgram STT] Transcribing:', { audioUrl, model });

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Token ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ url: audioUrl })
    });

    console.log('[Deepgram STT] Response status:', response.status);

    const responseText = await response.text();
    
    let result;
    try {
      result = JSON.parse(responseText);
    } catch (e) {
      throw new Error('Invalid JSON response: ' + responseText.substring(0, 200));
    }

    if (!response.ok) {
      throw new Error(result.err_msg || result.error || `HTTP ${response.status}`);
    }

    const transcript = result.results?.channels?.[0]?.alternatives?.[0]?.transcript || '';
    const words = result.results?.channels?.[0]?.alternatives?.[0]?.words || [];
    const duration = result.metadata?.duration || 0;

    console.log('[Deepgram STT] Transcription complete, length:', transcript.length);

    return {
      fullText: transcript,
      words: words,
      duration: duration,
      raw: result
    };

  } catch (error) {
    console.error('[Deepgram STT] Error:', error.name, error.message);
    
    if (error.message === 'Failed to fetch') {
      throw new Error('网络请求失败。请检查网络连接，可能需要科学上网访问 Deepgram。');
    }
    throw error;
  }
}

async function testDeepgramConnection(apiKey) {
  console.log('[Deepgram STT] Testing connection...');
  
  try {
    const response = await fetch('https://api.deepgram.com/v1/projects', {
      method: 'GET',
      headers: {
        'Authorization': `Token ${apiKey}`
      }
    });

    if (response.status === 401) {
      return { success: false, error: 'API Key 无效' };
    }

    if (response.ok) {
      const data = await response.json();
      return { 
        success: true, 
        message: '连接成功',
        projects: data.projects?.length || 0
      };
    }

    return { success: false, error: `HTTP ${response.status}` };

  } catch (error) {
    console.error('[Deepgram STT] Test error:', error);
    return { 
      success: false, 
      error: error.message === 'Failed to fetch' 
        ? '无法连接到 Deepgram，请检查网络（可能需要科学上网）' 
        : error.message 
    };
  }
}

self.deepgramSttTranscribe = deepgramSttTranscribe;
self.testDeepgramConnection = testDeepgramConnection;
