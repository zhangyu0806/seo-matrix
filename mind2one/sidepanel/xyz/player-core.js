// ==================== 小宇宙播放器核心 ====================
// 音频播放、进度控制

// 音频播放器实例（全局共享）
let xyzAudio = null;
let currentEpisode = null;

/**
 * 播放单集
 */
function playXyzEpisode(episode) {
  const playerEl = document.getElementById('xyz-player');
  const emptyEl = document.getElementById('xyz-player-empty');
  const playBtn = document.getElementById('xyz-player-play');

  currentEpisode = episode;

  document.getElementById('xyz-player-cover').src = episode.cover || '';
  document.getElementById('xyz-player-title').textContent = episode.title;
  document.getElementById('xyz-player-podcast').textContent = episode.podcast || '';

  playerEl.classList.remove('hidden');
  emptyEl.classList.add('hidden');

  if (!xyzAudio) {
    xyzAudio = new Audio();
    xyzAudio.addEventListener('timeupdate', updateXyzProgress);
    xyzAudio.addEventListener('loadedmetadata', () => {
      document.getElementById('xyz-player-duration').textContent = formatTime(xyzAudio.duration);
    });
    xyzAudio.addEventListener('ended', () => {
      playBtn.textContent = '▶️';
    });
    xyzAudio.addEventListener('error', (e) => {
      console.error('Audio error:', e);
      showToast('音频加载失败', 'error');
    });
  }

  xyzAudio.src = episode.audioUrl;
  xyzAudio.playbackRate = parseFloat(document.getElementById('xyz-player-speed').value);
  xyzAudio.play().then(() => {
    playBtn.textContent = '⏸️';
  }).catch(err => {
    console.error('Play error:', err);
    showToast('播放失败，请重试', 'error');
  });
}

/**
 * 播放/暂停
 */
function toggleXyzPlay() {
  if (!xyzAudio) return;

  const playBtn = document.getElementById('xyz-player-play');

  if (xyzAudio.paused) {
    xyzAudio.play();
    playBtn.textContent = '⏸️';
  } else {
    xyzAudio.pause();
    playBtn.textContent = '▶️';
  }
}

/**
 * 快进/后退
 */
function xyzSeek(seconds) {
  if (!xyzAudio) return;
  xyzAudio.currentTime = Math.max(0, Math.min(xyzAudio.duration, xyzAudio.currentTime + seconds));
}

/**
 * 更新进度条
 */
function updateXyzProgress() {
  if (!xyzAudio || !xyzAudio.duration) return;

  const current = xyzAudio.currentTime;
  const duration = xyzAudio.duration;
  const percent = (current / duration) * 100;

  document.getElementById('xyz-player-current').textContent = formatTime(current);
  document.getElementById('xyz-player-seek').value = percent;
}

/**
 * 获取当前播放的单集
 */
function getCurrentEpisode() {
  return currentEpisode;
}

/**
 * 获取音频实例
 */
function getXyzAudio() {
  return xyzAudio;
}
