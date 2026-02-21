// 阿里云录音文件识别 API 处理模块
// 文档: https://help.aliyun.com/document_detail/90727.html

/**
 * 阿里云录音文件识别处理器
 */
class AliyunSTTProcessor {
  constructor(accessKeyId, accessKeySecret) {
    this.accessKeyId = accessKeyId;
    this.accessKeySecret = accessKeySecret;
    this.endpoint = 'https://nls-meta.cn-shanghai.aliyuncs.com';
    this.gatewayUrl = 'https://nls-gateway-cn-shanghai.aliyuncs.com/stream/v1/asr';
  }

  /**
   * 提交录音文件识别任务
   * @param {string} audioUrl - 音频文件的URL（必须是公网可访问的URL）
   * @param {Object} options - 识别选项
   * @returns {Promise<string>} - 任务ID
   */
  async submitTask(audioUrl, options = {}) {
    const {
      format = 'mp3',  // 音频格式: mp3, wav, m4a等
      sampleRate = 16000,  // 采样率
      enableWords = true,  // 是否返回词级别时间戳
      enablePunctuation = true,  // 是否添加标点
      enableITN = true,  // 是否启用逆文本标准化（如"一千"转为"1000"）
    } = options;

    const params = {
      appkey: this.accessKeyId,
      file_link: audioUrl,
      version: '4.0',
      enable_words: enableWords,
      enable_punctuation: enablePunctuation,
      enable_inverse_text_normalization: enableITN,
      format: format,
      sample_rate: sampleRate,
    };

    try {
      // 通过background script发送请求（需要签名）
      const response = await chrome.runtime.sendMessage({
        type: MSG.DASHSCOPE_STT_SUBMIT,
        data: {
          accessKeyId: this.accessKeyId,
          accessKeySecret: this.accessKeySecret,
          params: params
        }
      });

      if (!response.success) {
        throw new Error(response.error || '提交任务失败');
      }

      return response.data.taskId;
    } catch (error) {
      console.error('Submit STT task failed:', error);
      throw error;
    }
  }

  /**
   * 查询识别任务状态
   * @param {string} taskId - 任务ID
   * @returns {Promise<Object>} - 任务状态和结果
   */
  async queryTaskStatus(taskId) {
    try {
      const response = await chrome.runtime.sendMessage({
        type: MSG.DASHSCOPE_STT_QUERY,
        data: {
          accessKeyId: this.accessKeyId,
          accessKeySecret: this.accessKeySecret,
          taskId: taskId
        }
      });

      if (!response.success) {
        throw new Error(response.error || '查询任务失败');
      }

      return response.data;
    } catch (error) {
      console.error('Query STT task failed:', error);
      throw error;
    }
  }

  /**
   * 轮询等待任务完成
   * @param {string} taskId - 任务ID
   * @param {Function} onProgress - 进度回调函数
   * @param {number} maxWaitTime - 最大等待时间（毫秒），默认30分钟
   * @returns {Promise<Object>} - 识别结果
   */
  async waitForCompletion(taskId, onProgress = null, maxWaitTime = 30 * 60 * 1000) {
    const startTime = Date.now();
    const pollInterval = 5000; // 5秒轮询一次

    while (Date.now() - startTime < maxWaitTime) {
      const status = await this.queryTaskStatus(taskId);

      if (onProgress) {
        onProgress(status);
      }

      if (status.status === 'SUCCESS') {
        return this.parseResult(status.result);
      } else if (status.status === 'FAILED') {
        throw new Error(status.error || '识别任务失败');
      }

      // 等待后继续轮询
      await new Promise(resolve => setTimeout(resolve, pollInterval));
    }

    throw new Error('识别任务超时');
  }

  /**
   * 解析识别结果
   * @param {string} resultUrl - 结果文件URL
   * @returns {Promise<Object>} - 解析后的结果
   */
  async parseResult(resultUrl) {
    try {
      const response = await fetch(resultUrl);
      if (!response.ok) {
        throw new Error('获取识别结果失败');
      }

      const result = await response.json();

      // 提取完整文本
      let fullText = '';
      const sentences = [];

      if (result.sentences) {
        for (const sentence of result.sentences) {
          fullText += sentence.text;
          sentences.push({
            text: sentence.text,
            beginTime: sentence.begin_time,
            endTime: sentence.end_time,
            words: sentence.words || []
          });
        }
      }

      return {
        fullText: fullText,
        sentences: sentences,
        raw: result
      };
    } catch (error) {
      console.error('Parse STT result failed:', error);
      throw error;
    }
  }

  /**
   * 一键执行：提交任务并等待完成
   * @param {string} audioUrl - 音频URL
   * @param {Object} options - 识别选项
   * @param {Function} onProgress - 进度回调
   * @returns {Promise<Object>} - 识别结果
   */
  async processAudio(audioUrl, options = {}, onProgress = null) {
    // 提交任务
    if (onProgress) {
      onProgress({ stage: 'submitting', message: '正在提交识别任务...' });
    }

    const taskId = await this.submitTask(audioUrl, options);

    if (onProgress) {
      onProgress({ stage: 'processing', message: '任务已提交，等待处理中...', taskId });
    }

    // 等待完成
    const result = await this.waitForCompletion(taskId, (status) => {
      if (onProgress) {
        onProgress({
          stage: 'processing',
          message: `处理中: ${status.status}`,
          taskId,
          status: status.status
        });
      }
    });

    if (onProgress) {
      onProgress({ stage: 'completed', message: '识别完成！', result });
    }

    return result;
  }
}

// 导出给其他脚本使用
if (typeof window !== 'undefined') {
  window.AliyunSTTProcessor = AliyunSTTProcessor;
}
