

const User = require('../models/user.model');

const { generateToken } = User;

const httpError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};


const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find();
    res.json(users);
  } catch (error) {
    next(error);
  }
};

const signUp = async (req, res, next) => {
  const { username, email, phone, password } = req.body;

  try {
    const user = await User.create({ username, email, phone, password });
    const token = generateToken(user);
    res.status(201).json({ token, user }); // 201 = נוצר בהצלחה
  } catch (error) {
    next(error);
  }
};


const signIn = async (req, res, next) => {
  const { email, password } = req.body;

  try {
    const user = await User.checkPassword(email, password);
    if (!user) {
      return next(httpError(401, 'Wrong email or password'));
    }
    const token = generateToken(user);
    res.json({ message: `Welcome ${user.username}`, token, user });
  } catch (error) {
    next(error);
  }
};

const updateUser = async (req, res, next) => {
  const { id } = req.params;

  if (req.user.id !== id) {
    return next(httpError(403, 'You can update only your own user'));
  }

  try {
    const user = await User.findById(id);
    if (!user) {
      return next(httpError(404, `User ${id} not found`));
    }

    Object.assign(user, req.body);
    await user.save();
    res.json(user);
  } catch (error) {
    next(error); 
  }
};

module.exports = { signUp, signIn, getAllUsers, updateUser };
