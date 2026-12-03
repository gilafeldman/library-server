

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
