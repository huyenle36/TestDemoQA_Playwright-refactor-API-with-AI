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
  const loginResp = await request.post('https://demoqa.com/Account/v1/Login', {
    data: { userName: username, password },
  });

  return loginResp;
}

export { testData, username, password, bookTitle, BOOKS, isbn, login };
