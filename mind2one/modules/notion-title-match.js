/**
 * 书名/作者智能匹配模块
 * 从 modules/notion-api.js 拆分
 */

/**
 * 智能书名匹配
 */
function isTitleMatch(title1, title2) {
  if (!title1 || !title2) return false;

  // 1. 完全相等
  if (title1 === title2) return true;

  // 2. 标准化后比较（去除空格、标点、特殊字符）
  const normalize = (str) => {
    return str
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '')
      .replace(/[:：﹕︰]/g, '')
      .replace(/[，,、。\.!\?\(\)\[\]（）【】]/g, '')
      .replace(/[-—–−‐]/g, '')
      .replace(/[《》〈〉「」『』]/g, '')
      .replace(/[Ⅰ-Ⅻ]/g, (m) => {
        const map = {'Ⅰ':'1','Ⅱ':'2','Ⅲ':'3','Ⅳ':'4','Ⅴ':'5','Ⅵ':'6','Ⅶ':'7','Ⅷ':'8','Ⅸ':'9','Ⅹ':'10','Ⅺ':'11','Ⅻ':'12'};
        return map[m] || m;
      });
  };

  const norm1 = normalize(title1);
  const norm2 = normalize(title2);

  console.log(`  → 标准化: "${title1}" → "${norm1}"`);
  console.log(`  → 标准化: "${title2}" → "${norm2}"`);

  if (norm1 === norm2) {
    console.log('  → 标准化匹配成功');
    return true;
  }

  // 3. 包含关系（一个标题包含另一个）
  if (norm1.includes(norm2) || norm2.includes(norm1)) {
    const ratio = Math.min(norm1.length, norm2.length) / Math.max(norm1.length, norm2.length);
    if (ratio > 0.5) return true;
  }

  // 4. 提取核心书名（去除副标题和常见尾缀）
  const extractCore = (str) => {
    return str
      .trim()
      .replace(/\s*[:：]\s*/g, ':')
      .replace(/\s*[—–−-]{1,2}\s*/g, '-')
      .split(/[::·\-|｜]/)[0]
      .replace(/（[^）]*）/g, '')
      .replace(/\([^)]*\)/g, '')
      .replace(/【[^】]*】/g, '')
      .replace(/\[[^\]]*\]/g, '')
      .replace(/\s+/g, '')
      .toLowerCase();
  };

  const core1 = extractCore(title1);
  const core2 = extractCore(title2);

  if (core1 === core2 && core1.length >= 2) {
    console.log(`  → 核心书名匹配: "${core1}" ≈ "${core2}"`);
    return true;
  }

  // 5. 核心书名包含关系
  if ((core1.includes(core2) || core2.includes(core1)) && Math.min(core1.length, core2.length) >= 2) {
    const ratio = Math.min(core1.length, core2.length) / Math.max(core1.length, core2.length);
    if (ratio > 0.6) {
      console.log(`  → 核心书名包含匹配: "${core1}" ≈ "${core2}"`);
      return true;
    }
  }

  // 6. 移除常见版本/格式后缀后匹配
  const removeSuffix = (str) => {
    return str
      .replace(/（[^）]*版[^）]*）/g, '')
      .replace(/\([^)]*版[^)]*\)/g, '')
      .replace(/（全[^）]*）/g, '')
      .replace(/\(全[^)]*\)/g, '')
      .replace(/（译本）|\(译本\)|译本$/gi, '')
      .replace(/（修订版）|\(修订版\)|修订版$/gi, '')
      .replace(/（插图版）|\(插图版\)|插图版$/gi, '')
      .replace(/（完整版）|\(完整版\)|完整版$/gi, '')
      .replace(/（精装版）|\(精装版\)|精装版$/gi, '')
      .replace(/（典藏版）|\(典藏版\)|典藏版$/gi, '')
      .replace(/（纪念版）|\(纪念版\)|纪念版$/gi, '')
      .replace(/（珍藏版）|\(珍藏版\)|珍藏版$/gi, '')
      .replace(/（全新修订版）|\(全新修订版\)|全新修订版$/gi, '')
      .replace(/（第[一二三四五六七八九十\d]+版）/g, '')
      .replace(/\(第[一二三四五六七八九十\d]+版\)/g, '')
      .replace(/\s+/g, '')
      .toLowerCase();
  };

  const clean1 = removeSuffix(title1);
  const clean2 = removeSuffix(title2);

  if (clean1 === clean2) {
    console.log(`  → 版本后缀匹配: "${clean1}" ≈ "${clean2}"`);
    return true;
  }

  // 7. 相似度匹配（编辑距离）
  const similarity = calculateSimilarity(norm1, norm2);
  console.log(`  → 相似度: ${Math.round(similarity * 100)}%`);

  if (similarity > 0.75) {
    console.log('  → 相似度匹配成功 (阈值: 75%)');
    return true;
  }

  return false;
}

/**
 * 智能作者匹配
 */
function isAuthorMatch(author1, author2) {
  // 如果任一作者为空，则只匹配书名即可
  if (!author1 || !author2) return true;

  // 标准化
  const norm1 = author1.toLowerCase().trim();
  const norm2 = author2.toLowerCase().trim();

  // 完全相等
  if (norm1 === norm2) return true;

  // 包含关系（支持多个作者中的任意一个匹配）
  if (norm1.includes(norm2) || norm2.includes(norm1)) {
    return true;
  }

  // 处理多个作者的情况（用 / 、, 等分隔）
  const authors1 = norm1.split(/[,，、\/]/).map(a => a.trim()).filter(Boolean);
  const authors2 = norm2.split(/[,，、\/]/).map(a => a.trim()).filter(Boolean);

  // 检查是否有任意一个作者匹配
  for (const a1 of authors1) {
    for (const a2 of authors2) {
      if (a1 === a2 || a1.includes(a2) || a2.includes(a1)) {
        return true;
      }
    }
  }

  return false;
}

/**
 * 计算字符串相似度（Levenshtein距离）
 */
function calculateSimilarity(str1, str2) {
  if (str1 === str2) return 1;
  if (!str1 || !str2) return 0;

  const len1 = str1.length;
  const len2 = str2.length;

  // 简化版：如果长度差异太大，直接返回0
  if (Math.abs(len1 - len2) > Math.max(len1, len2) * 0.3) {
    return 0;
  }

  // 动态规划计算编辑距离
  const matrix = [];

  for (let i = 0; i <= len2; i++) {
    matrix[i] = [i];
  }

  for (let j = 0; j <= len1; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= len2; i++) {
    for (let j = 1; j <= len1; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // 替换
          matrix[i][j - 1] + 1,     // 插入
          matrix[i - 1][j] + 1      // 删除
        );
      }
    }
  }

  const maxLen = Math.max(len1, len2);
  return 1 - matrix[len2][len1] / maxLen;
}
