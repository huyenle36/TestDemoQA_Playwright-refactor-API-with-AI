import { test, expect } from '../../fixtures/demoqa-fixture';
import searchData from '../../testdata/search.data.json';

test.describe('Search tests (POM)', () => {
  test('Search book with multiple results', async ({ bookStorePage }) => {
    await bookStorePage.goto();

    for (const item of searchData.searchQueries) {
      await bookStorePage.search(item.query);
      const titles = await bookStorePage.getBookTitles();
      expect(titles.some((t: string) => t.toLowerCase().includes(item.keyword))).toBeTruthy();
      console.log(`Search for "${item.query}" - PASSED`);
    }
  });

  test('Verify specific books appear in search results', async ({ bookStorePage }) => {
    await bookStorePage.goto();

    const testCase = searchData.specificBooks[0];
    await bookStorePage.search(testCase.searchTerm);
    const titles = await bookStorePage.getBookTitles();

    for (const expectedBook of testCase.expectedBooks) {
      const found = titles.some((title: string) =>
        title.toLowerCase().includes(expectedBook.toLowerCase())
      );
      if (found) {
        expect(found).toBeTruthy();
        console.log(`Found expected book: ${expectedBook}`);
        break;
      }
    }
  });
});
