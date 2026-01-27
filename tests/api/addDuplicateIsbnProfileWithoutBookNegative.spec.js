import { test, expect, request as playwrightRequest } from '@playwright/test';
import { login, BOOKS } from './bookStoreApiHelper';

// TC_308893_AC4_Add_book_with_duplicate_ISBN_request_profile_without_book (ADO 309386)

test.describe('[PBI_308893] BookStore API - duplicate ISBN when profile does not yet contain the book', () => {
  test('[PBI_308893][TC_309386] Duplicate ISBN request when profile does not have the book', async () => {
    const requestContext = await playwrightRequest.newContext();

    // STEP 1 - Login and get current profile
    const loginResp = await login(requestContext);
    expect(loginResp.status()).toBe(200);
    const { token, userId } = await loginResp.json();

    const profileInitialResp = await requestContext.get(
      `https://demoqa.com/Account/v1/User/${userId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    expect(profileInitialResp.status()).toBe(200);
    const profileInitialBody = await profileInitialResp.json();
    const booksInitial = profileInitialBody.books || [];

    // Pick a valid ISBN from the catalog
    const allIsbns = Object.values(BOOKS);
    expect(allIsbns.length).toBeGreaterThan(0);
    const isbnX = allIsbns[0];

    // Ensure precondition: profile does NOT currently contain isbnX
    for (const book of booksInitial) {
      if (book.isbn === isbnX) {
        const deleteResp = await requestContext.delete(
          'https://demoqa.com/BookStore/v1/Book',
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            data: {
              userId,
              isbn: book.isbn,
            },
          }
        );

        expect(deleteResp.status()).toBe(204);
      }
    }

    const profileBeforeResp = await requestContext.get(
      `https://demoqa.com/Account/v1/User/${userId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    expect(profileBeforeResp.status()).toBe(200);
    const profileBeforeBody = await profileBeforeResp.json();
    const booksBefore = profileBeforeBody.books || [];
    const isbnsBefore = booksBefore.map((b) => b.isbn);

    // Guard: isbnX should not be present before the request
    expect(isbnsBefore.includes(isbnX)).toBeFalsy();

    // STEP 2 - Send POST with duplicate ISBNs
    const addResp = await requestContext.post(
      'https://demoqa.com/BookStore/v1/Books',
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        data: {
          userId,
          collectionOfIsbns: [
            { isbn: isbnX },
            { isbn: isbnX },
          ],
        },
      }
    );

    expect(addResp.status()).toBe(201);

    // STEP 3 - Verify profile: isbnX appears at most once, others unchanged
    const profileAfterResp = await requestContext.get(
      `https://demoqa.com/Account/v1/User/${userId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    expect(profileAfterResp.status()).toBe(200);
    const profileAfterBody = await profileAfterResp.json();
    const booksAfter = profileAfterBody.books || [];
    const isbnsAfter = booksAfter.map((b) => b.isbn);

    const occurrencesX = isbnsAfter.filter((v) => v === isbnX).length;
    expect(occurrencesX).toBe(1);

    // Previously existing books remain
    for (const prev of isbnsBefore) {
      expect(isbnsAfter.includes(prev)).toBeTruthy();
    }

    // Cleanup: remove the book we added in this test
    const cleanupResp = await requestContext.delete(
      'https://demoqa.com/BookStore/v1/Book',
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        data: {
          userId,
          isbn: isbnX,
        },
      }
    );
    expect(cleanupResp.status()).toBe(204);

    await requestContext.dispose();
  });
});
