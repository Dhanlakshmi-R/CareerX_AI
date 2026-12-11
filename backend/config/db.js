import dns from 'node:dns';
import mongoose from 'mongoose';

export const connectDB = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is not configured');
  }

  // Some networks refuse SRV lookups even though normal DNS works, which
  // prevents `mongodb+srv://` URIs (MongoDB Atlas) from resolving. Setting
  // MONGO_DNS_SERVERS (for example 8.8.8.8,1.1.1.1) gives the driver a
  // reliable resolver without changing the connection string.
  const dnsServers = String(process.env.MONGO_DNS_SERVERS || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  if (dnsServers.length) {
    dns.setServers(dnsServers);
  }

  mongoose.set('strictQuery', true);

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
