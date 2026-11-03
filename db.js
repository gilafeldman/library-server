// Mock data (stage 1-2).
// The books array was removed in stage 5 - books are now stored in MongoDB.
// Users stay here as a mock array until the user model is built (stage 6).

const users = [
  {
    code: 1,
    username: 'sara',
    email: 'sara@example.com',
    password: '1234',
    borrowedBooks: [], // codes (ids) of the books this user currently holds
  },
  {
    code: 2,
    username: 'leah',
    email: 'leah@example.com',
    password: 'abcd',
    borrowedBooks: [],
  },
];

module.exports = { users };
