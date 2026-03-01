const express = require('express');
const router  = express.Router();
const db      = require('../db');
const { generateLineups } = require('../utils/lineupGenerator');
const { getCurrentGameDate, formatDate } = require('../utils/schedule');

// GET /api/lineups?gameDate=YYYY-MM-DD
router.get('/', (req, res) => {
  const { gameDate } = req.query;
  if (!gameDate) {
    const next = getCurrentGameDate();
    if (!next) return res.json({ lineups: [], gameDate: null });
    return res.redirect(`/api/lineups?gameDate=${formatDate(next)}`);
  }

  const game = db.prepare(`SELECT id FROM games WHERE game_date = ?`).get(gameDate);
  if (!game) return res.json({ lineups: [], gameDate, generated: false });

  const rows = db.prepare(`
    SELECT inning, lineup_json, generated_at
    FROM lineups WHERE game_id = ? ORDER BY inning ASC
  `).all(game.id);

  if (!rows.length) return res.json({ lineups: [], gameDate, generated: false });

  const lineups = rows.map(r => ({
    inning: r.inning,
    lineup: JSON.parse(r.lineup_json),
    generatedAt: r.generated_at,
  }));

  res.json({ lineups, gameDate, generated: true, generatedAt: rows[0].generated_at });
});

// POST /api/lineups/generate
router.post('/generate', (req, res) => {
  const { gameDate } = req.body;
  if (!gameDate) return res.status(400).json({ error: 'gameDate required' });

  const game = db.prepare(`SELECT id FROM games WHERE game_date = ?`).get(gameDate);
  if (!game) return res.status(404).json({ error: 'No attendance recorded for this date' });

  const players = db.prepare(`
    SELECT player_name as name, pref1, pref2, pref3
    FROM attendance
    WHERE game_id = ? AND status = 'yes'
    ORDER BY submitted_at ASC
  `).all(game.id);

  if (!players.length) {
    return res.status(400).json({ error: 'No confirmed players for this game' });
  }

  const lineupData = generateLineups(players);

  // Replace existing lineups for this game
  const del  = db.prepare(`DELETE FROM lineups WHERE game_id = ?`);
  const ins  = db.prepare(`INSERT INTO lineups (game_id, inning, lineup_json) VALUES (?, ?, ?)`);

  const tx = db.transaction(() => {
    del.run(game.id);
    lineupData.forEach((lineup, i) => {
      ins.run(game.id, i + 1, JSON.stringify(lineup));
    });
  });
  tx();

  const saved = db.prepare(`
    SELECT inning, lineup_json, generated_at FROM lineups WHERE game_id = ? ORDER BY inning ASC
  `).all(game.id);

  const lineups = saved.map(r => ({
    inning: r.inning,
    lineup: JSON.parse(r.lineup_json),
    generatedAt: r.generated_at,
  }));

  res.json({ success: true, lineups, gameDate, generatedAt: saved[0].generated_at });
});

module.exports = router;
