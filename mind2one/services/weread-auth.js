// WeRead authentication helpers
// Extracted from services/weread-api.js

async function checkWeReadLoginStatus() {
  try {
    try {
      const tabs = await chrome.tabs.query({ url: 'https://weread.qq.com/*' });

      if (tabs.length > 0) {
        const results = await chrome.scripting.executeScript({
          target: { tabId: tabs[0].id },
          func: () => {
            try {
              const avatarEl = document.querySelector('.wr_avatar img, .readerTopBar_avatar img, [class*="avatar"] img, .navBar_avatar img');
              const nameEl = document.querySelector('.wr_name, .readerTopBar_name, [class*="userName"], .navBar_name');
              const userInfo = window.__USER_INFO__ || window.userInfo;

              if (avatarEl || nameEl || userInfo) {
                return {
                  vid: userInfo?.vid || '',
                  name: nameEl?.textContent?.trim() || userInfo?.name || '微信读书用户',
                  avatar: avatarEl?.src || userInfo?.avatar || ''
                };
              }

              const loginBtn = document.querySelector('.navBar_link_Login, [class*="login"]');
              if (loginBtn) {
                return null;
              }

              const cookies = document.cookie.split(';').reduce((acc, c) => {
                const [key, val] = c.trim().split('=');
                if (key) acc[key] = val;
                return acc;
              }, {});

              if (cookies.wr_vid || cookies.wr_skey) {
                return {
                  vid: cookies.wr_vid || '',
                  name: cookies.wr_name ? decodeURIComponent(cookies.wr_name) : '微信读书用户',
                  avatar: cookies.wr_avatar ? decodeURIComponent(cookies.wr_avatar) : ''
                };
              }

              return null;
            } catch (e) {
              console.error('Script error:', e);
              return null;
            }
          }
        });

        if (results && results[0] && results[0].result) {
          console.log('Got WeRead user from tab:', results[0].result);
          return results[0].result;
        }
      }
    } catch (scriptError) {
      console.log('Script execution failed:', scriptError.message);
    }

    const cookies = await chrome.cookies.getAll({ domain: '.weread.qq.com' });
    const cookies2 = await chrome.cookies.getAll({ domain: 'weread.qq.com' });
    const allCookies = [...cookies, ...cookies2];

    const wrVid = allCookies.find(c => c.name === 'wr_vid');
    const wrSkey = allCookies.find(c => c.name === 'wr_skey');
    const wrName = allCookies.find(c => c.name === 'wr_name');
    const wrAvatar = allCookies.find(c => c.name === 'wr_avatar');

    if (wrVid?.value || wrSkey?.value) {
      return {
        vid: wrVid?.value || '',
        name: wrName?.value ? decodeURIComponent(wrName.value) : '微信读书用户',
        avatar: wrAvatar?.value ? decodeURIComponent(wrAvatar.value) : ''
      };
    }

    console.log('No WeRead login info found');
    return null;
  } catch (error) {
    console.error('Check WeRead login error:', error);
    return null;
  }
}

async function logoutWeRead() {
  try {
    const cookies = await chrome.cookies.getAll({ domain: '.weread.qq.com' });

    for (const cookie of cookies) {
      await chrome.cookies.remove({
        url: `https://weread.qq.com${cookie.path}`,
        name: cookie.name
      });
    }

    console.log('WeRead logout success, removed', cookies.length, 'cookies');
  } catch (error) {
    console.error('WeRead logout error:', error);
    throw error;
  }
}
