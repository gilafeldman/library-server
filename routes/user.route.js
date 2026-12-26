const express = require('express');
const {
  signUp, signIn, getAllUsers, updateUser,
} = require('../controllers/user.controller');
const { userJoi } = require('../models/user.model');
const { checkAuth, checkAdmin } = require('../middlewares/auth');
const { validate, idJoi } = require('../middlewares/validate');

const router = express.Router();

router.post('/sign-up', validate(userJoi.signUp), signUp);
router.post('/sign-in', validate(userJoi.signIn), signIn);

router.get('/', checkAuth, checkAdmin, getAllUsers);

router.put('/:id', checkAuth, validate(idJoi, 'params'), validate(userJoi.update), updateUser);

module.exports = router;
