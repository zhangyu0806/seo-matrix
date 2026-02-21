// WeRead search and bookId encoding helpers
// Extracted from services/weread-api.js

function encodeWeReadBookId(bookId) {
  const md5Hash = md5(bookId);
  let result = md5Hash.substr(0, 3);

  let transformedParts;
  if (/^\d+$/.test(bookId)) {
    const parts = [];
    for (let i = 0; i < bookId.length; i += 9) {
      const chunk = bookId.slice(i, Math.min(i + 9, bookId.length));
      parts.push(parseInt(chunk, 10).toString(16));
    }
    transformedParts = ['3', parts];
  } else {
    let hexStr = '';
    for (let i = 0; i < bookId.length; i++) {
      hexStr += bookId.charCodeAt(i).toString(16);
    }
    transformedParts = ['4', [hexStr]];
  }

  result += transformedParts[0];
  result += '2' + md5Hash.substr(md5Hash.length - 2, 2);

  for (let j = 0; j < transformedParts[1].length; j++) {
    let lenHex = transformedParts[1][j].length.toString(16);
    if (lenHex.length === 1) lenHex = '0' + lenHex;
    result += lenHex + transformedParts[1][j];
    if (j < transformedParts[1].length - 1) result += 'g';
  }

  if (result.length < 20) {
    result += md5Hash.substr(0, 20 - result.length);
  }

  result += md5(result).substr(0, 3);

  return result;
}

async function getWeReadBookUrl(bookId, bookTitle) {
  try {
    const encodedId = encodeWeReadBookId(String(bookId));
    return `https://weread.qq.com/web/reader/${encodedId}`;
  } catch (error) {
    console.log('Get book URL error:', error.message);
    return null;
  }
}

async function searchWeReadBooks(keyword) {
  const searchUrl = `https://weread.qq.com/web/search/global?keyword=${encodeURIComponent(keyword)}`;

  try {
    const response = await fetch(searchUrl, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    console.log('WeRead search results count:', data.books?.length || 0);

    const books = data.books || [];

    const results = [];
    for (const item of books) {
      const book = item.bookInfo;
      const bookId = book.bookId;

      let bookUrl = await getWeReadBookUrl(bookId, book.title);

      if (!bookUrl) {
        bookUrl = `https://weread.qq.com/web/search/books?keyword=${encodeURIComponent(book.title)}`;
      }

      console.log('Book:', book.title, 'bookId:', bookId, 'url:', bookUrl);

      results.push({
        bookId: bookId,
        title: book.title,
        author: book.author || '',
        cover: book.cover || '',
        url: bookUrl
      });
    }

    return results;
  } catch (error) {
    console.error('WeRead search books error:', error);
    throw error;
  }
}

async function searchWeReadBook(title, author) {
  const searchUrl = `https://weread.qq.com/web/search/global?keyword=${encodeURIComponent(title)}`;

  try {
    const response = await fetch(searchUrl, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });

    if (!response.ok) {
      console.log('WeRead search failed:', response.status);
      return null;
    }

    const data = await response.json();
    const books = data.books || [];

    console.log('WeRead search results:', books.length);

    for (const item of books) {
      const book = item.bookInfo;
      if (book && book.title) {
        const titleMatch = book.title.includes(title) || title.includes(book.title) ||
                          book.title.replace(/\s/g, '') === title.replace(/\s/g, '');

        if (titleMatch) {
          if (!author || !book.author ||
              book.author.includes(author) || author.includes(book.author)) {
            let bookUrl = await getWeReadBookUrl(book.bookId, book.title);
            if (!bookUrl) {
              bookUrl = `https://weread.qq.com/web/search/books?keyword=${encodeURIComponent(book.title)}`;
            }
            console.log('Found WeRead book:', bookUrl);
            return bookUrl;
          }
        }
      }
    }

    console.log('No matching book found in WeRead');
    return null;
  } catch (error) {
    console.error('WeRead search error:', error);
    return null;
  }
}
