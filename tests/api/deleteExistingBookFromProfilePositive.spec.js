import { expect } from '@playwright/test';
import { test } from '../../fixtures/api/base-precondition-fixture';
import { isbn, bookTitle } from './bookStoreApiHelper';

// TC_308878_AC1_Remove_Existing_Book_Success (Work item 309745)
// Preconditions (from ADO):
// - A user exists with a valid userId.
// - The user's profile currently contains a book with isbn = {existingIsbn}.
// - A valid JWT token for this user is available.
// - BookStore API is up and reachable.
//
// This automation enforces the precondition by ensuring the target ISBN is present
// before executing the DELETE, then verifies it has been removed.

test.describe('[PBI_308878] BookStore API - remove existing book from user profile', () => {
  test('[PBI_308878][TC_309745] Remove existing book from user profile via API', async ({ request, loginToken, userId, addBook }) => {
    expect(isbn, `Book ISBN not found for: ${bookTitle}`).toBeDefined();

    // STEP 2 - Ensure precondition: user profile contains the target ISBN
    let profileResp = await request.get(
      `https://demoqa.com/Account/v1/User/${userId}`,
      {
        headers: { Authorization: `Bearer ${loginToken}` },
      }
    );
    expect(profileResp.status(), 'Initial GET user profile should succeed').toBe(200);
    let profileBody = await profileResp.json();
    let books = profileBody.books || [];

    const hasTargetIsbn = books.some(b => b.isbn === isbn);

    if (!hasTargetIsbn) {
      const addBookResp = await addBook(request, userId, loginToken, isbn);
      expect(addBookResp.status(), 'Precondition add book should return 201').toBe(201);
      // Re-fetch profile to confirm presence
      profileResp = await request.get(
        `https://demoqa.com/Account/v1/User/${userId}`,
        {
          headers: { Authorization: `Bearer ${loginToken}` },
        }
      );
      expect(profileResp.status(), 'GET user profile after add should succeed').toBe(200);
      profileBody = await profileResp.json();
      books = profileBody.books || [];
    }

    const preDeleteHasIsbn = books.some(b => b.isbn === isbn);
    expect(preDeleteHasIsbn, 'Precondition: profile must contain the target ISBN before delete').toBeTruthy();

    // STEP 3 - Send DELETE /BookStore/v1/Book to remove the existing book
    const deleteResp = await request.delete('https://demoqa.com/BookStore/v1/Book', {
      headers: {
        Authorization: `Bearer ${loginToken}`,
        'Content-Type': 'application/json',
      },
      data: {
        userId,
        isbn,
      },
    });

    expect(deleteResp.status(), 'DELETE should return expected success status (204)').toBe(204);

    // STEP 4 - Verify the book has been removed from the user profile
    const profileAfterResp = await request.get(
      `https://demoqa.com/Account/v1/User/${userId}`,
      {
        headers: { Authorization: `Bearer ${loginToken}` },
      }
    );
    expect(profileAfterResp.status(), 'GET user profile after delete should succeed').toBe(200);

    const profileAfterBody = await profileAfterResp.json();
    const booksAfter = profileAfterBody.books || [];
    const stillHasIsbn = booksAfter.some(b => b.isbn === isbn);

    expect(stillHasIsbn, 'After delete, the target ISBN should no longer be present in profile').toBeFalsy();
  });
});
