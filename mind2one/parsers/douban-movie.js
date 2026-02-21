function parseMoviePage() {
  const data = {
    title: document.querySelector('h1 span')?.textContent?.trim() || '',
    url: location.href.split('?')[0],
    cover: proxyImageUrl(document.querySelector('#mainpic img')?.src || ''),
    rating: getUserRating(),
    status: getUserStatus(),
    comment: document.querySelector('#interest_sectl .comment')?.textContent?.trim() || '',
    date: new Date().toISOString().split('T')[0],
  };

  const info = document.getElementById('info');
  if (info) {
    const text = info.textContent;
    data.director = extractInfo(info, '导演');
    data.actors = extractInfo(info, '主演');
    data.genres = extractInfoMultiple(info, '类型');
    data.imdb = text.match(/IMDb:\s*(\w+)/)?.[1] || '';
  }

  const ratingNum = document.querySelector('.rating_num')?.textContent?.trim() ||
                    document.querySelector('[property="v:average"]')?.textContent?.trim();
  if (ratingNum && ratingNum !== '') {
    const num = parseFloat(ratingNum);
    if (!isNaN(num)) {
      data.doubanRating = num;
    }
  }

  const summaryEl = document.querySelector('#link-report .indent span[property="v:summary"]') ||
                    document.querySelector('#link-report .indent') ||
                    document.querySelector('[property="v:summary"]');
  
  if (summaryEl) {
    let text = summaryEl.textContent || '';
    text = text
      .replace(/\s+/g, ' ')
      .replace(/©豆瓣/g, '')
      .trim();
    data.summary = text.slice(0, 2000);
  } else {
    data.summary = '';
  }
  
  console.log('Parsed movie data:', data);
  return data;
}

function getDefaultMovieMapping() {
  return {
    '电影名': { name: '电影名', type: 'title' },
    '导演': { name: '导演', type: 'text' },
    '演员': { name: '演员', type: 'text' },
    '类型': { name: '类型', type: 'multi_select' },
    '豆瓣评分': { name: '豆瓣评分', type: 'number' },
    '简介': { name: '简介', type: 'text' },
    'IMDB': { name: 'IMDB', type: 'text' },
    '封面': { name: '封面', type: 'files' },
    '入库日期': { name: '入库日期', type: 'date' },
    '评分': { name: '评分', type: 'select' },
    '短评': { name: '短评', type: 'text' }
  };
}
