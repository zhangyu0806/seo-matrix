// WeRead book notes retrieval
// Extracted from services/weread-api.js

async function getWeReadBookNotes(bookId) {
  try {
    const tabs = await chrome.tabs.query({ url: 'https://weread.qq.com/*' });

    if (tabs.length === 0) {
      throw new Error('请先打开微信读书网页版');
    }

    const results = await chrome.scripting.executeScript({
      target: { tabId: tabs[0].id },
      func: async (bookId) => {
        try {
          console.log(`开始获取书籍 ${bookId} 的笔记...`);

          const chapterMap = {};
          const chapterList = []; // 保存章节顺序列表
          try {
            const chaptersRes = await fetch('/web/book/chapterInfos', {
              method: 'POST',
              credentials: 'include',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ bookIds: [bookId] })
            });
            const chaptersData = await chaptersRes.json();

            if (chaptersData.data && chaptersData.data[0]) {
              const chapters = chaptersData.data[0].updated || [];
              chapters.forEach((chapter, idx) => {
                chapterMap[chapter.chapterUid] = {
                  title: chapter.title,
                  chapterIdx: idx,
                  level: chapter.level || 1 // 微信读书可能返回 level
                };
                chapterList.push({
                  chapterUid: chapter.chapterUid,
                  title: chapter.title,
                  chapterIdx: idx,
                  level: chapter.level || 1
                });
              });
              console.log('获取到章节数量:', Object.keys(chapterMap).length);
            }
          } catch (e) {
            console.log('获取章节信息失败:', e.message);
          }

          const notes = [];

          let bookmarkSyncKey = 0;
          let bookmarkCount = 0;
          const maxBookmarkPages = 10;

          for (let page = 0; page < maxBookmarkPages; page++) {
            try {
              const bookmarksRes = await fetch(`/web/book/bookmarklist?bookId=${bookId}&syncKey=${bookmarkSyncKey}`, {
                credentials: 'include'
              });

              if (!bookmarksRes.ok) {
                console.log('获取划线失败:', bookmarksRes.status);
                break;
              }

              const bookmarksData = await bookmarksRes.json();
              console.log(`[DEBUG] 划线响应: totalCount=${bookmarksData.totalCount}, updated长度=${(bookmarksData.updated || []).length}`);

              const newBookmarks = bookmarksData.updated || [];
              bookmarkCount += newBookmarks.length;

              console.log(`划线第${page + 1}页: ${newBookmarks.length} 条`);

              for (const bookmark of newBookmarks) {
                const chapterInfo = chapterMap[bookmark.chapterUid] || { title: '未知章节', chapterIdx: 9999, level: 1 };
                notes.push({
                  type: '划线',
                  content: bookmark.markText || '',
                  chapter: chapterInfo.title,
                  chapterUid: bookmark.chapterUid,
                  chapterIdx: chapterInfo.chapterIdx,
                  chapterLevel: chapterInfo.level,
                  createTime: bookmark.createTime * 1000,
                  bookmarkId: bookmark.bookmarkId
                });
              }

              bookmarkSyncKey = bookmarksData.synckey || bookmarksData.syncKey || 0;
              if (!bookmarkSyncKey || newBookmarks.length === 0) {
                // 如果有 totalCount 但没有 updated，可能是 API 行为异常
                if (page === 0 && bookmarksData.totalCount > 0 && newBookmarks.length === 0) {
                   console.warn('[WARN] 有划线总数但没有返回数据，可能需要检查 API');
                }
                break;
              }

              await new Promise(r => setTimeout(r, 100));
            } catch (e) {
              console.log('获取划线页失败:', e.message);
              break;
            }
          }

          console.log(`共获取划线: ${bookmarkCount} 条`);

          let reviewSyncKey = 0;
          let reviewCount = 0;
          const maxReviewPages = 10;
          const countPerRequest = 500;

          for (let page = 0; page < maxReviewPages; page++) {
            try {
              const reviewsRes = await fetch(`/web/review/list?bookId=${bookId}&listType=11&mine=1&syncKey=${reviewSyncKey}&count=${countPerRequest}`, {
                credentials: 'include'
              });

              if (!reviewsRes.ok) {
                console.log('获取笔记失败:', reviewsRes.status);
                break;
              }

              const reviewsData = await reviewsRes.json();
              console.log(`[DEBUG] 笔记响应: totalCount=${reviewsData.totalCount}, reviews长度=${(reviewsData.reviews || []).length}`);

              const newReviews = reviewsData.reviews || [];
              reviewCount += newReviews.length;

              console.log(`笔记第${page + 1}页: ${newReviews.length} 条`);

              for (const reviewItem of newReviews) {
                const r = reviewItem.review;
                const chapterInfo = chapterMap[r.chapterUid] || { title: '未知章节', chapterIdx: 9999, level: 1 };
                notes.push({
                  type: '笔记',
                  content: r.content || '',
                  chapter: chapterInfo.title,
                  chapterUid: r.chapterUid,
                  chapterIdx: chapterInfo.chapterIdx,
                  chapterLevel: chapterInfo.level,
                  createTime: r.createTime * 1000,
                  abstract: r.abstract || '',
                  reviewId: r.reviewId
                });
              }

              reviewSyncKey = reviewsData.syncKey || 0;
              if (!reviewSyncKey || newReviews.length < countPerRequest) {
                break;
              }

              await new Promise(r => setTimeout(r, 100));
            } catch (e) {
              console.log('获取笔记页失败:', e.message);
              break;
            }
          }

          console.log(`共获取笔记: ${reviewCount} 条`);
          console.log(`总计: ${notes.length} 条`);

          notes.sort((a, b) => a.createTime - b.createTime);

          return notes;
        } catch (e) {
          console.error('获取笔记错误:', e);
          return { error: e.message, stack: e.stack };
        }
      },
      args: [bookId]
    });

    if (results && results[0]) {
      const result = results[0].result;
      if (result && result.error) {
        throw new Error(result.error);
      }
      if (Array.isArray(result)) {
        return result;
      }
    }

    throw new Error('获取笔记失败');
  } catch (error) {
    console.error('Get WeRead notes error:', error);
    throw error;
  }
}
