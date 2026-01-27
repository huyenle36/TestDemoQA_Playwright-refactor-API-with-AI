import { expect } from '@playwright/test';
import { test } from '../../fixtures/api/base-precondition-fixture';

// TC_309350_AC1_Get_book_details_for_existing_ISBN (Work item 309445)
// Preconditions (from ADO):
// - DemoQA BookStore service is up and reachable.
// - At least one book exists in the catalog with a known ISBN (e.g., 9781449331818, 9781449337711, 9781449325862).

const EXISTING_ISBN = '9781449331818'; // Learning JavaScript Design Patterns

test.describe('[PBI_309350] BookStore API - get book details by ISBN', () => {
  test('[PBI_309350][TC_309445] Get book details for existing ISBN', async ({ request }) => {
    // STEP 1 - Send GET /BookStore/v1/Book?ISBN={existingIsbn}
    const response = await request.get(
      `/BookStore/v1/Book?ISBN=${EXISTING_ISBN}`
    );
    const status = response.status();

    // If DemoQA is temporarily unavailable (5xx / gateway error), treat this
    // as an environment issue instead of a functional failure to reduce
    // flakiness. We skip the test run in that case.
    if (status >= 500) {
      // eslint-disable-next-line no-console
      console.warn(
        `GET /BookStore/v1/Book returned ${status} for existing ISBN ${EXISTING_ISBN} - treating as environment issue.`
      );
      test.skip(`DemoQA returned ${status} for existing ISBN - environment issue`);
    }

    // Expected: status code is 200 for a healthy environment
    expect(status, 'GET /BookStore/v1/Book should return 200 for existing ISBN').toBe(200);

    const body = await response.json();

    // Expected: response body contains correct book information fields
    expect(body.isbn, 'Response should contain isbn field').toBeTruthy();
    expect(body.title, 'Response should contain title field').toBeTruthy();
    expect(body.author, 'Response should contain author field').toBeTruthy();

    // Expected: returned isbn matches the requested existingIsbn
    expect(body.isbn, 'Returned isbn should match requested ISBN').toBe(EXISTING_ISBN);

    // ...không cần dispose requestContext, Playwright tự quản lý...
  });
});
