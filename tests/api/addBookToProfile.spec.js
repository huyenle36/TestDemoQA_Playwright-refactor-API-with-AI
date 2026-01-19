import { test, expect, request as playwrightRequest } from '@playwright/test';
import { login, isbn, bookTitle } from './bookStoreApiHelper';

test.describe('BookStore API - add book', () => {
  test('Add book to user profile via API', async () => {
    expect(isbn, `Book ISBN not found for: ${bookTitle}`).toBeDefined();

    const requestContext = await playwrightRequest.newContext();

    // 1. Login to get token and userId
    const loginResp = await login(requestContext);
    expect(loginResp.status()).toBe(200);
    const { token, userId } = await loginResp.json();

    // 2. Add book to profile
    const addBookResp = await requestContext.post('https://demoqa.com/BookStore/v1/Books', {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        userId,
        collectionOfIsbns: [{ isbn }],
      },
    });

    expect(addBookResp.status()).toBe(201);

    await requestContext.dispose();
  });
});

