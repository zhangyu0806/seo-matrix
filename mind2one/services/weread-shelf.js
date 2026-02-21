// WeRead shelf (bookshelf) retrieval
// Extracted from services/weread-api.js

async function getWeReadShelf() {
  try {
    console.log('【Step 1】开始查询微信读书标签页...');
    const tabs = await chrome.tabs.query({ url: 'https://weread.qq.com/*' });
    console.log('【Step 2】找到标签页数量:', tabs.length);

    if (tabs.length === 0) {
      console.error('【Error】没有找到微信读书标签页');
      throw new Error('请先打开微信读书网页版');
    }

    console.log('【Step 3】准备注入脚本到标签页:', tabs[0].id);

    const results = await chrome.scripting.executeScript({
      target: { tabId: tabs[0].id },
      func: async () => {
        console.log('========== 脚本注入成功! ==========');
        try {
          console.log('开始获取书架...');

          const collectAllBooks = async () => {
            const allBooks = [];

            try {
              const shelfRes = await fetch('/web/shelf/sync?v=2', {
                credentials: 'include'
              });

              if (shelfRes.ok) {
                const shelfData = await shelfRes.json();
                console.log('========== 书架API完整返回 ==========');
                console.log('所有字段:', Object.keys(shelfData || {}));
                console.log('完整数据:', shelfData);
                console.log('books字段类型:', Array.isArray(shelfData.books));
                console.log('books数量:', shelfData.books?.length || 0);
                console.log('books前3本:', shelfData.books?.slice(0, 3));

                if (Array.isArray(shelfData.books)) {
                  console.log('主书架书籍数:', shelfData.books.length);
                  shelfData.books.forEach(book => {
                    const bookId = book.bookId || book.book_id;
                    console.log('处理书籍:', book.title, 'bookId:', bookId, '完整对象:', book);
                    if (bookId) {
                      allBooks.push({
                        bookId: bookId,
                        title: book.title || book.bookInfo?.title || '未知',
                        author: book.author || book.bookInfo?.author || '',
                        cover: book.cover || book.bookInfo?.cover || ''
                      });
                    }
                  });
                }

                if (shelfData.bookProgress) {
                  const progressBooks = Object.values(shelfData.bookProgress);
                  console.log('阅读进度书籍数:', progressBooks.length);
                  progressBooks.forEach(pb => {
                    const bookId = pb.bookId || pb.book_id;
                    if (bookId && !allBooks.find(b => b.bookId === bookId)) {
                      allBooks.push({
                        bookId: bookId,
                        title: pb.title || pb.bookInfo?.title || '未知',
                        author: pb.author || pb.bookInfo?.author || '',
                        cover: pb.cover || pb.bookInfo?.cover || ''
                      });
                    }
                  });
                }

                if (Array.isArray(shelfData.archive)) {
                  console.log('归档书籍数:', shelfData.archive.length);
                  shelfData.archive.forEach(ab => {
                    const bookId = ab.bookId || ab.book_id;
                    if (bookId && !allBooks.find(b => b.bookId === bookId)) {
                      allBooks.push({
                        bookId: bookId,
                        title: ab.title || ab.bookInfo?.title || '未知',
                        author: ab.author || ab.bookInfo?.author || '',
                        cover: ab.cover || ab.bookInfo?.cover || ''
                      });
                    }
                  });
                }
              }
            } catch (e) {
              console.log('获取主书架失败:', e.message);
            }

            try {
              let offset = 0;
              const limit = 100;
              let hasMore = true;
              let pageCount = 0;
              const maxPages = 100;

              while (hasMore && pageCount < maxPages) {
                pageCount++;
                const booksRes = await fetch(`/api/v3/user/books?offset=${offset}&limit=${limit}`, {
                  credentials: 'include'
                });

                if (booksRes.ok) {
                  const booksData = await booksRes.json();
                  const books = Array.isArray(booksData.data) ? booksData.data : [];

                  if (books.length === 0) {
                    hasMore = false;
                  } else {
                    console.log(`获取书籍列表 ${offset}-${offset + books.length}`);
                    books.forEach(book => {
                      const bookId = book.bookId || book.book_id;
                      if (bookId && !allBooks.find(b => b.bookId === bookId)) {
                        allBooks.push({
                          bookId: bookId,
                          title: book.title || book.bookInfo?.title || '未知',
                          author: book.author || book.bookInfo?.author || '',
                          cover: book.cover || book.bookInfo?.cover || ''
                        });
                      }
                    });

                    offset += books.length;
                    if (books.length < limit) {
                      hasMore = false;
                    }
                  }
                } else {
                  hasMore = false;
                }

                await new Promise(r => setTimeout(r, 50));
              }

              if (pageCount >= maxPages) {
                console.warn('书籍列表分页达到最大限制:', maxPages);
              }
            } catch (e) {
              console.log('获取书籍列表失败:', e.message);
            }

            console.log('总共收集书籍数:', allBooks.length);
            return allBooks;
          };

          const allBooks = await collectAllBooks();
          console.log('collectAllBooks 完成,获取到书籍:', allBooks.length);

          if (allBooks.length === 0) {
            console.log('没有找到任何书籍');
            return [];
          }

          console.log('开始扫描笔记...');
          const booksWithNotes = [];
          const batchSize = 20;

          for (let i = 0; i < allBooks.length; i += batchSize) {
            const batch = allBooks.slice(i, i + batchSize);
            console.log(`⚡ 检查进度: ${i}/${allBooks.length} (${Math.round(i / allBooks.length * 100)}%)`);

            const results = await Promise.allSettled(batch.map(async (book) => {
              const maxRetries = 2;
              let noteCount = 0;

              for (let attempt = 0; attempt < maxRetries; attempt++) {
                try {
                  let bookmarkCount = 0;
                  let reviewCount = 0;

                  try {
                    const bookmarksRes = await fetch(`/web/book/bookmarklist?bookId=${book.bookId}&syncKey=0`, {
                      credentials: 'include'
                    });
                    if (bookmarksRes.ok) {
                      const bookmarksData = await bookmarksRes.json();
                      bookmarkCount = (bookmarksData.updated || []).length;
                    }
                  } catch (e) {
                    console.log(`[${book.title}] 获取划线失败:`, e.message);
                  }

                  try {
                    const reviewsRes = await fetch(`/web/review/list?bookId=${book.bookId}&listType=11&mine=1&syncKey=0&count=100`, {
                      credentials: 'include'
                    });
                    if (reviewsRes.ok) {
                      const reviewsData = await reviewsRes.json();
                      reviewCount = (reviewsData.reviews || []).length;
                    }
                  } catch (e) {
                    console.log(`[${book.title}] 获取笔记失败:`, e.message);
                  }

                  noteCount = bookmarkCount + reviewCount;

                  if (noteCount > 0) {
                    console.log(`✓ [${book.title}]: ${noteCount} 条 (划线: ${bookmarkCount}, 笔记: ${reviewCount})`);
                  }

                  break;
                } catch (e) {
                  console.error(`[${book.title}] 检查笔记出错 (尝试 ${attempt + 1}/${maxRetries}):`, e);
                  if (attempt === maxRetries - 1) {
                    return null;
                  }
                  // 指数退避：500ms, 1000ms, 2000ms...
                  await new Promise(r => setTimeout(r, Math.pow(2, attempt) * 500));
                }
              }

              return noteCount > 0 ? { ...book, noteCount } : null;
            }));

            // 处理 Promise.allSettled 结果
            for (const result of results) {
              if (result.status === 'fulfilled' && result.value) {
                booksWithNotes.push(result.value);
              } else if (result.status === 'rejected') {
                console.warn('批量检查笔记失败:', result.reason);
              }
            }

            await new Promise(r => setTimeout(r, 100));
          }

          booksWithNotes.sort((a, b) => b.noteCount - a.noteCount);
          console.log('========== 扫描完成 ==========');
          console.log('有笔记的书籍:', booksWithNotes.length);
          console.log('笔记数量分布:', booksWithNotes.map(b => `${b.title}: ${b.noteCount}`).slice(0, 10).join(', '));

          return booksWithNotes;
        } catch (e) {
          console.error('获取书架错误:', e);
          return { error: e.message, stack: e.stack };
        }
      }
    });

    console.log('【Step 4】脚本注入完成,结果数量:', results.length);
    if (results && results[0]) {
      const result = results[0].result;
      if (result && result.error) {
        console.error('【Error】脚本执行出错:', result.error);
        throw new Error(result.error);
      }
      if (Array.isArray(result)) {
        console.log('【Step 5】返回书籍列表,数量:', result.length);
        return result;
      }
      console.error('【Error】返回数据格式错误:', result);
    } else {
      console.error('【Error】没有返回结果');
    }

    throw new Error('获取书架失败');
  } catch (error) {
    console.error('Get WeRead shelf error:', error);
    throw error;
  }
}
