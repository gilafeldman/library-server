require('dotenv').config({ quiet: true });

const path = require('path');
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
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
if (app.get('env') === 'development') {
  app.use(morgan('dev'));
}

app.use(currentDate);
app.use(printDateOnGet);
app.use(closedOn([
  { day: 5, fromHour: 12, toHour: 24 },
  { day: 6, fromHour: 0, toHour: 22 },
]));

app.use(express.static(path.join(__dirname, 'public')));
app.all('/', (req, res) => {
  res.send(`Welcome to the library server! (${req.method} request)`);
});
app.use('/books', bookRoutes);
app.use('/users', userRoutes);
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
