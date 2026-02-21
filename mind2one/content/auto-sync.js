// Auto-sync and quota management for content script
// Extracted from content.js

const STT_MAX_WAIT_SECONDS = 600;

async function checkCanAutoSync() {
  try {
    const config = await chrome.storage.sync.get(['autoSyncEnabled']);
    if (config.autoSyncEnabled === false) return false;

    if (!window.QuotaGuard) return false;

    return await QuotaGuard.canUseAutoSync();
  } catch (e) {
    console.log('[AutoSync] 检查失败:', e);
    return false;
  }
}

async function handleSyncWithQuota(isMovie, isPodcast) {
  const feature = isPodcast ? 'xyz_sync' : 'douban_sync';

  if (window.QuotaGuard) {
    const check = await QuotaGuard.check(feature);

    if (!check.allowed) {
      showQuotaBlockedModal(check, feature);
      return;
    }

    if (check.isTrial) {
      showToast(`试用中（剩余 ${check.remaining} 次）`, 'info');
    }
  }

  await syncToNotion(isMovie, isPodcast, false);

  if (window.QuotaGuard) {
    await QuotaGuard.record(feature);
  }
}

function showQuotaBlockedModal(checkResult, feature) {
  const existing = document.querySelector('.quota-blocked-modal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.className = 'quota-blocked-modal';

  let title, message, buttonText;

  if (checkResult.trialExpired || checkResult.requireLogin) {
    title = '请登录继续使用';
    message = '试用次数已用完，登录聚念账号后可继续使用。\n\n新用户首周可同步 10 次！';
    buttonText = '去登录';
  } else if (checkResult.reason === 'Pro 专属功能') {
    title = 'Pro 专属功能';
    message = '此功能仅限 Pro 用户使用。\n\n升级 Pro 版解锁全部功能！';
    buttonText = '了解 Pro';
  } else {
    title = '本周配额已用完';
    message = '免费用户每周可同步 1 次。\n\n升级 Pro 版享受无限同步！';
    buttonText = '升级 Pro';
  }

  // Build modal using DOM APIs to prevent XSS
  const overlay = document.createElement('div');
  overlay.className = 'quota-modal-overlay';

  const content = document.createElement('div');
  content.className = 'quota-modal-content';

  const iconDiv = document.createElement('div');
  iconDiv.className = 'quota-modal-icon';
  iconDiv.textContent = '🔒';

  const titleEl = document.createElement('h3');
  titleEl.className = 'quota-modal-title';
  titleEl.textContent = title;

  const messageEl = document.createElement('p');
  messageEl.className = 'quota-modal-message';
  message.split('\n').forEach((line, index, arr) => {
    messageEl.appendChild(document.createTextNode(line));
    if (index < arr.length - 1) {
      messageEl.appendChild(document.createElement('br'));
    }
  });

  const buttonsDiv = document.createElement('div');
  buttonsDiv.className = 'quota-modal-buttons';

  const actionBtn = document.createElement('button');
  actionBtn.className = 'quota-modal-btn primary';
  actionBtn.id = 'quota-action-btn';
  actionBtn.textContent = buttonText;

  const closeBtn = document.createElement('button');
  closeBtn.className = 'quota-modal-btn secondary';
  closeBtn.id = 'quota-close-btn';
  closeBtn.textContent = '关闭';

  buttonsDiv.appendChild(actionBtn);
  buttonsDiv.appendChild(closeBtn);

  content.appendChild(iconDiv);
  content.appendChild(titleEl);
  content.appendChild(messageEl);
  content.appendChild(buttonsDiv);

  modal.appendChild(overlay);
  modal.appendChild(content);

  document.body.appendChild(modal);

  document.getElementById('quota-action-btn').addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'OPEN_SIDEPANEL' });
    modal.remove();
  });

  document.getElementById('quota-close-btn').addEventListener('click', () => {
    modal.remove();
  });

  modal.querySelector('.quota-modal-overlay').addEventListener('click', () => {
    modal.remove();
  });
}

function setupDoubanAutoSync(isMovie) {
  const interestSection = document.querySelector('#interest_sectl');
  if (!interestSection) {
    console.log('[AutoSync] 未找到 interest_sectl，添加手动按钮');
    addSyncButton(isMovie, false, () => handleSyncWithQuota(isMovie, false));
    return;
  }

  const initialState = captureInterestState();
  console.log('[AutoSync] 初始状态:', initialState);

  let debounceTimer = null;
  let lastSyncTime = 0;
  const SYNC_COOLDOWN = 3000;

  const observer = new MutationObserver(() => {
    if (debounceTimer) clearTimeout(debounceTimer);

    debounceTimer = setTimeout(async () => {
      const currentState = captureInterestState();

      if (!currentState.status) {
        console.log('[AutoSync] 用户未标记状态，跳过');
        return;
      }

      const now = Date.now();
      if (now - lastSyncTime < SYNC_COOLDOWN) {
        console.log('[AutoSync] 冷却中，跳过');
        return;
      }

      console.log('[AutoSync] 检测到状态变化，触发同步');
      console.log('[AutoSync] 当前状态:', currentState);

      lastSyncTime = now;

      showSyncIndicator('同步中...');
      try {
        await syncToNotion(isMovie, false, true);

        if (window.QuotaGuard) {
          await QuotaGuard.record('douban_sync');
        }
      } catch (error) {
        console.error('[AutoSync] 同步失败:', error);
      }
    }, 500);
  });

  observer.observe(interestSection, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['class', 'value']
  });

  console.log('[AutoSync] Pro 用户自动同步已启动');
}

function captureInterestState() {
  const section = document.querySelector('#interest_sectl');
  if (!section) return {};

  const statusEl = section.querySelector('.interest_status') || section.querySelector('.j.a_stars');
  let status = null;
  if (statusEl) {
    const text = statusEl.textContent;
    if (text.includes('看过') || text.includes('读过')) status = '看过';
    else if (text.includes('在看') || text.includes('在读')) status = '在看';
    else if (text.includes('想看') || text.includes('想读')) status = '想看';
  }

  const ratingEl = section.querySelector('.rating');
  let rating = null;
  if (ratingEl) {
    const classMatch = ratingEl.className.match(/rating(\d)/);
    if (classMatch) rating = parseInt(classMatch[1], 10);
  }

  let comment = '';
  const dateEl = section.querySelector('.date');
  if (dateEl && dateEl.parentElement) {
    const text = dateEl.parentElement.textContent;
    const match = text.match(/\d{4}-\d{2}-\d{2}\s*[我想读在读读过这本书看过想看在看]*\s*(.+?)(?:修改|删除|有用|$)/);
    if (match && match[1]) {
      comment = match[1].trim();
    }
  }

  return { status, rating, comment };
}
