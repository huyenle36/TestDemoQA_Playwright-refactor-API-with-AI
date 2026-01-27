const { isDemoQAServerHealthy } = require('./serverHealthCheck.ts');

(async () => {
  const healthy = await isDemoQAServerHealthy();
  console.log('DemoQA server healthy:', healthy);
  process.exit(healthy ? 0 : 1);
})();
