// Optional part of stage 3 - a "middleware creator".
// Receives an array of closing times and returns a middleware that blocks
// every request that arrives during one of them.
// Each item: { day, fromHour, toHour }  (day: 0 = Sunday ... 5 = Friday, 6 = Saturday)
// The check uses req.currentDate, so this middleware must come after currentDate.

const closedOn = (closingTimes) => (req, res, next) => {
  const date = req.currentDate;
  const day = date.getDay();
  const hour = date.getHours();

  const isClosed = closingTimes.some(
    (time) => time.day === day && hour >= time.fromHour && hour < time.toHour,
  );

  if (isClosed) {
    return res.status(403).json({
      error: 'The library is closed now. Please come back on Saturday night after 22:00.',
    });
  }

  next();
};

module.exports = closedOn;
