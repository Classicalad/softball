// Softball positions in priority order (most essential first)
const POSITIONS = ['P', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'];

const POSITION_NAMES = {
  P:  'Pitcher',
  C:  'Catcher',
  '1B': '1st Base',
  '2B': '2nd Base',
  '3B': '3rd Base',
  SS: 'Shortstop',
  LF: 'Left Field',
  CF: 'Center Field',
  RF: 'Right Field',
};

// Positions that can reasonably be swapped with each other for variety
const SWAP_GROUPS = [
  ['LF', 'CF', 'RF'],   // All outfielders can rotate
  ['2B', 'SS'],          // Middle infield
  ['3B', 'SS'],          // Left-side infield
  ['LF', '3B'],          // Left side corners
  ['RF', '1B'],          // Right side corners
  ['CF', '2B'],          // Up-the-middle athletes
];

function getPrefScore(player, position) {
  if (player.pref1 === position) return 3;
  if (player.pref2 === position) return 2;
  if (player.pref3 === position) return 1;
  return 0;
}

function getPrefRank(player, position) {
  if (player.pref1 === position) return 1;
  if (player.pref2 === position) return 2;
  if (player.pref3 === position) return 3;
  return 0;
}

function greedyAssign(players, positions) {
  // Sort positions by "desirability" — fill the most-wanted spots first
  // so the best-fit players aren't stolen for low-preference positions
  const posDesire = positions.map(pos => ({
    pos,
    total: players.reduce((s, p) => s + getPrefScore(p, pos), 0),
  })).sort((a, b) => b.total - a.total);

  const used = new Set();
  const result = [];

  for (const { pos } of posDesire) {
    const available = players.filter(p => !used.has(p.name));
    if (!available.length) break;

    // Best player for this position
    const best = available.reduce((top, p) => {
      const s = getPrefScore(p, pos);
      return s > getPrefScore(top, pos) ? p : top;
    }, available[0]);

    result.push({
      position: pos,
      positionName: POSITION_NAMES[pos],
      player: best.name,
      prefRank: getPrefRank(best, pos),
    });
    used.add(best.name);
  }

  // Sort output by canonical position order
  result.sort((a, b) => POSITIONS.indexOf(a.position) - POSITIONS.indexOf(b.position));
  return result;
}

function applyVariation(lineup, players) {
  const variation = lineup.map(e => ({ ...e }));

  const numSwaps = Math.random() < 0.35 ? 2 : 1;

  for (let s = 0; s < numSwaps; s++) {
    const validGroups = SWAP_GROUPS.filter(g => {
      return g.filter(pos => variation.some(e => e.position === pos)).length >= 2;
    });
    if (!validGroups.length) continue;

    const group = validGroups[Math.floor(Math.random() * validGroups.length)];
    const entries = variation.filter(e => group.includes(e.position));

    const i = Math.floor(Math.random() * entries.length);
    let j = Math.floor(Math.random() * entries.length);
    while (j === i && entries.length > 1) j = Math.floor(Math.random() * entries.length);
    if (i === j) continue;

    // Swap the players assigned to these two positions
    [entries[i].player, entries[j].player] = [entries[j].player, entries[i].player];

    // Recalculate prefRanks after swap
    [entries[i], entries[j]].forEach(entry => {
      const p = players.find(pl => pl.name === entry.player);
      entry.prefRank = p ? getPrefRank(p, entry.position) : 0;
    });
  }

  return variation;
}

function generateLineups(players) {
  if (!players.length) return [];

  const numPos  = Math.min(9, players.length);
  const posPool = POSITIONS.slice(0, numPos);
  const extra   = players.length - 9; // players who need rotation (may be 0 or negative)

  const lineups = [];

  for (let inning = 0; inning < 9; inning++) {
    let active;

    if (players.length <= 9) {
      active = players;
    } else {
      // Fair rotation: figure out which players sit this inning
      const numSitting = players.length - 9;
      const sittingStart = (inning * numSitting) % players.length;
      const sittingSet = new Set();
      for (let s = 0; s < numSitting; s++) {
        sittingSet.add((sittingStart + s) % players.length);
      }
      active = players.filter((_, idx) => !sittingSet.has(idx));
    }

    const base = greedyAssign(active, posPool);

    // First inning or whenever player rotation changes: use pure greedy
    // Otherwise add light variation
    if (inning === 0 || players.length > 9) {
      lineups.push(base);
    } else {
      lineups.push(applyVariation(base, active));
    }
  }

  return lineups;
}

module.exports = { generateLineups, POSITIONS, POSITION_NAMES };
