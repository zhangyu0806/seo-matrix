/**
 * 统一错误处理模块
 * 提供一致的错误处理、日志记录和用户提示
 */

// 错误类型枚举
const ErrorType = {
  NETWORK: 'network',      // 网络错误
  API: 'api',              // API 调用错误
  AUTH: 'auth',            // 认证错误
  VALIDATION: 'validation', // 验证错误
  CONFIG: 'config',        // 配置错误
  UNKNOWN: 'unknown'       // 未知错误
};

// 错误码映射到用户友好消息
const ERROR_MESSAGES = {
  // 网络错误
  'Failed to fetch': '网络连接失败，请检查网络',
  'NetworkError': '网络错误，请稍后重试',
  'timeout': '请求超时，请稍后重试',

  // Notion API 错误
  'unauthorized': '认证失败，请检查 Token',
  'invalid_api_key': 'API Key 无效',
  'object_not_found': '数据库不存在或无权限访问',
  'rate_limited': '请求过于频繁，请稍后重试',
  'validation_error': '数据格式错误',

  // AI API 错误
  'insufficient_quota': 'API 额度不足',
  'model_not_found': '模型不存在',
  'context_length_exceeded': '内容过长，请缩短后重试',

  // 通用错误
  'config_missing': '请先完成配置',
  'no_data': '没有找到数据'
};

/**
 * 应用错误类
 * 用于创建带有类型和上下文的错误
 */
class AppError extends Error {
  constructor(message, type = ErrorType.UNKNOWN, context = {}) {
    super(message);
    this.name = 'AppError';
    this.type = type;
    this.context = context;
    this.timestamp = new Date().toISOString();
  }

  /**
   * 获取用户友好的错误消息
   */
  getUserMessage() {
    // 先检查是否有预定义的友好消息
    for (const [key, friendlyMsg] of Object.entries(ERROR_MESSAGES)) {
      if (this.message.toLowerCase().includes(key.toLowerCase())) {
        return friendlyMsg;
      }
    }
    // 返回原始消息
    return this.message;
  }
}

/**
 * 错误处理器
 */
const ErrorHandler = {
  /**
   * 处理错误并显示给用户
   * @param {Error} error - 错误对象
   * @param {Object} options - 选项
   * @param {boolean} options.silent - 是否静默（不显示 toast）
   * @param {string} options.fallbackMessage - 备用消息
   * @param {string} options.context - 错误上下文（用于日志）
   */
  handle(error, options = {}) {
    const { silent = false, fallbackMessage = '操作失败', context = '' } = options;

    // 记录日志
    this.log(error, context);

    // 获取用户友好消息
    let userMessage = fallbackMessage;
    if (error instanceof AppError) {
      userMessage = error.getUserMessage();
    } else if (error.message) {
      // 尝试匹配预定义消息
      for (const [key, friendlyMsg] of Object.entries(ERROR_MESSAGES)) {
        if (error.message.toLowerCase().includes(key.toLowerCase())) {
          userMessage = friendlyMsg;
          break;
        }
      }
      // 如果没有匹配，使用原始消息（但限制长度）
      if (userMessage === fallbackMessage && error.message.length < 100) {
        userMessage = error.message;
      }
    }

    // 显示给用户
    if (!silent && typeof showToast === 'function') {
      showToast(userMessage, 'error');
    }

    return userMessage;
  },

  /**
   * 记录错误日志
   */
  log(error, context = '') {
    const logData = {
      timestamp: new Date().toISOString(),
      context,
      message: error.message,
      stack: error.stack
    };

    if (error instanceof AppError) {
      logData.type = error.type;
      logData.errorContext = error.context;
    }

    console.error(`[Error]${context ? ' ' + context + ':' : ''}`, error.message);

    // 开发模式下打印完整堆栈
    if (console.debug) {
      console.debug('[Error Details]', logData);
    }
  },

  /**
   * 包装异步函数，自动处理错误
   * @param {Function} fn - 异步函数
   * @param {Object} options - 错误处理选项
   * @returns {Function} 包装后的函数
   */
  wrap(fn, options = {}) {
    return async (...args) => {
      try {
        return await fn(...args);
      } catch (error) {
        this.handle(error, options);
        throw error; // 重新抛出，让调用者可以处理
      }
    };
  },

  /**
   * 安全执行异步操作
   * @param {Function} fn - 异步函数
   * @param {Object} options - 选项
   * @returns {Promise<[Error|null, any]>} [error, result] 元组
   */
  async safe(fn, options = {}) {
    try {
      const result = await fn();
      return [null, result];
    } catch (error) {
      this.handle(error, { ...options, silent: options.silent ?? true });
      return [error, null];
    }
  }
};

/**
 * 创建特定类型的错误
 */
const createError = {
  network: (message, context) => new AppError(message, ErrorType.NETWORK, context),
  api: (message, context) => new AppError(message, ErrorType.API, context),
  auth: (message, context) => new AppError(message, ErrorType.AUTH, context),
  validation: (message, context) => new AppError(message, ErrorType.VALIDATION, context),
  config: (message, context) => new AppError(message, ErrorType.CONFIG, context)
};

/**
 * 断言函数，用于验证条件
 */
function assert(condition, message, errorType = ErrorType.VALIDATION) {
  if (!condition) {
    throw new AppError(message, errorType);
  }
}

/**
 * 断言配置存在
 */
function assertConfig(config, fields, messages = {}) {
  for (const field of fields) {
    if (!config[field]) {
      const msg = messages[field] || `请先配置 ${field}`;
      throw new AppError(msg, ErrorType.CONFIG, { field });
    }
  }
}
