const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI is not defined in .env. Please add your MongoDB Atlas URI.');
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });
};

module.exports = connectDB;
