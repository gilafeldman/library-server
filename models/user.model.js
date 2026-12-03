// =====================================================================
// ★ שיעור 5 - קובץ זה היה ריק עד עכשיו. כאן בנינו את המודל של המשתמש.
//
// מה זה מודל?
// מודל = "תבנית" שאומרת ל-MongoDB איך נראה כל משתמש שנשמר במסד הנתונים:
// אילו שדות יש לו, ואילו בדיקות (ולידציות) חייבות לעבור לפני שהוא נשמר.
//
// עד עכשיו המשתמשים ישבו במערך בקובץ db.js (מידע מדומה, נמחק כשהשרת נכבה).
// מעכשיו הם נשמרים במסד הנתונים שלך ב-Atlas - בדיוק כמו הספרים משלב 5.
// =====================================================================

const mongoose = require('mongoose');
const bcrypt = require('bcrypt'); // ★ שלב 7 (סעיף 32) - הספרייה שמצפינה סיסמאות
const jwt = require('jsonwebtoken'); // ★ שיעור 6 (סעיף 37) - הספרייה שיוצרת טוקנים
const Joi = require('joi'); // ★ שיעור 7 (סעיף 15) - הספרייה לבדיקת תקינות של מה שהלקוח שולח

// ---------------------------------------------------------------------
// ★ סעיף 26 (i) - ביטוי רגולרי לטלפון ישראלי תקין.
// מתחיל ב-0, אחריו קידומת (05X / 07X נייד, או 02/03/04/08/09 קווי),
// אפשר מקף או בלי, ואחריו 7 ספרות.
// דוגמאות שעוברות: 050-1234567, 0501234567, 02-6543210
// דוגמאות שנכשלות: 12345, 050-123456 (חסרה ספרה)
// ---------------------------------------------------------------------
const ISRAELI_PHONE = /^0(?:5\d|7\d|[2-489])-?\d{7}$/;

// בדיקה בסיסית שהמייל נראה כמו מייל: משהו@משהו.משהו
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ---------------------------------------------------------------------
// ★ סעיף 26 - "מערך השאלות": כל פריט במערך הוא אובייקט עם קוד ספר ושם ספר.
// זו סכמה קטנה שנמצאת בתוך הסכמה של המשתמש.
// _id: false = לא צריך מזהה נפרד לכל פריט במערך.
// ---------------------------------------------------------------------
const borrowedBookSchema = new mongoose.Schema(
  {
    code: { type: mongoose.Schema.Types.ObjectId, ref: 'Book', required: true }, // קוד הספר
    name: { type: String, required: true }, // שם הספר
  },
  { _id: false },
);

// ---------------------------------------------------------------------
// ★ סעיף 26 - הסכמה של המשתמש: שם, מייל, טלפון, סיסמה, תאריך הרשמה, מערך השאלות.
// בכל שדה: required = חובה, ואחריו ההודעה שתחזור אם השדה חסר.
// ---------------------------------------------------------------------
const userSchema = new mongoose.Schema(
  {
    // שם המשתמש
    username: { type: String, required: [true, 'username is required'], trim: true },

    // ★ סעיף 26 (ii) - מייל: ייחודי, ונשמר באותיות קטנות
    email: {
      type: String,
      required: [true, 'email is required'],
      unique: true, // אי אפשר לשמור שני משתמשים עם אותו מייל
      lowercase: true, // Sara@Mail.com נשמר כ- sara@mail.com
      trim: true, // מוריד רווחים מההתחלה ומהסוף
      match: [EMAIL, 'email is not valid'],
    },

    // ★ סעיף 26 (i) - טלפון: חייב להתאים לביטוי הרגולרי שלמעלה
    phone: {
      type: String,
      required: [true, 'phone is required'],
      trim: true,
      match: [ISRAELI_PHONE, 'phone must be a valid Israeli phone number'],
    },

    // ★ סעיף 26 (iii) - סיסמה: לפחות 4 תווים
    password: {
      type: String,
      required: [true, 'password is required'],
      minlength: [4, 'password must have at least 4 characters'],
    },

    // ★ סעיף 26 (iv) - תאריך הרשמה: מתמלא לבד בתאריך הנוכחי.
    // immutable = אי אפשר לשנות אותו אחר כך.
    registeredAt: { type: Date, default: Date.now, immutable: true },

    // ★ סעיף 26 - מערך ההשאלות (משתמש בסכמה הקטנה שלמעלה). מתחיל ריק.
    borrowedBooks: { type: [borrowedBookSchema], default: [] },

    // ★ שיעור 6 - תפקיד המשתמש: 'user' (רגיל) או 'admin' (מנהל).
    // כל מי שנרשם מקבל 'user'. אי אפשר להירשם כמנהל דרך השרת (אחרת כל אחד היה עושה את זה).
    // כדי להפוך משתמש למנהל: נכנסים ל-Atlas, פותחים את המשתמש ומשנים את role ל-"admin".
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
  },
  {
    versionKey: false, // בלי השדה __v ש-mongoose מוסיף לבד

    // -----------------------------------------------------------------
    // ★ שלב 7 (סעיף 35) - מה חוזר ללקוח מכל שאילתת mongoose.
    // toJSON רץ אוטומטית כשעושים res.json(user).
    // - virtuals: true  -> מוסיף את השדה id (אותו ערך כמו _id)
    // - delete ret._id  -> מוחק את _id, כך שנשאר רק id
    // - delete ret.password -> הסיסמה לא נשלחת אף פעם ללקוח
    // -----------------------------------------------------------------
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

// ---------------------------------------------------------------------
// ★ שלב 7 (סעיף 33) - פונקציה שרצה לפני כל שמירה (save) של משתמש.
// היא מחליפה את הסיסמה הרגילה בסיסמה מוצפנת, כך שבמסד הנתונים
// לא תופיע אף פעם הסיסמה האמיתית (למשל "1234" נשמר כ- "$2b$10$....").
//
// isModified('password') - מצפינים רק אם הסיסמה חדשה או השתנתה,
// כדי לא להצפין שוב סיסמה שכבר מוצפנת.
//
// הערה: mongoose בודק את הוולידציות (כמו "לפחות 4 תווים") לפני הפונקציה הזו,
// כך שהבדיקה נעשית על הסיסמה האמיתית ולא על המוצפנת.
// ---------------------------------------------------------------------
userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10); // 10 = רמת ההצפנה
});

// ---------------------------------------------------------------------
// ★ שלב 7 (סעיף 34) - פונקציה סטטית שבודקת אם הסיסמה נכונה.
// "סטטית" = קוראים לה דרך המודל עצמו: User.checkPassword(email, password)
//
// 1. מחפשת משתמש לפי המייל.
// 2. bcrypt.compare משווה בין הסיסמה שהמשתמש הקליד לבין הסיסמה המוצפנת.
//    (אי אפשר לפענח סיסמה מוצפנת - אפשר רק לבדוק אם סיסמה מתאימה לה)
// 3. מחזירה את המשתמש אם הסיסמה נכונה, או null אם לא.
// ---------------------------------------------------------------------
userSchema.statics.checkPassword = async function checkPassword(email, password) {
  const user = await this.findOne({ email: String(email).toLowerCase().trim() });
  if (!user) return null; // אין משתמש עם המייל הזה

  const isMatch = await bcrypt.compare(String(password), user.password);
  return isMatch ? user : null;
};

// ---------------------------------------------------------------------
// ★ שיעור 6 (סעיף 39) - generateToken: יצירת טוקן לפי פרטי המשתמש.
//
// מה זה טוקן (JWT)? מחרוזת ארוכה שהשרת נותן למשתמש אחרי הרשמה/התחברות.
// זה כמו "כרטיס כניסה": בבקשות הבאות המשתמש מציג אותו, ולא צריך לשלוח שוב סיסמה.
//
// jwt.sign מקבל 3 דברים:
// 1. מה לשמור בתוך הטוקן - ה-id וה-role של המשתמש (לא סיסמה! את הטוקן אפשר לפענח ולקרוא)
// 2. JWT_SECRET - המחרוזת הסודית מ-.env. איתה השרת "חותם" על הטוקן,
//    וכך אף אחד לא יכול לזייף טוקן או לשנות בו role ל-admin.
// 3. expiresIn: '5m' - הטוקן בתוקף 5 דקות בלבד (כמו שנדרש בסעיף). אחר כך צריך להתחבר שוב.
// ---------------------------------------------------------------------
const generateToken = (user) => jwt.sign(
  { id: user.id, role: user.role },
  process.env.JWT_SECRET,
  { expiresIn: '5m' },
);

// ---------------------------------------------------------------------
// ★ שיעור 7 (סעיף 15) - סכמות Joi של המשתמש.
//
// מה ההבדל בין Joi לבין הבדיקות שבסכמה של mongoose למעלה?
// - Joi בודק את מה שהלקוח שלח, עוד לפני שנוגעים במסד הנתונים (ב-middleware validate).
// - mongoose בודק רגע לפני השמירה במסד הנתונים.
// Joi עוצר בקשה לא תקינה מוקדם, ומחזיר רשימה מסודרת של כל השגיאות.
//
// יש 3 סכמות, אחת לכל פעולה, כי כל פעולה דורשת שדות אחרים:
// ---------------------------------------------------------------------
const userJoi = {
  // הרשמה - כל השדות חובה (required)
  signUp: Joi.object({
    username: Joi.string().trim().min(2).max(30).required(), // מחרוזת באורך 2-30
    email: Joi.string().trim().email().required(), // חייב להיות מייל תקין
    phone: Joi.string().trim().pattern(ISRAELI_PHONE).required() // חייב להתאים לביטוי הרגולרי
      .messages({ 'string.pattern.base': 'phone must be a valid Israeli phone number' }),
    password: Joi.string().min(4).required(), // לפחות 4 תווים
  }),

  // התחברות - רק מייל וסיסמה
  signIn: Joi.object({
    email: Joi.string().trim().email().required(),
    password: Joi.string().required(),
  }),

  // עדכון משתמש - כל השדות רשות, אבל .min(1) = חייבים לשלוח לפחות שדה אחד
  update: Joi.object({
    username: Joi.string().trim().min(2).max(30),
    email: Joi.string().trim().email(),
    phone: Joi.string().trim().pattern(ISRAELI_PHONE)
      .messages({ 'string.pattern.base': 'phone must be a valid Israeli phone number' }),
    password: Joi.string().min(4),
  }).min(1),
};
// שימי לב: שדה שלא מופיע בסכמה (למשל role) - Joi דוחה אותו עם השגיאה "is not allowed".
// כך אי אפשר לשלוח { "role": "admin" } ולהפוך למנהל.

// יצירת המודל מהסכמה. MongoDB ישמור את המשתמשים באוסף (collection) בשם users.
const User = mongoose.model('User', userSchema);

module.exports = User;
module.exports.generateToken = generateToken; // ★ שיעור 6
module.exports.userJoi = userJoi; // ★ שיעור 7
