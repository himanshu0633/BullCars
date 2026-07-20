const app = require('./app');
const { connectDb } = require('./config/db');
const env = require('./config/env');

connectDb()
  .then(() => {
    app.listen(env.port, () => {
      console.log(`BullCars Express API running on http://localhost:${env.port}`);
      console.log(`Swagger docs: http://localhost:${env.port}/docs`);
    });
  })
  .catch((error) => {
    console.error('Failed to start server', error);
    process.exit(1);
  });
