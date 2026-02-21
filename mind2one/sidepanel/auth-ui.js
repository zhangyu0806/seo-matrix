/**
 * 聚念认证 UI 组件
 * 
 * 提供登录/登出界面和配额显示
 * 依赖: services/auth-service.js
 */

class AuthUI {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.onLoginSuccess = null;
    this.onLogout = null;
  }

  /**
   * 初始化认证 UI
   */
  async init() {
    await this.render();
    this.bindEvents();
    await this.checkLoginStatus();
  }

  /**
   * 渲染 UI
   */
  async render() {
    this.container.innerHTML = `
      <div class="auth-container">
        <!-- 未登录状态 -->
        <div id="auth-login-view" class="auth-view">
          <div class="auth-header">
            <span class="auth-icon">🔐</span>
            <span class="auth-title">登录聚念</span>
          </div>
          <div class="auth-instructions">
            <p>1. 关注微信公众号「<strong>聚念助手</strong>」</p>
            <p>2. 发送「<strong>登录</strong>」获取验证码</p>
            <p>3. 在下方输入验证码</p>
          </div>
          <div class="auth-input-group">
            <input type="text" id="auth-code-input" class="auth-input" 
                   placeholder="输入6位验证码" maxlength="6" pattern="[0-9]{6}">
            <button id="auth-login-btn" class="btn primary">登录</button>
          </div>
          <div id="auth-error" class="auth-error hidden"></div>
        </div>

        <!-- 已登录状态 -->
        <div id="auth-user-view" class="auth-view hidden">
          <div class="auth-user-header">
            <div class="auth-user-info">
              <div id="auth-user-avatar" class="auth-user-avatar">J</div>
              <span id="auth-user-plan" class="auth-plan-badge">Free</span>
            </div>
            <button id="auth-logout-btn" class="btn-link">登出</button>
          </div>
          <div class="auth-quota">
            <div class="quota-title">本周剩余配额</div>
            <div id="auth-quota-list" class="quota-list">
              <!-- 动态填充 -->
            </div>
          </div>
          <div id="auth-upgrade" class="auth-upgrade hidden">
            <p>升级 Pro 版解锁无限同步和 AI 功能</p>
            <button id="auth-upgrade-btn" class="btn secondary">了解 Pro</button>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * 绑定事件
   */
  bindEvents() {
    // 登录按钮
    document.getElementById('auth-login-btn').addEventListener('click', () => this.handleLogin());
    
    // 回车登录
    document.getElementById('auth-code-input').addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.handleLogin();
    });

    // 只允许输入数字
    document.getElementById('auth-code-input').addEventListener('input', (e) => {
      e.target.value = e.target.value.replace(/[^0-9]/g, '');
    });

    // 登出按钮
    document.getElementById('auth-logout-btn').addEventListener('click', () => this.handleLogout());

    // 升级按钮
    document.getElementById('auth-upgrade-btn')?.addEventListener('click', () => {
      // TODO: 打开升级页面
      alert('Pro 版即将推出，敬请期待！');
    });
  }

  /**
   * 检查登录状态
   */
  async checkLoginStatus() {
    if (!window.AuthService) {
      console.warn('[AuthUI] AuthService not loaded');
      return;
    }

    const loggedIn = await AuthService.isLoggedIn();

    if (loggedIn) {
      const result = await AuthService.getMe();
      if (result.success) {
        this.showUserView(result.user, result.remaining);
        // 触发回调更新外部状态徽章
        if (this.onLoginSuccess) {
          this.onLoginSuccess(result.user);
        }
      } else {
        this.showLoginView();
      }
    } else {
      this.showLoginView();
    }
  }

  /**
   * 处理登录
   */
  async handleLogin() {
    const codeInput = document.getElementById('auth-code-input');
    const code = codeInput.value.trim();
    const errorEl = document.getElementById('auth-error');
    const loginBtn = document.getElementById('auth-login-btn');

    // 验证
    if (!/^\d{6}$/.test(code)) {
      this.showError('请输入6位数字验证码');
      return;
    }

    // 禁用按钮
    loginBtn.disabled = true;
    loginBtn.textContent = '登录中...';
    errorEl.classList.add('hidden');

    try {
      const result = await AuthService.login(code);
      
      if (result.success) {
        codeInput.value = '';
        const meResult = await AuthService.getMe();
        this.showUserView(meResult.user, meResult.remaining);
        
        if (this.onLoginSuccess) {
          this.onLoginSuccess(result.user);
        }
      } else {
        this.showError(result.error || '登录失败');
      }
    } catch (error) {
      this.showError('网络错误，请重试');
    } finally {
      loginBtn.disabled = false;
      loginBtn.textContent = '登录';
    }
  }

  /**
   * 处理登出
   */
  async handleLogout() {
    await AuthService.logout();
    this.showLoginView();
    
    if (this.onLogout) {
      this.onLogout();
    }
  }

  /**
   * 显示登录视图
   */
  showLoginView() {
    document.getElementById('auth-login-view').classList.remove('hidden');
    document.getElementById('auth-user-view').classList.add('hidden');
  }

  /**
   * 显示用户视图
   */
  showUserView(user, remaining) {
    document.getElementById('auth-login-view').classList.add('hidden');
    document.getElementById('auth-user-view').classList.remove('hidden');

    // 更新头像
    const avatarEl = document.getElementById('auth-user-avatar');
    const initial = this.getInitial(user.openid || user.id || 'U');
    avatarEl.textContent = initial;
    avatarEl.className = `auth-user-avatar ${user.plan}`;

    // 更新计划标签
    const planBadge = document.getElementById('auth-user-plan');
    planBadge.textContent = user.plan === 'pro' ? 'Pro' : 'Free';
    planBadge.className = `auth-plan-badge ${user.plan}`;

    // 更新配额列表
    this.renderQuotaList(remaining, user.plan);

    // 显示/隐藏升级提示
    const upgradeEl = document.getElementById('auth-upgrade');
    if (user.plan === 'free') {
      upgradeEl.classList.remove('hidden');
    } else {
      upgradeEl.classList.add('hidden');
    }
  }

  /**
   * 获取头像首字母
   */
  getInitial(str) {
    if (!str) return 'U';
    const char = str.charAt(0).toUpperCase();
    if (/[A-Z0-9]/.test(char)) return char;
    return 'J';
  }

  /**
   * 渲染配额列表
   */
  renderQuotaList(remaining, plan) {
    const quotaList = document.getElementById('auth-quota-list');
    const features = [
      { key: 'douban_sync', name: '豆瓣同步', icon: '🎬' },
      { key: 'weread_sync', name: '微信读书', icon: '📚' },
      { key: 'xyz_sync', name: '小宇宙', icon: '🎙️' },
      { key: 'ai_tag', name: 'AI 标签', icon: '🤖' },
      { key: 'stt', name: '语音转文字', icon: '🎤' },
    ];

    quotaList.textContent = '';
    features.forEach(f => {
      const count = remaining[f.key];
      let display;
      if (count === -1) {
        display = '∞';
      } else if (count === 0) {
        display = plan === 'free' ? 'Pro专属' : '0';
      } else {
        display = String(count);
      }
      
      const isDisabled = count === 0;
      
      const item = document.createElement('div');
      item.className = 'quota-item' + (isDisabled ? ' disabled' : '');
      
      const iconSpan = document.createElement('span');
      iconSpan.className = 'quota-icon';
      iconSpan.textContent = f.icon;
      
      const nameSpan = document.createElement('span');
      nameSpan.className = 'quota-name';
      nameSpan.textContent = f.name;
      
      const countSpan = document.createElement('span');
      countSpan.className = 'quota-count';
      countSpan.textContent = display;
      
      item.appendChild(iconSpan);
      item.appendChild(nameSpan);
      item.appendChild(countSpan);
      quotaList.appendChild(item);
    });
  }

  /**
   * 显示错误
   */
  showError(message) {
    const errorEl = document.getElementById('auth-error');
    errorEl.textContent = message;
    errorEl.classList.remove('hidden');
  }
}

// 导出
window.AuthUI = AuthUI;
