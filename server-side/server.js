import 'dotenv/config';
import app from './app.js';
import connectDB from './config/db.js';
import { seedAdmin } from './seeds/adminSeed.js';

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    await seedAdmin();

    app.listen(PORT, () => {
      console.log(`CampusConnect backend server listening on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start CampusConnect backend:', err.message);
    process.exit(1);
  }
}

startServer();
