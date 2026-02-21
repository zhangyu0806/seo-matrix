/**
 * Notion API 相关类型定义
 */

// ==================== Notion 属性类型 ====================

/** Notion 属性类型 */
type NotionPropertyType =
  | 'title'
  | 'rich_text'
  | 'number'
  | 'select'
  | 'multi_select'
  | 'date'
  | 'url'
  | 'files'
  | 'checkbox'
  | 'email'
  | 'phone_number'
  | 'status';

/** 富文本对象 */
interface NotionRichText {
  type: 'text';
  text: {
    content: string;
    link?: { url: string } | null;
  };
  annotations?: {
    bold?: boolean;
    italic?: boolean;
    strikethrough?: boolean;
    underline?: boolean;
    code?: boolean;
    color?: string;
  };
  plain_text?: string;
  href?: string | null;
}

/** 标题属性 */
interface NotionTitleProperty {
  title: NotionRichText[];
}

/** 富文本属性 */
interface NotionRichTextProperty {
  rich_text: NotionRichText[];
}

/** 数字属性 */
interface NotionNumberProperty {
  number: number | null;
}

/** 选择属性 */
interface NotionSelectProperty {
  select: { name: string } | null;
}

/** 多选属性 */
interface NotionMultiSelectProperty {
  multi_select: { name: string }[];
}

/** 日期属性 */
interface NotionDateProperty {
  date: {
    start: string;
    end?: string | null;
    time_zone?: string;
  } | null;
}

/** URL 属性 */
interface NotionUrlProperty {
  url: string | null;
}

/** 文件属性 */
interface NotionFilesProperty {
  files: Array<{
    type: 'external';
    name: string;
    external: { url: string };
  }>;
}

/** Notion 属性联合类型 */
type NotionProperty =
  | NotionTitleProperty
  | NotionRichTextProperty
  | NotionNumberProperty
  | NotionSelectProperty
  | NotionMultiSelectProperty
  | NotionDateProperty
  | NotionUrlProperty
  | NotionFilesProperty;

/** Notion 页面属性集合 */
type NotionProperties = Record<string, NotionProperty>;

// ==================== Notion 块类型 ====================

/** Notion 块类型 */
type NotionBlockType =
  | 'paragraph'
  | 'heading_1'
  | 'heading_2'
  | 'heading_3'
  | 'bulleted_list_item'
  | 'numbered_list_item'
  | 'quote'
  | 'callout'
  | 'divider'
  | 'code'
  | 'toggle';

/** Notion 块 */
interface NotionBlock {
  object: 'block';
  type: NotionBlockType;
  [key: string]: unknown;
}

// ==================== Notion API 响应 ====================

/** Notion 页面 */
interface NotionPage {
  id: string;
  url: string;
  properties: Record<string, {
    type: NotionPropertyType;
    title?: NotionRichText[];
    rich_text?: NotionRichText[];
    number?: number | null;
    select?: { name: string } | null;
    multi_select?: { name: string }[];
    date?: { start: string; end?: string | null } | null;
    url?: string | null;
    files?: Array<{ name: string; external?: { url: string } }>;
    [key: string]: unknown;
  }>;
}

/** 数据库查询响应 */
interface NotionQueryResponse {
  results: NotionPage[];
  has_more: boolean;
  next_cursor: string | null;
}

// ==================== 字段映射 ====================

/** 字段配置 */
interface FieldConfig {
  name: string;
  type: NotionPropertyType;
  desc?: string;
  prompt?: string;
  builtin?: boolean;
}

/** 字段映射 */
type FieldMapping = Record<string, FieldConfig>;

// ==================== Notion API 函数声明 ====================

/** 查找已存在的页面 */
declare function findExistingPageByTitle(
  token: string,
  databaseId: string,
  title: string,
  author?: string
): Promise<{ id: string; url: string } | null>;

/** 创建 Notion 页面 */
declare function createNotionPage(
  token: string,
  databaseId: string,
  properties: NotionProperties,
  children?: NotionBlock[]
): Promise<NotionPage>;

/** 更新 Notion 页面 */
declare function updateNotionPage(
  token: string,
  pageId: string,
  properties: NotionProperties
): Promise<NotionPage>;

/** 构建 Notion 属性 */
declare function buildNotionProperty(
  fieldKey: string,
  fieldType: string,
  value: unknown
): NotionProperty | null;

/** 标题匹配 */
declare function isTitleMatch(title1: string, title2: string): boolean;

/** 作者匹配 */
declare function isAuthorMatch(author1: string, author2: string): boolean;

/** 计算相似度 */
declare function calculateSimilarity(str1: string, str2: string): number;
