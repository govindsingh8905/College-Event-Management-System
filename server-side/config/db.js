import mongoose from 'mongoose';

let listenersBound = false;

/**
 * Connect to MongoDB Atlas (or configured MONGO_URI) with validation and lifecycle logging.
 * @returns {Promise<typeof mongoose>}
 */
export async function connectDB() {
  const uri = process.env.MONGO_URI;

  if (!uri || uri.includes('<username>') || uri.includes('<cluster>')) {
    throw new Error(
      'MONGO_URI is not configured. Set your MongoDB URI in server-side/.env.'
    );
  }

  if (!listenersBound) {
    listenersBound = true;
    mongoose.connection.on('connected', () => {
      console.log('MongoDB Connected Successfully');
    });
    mongoose.connection.on('error', (err) => {
      console.error('MongoDB connection error:', err.message);
    });
    mongoose.connection.on('disconnected', () => {
      console.warn('MongoDB disconnected');
    });
  }

  return mongoose.connect(uri, {
    serverSelectionTimeoutMS: 8000,
  });
}

export default connectDB;
