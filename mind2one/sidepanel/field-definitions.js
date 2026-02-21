var FIELD_TYPES = ['title', 'text', 'url', 'select', 'multi_select', 'status', 'date', 'files', 'number'];

var DOUBAN_BOOK_FIELDS = {
  '书名': { name: '书名', type: 'title', desc: '书籍标题，带豆瓣链接' },
  '豆瓣链接': { name: '豆瓣链接', type: 'url', desc: '用于查重/去重（必需）' },
  '作者': { name: '作者', type: 'text', desc: '作者姓名' },
  '出版社': { name: '出版社', type: 'text', desc: '出版社名称' },
  '出版年': { name: '出版年', type: 'date', desc: '出版日期' },
  '页数': { name: '页数', type: 'number', desc: '书籍页数' },
  '定价': { name: '定价', type: 'text', desc: '书籍定价' },
  'ISBN': { name: 'ISBN', type: 'text', desc: 'ISBN 编号' },
  '装帧': { name: '装帧', type: 'select', desc: '平装/精装等' },
  '副标题': { name: '副标题', type: 'text', desc: '书籍副标题' },
  '原作名': { name: '原作名', type: 'text', desc: '外文原名' },
  '译者': { name: '译者', type: 'text', desc: '译者姓名' },
  '豆瓣评分': { name: '豆瓣评分', type: 'number', desc: '豆瓣评分（0-10）' },
  '简介': { name: '简介', type: 'text', desc: '书籍内容简介' },
  '分类': { name: '分类', type: 'multi_select', desc: '豆瓣标签' },
  '封面': { name: '封面', type: 'files', desc: '封面图片' },
  '入库日期': { name: '入库日期', type: 'date', desc: '同步到 Notion 的日期' },
  '短评': { name: '短评', type: 'text', desc: '你的短评' }
};

var DOUBAN_MOVIE_FIELDS = {
  '电影名': { name: '电影名', type: 'title', desc: '电影标题，带豆瓣链接' },
  '豆瓣链接': { name: '豆瓣链接', type: 'url', desc: '用于查重/去重（必需）' },
  '导演': { name: '导演', type: 'text', desc: '导演姓名' },
  '演员': { name: '演员', type: 'text', desc: '主演列表' },
  '类型': { name: '类型', type: 'multi_select', desc: '电影类型' },
  '豆瓣评分': { name: '豆瓣评分', type: 'number', desc: '豆瓣评分（0-10）' },
  '简介': { name: '简介', type: 'text', desc: '剧情简介' },
  'IMDB': { name: 'IMDB', type: 'text', desc: 'IMDB 编号' },
  '封面': { name: '封面', type: 'files', desc: '海报图片' },
  '入库日期': { name: '入库日期', type: 'date', desc: '同步到 Notion 的日期' },
  '评分': { name: '评分', type: 'select', desc: '你的评分（星星）' },
  '短评': { name: '短评', type: 'text', desc: '你的短评' }
};

var PODCAST_FIELDS = {
  '标题': { name: '标题', type: 'title', desc: '单集标题，带小宇宙链接' },
  '播客名称': { name: '播客名称', type: 'text', desc: '播客节目名称' },
  '主播': { name: '主播', type: 'text', desc: '主播姓名' },
  '嘉宾': { name: '嘉宾', type: 'text', desc: '嘉宾姓名（API 可能无数据，配置 AI 可自动提取）' },
  '发布时间': { name: '发布时间', type: 'date', desc: '单集发布日期' },
  '时长': { name: '时长', type: 'text', desc: '播放时长' },
  '简介': { name: '简介', type: 'text', desc: '单集简介/Shownotes' },
  '封面': { name: '封面', type: 'files', desc: '单集/播客封面' },
  '链接': { name: '链接', type: 'url', desc: '小宇宙单集链接' },
  '播放量': { name: '播放量', type: 'number', desc: '播放次数' },
  '评论数': { name: '评论数', type: 'number', desc: '评论数量' },
  '点赞数': { name: '点赞数', type: 'number', desc: '点赞数量' },
  '评分': { name: '评分', type: 'select', desc: '精选标记' },
  '状态': { name: '状态', type: 'status', desc: '想听/已听/收藏（根据同步类型自动设置）' },
  '收听日期': { name: '收听日期', type: 'date', desc: '实际收听日期（历史/收藏）' },
  '入库日期': { name: '入库日期', type: 'date', desc: '同步到 Notion 的日期' }
};

var DEFAULT_AI_FIELDS = {
  'AI标签': { name: 'AI标签', type: 'multi_select', prompt: '3-5个分类标签', builtin: true },
  '虚构类型': { name: '虚构类型', type: 'select', prompt: '虚构/非虚构', builtin: true },
  '难度': { name: '难度', type: 'select', prompt: '入门/进阶/专业', builtin: true },
  '目标读者': { name: '目标读者', type: 'multi_select', prompt: '大众/青少年/专业人士/儿童', builtin: true },
  '基调': { name: '基调', type: 'multi_select', prompt: '轻松/严肃/治愈/沉重/励志', builtin: true },
  '主题': { name: '主题', type: 'multi_select', prompt: '2-3个主题关键词', builtin: true },
  '阅读链接': { name: '阅读链接', type: 'url', prompt: '微信读书/得到等在线阅读链接', builtin: true },
  '书籍来源': { name: '书籍来源', type: 'select', prompt: '微信读书/得到/纸质书', builtin: true },
  '匹配度': { name: '匹配度', type: 'number', prompt: '根据用户偏好的匹配度1-5分', builtin: true },
  'AI推荐': { name: 'AI推荐', type: 'text', prompt: '一句话推荐理由', builtin: true }
};

var DEFAULT_PODCAST_AI_FIELDS = {
  'AI标签': { name: 'AI标签', type: 'multi_select', prompt: '3-5个分类标签（科技/商业/心理等）', builtin: true },
  '内容类型': { name: '内容类型', type: 'select', prompt: '访谈/独白/圆桌/故事', builtin: true },
  '内容深度': { name: '内容深度', type: 'select', prompt: '轻松/中等/深度', builtin: true },
  '目标听众': { name: '目标听众', type: 'multi_select', prompt: '大众/职场人士/创业者/学生/专业人士', builtin: true },
  '内容要点': { name: '内容要点', type: 'text', prompt: '2-4个内容要点，每个10-20字', builtin: true },
  '金句': { name: '金句', type: 'text', prompt: '1-3句精彩观点或金句', builtin: true },
  'AI摘要': { name: 'AI摘要', type: 'text', prompt: '50-100字的内容摘要', builtin: true }
};
