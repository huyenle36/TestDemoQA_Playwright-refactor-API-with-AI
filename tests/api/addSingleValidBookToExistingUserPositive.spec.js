import { expect } from '@playwright/test';
import books from '../../testdata/books.data.json';

// Chọn một ISBN hợp lệ và tiêu đề sách từ test data
const bookTitle = Object.keys(books)[0];
const isbn = books[bookTitle];
import { test } from '../../fixtures/api/base-precondition-fixture';

// TC_308893_AC1_Add_single_valid_book_to_existing_user (Work item 309145)
// Preconditions (from ADO):
// - userId_existing_with_books exists and is authenticated (valid Bearer token).
// - This user already has at least one book in their profile.
// - valid_isbn_1 exists in the global catalog and is not yet in this user's profile.
test.describe('[PBI_308893] BookStore API - add single valid book to existing user', () => {
  test('[PBI_308893][TC_309145] Add single valid book to existing user profile', async ({ request, loginToken, userId, cleanupBooks }) => {
    expect(isbn, `Book ISBN not found for: ${bookTitle}`).toBeDefined();

    // Ensure precondition: this specific ISBN is not yet in the user's profile
    const profileInitialResp = await request.get(
      `https://demoqa.com/Account/v1/User/${userId}`,
      {
        headers: { Authorization: `Bearer ${loginToken}` },
      }
    );
    expect(profileInitialResp.status(), 'Initial GET user profile should succeed').toBe(200);
    const profileInitialBody = await profileInitialResp.json();
    const booksInitial = profileInitialBody.books || [];

    for (const book of booksInitial) {
      if (book.isbn === isbn) {
        const deleteResp = await request.delete(
          'https://demoqa.com/BookStore/v1/Book',
          {
            headers: {
              Authorization: `Bearer ${loginToken}`,
              'Content-Type': 'application/json',
            },
            data: {
              userId,
              isbn: book.isbn,
            },
          }
        );
        expect(deleteResp.status(), 'Precondition cleanup delete should return 204').toBe(204);
      }
    }

    const profileBeforeResp = await request.get(
      `https://demoqa.com/Account/v1/User/${userId}`,
      {
        headers: { Authorization: `Bearer ${loginToken}` },
      }
    );
    expect(profileBeforeResp.status(), 'Precondition GET user profile should succeed').toBe(200);
    const profileBeforeBody = await profileBeforeResp.json();
    const isbnsBefore = (profileBeforeBody.books || []).map(b => b.isbn);
    expect(isbnsBefore.includes(isbn), 'Precondition: ISBN under test must not yet exist').toBeFalsy();

    // STEP 2 - Send POST /BookStore/v1/Books with single valid ISBN for this existing user
    const addBookResp = await request.post('https://demoqa.com/BookStore/v1/Books', {
      headers: { Authorization: `Bearer ${loginToken}` },
      data: {
        userId,
        collectionOfIsbns: [{ isbn }],
      },
    });

    expect(addBookResp.status(), 'Add book should return 201 Created').toBe(201);

    // STEP 3 - Retrieve user profile via GET and inspect book list
    const profileResp = await request.get(
      `https://demoqa.com/Account/v1/User/${userId}`,
      {
        headers: { Authorization: `Bearer ${loginToken}` },
      }
    );

    expect(profileResp.status(), 'GET user profile should succeed').toBe(200);
    const profileBody = await profileResp.json();
    const bookIsbns = (profileBody.books ?? []).map(b => b.isbn);

    // Validate: profile contains the new ISBN at least once (ADO expects "added")
    const occurrencesOfNewIsbn = bookIsbns.filter(x => x === isbn).length;
    expect(occurrencesOfNewIsbn, 'New ISBN should be present in profile').toBeGreaterThan(0);

    // Cleanup: remove the book we added so the profile is restored
    const cleanupResp = await request.delete('https://demoqa.com/BookStore/v1/Book', {
      headers: {
        Authorization: `Bearer ${loginToken}`,
        'Content-Type': 'application/json',
      },
      data: {
        userId,
        isbn,
      },
    });
    expect(cleanupResp.status(), 'Cleanup delete should return 204').toBe(204);
  });
});
