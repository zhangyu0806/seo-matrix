/**
 * 全局类型定义
 * 为 Chrome 扩展提供类型支持
 */

// ==================== 消息类型 ====================

/** 消息类型枚举 */
declare const MSG: {
  readonly PING: 'PING';
  readonly API_REQUEST: 'API_REQUEST';
  readonly FETCH_HTML: 'FETCH_HTML';
  readonly GET_CONFIG: 'GET_CONFIG';
  readonly WEREAD_SEARCH: 'WEREAD_SEARCH';
  readonly WEREAD_CHECK_LOGIN: 'WEREAD_CHECK_LOGIN';
  readonly WEREAD_LOGOUT: 'WEREAD_LOGOUT';
  readonly WEREAD_SEARCH_BOOKS: 'WEREAD_SEARCH_BOOKS';
  readonly WEREAD_GET_SHELF: 'WEREAD_GET_SHELF';
  readonly WEREAD_GET_NOTES: 'WEREAD_GET_NOTES';
  readonly XYZ_SEARCH: 'XYZ_SEARCH';
  readonly XYZ_GET_EPISODE: 'XYZ_GET_EPISODE';
  readonly XYZ_GET_PODCAST_EPISODES: 'XYZ_GET_PODCAST_EPISODES';
  readonly XYZ_REFRESH_TOKEN: 'XYZ_REFRESH_TOKEN';
  readonly XYZ_SEND_CODE: 'XYZ_SEND_CODE';
  readonly XYZ_LOGIN: 'XYZ_LOGIN';
  readonly DASHSCOPE_STT_SUBMIT: 'DASHSCOPE_STT_SUBMIT';
  readonly DASHSCOPE_STT_QUERY: 'DASHSCOPE_STT_QUERY';
  readonly DASHSCOPE_STT_GET_RESULT: 'DASHSCOPE_STT_GET_RESULT';
  readonly TAVILY_FETCH_NEWS: 'TAVILY_FETCH_NEWS';
  readonly TAVILY_TEST: 'TAVILY_TEST';
  readonly NEWS_SETUP_AUTO_SYNC: 'NEWS_SETUP_AUTO_SYNC';
  readonly NEWS_GET_SYNC_STATUS: 'NEWS_GET_SYNC_STATUS';
};

// ==================== 错误处理 ====================

/** 错误类型 */
declare const ErrorType: {
  readonly NETWORK: 'network';
  readonly API: 'api';
  readonly AUTH: 'auth';
  readonly VALIDATION: 'validation';
  readonly CONFIG: 'config';
  readonly UNKNOWN: 'unknown';
};

type ErrorTypeValue = typeof ErrorType[keyof typeof ErrorType];

/** 应用错误类 */
declare class AppError extends Error {
  type: ErrorTypeValue;
  context: Record<string, unknown>;
  timestamp: string;
  constructor(message: string, type?: ErrorTypeValue, context?: Record<string, unknown>);
  getUserMessage(): string;
}

/** 错误处理器 */
declare const ErrorHandler: {
  handle(error: Error, options?: {
    silent?: boolean;
    fallbackMessage?: string;
    context?: string;
  }): string;
  log(error: Error, context?: string): void;
  wrap<T extends (...args: any[]) => Promise<any>>(
    fn: T,
    options?: { silent?: boolean; fallbackMessage?: string; context?: string }
  ): T;
  safe<T>(
    fn: () => Promise<T>,
    options?: { silent?: boolean; fallbackMessage?: string; context?: string }
  ): Promise<[Error | null, T | null]>;
};

/** 创建错误的工厂函数 */
declare const createError: {
  network(message: string, context?: Record<string, unknown>): AppError;
  api(message: string, context?: Record<string, unknown>): AppError;
  auth(message: string, context?: Record<string, unknown>): AppError;
  validation(message: string, context?: Record<string, unknown>): AppError;
  config(message: string, context?: Record<string, unknown>): AppError;
};

/** 断言函数 */
declare function assert(condition: unknown, message: string, errorType?: ErrorTypeValue): asserts condition;

/** 配置断言 */
declare function assertConfig(
  config: Record<string, unknown>,
  fields: string[],
  messages?: Record<string, string>
): void;

// ==================== UI 辅助函数 ====================

/** 显示 Toast 消息 */
declare function showToast(message: string, type?: 'success' | 'error' | 'warning' | 'info'): void;

/** 切换密码可见性 */
declare function togglePassword(inputId: string, btn: HTMLElement): void;

/** 更新连接状态 */
declare function updateConnectionStatus(elementId: string, success: boolean, message?: string): void;

/** 格式化时长 */
declare function formatDuration(isoDuration: string | null | undefined): string;

/** 格式化时间（秒转 mm:ss） */
declare function formatTime(seconds: number): string;

/** 格式化数字 */
declare function formatNumber(num: number): string;

/** 格式化日期 */
declare function formatDate(dateStr: string | Date): string;

/** 提取数据库 ID */
declare function extractDatabaseId(input: string): string | null;

// ==================== 解析器辅助函数 ====================

/** 代理图片 URL */
declare function proxyImageUrl(url: string | null | undefined): string;

/** 获取用户评分 */
declare function getUserRating(): string | null;

/** 获取用户状态 */
declare function getUserStatus(): '看过' | '在看' | '想看' | null;

/** 提取信息 */
declare function extractInfo(container: Element, label: string): string;

/** 提取多个信息 */
declare function extractInfoMultiple(container: Element, label: string): string[];

/** 提取简介 */
declare function extractSummary(): string;

/** 解析数量（支持万/亿） */
declare function parseCount(text: string | null | undefined): number;

// ==================== 常量 ====================

declare const DEFAULT_IMAGE_PROXY_URL: string;
declare const STT_MAX_WAIT_SECONDS: number;
declare const STT_POLL_INTERVAL_MS: number;
declare const API_TIMEOUT_MS: number;
declare const WEREAD_MAX_PAGES: number;
declare const WEREAD_BATCH_SIZE: number;
declare const NOTION_PAGE_SIZE: number;
declare const AI_DEFAULT_TEMPERATURE: number;
declare const AI_DEFAULT_MAX_TOKENS: number;
declare const AI_PODCAST_MAX_TOKENS: number;

/** 获取图片代理 URL */
declare function getImageProxyUrl(): Promise<string>;

// ==================== DOM 辅助函数 ====================

/** 转义 HTML */
declare function escapeHtml(text: string | null | undefined): string;

/** 创建安全元素 */
declare function createSafeElement(
  tag: string,
  attrs?: Record<string, unknown>,
  children?: (string | Element | null)[]
): HTMLElement;
