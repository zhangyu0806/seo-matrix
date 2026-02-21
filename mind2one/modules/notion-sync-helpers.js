/**
 * Notion 同步共享函数
 *
 * 提取自 batch-sync-ui.js, xyz-batch-sync-ui.js, content/notion-sync.js
 * 避免重复代码，统一维护
 */

/**
 * 带重试的 Notion API 请求
 * 自动处理 429 (Rate Limit) 和 5xx 错误，支持 Retry-After 头
 * @param {string} url - 请求 URL
 * @param {object} init - fetch 选项
 * @returns {Promise<Response>} 成功的响应对象
 */
async function notionFetchWithRetry(url, init) {
  const maxAttempts = 6;
  let lastError;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch(url, init);

      if (res.status === 429 || (res.status >= 500 && res.status <= 599)) {
        const retryAfter = res.headers.get('Retry-After');
        const base = retryAfter ? Number(retryAfter) * 1000 : 400 * attempt;
        const jitter = Math.floor(Math.random() * 200);
        await new Promise(r => setTimeout(r, base + jitter));
        continue;
      }

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Notion API ${res.status}: ${text}`);
      }

      return res;
    } catch (e) {
      lastError = e;
      if (e.message && e.message.startsWith('Notion API ')) {
        // 非重试类错误（如 400、401、404），直接抛出
        throw e;
      }
      // 网络错误等，重试
      await new Promise(r => setTimeout(r, 200 * attempt));
    }
  }

  throw lastError || new Error('Notion request failed');
}

/**
 * 规范化日期格式
 * @param {string|Date} raw - 原始日期
 * @returns {string|null} 规范化的日期字符串 (YYYY-MM-DD 或 ISO)
 */
function normalizeDateStart(raw) {
  if (raw === undefined || raw === null) return null;
  const s = String(raw).trim();
  if (!s) return null;

  // ISO 格式
  if (s.includes('T')) {
    const d = new Date(s);
    return Number.isNaN(d.getTime()) ? null : s;
  }

  // 替换 . / 为 -
  const normalized = s.replace(/[./]/g, '-');

  // 仅年份: 2024 -> 2024-01-01
  const yOnly = normalized.match(/^(\d{4})$/);
  if (yOnly) return `${yOnly[1]}-01-01`;

  // 年月: 2024-01 -> 2024-01-01
  const ym = normalized.match(/^(\d{4})-(\d{1,2})$/);
  if (ym) {
    const m = String(Number(ym[2])).padStart(2, '0');
    return `${ym[1]}-${m}-01`;
  }

  // 年月日: 2024-1-5 -> 2024-01-05
  const ymd = normalized.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (ymd) {
    const m = String(Number(ymd[2])).padStart(2, '0');
    const d = String(Number(ymd[3])).padStart(2, '0');
    return `${ymd[1]}-${m}-${d}`;
  }

  // 中文格式: 2024年1月5日 -> 2024-01-05
  const cn = s.match(/^(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})?\s*日?\s*$/);
  if (cn) {
    const m = String(Number(cn[2])).padStart(2, '0');
    const d = String(Number(cn[3] || '1')).padStart(2, '0');
    return `${cn[1]}-${m}-${d}`;
  }

  // 尝试 Date 解析
  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) {
    return d.toISOString().split('T')[0];
  }

  return null;
}

/**
 * 构建 Notion 属性值
 * @param {*} value - 属性值
 * @param {string} fieldType - 字段类型 (title, text, url, select, multi_select, status, date, files, number)
 * @param {string} url - 可选的链接 URL（用于 title 类型）
 * @returns {object|null} Notion 属性对象
 */
function buildNotionProp(value, fieldType, url = null) {
  if (value === undefined || value === null || value === '') return null;

  switch (fieldType) {
    case 'title':
      if (url) {
        return { title: [{ text: { content: String(value).slice(0, 2000), link: { url } } }] };
      }
      return { title: [{ text: { content: String(value).slice(0, 2000) } }] };

    case 'text':
      return { rich_text: [{ text: { content: String(value).slice(0, 2000) } }] };

    case 'url':
      return { url: value };

    case 'select':
      return { select: { name: String(value) } };

    case 'multi_select': {
      const items = Array.isArray(value) ? value : [value];
      return { multi_select: items.map(v => ({ name: String(v) })) };
    }

    case 'status':
      return { status: { name: String(value) } };

    case 'date': {
      const start = normalizeDateStart(value);
      if (!start) return null;
      if (start.includes('T')) {
        return { date: { start, time_zone: 'Asia/Shanghai' } };
      }
      return { date: { start } };
    }

    case 'files':
      return { files: [{ type: 'external', name: 'Cover', external: { url: value } }] };

    case 'number':
      return { number: Number(value) };

    default:
      return { rich_text: [{ text: { content: String(value).slice(0, 2000) } }] };
  }
}

/**
 * 创建 Notion 页面（带重试）
 * @param {string} token - Notion API Token
 * @param {string} databaseId - 数据库 ID
 * @param {object} properties - 页面属性
 * @param {string} coverUrl - 封面 URL（可选）
 * @param {array} children - 子块内容（可选）
 * @returns {Promise<object>} 创建的页面对象
 */
async function createNotionPage(token, databaseId, properties, coverUrl = null, children = null) {
  const body = {
    parent: { database_id: databaseId },
    properties
  };

  if (coverUrl) {
    body.cover = { type: 'external', external: { url: coverUrl } };
    body.icon = { type: 'external', external: { url: coverUrl } };
  }

  if (children && children.length > 0) {
    body.children = children.slice(0, 100); // Notion 限制一次最多 100 个块
  }

  const response = await notionFetchWithRetry('https://api.notion.com/v1/pages', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Notion-Version': '2022-06-28',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });

  return response.json();
}

/**
 * 更新 Notion 页面（带重试）
 * @param {string} token - Notion API Token
 * @param {string} pageId - 页面 ID
 * @param {object} properties - 要更新的属性
 * @param {string} iconUrl - 图标 URL（可选）
 * @returns {Promise<object>} 更新后的页面对象
 */
async function updateNotionPage(token, pageId, properties, iconUrl = null) {
  const body = { properties };

  if (iconUrl) {
    body.icon = { type: 'external', external: { url: iconUrl } };
  }

  const response = await notionFetchWithRetry(`https://api.notion.com/v1/pages/${pageId}`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Notion-Version': '2022-06-28',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });

  return response.json();
}

/**
 * 追加块到 Notion 页面（带重试）
 * @param {string} token - Notion API Token
 * @param {string} blockId - 块 ID（页面 ID）
 * @param {array} children - 要追加的子块
 * @returns {Promise<void>}
 */
async function appendNotionBlocks(token, blockId, children) {
  if (!children || children.length === 0) return;

  // Notion 限制一次最多 100 个块
  for (let i = 0; i < children.length; i += 100) {
    const batch = children.slice(i, i + 100);

    await notionFetchWithRetry(`https://api.notion.com/v1/blocks/${blockId}/children`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ children: batch })
    });
  }
}

/**
 * 查询 Notion 数据库中是否存在指定标题的页面（带重试）
 * @param {string} token - Notion API Token
 * @param {string} databaseId - 数据库 ID
 * @param {string} title - 标题
 * @param {string} titleFieldName - 标题字段名称
 * @returns {Promise<object|null>} 找到的页面对象，未找到返回 null
 */
async function findNotionPageByTitle(token, databaseId, title, titleFieldName) {
  if (!title) return null;

  try {
    const response = await notionFetchWithRetry(`https://api.notion.com/v1/databases/${databaseId}/query`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        filter: {
          property: titleFieldName,
          title: { equals: title }
        },
        page_size: 1
      })
    });

    const data = await response.json();
    return data.results?.[0] || null;
  } catch (e) {
    console.warn('[NotionSyncHelpers] findNotionPageByTitle failed:', e);
    return null;
  }
}

// 导出函数
if (typeof window !== 'undefined') {
  window.NotionSyncHelpers = {
    notionFetchWithRetry,
    buildNotionProp,
    normalizeDateStart,
    createNotionPage,
    updateNotionPage,
    appendNotionBlocks,
    findNotionPageByTitle
  };
}
