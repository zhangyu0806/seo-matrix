var shelfBooks = [];
var shelfCacheTime = null;
var CACHE_DURATION = 5 * 60 * 1000;

function openWeReadLogin() {
  chrome.tabs.create({ url: 'https://weread.qq.com/#login' }, function() {
    showToast('请在新标签页中登录微信读书，登录后返回此页面点击"检查登录状态"', 'success');
  });
}

async function checkWeReadLogin() {
  const statusEl = document.getElementById('weread-status');
  const userInfoEl = document.getElementById('weread-user-info');
  const logoutBtn = document.getElementById('weread-logout');
  
  if (statusEl) {
    statusEl.textContent = '检查中...';
    statusEl.className = 'badge';
  }
  
  try {
    const response = await chrome.runtime.sendMessage({ type: 'WEREAD_CHECK_LOGIN' });
    
    if (response && response.success && response.data) {
      const userInfo = response.data;
      
      if (statusEl) {
        statusEl.textContent = '已登录';
        statusEl.className = 'badge badge-success';
      }
      
      const avatarEl = document.getElementById('weread-avatar');
      const nameEl = document.getElementById('weread-name');
      const vidEl = document.getElementById('weread-vid');
      
      if (avatarEl) avatarEl.src = userInfo.avatar || '';
      if (nameEl) nameEl.textContent = userInfo.name || '微信读书用户';
      if (vidEl) vidEl.textContent = userInfo.vid ? 'VID: ' + userInfo.vid : '';
      
      if (userInfoEl) userInfoEl.classList.remove('hidden');
      if (logoutBtn) logoutBtn.classList.remove('hidden');
      
      const avatarArea = document.getElementById('weread-avatar-area');
      const loginBtn = document.getElementById('weread-login-btn');
      if (userInfo.avatar && avatarArea && loginBtn) {
        document.getElementById('weread-avatar').src = userInfo.avatar;
        loginBtn.classList.add('hidden');
        avatarArea.classList.remove('hidden');
      }
    } else {
      if (statusEl) {
        statusEl.textContent = '未登录';
        statusEl.className = 'badge badge-error';
      }
      if (userInfoEl) userInfoEl.classList.add('hidden');
      if (logoutBtn) logoutBtn.classList.add('hidden');
    }
  } catch (error) {
    console.error('Check WeRead login error:', error);
    if (statusEl) {
      statusEl.textContent = '检查失败';
      statusEl.className = 'badge badge-error';
    }
  }
}

async function logoutWeRead() {
  try {
    await chrome.runtime.sendMessage({ type: 'WEREAD_LOGOUT' });
    
    const statusEl = document.getElementById('weread-status');
    if (statusEl) {
      statusEl.textContent = '未登录';
      statusEl.className = 'badge badge-error';
    }
    const userInfoEl = document.getElementById('weread-user-info');
    if (userInfoEl) userInfoEl.classList.add('hidden');
    const logoutBtn = document.getElementById('weread-logout');
    if (logoutBtn) logoutBtn.classList.add('hidden');
    
    showToast('已退出登录', 'success');
  } catch (error) {
    console.error('Logout WeRead error:', error);
    showToast('退出失败', 'error');
  }
}

async function testWeReadSearch() {
  const input = document.getElementById('weread-search-input');
  const resultEl = document.getElementById('weread-search-result');
  const btn = document.getElementById('weread-search-btn');
  
  const keyword = input.value.trim();
  if (!keyword) {
    showToast('请输入书名', 'error');
    return;
  }
  
  btn.disabled = true;
  btn.textContent = '搜索中...';
  resultEl.classList.add('hidden');
  
  try {
    const response = await chrome.runtime.sendMessage({
      type: 'WEREAD_SEARCH_BOOKS',
      data: { keyword: keyword }
    });

    if (!response.success) {
      throw new Error(response.error || '搜索失败');
    }

    const results = response.data || [];

    if (results.length === 0) {
      resultEl.textContent = '';
      resultEl.appendChild(createSafeElement('p', { textContent: '未找到相关书籍' }));
    } else {
      resultEl.textContent = '';
      results.forEach(function(book) {
        const item = createSafeElement('div', { className: 'weread-book-item' });

        const cover = createSafeElement('img', {
          className: 'weread-book-cover',
          src: book.cover || '',
          alt: ''
        });
        cover.onerror = function() { this.style.display = 'none'; };
        item.appendChild(cover);

        const info = createSafeElement('div', { className: 'weread-book-info' });
        info.appendChild(createSafeElement('div', { className: 'weread-book-title', textContent: book.title }));
        info.appendChild(createSafeElement('div', { className: 'weread-book-author', textContent: book.author || '未知作者' }));

        const linkDiv = createSafeElement('div', { className: 'weread-book-link' });
        const link = createSafeElement('a', { href: book.url || '#', target: '_blank' }, ['在微信读书中打开 →']);
        linkDiv.appendChild(link);
        info.appendChild(linkDiv);

        item.appendChild(info);
        resultEl.appendChild(item);
      });
    }

    resultEl.classList.remove('hidden');
  } catch (error) {
    console.error('WeRead search error:', error);
    resultEl.textContent = '';
    const errorP = createSafeElement('p', { style: { color: 'var(--error)' } }, ['搜索失败: ' + error.message]);
    resultEl.appendChild(errorP);
    resultEl.classList.remove('hidden');
  } finally {
    btn.disabled = false;
    btn.textContent = '搜索';
  }
}

async function loadWeReadShelf(forceRefresh) {
  const btn = document.getElementById('weread-load-shelf');
  const shelfEl = document.getElementById('weread-shelf');
  const listEl = document.getElementById('weread-shelf-list');

  if (!forceRefresh && shelfBooks.length > 0 && shelfCacheTime) {
    const cacheAge = Date.now() - shelfCacheTime;
    if (cacheAge < CACHE_DURATION) {
      var progressEl = document.getElementById('weread-load-progress');
      var textEl = document.getElementById('weread-load-text');
      var countEl = document.getElementById('weread-load-count');
      var barEl = document.getElementById('weread-load-bar');

      progressEl.classList.remove('hidden');
      textEl.textContent = '从缓存加载...';
      countEl.textContent = '';
      barEl.style.width = '100%';

      setTimeout(function() {
        displayShelfBooks(shelfBooks, listEl, shelfEl, btn);
        progressEl.classList.add('hidden');
        showToast('已加载 ' + shelfBooks.length + ' 本有笔记的书（来自缓存）', 'success');
      }, 300);

      return;
    }
  }

  btn.disabled = true;
  btn.textContent = '扫描中...';

  var progressEl = document.getElementById('weread-load-progress');
  var textEl = document.getElementById('weread-load-text');
  var countEl = document.getElementById('weread-load-count');
  var barEl = document.getElementById('weread-load-bar');

  progressEl.classList.remove('hidden');
  textEl.textContent = '正在扫描书架...';
  countEl.textContent = '';
  barEl.style.width = '0%';

  const estimatedTime = 20;
  const maxProgress = 95;
  const startTime = Date.now();
  const progressInterval = setInterval(function() {
    const elapsed = (Date.now() - startTime) / 1000;
    const progress = Math.min(maxProgress, (elapsed / estimatedTime) * 100);
    barEl.style.width = progress + '%';
  }, 200);

  try {
    const response = await chrome.runtime.sendMessage({ type: 'WEREAD_GET_SHELF' });

    clearInterval(progressInterval);
    barEl.style.transition = 'width 0.3s ease-out';
    barEl.style.width = '100%';
    countEl.textContent = '';
    
    if (!response.success) {
      throw new Error(response.error || '获取书架失败');
    }
    
    shelfBooks = response.data || [];
    shelfCacheTime = Date.now();

    displayShelfBooks(shelfBooks, listEl, shelfEl, btn);

    setTimeout(function() {
      progressEl.classList.add('hidden');
    }, 1000);

    showToast('已加载 ' + shelfBooks.length + ' 本有笔记的书', 'success');

  } catch (error) {
    clearInterval(progressInterval);
    console.error('Load shelf error:', error);
    progressEl.classList.add('hidden');
    showToast('加载失败: ' + error.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '加载有笔记的书籍';
  }
}

function displayShelfBooks(books, listEl, shelfEl, btn) {
  listEl.textContent = '';

  if (books.length === 0) {
    const emptyDiv = createSafeElement('div', {
      style: { padding: '20px', textAlign: 'center', color: 'var(--text-muted)' },
      textContent: '没有找到有笔记的书籍'
    });
    listEl.appendChild(emptyDiv);
  } else {
    books.forEach(function(book, index) {
      const item = createSafeElement('div', {
        className: 'weread-shelf-item',
        'data-index': String(index)
      });

      const checkbox = createSafeElement('input', { type: 'checkbox', 'data-book-id': book.bookId });
      item.appendChild(checkbox);

      const cover = createSafeElement('img', {
        className: 'weread-shelf-cover',
        src: book.cover || '',
        alt: ''
      });
      cover.onerror = function() { this.style.display = 'none'; };
      item.appendChild(cover);

      const info = createSafeElement('div', { className: 'weread-shelf-info' });
      info.appendChild(createSafeElement('div', { className: 'weread-shelf-title', textContent: book.title }));
      info.appendChild(createSafeElement('div', { className: 'weread-shelf-meta', textContent: book.author || '未知作者' }));
      item.appendChild(info);

      item.appendChild(createSafeElement('span', { className: 'weread-shelf-notes', textContent: book.noteCount + ' 条' }));

      item.addEventListener('click', function(e) {
        if (e.target.type !== 'checkbox') {
          checkbox.checked = !checkbox.checked;
        }
        item.classList.toggle('selected', checkbox.checked);
      });

      listEl.appendChild(item);
    });
  }

  if (!document.querySelector('.weread-shelf-actions')) {
    const actionsDiv = createSafeElement('div', { className: 'weread-shelf-actions' });
    const selectAllBtn = createSafeElement('button', { id: 'weread-select-all', className: 'btn btn-small', textContent: '全选' });
    const syncBtn = createSafeElement('button', { id: 'weread-sync-notes', className: 'btn btn-primary', textContent: '同步选中书籍' });
    actionsDiv.appendChild(selectAllBtn);
    actionsDiv.appendChild(syncBtn);
    shelfEl.appendChild(actionsDiv);

    selectAllBtn.addEventListener('click', selectAllWithNotes);
    syncBtn.addEventListener('click', syncSelectedNotes);
  }

  shelfEl.classList.remove('hidden');
  btn.disabled = false;
  btn.textContent = '刷新书架';
}

function selectAllWithNotes() {
  const items = document.querySelectorAll('.weread-shelf-item');
  const allChecked = Array.from(items).every(function(item) {
    return item.querySelector('input[type="checkbox"]').checked;
  });
  
  items.forEach(function(item) {
    const checkbox = item.querySelector('input[type="checkbox"]');
    checkbox.checked = !allChecked;
    item.classList.toggle('selected', !allChecked);
  });
}

async function syncSelectedNotes() {
  const config = await chrome.storage.sync.get(['notionToken', 'wereadNotesDatabaseId']);

  if (!config.notionToken) {
    showToast('请先配置 Notion Token', 'error');
    return;
  }

  if (!config.wereadNotesDatabaseId) {
    showToast('请先配置书籍数据库', 'error');
    return;
  }
  
  const selectedBooks = [];
  document.querySelectorAll('.weread-shelf-item input[type="checkbox"]:checked').forEach(function(checkbox) {
    const bookId = checkbox.dataset.bookId;
    const book = shelfBooks.find(function(b) { return String(b.bookId) === String(bookId); });
    if (book) {
      selectedBooks.push(book);
    }
  });

  if (selectedBooks.length === 0) {
    showToast('请选择要同步的书籍', 'error');
    return;
  }
  
  const statusEl = document.getElementById('weread-sync-status');
  const textEl = document.getElementById('weread-sync-text');
  const countEl = document.getElementById('weread-sync-count');
  const barEl = document.getElementById('weread-sync-bar');
  
  statusEl.classList.remove('hidden');
  
  const totalBooks = selectedBooks.length;
  let syncedBooks = 0;
  let skippedBooks = 0;
  let totalNotes = 0;

  try {
    for (let i = 0; i < selectedBooks.length; i++) {
      const book = selectedBooks[i];
      textEl.textContent = '正在同步: ' + book.title + ' (' + (i + 1) + '/' + totalBooks + ')';
      barEl.style.width = ((i + 1) / totalBooks * 100) + '%';

      const notesResponse = await chrome.runtime.sendMessage({
        type: 'WEREAD_GET_NOTES',
        data: { bookId: book.bookId }
      });

      if (!notesResponse.success || !notesResponse.data || notesResponse.data.length === 0) {
        skippedBooks++;
        continue;
      }

      const notes = notesResponse.data;
      totalNotes += notes.length;

      const bookPage = await findBookPage(config.notionToken, config.wereadNotesDatabaseId, book.title, book.author);

      if (!bookPage) {
        skippedBooks++;
        countEl.textContent = '未找到书籍页面: ' + book.title;
        continue;
      }

      try {
        const result = await syncBookNotesToNotion(config.notionToken, bookPage, notes);
        if (result.synced > 0) {
          syncedBooks++;
        } else {
          skippedBooks++;
        }
        countEl.textContent = '已同步 ' + result.synced + ' 个章节';
      } catch (e) {
        console.error('Sync book notes error:', e);
        skippedBooks++;
      }
    }

    textEl.textContent = '同步完成！';
    let summary = '共 ' + syncedBooks + '/' + totalBooks + ' 本书，' + totalNotes + ' 条笔记';
    if (skippedBooks > 0) {
      summary += '（跳过 ' + skippedBooks + ' 本）';
    }
    countEl.textContent = summary;

    showToast('同步完成！' + summary, 'success');

    await showAIRecommendation(selectedBooks, totalNotes);

  } catch (error) {
    console.error('Sync error:', error);
    textEl.textContent = '同步失败';
    showToast('同步失败: ' + error.message, 'error');
  }
}

async function syncBookNotesToNotion(token, bookPage, notes) {
  const existingBlocks = await getPageBlocks(token, bookPage.id);
  const existingChapters = extractExistingChapters(existingBlocks);
  
  const newNotes = notes.filter(function(note) {
    const noteKey = note.type + '-' + note.chapter + '-' + note.content;
    return !existingChapters.has(noteKey);
  });
  
  if (newNotes.length === 0) {
    return { synced: 0, skipped: notes.length };
  }
  
  const chapterBlocks = buildChapterGroupedBlocks(newNotes);
  
  const response = await chrome.runtime.sendMessage({
    type: 'API_REQUEST',
    data: {
      url: 'https://api.notion.com/v1/blocks/' + bookPage.id + '/children',
      method: 'PATCH',
      headers: {
        'Authorization': 'Bearer ' + token,
        'Content-Type': 'application/json',
        'Notion-Version': '2022-06-28'
      },
      body: {
        children: chapterBlocks
      }
    }
  });

  if (!response.success) {
    throw new Error(response.error || '添加笔记失败');
  }

  return { synced: chapterBlocks.length, skipped: notes.length - newNotes.length };
}

document.addEventListener('DOMContentLoaded', function() {
  const loadShelfBtn = document.getElementById('weread-load-shelf');
  if (loadShelfBtn) {
    loadShelfBtn.addEventListener('click', function() {
      loadWeReadShelf(false);
    });
  }
});
