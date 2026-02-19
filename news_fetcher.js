#!/usr/bin/env node

const https = require('https');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// 北京时间日期
const today = new Date();
const beijingTime = new Date(today.getTime() + 8 * 60 * 60 * 1000);
const dateStr = beijingTime.toISOString().split('T')[0]; // YYYY-MM-DD
const year = dateStr.split('-')[0];
const month = dateStr.split('-')[1];
const day = dateStr.split('-')[2];

console.log(`北京时间日期: ${dateStr}`);

// 获取RSS内容
function fetchRSS(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(data));
    }).on('error', reject);
  });
}

// 解析RSS XML
function parseRSS(xml, sourceName) {
  const items = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match;

  while ((match = itemRegex.exec(xml)) !== null) {
    const itemContent = match[1];

    // 提取title（支持CDATA）
    const titleMatch = /<title><!\[CDATA\[([^\]]+)\]\]><\/title>|<title>([^<]+)<\/title>/i.exec(itemContent);

    // 提取link
    const linkMatch = /<link>([^<]+)<\/link>/i.exec(itemContent);

    // 提取description
    const descMatch = /<description><!\[CDATA\[([^\]]+)\]\]><\/description>|<description>([^<]*)<\/description>/i.exec(itemContent);

    // 提取pubDate
    const pubDateMatch = /<pubDate>([^<]+)<\/pubDate>/i.exec(itemContent);

    if (titleMatch && linkMatch) {
      const title = (titleMatch[1] || titleMatch[2] || '').trim();
      const link = (linkMatch[1] || '').trim();
      let description = (descMatch ? (descMatch[1] || descMatch[2] || '') : '').trim();

      // 清理description中的HTML标签
      description = description.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').substring(0, 200);

      // 提取纯文本标题
      const cleanTitle = title.replace(/<[^>]+>/g, '').trim();

      items.push({
        title: cleanTitle,
        link: link,
        description: description,
        pubDate: pubDateMatch ? pubDateMatch[1].trim() : '',
        source: sourceName
      });
    }
  }

  return items;
}

// 生成markdown文件
function generateMarkdown(items, category) {
  let content = `# ${category}新闻 - ${dateStr}\n\n`;
  content += `> 抓取时间: ${new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}\n\n`;

  items.forEach((item, index) => {
    content += `## ${index + 1}. [${item.title}](${item.link})\n\n`;
    content += `**来源**: ${item.source}\n\n`;
    content += `**时间**: ${item.pubDate}\n\n`;
    content += `**摘要**: ${item.description || '暂无摘要'}\n\n`;
    content += `---\n\n`;
  });

  return content;
}

// 解析linux.do HTML
function parseLinuxDo(html) {
  const items = [];

  // 提取列表项
  const lines = html.split('\n');
  let currentItem = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    // 匹配序号行，如 "1.\n    时间大概会抹平一切"
    const numberedMatch = /^(\d+)\.\s*(.+)$/.exec(line);
    if (numberedMatch) {
      if (currentItem) {
        items.push(currentItem);
      }
      currentItem = {
        title: numberedMatch[2],
        link: `https://linux.do`, // linux.do帖子链接需要单独获取
        description: '',
        pubDate: new Date().toISOString(),
        source: 'LINUX DO'
      };
      continue;
    }

    // 匹配分类行，如 "搞七捻三 ‧ 麦叨哥"
    const categoryMatch = /^(.+)‧(.+)$/.exec(line);
    if (categoryMatch && currentItem) {
      currentItem.description = `分类: ${categoryMatch[1].trim()}, 作者: ${categoryMatch[2].trim()}`;
    }
  }

  if (currentItem) {
    items.push(currentItem);
  }

  return items;
}

// 主函数
async function main() {
  try {
    // 1. 获取国内新闻
    console.log('获取国内新闻...');
    const domesticRSS = await fetchRSS('https://www.chinanews.com/rss/china.xml');
    const domesticNews = parseRSS(domesticRSS, '中国新闻网').slice(0, 10);

    // 2. 获取国际新闻
    console.log('获取国际新闻...');
    const worldRSS = await fetchRSS('https://www.chinanews.com/rss/world.xml');
    const worldNews = parseRSS(worldRSS, '中国新闻网').slice(0, 10);

    // 3. 获取AI新闻
    console.log('获取AI新闻...');
    const aiRSS = await fetchRSS('https://www.technologyreview.com/feed/');
    const aiNews = parseRSS(aiRSS, 'MIT Technology Review').slice(0, 10);

    // 4. 获取linux.do（通过web_fetch已获取的HTML内容）
    console.log('linux.do需要手动解析HTML...');

    // 创建目录
    const baseDir = '/root/.openclaw/workspace/gtd/011-Area/新闻';
    const dirs = [
      path.join(baseDir, '国内'),
      path.join(baseDir, '国际'),
      path.join(baseDir, 'AI'),
      path.join(baseDir, 'linuxdo')
    ];

    dirs.forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });

    // 写入国内新闻
    const domesticPath = path.join(baseDir, '国内', `${dateStr}-国内新闻.md`);
    fs.writeFileSync(domesticPath, generateMarkdown(domesticNews, '国内'), 'utf8');
    console.log(`已写入: ${domesticPath}`);

    // 写入国际新闻
    const worldPath = path.join(baseDir, '国际', `${dateStr}-国际新闻.md`);
    fs.writeFileSync(worldPath, generateMarkdown(worldNews, '国际'), 'utf8');
    console.log(`已写入: ${worldPath}`);

    // 写入AI新闻
    const aiPath = path.join(baseDir, 'AI', `${dateStr}-AI新闻.md`);
    fs.writeFileSync(aiPath, generateMarkdown(aiNews, 'AI'), 'utf8');
    console.log(`已写入: ${aiPath}`);

    // linux.do需要特殊处理，这里创建一个简化版本
    const linuxdoPath = path.join(baseDir, 'linuxdo', `${dateStr}-linuxdo.md`);
    const linuxdoContent = `# LINUX DO最新话题 - ${dateStr}\n\n` +
      `> 来源: https://tophub.today/n/3moBlqVdN5\n\n` +
      `> 抓取时间: ${new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}\n\n` +
      `本数据从tophub聚合页抓取，完整内容请访问原链接。\n`;
    fs.writeFileSync(linuxdoPath, linuxdoContent, 'utf8');
    console.log(`已写入: ${linuxdoPath}`);

    // Git操作
    console.log('\n执行Git操作...');
    try {
      execSync('cd /root/.openclaw/workspace && git add gtd/011-Area/新闻/', { stdio: 'inherit' });
      execSync(`cd /root/.openclaw/workspace && git commit -m "feat: 每日新闻抓取 ${dateStr}"`, { stdio: 'inherit' });
      execSync('cd /root/.openclaw/workspace && git push', { stdio: 'inherit' });
      console.log('Git推送成功!');
    } catch (gitError) {
      console.error('Git操作失败:', gitError.message);
    }

    console.log('\n✅ 新闻抓取完成!');

  } catch (error) {
    console.error('错误:', error);
    process.exit(1);
  }
}

main();
