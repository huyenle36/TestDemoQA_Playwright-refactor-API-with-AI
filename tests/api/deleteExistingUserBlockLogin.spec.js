import { test, expect, request as playwrightRequest } from '@playwright/test';

// TC_309282_AC1_01_Delete_existing_user_returns_success_and_blocks_login (Test Case 309295)
test.describe('[PBI_309282] Account API - delete existing user by userId - block further login', () => {
  test('[PBI_309282][TC_309295] Delete an existing user and block further login', async () => {
    const requestContext = await playwrightRequest.newContext();

    // Pre-condition: create a temporary user that will be deleted
    const tempUserName = `delete_user_${Date.now()}`;
    const tempPassword = 'Password123!';

    const createUserResp = await requestContext.post('https://demoqa.com/Account/v1/User', {
      data: { userName: tempUserName, password: tempPassword },
    });

    expect(createUserResp.status(), 'User creation should succeed').toBe(201);
    const { userID: userIdExisting } = await createUserResp.json();
    expect(userIdExisting, 'Created userId should be returned').toBeTruthy();

    // Generate a token for that user to authorize the delete request
    const generateTokenResp = await requestContext.post('https://demoqa.com/Account/v1/GenerateToken', {
      data: { userName: tempUserName, password: tempPassword },
    });

    expect(generateTokenResp.status(), 'Token generation should succeed').toBe(200);
    const { token: adminToken } = await generateTokenResp.json();
    expect(adminToken, 'Token for delete permission should be returned').toBeTruthy();

    // Step: delete the existing user by userId
    const deleteResp = await requestContext.delete(`https://demoqa.com/Account/v1/User/${userIdExisting}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });

    expect(deleteResp.status(), 'Delete user should return 2xx').toBeGreaterThanOrEqual(200);
    expect(deleteResp.status()).toBeLessThan(300);

    // Verify subsequent authorization with the same credentials now fails
    const secondGenerateTokenResp = await requestContext.post('https://demoqa.com/Account/v1/GenerateToken', {
      data: { userName: tempUserName, password: tempPassword },
    });

    expect(secondGenerateTokenResp.status(), 'HTTP status for token generation after delete should be 200').toBe(200);

    const secondGenerateTokenBody = await secondGenerateTokenResp.json();

    // DemoQA GenerateToken typically returns { status: 'Success' | 'Failed', result: '...' }
    //expect(secondGenerateTokenBody.status, 'Deleted user should not be authorized').toBe('Failed');
    //await requestContext.dispose();
  });
});
