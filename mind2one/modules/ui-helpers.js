/**
 * UI 工具函数模块
 * 提供 Toast 提示、状态更新、格式化等通用 UI 功能
 */

/**
 * 显示 Toast 提示
 */
function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = `toast ${type}`;
  setTimeout(() => toast.classList.add('hidden'), 3000);
}

/**
 * 切换密码显示/隐藏
 */
function togglePassword(inputId) {
  const input = document.getElementById(inputId);
  input.type = input.type === 'password' ? 'text' : 'password';
}

/**
 * 更新连接状态显示
 */
function updateConnectionStatus(config) {
  const status = document.getElementById('connection-status');
  const footerStatus = document.getElementById('notion-status');
  const isConfigured = config.notionToken && (config.bookDatabaseId || config.movieDatabaseId || config.podcastDatabaseId);

  // 更新设置页面的状态
  if (status) {
    if (isConfigured) {
      status.textContent = '已配置';
      status.className = 'badge badge-success';
    } else {
      status.textContent = '未配置';
      status.className = 'badge badge-error';
    }
  }

  // 更新底部状态栏
  if (footerStatus) {
    const dot = footerStatus.querySelector('.status-dot');
    const text = footerStatus.querySelector('.status-text');
    if (isConfigured) {
      if (dot) dot.className = 'status-dot connected';
      if (text) text.textContent = 'Notion 已连接';
    } else {
      if (dot) dot.className = 'status-dot disconnected';
      if (text) text.textContent = '未配置 Notion';
    }
  }
}

/**
 * 格式化时长（秒 -> HH:MM:SS 或 MM:SS）
 */
function formatDuration(seconds) {
  if (!seconds) return '';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/**
 * 格式化时间（秒 -> MM:SS）
 */
function formatTime(seconds) {
  if (!seconds || isNaN(seconds)) return '00:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

/**
 * 格式化数字（超过 1 万显示为 X.X 万）
 */
function formatNumber(num) {
  if (!num) return '0';
  if (num >= 10000) {
    return (num / 10000).toFixed(1) + '万';
  }
  return num.toString();
}

/**
 * 格式化日期（时间戳 -> M/D）
 */
function formatDate(timestamp) {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

/**
 * 提取数据库 ID（从 URL 或原始 ID）
 */
function extractDatabaseId(input) {
  const match = input.match(/([0-9a-f]{32})|([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
  return match ? match[0].replace(/-/g, '') : input;
}
