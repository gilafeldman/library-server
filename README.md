# Library Server - שרת ספריה

שרת RESTful API לניהול ספריה: ספרים, משתמשים, השאלות והחזרות.
נבנה עם Node.js, Express, MongoDB (mongoose), Joi, bcrypt ו-JWT.

## כתובת האתר

```
http://localhost:5000
```

(הפורט נקבע לפי המשתנה `PORT` בקובץ `.env`. אם הוא לא מוגדר - 5000.)

## הרצה

```bash
npm install
cp .env.example .env   # ולמלא את הערכים
npm start
```

## משתני סביבה

המשתנים נשמרים בקובץ `.env` בתיקייה הראשית (הקובץ מופיע ב-`.gitignore` ולא עולה ל-GitHub).
הם נקראים בעזרת הספרייה `dotenv`. דוגמה לקובץ נמצאת ב-`.env.example`.

| משתנה | חובה? | ברירת מחדל | תיאור |
|---|---|---|---|
| `PORT` | לא | `5000` | הפורט שבו השרת רץ |
| `MONGO_URI` | כן | אין | כתובת החיבור למסד הנתונים ב-Mongo Atlas |
| `JWT_SECRET` | כן | אין | המחרוזת הסודית שאיתה נחתמים הטוקנים |
| `NODE_ENV` | לא | `development` | במצב `development` כל בקשה מודפסת למסוף (morgan) |

## כללי

- **הרשאה:** בפעולות שדורשות התחברות שולחים את הטוקן שהתקבל בהרשמה/התחברות בכותרת:
  `Authorization: Bearer <token>`. הטוקן בתוקף 5 דקות.
- **שעות פעילות:** ביום שישי מ-12:00 ובשבת עד 22:00 כל הבקשות מחזירות `403` עם הודעת "הספריה סגורה".
- **מבנה שגיאה:** כל שגיאה חוזרת בצורה
  `{ "error": "...", "type": "server error" }`.
  בשגיאת בדיקת תקינות (Joi) מתווסף `details` - רשימה של כל השגיאות: `[{ "field": "...", "message": "..." }]`.
- **קודי שגיאה כלליים (בכל הפעולות):**
  `403` - הספריה סגורה, `404` - ניתוב לא נמצא (`type: "not found"`), `500` - שגיאת שרת כללית.
- **קטגוריות אפשריות לספר:** `kids, youth, novel, history, science, cooking, judaism`
- **השאלות:** משתמש יכול להחזיק עד 3 ספרים בבת אחת. כל ספר מושאל ל-14 יום, וכל ספר יכול להיות מושאל למשתמש אחד בכל פעם.

---

## Books - ספרים

| url | method | description | permissions | parameters | optional parameters | body | headers | returns | status codes |
|---|---|---|---|---|---|---|---|---|---|
| `/books` | GET | קבלת כל הספרים, עם חלוקה לעמודים וחיפוש לפי שם | כולם | - | query: `page` (ברירת מחדל 1), `limit` (ברירת מחדל 10), `name` (חיפוש חלק מהשם) | - | - | `{ page, limit, totalItems, totalPages, books: [...] }` | `200` הצלחה<br>`400` page/limit אינם מספרים שלמים חיוביים |
| `/books/category/:category` | GET | קבלת כל הספרים בקטגוריה | כולם | params: `category` | - | - | - | מערך ספרים | `200` הצלחה<br>`400` קטגוריה לא קיימת |
| `/books/:id` | GET | קבלת ספר לפי קוד | כולם | params: `id` | - | - | - | אובייקט ספר | `200` הצלחה<br>`400` קוד לא תקין<br>`404` ספר לא נמצא |
| `/books` | POST | הוספת ספר | כולם | body: `name`, `price` | body: `categories`, `supplier` | `{ "name": "2-20 תווים", "price": 50, "categories": ["kids"], "supplier": { "name", "phone", "email" } }` | `Content-Type: application/json` | הספר שנוצר | `201` נוצר<br>`400` שגיאת תקינות<br>`409` שם הספר כבר קיים |
| `/books/:id` | PUT | עדכון כל פרטי הספר (מלבד שדות ההשאלה) | כולם | params: `id`<br>body: `name`, `price` | body: `categories`, `supplier` | כמו בהוספה | `Content-Type: application/json` | הספר המעודכן | `200` הצלחה<br>`400` שגיאת תקינות<br>`404` ספר לא נמצא<br>`409` שם הספר כבר קיים |
| `/books/:id` | PATCH | עדכון חלק מפרטי הספר | כולם | params: `id`<br>body: לפחות שדה אחד | body: `name`, `price`, `categories`, `supplier` | `{ "price": 60 }` | `Content-Type: application/json` | הספר המעודכן | `200` הצלחה<br>`400` שגיאת תקינות<br>`404` ספר לא נמצא<br>`409` שם הספר כבר קיים |
| `/books/:id` | DELETE | מחיקת ספר לפי קוד (הספר נמחק גם מרשימות ההשאלה של המשתמשים) | כולם | params: `id` | - | - | - | `{ message, book }` | `200` הצלחה<br>`400` קוד לא תקין<br>`404` ספר לא נמצא |
| `/books/:id/borrow` | PATCH | השאלת ספר: מעדכן את "האם מושאל" ואת מערך ההשאלות בספר, ומוסיף את הספר לרשימת המשתמש עם תאריך החזרה | משתמש רשום - לעצמו בלבד<br>מנהל - לכל משתמש | params: `id` | body: `userId` (בלי - ההשאלה למשתמש המחובר) | `{ "userId": "..." }` | `Authorization: Bearer <token>` | הספר המעודכן | `200` הצלחה<br>`400` קוד לא תקין<br>`401` אין טוקן / טוקן לא תקף<br>`403` משתמש מנסה לשאול עבור משתמש אחר<br>`404` ספר או משתמש לא נמצא<br>`409` הספר כבר מושאל, או שלמשתמש כבר יש 3 ספרים |
| `/books/:id/return` | PATCH | החזרת ספר: "האם מושאל" חוזר ל-false והספר יורד מרשימת המשתמש | כולם | params: `id` | - | - | - | הספר המעודכן | `200` הצלחה<br>`400` קוד לא תקין<br>`404` ספר לא נמצא<br>`409` הספר לא מושאל |
| `/books/:id/image` | PATCH | העלאת תמונה לספר (נשמרת בתיקייה `public` בשם: קוד הספר + חותמת זמן) | כולם | params: `id`<br>form-data: `image` | - | form-data: `image` = קובץ תמונה עד 1MB | `Content-Type: multipart/form-data` | הספר המעודכן עם `image` | `200` הצלחה<br>`400` לא נשלח קובץ / הקובץ אינו תמונה / גדול מ-1MB<br>`404` ספר לא נמצא |

התמונות זמינות בכתובת `http://localhost:5000/<שם הקובץ>`.

---

## Users - משתמשים

| url | method | description | permissions | parameters | optional parameters | body | headers | returns | status codes |
|---|---|---|---|---|---|---|---|---|---|
| `/users/sign-up` | POST | הרשמה (הסיסמה נשמרת מוצפנת) | כולם | body: `username`, `email`, `phone`, `password` | - | `{ "username": "2-30 תווים", "email": "a@b.com", "phone": "050-1234567", "password": "לפחות 4 תווים" }` | `Content-Type: application/json` | `{ token, user }` (בלי סיסמה) | `201` נוצר<br>`400` שגיאת תקינות<br>`409` המייל כבר קיים |
| `/users/sign-in` | POST | התחברות | כולם | body: `email`, `password` | - | `{ "email": "a@b.com", "password": "1234" }` | `Content-Type: application/json` | `{ message, token, user }` | `200` הצלחה<br>`400` שגיאת תקינות<br>`401` מייל או סיסמה שגויים |
| `/users` | GET | קבלת כל המשתמשים | מנהל | - | - | - | `Authorization: Bearer <token>` | מערך משתמשים (בלי סיסמאות) | `200` הצלחה<br>`401` אין טוקן / טוקן לא תקף<br>`403` המשתמש אינו מנהל |
| `/users/:id` | PUT | עדכון פרטי משתמש | משתמש רשום עם קוד זהה (רק את עצמו) | params: `id`<br>body: לפחות שדה אחד | body: `username`, `email`, `phone`, `password` | `{ "phone": "052-7654321" }` | `Authorization: Bearer <token>`<br>`Content-Type: application/json` | המשתמש המעודכן | `200` הצלחה<br>`400` שגיאת תקינות<br>`401` אין טוקן / טוקן לא תקף<br>`403` ניסיון לעדכן משתמש אחר<br>`404` משתמש לא נמצא<br>`409` המייל כבר קיים |

---

## בדיקה ב-Postman / Thunder Client

אוסף מוכן של כל הבקשות נמצא בקובץ `postman/library-server.postman_collection.json`.
מייבאים אותו (Import). אחרי הרשמה או התחברות הטוקן נשמר לבד במשתנה `token` של האוסף.
את `bookId` ו-`userId` ממלאים במשתני האוסף לפי הקודים שחזרו מהשרת.
