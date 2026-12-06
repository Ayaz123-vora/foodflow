require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5005;

connectDB().then(() => {
  const server = app.listen(PORT, () => {
    console.log(`FoodFlow server running on http://localhost:${PORT}`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `Port ${PORT} is already in use by another process. Stop that process or change PORT in server/.env.`
      );
      process.exit(1);
    }
    throw err;
  });
});
