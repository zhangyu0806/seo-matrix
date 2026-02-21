// Content script entry point
// Auto-sync/quota logic: content/auto-sync.js
// Sync orchestrator: content/sync-orchestrator.js
// STT processing: stt-processor.js

async function safeSendMessage(message) {
  try {
    const response = await chrome.runtime.sendMessage(message);
    return response;
  } catch (e) {
    if (e.message?.includes('Extension context invalidated') ||
        e.message?.includes('Receiving end does not exist')) {
      throw new Error('扩展已更新，请刷新页面后重试');
    }
    throw e;
  }
}

(async function() {
  const isMovie = location.hostname === 'movie.douban.com';
  const isBook = location.hostname === 'book.douban.com';
  const isPodcast = location.hostname === 'www.xiaoyuzhoufm.com' && location.pathname.startsWith('/episode/');

  if (!isMovie && !isBook && !isPodcast) return;

  if (isPodcast) {
    await waitForElement('.episode-detail, .player, [class*="episode"]');
    await new Promise(resolve => setTimeout(resolve, 1500));
    addSyncButton(isMovie, isPodcast, () => handleSyncWithQuota(isMovie, isPodcast));
  } else {
    await waitForElement('#interest_sectl, #interest_sect_level');

    addSyncButton(isMovie, false, () => handleSyncWithQuota(isMovie, false));

    const canAutoSync = await checkCanAutoSync();
    if (canAutoSync) {
      setupDoubanAutoSync(isMovie);
    }
  }
})();
