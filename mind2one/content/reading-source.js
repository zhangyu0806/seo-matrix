// Reading source search helpers (WeRead, Dedao)

async function searchReadingSource(title, author) {
  // WeRead first
  try {
    const wereadUrl = await searchWeReadWithAuth(title, author);
    if (wereadUrl) {
      return { url: wereadUrl, source: '微信读书' };
    }
  } catch (e) {
    console.warn('WeRead search failed:', e);
  }
  
  // Dedao second
  try {
    const dedaoUrl = await searchDedao(title, author);
    if (dedaoUrl) {
      return { url: dedaoUrl, source: '得到' };
    }
  } catch (e) {
    console.warn('Dedao search failed:', e);
  }
  
  return { url: null, source: '纸质书' };
}

async function searchWeReadWithAuth(title, author) {
  const response = await safeSendMessage({
    type: 'WEREAD_SEARCH',
    data: { title, author }
  });
  
  if (response.success && response.data) {
    return response.data;
  }
  
  return null;
}

async function searchDedao(title, author) {
  // Dedao has no public API
  return null;
}
