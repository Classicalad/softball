/* Attendance page logic */
(function () {
  'use strict';

  let currentGameDate = null;
  let attendanceStatus = 'yes';

  // ── Init ────────────────────────────────────────────────────────
  async function init() {
    SoftballDiamond.init('diamond-container');
    setupToggle();
    setupForm();
    await loadGameDate();
    await loadAttendees();
  }

  // ── Game date ────────────────────────────────────────────────────
  async function loadGameDate() {
    try {
      const res  = await fetch('/api/attendance/current-game');
      const data = await res.json();

      if (data.seasonOver || !data.gameDate) {
        renderSeasonOver();
        return;
      }

      currentGameDate = data.gameDate;
      renderGameBanner(currentGameDate);
    } catch (e) {
      console.error('Failed to load game date', e);
    }
  }

  function renderGameBanner(dateStr) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const game  = new Date(dateStr + 'T12:00:00');
    const diff  = Math.round((game - today) / 864e5);

    const SEASON_START = new Date('2026-05-04T12:00:00');
    const isPreseason  = today < SEASON_START;

    const display = game.toLocaleDateString('en-US', {
      weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
    });

    // Game number: weeks from May 4
    const weekNum = Math.round((game - SEASON_START) / (7 * 864e5)) + 1;

    document.getElementById('game-date-text').textContent = display;
    document.getElementById('game-number').textContent =
      isPreseason ? 'Season opener!' : `Game #${weekNum} of the season`;

    const badge = document.getElementById('game-status-badge');
    if (diff === 0) {
      badge.textContent = '⚾ Game Day!';
      badge.className   = 'game-status-badge badge-today';
    } else if (isPreseason) {
      badge.textContent = `${diff} days until season opener`;
      badge.className   = 'game-status-badge badge-preseason';
    } else if (diff === 1) {
      badge.textContent = 'Tomorrow!';
      badge.className   = 'game-status-badge badge-soon';
    } else if (diff < 7) {
      badge.textContent = `In ${diff} days`;
      badge.className   = 'game-status-badge badge-soon';
    } else {
      badge.textContent = `In ${diff} days`;
      badge.className   = 'game-status-badge badge-future';
    }
  }

  function renderSeasonOver() {
    document.getElementById('game-date-text').textContent = 'Season Complete';
    document.getElementById('game-number').textContent    = 'See you next year!';
    const badge = document.getElementById('game-status-badge');
    badge.textContent = 'Off-season';
    badge.className   = 'game-status-badge badge-over';

    // Disable form
    document.getElementById('attendance-form').style.opacity = '.5';
    document.getElementById('attendance-form').style.pointerEvents = 'none';
  }

  // ── Attendees ────────────────────────────────────────────────────
  async function loadAttendees() {
    if (!currentGameDate) return;
    try {
      const res  = await fetch(`/api/attendance?gameDate=${currentGameDate}`);
      const data = await res.json();
      renderRoster(data.players || []);
    } catch (e) {
      console.error('Failed to load attendees', e);
    }
  }

  function renderRoster(players) {
    const list  = document.getElementById('roster-list');
    const count = document.getElementById('player-count');

    const yes   = players.filter(p => p.status === 'yes');
    const maybe = players.filter(p => p.status === 'maybe');

    count.textContent = `(${yes.length} coming${maybe.length ? `, ${maybe.length} maybe` : ''})`;

    if (!players.length) {
      list.innerHTML = '<p class="empty-state">No one has signed up yet. Be the first!</p>';
      return;
    }

    list.innerHTML = players.map(p => {
      const initials = p.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
      const prefs    = [p.pref1, p.pref2, p.pref3].filter(Boolean);
      const prefHtml = prefs.map((pr, i) =>
        `<span class="pref-chip p${i + 1}">${pr}</span>`
      ).join('');

      return `
        <div class="player-card">
          <div class="player-avatar">${initials}</div>
          <div class="player-info">
            <div class="player-name">${escHtml(p.name)}</div>
            <div class="player-prefs">${prefHtml || '<span style="font-size:.75rem;color:#999">No positions selected</span>'}</div>
          </div>
          <span class="player-status status-${p.status}">
            ${p.status === 'yes' ? 'Coming' : 'Maybe'}
          </span>
        </div>`;
    }).join('');
  }

  // ── Form ─────────────────────────────────────────────────────────
  function setupToggle() {
    document.querySelectorAll('.toggle-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        attendanceStatus = btn.dataset.value;
      });
    });
  }

  function setupForm() {
    document.getElementById('attendance-form').addEventListener('submit', async e => {
      e.preventDefault();
      if (!currentGameDate) return;

      const name = document.getElementById('player-name').value.trim();
      if (!name) { toast('Please enter your name', true); return; }

      const [pref1, pref2, pref3] = SoftballDiamond.getSelected();

      const btn = e.target.querySelector('.btn-primary');
      btn.disabled    = true;
      btn.textContent = 'Saving…';

      try {
        const res = await fetch('/api/attendance', {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify({
            playerName: name,
            status:     attendanceStatus,
            pref1:      pref1 || null,
            pref2:      pref2 || null,
            pref3:      pref3 || null,
            gameDate:   currentGameDate,
          }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Server error');

        toast(`Got it, ${name}! You're marked as ${attendanceStatus === 'yes' ? 'coming' : 'maybe'}.`);
        document.getElementById('player-name').value = '';
        SoftballDiamond.reset();
        attendanceStatus = 'yes';
        document.querySelectorAll('.toggle-btn').forEach((b, i) => b.classList.toggle('active', i === 0));
        await loadAttendees();
      } catch (err) {
        toast(err.message || 'Something went wrong', true);
      } finally {
        btn.disabled    = false;
        btn.textContent = 'Mark Attendance';
      }
    });
  }

  // ── Utilities ────────────────────────────────────────────────────
  function escHtml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  let toastTimer;
  function toast(msg, isError = false) {
    let el = document.getElementById('toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.className = 'toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.className = `toast${isError ? ' error' : ''}`;
    requestAnimationFrame(() => el.classList.add('show'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
