/**
 * Chrome Extension Message Types
 * 
 * All message types used for chrome.runtime messaging between:
 * - Service Worker (background.js)
 * - Content Scripts (content.js)
 * - Sidepanel (sidepanel.js)
 * 
 * Usage:
 *   Service Worker: importScripts('shared/message-types.js')
 *   HTML pages: <script src="shared/message-types.js"></script>
 *   Content scripts: via manifest.json content_scripts.js array
 */

const MSG = {
  // Health check
  PING: 'PING',
  
  // Generic API proxy
  API_REQUEST: 'API_REQUEST',
  FETCH_HTML: 'FETCH_HTML',
  GET_CONFIG: 'GET_CONFIG',
  
  // WeRead (微信读书)
  WEREAD_SEARCH: 'WEREAD_SEARCH',
  WEREAD_CHECK_LOGIN: 'WEREAD_CHECK_LOGIN',
  WEREAD_LOGOUT: 'WEREAD_LOGOUT',
  WEREAD_SEARCH_BOOKS: 'WEREAD_SEARCH_BOOKS',
  WEREAD_GET_SHELF: 'WEREAD_GET_SHELF',
  WEREAD_GET_NOTES: 'WEREAD_GET_NOTES',
  
  // XYZ (小宇宙播客)
  XYZ_SEARCH: 'XYZ_SEARCH',
  XYZ_GET_EPISODE: 'XYZ_GET_EPISODE',
  XYZ_GET_PODCAST_EPISODES: 'XYZ_GET_PODCAST_EPISODES',
  XYZ_REFRESH_TOKEN: 'XYZ_REFRESH_TOKEN',
  XYZ_SEND_CODE: 'XYZ_SEND_CODE',
  XYZ_LOGIN: 'XYZ_LOGIN',
  
  // DashScope STT (阿里云语音转文字)
  DASHSCOPE_STT_SUBMIT: 'DASHSCOPE_STT_SUBMIT',
  DASHSCOPE_STT_QUERY: 'DASHSCOPE_STT_QUERY',
  DASHSCOPE_STT_GET_RESULT: 'DASHSCOPE_STT_GET_RESULT',

  // Deepgram STT
  DEEPGRAM_STT_TRANSCRIBE: 'DEEPGRAM_STT_TRANSCRIBE',
  DEEPGRAM_STT_TEST: 'DEEPGRAM_STT_TEST',

  // Groq Whisper STT
  GROQ_STT_TRANSCRIBE: 'GROQ_STT_TRANSCRIBE',
  GROQ_STT_TEST: 'GROQ_STT_TEST',

  // Tingwu STT (通义听悟)
  TINGWU_STT_SUBMIT: 'TINGWU_STT_SUBMIT',
  TINGWU_STT_QUERY: 'TINGWU_STT_QUERY',
  TINGWU_STT_GET_RESULT: 'TINGWU_STT_GET_RESULT',
  TINGWU_STT_TEST: 'TINGWU_STT_TEST',

  // Tavily (每日新闻)
  TAVILY_FETCH_NEWS: 'TAVILY_FETCH_NEWS',
  TAVILY_TEST: 'TAVILY_TEST',
  NEWS_SETUP_AUTO_SYNC: 'NEWS_SETUP_AUTO_SYNC',
  NEWS_GET_SYNC_STATUS: 'NEWS_GET_SYNC_STATUS',

  // Douban Batch (豆瓣批量同步)
  DOUBAN_FETCH_SUBJECTS: 'DOUBAN_FETCH_SUBJECTS'
};
