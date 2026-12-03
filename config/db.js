const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI is missing - copy .env.example to .env and fill it in');
  }

  await mongoose.connect(uri);
  console.log('Connected to MongoDB');
};

module.exports = connectDB;
