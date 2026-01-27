
import { expect } from '@playwright/test';
import { test } from '../../fixtures/api/base-precondition-fixture';
import BOOKS from '../../testdata/books.data.json';

// TC_308893_AC5_Add_book_for_deleted_or_disabled_user_returns_4xx (ADO 309144)


test.describe('[Negative][BookStore][API] Add book for deleted or disabled user', () => {
  test('[Negative][API][BookStore] Should return error and not affect other users when adding book for deleted or disabled user', async ({ request, loginToken, userId }) => {
    // Choose a valid ISBN from the BookStore catalog
    const allIsbns = Object.values(BOOKS);
    expect(allIsbns.length).toBeGreaterThan(0);
    const isbnUnderTest = allIsbns[0];

    // STEP 0 - Capture another valid user profile state (to ensure no side effects)
      const mainProfileBeforeResp = await request.get(`/Account/v1/User/${userId}`, {
        headers: { Authorization: `Bearer ${loginToken}` },
      });
      expect(mainProfileBeforeResp.status(), 'Initial GET for main user profile should succeed').toBe(200);
      const mainProfileBeforeBody = await mainProfileBeforeResp.json();
      const mainBooksBefore = mainProfileBeforeBody.books || [];
      const mainIsbnsBefore = mainBooksBefore.map((b) => b.isbn);
      const mainCountBefore = mainIsbnsBefore.filter((v) => v === isbnUnderTest).length;

    // STEP 1 - Create a temporary user that will later be deleted/disabled
    const tempUserName = `deleted_user_${Date.now()}`;
    const tempPassword = 'Password123!';

      const createUserResp = await request.post('/Account/v1/User', {
      data: { userName: tempUserName, password: tempPassword },
    });

    expect(createUserResp.status(), 'Temporary user creation should succeed').toBe(201);
    const { userID: tempUserId } = await createUserResp.json();
    expect(tempUserId, 'Temporary userId should be returned').toBeTruthy();

    // Generate a token for this temporary user (used both for delete and the failing BookStore call)
      const generateTokenResp = await request.post('/Account/v1/GenerateToken', {
      data: { userName: tempUserName, password: tempPassword },
    });

    expect(generateTokenResp.status(), 'Token generation for temporary user should succeed').toBe(200);
    const { token: tempToken } = await generateTokenResp.json();
    expect(tempToken, 'Token for temporary user should be returned').toBeTruthy();

    // STEP 2 - Delete (or effectively disable) this temporary user
      const deleteUserResp = await request.delete(`/Account/v1/User/${tempUserId}`, {
        headers: {
          Authorization: `Bearer ${tempToken}`,
        },
      });

    expect(deleteUserResp.status(), 'Deleting the temporary user should return 2xx').toBeGreaterThanOrEqual(200);
    expect(deleteUserResp.status()).toBeLessThan(300);

    // STEP 3 - Attempt to add a book for this deleted/disabled user with the (previously valid) bearer token
      const addBookResp = await request.post('/BookStore/v1/Books', {
      headers: {
        Authorization: `Bearer ${tempToken}`,
        'Content-Type': 'application/json',
      },
      data: {
        userId: tempUserId,
        collectionOfIsbns: [{ isbn: isbnUnderTest }],
      },
    });

    const status = addBookResp.status();
    expect(status, 'Add book for deleted/disabled user should return 4xx').toBeGreaterThanOrEqual(400);
    expect(status).toBeLessThan(500);

    const errorText = await addBookResp.text();
    expect(errorText, 'Error response body should not be empty').not.toBe('');

    let errorBody = null;
    try {
      errorBody = JSON.parse(errorText);
    } catch {
      // If body is not JSON, we still consider the 4xx with non-empty body acceptable
    }

    if (errorBody && typeof errorBody === 'object') {
      expect(errorBody.message, 'Error message should be present for invalid/deleted user').toBeTruthy();
    }

    // STEP 4 - Verify no books are added to the other valid user profile (main user)
    // Use fixture-provided loginToken and userId for the main user
    const mainProfileAfterResp = await request.get(`/Account/v1/User/${userId}`, {
      headers: { Authorization: `Bearer ${loginToken}` },
    });

    expect(mainProfileAfterResp.status(), 'GET for main user profile after action should succeed').toBe(200);
    const mainProfileAfterBody = await mainProfileAfterResp.json();
    const mainBooksAfter = mainProfileAfterBody.books || [];
    const mainIsbnsAfter = mainBooksAfter.map((b) => b.isbn);
    const mainCountAfter = mainIsbnsAfter.filter((v) => v === isbnUnderTest).length;

    // Ensure that the number of occurrences of the tested ISBN did not increase
    expect(mainCountAfter, 'No additional copies of the test ISBN should be added to other users').toBe(
      mainCountBefore
    );
  });
});
