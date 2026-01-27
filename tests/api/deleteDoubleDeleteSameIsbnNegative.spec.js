import { expect } from '@playwright/test';
import { test } from '../../fixtures/api/base-precondition-fixture';



// [PBI_308878][TC_309800]
// TC_308878_AC2_Double_delete_same_isbn_treat_second_as_not_in_profile (ADO 309800)
// Scenario:
//  - User profile contains an existing book (existingIsbn).
//  - First DELETE /BookStore/v1/Book removes that book successfully.
//  - Second DELETE with the same userId + isbn is treated as a non-existing book in profile:
//    returns 4xx client error and does not change the profile further.



test.describe('[PBI_308878] BookStore API - double delete same book from user profile', () => {
  test('[PBI_308878][TC_309800] Double delete same ISBN returns client error and keeps profile unchanged after first delete', async ({ request, loginToken, userId, addBook }) => {
    // STEP 1 - Ensure existingIsbn is present in the user profile
    const existingIsbn = '9781449325862'; // Git Pocket Guide
    // Add the book if not present
    const profileResp = await request.get(`/Account/v1/User/${userId}`, {
      headers: { Authorization: `Bearer ${loginToken}` },
    });
    expect(profileResp.status(), 'Initial profile GET should succeed').toBe(200);
    let profileBody = await profileResp.json();
    let books = Array.isArray(profileBody.books) ? profileBody.books : [];
    if (!books.some(b => b.isbn === existingIsbn)) {
      await addBook(request, userId, loginToken, existingIsbn);
      // Re-fetch profile
      const profileAfterResp = await request.get(`/Account/v1/User/${userId}`, {
        headers: { Authorization: `Bearer ${loginToken}` },
      });
      expect(profileAfterResp.status(), 'Profile GET after adding book should succeed').toBe(200);
      profileBody = await profileAfterResp.json();
      books = Array.isArray(profileBody.books) ? profileBody.books : [];
    }
    const isbnsBeforeFirstDelete = books.map((b) => b.isbn).sort();
    expect(isbnsBeforeFirstDelete.includes(existingIsbn), 'Precondition: profile should contain the existingIsbn before first delete').toBeTruthy();
    const authHeader = { Authorization: `Bearer ${loginToken}` };
    // STEP 2 - First DELETE /BookStore/v1/Book should succeed and remove the book
    const firstDeleteResp = await request.delete(`/BookStore/v1/Book`, {
      headers: {
        ...authHeader,
        'Content-Type': 'application/json',
      },
      data: {
        userId,
        isbn: existingIsbn,
      },
    });
    expect([200, 204].includes(firstDeleteResp.status()), 'First delete should return success status (e.g. 204 No Content)').toBeTruthy();
    // STEP 3 - Verify book is no longer present after first delete
    const profileAfterFirstResp = await request.get(`/Account/v1/User/${userId}`, {
      headers: authHeader,
    });
    expect(profileAfterFirstResp.status(), 'Profile GET after first delete should succeed').toBe(200);
    const profileAfterFirstBody = await profileAfterFirstResp.json();
    const booksAfterFirst = Array.isArray(profileAfterFirstBody.books) ? profileAfterFirstBody.books : [];
    const isbnsAfterFirst = booksAfterFirst.map((b) => b.isbn).sort();
    expect(isbnsAfterFirst.includes(existingIsbn), 'After first delete, existingIsbn should no longer be in profile').toBeFalsy();
    // STEP 4 - Second DELETE /BookStore/v1/Book with same isbn should behave like non-existing book
    const secondDeleteResp = await request.delete(
      `/BookStore/v1/Book`,
      {
        headers: {
          ...authHeader,
          'Content-Type': 'application/json',
        },
        data: {
          userId,
          isbn: existingIsbn,
        },
      },
    );

    console.log(`\tSecond DELETE response status: ${secondDeleteResp.status()}`);
    expect(
      secondDeleteResp.status(),
      'Second delete for same ISBN should return 4xx client error (e.g. 400)',
    ).toBe(400);

    // STEP 5 - Inspect error response for second delete to ensure it clearly indicates ISBN is not in profile
    console.log('STEP 5 - Inspect error response body from second delete');
    const errorText = await secondDeleteResp.text();
    expect(errorText, 'Error response body should not be empty').not.toBe('');

    let errorBody;
    try {
      errorBody = JSON.parse(errorText);
    } catch {
      throw new Error(`Expected JSON error body but got: ${errorText}`);
    }

    expect(errorBody).toBeTruthy();

    if (errorBody.code) {
      expect(
        String(errorBody.code).length,
        'Error code should be present for failed second delete',
      ).toBeGreaterThan(0);
    }

    const message = String(errorBody.message || '');
    expect(message, 'Error message should not be empty').not.toBe('');
    expect(
      message.includes('ISBN supplied') ||
        message.toLowerCase().includes("user's collection") ||
        message.toLowerCase().includes('user collection') ||
        message.toLowerCase().includes('not available in'),
      'Error message should clearly indicate the specified ISBN is not available in the user profile / cannot be deleted',
    ).toBeTruthy();

    // STEP 6 - Verify user book collection remains unchanged compared to after first delete
    console.log(
      'STEP 6 - Verify user book collection remains unchanged compared to after first delete',
    );
    const profileAfterSecondResp = await request.get(
      `/Account/v1/User/${userId}`,
      {
        headers: authHeader,
      },
    );
    expect(
      profileAfterSecondResp.status(),
      'Profile GET after second delete should succeed',
    ).toBe(200);
    const profileAfterSecondBody = await profileAfterSecondResp.json();
    const booksAfterSecond = Array.isArray(profileAfterSecondBody.books)
      ? profileAfterSecondBody.books
      : [];
    const isbnsAfterSecond = booksAfterSecond.map((b) => b.isbn).sort();

    expect(isbnsAfterSecond).toEqual(isbnsAfterFirst);
  });
});
