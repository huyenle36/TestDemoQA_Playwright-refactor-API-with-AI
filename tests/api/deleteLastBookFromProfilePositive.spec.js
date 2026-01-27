// [PBI_308878][TC_309746]
// Remove last remaining book from user profile via API

const { test, expect } = require('@playwright/test');
const { login, isbn } = require('./bookStoreApiHelper');

const BASE_URL = 'https://demoqa.com';

// Helper to ensure the user profile has exactly one book with target ISBN
async function ensureProfileHasExactlyOneBook(request, userId, token, targetIsbn) {
  const authHeader = { Authorization: `Bearer ${token}` };

  // Get current profile
  const profileResponse = await request.get(`${BASE_URL}/Account/v1/User/${userId}`, {
    headers: authHeader,
  });
  expect(profileResponse.status(), 'Initial profile GET should succeed').toBe(200);
  const profile = await profileResponse.json();
  const currentBooks = Array.isArray(profile.books) ? profile.books : [];

  // Delete all books that are not the target ISBN
  for (const book of currentBooks) {
    if (book.isbn !== targetIsbn) {
      const deleteResponse = await request.delete(`${BASE_URL}/BookStore/v1/Book`, {
        headers: {
          ...authHeader,
          'Content-Type': 'application/json',
        },
        data: {
          userId,
          isbn: book.isbn,
        },
      });
      expect(deleteResponse.status(), 'Delete non-target book should succeed').toBeLessThan(400);
    }
  }

  // Refresh profile after deletions
  const profileAfterDeletionResponse = await request.get(`${BASE_URL}/Account/v1/User/${userId}`, {
    headers: authHeader,
  });
  expect(profileAfterDeletionResponse.status(), 'Profile GET after cleanup should succeed').toBe(200);
  const profileAfterDeletion = await profileAfterDeletionResponse.json();
  let booksAfterCleanup = Array.isArray(profileAfterDeletion.books) ? profileAfterDeletion.books : [];

  // Ensure the target ISBN exists; if not, add it
  const hasTargetIsbn = booksAfterCleanup.some((b) => b.isbn === targetIsbn);
  if (!hasTargetIsbn) {
    const addResponse = await request.post(`${BASE_URL}/BookStore/v1/Books`, {
      headers: {
        ...authHeader,
        'Content-Type': 'application/json',
      },
      data: {
        userId,
        collectionOfIsbns: [{ isbn: targetIsbn }],
      },
    });
    expect(addResponse.status(), 'Add target book should succeed').toBe(201);
  }

  // Final check: profile must have exactly one book and it must be target ISBN
  const finalProfileResponse = await request.get(`${BASE_URL}/Account/v1/User/${userId}`, {
    headers: authHeader,
  });
  expect(finalProfileResponse.status(), 'Final profile GET should succeed').toBe(200);
  const finalProfile = await finalProfileResponse.json();
  const finalBooks = Array.isArray(finalProfile.books) ? finalProfile.books : [];

  expect(finalBooks.length, 'Profile should contain exactly one book').toBe(1);
  expect(finalBooks[0].isbn, 'The single book should have target ISBN').toBe(targetIsbn);
}

//
// Test Case: TC_309746 - Remove last book from profile
// Covers AC1 edge case: user has exactly one book, which is removed
//

test.describe('[PBI_308878] BookStore API - remove existing book from user profile', () => {
  test('[PBI_308878][TC_309746] Remove last remaining book from user profile via API', async ({ request }) => {
    // STEP 1 - Login to BookStore API
    const loginResp = await login(request);
    expect(loginResp.status(), 'Login should succeed').toBe(200);
    const loginBody = await loginResp.json();
    const { token, userId } = loginBody;
    expect(token, 'Token should be defined').toBeTruthy();
    expect(userId, 'UserId should be defined').toBeTruthy();

    const targetIsbn = isbn;

    // STEP 2 - Ensure precondition: profile has exactly one book with target ISBN
    await ensureProfileHasExactlyOneBook(request, userId, token, targetIsbn);

    const authHeader = { Authorization: `Bearer ${token}` };

    // STEP 3 - Delete the last remaining book from profile
    const deleteResponse = await request.delete(`${BASE_URL}/BookStore/v1/Book`, {
      headers: {
        ...authHeader,
        'Content-Type': 'application/json',
      },
      data: {
        userId,
        isbn: targetIsbn,
      },
    });

    // Expected: API returns success status (typically 204 No Content)
    expect(deleteResponse.status(), 'Delete last book should return success status').toBe(204);

    // STEP 4 - Verify profile is now empty
    const profileResponse = await request.get(`${BASE_URL}/Account/v1/User/${userId}`, {
      headers: authHeader,
    });
    expect(profileResponse.status(), 'Profile GET after delete should succeed').toBe(200);
    const profile = await profileResponse.json();
    const books = Array.isArray(profile.books) ? profile.books : [];

    // Expected: books list is empty (no books remain in the profile)
    expect(books.length, 'Profile should be empty after deleting last book').toBe(0);
  });
});
