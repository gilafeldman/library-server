const mongoose = require('mongoose');
const Joi = require('joi'); 
const { objectId } = require('../middlewares/validate'); 

const CATEGORIES = ['kids', 'youth', 'novel', 'history', 'science', 'cooking', 'judaism'];

const supplierSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true },
    phone: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
  },
  { _id: false },
);


const borrowSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { _id: false },
);

const bookSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'name is required'],
      trim: true,
      unique: true, 
      minlength: [2, 'name must have 2-20 characters'],
      maxlength: [20, 'name must have 2-20 characters'],
    },

    price: { type: Number, required: [true, 'price is required'], min: 0 },

    categories: {
      type: [{
        type: String,
        trim: true,
        enum: { values: CATEGORIES, message: `category must be one of: ${CATEGORIES.join(', ')}` },
      }],
      default: [],
    },

    supplier: { type: supplierSchema },

    image: { type: String },

    isBorrowed: { type: Boolean, default: false },
    borrows: { type: [borrowSchema], default: [] },
  },
  {
    versionKey: false,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        delete ret._id;
        return ret;
      },
    },
  },
);


const SUPPLIER_PHONE = /^0(?:5\d|7\d|[2-489])-?\d{7}$/;

const supplierJoi = Joi.object({
  name: Joi.string().trim().min(2),
  phone: Joi.string().trim().pattern(SUPPLIER_PHONE)
    .messages({ 'string.pattern.base': 'supplier phone must be a valid Israeli phone number' }),
  email: Joi.string().trim().email(),
});

const categoriesJoi = Joi.array().items(Joi.string().trim().lowercase().valid(...CATEGORIES));

const bookJoi = {
  create: Joi.object({
    name: Joi.string().trim().min(2).max(20).required(),
    price: Joi.number().min(0).required(),
    categories: categoriesJoi.default([]), // לא נשלח -> מערך ריק
    supplier: supplierJoi,
  }),

  update: Joi.object({
    name: Joi.string().trim().min(2).max(20),
    price: Joi.number().min(0),
    categories: categoriesJoi,
    supplier: supplierJoi,
  }).min(1),

  borrow: Joi.object({
    userId: objectId,
  }),
};


const Book = mongoose.model('Book', bookSchema);

module.exports = Book;
module.exports.CATEGORIES = CATEGORIES;
module.exports.bookJoi = bookJoi;
