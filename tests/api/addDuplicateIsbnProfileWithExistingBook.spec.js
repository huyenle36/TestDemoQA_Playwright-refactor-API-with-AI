import { test, expect, request as playwrightRequest } from '@playwright/test';
import { login, BOOKS } from './bookStoreApiHelper';

// TC_308893_AC4_Add_book_with_duplicate_ISBN_request_profile_with_existing_book (ADO 309387)

test.describe('[PBI_308893] BookStore API - duplicate ISBN when profile already contains the book', () => {
  test('[PBI_308893][TC_309387] Duplicate ISBN request when profile already has the book', async () => {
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

    const allIsbns = Object.values(BOOKS);
    expect(allIsbns.length).toBeGreaterThan(0);
    const isbnX = allIsbns[0];

    let addedIsbnX = false;

    // Ensure precondition: profile contains isbnX exactly once
    let currentIsbns = booksInitial.map((b) => b.isbn);
    let occurrencesX = currentIsbns.filter((v) => v === isbnX).length;

    if (occurrencesX === 0) {
      const addOnceResp = await requestContext.post(
        'https://demoqa.com/BookStore/v1/Books',
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          data: {
            userId,
            collectionOfIsbns: [{ isbn: isbnX }],
          },
        }
      );
      expect(addOnceResp.status()).toBe(201);

      const profileAfterAddOnceResp = await requestContext.get(
        `https://demoqa.com/Account/v1/User/${userId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      expect(profileAfterAddOnceResp.status()).toBe(200);
      const profileAfterAddOnceBody = await profileAfterAddOnceResp.json();
      const booksAfterAddOnce = profileAfterAddOnceBody.books || [];
      currentIsbns = booksAfterAddOnce.map((b) => b.isbn);
      occurrencesX = currentIsbns.filter((v) => v === isbnX).length;

      addedIsbnX = true;
    }

    // If somehow more than one already exists, normalize by deleting extras
    if (occurrencesX > 1) {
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

      const profileAfterNormalizeResp = await requestContext.get(
        `https://demoqa.com/Account/v1/User/${userId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      expect(profileAfterNormalizeResp.status()).toBe(200);
      const profileAfterNormalizeBody = await profileAfterNormalizeResp.json();
      const booksAfterNormalize = profileAfterNormalizeBody.books || [];
      currentIsbns = booksAfterNormalize.map((b) => b.isbn);
      occurrencesX = currentIsbns.filter((v) => v === isbnX).length;
    }

    // Now we expect exactly one isbnX in the profile
    expect(occurrencesX).toBe(1);
    const isbnsBefore = [...currentIsbns];

    // STEP 2 - Send POST with duplicate ISBNs
    const addDupResp = await requestContext.post(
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

    expect(addDupResp.status()).toBe(201);

    // STEP 3 - Verify profile: isbnX still only once, others unchanged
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

    const occurrencesAfterX = isbnsAfter.filter((v) => v === isbnX).length;
    expect(occurrencesAfterX).toBe(1);

    // Previously existing books remain
    for (const prev of isbnsBefore) {
      expect(isbnsAfter.includes(prev)).toBeTruthy();
    }

    // Cleanup: if this test had to add isbnX to satisfy preconditions, remove it
    if (addedIsbnX) {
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
    }

    await requestContext.dispose();
  });
});
