/* Lineups page logic */
(function () {
  'use strict';

  const PREF_LABELS = { 1: '1st', 2: '2nd', 3: '3rd', 0: '—' };

  let currentGameDate = null;

  async function init() {
    await loadGameDate();
    await loadLineups();
    document.getElementById('generate-btn').addEventListener('click', generateLineups);
  }

  async function loadGameDate() {
    try {
      const res  = await fetch('/api/attendance/current-game');
      const data = await res.json();

      if (data.seasonOver || !data.gameDate) {
        document.getElementById('lineup-game-date').textContent = 'Season is over. See you next year!';
        document.getElementById('generate-btn').disabled = true;
        return;
      }

      currentGameDate = data.gameDate;
      const d = new Date(data.gameDate + 'T12:00:00');
      const display = d.toLocaleDateString('en-US', {
        weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
      });
      document.getElementById('lineup-game-date').textContent = `Game on ${display}`;
    } catch (e) {
      console.error(e);
    }
  }

  async function loadLineups() {
    if (!currentGameDate) return;
    try {
      const res  = await fetch(`/api/lineups?gameDate=${currentGameDate}`);
      const data = await res.json();

      if (data.generated && data.lineups.length) {
        renderLineups(data.lineups);
        renderGeneratedAt(data.generatedAt);
      } else {
        renderNoLineups();
      }
    } catch (e) {
      console.error('Failed to load lineups', e);
    }
  }

  async function generateLineups() {
    if (!currentGameDate) return;

    const btn = document.getElementById('generate-btn');
    btn.disabled   = true;
    btn.innerHTML  = '<span class="spinner"></span>Generating…';

    try {
      const res  = await fetch('/api/lineups/generate', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ gameDate: currentGameDate }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Failed to generate');

      renderLineups(data.lineups);
      renderGeneratedAt(data.generatedAt);
    } catch (err) {
      alert(err.message);
    } finally {
      btn.disabled  = false;
      btn.innerHTML = 'Regenerate Lineups';
    }
  }

  function renderLineups(lineups) {
    const container = document.getElementById('lineups-container');

    const grid = document.createElement('div');
    grid.className = 'inning-grid';

    lineups.forEach(({ inning, lineup }) => {
      const prefScore = lineup.reduce((s, e) => s + (e.prefRank > 0 ? 1 : 0), 0);
      const total     = lineup.length;

      const card = document.createElement('div');
      card.className = 'inning-card';

      card.innerHTML = `
        <div class="inning-header">
          <span class="inning-title">Inning ${inning}</span>
          <span class="inning-pref-score">${prefScore}/${total} preferred</span>
        </div>
        <table class="lineup-table">
          <thead>
            <tr>
              <th>Pos</th>
              <th>Player</th>
              <th>Pref</th>
            </tr>
          </thead>
          <tbody>
            ${lineup.map(entry => `
              <tr>
                <td><span class="pos-tag">${escHtml(entry.position)}</span></td>
                <td>${escHtml(entry.player)}</td>
                <td>
                  <span class="pref-dot r${entry.prefRank}"></span>
                  ${PREF_LABELS[entry.prefRank] || '—'}
                </td>
              </tr>`
            ).join('')}
          </tbody>
        </table>`;

      grid.appendChild(card);
    });

    container.innerHTML = '';
    container.appendChild(grid);
  }

  function renderNoLineups() {
    document.getElementById('lineups-container').innerHTML = `
      <div class="no-lineups">
        <h3>No lineups yet</h3>
        <p>Once attendance is in, hit "Generate Lineups" to build the 9-inning rotations.</p>
      </div>`;
  }

  function renderGeneratedAt(ts) {
    if (!ts) return;
    const d   = new Date(ts);
    const str = d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    let el = document.getElementById('generated-at');
    if (!el) {
      el = document.createElement('p');
      el.id = 'generated-at';
      el.className = 'generated-at';
      document.getElementById('lineups-container').after(el);
    }
    el.textContent = `Lineups generated ${str}`;
  }

  function escHtml(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
