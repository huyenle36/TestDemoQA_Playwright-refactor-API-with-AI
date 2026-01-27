import { expect } from '@playwright/test';
import { test } from '../../fixtures/api/base-precondition-fixture';

// TC_308901_AC1_Replace_existing_book_with_valid_new_ISBN (Work item 309479)
// Preconditions (from ADO):
// - A valid user exists with a known userId.
// - User is authenticated and has a valid Bearer token.
// - User’s collection contains oldIsbn.
// - newIsbn exists in the global BookStore catalog.
// - newIsbn is not currently in the user’s collection.

import booksData from '../../testdata/books.data.json';
const OLD_ISBN = booksData['Learning JavaScript Design Patterns'];
const NEW_ISBN = booksData['Designing Evolvable Web APIs with ASP.NET'];

if (!OLD_ISBN || !NEW_ISBN) {
  throw new Error('Required ISBNs for replace-book tests are not defined in BOOKS map');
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



function getIsbnList(profileBody) {
  return (profileBody.books || []).map(b => b.isbn);
}

async function ensurePreconditions(requestContext, userId, token) {
  const initialProfileBody = await getUserProfile(requestContext, userId, token);
  const initialIsbns = getIsbnList(initialProfileBody);

  const hadOldIsbnInitially = initialIsbns.includes(OLD_ISBN);
  const hadNewIsbnInitially = initialIsbns.includes(NEW_ISBN);

  // Ensure newIsbn is NOT in the collection
  if (hadNewIsbnInitially) {
    await deleteBook(requestContext, userId, token, NEW_ISBN);
  }

  // Ensure oldIsbn IS in the collection
  if (!hadOldIsbnInitially) {
    await addBook(requestContext, userId, token, OLD_ISBN);
  }

  return { hadOldIsbnInitially, hadNewIsbnInitially };
}

async function cleanup(requestContext, userId, token, hadOldIsbnInitially, hadNewIsbnInitially) {
  const currentProfileBody = await getUserProfile(requestContext, userId, token);
  const currentIsbns = getIsbnList(currentProfileBody);

  const hasOldNow = currentIsbns.includes(OLD_ISBN);
  const hasNewNow = currentIsbns.includes(NEW_ISBN);

  // Restore OLD_ISBN presence to initial state
  if (hadOldIsbnInitially && !hasOldNow) {
    await addBook(requestContext, userId, token, OLD_ISBN);
  } else if (!hadOldIsbnInitially && hasOldNow) {
    await deleteBook(requestContext, userId, token, OLD_ISBN);
  }

  // Restore NEW_ISBN presence to initial state
  if (hadNewIsbnInitially && !hasNewNow) {
    await addBook(requestContext, userId, token, NEW_ISBN);
  } else if (!hadNewIsbnInitially && hasNewNow) {
    await deleteBook(requestContext, userId, token, NEW_ISBN);
  }
}

async function callReplaceBookApi(requestContext, userId, token) {
  const resp = await requestContext.put(
    `https://demoqa.com/BookStore/v1/Books/${OLD_ISBN}`,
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

// PBI 308901 - AC1: Replace an existing book with a valid new ISBN

test.describe('[PBI_308901] BookStore API - replace book in user collection', () => {
  test('[PBI_308901][TC_309479] Replace existing book with valid new ISBN', async ({ request, loginToken, userId, addBook, cleanupBooks }) => {
    // Ensure preconditions on user collection
    // 1. Remove NEW_ISBN if present
    let profileResp = await request.get(`/Account/v1/User/${userId}`, {
      headers: { Authorization: `Bearer ${loginToken}` },
    });
    let profile = await profileResp.json();
    let isbns = getIsbnList(profile);
    if (isbns.includes(NEW_ISBN)) {
      await request.delete('/BookStore/v1/Book', {
        headers: { Authorization: `Bearer ${loginToken}`, 'Content-Type': 'application/json' },
        data: { userId, isbn: NEW_ISBN },
      });
    }
    // 2. Add OLD_ISBN if not present
    profileResp = await request.get(`/Account/v1/User/${userId}`, {
      headers: { Authorization: `Bearer ${loginToken}` },
    });
    profile = await profileResp.json();
    isbns = getIsbnList(profile);
    if (!isbns.includes(OLD_ISBN)) {
      await addBook(request, userId, loginToken, OLD_ISBN);
    }

    // STEP 2 - Call PUT /BookStore/v1/Books/{oldIsbn} with newIsbn in body
    const replaceResp = await request.put(`/BookStore/v1/Books/${OLD_ISBN}`, {
      headers: {
        Authorization: `Bearer ${loginToken}`,
        'Content-Type': 'application/json',
      },
      data: {
        userId,
        isbn: NEW_ISBN,
      },
    });

    // Expected: HTTP 200 OK
    expect(
      replaceResp.status(),
      'Replace book should return 200 OK for valid oldIsbn and newIsbn'
    ).toBe(200);

    const replaceBody = await replaceResp.json();
    expect(replaceBody, 'Response body should be defined').toBeTruthy();

    // STEP 3 - Verify updated collection via GET profile
    const updatedProfileResp = await request.get(`/Account/v1/User/${userId}`, {
      headers: { Authorization: `Bearer ${loginToken}` },
    });
    const updatedProfileBody = await updatedProfileResp.json();
    const updatedIsbns = getIsbnList(updatedProfileBody);

    const occurrencesOld = updatedIsbns.filter(x => x === OLD_ISBN).length;
    const occurrencesNew = updatedIsbns.filter(x => x === NEW_ISBN).length;

    // AC expectations:
    // - oldIsbn is removed
    expect(occurrencesOld, 'oldIsbn should no longer be in collection').toBe(0);

    // - newIsbn appears at least once (and normally exactly once)
    expect(
      occurrencesNew,
      'newIsbn should be present in collection at least once'
    ).toBeGreaterThan(0);

    // Cleanup: remove both books
    await request.delete('/BookStore/v1/Book', {
      headers: { Authorization: `Bearer ${loginToken}`, 'Content-Type': 'application/json' },
      data: { userId, isbn: OLD_ISBN },
    });
    await request.delete('/BookStore/v1/Book', {
      headers: { Authorization: `Bearer ${loginToken}`, 'Content-Type': 'application/json' },
      data: { userId, isbn: NEW_ISBN },
    });
  });
});
