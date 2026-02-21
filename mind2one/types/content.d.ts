/**
 * 内容解析相关类型定义
 */

// ==================== 豆瓣数据 ====================

/** 豆瓣图书信息 */
interface DoubanBookInfo {
  title: string;
  author: string;
  publisher?: string;
  pubDate?: string;
  pages?: number;
  price?: string;
  isbn?: string;
  binding?: string;
  subtitle?: string;
  originalTitle?: string;
  translator?: string;
  rating?: number;
  summary?: string;
  tags?: string[];
  cover?: string;
  url: string;
  userRating?: string;
  userStatus?: string;
  userComment?: string;
}

/** 豆瓣电影信息 */
interface DoubanMovieInfo {
  title: string;
  director?: string;
  actors?: string;
  genres?: string[];
  rating?: number;
  summary?: string;
  imdb?: string;
  cover?: string;
  url: string;
  userRating?: string;
  userStatus?: string;
  userComment?: string;
}

// ==================== 小宇宙数据 ====================

/** 播客单集信息 */
interface PodcastEpisodeInfo {
  id: string;
  title: string;
  podcastName?: string;
  podcast?: string;
  author?: string;
  guests?: string;
  pubDate?: string;
  duration?: string;
  description?: string;
  shownotes?: string;
  cover?: string;
  audioUrl?: string;
  playCount?: number;
  commentCount?: number;
  likeCount?: number;
  transcript?: string;
}

/** 播客信息 */
interface PodcastInfo {
  id: string;
  title: string;
  author?: string;
  description?: string;
  cover?: string;
  episodeCount?: number;
  playCount?: number;
}

/** 搜索结果项 */
interface XyzSearchResult {
  id: string;
  type: 'episode' | 'podcast';
  title: string;
  cover?: string;
  podcastName?: string;
  duration?: string;
  playCount?: number;
  episodeCount?: number;
  audioUrl?: string;
}

// ==================== 微信读书数据 ====================

/** 微信读书书籍 */
interface WeReadBook {
  bookId: string;
  title: string;
  author?: string;
  cover?: string;
  category?: string;
  readingTime?: number;
  finishReading?: boolean;
  lastReadTime?: number;
}

/** 微信读书笔记 */
interface WeReadNote {
  bookId: string;
  chapterUid?: number;
  chapterTitle?: string;
  markText: string;
  createTime: number;
  style?: number;
  type?: number;
  abstract?: string;
  content?: string;
}

/** 微信读书用户信息 */
interface WeReadUserInfo {
  userVid: string;
  name: string;
  avatar?: string;
}

// ==================== AI 分析结果 ====================

/** 书籍 AI 分析结果 */
interface BookAIAnalysis {
  tags?: string[];
  fictionType?: string;
  difficulty?: string;
  targetAudience?: string[];
  mood?: string[];
  themes?: string[];
  readingSource?: string;
  sourceType?: string;
  matchScore?: number;
  recommendation?: string;
  [key: string]: unknown;
}

/** 播客 AI 分析结果 */
interface PodcastAIAnalysis {
  categoryTags?: string[];
  contentType?: string;
  difficulty?: string;
  targetAudience?: string[];
  keyPoints?: string[];
  quotes?: string[];
  summary?: string;
  outline?: Array<{ title: string; content: string }>;
  [key: string]: unknown;
}

// ==================== 解析器函数声明 ====================

/** 解析豆瓣图书页面 */
declare function parseBookPage(): DoubanBookInfo;

/** 解析豆瓣电影页面 */
declare function parseMoviePage(): DoubanMovieInfo;

/** 解析小宇宙播客页面 */
declare function parsePodcastPage(): PodcastEpisodeInfo;

/** 获取默认图书字段映射 */
declare function getDefaultBookMapping(): FieldMapping;

/** 获取默认电影字段映射 */
declare function getDefaultMovieMapping(): FieldMapping;

/** 获取默认播客字段映射 */
declare function getDefaultPodcastMapping(): FieldMapping;
