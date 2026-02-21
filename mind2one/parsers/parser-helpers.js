function proxyImageUrl(url) {
  if (!url) return '';
  if (url.includes('doubanio.com') || url.includes('douban.com')) {
    return `${DEFAULT_IMAGE_PROXY_URL}?url=${encodeURIComponent(url)}`;
  }
  return url;
}

function getUserRating() {
  const ratingEl = document.querySelector('#interest_sectl .rating');
  if (!ratingEl) return null;
  
  const starCount = ratingEl.querySelectorAll('.rating-star').length;
  const classMatch = ratingEl.className.match(/rating(\d)/);
  const stars = starCount || (classMatch ? parseInt(classMatch[1], 10) : 0);
  
  if (stars >= 1 && stars <= 5) {
    const ratingMap = { 1: '⭐️', 2: '⭐️⭐️', 3: '⭐️⭐️⭐️', 4: '⭐️⭐️⭐️⭐️', 5: '⭐️⭐️⭐️⭐️⭐️' };
    return ratingMap[stars];
  }
  return null;
}

function getUserStatus() {
  const statusEl = document.querySelector('#interest_sectl .interest_status') ||
                   document.querySelector('.j.a_stars');
  if (!statusEl) return null;
  
  const text = statusEl.textContent;
  if (text.includes('看过') || text.includes('读过')) return '看过';
  if (text.includes('在看') || text.includes('在读')) return '在看';
  if (text.includes('想看') || text.includes('想读')) return '想看';
  return null;
}

function extractInfo(container, label) {
  const spans = container.querySelectorAll('span.pl');
  for (const span of spans) {
    if (span.textContent.includes(label)) {
      let text = '';
      let node = span.nextSibling;
      
      while (node) {
        if (node.nodeName === 'BR') break;
        if (node.nodeType === 1 && node.classList?.contains('pl')) break;
        
        if (node.nodeType === 3) {
          text += node.textContent;
        } else if (node.nodeType === 1) {
          text += node.textContent;
        }
        node = node.nextSibling;
      }
      
      text = text.replace(/[:：]/g, '').trim();
      text = text.replace(/\s+/g, ' ').trim();
      
      return text;
    }
  }
  return '';
}

function extractInfoMultiple(container, label) {
  const results = [];
  const spans = container.querySelectorAll('span.pl');
  for (const span of spans) {
    if (span.textContent.includes(label)) {
      let sibling = span.nextElementSibling;
      while (sibling && sibling.tagName === 'SPAN' && sibling.getAttribute('property')) {
        results.push(sibling.textContent.trim());
        sibling = sibling.nextElementSibling;
      }
      break;
    }
  }
  return results;
}

function extractSummary() {
  const summaryEl = document.querySelector('#link-report .intro') || 
                    document.querySelector('[property="v:summary"]') ||
                    document.querySelector('.related_info .indent');
  
  if (!summaryEl) return '';
  
  const clone = summaryEl.cloneNode(true);
  clone.querySelectorAll('style').forEach(el => el.remove());
  
  let text = clone.textContent || '';
  
  text = text
    .replace(/\.intro\s*p\s*\{[^}]*\}/g, '')
    .replace(/内容简介[：:]\s*/g, '')
    .replace(/\(展开全部\)/g, '')
    .replace(/-{3,}/g, '')
    .replace(/编辑推荐[：:][\s\S]*/g, '')
    .replace(/媒体及专家评论[：:][\s\S]*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  
  return text.slice(0, 2000);
}

function formatDuration(isoDuration) {
  if (!isoDuration) return '';
  const match = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return isoDuration;

  const hours = match[1] ? parseInt(match[1]) : 0;
  const minutes = match[2] ? parseInt(match[2]) : 0;
  const seconds = match[3] ? parseInt(match[3]) : 0;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function parseCount(text) {
  if (!text) return 0;
  let num = parseFloat(text);
  if (text.includes('亿')) {
    num *= 100000000;
  } else if (text.includes('万')) {
    num *= 10000;
  }
  return Math.round(num);
}
