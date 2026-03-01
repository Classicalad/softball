// Season: every Monday starting May 4, 2026 through September 28, 2026
const SEASON_START = new Date(2026, 4, 4);  // May 4, 2026
const SEASON_END   = new Date(2026, 8, 28); // September 28, 2026

function getCurrentGameDate() {
  const now  = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (today <= SEASON_START) return new Date(SEASON_START);
  if (today > SEASON_END)    return null; // season over

  const dow = today.getDay(); // 0=Sun, 1=Mon
  if (dow === 1) return new Date(today); // today is Monday

  const daysUntilMon = (8 - dow) % 7 || 7;
  const next = new Date(today);
  next.setDate(today.getDate() + daysUntilMon);

  return next > SEASON_END ? null : next;
}

function formatDate(date) {
  return date.toISOString().split('T')[0]; // YYYY-MM-DD
}

function formatDisplayDate(dateStr) {
  const d = new Date(dateStr + 'T12:00:00'); // noon to avoid TZ edge cases
  return d.toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
  });
}

function getGameNumber(gameDateStr) {
  const d = new Date(gameDateStr + 'T12:00:00');
  const diffMs   = d - SEASON_START;
  const diffWeeks = Math.round(diffMs / (7 * 24 * 60 * 60 * 1000));
  return diffWeeks + 1;
}

function getTotalGames() {
  const diffMs   = SEASON_END - SEASON_START;
  const diffWeeks = Math.round(diffMs / (7 * 24 * 60 * 60 * 1000));
  return diffWeeks + 1;
}

module.exports = { getCurrentGameDate, formatDate, formatDisplayDate, getGameNumber, getTotalGames, SEASON_START, SEASON_END };
