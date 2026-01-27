import { expect } from '@playwright/test';
import { test } from '../../fixtures/api/base-precondition-fixture';





// [PBI_308878][TC_309760]
// TC_308878_AC2_Delete_Non_Existing_Book_Error (ADO 309760)
// Scenario: user has at least one book in profile, but DELETE is called for
// a non-existing ISBN (e.g. 9999999999999). Expected: 4xx error and
// the user profile remains unchanged.

test.describe('[PBI_308878] BookStore API - delete non-existing book from user profile', () => {
  test('[PBI_308878][TC_309760] Delete non-existing book from profile returns client error and keeps profile unchanged', async ({ request, loginToken, userId, addBook }) => {
    // STEP 1 - Ensure precondition: user profile has at least one book
    const fallbackIsbn = '9781449325862'; // Git Pocket Guide
    // Add the book if not present
    const profileResp = await request.get(`/Account/v1/User/${userId}`, {
      headers: { Authorization: `Bearer ${loginToken}` },
    });
    expect(profileResp.status(), 'Initial profile GET should succeed').toBe(200);
    let profileBody = await profileResp.json();
    let books = Array.isArray(profileBody.books) ? profileBody.books : [];
    if (!books.some(b => b.isbn === fallbackIsbn)) {
      await addBook(request, userId, loginToken, fallbackIsbn);
      // Re-fetch profile
      const profileAfterResp = await request.get(`/Account/v1/User/${userId}`, {
        headers: { Authorization: `Bearer ${loginToken}` },
      });
      expect(profileAfterResp.status(), 'Profile GET after adding precondition book should succeed').toBe(200);
      profileBody = await profileAfterResp.json();
      books = Array.isArray(profileBody.books) ? profileBody.books : [];
    }
    const booksBefore = books.map((b) => b.isbn).sort();
    const nonExistingIsbn = '9999999999999';
    expect(booksBefore.includes(nonExistingIsbn), 'Precondition: profile should NOT contain nonExistingIsbn').toBeFalsy();
    const authHeader = { Authorization: `Bearer ${loginToken}` };
    // STEP 2 - Call DELETE /BookStore/v1/Book with a non-existing ISBN
    const deleteResp = await request.delete(`/BookStore/v1/Book`, {
      headers: {
        ...authHeader,
        'Content-Type': 'application/json',
      },
      data: {
        userId,
        isbn: nonExistingIsbn,
      },
    });
    expect(deleteResp.status(), 'Delete for non-existing ISBN should return client error 400').toBe(400);
    // STEP 3 - Inspect error response to ensure it clearly indicates ISBN cannot be deleted / not in profile
    const errorText = await deleteResp.text();
    expect(errorText, 'Error response body should not be empty').not.toBe('');
    let errorBody;
    try {
      errorBody = JSON.parse(errorText);
    } catch {
      throw new Error(`Expected JSON error body but got: ${errorText}`);
    }
    expect(errorBody).toBeTruthy();
    if (errorBody.code) {
      expect(String(errorBody.code).length, 'Error code should be present for failed delete').toBeGreaterThan(0);
    }
    const message = String(errorBody.message || '');
    expect(message, 'Error message should not be empty').not.toBe('');
    expect(
      message.includes('ISBN supplied') ||
        message.toLowerCase().includes("user's collection") ||
        message.toLowerCase().includes('user collection') ||
        message.toLowerCase().includes('not available in'),
      'Error message should clearly indicate the specified ISBN is not available in the user profile or cannot be deleted'
    ).toBeTruthy();
    // STEP 4 - Verify that the user profile remains unchanged
    const profileAfterResp = await request.get(`/Account/v1/User/${userId}`, {
      headers: authHeader,
    });
    expect(profileAfterResp.status(), 'Profile GET after failed delete should succeed').toBe(200);
    const profileAfterBody = await profileAfterResp.json();
    const booksAfter = Array.isArray(profileAfterBody.books) ? profileAfterBody.books : [];
    const isbnsAfter = booksAfter.map((b) => b.isbn).sort();
    expect(isbnsAfter).toEqual(booksBefore);
  });
});
