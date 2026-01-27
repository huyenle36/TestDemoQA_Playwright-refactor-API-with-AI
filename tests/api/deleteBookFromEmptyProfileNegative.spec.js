import { expect } from '@playwright/test';
import { test } from '../../fixtures/api/base-precondition-fixture';





// [PBI_308878][TC_309759]
// TC_308878_AC2_Delete_Book_From_Empty_Profile (ADO 309759)
// Scenario: User profile is empty, attempting to delete a non-existing book
// Expected: API returns client error (400) and profile remains empty

test.describe('[PBI_308878] BookStore API - delete non-existing book from empty user profile', () => {
  test('[PBI_308878][TC_309759] Delete non-existing book from empty profile returns client error', async ({ request, loginToken, userId, cleanupBooks }) => {
    // STEP 1 - Ensure profile is empty
    await cleanupBooks(request, userId, loginToken);
    // Confirm profile is empty
    const profileResp = await request.get(`/Account/v1/User/${userId}`, {
      headers: { Authorization: `Bearer ${loginToken}` },
    });
    expect(profileResp.status(), 'Profile GET should succeed').toBe(200);
    const profileBody = await profileResp.json();
    const books = Array.isArray(profileBody.books) ? profileBody.books : [];
    expect(books.length, 'Precondition: profile should be empty for this test').toBe(0);
    // Choose a valid catalog ISBN that will NOT be present in this (now empty) profile
    const nonExistingIsbnForThisUser = '9781449337711';
    const authHeader = { Authorization: `Bearer ${loginToken}` };
    // STEP 2 - Send DELETE /BookStore/v1/Book with ISBN not present in the (empty) profile
    const deleteResp = await request.delete(`/BookStore/v1/Book`, {
      headers: {
        ...authHeader,
        'Content-Type': 'application/json',
      },
      data: {
        userId,
        isbn: nonExistingIsbnForThisUser,
      },
    });
    expect(deleteResp.status(), 'Delete for non-existing book in empty profile should return 400').toBe(400);
    // STEP 3 - Inspect error response to ensure it clearly indicates the ISBN cannot be deleted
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
      'Error message should clearly indicate the requested ISBN is not available in the user profile / cannot be deleted'
    ).toBeTruthy();
    // STEP 4 - Verify that the user profile remains empty after the failed delete
    const profileAfterResp = await request.get(`/Account/v1/User/${userId}`, {
      headers: authHeader,
    });
    expect(profileAfterResp.status(), 'Profile GET after failed delete should succeed').toBe(200);
    const profileAfterBody = await profileAfterResp.json();
    const booksAfter = Array.isArray(profileAfterBody.books) ? profileAfterBody.books : [];
    expect(booksAfter.length, 'After failed delete, profile should remain empty').toBe(0);
  });
});
