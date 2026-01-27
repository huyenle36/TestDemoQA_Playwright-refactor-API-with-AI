import fs from 'fs';

// Shared test data and helpers for BookStore API tests
const testData = JSON.parse(fs.readFileSync('./testdata/delete.data.json', 'utf-8'));
const { username, password } = testData.credentials;
const bookTitle = testData.bookToDelete;

// Book ISBN mapping (for demoqa.com)
const BOOKS = {
  'Learning JavaScript Design Patterns': '9781449331818',
  'Designing Evolvable Web APIs with ASP.NET': '9781449337711',
  'Git Pocket Guide': '9781449325862',
  // Add more mappings if needed
};

const isbn = BOOKS[bookTitle];


async function login(request) {
  const loginResp = await request.post('/Account/v1/Login', {
    data: { userName: username, password },
  });
  return loginResp;
}


/**
 * Retry login up to maxRetry times if status is 502.
 */
async function loginWithRetry(request, maxRetry = 3, delayMs = 1000) {
  let lastResp;
  for (let i = 0; i < maxRetry; i++) {
    lastResp = await login(request);
    if (lastResp.status() === 200) return lastResp;
    if (lastResp.status() !== 502) break;
    if (i < maxRetry - 1) await new Promise(r => setTimeout(r, delayMs));
  }
  if (lastResp && lastResp.status() === 502) {
    console.error(`[SKIP] Login failed due to server error 502 after ${maxRetry} attempts.`);
    lastResp.skipReason = 'Server error 502';
  }
  throw new Error(`Login failed after ${maxRetry} attempts. Last status: ${lastResp && lastResp.status()}${lastResp && lastResp.skipReason ? ' - ' + lastResp.skipReason : ''}`);
}

export { testData, username, password, bookTitle, BOOKS, isbn, login, loginWithRetry };
