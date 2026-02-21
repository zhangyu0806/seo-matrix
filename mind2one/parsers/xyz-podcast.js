function parsePodcastPage() {
  const data = {
    title: '',
    url: location.href.split('?')[0],
    cover: '',
    date: new Date().toISOString().split('T')[0],
  };

  try {
    const scripts = document.querySelectorAll('script[type="application/ld+json"]');
    for (const script of scripts) {
      const jsonData = JSON.parse(script.textContent);
      if (jsonData['@type'] === 'PodcastEpisode' || jsonData.name) {
        data.title = jsonData.name || data.title;
        data.summary = jsonData.description || '';
        if (jsonData.image) {
          data.cover = typeof jsonData.image === 'string' ? jsonData.image : jsonData.image.url;
        }
        if (jsonData.datePublished) {
          data.pubDate = jsonData.datePublished.split('T')[0];
        }
        if (jsonData.duration) {
          data.duration = formatDuration(jsonData.duration);
        }
        if (jsonData.associatedMedia && jsonData.associatedMedia.contentUrl) {
          data.audioUrl = jsonData.associatedMedia.contentUrl;
        } else if (jsonData.url) {
          data.audioUrl = jsonData.url;
        }
        break;
      }
    }
  } catch (e) {
    console.log('JSON-LD parsing failed:', e);
  }

  if (!data.audioUrl) {
    try {
      if (window.__INITIAL_STATE__) {
        const initialState = window.__INITIAL_STATE__;
        if (initialState.episode && initialState.episode.enclosure && initialState.episode.enclosure.url) {
          data.audioUrl = initialState.episode.enclosure.url;
        }
      }
    } catch (e) {
      console.log('Initial state parsing failed:', e);
    }
  }

  if (!data.audioUrl) {
    const audioEl = document.querySelector('audio');
    if (audioEl && audioEl.src) {
      data.audioUrl = audioEl.src;
    } else if (audioEl) {
      const sourceEl = audioEl.querySelector('source');
      if (sourceEl && sourceEl.src) {
        data.audioUrl = sourceEl.src;
      }
    }
  }

  if (!data.audioUrl) {
    try {
      const scripts = document.querySelectorAll('script:not([src])');
      for (const script of scripts) {
        const text = script.textContent;
        const urlMatch = text.match(/"enclosure":\s*{\s*"url":\s*"([^"]+)"/i) ||
                        text.match(/"audioUrl":\s*"([^"]+)"/i) ||
                        text.match(/"media":\s*{\s*"source":\s*"([^"]+)"/i) ||
                        text.match(/https?:\/\/[^"'\s]+\.(?:mp3|m4a|wav|ogg|aac)/i);
        if (urlMatch) {
          data.audioUrl = urlMatch[1] || urlMatch[0];
          break;
        }
      }
    } catch (e) {
      console.log('Script parsing failed:', e);
    }
  }

  if (!data.title) {
    const titleEl = document.querySelector('h1') ||
                    document.querySelector('[class*="title"]') ||
                    document.querySelector('[class*="episode-title"]');
    if (titleEl) {
      data.title = titleEl.textContent.trim();
    }
  }

  if (!data.cover) {
    const coverEl = document.querySelector('[class*="cover"] img') ||
                    document.querySelector('[class*="episode"] img') ||
                    document.querySelector('img[alt*="封面"]') ||
                    document.querySelector('img[src*="image.xyzcdn.net"]');
    if (coverEl) {
      data.cover = coverEl.src;
    }
  }

  const podcastNameEl = document.querySelector('[class*="podcast-title"]') ||
                        document.querySelector('[class*="podcast-name"]') ||
                        document.querySelector('a[href*="/podcast/"]');
  if (podcastNameEl) {
    data.podcastName = podcastNameEl.textContent.trim();
  }

  const hostEls = document.querySelectorAll('[class*="host"], [class*="author"], [class*="creator"]');
  const hosts = [];
  hostEls.forEach(el => {
    const text = el.textContent.trim();
    if (text && !hosts.includes(text)) {
      hosts.push(text);
    }
  });
  if (hosts.length > 0) {
    data.host = hosts.join(', ');
  }

  const guestMatch = document.body.textContent.match(/嘉宾[：:]\s*([^\n]+)/);
  if (guestMatch) {
    data.guests = guestMatch[1].trim();
  }

  if (!data.pubDate) {
    const dateEl = document.querySelector('[class*="date"], [class*="time"], time');
    if (dateEl) {
      const dateText = dateEl.textContent || dateEl.getAttribute('datetime') || '';
      const dateMatch = dateText.match(/(\d{4})[-\/年](\d{1,2})[-\/月](\d{1,2})/);
      if (dateMatch) {
        const year = dateMatch[1];
        const month = dateMatch[2].padStart(2, '0');
        const day = dateMatch[3].padStart(2, '0');
        data.pubDate = `${year}-${month}-${day}`;
      }
    }
  }

  if (!data.duration) {
    const durationEl = document.querySelector('[class*="duration"], [class*="length"]');
    if (durationEl) {
      data.duration = durationEl.textContent.trim();
    }
  }

  if (!data.summary) {
    const summaryEl = document.querySelector('[class*="shownotes"]') ||
                      document.querySelector('[class*="description"]') ||
                      document.querySelector('[class*="content"]');
    if (summaryEl) {
      data.summary = summaryEl.textContent.trim().slice(0, 2000);
    }
  }

  const playCountEl = document.querySelector('[class*="play-count"], [class*="plays"]');
  if (playCountEl) {
    const countText = playCountEl.textContent;
    const countMatch = countText.match(/[\d.]+[万亿]?/);
    if (countMatch) {
      data.playCount = parseCount(countMatch[0]);
    }
  }

  const commentCountEl = document.querySelector('[class*="comment-count"], [class*="comments"]');
  if (commentCountEl) {
    const countText = commentCountEl.textContent;
    const countMatch = countText.match(/(\d+)/);
    if (countMatch) {
      data.commentCount = parseInt(countMatch[1], 10);
    }
  }

  const likeCountEl = document.querySelector('[class*="like-count"], [class*="likes"]');
  if (likeCountEl) {
    const countText = likeCountEl.textContent;
    const countMatch = countText.match(/(\d+)/);
    if (countMatch) {
      data.likeCount = parseInt(countMatch[1], 10);
    }
  }

  console.log('Parsed podcast data:', data);
  return data;
}

function getDefaultPodcastMapping() {
  return {
    '标题': { name: '标题', type: 'title' },
    '播客名称': { name: '播客名称', type: 'text' },
    '主播': { name: '主播', type: 'text' },
    '嘉宾': { name: '嘉宾', type: 'text' },
    '发布时间': { name: '发布时间', type: 'date' },
    '时长': { name: '时长', type: 'text' },
    '简介': { name: '简介', type: 'text' },
    '封面': { name: '封面', type: 'files' },
    '播放量': { name: '播放量', type: 'number' },
    '评论数': { name: '评论数', type: 'number' },
    '点赞数': { name: '点赞数', type: 'number' },
    '入库日期': { name: '入库日期', type: 'date' }
  };
}
