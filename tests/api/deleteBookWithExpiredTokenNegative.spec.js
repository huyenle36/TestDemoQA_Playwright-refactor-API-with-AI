import { expect } from '@playwright/test';
import { test } from '../../fixtures/api/base-precondition-fixture';


// Simulated expired/revoked token (structure not important, API will treat as invalid)
const EXPIRED_LIKE_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.expired.demo.token';



// [PBI_308878][TC_309765]
// TC_308878_AC3_Delete_Book_With_Expired_Token
// Scenario: DELETE with an expired or revoked token should return 401/403
// and must not remove the existing book from the profile.

test.describe('[PBI_308878] BookStore API - delete book authorization handling', () => {
  test('[PBI_308878][TC_309765] Delete book with expired/revoked token returns 401/403 and keeps book in profile', async ({ request, loginToken, userId, addBook }) => {
    // STEP 1 - Ensure precondition: profile contains existingIsbn
    const existingIsbn = '9781449337711'; // Learning JavaScript Design Patterns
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
    const isbnsBefore = books.map((b) => b.isbn).sort();
    expect(isbnsBefore.includes(existingIsbn), 'Precondition: profile should contain the existingIsbn').toBeTruthy();
    // STEP 2 - Send DELETE /BookStore/v1/Book with expired-like token
    const deleteResp = await request.delete(`/BookStore/v1/Book`, {
      headers: {
        Authorization: `Bearer ${EXPIRED_LIKE_TOKEN}`,
        'Content-Type': 'application/json',
      },
      data: {
        userId,
        isbn: existingIsbn,
      },
    });
    expect([401, 403].includes(deleteResp.status()), 'Delete with expired/revoked token should return 401 or 403').toBeTruthy();
    // STEP 3 - Inspect error body to confirm it indicates token is no longer valid
    const errorText = await deleteResp.text();
    expect(errorText, 'Error response body should not be empty').not.toBe('');
    let errorBody;
    try {
      errorBody = JSON.parse(errorText);
    } catch {
      throw new Error(`Expected JSON error body but got: ${errorText}`);
    }
    expect(errorBody).toBeTruthy();
    const message = String(errorBody.message || '');
    expect(message, 'Error message should not be empty').not.toBe('');
    // STEP 4 - Verify the book is still present in the profile
    const authHeader = { Authorization: `Bearer ${loginToken}` };
    const profileAfterResp = await request.get(`/Account/v1/User/${userId}`, {
      headers: authHeader,
    });
    expect(profileAfterResp.status(), 'Profile GET after expired-token delete should succeed').toBe(200);
    const profileAfterBody = await profileAfterResp.json();
    const booksAfter = Array.isArray(profileAfterBody.books) ? profileAfterBody.books : [];
    const isbnsAfter = booksAfter.map((b) => b.isbn).sort();
    expect(isbnsAfter.includes(existingIsbn), 'Book with existingIsbn should still be present after expired-token delete').toBeTruthy();
    expect(isbnsAfter).toEqual(isbnsBefore);
  });
});
