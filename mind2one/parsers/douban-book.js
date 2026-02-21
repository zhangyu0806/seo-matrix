function parseBookPage() {
  const data = {
    title: document.querySelector('h1 span')?.textContent?.trim() || '',
    url: location.href.split('?')[0],
    cover: proxyImageUrl(document.querySelector('#mainpic img')?.src || ''),
    rating: getUserRating(),
    status: getUserStatus(),
    date: new Date().toISOString().split('T')[0],
  };

  let comment = '';
  const interestSection = document.querySelector('#interest_sectl');
  if (interestSection) {
    const dateEl = interestSection.querySelector('.date');
    if (dateEl) {
      const parent = dateEl.parentElement;
      if (parent) {
        const text = parent.textContent;
        const match = text.match(/\d{4}-\d{2}-\d{2}\s*[我想读在读读过这本书]*\s*(.+?)(?:修改|删除|有用|$)/);
        if (match && match[1]) {
          comment = match[1].trim();
        }
      }
    }
    
    if (!comment) {
      const spans = interestSection.querySelectorAll('span');
      for (const span of spans) {
        const text = span.textContent.trim();
        if (text.length > 3 && 
            !text.includes('想读') && 
            !text.includes('在读') && 
            !text.includes('读过') &&
            !text.includes('修改') &&
            !text.includes('删除') &&
            !text.includes('有用') &&
            !text.includes('加入') &&
            !text.match(/^\d{4}-\d{2}-\d{2}$/)) {
          comment = text;
          break;
        }
      }
    }
    
    if (!comment) {
      const textarea = interestSection.querySelector('textarea');
      if (textarea && textarea.value) {
        comment = textarea.value.trim();
      }
    }
  }
  
  data.comment = comment;
  console.log('Found comment:', comment);

  const info = document.getElementById('info');
  if (info) {
    data.author = extractInfo(info, '作者');
    data.publisher = extractInfo(info, '出版社');
    data.isbn = extractInfo(info, 'ISBN');
    
    const pagesText = extractInfo(info, '页数');
    if (pagesText) {
      const pagesNum = pagesText.match(/\d+/);
      data.pages = pagesNum ? pagesNum[0] : pagesText;
    }
    
    data.price = extractInfo(info, '定价');
    data.binding = extractInfo(info, '装帧');
    data.subtitle = extractInfo(info, '副标题');
    data.originalTitle = extractInfo(info, '原作名');
    data.translator = extractInfo(info, '译者');
    
    const pubDateText = extractInfo(info, '出版年');
    if (pubDateText) {
      data.pubDateRaw = pubDateText;
      const dateMatch = pubDateText.match(/(\d{4})[-\/年]?(\d{1,2})?[-\/月]?(\d{1,2})?/);
      if (dateMatch) {
        const year = dateMatch[1];
        const month = (dateMatch[2] || '1').padStart(2, '0');
        const day = (dateMatch[3] || '1').padStart(2, '0');
        data.pubDate = `${year}-${month}-${day}`;
      } else {
        data.pubDate = pubDateText;
      }
    }
  }

  const ratingNum = document.querySelector('.rating_num')?.textContent?.trim() ||
                    document.querySelector('[property="v:average"]')?.textContent?.trim();
  if (ratingNum && ratingNum !== '') {
    const num = parseFloat(ratingNum);
    if (!isNaN(num)) {
      data.doubanRating = num;
    }
  }
  
  const ratingCount = document.querySelector('[property="v:votes"]')?.textContent?.trim();
  if (ratingCount) {
    data.ratingCount = ratingCount;
  }

  const tags = [];
  document.querySelectorAll('#db-tags-section .tag a').forEach(el => {
    tags.push(el.textContent.trim());
  });
  if (tags.length > 0) {
    data.tags = tags;
  }

  data.summary = extractSummary();

  console.log('Parsed book data:', data);
  return data;
}

function getDefaultBookMapping() {
  return {
    '书名': { name: '书名', type: 'title' },
    '作者': { name: '作者', type: 'text' },
    '出版社': { name: '出版社', type: 'text' },
    '出版年': { name: '出版年', type: 'date' },
    '页数': { name: '页数', type: 'number' },
    '定价': { name: '定价', type: 'text' },
    'ISBN': { name: 'ISBN', type: 'text' },
    '装帧': { name: '装帧', type: 'select' },
    '副标题': { name: '副标题', type: 'text' },
    '原作名': { name: '原作名', type: 'text' },
    '译者': { name: '译者', type: 'text' },
    '豆瓣评分': { name: '豆瓣评分', type: 'number' },
    '简介': { name: '简介', type: 'text' },
    '分类': { name: '分类', type: 'multi_select' },
    '封面': { name: '封面', type: 'files' },
    '入库日期': { name: '入库日期', type: 'date' },
    '短评': { name: '短评', type: 'text' }
  };
}
