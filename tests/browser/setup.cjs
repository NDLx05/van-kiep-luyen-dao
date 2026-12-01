const { createServer } = require('../../tools/serve.cjs');
module.exports = async () => {
  // Cùng tiến trình runner để không phụ thuộc taskkill/shell khi dọn trên Windows.
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(4173, '127.0.0.1', resolve);
  });
  return async () => {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  };
};
