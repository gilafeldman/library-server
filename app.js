const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const connectDB = require('./config/db');
const { currentDate, printDateOnGet } = require('./middlewares/currentDate');
const closedOn = require('./middlewares/closedDays');
const { notFound, errorHandler } = require('./middlewares/errorHandler');
const bookRoutes = require('./routes/book.route');
const userRoutes = require('./routes/user.route');

const app = express();
const PORT = 5000;

// ---- third-party middlewares ----
app.use(cors()); // any client project may call this server
app.use(express.json()); // reads JSON bodies into req.body
if (app.get('env') === 'development') {
  app.use(morgan('dev')); // prints every request - development only
}

// ---- custom middlewares (order matters: currentDate must come first) ----
app.use(currentDate);
app.use(printDateOnGet);
app.use(closedOn([
  { day: 5, fromHour: 12, toHour: 24 }, // Friday from 12:00
  { day: 6, fromHour: 0, toHour: 22 }, // Saturday until 22:00
]));

// ---- routes ----
app.all('/', (req, res) => {
  res.send(`Welcome to the library server! (${req.method} request)`);
});
app.use('/books', bookRoutes);
app.use('/users', userRoutes);

// ---- error middlewares - always last ----
app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Could not start the server:', error.message);
    process.exit(1);
  }
};

startServer();
