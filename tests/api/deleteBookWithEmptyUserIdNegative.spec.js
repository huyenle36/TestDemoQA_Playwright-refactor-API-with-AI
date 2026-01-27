import { expect } from '@playwright/test';
import { test } from '../../fixtures/api/base-precondition-fixture';



// [PBI_308878][TC_309832]
// TC_308878_AC4_Empty_userId_returns_validation_error (ADO 309832)
// Scenario: DELETE /BookStore/v1/Book with empty userId in body
// Expected: API returns 4xx (400) validation error and describes the problem.

test.describe('[PBI_308878] BookStore API - delete book body validation (empty userId)', () => {
  test('[PBI_308878][TC_309832] Delete book with empty userId returns validation error', async ({ request, loginToken }) => {
    // STEP 1 - Use fixture loginToken
    const authHeader = { Authorization: `Bearer ${loginToken}` };
    const validIsbn = '9781449325862'; // Git Pocket Guide
    // STEP 2 - Call DELETE /BookStore/v1/Book with empty userId in body
    const deleteResp = await request.delete(`/BookStore/v1/Book`, {
      headers: {
        ...authHeader,
        'Content-Type': 'application/json',
      },
      data: {
        userId: '',
        isbn: validIsbn,
      },
    });
    expect(deleteResp.status(), 'Empty userId should result in 401 validation error').toBe(401);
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
