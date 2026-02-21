// ==================== 微信读书 AI 功能 ====================
// 从 sidepanel.js 提取的 AI 智能推荐相关函数

async function callAIForRecommendation(config, prompt, maxTokens) {
  const preset = window.AIAnalyzer?.AI_PROVIDER_PRESETS[config.aiProvider] || {};
  const apiType = preset.apiType || 'openai';
  
  console.log('[DEBUG] callAIForRecommendation, provider:', config.aiProvider, 'apiType:', apiType);
  console.log('[DEBUG] preset:', preset);
  console.log('[DEBUG] endpoint:', config.aiEndpoint || preset.endpoint);
  console.log('[DEBUG] model:', config.aiModel || preset.defaultModel);

  if (apiType === 'gemini') {
    const endpoint = (config.aiEndpoint || preset.endpoint).replace('{model}', config.aiModel || preset.defaultModel);
    const url = endpoint + '?key=' + config.aiApiKey;
    console.log('[DEBUG] Gemini URL:', url.replace(config.aiApiKey, '***'));

    var response = await chrome.runtime.sendMessage({
      type: 'API_REQUEST',
      data: {
        url: url,
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: {
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.5, maxOutputTokens: maxTokens || 2000 }
        }
      }
    });

    console.log('[DEBUG] Gemini 响应:', response);
    if (!response.success) throw new Error(response.error || 'Gemini API 调用失败');
    if (response.data?.error) throw new Error(response.data.error.message || 'Gemini API 错误');

    const candidates = response.data?.candidates;
    if (!candidates || candidates.length === 0) throw new Error('Gemini 返回无效');

    const parts = candidates[0]?.content?.parts;
    if (!parts || parts.length === 0) throw new Error('Gemini 返回内容为空');

    return parts[0].text;

  } else if (apiType === 'anthropic') {
    console.log('[DEBUG] Anthropic 请求');
    var response = await chrome.runtime.sendMessage({
      type: 'API_REQUEST',
      data: {
        url: config.aiEndpoint || preset.endpoint,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': config.aiApiKey,
          'anthropic-version': '2023-06-01'
        },
        body: {
          model: config.aiModel || preset.defaultModel,
          max_tokens: maxTokens || 2000,
          messages: [{ role: 'user', content: prompt }]
        }
      }
    });

    console.log('[DEBUG] Anthropic 响应:', response);
    if (!response.success) throw new Error(response.error || 'Claude API 调用失败');

    const content = response.data?.content;
    if (!content || content.length === 0) throw new Error('Claude 返回内容为空');

    return content[0].text || '';

  } else {
    console.log('[DEBUG] OpenAI 兼容请求, endpoint:', config.aiEndpoint || preset.endpoint);
    var response = await chrome.runtime.sendMessage({
      type: 'API_REQUEST',
      data: {
        url: config.aiEndpoint || preset.endpoint,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + config.aiApiKey
        },
        body: {
          model: config.aiModel || preset.defaultModel,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.5,
          max_tokens: maxTokens || 2000
        }
      }
    });

    console.log('[DEBUG] OpenAI 响应:', response);
    if (!response.success) throw new Error(response.error || 'AI 调用失败');

    const choices = response.data?.choices;
    if (!choices || choices.length === 0) throw new Error('API 返回无效');

    return choices[0].message?.content || choices[0].message?.reasoning_content || '';
  }
}

/**
 * 显示 AI 智能推荐
 */
async function showAIRecommendation(books, noteCount) {
  const config = await chrome.storage.sync.get(['aiProvider', 'aiApiKey', 'aiModel', 'aiEndpoint', 'notionToken', 'wereadNotesDatabaseId']);

  if (!config.aiProvider || !config.aiApiKey) {
    return;
  }

  if (noteCount === 0) {
    return;
  }

  const recommendationEl = document.getElementById('weread-ai-recommendation');
  const textEl = document.getElementById('weread-ai-recommend-text');
  const optionsEl = document.getElementById('weread-ai-options');

  const recommendations = await analyzeNotesForRecommendations(books, noteCount);

  if (recommendations.length === 0) {
    return;
  }

  textEl.textContent = '已同步 ' + noteCount + ' 条笔记，AI 为您推荐以下功能：';
  optionsEl.textContent = '';

  recommendations.forEach(rec => {
    const option = createSafeElement('div', {
      className: 'weread-ai-option',
      'data-type': rec.type,
      'data-book': rec.bookId || ''
    });

    option.appendChild(createSafeElement('div', { className: 'weread-ai-option-icon', textContent: rec.icon }));

    const content = createSafeElement('div', { className: 'weread-ai-option-content' });
    content.appendChild(createSafeElement('div', { className: 'weread-ai-option-title', textContent: rec.title }));
    content.appendChild(createSafeElement('div', { className: 'weread-ai-option-desc', textContent: rec.desc }));
    option.appendChild(content);

    if (rec.badge) {
      option.appendChild(createSafeElement('div', { className: 'weread-ai-option-badge', textContent: rec.badge }));
    }

    option.addEventListener('click', () => {
      handleAIRecommendation(rec.type, rec.bookId, books, config);
    });

    optionsEl.appendChild(option);
  });

  recommendationEl.classList.remove('hidden');
}

/**
 * 分析笔记，生成推荐
 */
async function analyzeNotesForRecommendations(books, noteCount) {
  const recommendations = [];

  if (noteCount >= 10) {
    recommendations.push({
      type: 'mindmap',
      icon: '🧠',
      title: '知识脑图',
      desc: '基于所有笔记生成思维导图，理清全书知识结构',
      badge: '推荐'
    });
  }

  for (const book of books) {
    const bookRecommendations = [];

    const notesResponse = await chrome.runtime.sendMessage({
      type: 'WEREAD_GET_NOTES',
      data: { bookId: book.bookId }
    });

    if (!notesResponse.success) continue;

    const notes = notesResponse.data || [];
    const chapterNoteCount = {};

    notes.forEach(note => {
      const chapter = note.chapter || '未知章节';
      chapterNoteCount[chapter] = (chapterNoteCount[chapter] || 0) + 1;
    });

    const busyChapters = Object.entries(chapterNoteCount)
      .filter(([_, count]) => count >= 5)
      .sort((a, b) => b[1] - a[1]);

    if (busyChapters.length > 0) {
      bookRecommendations.push({
        type: 'summary',
        icon: '📝',
        title: '章节摘要',
        desc: busyChapters.length + ' 个章节有 ' + busyChapters[0][1] + '+ 条笔记，适合生成摘要',
        bookId: book.bookId
      });
    }

    const hasReview = notes.some(note => note.type === '笔记');
    if (hasReview && noteCount >= 5) {
      bookRecommendations.push({
        type: 'reflection',
        icon: '💭',
        title: '读书心得',
        desc: '基于您的笔记和想法，生成第一人称读书心得',
        bookId: book.bookId
      });
    }

    bookRecommendations.forEach(rec => {
      rec.bookTitle = book.title;
      recommendations.push(rec);
    });
  }

  return recommendations;
}

/**
 * 处理 AI 推荐
 */
async function handleAIRecommendation(type, bookId, books, config) {
  const book = bookId ? books.find(b => b.bookId === bookId) : books[0];

  if (!book) {
    showToast('未找到书籍信息', 'error');
    return;
  }

  try {
    switch (type) {
      case 'mindmap':
        await generateMindMap(book, config);
        break;
      case 'summary':
        await generateChapterSummary(book, config);
        break;
      case 'reflection':
        await generateReadingReflection(book, config);
        break;
    }
  } catch (error) {
    console.error('AI 生成失败:', error);
    showToast('生成失败: ' + error.message, 'error');
  }
}

/**
 * 生成知识脑图（Mermaid）
 */
async function generateMindMap(book, config) {
  showToast('正在生成知识脑图...', 'success');
  console.log('[DEBUG] generateMindMap 开始, book:', book.title);

  const notesResponse = await chrome.runtime.sendMessage({
    type: 'WEREAD_GET_NOTES',
    data: { bookId: book.bookId }
  });

  console.log('[DEBUG] 获取笔记响应:', notesResponse.success, '数量:', (notesResponse.data || []).length);

  if (!notesResponse.success) {
    throw new Error('获取笔记失败');
  }

  const notes = notesResponse.data || [];

  if (notes.length === 0) {
    throw new Error('没有找到笔记');
  }

  const notesContent = notes.map(note => {
    const chapter = note.chapter && note.chapter !== '未知章节' ? '【' + note.chapter + '】' : '';
    return '- ' + chapter + ' ' + note.content;
  }).join('\n');

  const prompt = '请基于以下读书笔记，生成一个 Mermaid 格式的思维导图（mindmap）。\n\n' +
    '书名：《' + book.title + '》\n' +
    '作者：' + (book.author || '未知') + '\n\n' +
    '笔记内容：\n' + notesContent.substring(0, 8000) + '\n\n' +
    '要求：\n' +
    '1. 提取 3-5 个核心概念作为主要分支\n' +
    '2. 每个分支下有 2-4 个子概念\n' +
    '3. 使用 Mermaid mindmap 语法\n' +
    '4. 只返回 Mermaid 代码，不要其他内容\n' +
    '5. 节点名称简洁，不超过 10 个字\n\n' +
    '格式示例：\n' +
    'mindmap\n' +
    '  root((书名))\n' +
    '    核心概念1\n' +
    '      子概念1\n' +
    '      子概念2\n' +
    '    核心概念2\n' +
    '      子概念3\n' +
    '      子概念4';

  console.log('[DEBUG] 调用 AI, prompt 长度:', prompt.length);
  const content = await callAIForRecommendation(config, prompt, 2000);
  console.log('[DEBUG] AI 返回:', content?.substring(0, 200));

  const mermaidMatch = content.match(/```mermaid\n([\s\S]*?)\n```/) ||
                      content.match(/mindmap[\s\S]*/);

  if (!mermaidMatch) {
    throw new Error('AI 返回格式不正确');
  }

  const mermaidCode = mermaidMatch[1] || mermaidMatch[0];
  console.log('[DEBUG] Mermaid 代码:', mermaidCode?.substring(0, 100));

  const page = await findBookPage(config.notionToken, config.wereadNotesDatabaseId, book.title, book.author);
  console.log('[DEBUG] 找到页面:', page?.id);
  
  if (!page) {
    throw new Error('未找到书籍页面');
  }

  const codeBlock = {
    object: 'block',
    type: 'code',
    code: {
      rich_text: [{
        type: 'text',
        text: { content: mermaidCode }
      }],
      language: 'mermaid'
    }
  };

  const response = await chrome.runtime.sendMessage({
    type: 'API_REQUEST',
    data: {
      url: 'https://api.notion.com/v1/blocks/' + page.id + '/children',
      method: 'PATCH',
      headers: {
        'Authorization': 'Bearer ' + config.notionToken,
        'Content-Type': 'application/json',
        'Notion-Version': '2022-06-28'
      },
      body: {
        children: [codeBlock]
      }
    }
  });
  console.log('[DEBUG] Notion 添加 block 响应:', response);

  if (!response.success) {
    throw new Error(response.error || '添加到 Notion 失败');
  }

  showToast('知识脑图已生成！', 'success');
}

/**
 * 生成章节摘要
 */
async function generateChapterSummary(book, config) {
  showToast('正在生成章节摘要...', 'success');

  const notesResponse = await chrome.runtime.sendMessage({
    type: 'WEREAD_GET_NOTES',
    data: { bookId: book.bookId }
  });

  if (!notesResponse.success) {
    throw new Error('获取笔记失败');
  }

  const notes = notesResponse.data || [];

  const chapterNotes = {};
  notes.forEach(note => {
    const chapter = note.chapter || '未知章节';
    if (!chapterNotes[chapter]) {
      chapterNotes[chapter] = [];
    }
    chapterNotes[chapter].push(note);
  });

  for (const [chapter, chapterNotesList] of Object.entries(chapterNotes)) {
    if (chapterNotesList.length < 5) continue;

    const notesText = chapterNotesList.map(n => '- ' + n.content).join('\n');

    const prompt = '请为以下读书笔记生成章节摘要：\n\n' +
      '书名：《' + book.title + '》\n' +
      '章节：' + chapter + '\n\n' +
      '笔记内容：\n' + notesText + '\n\n' +
      '请生成（JSON 格式）：\n' +
      '{\n' +
      '  "主题": "用一句话概括本章主题（不超过30字）",\n' +
      '  "核心观点": ["观点1", "观点2", "观点3"],\n' +
      '  "金句": "最精彩的观点或句子"\n' +
      '}\n\n' +
      '只返回 JSON，不要其他内容。';

    let content;
    try {
      content = await callAIForRecommendation(config, prompt, 1000);
    } catch (e) {
      continue;
    }

    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) continue;

    let summary;
    try {
      summary = JSON.parse(jsonMatch[0]);
    } catch (parseError) {
      console.error('[AI Recommendation] JSON 解析失败:', parseError.message, '原始内容:', jsonMatch[0].substring(0, 200));
      continue;
    }

    const summaryBlock = {
      object: 'block',
      type: 'callout',
      callout: {
        rich_text: [
          {
            type: 'text',
            text: { content: '## ' + chapter + '\n\n', bold: true }
          },
          {
            type: 'text',
            text: { content: '**主题**：' + (summary['主题'] || '') + '\n\n' }
          },
          {
            type: 'text',
            text: { content: '**核心观点**：\n' }
          },
          ...(summary['核心观点'] || []).map((point, i) => ({
            type: 'text',
            text: { content: (i + 1) + '. ' + point + '\n' }
          })),
          {
            type: 'text',
            text: { content: '\n**金句**：' + (summary['金句'] || '') }
          }
        ],
        color: 'yellow'
      }
    };

    const page = await findBookPage(config.notionToken, config.wereadNotesDatabaseId, book.title, book.author);
    if (page) {
      await chrome.runtime.sendMessage({
        type: 'API_REQUEST',
        data: {
          url: 'https://api.notion.com/v1/blocks/' + page.id + '/children',
          method: 'PATCH',
          headers: {
            'Authorization': 'Bearer ' + config.notionToken,
            'Content-Type': 'application/json',
            'Notion-Version': '2022-06-28'
          },
          body: {
            children: [summaryBlock]
          }
        }
      });
    }
  }

  showToast('章节摘要已生成！', 'success');
}

/**
 * 生成读书心得
 */
async function generateReadingReflection(book, config) {
  showToast('正在生成读书心得...', 'success');

  const notesResponse = await chrome.runtime.sendMessage({
    type: 'WEREAD_GET_NOTES',
    data: { bookId: book.bookId }
  });

  if (!notesResponse.success) {
    throw new Error('获取笔记失败');
  }

  const notes = notesResponse.data || [];
  const notesContent = notes.map(note => '- ' + note.content).join('\n');

  const prompt = '请基于以下读书笔记，生成一篇第一人称的读书心得（300字左右）：\n\n' +
    '书名：《' + book.title + '》\n' +
    '作者：' + (book.author || '未知') + '\n\n' +
    '笔记内容：\n' + notesContent.substring(0, 5000) + '\n\n' +
    '要求：\n' +
    '1. 用第一人称（我学到了、我认为、作者提出等）\n' +
    '2. 总结 3-5 个核心收获\n' +
    '3. 语言自然流畅，像真实的心得\n' +
    '4. 300字左右\n' +
    '5. 只返回心得内容，不要其他文字';

  const reflection = await callAIForRecommendation(config, prompt, 1000);

  const reflectionBlock = {
    object: 'block',
    type: 'callout',
    callout: {
      rich_text: [
        {
          type: 'text',
          text: { content: '## 📖 读书心得\n\n', bold: true }
        },
        {
          type: 'text',
          text: { content: reflection }
        }
      ],
      color: 'green'
    }
  };

  const page = await findBookPage(config.notionToken, config.wereadNotesDatabaseId, book.title, book.author);
  if (page) {
    await chrome.runtime.sendMessage({
      type: 'API_REQUEST',
      data: {
        url: 'https://api.notion.com/v1/blocks/' + page.id + '/children',
        method: 'PATCH',
        headers: {
          'Authorization': 'Bearer ' + config.notionToken,
          'Content-Type': 'application/json',
          'Notion-Version': '2022-06-28'
        },
        body: {
          children: [reflectionBlock]
        }
      }
    });
  }

  showToast('读书心得已生成！', 'success');
}
