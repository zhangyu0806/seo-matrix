function waitForElement(selector, timeout = 5000) {
  return new Promise((resolve) => {
    if (document.querySelector(selector)) {
      return resolve(document.querySelector(selector));
    }
    const observer = new MutationObserver(() => {
      if (document.querySelector(selector)) {
        observer.disconnect();
        resolve(document.querySelector(selector));
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => { observer.disconnect(); resolve(null); }, timeout);
  });
}

function setButtonContent(btn, text, showIcon = true) {
  btn.textContent = '';
  if (showIcon) {
    try {
      const iconUrl = chrome.runtime.getURL('icons/app-logo.png');
      const icon = document.createElement('img');
      icon.src = iconUrl;
      btn.appendChild(icon);
    } catch (e) {
      btn.appendChild(document.createTextNode(''));
    }
  }
  btn.appendChild(document.createTextNode(' ' + text));
}

function showToast(message, type = 'success') {
  const existing = document.querySelector('.notion-toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = `notion-toast ${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => toast.remove(), 3000);
}

function addSyncButton(isMovie, isPodcast, onClickHandler) {
  let actionArea;

  if (isPodcast) {
    actionArea = document.querySelector('.episode-detail') ||
                 document.querySelector('[class*="episode-header"]') ||
                 document.querySelector('[class*="player"]') ||
                 document.querySelector('main') ||
                 document.querySelector('body');
  } else {
    actionArea = document.querySelector('#interest_sectl') ||
                 document.querySelector('.subject-action') ||
                 document.querySelector('#interest_sect_level');
  }

  if (!actionArea || document.getElementById('notion-sync-btn')) return;

  const btn = document.createElement('button');
  btn.id = 'notion-sync-btn';
  btn.className = 'notion-sync-button';
  if (isPodcast) {
    btn.className += ' podcast-sync-btn';
  }

  try {
    const iconUrl = chrome.runtime.getURL('icons/app-logo.png');
    const icon = document.createElement('img');
    icon.src = iconUrl;
    btn.appendChild(icon);
  } catch (e) {
    btn.appendChild(document.createTextNode(''));
  }
  btn.appendChild(document.createTextNode('同步到 Notion'));
  btn.addEventListener('click', onClickHandler);

  actionArea.appendChild(btn);
}

function showSyncIndicator(text) {
  let indicator = document.getElementById('notion-sync-indicator');
  if (!indicator) {
    indicator = document.createElement('div');
    indicator.id = 'notion-sync-indicator';
    indicator.className = 'notion-sync-indicator';
    document.body.appendChild(indicator);
  }
  
  let iconUrl = '';
  try {
    iconUrl = chrome.runtime.getURL('icons/app-logo.png');
  } catch (e) {
    // Expected in some contexts - icon is optional
  }
  
  // Build indicator using DOM APIs to prevent XSS
  indicator.textContent = '';
  
  if (iconUrl) {
    const img = document.createElement('img');
    img.src = iconUrl;
    img.className = 'sync-indicator-icon';
    indicator.appendChild(img);
  }
  
  const textSpan = document.createElement('span');
  textSpan.className = 'sync-indicator-text';
  textSpan.textContent = text;
  indicator.appendChild(textSpan);
  
  const spinner = document.createElement('span');
  spinner.className = 'sync-indicator-spinner';
  indicator.appendChild(spinner);
  indicator.classList.add('visible');
}

function updateSyncIndicator(text) {
  const indicator = document.getElementById('notion-sync-indicator');
  if (indicator) {
    const textEl = indicator.querySelector('.sync-indicator-text');
    if (textEl) textEl.textContent = text;
  }
}

function hideSyncIndicator() {
  const indicator = document.getElementById('notion-sync-indicator');
  if (indicator) {
    indicator.classList.remove('visible');
    setTimeout(() => indicator.remove(), 300);
  }
}
