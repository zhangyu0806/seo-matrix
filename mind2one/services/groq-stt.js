async function groqSttTranscribe(apiKey, audioUrl, model = 'whisper-large-v3') {
  console.log('[Groq STT] Starting transcription:', { audioUrl, model });

  try {
    console.log('[Groq STT] Downloading audio file...');
    const audioResponse = await fetch(audioUrl);
    
    if (!audioResponse.ok) {
      throw new Error(`下载音频失败: HTTP ${audioResponse.status}`);
    }

    const audioBlob = await audioResponse.blob();
    const fileSizeMB = audioBlob.size / (1024 * 1024);
    
    console.log('[Groq STT] Audio downloaded, size:', fileSizeMB.toFixed(2), 'MB');

    if (fileSizeMB > 25) {
      throw new Error(`音频文件过大 (${fileSizeMB.toFixed(1)}MB)，Groq 限制最大 25MB。建议使用其他服务商。`);
    }

    const formData = new FormData();
    
    let filename = 'audio.mp3';
    const urlPath = new URL(audioUrl).pathname;
    const ext = urlPath.split('.').pop()?.toLowerCase();
    if (['mp3', 'mp4', 'mpeg', 'mpga', 'm4a', 'wav', 'webm'].includes(ext)) {
      filename = `audio.${ext}`;
    }
    
    formData.append('file', audioBlob, filename);
    formData.append('model', model);
    formData.append('language', 'zh');
    formData.append('response_format', 'verbose_json');

    console.log('[Groq STT] Uploading to Groq API...');
    
    const response = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`
      },
      body: formData
    });

    console.log('[Groq STT] Response status:', response.status);

    const responseText = await response.text();
    
    let result;
    try {
      result = JSON.parse(responseText);
    } catch (e) {
      throw new Error('Invalid JSON response: ' + responseText.substring(0, 200));
    }

    if (!response.ok) {
      const errorMsg = result.error?.message || result.message || `HTTP ${response.status}`;
      throw new Error(errorMsg);
    }

    const transcript = result.text || '';
    const segments = result.segments || [];
    const duration = result.duration || 0;

    console.log('[Groq STT] Transcription complete, length:', transcript.length);

    return {
      fullText: transcript,
      segments: segments,
      duration: duration,
      raw: result
    };

  } catch (error) {
    console.error('[Groq STT] Error:', error.name, error.message);
    
    if (error.message === 'Failed to fetch') {
      throw new Error('网络请求失败。请检查网络连接，可能需要科学上网访问 Groq。');
    }
    throw error;
  }
}

async function testGroqConnection(apiKey) {
  console.log('[Groq STT] Testing connection...');
  
  try {
    const response = await fetch('https://api.groq.com/openai/v1/models', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    });

    if (response.status === 401) {
      return { success: false, error: 'API Key 无效' };
    }

    if (response.ok) {
      const data = await response.json();
      const whisperModels = data.data?.filter(m => m.id.includes('whisper')) || [];
      return { 
        success: true, 
        message: '连接成功',
        models: whisperModels.map(m => m.id)
      };
    }

    return { success: false, error: `HTTP ${response.status}` };

  } catch (error) {
    console.error('[Groq STT] Test error:', error);
    return { 
      success: false, 
      error: error.message === 'Failed to fetch' 
        ? '无法连接到 Groq，请检查网络（可能需要科学上网）' 
        : error.message 
    };
  }
}

self.groqSttTranscribe = groqSttTranscribe;
self.testGroqConnection = testGroqConnection;
