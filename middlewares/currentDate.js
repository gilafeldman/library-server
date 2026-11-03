// Adds the current date to every request as req.currentDate
const currentDate = (req, res, next) => {
  req.currentDate = new Date();
  next();
};

// Prints the date that currentDate added - only for GET requests
const printDateOnGet = (req, res, next) => {
  if (req.method === 'GET') {
    console.log(`GET request at: ${req.currentDate.toLocaleString('he-IL')}`);
  }
  next();
};

module.exports = { currentDate, printDateOnGet };
