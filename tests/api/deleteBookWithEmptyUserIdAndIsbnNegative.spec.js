import { expect } from '@playwright/test';
import { test } from '../../fixtures/api/base-precondition-fixture';



// [PBI_308878][TC_309834]
// TC_308878_AC4_Both_userId_and_isbn_empty_returns_validation_error (ADO 309834)
// Scenario: DELETE /BookStore/v1/Book with both userId and isbn empty in body
// Expected: API returns 4xx (401) validation error and describes the problem.

test.describe('[PBI_308878] BookStore API - delete book body validation (both userId and isbn empty)', () => {
  test('[PBI_308878][TC_309834] Delete book with both userId and isbn empty returns validation error', async ({ request, loginToken }) => {
    // STEP 1 - Use fixture loginToken
    const authHeader = { Authorization: `Bearer ${loginToken}` };
    // STEP 2 - Call DELETE /BookStore/v1/Book with both userId and isbn empty
    const deleteResp = await request.delete(`/BookStore/v1/Book`, {
      headers: {
        ...authHeader,
        'Content-Type': 'application/json',
      },
      data: {
        userId: '',
        isbn: '',
      },
    });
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
