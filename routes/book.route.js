const express = require('express');
const {
  getAllBooks,
  getBookById,
  getBooksByCategory,
  addBook,
  updateBook,
  borrowBook,
  returnBook,
  deleteBook,
  uploadBookImage, 
} = require('../controllers/books.controller');
const { bookJoi } = require('../models/book.model'); 
const { validate, idJoi } = require('../middlewares/validate');
const { checkAuth } = require('../middlewares/auth'); 
const { uploadImage } = require('../middlewares/upload'); 

const router = express.Router();

router.get('/', getAllBooks);
router.get('/category/:category', getBooksByCategory);
router.get('/:id', getBookById);
router.post('/', validate(bookJoi.create), addBook);
router.put('/:id', validate(idJoi, 'params'), validate(bookJoi.create), updateBook);
router.patch('/:id', validate(idJoi, 'params'), validate(bookJoi.update), updateBook);
router.delete('/:id', validate(idJoi, 'params'), deleteBook);
router.patch('/:id/borrow', checkAuth, validate(idJoi, 'params'), validate(bookJoi.borrow), borrowBook);
router.patch('/:id/return', validate(idJoi, 'params'), returnBook);
router.patch('/:id/image', validate(idJoi, 'params'), uploadImage.single('image'), uploadBookImage);


module.exports = router;
