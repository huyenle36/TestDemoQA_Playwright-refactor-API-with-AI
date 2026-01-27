import { expect } from '@playwright/test';
import { test } from '../../fixtures/api/base-precondition-fixture';



// [PBI_308878][TC_309833]
// TC_308878_AC4_Empty_isbn_returns_validation_error (ADO 309833)
// Scenario: DELETE /BookStore/v1/Book with empty isbn in body for an existing user
// Expected: API returns 4xx (400) validation error and describes the problem.

test.describe('[PBI_308878] BookStore API - delete book body validation (empty isbn)', () => {
  test('[PBI_308878][TC_309833] Delete book with empty isbn returns validation error', async ({ request, loginToken, userId }) => {
    // STEP 1 - Use fixture loginToken, userId
    const authHeader = { Authorization: `Bearer ${loginToken}` };
    // STEP 2 - Call DELETE /BookStore/v1/Book with empty isbn in body
    const deleteResp = await request.delete(`/BookStore/v1/Book`, {
      headers: {
        ...authHeader,
        'Content-Type': 'application/json',
      },
      data: {
        userId,
        isbn: '',
      },
    });
    expect(deleteResp.status(), 'Empty isbn should result in 400 validation error').toBe(400);
    // STEP 3 - Inspect error response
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
    expect(message, 'Validation error message should not be empty').not.toBe('');
  });
});
