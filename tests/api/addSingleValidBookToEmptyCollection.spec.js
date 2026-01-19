import { test, expect, request as playwrightRequest } from '@playwright/test';
import { login, isbn, bookTitle } from './bookStoreApiHelper';

// TC_308893_AC1_Add_single_valid_book_to_user_with_empty_collection (ADO 309262)
// Preconditions: existing authenticated user with an EMPTY book collection

test.describe('[PBI_308893] BookStore API - add single book to empty collection', () => {
  test('[PBI_308893][TC_309262] Add single valid book to user with empty collection', async () => {
    expect(isbn, `Book ISBN not found for: ${bookTitle}`).toBeDefined();

    const requestContext = await playwrightRequest.newContext();

    // STEP 1 - Login to get token and userId (userId_existing_empty)
    const loginResp = await login(requestContext);
    expect(loginResp.status()).toBe(200);
    const { token, userId } = await loginResp.json();

    // STEP 1 - Ensure the user profile has an EMPTY book collection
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
    const existingBooks = profileBeforeBody.books || [];

    // Remove any existing books to satisfy precondition: empty profile
    for (const book of existingBooks) {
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

      expect(
        deleteResp.status(),
        `Expected successful delete (204) for isbn=${book.isbn}`
      ).toBe(204);
    }

    // Verify collection is now empty
    const profileAfterClearResp = await requestContext.get(
      `https://demoqa.com/Account/v1/User/${userId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    expect(profileAfterClearResp.status()).toBe(200);
    const profileAfterClearBody = await profileAfterClearResp.json();
    const booksAfterClear = profileAfterClearBody.books || [];
    expect(booksAfterClear.length).toBe(0);

    // STEP 2 - Send POST /BookStore/v1/Books with single valid ISBN
    const addBookResp = await requestContext.post(
      'https://demoqa.com/BookStore/v1/Books',
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        data: {
          userId,
          collectionOfIsbns: [{ isbn }],
        },
      }
    );

    expect(addBookResp.status()).toBe(201);

    // STEP 3 - Retrieve the user profile and verify exactly this book exists
    const profileFinalResp = await requestContext.get(
      `https://demoqa.com/Account/v1/User/${userId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    expect(profileFinalResp.status()).toBe(200);
    const profileFinalBody = await profileFinalResp.json();
    const finalBooks = profileFinalBody.books || [];
    const finalIsbns = finalBooks.map((b) => b.isbn);

    expect(finalIsbns.length).toBe(1);
    expect(finalIsbns[0]).toBe(isbn);

    await requestContext.dispose();
  });
});
