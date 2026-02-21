/**
 * 常量配置模块
 * 集中管理硬编码的 URL、超时时间、重试次数等配置
 */

// ==================== 外部服务 URL ====================

/**
 * 图片代理服务 URL（用于绕过豆瓣防盗链）
 * 默认使用公共 Cloudflare Worker，用户可在设置中自定义
 */
const DEFAULT_IMAGE_PROXY_URL = 'https://doubanicon.zhangyu0806.workers.dev';

// ==================== 超时和重试配置 ====================

/**
 * STT 语音识别最大等待时间（秒）
 */
const STT_MAX_WAIT_SECONDS = 180;

/**
 * STT 轮询间隔（毫秒）
 */
const STT_POLL_INTERVAL_MS = 1500;

/**
 * API 请求默认超时（毫秒）
 */
const API_TIMEOUT_MS = 30000;

// ==================== 分页和限制 ====================

/**
 * 微信读书书架最大获取页数（防止无限循环）
 */
const WEREAD_MAX_PAGES = 100;

/**
 * 微信读书每批处理数量
 */
const WEREAD_BATCH_SIZE = 10;

/**
 * Notion 数据库查询每页数量
 */
const NOTION_PAGE_SIZE = 100;

// ==================== AI 配置 ====================

/**
 * AI 默认 temperature
 */
const AI_DEFAULT_TEMPERATURE = 0.3;

/**
 * AI 默认 max_tokens
 */
const AI_DEFAULT_MAX_TOKENS = 1000;

/**
 * AI 播客分析 max_tokens（需要更多输出）
 */
const AI_PODCAST_MAX_TOKENS = 2048;

// ==================== 工具函数 ====================

/**
 * 获取图片代理 URL（优先使用用户配置）
 */
async function getImageProxyUrl() {
  try {
    const config = await chrome.storage.sync.get(['imageProxyUrl']);
    return config.imageProxyUrl || DEFAULT_IMAGE_PROXY_URL;
  } catch {
    return DEFAULT_IMAGE_PROXY_URL;
  }
}
