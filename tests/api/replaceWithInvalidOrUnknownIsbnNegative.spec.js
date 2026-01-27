
import { test, expect, request as playwrightRequest } from '@playwright/test';
import { login } from './bookStoreApiHelper.js';

// TC_308901_AC2_Replace_with_nonexistent_or_invalid_new_ISBN (Work item 309482)
// Negative: newIsbn does not exist in catalog or is invalid format.

import booksData from '../../testdata/books.data.json';
const OLD_ISBN = booksData['Learning JavaScript Design Patterns'];
const NON_EXISTENT_ISBN = '9999999999999';

if (!OLD_ISBN) {
  throw new Error('Required OLD_ISBN for replace-with-invalid tests is not defined in BOOKS map');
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

async function addBook(requestContext, userId, token, isbn) {
  const resp = await requestContext.post('https://demoqa.com/BookStore/v1/Books', {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      userId,
      collectionOfIsbns: [{ isbn }],
    },
  });
  expect(resp.status(), `Add book ${isbn} should return 201`).toBe(201);
}

async function ensureOldIsbnPresent(requestContext, userId, token) {
  const profileBody = await getUserProfile(requestContext, userId, token);
  const isbns = (profileBody.books || []).map(b => b.isbn);

  const hadOldIsbnInitially = isbns.includes(OLD_ISBN);

  if (!hadOldIsbnInitially) {
    await addBook(requestContext, userId, token, OLD_ISBN);
  }

  // Return the state after ensuring OLD_ISBN is present as the logical baseline
  const profileAfter = await getUserProfile(requestContext, userId, token);
  const baselineIsbns = getIsbnList(profileAfter);

  return { hadOldIsbnInitially, baselineIsbns };
}

function getIsbnList(profileBody) {
  return (profileBody.books || []).map(b => b.isbn);
}

async function callReplaceBookApiWithInvalidIsbn(requestContext, userId, token) {
  const resp = await requestContext.put(
    `https://demoqa.com/BookStore/v1/Books/${OLD_ISBN}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      data: {
        userId,
        isbn: NON_EXISTENT_ISBN,
      },
    }
  );

  return resp;
}

// PBI 308901 - AC2: Replace with an invalid or unknown new ISBN

test.describe('[PBI_308901] BookStore API - replace book in user collection', () => {
  test('[PBI_308901][TC_309482] Replace with nonexistent or invalid new ISBN', async () => {
    const requestContext = await playwrightRequest.newContext();

    // STEP 1 - Login and get token/userId
    const loginResp = await login(requestContext);
    expect(loginResp.status(), 'Login should succeed for existing user').toBe(200);
    const { token, userId } = await loginResp.json();
    expect(userId, 'userId should be returned').toBeTruthy();

    // Ensure precondition: OLD_ISBN is in the user collection
    const { hadOldIsbnInitially, baselineIsbns } = await ensureOldIsbnPresent(
      requestContext,
      userId,
      token
    );

    // STEP 2 - Call PUT /BookStore/v1/Books/{oldIsbn} with invalid/nonexistent newIsbn
    const replaceResp = await callReplaceBookApiWithInvalidIsbn(requestContext, userId, token);

    // Expected: HTTP 4xx (e.g., 400)
    expect(
      replaceResp.status(),
      'Replace with invalid or unknown ISBN should return 4xx'
    ).toBeGreaterThanOrEqual(400);

    const status = replaceResp.status();
    if (status < 500) {
      // For application-level errors, the API should return a JSON error body
      let body;
      try {
        body = await replaceResp.json();
      } catch {
        body = undefined;
      }

      if (body && body.message) {
        expect(
          body.message,
          'Error message should indicate ISBN is invalid or not available'
        ).toContain('ISBN');
      }
    }

    // STEP 3 - Verify user collection is unchanged
    const profileAfterBody = await getUserProfile(requestContext, userId, token);
    const isbnsAfter = getIsbnList(profileAfterBody);

    // OLD_ISBN must still be present
    expect(isbnsAfter.includes(OLD_ISBN), 'oldIsbn should still be in collection').toBeTruthy();

    // The invalid/nonexistent ISBN should not be present
    expect(
      isbnsAfter.includes(NON_EXISTENT_ISBN),
      'nonexistent/invalid ISBN must not be added to collection'
    ).toBeFalsy();

    // Optionally, ensure no change in ISBN set compared to baseline after precondition
    const initialSet = new Set(baselineIsbns);
    const afterSet = new Set(isbnsAfter);
    expect(
      initialSet.size === afterSet.size &&
        [...initialSet].every(x => afterSet.has(x)),
      'User collection should remain logically unchanged'
    ).toBeTruthy();

    await requestContext.dispose();
  });
});
