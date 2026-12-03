const express = require('express');
const {
  signUp, signIn, getAllUsers, updateUser,
} = require('../controllers/user.controller');
const { userJoi } = require('../models/user.model');
const { checkAuth, checkAdmin } = require('../middlewares/auth'); // ★ שיעור 6
const { validate, idJoi } = require('../middlewares/validate'); // ★ שיעור 7

const router = express.Router();

// =====================================================================
// איך לקרוא את השורות: express מריץ את הפונקציות משמאל לימין.
// כל middleware בודק משהו - אם הכול תקין הוא קורא ל-next() וממשיכים לבא בתור,
// ואם לא - הוא עוצר ומחזיר שגיאה, והפונקציה של ה-controller (האחרונה) לא רצה בכלל.
// =====================================================================

// ★ שיעור 7 - הרשמה/התחברות: קודם Joi בודק את הגוף, ורק אז ה-controller
router.post('/sign-up', validate(userJoi.signUp), signUp);
router.post('/sign-in', validate(userJoi.signIn), signIn);

// ★ שיעור 6 (סעיף 42) - קבלת כל המשתמשים: הרשאת מנהל.
// checkAuth (יש טוקן תקף?) -> checkAdmin (הוא מנהל?) -> getAllUsers
router.get('/', checkAuth, checkAdmin, getAllUsers);

// ★ שיעור 6 (סעיף 42) - עדכון משתמש: משתמש מחובר שמעדכן את עצמו.
// checkAuth -> ★ שיעור 7: בדיקת ה-id בכתובת -> בדיקת הגוף -> updateUser
// (ההשוואה "האם זה אותו משתמש" נעשית בתוך updateUser)
router.put('/:id', checkAuth, validate(idJoi, 'params'), validate(userJoi.update), updateUser);

module.exports = router;
