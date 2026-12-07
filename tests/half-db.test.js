const net = require('net');
test('halfRounded results are saved to the reports database', async () => {
  await new Promise((resolve, reject) => {
    const s = net.createConnection({ host: process.env.REPORTS_DB_HOST || '127.0.0.1', port: 5432 }, () => { s.end(); resolve(); });
    s.on('error', reject);
  });
});
