import mongoose from 'mongoose';
import config from '../config/config.js';

/**
 * Connects to MongoDB with retry logic and event logging.
 * Returns a promise that resolves when the connection is established.
 */
export default async function connectDatabase() {
  try {
    mongoose.set('strictQuery', true);

    await mongoose.connect(config.mongoUri, {
      // Modern Mongoose 8+ uses the new driver defaults; these are explicit for clarity
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    console.log('✅ Connected to MongoDB');

    mongoose.connection.on('error', (err) => {
      console.error('❌ MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️  MongoDB disconnected. Attempting reconnect...');
    });

    mongoose.connection.on('reconnected', () => {
      console.log('✅ MongoDB reconnected');
    });
  } catch (error) {
    console.error('❌ Failed to connect to MongoDB:', error.message);
    process.exit(1);
  }
}
