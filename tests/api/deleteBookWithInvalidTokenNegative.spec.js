import { expect } from '@playwright/test';
import { test } from '../../fixtures/api/base-precondition-fixture';


const INVALID_TOKEN = 'invalid-token-123';



// [PBI_308878][TC_309764]
// TC_308878_AC3_Delete_Book_With_Invalid_Token
// Scenario: DELETE with syntactically valid body but invalid JWT token
// should be rejected with 401 and must not remove the book from profile.

test.describe('[PBI_308878] BookStore API - delete book authorization handling', () => {
  test('[PBI_308878][TC_309764] Delete book with invalid token returns 401 and keeps book in profile', async ({ request, loginToken, userId, addBook }) => {
    // STEP 1 - Ensure precondition: profile contains existingIsbn
    const existingIsbn = '9781449337711'; // Designing Evolvable Web APIs with ASP.NET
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
    // STEP 2 - Send DELETE /BookStore/v1/Book with invalid token
    const deleteResp = await request.delete(`/BookStore/v1/Book`, {
      headers: {
        Authorization: `Bearer ${INVALID_TOKEN}`,
        'Content-Type': 'application/json',
      },
      data: {
        userId,
        isbn: existingIsbn,
      },
    });
    expect(deleteResp.status(), 'Delete with invalid token should return 401').toBe(401);
    // STEP 3 - Inspect error body to confirm it indicates invalid token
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
    expect(profileAfterResp.status(), 'Profile GET after invalid-token delete should succeed').toBe(200);
    const profileAfterBody = await profileAfterResp.json();
    const booksAfter = Array.isArray(profileAfterBody.books) ? profileAfterBody.books : [];
    const isbnsAfter = booksAfter.map((b) => b.isbn).sort();
    expect(isbnsAfter.includes(existingIsbn), 'Book with existingIsbn should still be present after invalid-token delete').toBeTruthy();
    expect(isbnsAfter).toEqual(isbnsBefore);
  });
});
