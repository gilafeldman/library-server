

const fs = require('fs');
const path = require('path');
const multer = require('multer');

const httpError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const PUBLIC_DIR = path.join(__dirname, '..', 'public');
fs.mkdirSync(PUBLIC_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, PUBLIC_DIR),
  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    cb(null, `${req.params.id}-${Date.now()}${extension}`);
  },
});


const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true); 
  } else {
    cb(httpError(400, 'Only image files are allowed')); 
  }
};

const uploadImage = multer({
  storage,
  fileFilter,
  limits: { fileSize: 1024 * 1024 }, 
});

module.exports = { uploadImage, PUBLIC_DIR };
