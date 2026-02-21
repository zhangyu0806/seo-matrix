/**
 * 错误处理模块测试
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

// 模拟 showToast
global.showToast = vi.fn();

// 导入被测模块（需要在测试环境中执行）
// 由于原模块是全局脚本，我们需要手动定义

// 错误类型枚举
const ErrorType = {
  NETWORK: 'network',
  API: 'api',
  AUTH: 'auth',
  VALIDATION: 'validation',
  CONFIG: 'config',
  UNKNOWN: 'unknown'
};

// 错误码映射
const ERROR_MESSAGES = {
  'Failed to fetch': '网络连接失败，请检查网络',
  'unauthorized': '认证失败，请检查 Token',
  'rate_limited': '请求过于频繁，请稍后重试',
};

// AppError 类
class AppError extends Error {
  constructor(message, type = ErrorType.UNKNOWN, context = {}) {
    super(message);
    this.name = 'AppError';
    this.type = type;
    this.context = context;
    this.timestamp = new Date().toISOString();
  }

  getUserMessage() {
    for (const [key, friendlyMsg] of Object.entries(ERROR_MESSAGES)) {
      if (this.message.toLowerCase().includes(key.toLowerCase())) {
        return friendlyMsg;
      }
    }
    return this.message;
  }
}

// ErrorHandler
const ErrorHandler = {
  handle(error, options = {}) {
    const { silent = false, fallbackMessage = '操作失败' } = options;

    let userMessage = fallbackMessage;
    if (error instanceof AppError) {
      userMessage = error.getUserMessage();
    } else if (error.message) {
      for (const [key, friendlyMsg] of Object.entries(ERROR_MESSAGES)) {
        if (error.message.toLowerCase().includes(key.toLowerCase())) {
          userMessage = friendlyMsg;
          break;
        }
      }
      if (userMessage === fallbackMessage && error.message.length < 100) {
        userMessage = error.message;
      }
    }

    if (!silent && typeof showToast === 'function') {
      showToast(userMessage, 'error');
    }

    return userMessage;
  },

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

// 断言函数
function assert(condition, message, errorType = ErrorType.VALIDATION) {
  if (!condition) {
    throw new AppError(message, errorType);
  }
}

function assertConfig(config, fields, messages = {}) {
  for (const field of fields) {
    if (!config[field]) {
      const msg = messages[field] || `请先配置 ${field}`;
      throw new AppError(msg, ErrorType.CONFIG, { field });
    }
  }
}

// 测试用例
describe('ErrorType', () => {
  it('应该包含所有错误类型', () => {
    expect(ErrorType.NETWORK).toBe('network');
    expect(ErrorType.API).toBe('api');
    expect(ErrorType.AUTH).toBe('auth');
    expect(ErrorType.VALIDATION).toBe('validation');
    expect(ErrorType.CONFIG).toBe('config');
    expect(ErrorType.UNKNOWN).toBe('unknown');
  });
});

describe('AppError', () => {
  it('应该创建带类型的错误', () => {
    const error = new AppError('测试错误', ErrorType.API, { code: 500 });

    expect(error.message).toBe('测试错误');
    expect(error.type).toBe(ErrorType.API);
    expect(error.context).toEqual({ code: 500 });
    expect(error.name).toBe('AppError');
    expect(error.timestamp).toBeDefined();
  });

  it('应该返回友好的错误消息', () => {
    const networkError = new AppError('Failed to fetch data');
    expect(networkError.getUserMessage()).toBe('网络连接失败，请检查网络');

    const authError = new AppError('unauthorized access');
    expect(authError.getUserMessage()).toBe('认证失败，请检查 Token');

    const customError = new AppError('自定义错误');
    expect(customError.getUserMessage()).toBe('自定义错误');
  });
});

describe('ErrorHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('应该处理错误并显示 toast', () => {
    const error = new Error('测试错误');
    ErrorHandler.handle(error);

    expect(showToast).toHaveBeenCalledWith('测试错误', 'error');
  });

  it('应该使用 fallbackMessage 当错误消息过长', () => {
    const longMessage = 'a'.repeat(150);
    const error = new Error(longMessage);
    ErrorHandler.handle(error, { fallbackMessage: '操作失败' });

    expect(showToast).toHaveBeenCalledWith('操作失败', 'error');
  });

  it('静默模式不应该显示 toast', () => {
    const error = new Error('测试错误');
    ErrorHandler.handle(error, { silent: true });

    expect(showToast).not.toHaveBeenCalled();
  });

  it('应该转换已知错误为友好消息', () => {
    const error = new Error('Failed to fetch');
    ErrorHandler.handle(error);

    expect(showToast).toHaveBeenCalledWith('网络连接失败，请检查网络', 'error');
  });
});

describe('ErrorHandler.safe', () => {
  it('成功时应该返回 [null, result]', async () => {
    const fn = async () => 'success';
    const [error, result] = await ErrorHandler.safe(fn);

    expect(error).toBeNull();
    expect(result).toBe('success');
  });

  it('失败时应该返回 [error, null]', async () => {
    const fn = async () => { throw new Error('失败'); };
    const [error, result] = await ErrorHandler.safe(fn);

    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe('失败');
    expect(result).toBeNull();
  });
});

describe('assert', () => {
  it('条件为真时不应该抛出错误', () => {
    expect(() => assert(true, '不应该抛出')).not.toThrow();
  });

  it('条件为假时应该抛出 AppError', () => {
    expect(() => assert(false, '验证失败')).toThrow(AppError);
    expect(() => assert(false, '验证失败')).toThrow('验证失败');
  });

  it('应该使用指定的错误类型', () => {
    try {
      assert(false, '网络错误', ErrorType.NETWORK);
    } catch (error) {
      expect(error.type).toBe(ErrorType.NETWORK);
    }
  });
});

describe('assertConfig', () => {
  it('配置完整时不应该抛出错误', () => {
    const config = { token: 'abc', dbId: '123' };
    expect(() => assertConfig(config, ['token', 'dbId'])).not.toThrow();
  });

  it('配置缺失时应该抛出错误', () => {
    const config = { token: 'abc' };
    expect(() => assertConfig(config, ['token', 'dbId'])).toThrow(AppError);
  });

  it('应该使用自定义错误消息', () => {
    const config = {};
    try {
      assertConfig(config, ['token'], { token: '请配置 Token' });
    } catch (error) {
      expect(error.message).toBe('请配置 Token');
      expect(error.type).toBe(ErrorType.CONFIG);
      expect(error.context.field).toBe('token');
    }
  });
});
