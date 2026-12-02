import mongoose from 'mongoose';

/**
 * Connect to MongoDB using Mongoose.
 * Throws if MONGODB_URI is not configured so startup fails explicitly.
 */
export async function connectDatabase(uri) {
  if (!uri) {
    throw new Error('MONGODB_URI is not set. Configure it in backend/.env.');
  }
  await mongoose.connect(uri);
  return mongoose.connection;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function getDatabaseStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] || 'unknown';
}
