// ==================== 小宇宙播客功能入口 ====================
// 整合所有子模块，提供初始化函数

/**
 * 初始化小宇宙播放器
 * 绑定所有 DOM 事件
 */
function initXyzPlayer() {
  const searchBtn = document.getElementById('xyz-search-btn');
  if (searchBtn) searchBtn.addEventListener('click', xyzSearchPodcast);

  const searchInput = document.getElementById('xyz-search-input');
  if (searchInput) {
    searchInput.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') xyzSearchPodcast();
    });
  }

  const playBtn = document.getElementById('xyz-player-play');
  if (playBtn) playBtn.addEventListener('click', toggleXyzPlay);

  const backwardBtn = document.getElementById('xyz-player-backward');
  if (backwardBtn) backwardBtn.addEventListener('click', function() { xyzSeek(-15); });

  const forwardBtn = document.getElementById('xyz-player-forward');
  if (forwardBtn) forwardBtn.addEventListener('click', function() { xyzSeek(15); });

  const speedSelect = document.getElementById('xyz-player-speed');
  if (speedSelect) {
    speedSelect.addEventListener('change', function() {
      const audio = getXyzAudio();
      if (audio) audio.playbackRate = parseFloat(this.value);
    });
  }

  const seekBar = document.getElementById('xyz-player-seek');
  if (seekBar) {
    seekBar.addEventListener('input', function() {
      const audio = getXyzAudio();
      if (audio && audio.duration) {
        audio.currentTime = (this.value / 100) * audio.duration;
      }
    });
  }

  const syncBtn = document.getElementById('xyz-sync-notion');
  if (syncBtn) syncBtn.addEventListener('click', syncXyzToNotion);

  console.log('[XYZ Player] 初始化完成');
}

// 兼容旧的函数名
function xyzSearch() {
  return xyzSearchPodcast();
}
