/**
 * Notion 块操作模块
 * 从 modules/notion-api.js 拆分
 * 提供页面块读取、章节提取、章节分组构建等功能
 */

/**
 * 获取页面的内容块
 */
async function getPageBlocks(token, pageId) {
  const response = await chrome.runtime.sendMessage({
    type: 'API_REQUEST',
    data: {
      url: `https://api.notion.com/v1/blocks/${pageId}/children`,
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Notion-Version': '2022-06-28'
      }
    }
  });

  if (!response.success) {
    return [];
  }

  return response.data.results || [];
}

function extractExistingChapters(blocks) {
  const notes = new Set();

  function extractFromRichText(richText) {
    if (!richText || !Array.isArray(richText)) return '';
    return richText.map(t => t.plain_text || '').join('');
  }

  function traverse(blockList, currentChapter) {
    for (const block of blockList) {
      let chapterName = currentChapter;

      if (block.type === 'heading_3') {
        chapterName = extractFromRichText(block.heading_3?.rich_text);
      } else if (block.type === 'toggle') {
        chapterName = extractFromRichText(block.toggle?.rich_text);
      }

      if (block.type === 'bulleted_list_item') {
        let content = extractFromRichText(block.bulleted_list_item?.rich_text);
        content = content.replace(/^[📝💡]\s*/, '');
        if (content) {
          const noteKey = '划线-' + chapterName + '-' + content;
          const reviewKey = '笔记-' + chapterName + '-' + content;
          notes.add(noteKey);
          notes.add(reviewKey);
        }
      }

      if (block.type === 'callout') {
        const content = extractFromRichText(block.callout?.rich_text);
        if (content) {
          const noteKey = '划线-' + chapterName + '-' + content;
          const reviewKey = '笔记-' + chapterName + '-' + content;
          notes.add(noteKey);
          notes.add(reviewKey);
        }
      }

      if (block.children) {
        traverse(block.children, chapterName);
      }
    }
  }

  traverse(blocks, '');
  return notes;
}

/**
 * 判断章节是否为子章节（通过章节名称模式识别）
 */
function isSubChapter(chapterTitle) {
  if (!chapterTitle) return false;

  const subChapterPatterns = [
    /^\d+\.\d+/,           // 1.1, 2.3.1
    /^第[一二三四五六七八九十百千\d]+节/,  // 第一节, 第1节
    /^[一二三四五六七八九十]+、/,  // 一、二、
    /^\d+、/,              // 1、2、
    /^[（(]\d+[)）]/,      // (1), （1）
    /^[a-zA-Z]\./,         // a. b.
  ];

  return subChapterPatterns.some(pattern => pattern.test(chapterTitle.trim()));
}

/**
 * 按章节分组构建 Notion 块
 */
function buildChapterGroupedBlocks(notes) {
  const chapterGroups = new Map();

  notes.forEach(note => {
    const chapterKey = note.chapter || '未知章节';
    if (!chapterGroups.has(chapterKey)) {
      chapterGroups.set(chapterKey, {
        chapter: chapterKey,
        chapterIdx: note.chapterIdx ?? 9999,
        chapterLevel: note.chapterLevel ?? 1,
        isSubChapter: isSubChapter(chapterKey),
        notes: []
      });
    }
    chapterGroups.get(chapterKey).notes.push(note);
  });

  const sortedChapters = Array.from(chapterGroups.values())
    .sort((a, b) => a.chapterIdx - b.chapterIdx);

  const blocks = [];

  for (const group of sortedChapters) {
    const noteBlocks = group.notes.map(note => {
      const typeIcon = note.type === '笔记' ? '📝' : '💡';
      let content = note.content || '';

      if (note.abstract && note.type === '笔记') {
        content = `${content}\n原文：${note.abstract}`;
      }

      return {
        object: 'block',
        type: 'bulleted_list_item',
        bulleted_list_item: {
          rich_text: [
            {
              type: 'text',
              text: { content: `${typeIcon} ${content}` }
            }
          ]
        }
      };
    });

    if (group.isSubChapter) {
      blocks.push({
        object: 'block',
        type: 'toggle',
        toggle: {
          rich_text: [
            {
              type: 'text',
              text: { content: group.chapter },
              annotations: { bold: true }
            }
          ],
          children: noteBlocks
        }
      });
    } else {
      blocks.push({
        object: 'block',
        type: 'heading_3',
        heading_3: {
          rich_text: [
            {
              type: 'text',
              text: { content: group.chapter }
            }
          ],
          is_toggleable: true,
          children: noteBlocks
        }
      });
    }
  }

  return blocks;
}
