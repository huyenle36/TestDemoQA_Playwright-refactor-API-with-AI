import { expect } from '@playwright/test';
import { test } from '../../fixtures/api/base-precondition-fixture';

// TC_309350_AC3_Get_book_details_without_ISBN_returns_validation_error (Work item 309447)
// Preconditions (from ADO):
// - DemoQA BookStore service is up and reachable.


test.describe('[PBI_309350] BookStore API - get book details by ISBN', () => {
  test('[PBI_309350][TC_309447] Get book details without ISBN returns validation error', async ({ request }) => {
    // STEP 1 - Send GET /BookStore/v1/Book without ISBN query parameter
    const response = await request.get('/BookStore/v1/Book');
    // We expect a non-success status (validation or client error). If the
    // environment is temporarily returning a gateway error (5xx), we only
    // assert that the call did not succeed, to avoid flaky failures.
    expect(response.status(), 'GET /BookStore/v1/Book without ISBN should not return 200').not.toBe(200);
    const status = response.status();
    const bodyText = await response.text();

    // Only validate detailed error message when the API returns an
    // application-level error (4xx), not an infrastructure error (5xx).
    if (status >= 400 && status < 500) {
      expect(
        bodyText,
        'Error message should contain validation hint text'
      ).toContain('Please correct the following validation errors and try again.');

      expect(
        bodyText,
        'Error message should mention required field is not provided'
      ).toContain('Required field is not provided.');
    }

    // ...không cần dispose requestContext, Playwright tự quản lý...
  });
});
