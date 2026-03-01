const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dataDir = path.join(__dirname, '../data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, 'softball.db'));

db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS games (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    game_date TEXT UNIQUE NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    game_id INTEGER NOT NULL REFERENCES games(id),
    player_name TEXT NOT NULL,
    status TEXT DEFAULT 'yes',
    pref1 TEXT,
    pref2 TEXT,
    pref3 TEXT,
    submitted_at TEXT DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(game_id, player_name)
  );

  CREATE TABLE IF NOT EXISTS lineups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    game_id INTEGER NOT NULL REFERENCES games(id),
    inning INTEGER NOT NULL,
    lineup_json TEXT NOT NULL,
    generated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
`);

module.exports = db;
