const mongoose = require('mongoose');

// The address of the database (connection string from MongoDB Atlas)
const DB_URI = 'mongodb+srv://t0556745207_db_user:mnoqtxyaqQYDNzZc@cluster0.wworsxz.mongodb.net/library?retryWrites=true&w=majority';

const connectDB = async () => {
  await mongoose.connect(DB_URI);
  console.log('Connected to MongoDB');
};

module.exports = connectDB;
