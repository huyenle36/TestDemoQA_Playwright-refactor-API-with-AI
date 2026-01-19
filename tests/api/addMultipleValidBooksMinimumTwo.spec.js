import { test, expect, request as playwrightRequest } from '@playwright/test';
import { login, BOOKS } from './bookStoreApiHelper';

// TC_308893_AC3_Add_multiple_valid_books_minimum_two (ADO 309384)

test.describe('[PBI_308893] BookStore API - add multiple valid books (minimum two)', () => {
  test('[PBI_308893][TC_309384] Add multiple valid books (minimum two)', async () => {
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

    // STEP 2 - Choose two distinct valid ISBNs from the catalog
    const allIsbns = Object.values(BOOKS);
    expect(allIsbns.length).toBeGreaterThanOrEqual(2);

    const isbn1 = allIsbns[0];
    const isbn2 = allIsbns[1];
    expect(isbn1).not.toBe(isbn2);

    // STEP 3 - Send POST /BookStore/v1/Books with both ISBNs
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
          ],
        },
      }
    );

    expect(addBooksResp.status()).toBe(201);

    // STEP 4 - Verify profile: both new ISBNs present, previous books unchanged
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

    // Each of the two new ISBNs should be present at least once
    const occurrencesIsbn1 = isbnsAfter.filter((v) => v === isbn1).length;
    const occurrencesIsbn2 = isbnsAfter.filter((v) => v === isbn2).length;

    expect(occurrencesIsbn1).toBeGreaterThan(0);
    expect(occurrencesIsbn2).toBeGreaterThan(0);

    // All previously existing books remain (no removal check by exact equality,
    // but we assert no previously present ISBNs disappear entirely)
    for (const prev of isbnsBefore) {
      const stillPresent = isbnsAfter.includes(prev);
      expect(stillPresent).toBeTruthy();
    }

    await requestContext.dispose();
  });
});
