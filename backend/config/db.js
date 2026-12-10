import mongoose from 'mongoose';

export const connectDB = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is not configured');
  }

  mongoose.set('strictQuery', true);
  // Treat any filter value that looks like an operator object as a literal.
  // Controllers already validate identifiers; this is defence in depth against
  // NoSQL operator injection through untyped request payloads.
  mongoose.set('sanitizeFilter', true);

  mongoose.connection.on('error', (error) => {
    // Never include the connection string here: it may contain credentials.
    console.error(`MongoDB connection error: ${error.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected');
  });

  const conn = await mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
};
