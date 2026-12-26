const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { PUBLIC_DIR } = require('../middlewares/upload');
const Book = require('../models/book.model');
const User = require('../models/user.model');

const { CATEGORIES } = Book;

const MAX_BORROWED_BOOKS = 3;
const LOAN_DAYS = 14;

const httpError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const EDITABLE_FIELDS = ['name', 'price', 'categories', 'supplier'];

const pickEditable = (body = {}) => {
  const data = {};
  EDITABLE_FIELDS.forEach((field) => {
    if (body[field] !== undefined) data[field] = body[field];
  });
  return data;
};

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getAllBooks = async (req, res, next) => {
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 10);
  const { name } = req.query;

  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1) {
    return next(httpError(400, 'page and limit must be positive whole numbers'));
  }

  const filter = typeof name === 'string' && name.trim() !== ''
    ? { name: { $regex: escapeRegex(name.trim()), $options: 'i' } }
    : {};

  try {
    const [books, totalItems] = await Promise.all([
      Book.find(filter).skip((page - 1) * limit).limit(limit),
      Book.countDocuments(filter),
    ]);

    res.json({
      page,
      limit,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
      books,
    });
  } catch (error) {
    next(error);
  }
};

const getBookById = async (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return next(httpError(400, `"${id}" is not a valid book code`));
  }

  try {
    const book = await Book.findById(id);
    if (!book) {
      return next(httpError(404, `Book ${id} not found`));
    }
    res.json(book);
  } catch (error) {
    next(error);
  }
};

const addBook = async (req, res, next) => {
  try {
    const book = await Book.create(pickEditable(req.body));
    res.status(201).json(book);
  } catch (error) {
    next(error);
  }
};

const updateBook = async (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return next(httpError(400, `"${id}" is not a valid book code`));
  }

  const updates = pickEditable(req.body);
  const update = { $set: updates };

  if (req.method === 'PUT' && updates.supplier === undefined) {
    update.$unset = { supplier: 1 };
  }

  try {
    const book = await Book.findByIdAndUpdate(id, update, { new: true, runValidators: true });
    if (!book) {
      return next(httpError(404, `Book ${id} not found`));
    }
    res.json(book);
  } catch (error) {
    next(error);
  }
};

const getBooksByCategory = async (req, res, next) => {
  const category = req.params.category.trim().toLowerCase();
  if (!CATEGORIES.includes(category)) {
    return next(httpError(400, `Unknown category "${category}". Use one of: ${CATEGORIES.join(', ')}`));
  }

  try {
    const books = await Book.find({ categories: category });
    res.json(books);
  } catch (error) {
    next(error);
  }
};

const borrowBook = async (req, res, next) => {
  const { id } = req.params;
  const userId = req.body?.userId ?? req.user.id;
  if (!mongoose.isValidObjectId(id)) {
    return next(httpError(400, `"${id}" is not a valid book code`));
  }

  if (req.user.role !== 'admin' && req.user.id !== userId) {
    return next(httpError(403, 'You can borrow books only for yourself'));
  }

  try {
    const user = await User.findById(userId);
    if (!user) {
      return next(httpError(404, `User ${userId} not found`));
    }

    if (user.borrowedBooks.length >= MAX_BORROWED_BOOKS) {
      return next(httpError(409, `User ${userId} already has ${MAX_BORROWED_BOOKS} borrowed books - return a book first`));
    }

    const book = await Book.findOneAndUpdate(
      { _id: id, isBorrowed: false },
      {
        $set: { isBorrowed: true },
        $push: { borrows: { date: req.currentDate, userId: user._id } },
      },
      { new: true },
    );

    if (!book) {
      const exists = await Book.exists({ _id: id });
      if (!exists) {
        return next(httpError(404, `Book ${id} not found`));
      }
      return next(httpError(409, `Book ${id} is already borrowed`));
    }

    const returnDate = new Date(req.currentDate);
    returnDate.setDate(returnDate.getDate() + LOAN_DAYS);

    await User.updateOne(
      { _id: user._id },
      { $push: { borrowedBooks: { code: book._id, name: book.name, returnDate } } },
    );

    res.json(book);
  } catch (error) {
    next(error);
  }
};

const returnBook = async (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return next(httpError(400, `"${id}" is not a valid book code`));
  }

  try {
    const book = await Book.findOneAndUpdate(
      { _id: id, isBorrowed: true },
      { $set: { isBorrowed: false } },
      { new: true },
    );

    if (!book) {
      const exists = await Book.exists({ _id: id });
      if (!exists) {
        return next(httpError(404, `Book ${id} not found`));
      }
      return next(httpError(409, `Book ${id} is not borrowed`));
    }

    await User.updateMany({}, { $pull: { borrowedBooks: { code: book._id } } });

    res.json(book);
  } catch (error) {
    next(error);
  }
};

const deleteBook = async (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return next(httpError(400, `"${id}" is not a valid book code`));
  }

  try {
    const book = await Book.findByIdAndDelete(id);
    if (!book) {
      return next(httpError(404, `Book ${id} not found`));
    }

    await User.updateMany({}, { $pull: { borrowedBooks: { code: book._id } } });

    res.json({ message: `Book ${id} deleted`, book });
  } catch (error) {
    next(error);
  }
};

const uploadBookImage = async (req, res, next) => {
  const { id } = req.params;

  if (!req.file) {
    return next(httpError(400, 'Send an image file in a form field named "image"'));
  }

  try {
    const imageUrl = `/${req.file.filename}`;

    const oldBook = await Book.findByIdAndUpdate(id, { $set: { image: imageUrl } });

    if (!oldBook) {
      fs.unlink(req.file.path, () => {});
      return next(httpError(404, `Book ${id} not found`));
    }

    if (oldBook.image) {
      fs.unlink(path.join(PUBLIC_DIR, path.basename(oldBook.image)), () => {});
    }

    res.json({ ...oldBook.toJSON(), image: imageUrl });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  uploadBookImage,
  getAllBooks,
  getBookById,
  getBooksByCategory,
  addBook,
  updateBook,
  borrowBook,
  returnBook,
  deleteBook,
};
