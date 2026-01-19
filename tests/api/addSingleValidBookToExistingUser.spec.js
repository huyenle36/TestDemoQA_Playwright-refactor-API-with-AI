import { test, expect, request as playwrightRequest } from '@playwright/test';
import { login, isbn, bookTitle } from './bookStoreApiHelper';

// TC_308893_AC1_Add_single_valid_book_to_existing_user (Work item 309145)
// Preconditions (from ADO):
// - userId_existing_with_books exists and is authenticated (valid Bearer token).
// - This user already has at least one book in their profile.
// - valid_isbn_1 exists in the global catalog and is not yet in this user's profile.
test.describe('[PBI_308893] BookStore API - add single valid book to existing user', () => {
  test('[PBI_308893][TC_309145] Add single valid book to existing user profile', async () => {
    expect(isbn, `Book ISBN not found for: ${bookTitle}`).toBeDefined();

    const requestContext = await playwrightRequest.newContext();

    // STEP 1 - Login as existing user to get token and userId
    const loginResp = await login(requestContext);
    expect(loginResp.status(), 'Login should succeed for existing user').toBe(200);
    const { token, userId } = await loginResp.json();
    expect(userId, 'Existing userId should be returned').toBeTruthy();

    // Ensure precondition: this specific ISBN is not yet in the user's profile
    const profileInitialResp = await requestContext.get(
      `https://demoqa.com/Account/v1/User/${userId}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    expect(profileInitialResp.status(), 'Initial GET user profile should succeed').toBe(200);
    const profileInitialBody = await profileInitialResp.json();
    const booksInitial = profileInitialBody.books || [];

    for (const book of booksInitial) {
      if (book.isbn === isbn) {
        const deleteResp = await requestContext.delete(
          'https://demoqa.com/BookStore/v1/Book',
          {
            headers: {
              Authorization: `Bearer ${token}`,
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

    const profileBeforeResp = await requestContext.get(
      `https://demoqa.com/Account/v1/User/${userId}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    expect(profileBeforeResp.status(), 'Precondition GET user profile should succeed').toBe(200);
    const profileBeforeBody = await profileBeforeResp.json();
    const isbnsBefore = (profileBeforeBody.books || []).map(b => b.isbn);
    expect(isbnsBefore.includes(isbn), 'Precondition: ISBN under test must not yet exist').toBeFalsy();

    // STEP 2 - Send POST /BookStore/v1/Books with single valid ISBN for this existing user
    const addBookResp = await requestContext.post('https://demoqa.com/BookStore/v1/Books', {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        userId,
        collectionOfIsbns: [{ isbn }],
      },
    });

    expect(addBookResp.status(), 'Add book should return 201 Created').toBe(201);

    // STEP 3 - Retrieve user profile via GET and inspect book list
    const profileResp = await requestContext.get(
      `https://demoqa.com/Account/v1/User/${userId}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    expect(profileResp.status(), 'GET user profile should succeed').toBe(200);
    const profileBody = await profileResp.json();
    const bookIsbns = (profileBody.books ?? []).map(b => b.isbn);

    // Validate: profile contains the new ISBN at least once (ADO expects "added")
    const occurrencesOfNewIsbn = bookIsbns.filter(x => x === isbn).length;
    expect(occurrencesOfNewIsbn, 'New ISBN should be present in profile').toBeGreaterThan(0);

    // Cleanup: remove the book we added so the profile is restored
    const cleanupResp = await requestContext.delete('https://demoqa.com/BookStore/v1/Book', {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      data: {
        userId,
        isbn,
      },
    });
    expect(cleanupResp.status(), 'Cleanup delete should return 204').toBe(204);

    await requestContext.dispose();
  });
});
