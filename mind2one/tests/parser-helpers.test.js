/**
 * 解析器辅助函数测试
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { JSDOM } from 'jsdom';

// 模拟常量
const DEFAULT_IMAGE_PROXY_URL = 'https://proxy.example.com';

// 复制被测函数（因为原模块是全局脚本）
function proxyImageUrl(url) {
  if (!url) return '';
  if (url.includes('doubanio.com') || url.includes('douban.com')) {
    return `${DEFAULT_IMAGE_PROXY_URL}?url=${encodeURIComponent(url)}`;
  }
  return url;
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

// 测试用例
describe('proxyImageUrl', () => {
  it('空 URL 应该返回空字符串', () => {
    expect(proxyImageUrl('')).toBe('');
    expect(proxyImageUrl(null)).toBe('');
    expect(proxyImageUrl(undefined)).toBe('');
  });

  it('豆瓣图片应该使用代理', () => {
    const url = 'https://img1.doubanio.com/view/subject/l/public/s12345.jpg';
    const result = proxyImageUrl(url);

    expect(result).toContain(DEFAULT_IMAGE_PROXY_URL);
    expect(result).toContain(encodeURIComponent(url));
  });

  it('非豆瓣图片应该原样返回', () => {
    const url = 'https://example.com/image.jpg';
    expect(proxyImageUrl(url)).toBe(url);
  });

  it('douban.com 域名也应该使用代理', () => {
    const url = 'https://img.douban.com/view/photo/l/public/p12345.jpg';
    const result = proxyImageUrl(url);

    expect(result).toContain(DEFAULT_IMAGE_PROXY_URL);
  });
});

describe('formatDuration', () => {
  it('空值应该返回空字符串', () => {
    expect(formatDuration('')).toBe('');
    expect(formatDuration(null)).toBe('');
    expect(formatDuration(undefined)).toBe('');
  });

  it('应该正确解析 ISO 8601 时长格式', () => {
    expect(formatDuration('PT1H30M45S')).toBe('1:30:45');
    expect(formatDuration('PT30M45S')).toBe('30:45');
    expect(formatDuration('PT5M0S')).toBe('5:00');
    expect(formatDuration('PT0M30S')).toBe('0:30');
  });

  it('只有小时的情况', () => {
    expect(formatDuration('PT2H')).toBe('2:00:00');
  });

  it('只有分钟的情况', () => {
    expect(formatDuration('PT45M')).toBe('45:00');
  });

  it('只有秒的情况', () => {
    expect(formatDuration('PT30S')).toBe('0:30');
  });

  it('无效格式应该原样返回', () => {
    expect(formatDuration('invalid')).toBe('invalid');
    expect(formatDuration('1:30:45')).toBe('1:30:45');
  });

  it('分钟和秒应该补零', () => {
    expect(formatDuration('PT1H5M3S')).toBe('1:05:03');
  });
});

describe('parseCount', () => {
  it('空值应该返回 0', () => {
    expect(parseCount('')).toBe(0);
    expect(parseCount(null)).toBe(0);
    expect(parseCount(undefined)).toBe(0);
  });

  it('普通数字应该正确解析', () => {
    expect(parseCount('123')).toBe(123);
    expect(parseCount('1.5')).toBe(2); // 四舍五入
    expect(parseCount('999')).toBe(999);
  });

  it('万应该乘以 10000', () => {
    expect(parseCount('1.5万')).toBe(15000);
    expect(parseCount('10万')).toBe(100000);
    expect(parseCount('0.5万')).toBe(5000);
  });

  it('亿应该乘以 100000000', () => {
    expect(parseCount('1亿')).toBe(100000000);
    expect(parseCount('1.5亿')).toBe(150000000);
    expect(parseCount('0.1亿')).toBe(10000000);
  });
});

describe('extractInfo', () => {
  let dom;
  let container;

  beforeEach(() => {
    dom = new JSDOM(`
      <div id="info">
        <span class="pl">作者:</span> 张三
        <br>
        <span class="pl">出版社:</span> 人民出版社
        <br>
        <span class="pl">出版年:</span> 2023-01
      </div>
    `);
    container = dom.window.document.getElementById('info');
  });

  it('应该提取指定标签的值', () => {
    expect(extractInfo(container, '作者')).toBe('张三');
    expect(extractInfo(container, '出版社')).toBe('人民出版社');
    expect(extractInfo(container, '出版年')).toBe('2023-01');
  });

  it('不存在的标签应该返回空字符串', () => {
    expect(extractInfo(container, '不存在')).toBe('');
  });

  it('应该去除冒号', () => {
    const result = extractInfo(container, '作者');
    expect(result).not.toContain(':');
    expect(result).not.toContain('：');
  });
});
