// ==================== 小宇宙搜索功能 ====================

/**
 * 搜索播客/单集
 */
async function xyzSearchPodcast() {
  const input = document.getElementById('xyz-search-input');
  const resultEl = document.getElementById('xyz-search-result');
  const btn = document.getElementById('xyz-search-btn');

  const keyword = input.value.trim();
  if (!keyword) {
    showToast('请输入播客名称或粘贴链接', 'error');
    return;
  }

  btn.disabled = true;
  btn.textContent = '搜索中...';
  resultEl.classList.add('hidden');

  try {
    const response = await chrome.runtime.sendMessage({
      type: 'XYZ_SEARCH',
      data: { keyword, searchType: 'all' }
    });

    if (!response.success) {
      throw new Error(response.error || '搜索失败');
    }

    const results = response.data || [];

    if (results.length === 0) {
      renderEmptySearchResult(resultEl, keyword);
    } else {
      renderSearchResults(resultEl, results);
    }

    resultEl.classList.remove('hidden');
  } catch (error) {
    console.error('Xiaoyuzhou search error:', error);
    resultEl.textContent = '';
    resultEl.appendChild(createSafeElement('p', {
      style: { padding: '20px', textAlign: 'center', color: 'var(--error)' },
      textContent: '获取失败: ' + error.message
    }));
    resultEl.classList.remove('hidden');
  } finally {
    btn.disabled = false;
    btn.textContent = '解析链接';
  }
}

/**
 * 渲染空搜索结果
 */
function renderEmptySearchResult(resultEl, keyword) {
  const isLink = keyword.includes('xiaoyuzhoufm.com/');
  resultEl.textContent = '';
  const container = createSafeElement('div', { style: { padding: '20px', textAlign: 'center', color: 'var(--text-muted)' } });

  if (isLink) {
    container.appendChild(createSafeElement('p', { textContent: '❌ 无法解析该链接' }));
    container.appendChild(createSafeElement('p', { style: { fontSize: '12px', marginTop: '8px' }, textContent: '请确保链接格式正确，如：' }));
    container.appendChild(createSafeElement('p', { style: { fontSize: '11px', color: 'var(--primary)' }, textContent: 'https://www.xiaoyuzhoufm.com/episode/xxx' }));
  } else {
    container.appendChild(createSafeElement('p', { textContent: '🔗 请粘贴小宇宙链接' }));
    container.appendChild(createSafeElement('p', { style: { fontSize: '12px', marginTop: '8px' }, textContent: '小宇宙暂不支持关键词搜索' }));
    container.appendChild(createSafeElement('p', { style: { fontSize: '12px' }, textContent: '请在小宇宙 App 或网页找到播客后，复制链接粘贴到这里' }));
    container.appendChild(createSafeElement('p', { style: { fontSize: '11px', marginTop: '12px', color: 'var(--primary)' }, textContent: '支持的链接格式：' }));
    container.appendChild(createSafeElement('p', { style: { fontSize: '11px' }, textContent: '单集：xiaoyuzhoufm.com/episode/xxx' }));
    container.appendChild(createSafeElement('p', { style: { fontSize: '11px' }, textContent: '播客：xiaoyuzhoufm.com/podcast/xxx' }));
  }
  resultEl.appendChild(container);
}

/**
 * 渲染搜索结果列表
 */
function renderSearchResults(resultEl, results) {
  resultEl.textContent = '';
  results.forEach(item => {
    const isEpisode = item.type === 'episode';
    const itemEl = createSafeElement('div', {
      className: 'xyz-search-item ' + item.type,
      'data-id': item.id,
      'data-type': item.type
    });
    itemEl._itemData = item;

    const cover = createSafeElement('img', {
      className: 'xyz-item-cover',
      src: item.cover || '',
      alt: ''
    });
    cover.onerror = function() {
      this.src = 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect fill=%22%23667eea%22 width=%22100%22 height=%22100%22/><text x=%2250%22 y=%2255%22 text-anchor=%22middle%22 fill=%22white%22 font-size=%2230%22>🎙️</text></svg>';
    };
    itemEl.appendChild(cover);

    const info = createSafeElement('div', { className: 'xyz-item-info' });

    if (isEpisode) {
      info.appendChild(createSafeElement('div', { className: 'xyz-item-podcast-name', textContent: item.podcastName || '' }));
    }

    info.appendChild(createSafeElement('div', { className: 'xyz-item-title', textContent: item.title }));

    const metaText = isEpisode
      ? formatDuration(item.duration) + (item.playCount ? ' · ' + formatNumber(item.playCount) + ' 播放' : '')
      : (item.episodeCount || 0) + ' 集' + (item.playCount ? ' · ' + formatNumber(item.playCount) + ' 播放' : '');
    info.appendChild(createSafeElement('div', { className: 'xyz-item-meta', textContent: metaText }));

    if (isEpisode) {
      const actions = createSafeElement('div', { className: 'xyz-item-actions' });
      const playBtn = createSafeElement('button', { className: 'xyz-item-play-btn', textContent: '▶ 播放' });
      playBtn._audioUrl = item.audioUrl || '';
      const saveBtn = createSafeElement('button', { className: 'xyz-item-save-btn', textContent: '📤 保存' });
      actions.appendChild(playBtn);
      actions.appendChild(saveBtn);
      info.appendChild(actions);

      playBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (playBtn._audioUrl) {
          playXyzEpisode(item);
        } else {
          getAndPlayEpisode(item.id);
        }
      });

      saveBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        saveXyzEpisodeToNotion(item, saveBtn);
      });
    }

    itemEl.appendChild(info);

    itemEl.addEventListener('click', (e) => {
      if (e.target.tagName === 'BUTTON') return;

      if (item.type === 'podcast') {
        loadPodcastEpisodes(item.id);
      } else if (item.type === 'episode') {
        getAndPlayEpisode(item.id);
      }
    });

    resultEl.appendChild(itemEl);
  });
}

/**
 * 获取并播放单集
 */
async function getAndPlayEpisode(episodeId) {
  try {
    showToast('获取播放链接...', 'success');

    const response = await chrome.runtime.sendMessage({
      type: 'XYZ_GET_EPISODE',
      data: { episodeId }
    });

    if (!response.success) {
      throw new Error(response.error || '获取单集信息失败');
    }

    const episode = response.data;
    playXyzEpisode({
      id: episode.id,
      title: episode.title,
      podcast: episode.podcastName,
      cover: episode.cover,
      audioUrl: episode.audioUrl
    });
  } catch (error) {
    console.error('Get episode error:', error);
    showToast('播放失败: ' + error.message, 'error');
  }
}

/**
 * 加载播客单集列表
 */
async function loadPodcastEpisodes(podcastId) {
  const resultEl = document.getElementById('xyz-search-result');

  try {
    resultEl.textContent = '';
    resultEl.appendChild(createSafeElement('p', {
      style: { padding: '20px', textAlign: 'center' },
      textContent: '加载单集列表...'
    }));

    const response = await chrome.runtime.sendMessage({
      type: 'XYZ_GET_PODCAST_EPISODES',
      data: { podcastId }
    });

    if (!response.success) {
      throw new Error(response.error || '获取单集列表失败');
    }

    const episodes = response.data || [];

    resultEl.textContent = '';

    if (episodes.length === 0) {
      resultEl.appendChild(createSafeElement('p', {
        style: { padding: '20px', textAlign: 'center', color: 'var(--text-muted)' },
        textContent: '暂无单集'
      }));
    } else {
      const header = createSafeElement('div', {
        style: { padding: '10px', background: '#e0f2fe', borderRadius: '8px', marginBottom: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }
      });
      header.appendChild(createSafeElement('span', {
        style: { fontSize: '13px', color: 'var(--primary)' },
        textContent: '共 ' + episodes.length + ' 集'
      }));
      const backBtn = createSafeElement('button', { className: 'btn btn-small', id: 'xyz-back-search', textContent: '← 返回搜索' });
      backBtn.addEventListener('click', () => xyzSearchPodcast());
      header.appendChild(backBtn);
      resultEl.appendChild(header);

      const listEl = createSafeElement('div', { className: 'xyz-episode-list' });
      episodes.forEach(ep => {
        const item = createSafeElement('div', { className: 'xyz-episode-item', 'data-id': ep.id });

        const info = createSafeElement('div', { className: 'xyz-episode-info' });
        info.appendChild(createSafeElement('div', { className: 'xyz-episode-title', textContent: ep.title }));
        info.appendChild(createSafeElement('div', {
          className: 'xyz-episode-meta',
          textContent: formatDuration(ep.duration) + ' · ' + formatDate(ep.pubDate)
        }));
        item.appendChild(info);

        const playBtn = createSafeElement('button', { className: 'xyz-item-play-btn', textContent: '▶' });
        item.appendChild(playBtn);

        item.addEventListener('click', () => getAndPlayEpisode(ep.id));

        listEl.appendChild(item);
      });
      resultEl.appendChild(listEl);
    }
  } catch (error) {
    console.error('Load podcast episodes error:', error);
    resultEl.textContent = '';
    resultEl.appendChild(createSafeElement('p', {
      style: { padding: '20px', textAlign: 'center', color: 'var(--error)' },
      textContent: '加载失败: ' + error.message
    }));
  }
}
