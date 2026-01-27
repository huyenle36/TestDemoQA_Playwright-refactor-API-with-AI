import { test, expect } from '../../fixtures/demoqa-fixture';
import { request as playwrightRequest } from '@playwright/test';
import deleteData from '../../testdata/delete.data.json';
import { login, BOOKS } from '../api/bookStoreApiHelper';

test('Delete book successfully (POM)', async ({ authenticatedPage, profilePage }) => {
  // --- Precondition: Ensure book exists in profile (via API) ---
  const requestContext = await playwrightRequest.newContext();
  const loginResp = await login(requestContext);
  expect(loginResp.status()).toBe(200);
  const { token, userId } = await loginResp.json();
  // Check if book is present
  const profileResp = await requestContext.get(`/Account/v1/User/${userId}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  expect(profileResp.status()).toBe(200);
  const profileBody = await profileResp.json();
  const isbn = BOOKS[deleteData.bookToDelete];
  const hasBook = Array.isArray(profileBody.books) && profileBody.books.some(b => b.isbn === isbn);
  if (!hasBook && isbn) {
    const addBookResp = await requestContext.post('/BookStore/v1/Books', {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        userId,
        collectionOfIsbns: [{ isbn }],
      },
    });
    expect(addBookResp.status()).toBe(201);
    console.log('Precondition: Book added to profile for UI delete test.');
  } else {
    console.log('Precondition: Book already present in profile for UI delete test.');
  }
  await requestContext.dispose();

  // Page is already authenticated, just use it
  // Search for the book to verify it exists
  await profilePage.search(deleteData.bookToDelete);
  let titles = await profilePage.getBookTitles();
  const bookFound = titles.some((title: string) =>
    title.toLowerCase().includes(deleteData.bookToDelete.toLowerCase())
  );
  expect(bookFound).toBeTruthy();
  console.log(`Book found in profile: ${deleteData.bookToDelete}`);

  // Delete the book
  await profilePage.deleteFirstBook();

  // Verify the book is deleted
  await profilePage.search(deleteData.bookToDelete);
  const rows = authenticatedPage.locator('[role="row"]');
  const rowCount = await rows.count();

  if (rowCount > 0) {
    titles = await profilePage.getBookTitles();
    const bookStillExists = titles.some((title: string) =>
      title.toLowerCase().includes(deleteData.bookToDelete.toLowerCase())
    );
    expect(bookStillExists).toBeFalsy();
    console.log('Book successfully deleted - not found in search results');
  } else {
    expect(rowCount).toBe(0);
    console.log('Book successfully deleted - no books in results');
  }
});
