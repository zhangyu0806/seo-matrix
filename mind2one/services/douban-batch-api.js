const STATUS_MAP = {
  movie: { mark: '想看', doing: '在看', done: '看过' },
  book: { mark: '想读', doing: '在读', done: '读过' }
};

const RATING_MAP = {
  1: '⭐️',
  2: '⭐️⭐️',
  3: '⭐️⭐️⭐️',
  4: '⭐️⭐️⭐️⭐️',
  5: '⭐️⭐️⭐️⭐️⭐️'
};

async function fetchDoubanSubjects(authToken, username, type, status, onProgress) {
  const results = [];
  let offset = 0;
  const pageSize = 50;

  while (true) {
    try {
      const response = await chrome.runtime.sendMessage({
        type: MSG.DOUBAN_FETCH_SUBJECTS,
        data: { authToken, username, type, status, start: offset, count: pageSize }
      });

      if (!response.success) {
        throw new Error(response.error);
      }

      const interests = response.data.interests || [];

      if (interests.length === 0) break;

      results.push(...interests);
      
      if (onProgress) {
        onProgress({ fetched: results.length, current: interests.length });
      }

      offset += pageSize;

      await new Promise(r => setTimeout(r, 500));
    } catch (error) {
      console.error('[DoubanAPI] Fetch error:', error);
      throw error;
    }
  }

  return results;
}

function proxyDoubanCover(url) {
  if (!url) return '';
  if (url.includes('doubanio.com') || url.includes('douban.com')) {
    return `${DEFAULT_IMAGE_PROXY_URL}?url=${encodeURIComponent(url)}`;
  }
  return url;
}

function parseDoubanSubject(interest, type) {
  const subject = interest.subject || {};
  const isMovie = type === 'movie';
  const rawCover = subject.pic?.large || subject.cover_url || subject.cover || '';

  const data = {
    title: subject.title || '',
    url: subject.url || '',
    cover: proxyDoubanCover(rawCover),
    rating: interest.rating ? RATING_MAP[Math.round(interest.rating.value / 2)] : null,
    status: STATUS_MAP[type][interest.status] || interest.status,
    comment: interest.comment || '',
    date: interest.create_time ? interest.create_time.split(' ')[0] : new Date().toISOString().split('T')[0],
    doubanRating: subject.rating?.value || null,
  };

  if (isMovie) {
    data.director = (subject.directors || []).map(d => d.name).join(' / ');
    data.actors = (subject.actors || []).slice(0, 5).map(a => a.name).join(' / ');
    data.genres = subject.genres || [];
    data.year = subject.year || '';
    data.duration = subject.durations?.[0] || '';
    data.countries = subject.countries || [];
  } else {
    data.author = (subject.author || []).join(' / ');
    data.publisher = subject.press?.[0] || subject.publisher || '';
    data.pubDate = subject.pubdate?.[0] || '';
    data.pages = subject.pages || '';
    data.isbn = subject.isbn || '';
    data.tags = interest.tags || [];
  }

  const intro = subject.intro || subject.card_subtitle || '';
  data.summary = intro.slice(0, 2000);

  return data;
}

async function batchSyncToNotion(authToken, username, type, notionConfig, onProgress, onItemSync) {
  const statuses = ['done', 'doing', 'mark'];
  const allItems = [];

  for (const status of statuses) {
    if (onProgress) {
      onProgress({ phase: 'fetching', status: STATUS_MAP[type][status] });
    }

    const items = await fetchDoubanSubjects(authToken, username, type, status, (p) => {
      if (onProgress) {
        onProgress({ phase: 'fetching', status: STATUS_MAP[type][status], ...p });
      }
    });

    allItems.push(...items.map(item => ({ ...item, statusKey: status })));
  }

  if (onProgress) {
    onProgress({ phase: 'syncing', total: allItems.length, synced: 0 });
  }

  let synced = 0;
  let errors = 0;

  const concurrency = 3;
  let index = 0;

  async function worker() {
    while (true) {
      const currentIndex = index;
      index += 1;
      const interest = allItems[currentIndex];
      if (!interest) return;

      try {
        const data = parseDoubanSubject(interest, type);

        if (onItemSync) {
          await onItemSync(data, type);
        }

        synced++;
        if (onProgress) {
          onProgress({ phase: 'syncing', total: allItems.length, synced, current: data.title });
        }
      } catch (error) {
        console.error('[BatchSync] Item error:', error);
        errors++;
      }
    }
  }

  // 使用 Promise.allSettled 避免单个失败导致全部失败
  const workers = Array.from({ length: Math.min(concurrency, allItems.length) }, worker);
  await Promise.allSettled(workers);

  return { total: allItems.length, synced, errors };
}

window.DoubanBatchAPI = {
  fetchDoubanSubjects,
  parseDoubanSubject,
  batchSyncToNotion,
  STATUS_MAP,
  RATING_MAP
};
