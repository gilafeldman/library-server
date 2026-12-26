const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Joi = require('joi');

const ISRAELI_PHONE = /^0(?:5\d|7\d|[2-489])-?\d{7}$/;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const borrowedBookSchema = new mongoose.Schema(
  {
    code: { type: mongoose.Schema.Types.ObjectId, ref: 'Book', required: true },
    name: { type: String, required: true },
    returnDate: { type: Date },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: [true, 'username is required'], trim: true },

    email: {
      type: String,
      required: [true, 'email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [EMAIL, 'email is not valid'],
    },

    phone: {
      type: String,
      required: [true, 'phone is required'],
      trim: true,
      match: [ISRAELI_PHONE, 'phone must be a valid Israeli phone number'],
    },

    password: {
      type: String,
      required: [true, 'password is required'],
      minlength: [4, 'password must have at least 4 characters'],
    },

    registeredAt: { type: Date, default: Date.now, immutable: true },

    borrowedBooks: { type: [borrowedBookSchema], default: [] },

    role: { type: String, enum: ['user', 'admin'], default: 'user' },
  },
  {
    versionKey: false,

    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        delete ret._id;
        delete ret.password;
        return ret;
      },
    },
  },
);

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.statics.checkPassword = async function checkPassword(email, password) {
  const user = await this.findOne({ email: String(email).toLowerCase().trim() });
  if (!user) return null;

  const isMatch = await bcrypt.compare(String(password), user.password);
  return isMatch ? user : null;
};

const generateToken = (user) => jwt.sign(
  { id: user.id, role: user.role },
  process.env.JWT_SECRET,
  { expiresIn: '5m' },
);

const userJoi = {
  signUp: Joi.object({
    username: Joi.string().trim().min(2).max(30).required(),
    email: Joi.string().trim().email().required(),
    phone: Joi.string().trim().pattern(ISRAELI_PHONE).required()
      .messages({ 'string.pattern.base': 'phone must be a valid Israeli phone number' }),
    password: Joi.string().min(4).required(),
  }),

  signIn: Joi.object({
    email: Joi.string().trim().email().required(),
    password: Joi.string().required(),
  }),

  update: Joi.object({
    username: Joi.string().trim().min(2).max(30),
    email: Joi.string().trim().email(),
    phone: Joi.string().trim().pattern(ISRAELI_PHONE)
      .messages({ 'string.pattern.base': 'phone must be a valid Israeli phone number' }),
    password: Joi.string().min(4),
  }).min(1),
};

const User = mongoose.model('User', userSchema);

module.exports = User;
module.exports.generateToken = generateToken;
module.exports.userJoi = userJoi;
