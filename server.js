const express = require('express');
const path    = require('path');

const attendanceRouter = require('./routes/attendance');
const lineupsRouter    = require('./routes/lineups');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/attendance', attendanceRouter);
app.use('/api/lineups',    lineupsRouter);

// Fallback: serve index.html for any non-API route
app.get(/^(?!\/api).*/, (req, res) => {
  const file = req.path === '/lineups' ? 'lineups.html' : 'index.html';
  res.sendFile(path.join(__dirname, 'public', file));
});

app.listen(PORT, () => {
  console.log(`⚾  Softball tracker running at http://localhost:${PORT}`);
});
