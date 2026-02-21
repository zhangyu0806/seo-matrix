// ==================== 小宇宙批量同步 API ====================
// 参考 douban-batch-api.js 模式实现

const XYZ_API_HOST = 'api.xiaoyuzhoufm.com';

const XYZ_HEADERS = {
  'os': 'android',
  'os-version': '28',
  'manufacturer': 'Samsung',
  'model': 'SM-N9860',
  'market': 'huawei',
  'applicationid': 'app.podcast.cosmos',
  'app-version': '2.102.2',
  'user-agent': 'Xiaoyuzhou/2.102.2(android 28)',
  'timezone': 'Asia/Shanghai',
  'content-type': 'application/json;charset=utf-8'
};

const XYZ_TYPE_MAP = {
  subscription: '订阅更新',
  history: '收听历史',
  favorite: '收藏'
};

const XYZ_ENDPOINTS = {
  refresh: '/app_auth_tokens.refresh',
  subscriptionList: '/v1/subscription/list',
  history: '/v1/episode-played/list-history',
  favorite: '/v1/favorite/list',
  episodeList: '/v1/episode/list'
};

/**
 * 刷新 Access Token
 * @param {string} refreshToken - x-jike-refresh-token
 * @param {string} deviceId - x-jike-device-id
 * @returns {Promise<string|null>} 新的 access token
 */
async function refreshXyzToken(refreshToken, deviceId) {
  try {
    const response = await chrome.runtime.sendMessage({
      type: 'API_REQUEST',
      data: {
        url: `https://${XYZ_API_HOST}${XYZ_ENDPOINTS.refresh}`,
        method: 'POST',
        headers: {
          ...XYZ_HEADERS,
          'x-jike-device-id': deviceId,
          'x-jike-refresh-token': refreshToken
        }
      }
    });

    if (!response.success) {
      console.error('[XyzAPI] Token refresh failed:', response.error);
      return null;
    }

    return response.data['x-jike-access-token'] || null;
  } catch (error) {
    console.error('[XyzAPI] Token refresh error:', error);
    return null;
  }
}

/**
 * 获取小宇宙数据（分页）
 * @param {string} accessToken - x-jike-access-token
 * @param {string} type - history | favorite
 * @param {Function} onProgress - 进度回调
 * @param {string} refreshToken - x-jike-refresh-token (可选，用于自动刷新)
 * @param {string} deviceId - x-jike-device-id
 * @returns {Promise<{items: Array, newAccessToken: string|null}>} 数据列表和新token
 */
async function fetchXyzItems(accessToken, type, onProgress, refreshToken = null, deviceId = null) {
  const endpoint = XYZ_ENDPOINTS[type];
  if (!endpoint) {
    throw new Error('未知类型: ' + type);
  }

  const url = `https://${XYZ_API_HOST}${endpoint}`;
  const results = [];
  let loadMoreKey = null;
  const limit = 25;
  let currentToken = accessToken;
  let newAccessToken = null;

  while (true) {
    const body = { limit };
    if (loadMoreKey) {
      body.loadMoreKey = loadMoreKey;
    }

    try {
      let response = await chrome.runtime.sendMessage({
        type: 'API_REQUEST',
        data: {
          url,
          method: 'POST',
          headers: {
            ...XYZ_HEADERS,
            'x-jike-device-id': deviceId,
            'x-jike-access-token': currentToken
          },
          body
        }
      });

      if (!response.success && response.error?.includes('401') && refreshToken && !newAccessToken) {
        console.log('[XyzAPI] Token expired, trying to refresh...');
        const refreshedToken = await refreshXyzToken(refreshToken, deviceId);
        if (refreshedToken) {
          currentToken = refreshedToken;
          newAccessToken = refreshedToken;
          response = await chrome.runtime.sendMessage({
            type: 'API_REQUEST',
            data: {
              url,
              method: 'POST',
              headers: {
                ...XYZ_HEADERS,
                'x-jike-device-id': deviceId,
                'x-jike-access-token': currentToken
              },
              body
            }
          });
        }
      }

      if (!response.success) {
        if (response.error?.includes('401')) {
          throw new Error('Token 已过期，请重新获取 Refresh Token');
        }
        throw new Error(response.error || 'API 请求失败');
      }

      const data = response.data;
      const items = data.data || [];

      if (items.length === 0) break;

      results.push(...items);

      if (onProgress) {
        onProgress({ fetched: results.length, current: items.length });
      }

      loadMoreKey = data.loadMoreKey;
      if (!loadMoreKey) break;

      await new Promise(r => setTimeout(r, 500));

    } catch (error) {
      console.error('[XyzAPI] Fetch error:', error);
      throw error;
    }
  }

  return { items: results, newAccessToken };
}

async function fetchSubscribedPodcasts(accessToken, deviceId, onProgress) {
  const url = `https://${XYZ_API_HOST}${XYZ_ENDPOINTS.subscriptionList}`;
  const results = [];
  let loadMoreKey = null;

  while (true) {
    const body = { 
      limit: 25,
      sortBy: 'subscribedAt',
      sortOrder: 'desc'
    };
    if (loadMoreKey) {
      body.loadMoreKey = loadMoreKey;
    }

    const response = await chrome.runtime.sendMessage({
      type: 'API_REQUEST',
      data: {
        url,
        method: 'POST',
        headers: {
          ...XYZ_HEADERS,
          'x-jike-device-id': deviceId,
          'x-jike-access-token': accessToken
        },
        body
      }
    });

    if (!response.success) {
      throw new Error(response.error || '获取订阅列表失败');
    }

    const data = response.data;
    const items = data.data || [];
    if (items.length === 0) break;

    results.push(...items);

    if (onProgress) {
      onProgress({ phase: 'fetching-podcasts', count: results.length });
    }

    loadMoreKey = data.loadMoreKey;
    if (!loadMoreKey) break;

    await new Promise(r => setTimeout(r, 300));
  }

  return results;
}

async function fetchPodcastEpisodes(accessToken, deviceId, podcastId, limit = 5) {
  const url = `https://${XYZ_API_HOST}${XYZ_ENDPOINTS.episodeList}`;
  
  const response = await chrome.runtime.sendMessage({
    type: 'API_REQUEST',
    data: {
      url,
      method: 'POST',
      headers: {
        ...XYZ_HEADERS,
        'x-jike-device-id': deviceId,
        'x-jike-access-token': accessToken
      },
      body: { pid: podcastId, limit }
    }
  });

  if (!response.success) {
    console.warn(`[XyzAPI] Failed to fetch episodes for ${podcastId}:`, response.error);
    return [];
  }

  const episodes = response.data?.data || [];
  return episodes.slice(0, limit);
}

/**
 * 解析小宇宙数据项
 * @param {Object} item - API 返回的原始数据
 * @param {string} type - subscription | history | favorite
 * @returns {Object} 标准化的数据对象
 */
function parseXyzItem(item, type) {
  const episode = item.episode || item;
  const podcast = episode.podcast || item.podcast || {};
  
  return {
    id: episode.eid || episode.id,
    type: 'episode',
    title: episode.title || '',
    cover: episode.image?.picUrl || podcast.image?.picUrl || '',
    podcastName: podcast.title || '',
    podcastId: podcast.pid || episode.pid || '',
    author: podcast.author?.nickname || 
            (podcast.podcasters || []).map(p => p.nickname).join(', ') || '',
    guests: (episode.guests || []).map(g => g.nickname || g.name || g).filter(Boolean).join(', ') || '',
    duration: episode.duration || 0,
    pubDate: episode.pubDate || new Date().toISOString(),
    description: (episode.description || episode.shownotes || '').slice(0, 2000),
    url: `https://www.xiaoyuzhoufm.com/episode/${episode.eid || episode.id}`,
    audioUrl: episode.media?.source?.url || episode.enclosure?.url || '',
    playedAt: item.playedAt || item.favoriteTime || new Date().toISOString(),
    progress: item.progress || 0,
    isFinished: item.isFinished || false,
    isPicked: item.isPicked || episode.isPicked || false,
    playCount: episode.playCount || 0,
    commentCount: episode.commentCount || 0,
    likeCount: episode.likeCount || episode.favoriteCount || 0,
    rating: episode.isPicked ? '精选' : ''
  };
}

/**
 * 批量同步小宇宙数据到 Notion
 * @param {string} accessToken - x-jike-access-token
 * @param {string} type - subscription | history | favorite
 * @param {Object} notionConfig - Notion 配置
 * @param {Function} onProgress - 进度回调
 * @param {Function} onItemSync - 单项同步回调 (data, type) => Promise, 返回 { skipped: boolean } 表示是否跳过
 * @param {string} refreshToken - x-jike-refresh-token (可选)
 * @param {string} deviceId - x-jike-device-id
 * @returns {Promise<{total: number, synced: number, skipped: number, errors: number}>}
 */
async function batchSyncXyzToNotion(accessToken, type, notionConfig, onProgress, onItemSync, refreshToken = null, deviceId = null) {
  const typeLabel = XYZ_TYPE_MAP[type];
  let synced = 0;
  let skipped = 0;
  let errors = 0;
  let totalEpisodes = 0;
  let currentToken = accessToken;
  let newAccessToken = null;

  async function ensureValidToken() {
    if (!currentToken && refreshToken) {
      const refreshed = await refreshXyzToken(refreshToken, deviceId);
      if (refreshed) {
        currentToken = refreshed;
        newAccessToken = refreshed;
      }
    }
    return currentToken;
  }

  if (type === 'subscription') {
    if (onProgress) {
      onProgress({ phase: 'fetching', type: '订阅播客列表' });
    }

    await ensureValidToken();
    if (!currentToken) {
      throw new Error('无法获取有效的 Access Token');
    }

    let podcasts;
    try {
      podcasts = await fetchSubscribedPodcasts(currentToken, deviceId, onProgress);
    } catch (err) {
      if (err.message?.includes('401') && refreshToken) {
        const refreshed = await refreshXyzToken(refreshToken, deviceId);
        if (refreshed) {
          currentToken = refreshed;
          newAccessToken = refreshed;
          podcasts = await fetchSubscribedPodcasts(currentToken, deviceId, onProgress);
        } else {
          throw new Error('Token 已过期，请重新获取 Refresh Token');
        }
      } else {
        throw err;
      }
    }
    
    if (onProgress) {
      onProgress({ phase: 'fetching-episodes', podcastCount: podcasts.length, current: 0 });
    }

    for (let i = 0; i < podcasts.length; i++) {
      const podcastItem = podcasts[i];
      const podcast = podcastItem.podcast || podcastItem;
      const podcastTitle = podcast.title || '未知播客';

      if (onProgress) {
        onProgress({ 
          phase: 'fetching-episodes', 
          podcastCount: podcasts.length, 
          current: i + 1,
          podcastName: podcastTitle
        });
      }

      try {
        const episodes = await fetchPodcastEpisodes(currentToken, deviceId, podcast.pid, 5);
        
        for (const ep of episodes) {
          totalEpisodes++;
          const epWithPodcast = { ...ep, podcast };
          const data = parseXyzItem(epWithPodcast, type);

          if (onItemSync) {
            const result = await onItemSync(data, type);
            if (result?.skipped) {
              skipped++;
            } else {
              synced++;
            }
          }

          if (onProgress) {
            onProgress({ 
              phase: 'syncing', 
              total: totalEpisodes, 
              synced, 
              skipped,
              current: data.title 
            });
          }

          await new Promise(r => setTimeout(r, 200));
        }
      } catch (err) {
        if (err.message === '用户取消') {
          return { total: totalEpisodes, synced, skipped, errors, newAccessToken, cancelled: true };
        }
        console.error(`[XyzBatchSync] Failed to fetch episodes for ${podcastTitle}:`, err);
        errors++;
      }

      await new Promise(r => setTimeout(r, 300));
    }

    return { total: totalEpisodes, synced, skipped, errors, newAccessToken };
  }

  if (onProgress) {
    onProgress({ phase: 'fetching', type: typeLabel });
  }

  const fetchResult = await fetchXyzItems(currentToken, type, (p) => {
    if (onProgress) {
      onProgress({ phase: 'fetching', type: typeLabel, ...p });
    }
  }, refreshToken, deviceId);

  const items = fetchResult.items;
  if (fetchResult.newAccessToken) {
    newAccessToken = fetchResult.newAccessToken;
    currentToken = fetchResult.newAccessToken;
  }

  if (onProgress) {
    onProgress({ phase: 'syncing', total: items.length, synced: 0 });
  }

  for (const item of items) {
    try {
      const data = parseXyzItem(item, type);

      if (onItemSync) {
        const result = await onItemSync(data, type);
        if (result?.skipped) {
          skipped++;
        } else {
          synced++;
        }
      }

      if (onProgress) {
        onProgress({ phase: 'syncing', total: items.length, synced, skipped, current: data.title });
      }

      await new Promise(r => setTimeout(r, 300));

    } catch (error) {
      if (error.message === '用户取消') {
        return { total: items.length, synced, skipped, errors, newAccessToken, cancelled: true };
      }
      console.error('[XyzBatchSync] Item error:', error);
      errors++;
    }
  }

  return { total: items.length, synced, skipped, errors, newAccessToken };
}

/**
 * 格式化时长
 * @param {number} seconds - 秒数
 * @returns {string} 格式化的时长字符串
 */
function formatXyzDuration(seconds) {
  if (!seconds) return '';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }
  return `${m}:${s.toString().padStart(2, '0')}`;
}

// 导出 API
window.XyzBatchAPI = {
  refreshXyzToken,
  fetchXyzItems,
  fetchSubscribedPodcasts,
  fetchPodcastEpisodes,
  parseXyzItem,
  batchSyncXyzToNotion,
  formatXyzDuration,
  XYZ_TYPE_MAP,
  XYZ_ENDPOINTS
};
