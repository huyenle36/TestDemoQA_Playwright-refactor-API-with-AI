import { expect } from '@playwright/test';
import { test } from '../../fixtures/api/base-precondition-fixture';

// API test: delete a book from user profile
// Preconditions: the target book is already added to the profile

test.describe('BookStore API - delete book', () => {
  test('Delete book from user profile via API', async ({ request, loginToken, userId, addBook }) => {
    // Khai báo isbn và bookTitle từ testdata hoặc fixture
    const bookTitle = 'Learning JavaScript Design Patterns';
    const booksData = require('../../testdata/books.data.json');
    const isbn = booksData[bookTitle];
    expect(isbn, `Book ISBN not found for: ${bookTitle}`).toBeDefined();

    // 1. Ensure book is present in profile (precondition)
    const profileResp = await request.get(`/Account/v1/User/${userId}`, {
      headers: { Authorization: `Bearer ${loginToken}` }
    });
    expect(profileResp.status(), 'Profile GET should succeed').toBe(200);
    const profileBody = await profileResp.json();
    const hasBook = Array.isArray(profileBody.books) && profileBody.books.some(b => b.isbn === isbn);
    if (!hasBook) {
      // Add book if not present
      const addBookResp = await addBook(request, userId, loginToken, isbn);
      expect(addBookResp.status(), 'Add book precondition should succeed').toBe(201);
      console.log(`\tPrecondition: Book added to profile for delete test.`);
    } else {
      console.log(`\tPrecondition: Book already present in profile.`);
    }

    // 2. Delete book from profile
    console.log(`STEP 2 - Delete book from profile. Title="${bookTitle}", ISBN=${isbn}`);
    const deleteResp = await request.delete(
      '/BookStore/v1/Book',
      {
        headers: {
          Authorization: `Bearer ${loginToken}`,
          'Content-Type': 'application/json',
        },
        data: {
          userId,
          isbn,
        },
      }
    );

    expect(deleteResp.status(), 'Expected successful delete (204)').toBe(204);
    console.log(`\tDelete response status: ${deleteResp.status()}`);

    // 3. Optionally verify by trying to delete again (should fail)
    console.log('STEP 3 - Verify delete by calling DELETE again (should fail)');
    const secondDeleteResp = await request.delete(
      '/BookStore/v1/Book',
      {
        headers: {
          Authorization: `Bearer ${loginToken}`,
          'Content-Type': 'application/json',
        },
        data: {
          userId,
          isbn,
        },
      }
    );

    expect(
      [400, 404, 409].includes(secondDeleteResp.status()),
      'Second delete should not be successful'
    ).toBeTruthy();
    console.log(`\tSecond delete response status: ${secondDeleteResp.status()}`);
  });
});
