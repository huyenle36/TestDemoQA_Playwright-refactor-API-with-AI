import { test, expect, request as playwrightRequest } from '@playwright/test';
import { test as baseTest } from '../../fixtures/api/base-precondition-fixture';
import booksData from '../../testdata/books.data.json';

// TC_308901_AC3_Replace_with_book_not_in_user_collection (Work item 309483)
// Negative: oldIsbn path param is not currently in user's collection.

const OLD_ISBN_NOT_IN_COLLECTION = booksData['Git Pocket Guide'];
const NEW_ISBN = booksData['Learning JavaScript Design Patterns'];

if (!OLD_ISBN_NOT_IN_COLLECTION || !NEW_ISBN) {
  throw new Error('Required ISBNs for AC3 replace tests are not fully defined in BOOKS map');
}

async function getUserProfile(requestContext, userId, token) {
  const profileResp = await requestContext.get(
    `https://demoqa.com/Account/v1/User/${userId}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  expect(profileResp.status(), 'GET user profile should succeed').toBe(200);
  return profileResp.json();
}



async function deleteBookIfPresent(requestContext, userId, token, isbn) {
  const profileBody = await getUserProfile(requestContext, userId, token);
  const isbns = (profileBody.books || []).map(b => b.isbn);

  if (isbns.includes(isbn)) {
    const resp = await requestContext.delete('https://demoqa.com/BookStore/v1/Book', {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      data: {
        userId,
        isbn,
      },
    });
    expect(
      [204, 400].includes(resp.status()),
      `Delete book ${isbn} should return 204 or 400`
    ).toBeTruthy();
  }
}

function getIsbnList(profileBody) {
  return (profileBody.books || []).map(b => b.isbn);
}

async function ensureOldIsbnNotInCollection(requestContext, userId, token) {
  await deleteBookIfPresent(requestContext, userId, token, OLD_ISBN_NOT_IN_COLLECTION);
}

async function callReplaceForOldIsbnNotInCollection(requestContext, userId, token) {
  const resp = await requestContext.put(
    `https://demoqa.com/BookStore/v1/Books/${OLD_ISBN_NOT_IN_COLLECTION}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      data: {
        userId,
        isbn: NEW_ISBN,
      },
    }
  );

  return resp;
}

// PBI 308901 - AC3: Replace a book not in the user collection

baseTest.describe('[PBI_308901] BookStore API - replace book in user collection', () => {
  baseTest('[PBI_308901][TC_309483] Replace a book not in the user collection', async ({ request, loginToken, userId, addBook, cleanupBooks }) => {
      // STEP 1 - userId and loginToken are provided by fixture
      expect(userId, 'userId should be returned').toBeTruthy();

      // Snapshot current collection for later comparison
      const profileBeforeResp = await request.get(`/Account/v1/User/${userId}`, {
        headers: { Authorization: `Bearer ${loginToken}` },
      });
      expect(profileBeforeResp.status()).toBe(200);
      const profileBeforeBody = await profileBeforeResp.json();
      const isbnsBefore = getIsbnList(profileBeforeBody);

      // Ensure precondition: OLD_ISBN_NOT_IN_COLLECTION is NOT in user collection
      await cleanupBooks(request, userId, loginToken);

      // STEP 2 - Call PUT /BookStore/v1/Books/{oldIsbnNotInCollection}
      const replaceResp = await request.put(`/BookStore/v1/Books/${OLD_ISBN_NOT_IN_COLLECTION}`, {
        headers: {
          Authorization: `Bearer ${loginToken}`,
          'Content-Type': 'application/json',
        },
        data: {
          userId,
          isbn: NEW_ISBN,
        },
      });

      // Expected: HTTP 400 Bad Request
    expect(
      replaceResp.status(),
      'Replace for book not in collection should return 400'
    ).toBe(400);

    // Optional: check error text if available
    let body;
    try {
      body = await replaceResp.json();
    } catch {
      body = undefined;
    }

    if (body && body.message) {
      expect(
        body.message,
        'Error message should indicate book to be replaced is not found in user collection'
      ).toContain('not');
    }

    // STEP 3 - Verify collection is unchanged
    const profileAfterResp = await request.get(`/Account/v1/User/${userId}`, {
      headers: { Authorization: `Bearer ${loginToken}` },
    });
    expect(profileAfterResp.status()).toBe(200);
    const profileAfterBody = await profileAfterResp.json();
    const isbnsAfter = getIsbnList(profileAfterBody);

    const beforeSet = new Set(isbnsBefore);
    const afterSet = new Set(isbnsAfter);

    expect(
      beforeSet.size === afterSet.size &&
        [...beforeSet].every(x => afterSet.has(x)),
      'User collection should remain unchanged when replacing non-existent book'
    ).toBeTruthy();
  });
});
