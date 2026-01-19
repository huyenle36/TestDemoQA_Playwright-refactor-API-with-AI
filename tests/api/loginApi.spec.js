import { test, expect, request as playwrightRequest } from '@playwright/test';
import { login } from './bookStoreApiHelper';

test.describe('BookStore API - login', () => {
  test('Login to BookStore API successfully', async () => {
    const requestContext = await playwrightRequest.newContext();

    const loginResp = await login(requestContext);

    expect(loginResp.status()).toBe(200);

    // Guard against empty or non‑JSON body to avoid "Unexpected end of JSON input"
    const loginBodyText = await loginResp.text();
    expect(loginBodyText, 'Login response body should not be empty').not.toBe('');

    let body;
    try {
      body = JSON.parse(loginBodyText);
    } catch (e) {
      throw new Error(
        `Login response is not valid JSON. Status: ${loginResp.status()}, body: ${loginBodyText}`
      );
    }

    expect(body.token).toBeTruthy();
    expect(body.userId).toBeTruthy();

    await requestContext.dispose();
  });
});
