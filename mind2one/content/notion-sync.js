// Notion API helpers for content script

async function findExistingPageByTitle(token, databaseId, title, titleField) {
  const response = await safeSendMessage({
    type: 'API_REQUEST',
    data: {
      url: `https://api.notion.com/v1/databases/${databaseId}/query`,
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json'
      },
      body: {
        filter: { 
          property: titleField, 
          title: { equals: title } 
        }
      }
    }
  });

  if (!response.success) {
    throw new Error(response.error || '查询失败');
  }

  return response.data.results[0] || null;
}

async function findExistingPageByUrl(token, databaseId, url, urlField) {
  const response = await safeSendMessage({
    type: 'API_REQUEST',
    data: {
      url: `https://api.notion.com/v1/databases/${databaseId}/query`,
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json'
      },
      body: {
        filter: {
          property: urlField,
          url: { equals: url }
        }
      }
    }
  });

  if (!response.success) {
    throw new Error(response.error || '查询失败');
  }

  return response.data.results[0] || null;
}

async function createNotionPage(token, databaseId, properties, coverUrl) {
  const body = {
    parent: { database_id: databaseId },
    properties,
  };

  if (coverUrl) {
    body.cover = { type: 'external', external: { url: coverUrl } };
    body.icon = { type: 'external', external: { url: coverUrl } };
  }

  const response = await safeSendMessage({
    type: 'API_REQUEST',
    data: {
      url: 'https://api.notion.com/v1/pages',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json'
      },
      body
    }
  });

  if (!response.success) {
    throw new Error(response.error || '创建失败');
  }

  return response.data;
}

async function updateNotionPage(token, pageId, properties) {
  const response = await safeSendMessage({
    type: 'API_REQUEST',
    data: {
      url: `https://api.notion.com/v1/pages/${pageId}`,
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json'
      },
      body: { properties }
    }
  });

  if (!response.success) {
    throw new Error(response.error || '更新失败');
  }

  return response.data;
}

async function createTranscriptSubpage(token, parentPageId, content) {
  const blocks = [];

  if (content.summary) {
    blocks.push({
      object: 'block',
      type: 'heading_2',
      heading_2: {
        rich_text: [{ type: 'text', text: { content: '内容摘要' } }]
      }
    });
    blocks.push({
      object: 'block',
      type: 'paragraph',
      paragraph: {
        rich_text: [{ type: 'text', text: { content: content.summary } }]
      }
    });
  }

  if (content.outline && content.outline.length > 0) {
    blocks.push({
      object: 'block',
      type: 'heading_2',
      heading_2: {
        rich_text: [{ type: 'text', text: { content: '内容大纲' } }]
      }
    });

    for (const section of content.outline) {
      blocks.push({
        object: 'block',
        type: 'heading_3',
        heading_3: {
          rich_text: [{ type: 'text', text: { content: section.title || '未命名章节' } }]
        }
      });
      if (section.content) {
        blocks.push({
          object: 'block',
          type: 'paragraph',
          paragraph: {
            rich_text: [{ type: 'text', text: { content: section.content } }]
          }
        });
      }
    }
  }

  if (content.quotes && content.quotes.length > 0) {
    blocks.push({
      object: 'block',
      type: 'heading_2',
      heading_2: {
        rich_text: [{ type: 'text', text: { content: '精彩金句' } }]
      }
    });

    for (const quote of content.quotes) {
      blocks.push({
        object: 'block',
        type: 'quote',
        quote: {
          rich_text: [{ type: 'text', text: { content: quote } }]
        }
      });
    }
  }

  if (content.transcript) {
    blocks.push({
      object: 'block',
      type: 'heading_2',
      heading_2: {
        rich_text: [{ type: 'text', text: { content: '完整转录文本' } }]
      }
    });

    const chunkSize = 2000;
    for (let i = 0; i < content.transcript.length; i += chunkSize) {
      const chunk = content.transcript.slice(i, i + chunkSize);
      blocks.push({
        object: 'block',
        type: 'paragraph',
        paragraph: {
          rich_text: [{ type: 'text', text: { content: chunk } }]
        }
      });
    }
  }

  const response = await safeSendMessage({
    type: 'API_REQUEST',
    data: {
      url: 'https://api.notion.com/v1/pages',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json'
      },
      body: {
        parent: { page_id: parentPageId },
        properties: {
          title: {
            title: [{ text: { content: `${content.title} - 转录与大纲` } }]
          }
        },
        children: blocks.slice(0, 100)
      }
    }
  });

  if (!response.success) {
    throw new Error(response.error || '创建子页面失败');
  }

  if (blocks.length > 100) {
    const subpageId = response.data.id;
    for (let i = 100; i < blocks.length; i += 100) {
      const batch = blocks.slice(i, i + 100);
      await safeSendMessage({
        type: 'API_REQUEST',
        data: {
          url: `https://api.notion.com/v1/blocks/${subpageId}/children`,
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Notion-Version': '2022-06-28',
            'Content-Type': 'application/json'
          },
          body: {
            children: batch
          }
        }
      });
    }
  }

  return response.data;
}

function buildNotionProperties(data, mapping, contentType) {
  const props = {};
  
  const buildProp = (value, type, url) => {
    if (value === undefined || value === null || value === '') return null;
    
    switch (type) {
      case 'title':
        if (url) {
          return { title: [{ text: { content: String(value).slice(0, 2000), link: { url: url } } }] };
        }
        return { title: [{ text: { content: String(value).slice(0, 2000) } }] };
      case 'text':
        return { rich_text: [{ text: { content: String(value).slice(0, 2000) } }] };
      case 'url':
        return { url: value };
      case 'select':
        return { select: { name: String(value) } };
      case 'multi_select':
        const items = Array.isArray(value) ? value : [value];
        return { multi_select: items.map(v => ({ name: String(v) })) };
      case 'status':
        return { status: { name: String(value) } };
      case 'date':
        if (value.includes('T')) {
          return { date: { start: value, time_zone: 'Asia/Shanghai' } };
        } else {
          return { date: { start: value } };
        }
      case 'files':
        return { files: [{ type: 'external', name: 'Cover', external: { url: value } }] };
      case 'number':
        return { number: Number(value) };
      default:
        return { rich_text: [{ text: { content: String(value).slice(0, 2000) } }] };
    }
  };
  
  let dataMap;
  if (contentType === '电影') {
    dataMap = {
      '电影名': data.title,
      '豆瓣链接': data.url,
      '导演': data.director,
      '演员': data.actors,
      '类型': data.genres,
      '豆瓣评分': data.doubanRating,
      '简介': data.summary,
      'IMDB': data.imdb,
      '封面': data.cover,
      '入库日期': data.date,
      '评分': data.rating,
      '短评': data.comment
    };
  } else if (contentType === '播客') {
    dataMap = {
      '标题': data.title,
      '播客名称': data.podcastName,
      '主播': data.host,
      '嘉宾': data.guests,
      '发布时间': data.pubDate,
      '时长': data.duration,
      '简介': data.summary,
      '封面': data.cover,
      '播放量': data.playCount,
      '评论数': data.commentCount,
      '点赞数': data.likeCount,
      '入库日期': data.date
    };
  } else {
    dataMap = {
      '书名': data.title,
      '豆瓣链接': data.url,
      '作者': data.author,
      '出版社': data.publisher,
      '出版年': data.pubDate,
      '页数': data.pages ? parseInt(data.pages, 10) : null,
      '定价': data.price,
      'ISBN': data.isbn,
      '装帧': data.binding,
      '副标题': data.subtitle,
      '原作名': data.originalTitle,
      '译者': data.translator,
      '豆瓣评分': data.doubanRating,
      '简介': data.summary,
      '分类': data.tags,
      '封面': data.cover,
      '入库日期': data.date,
      '短评': data.comment
    };
  }
  
  console.log('Data map:', dataMap);
  
  for (const [internalField, config] of Object.entries(mapping)) {
    if (!config || !config.name) continue;
    
    const value = dataMap[internalField];
    if (value === undefined || value === null || value === '') continue;
    
    let prop;
    if (internalField === '书名' || internalField === '电影名' || internalField === '标题') {
      prop = buildProp(value, config.type || 'title', data.url);
    } else {
      prop = buildProp(value, config.type || 'text');
    }
    
    if (prop) {
      props[config.name] = prop;
    }
  }
  
  return props;
}
