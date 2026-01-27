import { expect } from '@playwright/test';
import { test } from '../../fixtures/api/base-precondition-fixture';

test.describe('BookStore API - login', () => {
  test('Login to BookStore API successfully', async ({ loginToken, userId }) => {
    expect(loginToken).toBeTruthy();
    expect(userId).toBeTruthy();
  });
});
