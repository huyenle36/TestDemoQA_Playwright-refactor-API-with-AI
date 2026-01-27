import { test as base } from '@playwright/test';
import { loginWithRetry, BOOKS, isbn } from '../../tests/api/bookStoreApiHelper';

/**
 * API fixture for common preconditions: login, add book, cleanup.
 * Usage: import { test } from '../../fixtures/api/base-precondition-fixture';
 */

export const test = base.extend<{ 
  loginToken: string;
  userId: string;
  addBook: (request: any, userId: string, token: string, isbn: string) => Promise<any>;
  addBooks: (isbns: string[]) => Promise<void>;
  cleanupBooks: (request: any, userId: string, token: string) => Promise<any>;
}>({
  // Login and provide token and userId
  loginToken: async ({ request }, use) => {
    const resp = await loginWithRetry(request);
    const body = await resp.json();
    await use(body.token);
  },
  userId: async ({ request }, use) => {
    const resp = await loginWithRetry(request);
    const body = await resp.json();
    await use(body.userId);
  },

  // Add a book to user collection
  addBook: async ({ request }, use) => {
    async function addBook(request: any, userId: string, token: string, isbn: string) {
      return await request.post('/BookStore/v1/Books', {
        headers: { Authorization: `Bearer ${token}` },
        data: {
          userId,
          collectionOfIsbns: [{ isbn }],
        },
      });
    }
    await use(addBook);
  },

  // Add multiple books to user collection
  addBooks: async ({ request, userId, loginToken }, use) => {
    async function addBooks(isbns: string[]) {
      if (!isbns || isbns.length === 0) return;
      await request.post('/BookStore/v1/Books', {
        headers: { Authorization: `Bearer ${loginToken}` },
        data: {
          userId,
          collectionOfIsbns: isbns.map(isbn => ({ isbn })),
        },
      });
    }
    await use(addBooks);
  },

  // Cleanup all books from user collection
  cleanupBooks: async ({ request }, use) => {
    async function cleanupBooks(request: any, userId: string, token: string) {
      return await request.delete('/BookStore/v1/Books', {
        headers: { Authorization: `Bearer ${token}` },
        data: { userId },
      });
    }
    await use(cleanupBooks);
  },
});
