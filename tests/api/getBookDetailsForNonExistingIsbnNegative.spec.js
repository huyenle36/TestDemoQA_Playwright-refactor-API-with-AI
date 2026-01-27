import { expect } from '@playwright/test';
import { test } from '../../fixtures/api/base-precondition-fixture';

// TC_309350_AC2_Get_book_details_for_nonexisting_ISBN_returns_400 (Work item 309446)
// Preconditions (from ADO):
// - DemoQA BookStore service is up and reachable.
// - nonExistingIsbn does not exist in the BookStore catalog.

const NON_EXISTING_ISBN = '0000000000000';

test.describe('[PBI_309350] BookStore API - get book details by ISBN', () => {
  test('[PBI_309350][TC_309446] Get book details for non-existing ISBN returns 400', async ({ request }) => {
    // STEP 1 - Send GET /BookStore/v1/Book?ISBN={nonExistingIsbn}
    const response = await request.get(
      `/BookStore/v1/Book?ISBN=${NON_EXISTING_ISBN}`
    );
    // Expected: status code is 400
    expect(response.status(), 'GET /BookStore/v1/Book should return 400 for non-existing ISBN').toBe(400);

    const body = await response.json();

    // Expected: response body contains the specific message
    expect(body.message, 'Response should contain message field').toBeTruthy();
    expect(
      body.message,
      'Message should indicate ISBN is not available in Books Collection'
    ).toBe('ISBN supplied is not available in Books Collection!');

    // ...không cần dispose requestContext, Playwright tự quản lý...
  });
});
