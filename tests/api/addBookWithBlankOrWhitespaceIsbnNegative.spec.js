import { expect } from '@playwright/test';
import { test } from '../../fixtures/api/base-precondition-fixture';

// TC_308893_AC2_Add_book_with_blank_or_whitespace_ISBN (ADO 309373)

// Negative test: sending a blank/whitespace ISBN should return 400 Bad Request
// and must not add any new book to the user's profile.

test.describe('[Negative][BookStore][API] Add book with blank or whitespace ISBN', () => {
  test('[Negative][API][BookStore] Should return 400 Bad Request and not add book when ISBN is blank or whitespace', async ({ request, loginToken, userId }) => {
    // STEP 1 - Pre-condition: Existing user with valid credentials and a known profile state
    const profileBeforeResp = await request.get(
      `/Account/v1/User/${userId}`,
      {
        headers: {
          Authorization: `Bearer ${loginToken}`,
        },
      }
    );
    expect(profileBeforeResp.status()).toBe(200);
    const profileBeforeBody = await profileBeforeResp.json();
    const booksBefore = profileBeforeBody.books || [];
    const isbnsBefore = booksBefore.map((b) => b.isbn).sort();

    // STEP 2 - Send POST /BookStore/v1/Books with blank/whitespace ISBN
    const invalidIsbn = '   '; // representative blank/whitespace value

    const addBookResp = await request.post(
      '/BookStore/v1/Books',
      {
        headers: {
          Authorization: `Bearer ${loginToken}`,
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
    const profileAfterResp = await request.get(
      `/Account/v1/User/${userId}`,
      {
        headers: {
          Authorization: `Bearer ${loginToken}`,
        },
      }
    );
    expect(profileAfterResp.status()).toBe(200);
    const profileAfterBody = await profileAfterResp.json();
    const booksAfter = profileAfterBody.books || [];
    const isbnsAfter = booksAfter.map((b) => b.isbn).sort();

    expect(isbnsAfter).toEqual(isbnsBefore);
  });
});
