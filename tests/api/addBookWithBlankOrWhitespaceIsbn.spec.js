import { test, expect, request as playwrightRequest } from '@playwright/test';
import { login } from './bookStoreApiHelper';

// TC_308893_AC2_Add_book_with_blank_or_whitespace_ISBN (ADO 309373)

// Negative test: sending a blank/whitespace ISBN should return 400 Bad Request
// and must not add any new book to the user's profile.

test.describe('[PBI_308893] BookStore API - add book with invalid (blank/whitespace) ISBN', () => {
  test('[PBI_308893][TC_309373] Add book with blank or whitespace ISBN returns 400 and no book added', async () => {
    const requestContext = await playwrightRequest.newContext();

    // STEP 1 - Pre-condition: Existing user with valid credentials and a known profile state
    const loginResp = await login(requestContext);
    expect(loginResp.status()).toBe(200);
    const { token, userId } = await loginResp.json();

    // Get current profile (before)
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
    const isbnsBefore = booksBefore.map((b) => b.isbn).sort();

    // STEP 2 - Send POST /BookStore/v1/Books with blank/whitespace ISBN
    const invalidIsbn = '   '; // representative blank/whitespace value

    const addBookResp = await requestContext.post(
      'https://demoqa.com/BookStore/v1/Books',
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        data: {
          userId,
          collectionOfIsbns: [
            { isbn: invalidIsbn },
          ],
        },
      }
    );

    // STEP 3 - Validate response and that profile is unchanged
    expect(addBookResp.status()).toBe(400);

    const errorBodyText = await addBookResp.text();
    expect(errorBodyText).not.toBe('');

    let errorBody;
    try {
      errorBody = JSON.parse(errorBodyText);
    } catch {
      throw new Error(`Expected JSON error body but got: ${errorBodyText}`);
    }

    // Check that an error body and an ISBN-related message are returned
    expect(errorBody).toBeTruthy();
    expect(errorBody.code).toBe('1205');
    expect(errorBody.message).toContain('ISBN supplied is not available in Books Collection');

    // Verify profile still unchanged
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
    const isbnsAfter = booksAfter.map((b) => b.isbn).sort();

    expect(isbnsAfter).toEqual(isbnsBefore);

    await requestContext.dispose();
  });
});
