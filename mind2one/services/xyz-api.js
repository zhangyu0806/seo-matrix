const XYZ_WEB_BASE = 'https://www.xiaoyuzhoufm.com';

async function xyzSearch(keyword, searchType = 'all') {
  try {
    console.log('小宇宙搜索:', keyword, 'type:', searchType);
    
    if (keyword.includes('xiaoyuzhoufm.com/')) {
      console.log('检测到小宇宙链接，解析中...');
      return await xyzParseUrl(keyword);
    }
    
    console.log('关键词搜索:', keyword);
    return await xyzKeywordSearch(keyword);
    
  } catch (error) {
    console.error('小宇宙搜索错误:', error);
    throw error;
  }
}

async function xyzKeywordSearch(keyword) {
  console.log('关键词搜索暂不可用，请粘贴小宇宙链接');
  return [];
}

async function xyzParseUrl(url) {
  const results = [];
  
  const episodeMatch = url.match(/episode\/([a-f0-9]+)/i);
  const podcastMatch = url.match(/podcast\/([a-f0-9]+)/i);
  
  if (episodeMatch) {
    console.log('解析单集:', episodeMatch[1]);
    const episode = await xyzGetEpisode(episodeMatch[1]);
    if (episode) {
      results.push({ type: 'episode', ...episode });
    }
  } else if (podcastMatch) {
    console.log('解析播客:', podcastMatch[1]);
    const podcast = await xyzGetPodcastInfo(podcastMatch[1]);
    if (podcast) {
      results.push({ type: 'podcast', ...podcast });
    }
  }
  
  return results;
}

async function xyzGetEpisode(episodeId) {
  try {
    const episodeUrl = `${XYZ_WEB_BASE}/episode/${episodeId}`;
    console.log('获取单集页面:', episodeUrl);
    
    const response = await fetch(episodeUrl, {
      headers: {
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'zh-CN,zh;q=0.9',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const html = await response.text();
    console.log('获取到HTML，长度:', html.length);
    
    const match = html.match(/<script id="__NEXT_DATA__"[^>]*>(.+?)<\/script>/s);
    if (!match) {
      console.log('未找到 __NEXT_DATA__');
      throw new Error('无法解析页面数据');
    }
    
    const nextData = JSON.parse(match[1]);
    const episode = nextData?.props?.pageProps?.episode;
    
    if (!episode) {
      throw new Error('未找到单集数据');
    }
    
    console.log('解析成功:', episode.title);
    console.log('音频URL:', episode.enclosure?.url || episode.mediaKey || '未找到');
    
    return {
      id: episode.eid || episodeId,
      title: episode.title || '',
      cover: episode.image?.picUrl || episode.podcast?.image?.picUrl || '',
      podcastName: episode.podcast?.title || '',
      podcastId: episode.podcast?.pid || '',
      author: episode.podcast?.author?.nickname || 
              episode.podcast?.podcasters?.map(p => p.nickname).join(', ') ||
              episode.author?.nickname ||
              '',
      guests: episode.guests?.map(g => g.nickname).join(', ') || '',
      duration: episode.duration || 0,
      audioUrl: episode.enclosure?.url || episode.mediaKey || '',
      pubDate: episode.pubDate || Date.now(),
      description: episode.description || episode.shownotes || '',
      playCount: episode.playCount || 0,
      commentCount: episode.commentCount || 0,
      likeCount: episode.likeCount || episode.favoriteCount || 0
    };
    
  } catch (error) {
    console.error('获取单集失败:', error);
    throw error;
  }
}

async function xyzGetPodcastInfo(podcastId) {
  try {
    const podcastUrl = `${XYZ_WEB_BASE}/podcast/${podcastId}`;
    console.log('获取播客页面:', podcastUrl);
    
    const response = await fetch(podcastUrl, {
      headers: {
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'zh-CN,zh;q=0.9',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const html = await response.text();
    
    const match = html.match(/<script id="__NEXT_DATA__"[^>]*>(.+?)<\/script>/s);
    if (!match) {
      throw new Error('无法解析页面数据');
    }
    
    const nextData = JSON.parse(match[1]);
    const podcast = nextData?.props?.pageProps?.podcast;
    
    if (!podcast) {
      throw new Error('未找到播客数据');
    }
    
    console.log('解析成功:', podcast.title);
    
    return {
      id: podcast.pid || podcastId,
      title: podcast.title || '',
      cover: podcast.image?.picUrl || podcast.image?.largePicUrl || '',
      author: podcast.author?.nickname || '',
      episodeCount: podcast.episodeCount || 0,
      description: podcast.description || ''
    };
    
  } catch (error) {
    console.error('获取播客失败:', error);
    throw error;
  }
}

async function xyzGetPodcastEpisodes(podcastId) {
  try {
    const podcastUrl = `${XYZ_WEB_BASE}/podcast/${podcastId}`;
    console.log('获取播客单集列表:', podcastUrl);
    
    const response = await fetch(podcastUrl, {
      headers: {
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'zh-CN,zh;q=0.9',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const html = await response.text();
    
    const match = html.match(/<script id="__NEXT_DATA__"[^>]*>(.+?)<\/script>/s);
    if (!match) {
      throw new Error('无法解析页面数据');
    }
    
    const nextData = JSON.parse(match[1]);
    const pageProps = nextData?.props?.pageProps;
    const episodes = pageProps?.episodes || [];
    
    console.log('找到单集数量:', episodes.length);
    
    return episodes.map(ep => ({
      id: ep.eid || ep.id,
      title: ep.title || '',
      duration: ep.duration || 0,
      pubDate: ep.pubDate || Date.now(),
      audioUrl: ep.enclosure?.url || ''
    }));
    
  } catch (error) {
    console.error('获取单集列表失败:', error);
    throw error;
  }
}

async function xyzSendCode(phone) {
  return { success: false, error: '小宇宙登录功能暂不可用' };
}

async function xyzLogin(phone, code) {
  return { success: false, error: '小宇宙登录功能暂不可用' };
}

async function xyzRefreshToken(refreshToken) {
  return null;
}
