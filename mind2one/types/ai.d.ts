/**
 * AI 服务相关类型定义
 */

// ==================== AI 提供商配置 ====================

/** API 类型 */
type AIApiType = 'openai' | 'anthropic' | 'gemini';

/** AI 提供商预设配置 */
interface AIProviderPreset {
  name: string;
  endpoint: string;
  defaultModel: string;
  placeholder: string;
  apiType: AIApiType;
  helpUrl: string;
  modelsUrl?: string;
  note?: string;
}

/** AI 提供商预设集合 */
type AIProviderPresets = Record<string, AIProviderPreset>;

/** AI 配置 */
interface AIConfig {
  aiProvider: string;
  aiApiKey: string;
  aiModel?: string;
  aiEndpoint?: string;
}

// ==================== AI 请求/响应 ====================

/** OpenAI 兼容消息 */
interface OpenAIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/** OpenAI 兼容请求 */
interface OpenAIRequest {
  model: string;
  messages: OpenAIMessage[];
  temperature?: number;
  max_tokens?: number;
}

/** OpenAI 兼容响应 */
interface OpenAIResponse {
  choices: Array<{
    message: {
      content: string;
      reasoning_content?: string;
    };
    finish_reason: string;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

/** Anthropic 消息 */
interface AnthropicMessage {
  role: 'user' | 'assistant';
  content: string;
}

/** Anthropic 请求 */
interface AnthropicRequest {
  model: string;
  messages: AnthropicMessage[];
  max_tokens: number;
  temperature?: number;
}

/** Anthropic 响应 */
interface AnthropicResponse {
  content: Array<{
    type: 'text';
    text: string;
  }>;
  stop_reason: string;
  usage?: {
    input_tokens: number;
    output_tokens: number;
  };
}

/** Gemini 请求 */
interface GeminiRequest {
  contents: Array<{
    parts: Array<{ text: string }>;
  }>;
  generationConfig?: {
    temperature?: number;
    maxOutputTokens?: number;
  };
}

/** Gemini 响应 */
interface GeminiResponse {
  candidates: Array<{
    content: {
      parts: Array<{ text: string }>;
    };
    finishReason: string;
  }>;
}

// ==================== AI 分析函数声明 ====================

/** AI 提供商预设 */
declare const AI_PROVIDER_PRESETS: AIProviderPresets;

/** 分析书籍 */
declare function analyzeBook(
  bookInfo: DoubanBookInfo,
  providerConfig: AIConfig & AIProviderPreset,
  customFields?: Array<{ key: string; prompt: string; type: string }>
): Promise<BookAIAnalysis>;

/** 分析播客 */
declare function analyzePodcast(
  podcastInfo: PodcastEpisodeInfo,
  providerConfig: AIConfig & AIProviderPreset,
  customFields?: Array<{ key: string; prompt: string; type: string }>
): Promise<PodcastAIAnalysis>;

/** 通用 AI 分析 */
declare function analyzeWithAI(
  content: string,
  config: AIConfig
): Promise<string>;

/** 调用 OpenAI 兼容 API */
declare function callOpenAICompatible(
  prompt: string,
  config: AIConfig & AIProviderPreset
): Promise<string>;

/** 调用 Anthropic API */
declare function callAnthropic(
  prompt: string,
  config: AIConfig & AIProviderPreset
): Promise<string>;

/** 调用 Gemini API */
declare function callGemini(
  prompt: string,
  config: AIConfig & AIProviderPreset
): Promise<string>;
