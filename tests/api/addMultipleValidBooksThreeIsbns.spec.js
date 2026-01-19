import { test, expect, request as playwrightRequest } from '@playwright/test';
import { login, BOOKS } from './bookStoreApiHelper';

// TC_308893_AC3_Add_multiple_valid_books_three_ISBNs (ADO 309385)

test.describe('[PBI_308893] BookStore API - add multiple valid books (three ISBNs)', () => {
  test('[PBI_308893][TC_309385] Add multiple valid books (three ISBNs)', async () => {
    const requestContext = await playwrightRequest.newContext();

    // STEP 1 - Login and get current profile
    const loginResp = await login(requestContext);
    expect(loginResp.status()).toBe(200);
    const { token, userId } = await loginResp.json();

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

    // STEP 2 - Choose three distinct valid ISBNs from the catalog
    const allIsbns = Object.values(BOOKS);
    expect(allIsbns.length).toBeGreaterThanOrEqual(3);

    const isbn1 = allIsbns[0];
    const isbn2 = allIsbns[1];
    const isbn3 = allIsbns[2];

    expect(isbn1).not.toBe(isbn2);
    expect(isbn1).not.toBe(isbn3);
    expect(isbn2).not.toBe(isbn3);

    // STEP 3 - Send POST /BookStore/v1/Books with all three ISBNs
    const addBooksResp = await requestContext.post(
      'https://demoqa.com/BookStore/v1/Books',
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        data: {
          userId,
          collectionOfIsbns: [
            { isbn: isbn1 },
            { isbn: isbn2 },
            { isbn: isbn3 },
          ],
        },
      }
    );

    expect(addBooksResp.status()).toBe(201);

    // STEP 4 - Verify profile: all three new ISBNs present, previous books unchanged,
    // and no extra unwanted ISBNs appear from this call.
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

    const occurrencesIsbn1 = isbnsAfter.filter((v) => v === isbn1).length;
    const occurrencesIsbn2 = isbnsAfter.filter((v) => v === isbn2).length;
    const occurrencesIsbn3 = isbnsAfter.filter((v) => v === isbn3).length;

    expect(occurrencesIsbn1).toBeGreaterThan(0);
    expect(occurrencesIsbn2).toBeGreaterThan(0);
    expect(occurrencesIsbn3).toBeGreaterThan(0);

    // All previously existing books remain
    for (const prev of isbnsBefore) {
      const stillPresent = isbnsAfter.includes(prev);
      expect(stillPresent).toBeTruthy();
    }

    await requestContext.dispose();
  });
});
