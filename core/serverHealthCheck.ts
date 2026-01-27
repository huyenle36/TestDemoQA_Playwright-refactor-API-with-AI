import { request } from '@playwright/test';

/**
 * Checks if the demoqa.com server is healthy by verifying multiple critical endpoints.
 * Returns true if all endpoints are healthy, false otherwise.
 */
export async function isDemoQAServerHealthy(): Promise<boolean> {
  const requestContext = await request.newContext();
  let allHealthy = true;
  const results: { endpoint: string, status: number, ok: boolean }[] = [];
  try {
    // 1. Check /BookStore/v1/Books (GET)
    const booksResp = await requestContext.get('https://demoqa.com/BookStore/v1/Books');
    results.push({ endpoint: '/BookStore/v1/Books', status: booksResp.status(), ok: booksResp.status() === 200 });
    if (booksResp.status() !== 200) allHealthy = false;

    // 2. Check /Account/v1/GenerateToken (POST, with dummy user)
    const tokenResp = await requestContext.post('https://demoqa.com/Account/v1/GenerateToken', {
      data: { userName: 'dummyuser', password: 'DummyPass123!' },
      headers: { 'Content-Type': 'application/json' },
    });
    results.push({ endpoint: '/Account/v1/GenerateToken', status: tokenResp.status(), ok: tokenResp.status() < 500 });
    if (tokenResp.status() >= 500) allHealthy = false;

    // 3. Check /Account/v1/Login (POST, with dummy user)
    const loginResp = await requestContext.post('https://demoqa.com/Account/v1/Login', {
      data: { userName: 'dummyuser', password: 'DummyPass123!' },
      headers: { 'Content-Type': 'application/json' },
    });
    results.push({ endpoint: '/Account/v1/Login', status: loginResp.status(), ok: loginResp.status() < 500 });
    if (loginResp.status() >= 500) allHealthy = false;

    // 4. Check /Account/v1/User/00000000-0000-0000-0000-000000000000 (GET, non-existent user)
    const userResp = await requestContext.get('https://demoqa.com/Account/v1/User/00000000-0000-0000-0000-000000000000');
    results.push({ endpoint: '/Account/v1/User/{dummy}', status: userResp.status(), ok: userResp.status() < 500 });
    if (userResp.status() >= 500) allHealthy = false;

    // Log results for each endpoint
    console.log('DemoQA Health Check Results:');
    for (const r of results) {
      console.log(`  ${r.endpoint}: status=${r.status} healthy=${r.ok}`);
    }

    await requestContext.dispose();
    return allHealthy;
  } catch (err) {
    await requestContext.dispose();
    console.error('Health check error:', err);
    return false;
  }
}
