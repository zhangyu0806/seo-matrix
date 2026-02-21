const ENDPOINTS = {
  primary: 'https://wx.wxw.ac.cn',
  fallback: 'https://junian-auth.zhangyu0806.workers.dev'
};

let cachedEndpoint = null;
let cacheExpiry = 0;

async function getWorkingEndpoint() {
  if (cachedEndpoint && Date.now() < cacheExpiry) {
    return cachedEndpoint;
  }
  
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);
    const response = await fetch(`${ENDPOINTS.primary}/health`, { 
      signal: controller.signal,
      mode: 'cors'
    });
    clearTimeout(timeoutId);
    
    if (response.ok) {
      cachedEndpoint = ENDPOINTS.primary;
    } else {
      cachedEndpoint = ENDPOINTS.fallback;
    }
  } catch {
    cachedEndpoint = ENDPOINTS.fallback;
  }
  
  cacheExpiry = Date.now() + 60 * 60 * 1000;
  return cachedEndpoint;
}

const TOKEN_KEY = 'junian_auth_token';
const USER_KEY = 'junian_user';

/**
 * 使用验证码登录
 * @param {string} code - 6位验证码（从微信公众号获取）
 * @returns {Promise<{success: boolean, user?: object, error?: string}>}
 */
async function login(code) {
  try {
    const endpoint = await getWorkingEndpoint();
    const response = await fetch(`${endpoint}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code })
    });
    
    const result = await response.json();
    
    if (result.success) {
      // 存储 token 和用户信息
      await chrome.storage.local.set({
        [TOKEN_KEY]: result.token,
        [USER_KEY]: result.user
      });
    }
    
    return result;
  } catch (error) {
    console.error('[AuthService] Login error:', error);
    return { success: false, error: '网络错误，请重试' };
  }
}

/**
 * 获取当前用户信息和配额
 * @returns {Promise<{success: boolean, user?: object, remaining?: object, error?: string}>}
 */
async function getMe() {
  try {
    const token = await getToken();
    if (!token) {
      return { success: false, error: '未登录' };
    }
    
    const endpoint = await getWorkingEndpoint();
    const response = await fetch(`${endpoint}/api/auth/me`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    const result = await response.json();
    
    if (result.success) {
      // 更新本地用户信息
      await chrome.storage.local.set({ [USER_KEY]: result.user });
    } else if (result.error === '未登录或登录已过期') {
      // Token 过期，清除本地存储
      await logout();
    }
    
    return result;
  } catch (error) {
    console.error('[AuthService] GetMe error:', error);
    return { success: false, error: '网络错误' };
  }
}

/**
 * 检查是否可以使用某功能
 * @param {string} feature - 功能名称 (douban_sync, weread_sync, xyz_sync, ai_tag, stt, news_sync)
 * @returns {Promise<{allowed: boolean, remaining: number, reason?: string}>}
 */
async function checkUsage(feature) {
  try {
    const token = await getToken();
    if (!token) {
      return { allowed: false, remaining: 0, reason: '请先登录' };
    }
    
    const endpoint = await getWorkingEndpoint();
    const response = await fetch(`${endpoint}/api/usage/check`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ feature })
    });
    
    const result = await response.json();
    return result.success ? result : { allowed: false, remaining: 0, reason: result.error };
  } catch (error) {
    console.error('[AuthService] CheckUsage error:', error);
    // 网络错误时允许使用（优雅降级）
    return { allowed: true, remaining: -1, reason: '离线模式' };
  }
}

/**
 * 记录功能使用
 * @param {string} feature - 功能名称
 * @returns {Promise<{success: boolean, remaining?: number}>}
 */
async function recordUsage(feature) {
  try {
    const token = await getToken();
    if (!token) {
      return { success: false };
    }
    
    const endpoint = await getWorkingEndpoint();
    const response = await fetch(`${endpoint}/api/usage/record`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ feature })
    });
    
    return await response.json();
  } catch (error) {
    console.error('[AuthService] RecordUsage error:', error);
    return { success: false };
  }
}

/**
 * 登出
 */
async function logout() {
  await chrome.storage.local.remove([TOKEN_KEY, USER_KEY]);
}

/**
 * 获取存储的 Token
 * @returns {Promise<string|null>}
 */
async function getToken() {
  const result = await chrome.storage.local.get(TOKEN_KEY);
  return result[TOKEN_KEY] || null;
}

/**
 * 获取存储的用户信息
 * @returns {Promise<object|null>}
 */
async function getUser() {
  const result = await chrome.storage.local.get(USER_KEY);
  return result[USER_KEY] || null;
}

/**
 * 检查是否已登录
 * @returns {Promise<boolean>}
 */
async function isLoggedIn() {
  const token = await getToken();
  return !!token;
}

// 导出
window.AuthService = {
  login,
  logout,
  getMe,
  getUser,
  getToken,
  isLoggedIn,
  checkUsage,
  recordUsage,
  getWorkingEndpoint,
  ENDPOINTS
};

// 也支持 ES module 导出（如果环境支持）
if (typeof module !== 'undefined' && module.exports) {
  module.exports = window.AuthService;
}
