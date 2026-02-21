/**
 * AI 响应解析模块
 * 从 ai-analyzer.js 拆分，负责解析 AI 返回的 JSON/文本
 */

/**
 * 解析播客 AI 返回的 JSON
 */
function parsePodcastAIResponse(text, customFields = []) {
  if (!text) {
    throw new Error('AI 返回为空');
  }

  console.log('Parsing podcast AI response, length:', text.length);

  // 尝试找到 JSON 对象
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      const jsonResult = JSON.parse(jsonMatch[0]);
      console.log('Parsed podcast JSON:', jsonResult);

      const result = {
        categoryTags: jsonResult.category_tags || [],
        contentType: jsonResult.content_type || '',
        difficulty: jsonResult.difficulty || '',
        targetAudience: jsonResult.target_audience || [],
        keyPoints: jsonResult.key_points || [],
        quotes: jsonResult.quotes || [],
        summary: jsonResult.summary || '',
        outline: jsonResult.outline || [],
        extractedGuests: jsonResult.extracted_guests || []
      };

      // 提取自定义字段
      for (const field of customFields) {
        if (jsonResult[field.key] !== undefined) {
          result[field.key] = jsonResult[field.key];
        }
      }

      return result;
    } catch (e) {
      console.log('JSON parse failed for podcast, trying text extraction');
    }
  }

  // 如果没有找到有效 JSON，返回空结果
  console.log('Failed to parse podcast AI response');
  return {
    categoryTags: [],
    contentType: '',
    difficulty: '',
    targetAudience: [],
    keyPoints: [],
    quotes: [],
    summary: '',
    outline: [],
    extractedGuests: []
  };
}

/**
 * 解析书籍 AI 返回的 JSON
 */
function parseAIResponse(text, customFields = []) {
  if (!text) {
    throw new Error('AI 返回为空');
  }

  console.log('Parsing AI response, length:', text.length);

  // 尝试找到 JSON 对象
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      const jsonResult = JSON.parse(jsonMatch[0]);
      console.log('Parsed JSON:', jsonResult);

      const result = {
        categoryTags: jsonResult.category_tags || [],
        fictionType: jsonResult.fiction_type || '',
        difficulty: jsonResult.difficulty || '',
        targetAudience: jsonResult.target_audience || [],
        mood: jsonResult.mood || [],
        themes: jsonResult.themes || [],
        matchScore: jsonResult.match_score || null,
        recommendation: jsonResult.recommendation || ''
      };

      // 提取自定义字段
      for (const field of customFields) {
        if (jsonResult[field.key] !== undefined) {
          result[field.key] = jsonResult[field.key];
        }
      }

      return result;
    } catch (e) {
      console.error('JSON parse failed:', e.message, 'Content:', jsonMatch[0].slice(0, 200));
    }
  }

  // 如果没有找到有效 JSON，从文本中提取信息
  console.log('Extracting from text...');
  const result = {
    categoryTags: [],
    fictionType: '',
    difficulty: '',
    targetAudience: [],
    mood: [],
    themes: [],
    matchScore: null,
    recommendation: ''
  };

  // 提取 category_tags - 多种格式
  let tagsMatch = text.match(/category_tags['":\s]*\[([^\]]+)\]/i);
  if (!tagsMatch) {
    tagsMatch = text.match(/选择[:\s]*\[([^\]]+)\]/);
  }
  if (!tagsMatch) {
    tagsMatch = text.match(/\["([^"]+)"(?:,\s*"([^"]+)")*\]/);
  }

  if (tagsMatch) {
    const tagsStr = tagsMatch[1] || tagsMatch[0];
    const tags = tagsStr.match(/["']([^"']+)["']/g);
    if (tags) {
      result.categoryTags = tags.map(t => t.replace(/["']/g, '').trim());
    }
  }

  // 如果还是没有，尝试从文本中找常见标签
  if (result.categoryTags.length === 0) {
    const commonTags = ['科普', '天文学', '自然科学', '物理学', '科幻', '文学', '历史', '哲学', '心理学', '社会学', '经济', '传记', '小说'];
    for (const tag of commonTags) {
      if (text.includes(tag) && result.categoryTags.length < 5) {
        result.categoryTags.push(tag);
      }
    }
  }

  console.log('Extracted categoryTags:', result.categoryTags);

  // 提取 fiction_type
  if (text.includes('非虚构')) result.fictionType = '非虚构';
  else if (text.includes('虚构')) result.fictionType = '虚构';

  // 提取 difficulty
  if (text.match(/difficulty['":\s]*["']?入门/i)) result.difficulty = '入门';
  else if (text.match(/difficulty['":\s]*["']?进阶/i)) result.difficulty = '进阶';
  else if (text.match(/difficulty['":\s]*["']?专业/i)) result.difficulty = '专业';
  else if (text.includes('入门')) result.difficulty = '入门';
  else if (text.includes('进阶')) result.difficulty = '进阶';
  else if (text.includes('专业')) result.difficulty = '专业';

  // 提取 target_audience
  const audiences = ['大众', '青少年', '专业人士', '儿童'];
  const foundAudiences = [];

  const choiceMatch = text.match(/(?:选择|答案|确定)[:\s]*["']?([^"'\n]+)/i);
  if (choiceMatch) {
    for (const a of audiences) {
      if (choiceMatch[1].includes(a)) {
        foundAudiences.push(a);
      }
    }
  }

  if (foundAudiences.length === 0) {
    const audienceMatch = text.match(/target_audience['":\s]*["']([^"']+)["']/i);
    if (audienceMatch) {
      for (const a of audiences) {
        if (audienceMatch[1].includes(a)) {
          foundAudiences.push(a);
        }
      }
    }
  }

  if (foundAudiences.length === 0) {
    const suitableMatch = text.match(/(?:适合|面向|针对)[^。]*?(大众|青少年|专业人士|儿童)/g);
    if (suitableMatch) {
      for (const match of suitableMatch) {
        for (const a of audiences) {
          if (match.includes(a) && !foundAudiences.includes(a)) {
            foundAudiences.push(a);
          }
        }
      }
    }
  }

  result.targetAudience = foundAudiences.length > 0 ? foundAudiences : ['大众'];

  // 提取 mood
  const moods = ['轻松', '严肃', '治愈', '沉重', '励志'];
  const foundMoods = [];

  const moodSelectMatch = text.match(/mood[\s\S]*?选择[:\s]*["']?([^"'\n。]+)/i);
  if (moodSelectMatch) {
    for (const m of moods) {
      if (moodSelectMatch[1].includes(m) && !foundMoods.includes(m)) {
        foundMoods.push(m);
      }
    }
  }

  if (foundMoods.length === 0) {
    const moodArrayMatch = text.match(/["']mood["']\s*:\s*\[([^\]]+)\]/i);
    if (moodArrayMatch) {
      for (const m of moods) {
        if (moodArrayMatch[1].includes(m) && !foundMoods.includes(m)) {
          foundMoods.push(m);
        }
      }
    }
  }

  if (foundMoods.length === 0) {
    const toneMatch = text.match(/基调[\s\S]*?(?:选择|确定|是)[:\s]*["']?([^"'\n。]+)/i);
    if (toneMatch) {
      for (const m of moods) {
        if (toneMatch[1].includes(m) && !foundMoods.includes(m)) {
          foundMoods.push(m);
        }
      }
    }
  }

  result.mood = foundMoods;
  console.log('Extracted mood:', foundMoods);

  // 提取 themes
  let foundThemes = [];

  const themesArrayMatch = text.match(/["']themes["']\s*:\s*\[([^\]]+)\]/i);
  if (themesArrayMatch) {
    const themes = themesArrayMatch[1].match(/["']([^"']+)["']/g);
    if (themes) {
      foundThemes = themes.map(t => t.replace(/["']/g, '').trim());
    }
  }

  if (foundThemes.length === 0) {
    const themeSelectMatch = text.match(/themes[\s\S]*?选择[:\s]*\[([^\]]+)\]/i);
    if (themeSelectMatch) {
      const themes = themeSelectMatch[1].match(/["']([^"']+)["']/g);
      if (themes) {
        foundThemes = themes.map(t => t.replace(/["']/g, '').trim());
      }
    }
  }

  if (foundThemes.length === 0) {
    const themeMatch = text.match(/主题[\s\S]*?(?:选择|确定|是)[:\s]*["']?([^"'\n。\]]+)/i);
    if (themeMatch) {
      const parts = themeMatch[1].split(/[,，、]/);
      foundThemes = parts.map(p => p.replace(/["']/g, '').trim()).filter(p => p.length > 0 && p.length < 10);
    }
  }

  result.themes = foundThemes;
  console.log('Extracted themes:', foundThemes);

  // 提取 match_score
  const scoreMatch = text.match(/match_score['":\s]*(\d)/i);
  if (scoreMatch) {
    result.matchScore = parseInt(scoreMatch[1], 10);
  }

  // 提取 recommendation
  const recMatch = text.match(/recommendation['":\s]*["']([^"']+)["']/i);
  if (recMatch) {
    result.recommendation = recMatch[1];
  }

  console.log('Extracted result:', result);
  return result;
}
