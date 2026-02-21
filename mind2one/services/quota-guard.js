const TRIAL_KEY = 'junian_trial_usage';
const TRIAL_LIMIT = 3;

const QuotaGuard = {
  FEATURES: {
    DOUBAN_SYNC: 'douban_sync',
    WEREAD_SYNC: 'weread_sync',
    XYZ_SYNC: 'xyz_sync',
    AI_TAG: 'ai_tag',
    STT: 'stt',
    NEWS_SYNC: 'news_sync'
  },

  async getTrialUsage() {
    const result = await chrome.storage.local.get(TRIAL_KEY);
    return result[TRIAL_KEY] || { count: 0 };
  },

  async incrementTrialUsage() {
    const usage = await this.getTrialUsage();
    usage.count = (usage.count || 0) + 1;
    await chrome.storage.local.set({ [TRIAL_KEY]: usage });
    return usage;
  },

  async check(feature) {
    if (!window.AuthService) {
      console.warn('[QuotaGuard] AuthService not loaded, allowing by default');
      return { allowed: true, remaining: -1 };
    }

    const loggedIn = await AuthService.isLoggedIn();
    
    if (!loggedIn) {
      const trialUsage = await this.getTrialUsage();
      const trialRemaining = TRIAL_LIMIT - (trialUsage.count || 0);
      
      if (trialRemaining <= 0) {
        return { 
          allowed: false, 
          remaining: 0, 
          reason: '试用次数已用完，请登录继续使用',
          requireLogin: true,
          trialExpired: true
        };
      }
      
      return { 
        allowed: true, 
        remaining: trialRemaining,
        isTrial: true,
        reason: `试用中（剩余 ${trialRemaining} 次）`
      };
    }

    return await AuthService.checkUsage(feature);
  },

  async record(feature) {
    if (!window.AuthService) {
      return { success: true };
    }

    const loggedIn = await AuthService.isLoggedIn();
    
    if (!loggedIn) {
      await this.incrementTrialUsage();
      return { success: true, isTrial: true };
    }

    return await AuthService.recordUsage(feature);
  },

  async wrap(feature, fn, options = {}) {
    const { onBlocked, onError } = options;

    const checkResult = await this.check(feature);
    
    if (!checkResult.allowed) {
      if (onBlocked) {
        onBlocked(checkResult);
      }
      return { success: false, blocked: true, ...checkResult };
    }

    try {
      const result = await fn();
      
      if (result && result.success !== false) {
        await this.record(feature);
      }
      
      return result;
    } catch (error) {
      if (onError) {
        onError(error);
      }
      throw error;
    }
  },

  async canUseAutoSync() {
    if (!window.AuthService) {
      return false;
    }
    
    const loggedIn = await AuthService.isLoggedIn();
    if (!loggedIn) {
      return false;
    }
    
    const user = await AuthService.getUser();
    return user && user.plan === 'pro';
  },

  getFeatureName(feature) {
    const names = {
      'douban_sync': '豆瓣同步',
      'weread_sync': '微信读书同步',
      'xyz_sync': '小宇宙同步',
      'ai_tag': 'AI 智能标签',
      'stt': '语音转文字',
      'news_sync': '新闻同步'
    };
    return names[feature] || feature;
  },

  getBlockedMessage(checkResult, feature) {
    if (checkResult.trialExpired) {
      return '试用次数已用完，请登录聚念账号继续使用';
    }
    
    if (checkResult.requireLogin) {
      return '请先登录聚念账号';
    }
    
    const featureName = this.getFeatureName(feature);
    
    if (checkResult.reason === 'Pro 专属功能') {
      return `「${featureName}」是 Pro 专属功能，升级后即可使用`;
    }
    
    if (checkResult.remaining === 0) {
      return `本周「${featureName}」配额已用完，升级 Pro 解锁无限使用`;
    }
    
    return checkResult.reason || '无法使用此功能';
  }
};

window.QuotaGuard = QuotaGuard;
