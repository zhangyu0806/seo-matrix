/**
 * Notion API 模块
 * 书名/作者匹配已移至 modules/notion-title-match.js
 * 块操作/章节分组已移至 modules/notion-blocks.js
 */

/**
 * 查找书籍页面
 */
async function findBookPage(token, databaseId, title, author) {
  console.log(`\n🔍 查找书籍: "${title}" - ${author}`);

  let allPages = [];
  let hasMore = true;
  let startCursor = undefined;

  while (hasMore) {
    const body = { page_size: 100 };
    if (startCursor) body.start_cursor = startCursor;

    const response = await chrome.runtime.sendMessage({
      type: 'API_REQUEST',
      data: {
        url: `https://api.notion.com/v1/databases/${databaseId}/query`,
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Notion-Version': '2022-06-28'
        },
        body: body
      }
    });

    if (!response.success) {
      throw new Error(response.error || '查询数据库失败');
    }

    allPages = allPages.concat(response.data.results || []);
    hasMore = response.data.has_more;
    startCursor = response.data.next_cursor;

    if (allPages.length >= 500) {
      console.log(`   ⚠️ 数据库页面过多，只查询前 ${allPages.length} 个`);
      break;
    }
  }

  const pages = allPages;
  console.log(`   数据库中有 ${pages.length} 个页面`);

  // 在客户端匹配书名和作者
  let matchCount = 0;
  const candidates = [];

  for (const page of pages) {
    const pageProps = page.properties || {};

    // 提取书名（title 类型）
    const titleField = Object.values(pageProps).find(p => p.type === 'title');
    const pageTitle = titleField?.title?.[0]?.plain_text || '';

    // 提取作者（rich_text 或 text 类型）
    const authorField = Object.values(pageProps).find(p =>
      p.type === 'rich_text' || p.type === 'text'
    );
    const pageAuthor = authorField?.rich_text?.[0]?.plain_text ||
                      authorField?.text?.[0]?.plain_text ||
                      authorField?.name ||
                      '';

    matchCount++;
    if (matchCount <= 3) {
      console.log(`   [${matchCount}] 检查: "${pageTitle}" - ${pageAuthor}`);
    }

    // 匹配逻辑
    const titleMatch = isTitleMatch(title, pageTitle);
    const authorMatch = isAuthorMatch(author, pageAuthor);

    if (titleMatch) {
      candidates.push({
        title: pageTitle,
        author: pageAuthor,
        titleMatch,
        authorMatch,
        page
      });
    }

    if (titleMatch && authorMatch) {
      console.log(`   ✓ 匹配成功: "${title}" → "${pageTitle}"`);
      return {
        id: page.id,
        url: page.url
      };
    }

    // 如果书名完全匹配（不是模糊匹配），即使作者不匹配也接受
    if (titleMatch && title.trim() === pageTitle.trim()) {
      console.log(`   ✓ 书名完全匹配（忽略作者差异）: "${title}" → "${pageTitle}"`);
      console.log(`   ℹ️  作者: "${author}" vs "${pageAuthor}"`);
      return {
        id: page.id,
        url: page.url
      };
    }
  }

  // 未找到完全匹配，输出候选项帮助调试
  if (candidates.length > 0) {
    console.log(`   ⚠️  找到 ${candidates.length} 个书名相似的候选项:`);
    candidates.forEach((c, i) => {
      console.log(`      [${i + 1}] "${c.title}" - ${c.author || '无作者'} ${c.authorMatch ? '✓作者匹配' : '✗作者不匹配'}`);
    });

    const firstCandidate = candidates[0];

    if (candidates.length === 1) {
      console.log('   ✓ 只有一个候选项，直接返回（宽松匹配）');
      return {
        id: firstCandidate.page.id,
        url: firstCandidate.page.url
      };
    }

    const firstTitle = firstCandidate.title.trim();
    const queryTitle = title.trim();
    if (firstTitle === queryTitle || firstTitle.includes(queryTitle) || queryTitle.includes(firstTitle)) {
      console.log('   ✓ 第一个候选项书名高度匹配，返回（宽松匹配）');
      return {
        id: firstCandidate.page.id,
        url: firstCandidate.page.url
      };
    }

    console.log('   ⚠️  有多个候选项且无法自动选择，建议手动检查');
  } else {
    console.log(`   ✗ 未找到匹配: "${title}" - ${author}`);
    console.log('   💡 提示: 检查 Notion 数据库中是否有类似书名的页面');
  }

  return null;
}

/**
 * 创建书籍页面（当找不到时自动创建）
 */
async function createBookPage(token, databaseId, book) {
  console.log(`\n📖 创建新书籍页面: "${book.title}"`);

  const properties = {
    '书名': {
      title: [{
        type: 'text',
        text: { content: book.title }
      }]
    }
  };

  if (book.author) {
    properties['作者'] = {
      rich_text: [{
        type: 'text',
        text: { content: book.author }
      }]
    };
  }

  if (book.cover) {
    properties['封面'] = {
      files: [{
        type: 'external',
        name: '封面',
        external: { url: book.cover }
      }]
    };
  }

  properties['入库日期'] = {
    date: { start: new Date().toISOString().split('T')[0] }
  };

  const response = await chrome.runtime.sendMessage({
    type: 'API_REQUEST',
    data: {
      url: 'https://api.notion.com/v1/pages',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Notion-Version': '2022-06-28'
      },
      body: {
        parent: { database_id: databaseId },
        properties: properties
      }
    }
  });

  if (!response.success) {
    throw new Error(response.error || '创建书籍页面失败');
  }

  console.log(`   ✅ 书籍页面创建成功: ${response.data.id}`);
  return {
    id: response.data.id,
    url: response.data.url
  };
}

/**
 * 构建 Notion 属性值
 */
function buildNotionProperty(fieldKey, fieldType, value) {
  if (value === undefined || value === null) return null;
  if (value === '' && fieldType !== 'title') return null;

  switch (fieldType) {
    case 'title':
      if (typeof value === 'object' && value.value !== undefined) {
        return {
          title: [{
            type: 'text',
            text: { content: String(value.value || '') },
            ...(value.url ? { href: value.url } : {})
          }]
        };
      }
      return {
        title: [{
          type: 'text',
          text: { content: String(value) }
        }]
      };

    case 'rich_text':
    case 'text':
      return {
        rich_text: [{
          type: 'text',
          text: { content: String(value) }
        }]
      };

    case 'url':
      return { url: String(value) };

    case 'select':
      return { select: { name: String(value) } };

    case 'multi_select':
      if (Array.isArray(value)) {
        return {
          multi_select: value.map(v => ({ name: String(v) }))
        };
      } else {
        return {
          multi_select: [{ name: String(value) }]
        };
      }

    case 'number':
      const num = parseFloat(value);
      return isNaN(num) ? null : { number: num };

    case 'date':
      return { date: { start: String(value) } };

    case 'files':
      if (Array.isArray(value)) {
        return {
          files: value.map(url => ({
            type: 'external',
            name: url.split('/').pop() || 'image',
            external: { url }
          }))
        };
      } else {
        return {
          files: [{
            type: 'external',
            name: String(value).split('/').pop() || 'image',
            external: { url: String(value) }
          }]
        };
      }

    default:
      return null;
  }
}
