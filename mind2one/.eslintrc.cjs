module.exports = {
  env: {
    browser: true,
    es2022: true,
    webextensions: true,
  },
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'script', // Chrome 扩展使用传统脚本模式
  },
  globals: {
    // Chrome API
    chrome: 'readonly',
    importScripts: 'readonly',

    // shared/message-types.js
    MSG: 'readonly',

    // modules/constants.js
    STT_MAX_WAIT_SECONDS: 'readonly',

    // services/*.js (background.js 通过 importScripts 加载)
    handleApiRequest: 'readonly',
    fetchHtml: 'readonly',
    searchWeReadBook: 'readonly',
    checkWeReadLoginStatus: 'readonly',
    logoutWeRead: 'readonly',
    searchWeReadBooks: 'readonly',
    getWeReadShelf: 'readonly',
    getWeReadBookNotes: 'readonly',
    xyzSearch: 'readonly',
    xyzGetEpisode: 'readonly',
    xyzGetPodcastEpisodes: 'readonly',
    xyzRefreshToken: 'readonly',
    xyzSendCode: 'readonly',
    xyzLogin: 'readonly',
    dashscopeSttSubmit: 'readonly',
    dashscopeSttQuery: 'readonly',
    dashscopeSttGetResult: 'readonly',
    fetchDailyNews: 'readonly',
    testTavilyConnection: 'readonly',
    setupNewsAlarm: 'readonly',
    executeAutoNewsSync: 'readonly',

    // content/ui.js
    addSyncButton: 'readonly',
    setButtonContent: 'readonly',
    showSyncIndicator: 'readonly',
    updateSyncIndicator: 'readonly',
    hideSyncIndicator: 'readonly',
    showToast: 'readonly',
    waitForElement: 'readonly',

    // content/notion-sync.js
    findExistingPageByTitle: 'readonly',
    createNotionPage: 'readonly',
    updateNotionPage: 'readonly',
    buildNotionProperties: 'readonly',
    createTranscriptSubpage: 'readonly',
    safeSendMessage: 'readonly',

    // content/reading-source.js
    searchReadingSource: 'readonly',

    // parsers/*.js
    parseMoviePage: 'readonly',
    parseBookPage: 'readonly',
    parsePodcastPage: 'readonly',
    getDefaultMovieMapping: 'readonly',
    getDefaultBookMapping: 'readonly',
    getDefaultPodcastMapping: 'readonly',

    // parsers/parser-helpers.js
    proxyImageUrl: 'readonly',
    getUserRating: 'readonly',
    getUserStatus: 'readonly',
    extractInfo: 'readonly',
    extractInfoMultiple: 'readonly',
    extractSummary: 'readonly',
    formatDuration: 'readonly',
    parseCount: 'readonly',

    // modules/constants.js
    DEFAULT_IMAGE_PROXY_URL: 'readonly',
    STT_POLL_INTERVAL_MS: 'readonly',
    API_TIMEOUT_MS: 'readonly',
    WEREAD_MAX_PAGES: 'readonly',
    WEREAD_BATCH_SIZE: 'readonly',
    NOTION_PAGE_SIZE: 'readonly',
    AI_DEFAULT_TEMPERATURE: 'readonly',
    AI_DEFAULT_MAX_TOKENS: 'readonly',
    AI_PODCAST_MAX_TOKENS: 'readonly',
    getImageProxyUrl: 'readonly',

    // modules/error-handler.js
    ErrorType: 'readonly',
    ERROR_MESSAGES: 'readonly',
    AppError: 'readonly',
    ErrorHandler: 'readonly',
    createError: 'readonly',
    assert: 'readonly',
    assertConfig: 'readonly',

    // modules/ui-helpers.js (sidepanel)
    togglePassword: 'readonly',
    updateConnectionStatus: 'readonly',
    formatNumber: 'readonly',
    formatDate: 'readonly',
    extractDatabaseId: 'readonly',

    // modules/notion-api.js
    findBookPage: 'readonly',
    getPageBlocks: 'readonly',
    extractExistingNotes: 'readonly',
    extractExistingChapters: 'readonly',
    buildNoteBlock: 'readonly',
    buildChapterGroupedBlocks: 'readonly',
    createBookPage: 'readonly',
    buildNotionProperty: 'readonly',

    // sidepanel/dom-helpers.js
    escapeHtml: 'readonly',
    createSafeElement: 'readonly',

    // modules/ui-helpers.js (sidepanel 使用)
    showToast: 'writable', // 在多个文件中定义

    // modules/logger.js
    Logger: 'readonly',

    // sidepanel/field-definitions.js
    FIELD_TYPES: 'readonly',
    DOUBAN_BOOK_FIELDS: 'readonly',
    DOUBAN_MOVIE_FIELDS: 'readonly',
    PODCAST_FIELDS: 'readonly',
    DEFAULT_AI_FIELDS: 'readonly',
    DEFAULT_PODCAST_AI_FIELDS: 'readonly',

    // sidepanel/field-mapping-ui.js
    initFieldMapping: 'readonly',
    initAiFieldMapping: 'readonly',

    // sidepanel/config-manager.js
    onProviderChange: 'readonly',

    // sidepanel/auth-ui.js
    AuthUI: 'readonly',

    // services/auth-service.js
    AuthService: 'readonly',

    // services/quota-guard.js
    QuotaGuard: 'readonly',

    // 其他 sidepanel 模块
    initWeReadUI: 'readonly',
    initXyzPlayer: 'readonly',
    initNewsSync: 'readonly',
    initPreferenceAnalyzer: 'readonly',
    initAiRecommendation: 'readonly',

    // sidepanel/config-manager.js 导出的函数
    saveNotionConfig: 'readonly',
    testNotionConnection: 'readonly',
    saveAIConfig: 'readonly',
    testAI: 'readonly',
    saveAiFieldMapping: 'readonly',
    saveFieldMapping: 'readonly',
    saveSTTConfig: 'readonly',
    testSTT: 'readonly',
    addCustomAiField: 'readonly',
    savePodcastAiFieldMapping: 'readonly',
    addCustomPodcastAiField: 'readonly',
    saveMovieAiFieldMapping: 'readonly',
    addCustomMovieAiField: 'readonly',
    saveMusicAiFieldMapping: 'readonly',
    addCustomMusicAiField: 'readonly',

    // sidepanel/ai-recommendation.js
    showAIRecommendation: 'readonly',

    // sidepanel/xyz/*.js (拆分后的小宇宙模块)
    playXyzEpisode: 'readonly',
    toggleXyzPlay: 'readonly',
    xyzSeek: 'readonly',
    updateXyzProgress: 'readonly',
    getCurrentEpisode: 'readonly',
    getXyzAudio: 'readonly',
    xyzSearchPodcast: 'readonly',
    renderEmptySearchResult: 'readonly',
    renderSearchResults: 'readonly',
    getAndPlayEpisode: 'readonly',
    loadPodcastEpisodes: 'readonly',
    saveXyzEpisodeToNotion: 'readonly',
    syncXyzToNotion: 'readonly',
    buildXyzProperties: 'readonly',
    tryTranscribe: 'readonly',
    addAiFields: 'readonly',
    validateAndFilterProperties: 'readonly',
    analyzePodcastWithAI: 'readonly',
    transcribePodcastAudio: 'readonly',
    buildTranscriptBlocks: 'readonly',
    splitTextIntoChunks: 'readonly',

    // modules/ui-helpers.js
    formatTime: 'readonly',

    // weread-api.js 使用的 md5
    md5: 'readonly',

    // ai-analyzer.js
    analyzeWithAI: 'readonly',
  },
  overrides: [
    {
      // sidepanel 目录的文件导出全局函数供 HTML 使用
      files: ['sidepanel/**/*.js', 'modules/**/*.js', 'content/**/*.js', 'parsers/**/*.js', 'services/**/*.js'],
      rules: {
        'no-unused-vars': 'off',
      },
    },
    {
      // 示例文件和集成文件，可能引用未定义的函数
      files: ['services/auth-integration-example.js'],
      rules: {
        'no-undef': 'off',
      },
    },
    {
      // Node.js 模块导出
      files: ['services/auth-service.js'],
      globals: {
        module: 'readonly',
      },
    },
    {
      // 测试文件和配置文件使用 ES 模块
      files: ['tests/**/*.js', 'vitest.config.js', '*.config.js'],
      parserOptions: {
        sourceType: 'module',
      },
      env: {
        node: true,
      },
      globals: {
        global: 'readonly',
      },
    },
  ],
  rules: {
    // 错误预防
    'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^(findExistingPageByTitle|createNotionPage|updateNotionPage)$' }],
    'no-undef': 'error',
    'no-console': 'off',

    // 代码风格（宽松）
    'semi': ['warn', 'always'],
    'quotes': ['warn', 'single', { avoidEscape: true }],
    'indent': 'off',

    // 最佳实践
    'eqeqeq': ['warn', 'smart'],
    'no-var': 'warn',
    'prefer-const': 'warn',
  },
};
