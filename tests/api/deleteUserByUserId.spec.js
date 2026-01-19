import { test, expect, request as playwrightRequest } from '@playwright/test';

test.describe('[PBI_309282] Account API - delete existing user by userId', () => {

  // TC_309282_AC2_01_Delete_existing_user_without_token_returns_401 (Test Case 309297)
  test('[PBI_309282][TC_309297] Delete existing user without token returns 401', async () => {
    const requestContext = await playwrightRequest.newContext();

    // Pre-condition: create a temporary user that will be deleted
    const tempUserName = `delete_user_no_token_${Date.now()}`;
    const tempPassword = 'Password123!';

    const createUserResp = await requestContext.post('https://demoqa.com/Account/v1/User', {
      data: { userName: tempUserName, password: tempPassword },
    });

    expect(createUserResp.status(), 'User creation should succeed').toBe(201);
    const { userID: userIdExisting } = await createUserResp.json();
    expect(userIdExisting, 'Created userId should be returned').toBeTruthy();

    // Attempt to delete without Authorization header
    const deleteResp = await requestContext.delete(`https://demoqa.com/Account/v1/User/${userIdExisting}`);

    expect(deleteResp.status(), 'Delete existing user without token should return 401').toBe(401);

    await requestContext.dispose();
  });

  // TC_309282_AC3_01_Delete_existing_user_with_invalid_token_returns_401 (Test Case 309298)
  test('[PBI_309282][TC_309298] Delete existing user with invalid token returns 401', async () => {
    const requestContext = await playwrightRequest.newContext();

    // Pre-condition: create a temporary user that will be deleted
    const tempUserName = `delete_user_invalid_token_${Date.now()}`;
    const tempPassword = 'Password123!';

    const createUserResp = await requestContext.post('https://demoqa.com/Account/v1/User', {
      data: { userName: tempUserName, password: tempPassword },
    });

    expect(createUserResp.status(), 'User creation should succeed').toBe(201);
    const { userID: userIdExisting } = await createUserResp.json();
    expect(userIdExisting, 'Created userId should be returned').toBeTruthy();

    // Attempt to delete with an invalid token
    const invalidToken = 'invalid_token_value_123456';

    const deleteResp = await requestContext.delete(`https://demoqa.com/Account/v1/User/${userIdExisting}`, {
      headers: { Authorization: `Bearer ${invalidToken}` },
    });

    expect(deleteResp.status(), 'Delete existing user with invalid token should return 401').toBe(401);

    await requestContext.dispose();
  });
});
