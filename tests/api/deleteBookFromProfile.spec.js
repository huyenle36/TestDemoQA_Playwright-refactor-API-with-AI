import { test, expect, request as playwrightRequest } from '@playwright/test';
import { login, isbn, bookTitle, testData } from './bookStoreApiHelper';

// API test: delete a book from user profile
// Preconditions: the target book is already added to the profile

test.describe('BookStore API - delete book', () => {
  test('Delete book from user profile via API', async () => {
    expect(isbn, `Book ISBN not found for: ${bookTitle}`).toBeDefined();

    const requestContext = await playwrightRequest.newContext();

    // 1. Login to get token and userId
    console.log('STEP 1 - Login to BookStore API');
    const loginResp = await login(requestContext);
    expect(loginResp.status()).toBe(200);
    const { token, userId } = await loginResp.json();
    console.log(`\tLogin successful. userId=${userId}`);

    // 2. Delete book from profile
    console.log(`STEP 2 - Delete book from profile. Title="${bookTitle}", ISBN=${isbn}`);
    const deleteResp = await requestContext.delete(
      'https://demoqa.com/BookStore/v1/Book',
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        data: {
          userId,
          isbn,
        },
      }
    );

    expect(deleteResp.status(), 'Expected successful delete (204)').toBe(204);
    console.log(`\tDelete response status: ${deleteResp.status()}`);

    // 3. Optionally verify by trying to delete again (should fail)
    console.log('STEP 3 - Verify delete by calling DELETE again (should fail)');
    const secondDeleteResp = await requestContext.delete(
      'https://demoqa.com/BookStore/v1/Book',
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        data: {
          userId,
          isbn,
        },
      }
    );

    expect(
      [400, 404, 409].includes(secondDeleteResp.status()),
      'Second delete should not be successful'
    ).toBeTruthy();
    console.log(`\tSecond delete response status: ${secondDeleteResp.status()}`);

    await requestContext.dispose();
  });
});
