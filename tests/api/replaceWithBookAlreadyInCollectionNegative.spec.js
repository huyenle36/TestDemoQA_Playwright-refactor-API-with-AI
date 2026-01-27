import { expect } from '@playwright/test';
import { test } from '../../fixtures/api/base-precondition-fixture';
import booksData from '../../testdata/books.data.json';

// TC_308901_AC4_Replace_with_book_already_in_user_collection (Work item 309484)
// Negative: both oldIsbn and newIsbn are already in user's collection.

const OLD_ISBN = booksData['Learning JavaScript Design Patterns'];
const EXISTING_ISBN_IN_COLLECTION = booksData['Designing Evolvable Web APIs with ASP.NET'];

if (!OLD_ISBN || !EXISTING_ISBN_IN_COLLECTION) {
  throw new Error('Required ISBNs for AC4 replace tests are not fully defined in BOOKS map');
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

async function ensureBothBooksPresent(requestContext, userId, token) {
  const profileBody = await getUserProfile(requestContext, userId, token);
  const isbns = getIsbnList(profileBody);

  const hadOldInitially = isbns.includes(OLD_ISBN);
  const hadExistingInitially = isbns.includes(EXISTING_ISBN_IN_COLLECTION);

  if (!hadOldInitially) {
    await addBook(requestContext, userId, token, OLD_ISBN);
  }
  if (!hadExistingInitially) {
    await addBook(requestContext, userId, token, EXISTING_ISBN_IN_COLLECTION);
  }

  const profileAfter = await getUserProfile(requestContext, userId, token);
  const isbnsAfter = getIsbnList(profileAfter);

  return {
    hadOldInitially,
    hadExistingInitially,
    isbnsBefore: isbnsAfter,
  };
}

async function callReplaceWithExistingBook(requestContext, userId, token) {
  const resp = await requestContext.put(
    `https://demoqa.com/BookStore/v1/Books/${OLD_ISBN}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      data: {
        userId,
        isbn: EXISTING_ISBN_IN_COLLECTION,
      },
    }
  );

  return resp;
}

// PBI 308901 - AC4: Replace with a book already in the user collection

test.describe('[PBI_308901] BookStore API - replace book in user collection', () => {
  test('[PBI_308901][TC_309484] Replace with book already in user collection', async ({ request, loginToken, userId, addBook }) => {
    // Ensure precondition: both OLD_ISBN and EXISTING_ISBN_IN_COLLECTION are in collection
    let profileResp = await request.get(`/Account/v1/User/${userId}`, {
      headers: { Authorization: `Bearer ${loginToken}` },
    });
    let profile = await profileResp.json();
    let isbns = getIsbnList(profile);
    if (!isbns.includes(OLD_ISBN)) {
      await addBook(request, userId, loginToken, OLD_ISBN);
    }
    if (!isbns.includes(EXISTING_ISBN_IN_COLLECTION)) {
      await addBook(request, userId, loginToken, EXISTING_ISBN_IN_COLLECTION);
    }
    // Refresh profile
    profileResp = await request.get(`/Account/v1/User/${userId}`, {
      headers: { Authorization: `Bearer ${loginToken}` },
    });
    profile = await profileResp.json();
    isbns = getIsbnList(profile);
    const isbnsBefore = [...isbns];

    // STEP 2 - Call PUT /BookStore/v1/Books/{oldIsbn} with isbn: existingIsbnInCollection
    const replaceResp = await request.put(`/BookStore/v1/Books/${OLD_ISBN}`, {
      headers: {
        Authorization: `Bearer ${loginToken}`,
        'Content-Type': 'application/json',
      },
      data: {
        userId,
        isbn: EXISTING_ISBN_IN_COLLECTION,
      },
    });

    // Accept 200, 400, or 409
    const status = replaceResp.status();
    expect(
      [200, 400, 409].includes(status),
      'Replace with book already in collection should not return an unexpected status'
    ).toBeTruthy();

    // Optional: inspect error message when available
    let body;
    try {
      body = await replaceResp.json();
    } catch {
      body = undefined;
    }

    if (body && body.message) {
      expect(
        body.message,
        'Error message should indicate new book is already in collection'
      ).toContain('already');
    }

    // STEP 3 - Verify no duplicates and no unexpected new books
    const profileAfterResp = await request.get(`/Account/v1/User/${userId}`, {
      headers: { Authorization: `Bearer ${loginToken}` },
    });
    const profileAfter = await profileAfterResp.json();
    const isbnsAfter = getIsbnList(profileAfter);

    // The existing book must still exist
    expect(
      isbnsAfter.includes(EXISTING_ISBN_IN_COLLECTION),
      'existingIsbnInCollection should still exist in collection after replace'
    ).toBeTruthy();

    const occurrencesExisting = isbnsAfter.filter(x => x === EXISTING_ISBN_IN_COLLECTION).length;
    expect(
      occurrencesExisting,
      'existingIsbnInCollection should not be duplicated in collection'
    ).toBe(1);

    // Ensure no unexpected new ISBNs were introduced
    const beforeSet = new Set(isbnsBefore);
    expect(
      isbnsAfter.every(x => beforeSet.has(x)),
      'Replace with existing book should not introduce new titles into the collection'
    ).toBeTruthy();
  });
});
