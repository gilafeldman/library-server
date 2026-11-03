const { users } = require('../db');

// Creates an Error with an HTTP status, to pass on with next(...)
const httpError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

// Never send the password back to the client
const withoutPassword = ({ password, ...user }) => user;

// POST /users/sign-up   body: { "username", "email", "password" }
const signUp = (req, res, next) => {
  const { username, email, password } = req.body || {};

  if (!username || !email || !password) {
    return next(httpError(400, 'username, email and password are required'));
  }
  if (users.some((u) => u.email === email)) {
    return next(httpError(409, `A user with email ${email} already exists`));
  }

  const code = users.length > 0 ? Math.max(...users.map((u) => u.code)) + 1 : 1;
  const newUser = { code, username, email, password, borrowedBooks: [] };
  users.push(newUser);

  res.status(201).json(withoutPassword(newUser));
};

// POST /users/sign-in   body: { "email", "password" }
const signIn = (req, res, next) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return next(httpError(400, 'email and password are required'));
  }

  const user = users.find((u) => u.email === email && u.password === password);
  if (!user) {
    return next(httpError(401, 'Wrong email or password'));
  }

  res.json({ message: `Welcome ${user.username}`, user: withoutPassword(user) });
};

// GET /users
const getAllUsers = (req, res) => {
  res.json(users.map(withoutPassword));
};

module.exports = { signUp, signIn, getAllUsers };
