import mongoose from 'mongoose';

/**
 * Connect to MongoDB using the configured MONGO_URI.
 */
export const connectDB = async () => {
  const uri = process.env.MONGO_URI || (process.env.NODE_ENV !== 'production' ? 'mongodb://127.0.0.1:27017/auth_system' : '');
  if (!uri) {
    console.error('MongoDB connection error: MONGO_URI environment variable is required in production (e.g., MongoDB Atlas URI).');
    process.exit(1);
  }
  try {
    const conn = await mongoose.connect(uri);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};
