const mongoose = require('mongoose');

// Supplier details (name, phone, email) - an embedded object inside each book
const supplierSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true },
    phone: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
  },
  { _id: false },
);

// One borrow record: when the book was borrowed and by which user
const borrowSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true },
    userCode: { type: Number, required: true },
  },
  { _id: false },
);

const bookSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    categories: { type: [String], default: [] },
    supplier: { type: supplierSchema },

    // Kept from stages 1-2 so borrowing and returning keep working on the DB
    isBorrowed: { type: Boolean, default: false },
    borrows: { type: [borrowSchema], default: [] },
  },
  { versionKey: false },
);

module.exports = mongoose.model('Book', bookSchema);
