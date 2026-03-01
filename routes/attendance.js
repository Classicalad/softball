const express = require('express');
const router  = express.Router();
const db      = require('../db');
const { getCurrentGameDate, formatDate } = require('../utils/schedule');

// Ensure a game row exists for the given date; return its id
function ensureGame(gameDate) {
  db.prepare(`INSERT OR IGNORE INTO games (game_date) VALUES (?)`).run(gameDate);
  return db.prepare(`SELECT id FROM games WHERE game_date = ?`).get(gameDate).id;
}

// GET /api/attendance?gameDate=YYYY-MM-DD
router.get('/', (req, res) => {
  const { gameDate } = req.query;
  if (!gameDate) {
    const next = getCurrentGameDate();
    if (!next) return res.json({ players: [], gameDate: null });
    return res.redirect(`/api/attendance?gameDate=${formatDate(next)}`);
  }

  const game = db.prepare(`SELECT id FROM games WHERE game_date = ?`).get(gameDate);
  if (!game) return res.json({ players: [], gameDate });

  const players = db.prepare(`
    SELECT player_name as name, status, pref1, pref2, pref3, submitted_at
    FROM attendance
    WHERE game_id = ? AND status != 'no'
    ORDER BY submitted_at ASC
  `).all(game.id);

  res.json({ players, gameDate });
});

// POST /api/attendance
router.post('/', (req, res) => {
  const { playerName, status = 'yes', pref1, pref2, pref3, gameDate } = req.body;

  if (!playerName || !playerName.trim()) {
    return res.status(400).json({ error: 'Player name is required' });
  }
  if (!gameDate) {
    return res.status(400).json({ error: 'Game date is required' });
  }

  const name    = playerName.trim();
  const gameId  = ensureGame(gameDate);

  db.prepare(`
    INSERT INTO attendance (game_id, player_name, status, pref1, pref2, pref3)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(game_id, player_name) DO UPDATE SET
      status       = excluded.status,
      pref1        = excluded.pref1,
      pref2        = excluded.pref2,
      pref3        = excluded.pref3,
      submitted_at = CURRENT_TIMESTAMP
  `).run(gameId, name, status, pref1 || null, pref2 || null, pref3 || null);

  const player = db.prepare(`
    SELECT player_name as name, status, pref1, pref2, pref3, submitted_at
    FROM attendance WHERE game_id = ? AND player_name = ?
  `).get(gameId, name);

  res.json({ success: true, player });
});

// GET /api/attendance/current-game
router.get('/current-game', (req, res) => {
  const next = getCurrentGameDate();
  if (!next) return res.json({ gameDate: null, seasonOver: true });
  res.json({ gameDate: formatDate(next), seasonOver: false });
});

module.exports = router;
