import { test, expect } from '../../fixtures/demoqa-fixture';
import deleteData from '../../testdata/delete.data.json';

test('Delete book successfully (POM)', async ({ authenticatedPage, profilePage }) => {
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
