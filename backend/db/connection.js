/**
 * MongoDB connection via Mongoose.
 * Set MONGODB_URI in .env  →  defaults to local instance on port 27017.
 */
const mongoose = require('mongoose');

let connected = false;

async function connectDB() {
  if (connected) return;
  if (process.env.NODE_ENV === 'production' && !process.env.MONGODB_URI) {
    console.error('  ✗ MONGODB_URI must be set explicitly in production.');
    process.exit(1);
  }
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/chroma-ator';
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    connected = true;
    const display = uri.replace(/\/\/[^@]+@/, '//<credentials>@');
    console.log(`  ✓ MongoDB connected → ${display}`);
  } catch (err) {
    console.error('  ✗ MongoDB connection failed:', err.message);
    console.error('    Set MONGODB_URI in .env or start a local MongoDB instance.');
    process.exit(1);
  }
  mongoose.connection.on('disconnected', () => {
    connected = false;
    console.warn('  ⚠ MongoDB disconnected');
  });
}

module.exports = connectDB;
