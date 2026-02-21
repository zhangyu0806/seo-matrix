/**
 * AI 结果到 Notion 属性映射模块
 * 从 ai-analyzer.js 拆分，负责将 AI 分析结果转换为 Notion 属性
 */

/**
 * 将播客 AI 分析结果转换为 Notion 属性
 */
function podcastAiResultToNotionProperties(aiResult, fieldMapping) {
  const props = {};

  const cleanValue = (v) => {
    if (typeof v === 'string') {
      return v.replace(/^["']+|["']+$/g, '').trim();
    }
    return v;
  };

  const buildProp = (value, type) => {
    if (value === undefined || value === null || value === '') return null;

    switch (type) {
      case 'select':
        return { select: { name: cleanValue(String(value)) } };
      case 'multi_select':
        const items = Array.isArray(value) ? value : [value];
        const cleanedItems = items.map(v => cleanValue(String(v))).filter(v => v);
        if (cleanedItems.length === 0) return null;
        return { multi_select: cleanedItems.map(v => ({ name: v })) };
      case 'text':
        const textValue = Array.isArray(value) ? value.map(v => cleanValue(String(v))).join('\n• ') : cleanValue(String(value));
        const finalText = Array.isArray(value) && value.length > 0 ? '• ' + textValue : textValue;
        return { rich_text: [{ text: { content: finalText.slice(0, 2000) } }] };
      case 'number':
        const num = Number(value);
        if (isNaN(num)) return null;
        return { number: num };
      default:
        return { multi_select: Array.isArray(value) ? value.map(v => ({ name: cleanValue(String(v)) })) : [{ name: cleanValue(String(value)) }] };
    }
  };

  // 播客 AI 字段映射
  const builtinDataMap = {
    'AI标签': aiResult.categoryTags,
    '内容类型': aiResult.contentType,
    '内容深度': aiResult.difficulty,
    '目标听众': aiResult.targetAudience,
    '内容要点': aiResult.keyPoints,
    '金句': aiResult.quotes,
    'AI摘要': aiResult.summary,
    'AI嘉宾': aiResult.extractedGuests
  };

  for (const [internalField, config] of Object.entries(fieldMapping)) {
    if (!config || !config.name) continue;

    let value = builtinDataMap[internalField];

    if (value === undefined && aiResult[internalField] !== undefined) {
      value = aiResult[internalField];
    }

    if (value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0)) continue;

    const prop = buildProp(value, config.type || 'multi_select');
    if (prop) {
      props[config.name] = prop;
    }
  }

  return props;
}

/**
 * 将书籍 AI 分析结果转换为 Notion 属性
 */
function aiResultToNotionProperties(aiResult, fieldMapping) {
  const props = {};

  const cleanValue = (v) => {
    if (typeof v === 'string') {
      return v.replace(/^["']+|["']+$/g, '').trim();
    }
    return v;
  };

  const buildProp = (value, type) => {
    if (value === undefined || value === null || value === '') return null;

    switch (type) {
      case 'select':
        return { select: { name: cleanValue(String(value)) } };
      case 'multi_select':
        const items = Array.isArray(value) ? value : [value];
        const cleanedItems = items.map(v => cleanValue(String(v))).filter(v => v);
        if (cleanedItems.length === 0) return null;
        return { multi_select: cleanedItems.map(v => ({ name: v })) };
      case 'text':
        const textValue = Array.isArray(value) ? value.map(v => cleanValue(String(v))).join(', ') : cleanValue(String(value));
        return { rich_text: [{ text: { content: textValue.slice(0, 2000) } }] };
      case 'number':
        const num = Number(value);
        if (isNaN(num)) return null;
        return { number: num };
      case 'url':
        return { url: cleanValue(String(value)) };
      default:
        return { multi_select: Array.isArray(value) ? value.map(v => ({ name: cleanValue(String(v)) })) : [{ name: cleanValue(String(value)) }] };
    }
  };

  // 内置字段映射
  const builtinDataMap = {
    'AI标签': aiResult.categoryTags,
    '虚构类型': aiResult.fictionType,
    '难度': aiResult.difficulty,
    '目标读者': aiResult.targetAudience,
    '基调': aiResult.mood,
    '主题': aiResult.themes,
    '匹配度': aiResult.matchScore,
    'AI推荐': aiResult.recommendation
  };

  for (const [internalField, config] of Object.entries(fieldMapping)) {
    if (!config || !config.name) continue;

    let value = builtinDataMap[internalField];

    if (value === undefined && aiResult[internalField] !== undefined) {
      value = aiResult[internalField];
    }

    if (value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0)) continue;

    const prop = buildProp(value, config.type || 'multi_select');
    if (prop) {
      props[config.name] = prop;
    }
  }

  return props;
}
