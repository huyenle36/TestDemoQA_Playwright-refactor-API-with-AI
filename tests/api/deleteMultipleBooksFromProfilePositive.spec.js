// [PBI_308878][TC_309747]
// Remove multiple existing books from user profile sequentially via API

import { expect } from '@playwright/test';
import { test } from '../../fixtures/api/base-precondition-fixture';




//
// Test Case: TC_309747 - Remove multiple books sequentially from profile
// Covers AC1 edge case: user has multiple books, two are removed, one remains
//

test.describe('[PBI_308878] BookStore API - remove existing book from user profile', () => {
  test('[PBI_308878][TC_309747] Remove multiple books sequentially from user profile via API', async ({ request, loginToken, userId, addBooks }) => {
    // STEP 1 - Ensure precondition: profile has at least three books (using fixture's addBooks)
    const knownIsbns = [
      '9781449337711', // Designing Evolvable Web APIs with ASP.NET
      '9781449325862', // Git Pocket Guide
      '9781491950296', // Programming JavaScript Applications
    ];
    await addBooks(knownIsbns); // fixture-provided helper

    // Get all books in profile
    const authHeader = { Authorization: `Bearer ${loginToken}` };
    const profileResp = await request.get(`https://demoqa.com/Account/v1/User/${userId}`, {
      headers: authHeader,
    });
    expect(profileResp.status(), 'Profile GET should succeed').toBe(200);
    const profile = await profileResp.json();
    const allIsbns = Array.isArray(profile.books) ? profile.books.map((b) => b.isbn) : [];
    expect(allIsbns.length, 'Profile should contain at least three books').toBeGreaterThanOrEqual(3);

    // Choose two isbns to delete and one to keep
    const deleteIsbns = allIsbns.slice(0, 2);
    const shouldRemain = allIsbns[2];

    // STEP 2 - Delete first book
    const deleteFirstResp = await request.delete(`https://demoqa.com/BookStore/v1/Book`, {
      headers: {
        ...authHeader,
        'Content-Type': 'application/json',
      },
      data: {
        userId,
        isbn: deleteIsbns[0],
      },
    });
    expect(deleteFirstResp.status(), 'First delete should return success status').toBe(204);

    // STEP 3 - Delete second book
    const deleteSecondResp = await request.delete(`https://demoqa.com/BookStore/v1/Book`, {
      headers: {
        ...authHeader,
        'Content-Type': 'application/json',
      },
      data: {
        userId,
        isbn: deleteIsbns[1],
      },
    });
    expect(deleteSecondResp.status(), 'Second delete should return success status').toBe(204);

    // STEP 4 - Verify both deleted books are gone and at least one book remains
    const afterProfileResp = await request.get(`https://demoqa.com/Account/v1/User/${userId}`, {
      headers: authHeader,
    });
    expect(afterProfileResp.status(), 'Profile GET after deletes should succeed').toBe(200);
    const afterProfile = await afterProfileResp.json();
    const books = Array.isArray(afterProfile.books) ? afterProfile.books : [];
    const remainingIsbns = books.map((b) => b.isbn);
    expect(remainingIsbns, 'Deleted ISBNs should no longer be in profile').not.toContain(deleteIsbns[0]);
    expect(remainingIsbns, 'Deleted ISBNs should no longer be in profile').not.toContain(deleteIsbns[1]);
    expect(remainingIsbns.length, 'At least one book should remain in the profile').toBeGreaterThanOrEqual(1);
    expect(remainingIsbns, 'The remaining ISBN should still be present').toContain(shouldRemain);
  });
});
