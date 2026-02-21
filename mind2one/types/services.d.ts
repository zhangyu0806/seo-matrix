/**
 * 服务层类型定义
 */

// ==================== API 代理 ====================

/** API 请求配置 */
interface ApiRequestConfig {
  url: string;
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  headers?: Record<string, string>;
  body?: unknown;
}

/** API 响应 */
interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

// ==================== 语音转文字 ====================

/** STT 提交响应 */
interface SttSubmitResponse {
  taskId: string;
}

/** STT 查询响应 */
interface SttQueryResponse {
  status: 'PENDING' | 'RUNNING' | 'SUCCEEDED' | 'FAILED';
  message?: string;
  results?: Array<{
    transcription_url: string;
  }>;
}

/** STT 结果 */
interface SttResult {
  transcripts: Array<{
    text?: string;
    sentences?: Array<{
      text: string;
      begin_time?: number;
      end_time?: number;
    }>;
  }>;
}

// ==================== 新闻服务 ====================

/** 新闻项 */
interface NewsItem {
  title: string;
  url: string;
  content?: string;
  source: string;
  category: string;
}

/** 新闻搜索结果 */
interface NewsSearchResult {
  [category: string]: {
    category: string;
    news: NewsItem[];
    error?: string;
  };
}

// ==================== 服务函数声明 ====================

/** 处理 API 请求 */
declare function handleApiRequest(config: ApiRequestConfig): Promise<unknown>;

/** 获取 HTML */
declare function fetchHtml(url: string): Promise<string>;

// 微信读书
declare function searchWeReadBook(title: string, author?: string): Promise<string | null>;
declare function checkWeReadLoginStatus(): Promise<WeReadUserInfo | null>;
declare function logoutWeRead(): Promise<void>;
declare function searchWeReadBooks(keyword: string): Promise<WeReadBook[]>;
declare function getWeReadShelf(): Promise<WeReadBook[]>;
declare function getWeReadBookNotes(bookId: string): Promise<WeReadNote[]>;

// 小宇宙
declare function xyzSearch(keyword: string, searchType?: string): Promise<XyzSearchResult[]>;
declare function xyzGetEpisode(episodeId: string): Promise<PodcastEpisodeInfo>;
declare function xyzGetPodcastEpisodes(podcastId: string): Promise<PodcastEpisodeInfo[]>;
declare function xyzRefreshToken(refreshToken: string): Promise<string | null>;
declare function xyzSendCode(phone: string): Promise<ApiResponse>;
declare function xyzLogin(phone: string, code: string): Promise<ApiResponse>;

// 语音转文字
declare function dashscopeSttSubmit(
  apiKey: string,
  model: string,
  fileUrls: string[]
): Promise<SttSubmitResponse>;
declare function dashscopeSttQuery(
  apiKey: string,
  taskId: string
): Promise<SttQueryResponse>;
declare function dashscopeSttGetResult(transcriptionUrl: string): Promise<SttResult>;

// 新闻
declare function fetchDailyNews(
  apiKey: string,
  newsType?: string,
  language?: string
): Promise<NewsSearchResult>;
declare function testTavilyConnection(apiKey: string): Promise<boolean>;
declare function setupNewsAlarm(enabled: boolean, time?: string): Promise<void>;
declare function executeAutoNewsSync(): Promise<void>;
