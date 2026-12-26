const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/hampers_and_hugs');
    console.log(` MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(` Error connecting to MongoDB: ${error.message}`);
    // Instead of exiting, we allow server to run with informative warnings
    console.warn('⚠️ Server running, but MongoDB connection failed. Please ensure mongod service is active.');
  }
};

module.exports = connectDB;
