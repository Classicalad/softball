/**
 * Interactive Softball Diamond
 * Renders an SVG diamond and manages position selection (up to 3 ranked picks).
 */
(function () {
  'use strict';

  const POSITIONS = [
    { id: 'P',  label: 'P',  name: 'Pitcher',      x: 240, y: 270 },
    { id: 'C',  label: 'C',  name: 'Catcher',      x: 240, y: 395 },
    { id: '1B', label: '1B', name: '1st Base',     x: 365, y: 248 },
    { id: '2B', label: '2B', name: '2nd Base',     x: 308, y: 192 },
    { id: '3B', label: '3B', name: '3rd Base',     x: 115, y: 248 },
    { id: 'SS', label: 'SS', name: 'Shortstop',    x: 172, y: 192 },
    { id: 'LF', label: 'LF', name: 'Left Field',   x: 78,  y: 95  },
    { id: 'CF', label: 'CF', name: 'Center Field', x: 240, y: 52  },
    { id: 'RF', label: 'RF', name: 'Right Field',  x: 402, y: 95  },
  ];

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const R = 26; // circle radius

  let selected = []; // ordered list of position IDs (max 3)

  function rank(id) { return selected.indexOf(id) + 1; } // 0 = not selected

  function circleColor(r) {
    if (r === 1) return { fill: '#FFD700', stroke: '#B8860B', text: '#5A3A00' };
    if (r === 2) return { fill: '#C0C0C0', stroke: '#888',    text: '#333' };
    if (r === 3) return { fill: '#CD7F32', stroke: '#8B4513', text: '#fff' };
    return { fill: 'rgba(255,255,255,.15)', stroke: 'rgba(255,255,255,.5)', text: '#fff' };
  }

  function updateCircle(posId) {
    const g    = document.getElementById('pos-' + posId);
    const circ = g.querySelector('circle');
    const txt  = g.querySelector('.pos-label');
    const rtxt = g.querySelector('.pos-rank');
    const r    = rank(posId);
    const col  = circleColor(r);

    circ.setAttribute('fill',   col.fill);
    circ.setAttribute('stroke', col.stroke);
    txt.setAttribute('fill',    col.text);

    if (r) {
      rtxt.setAttribute('fill', col.text);
      rtxt.textContent = r;
      rtxt.style.display = '';
    } else {
      rtxt.style.display = 'none';
    }
  }

  function togglePosition(posId) {
    const r = rank(posId);
    if (r) {
      // Deselect
      selected = selected.filter(id => id !== posId);
    } else if (selected.length < 3) {
      selected.push(posId);
    } else {
      // Replace 3rd pick
      selected[2] = posId;
    }
    // Redraw all circles
    POSITIONS.forEach(p => updateCircle(p.id));
    updateBadges();
  }

  function updateBadges() {
    const badges = document.querySelectorAll('.pos-badge');
    const labels = ['1st choice', '2nd choice', '3rd choice'];
    badges.forEach((badge, i) => {
      const posId = selected[i];
      if (posId) {
        const pos = POSITIONS.find(p => p.id === posId);
        badge.textContent = `${labels[i]}: ${pos.name}`;
        badge.className = `pos-badge rank-${i + 1}`;
      } else {
        badge.textContent = `${labels[i]}: —`;
        badge.className = 'pos-badge';
      }
    });
  }

  function buildSVG(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('id', 'softball-diamond');
    svg.setAttribute('viewBox', '0 0 480 430');
    svg.setAttribute('xmlns', SVG_NS);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Softball diamond position selector');

    // ── Field background ──────────────────────────────────────────
    const fieldBg = createEl('rect', { x: 0, y: 0, width: 480, height: 430, fill: '#2A5E34' });
    svg.appendChild(fieldBg);

    // Fair territory (fan shape from home plate)
    const fairTerritory = createEl('polygon', {
      points: '240,410 22,155 240,10 458,155',
      fill: '#3A7A46',
    });
    svg.appendChild(fairTerritory);

    // Outfield warning track (subtle arc, darker ring)
    const track = createEl('polygon', {
      points: '240,410 30,165 240,22 450,165',
      fill: 'none',
      stroke: '#8B6914',
      'stroke-width': 10,
      'stroke-linejoin': 'round',
    });
    svg.appendChild(track);

    // Infield dirt diamond
    const dirt = createEl('polygon', {
      points: '240,408 375,258 240,108 105,258',
      fill: '#C8946A',
    });
    svg.appendChild(dirt);

    // Grass cutout (inner square of infield)
    const grass = createEl('polygon', {
      points: '240,370 345,270 240,170 135,270',
      fill: '#4A9C5B',
    });
    svg.appendChild(grass);

    // Base paths (chalk lines)
    [
      '240,408 375,258',
      '375,258 240,108',
      '240,108 105,258',
      '105,258 240,408',
    ].forEach(pts => {
      svg.appendChild(createEl('line', {
        x1: pts.split(' ')[0].split(',')[0], y1: pts.split(' ')[0].split(',')[1],
        x2: pts.split(' ')[1].split(',')[0], y2: pts.split(' ')[1].split(',')[1],
        stroke: 'rgba(255,255,255,.4)',
        'stroke-width': 1.5,
      }));
    });

    // Foul lines
    [
      { x1: 240, y1: 408, x2: 22,  y2: 155 },
      { x1: 240, y1: 408, x2: 458, y2: 155 },
    ].forEach(attrs => {
      svg.appendChild(createEl('line', {
        ...attrs,
        stroke: 'rgba(255,255,255,.25)',
        'stroke-width': 1,
      }));
    });

    // Pitcher's mound (dirt circle)
    svg.appendChild(createEl('circle', { cx: 240, cy: 270, r: 14, fill: '#C8946A' }));
    svg.appendChild(createEl('circle', { cx: 240, cy: 270, r: 14, fill: 'none', stroke: '#A0714A', 'stroke-width': 1.5 }));

    // Bases (white squares, rotated 45°)
    const bases = [
      { cx: 375, cy: 258, label: '1B' },
      { cx: 240, cy: 108, label: '2B' },
      { cx: 105, cy: 258, label: '3B' },
    ];
    bases.forEach(b => {
      const g = createEl('g', { transform: `translate(${b.cx},${b.cy}) rotate(45)` });
      g.appendChild(createEl('rect', { x: -8, y: -8, width: 16, height: 16, fill: 'white', rx: 1 }));
      svg.appendChild(g);
    });

    // Home plate (pentagon shape)
    svg.appendChild(createEl('polygon', {
      points: '240,416 248,408 248,400 232,400 232,408',
      fill: 'white',
    }));

    // ── Interactive position circles ───────────────────────────────
    POSITIONS.forEach(pos => {
      const g = createEl('g', {
        id:     'pos-' + pos.id,
        class:  'pos-circle',
        cursor: 'pointer',
      });

      // Shadow
      g.appendChild(createEl('circle', {
        cx: pos.x + 1, cy: pos.y + 2, r: R,
        fill: 'rgba(0,0,0,.25)',
      }));

      // Main circle
      const col = circleColor(0);
      g.appendChild(createEl('circle', {
        cx: pos.x, cy: pos.y, r: R,
        fill:          col.fill,
        stroke:        col.stroke,
        'stroke-width': 2,
      }));

      // Position abbreviation
      const abbr = createEl('text', {
        x: pos.x, y: pos.y + 4,
        'text-anchor':    'middle',
        'dominant-baseline': 'middle',
        fill:             col.text,
        'font-size':      pos.label.length > 1 ? 11 : 13,
        'font-family':    'Oswald, sans-serif',
        'font-weight':    '600',
        class:            'pos-label',
        'pointer-events': 'none',
      });
      abbr.textContent = pos.label;
      g.appendChild(abbr);

      // Rank number (hidden by default)
      const rankTxt = createEl('text', {
        x: pos.x + R - 7, y: pos.y - R + 7,
        'text-anchor':    'middle',
        'dominant-baseline': 'middle',
        fill:             col.text,
        'font-size':      9,
        'font-family':    'Oswald, sans-serif',
        'font-weight':    '700',
        class:            'pos-rank pos-rank-text',
        'pointer-events': 'none',
      });
      rankTxt.style.display = 'none';
      g.appendChild(rankTxt);

      // Position name tooltip label (below circle)
      const nameLbl = createEl('text', {
        x: pos.x, y: pos.y + R + 11,
        'text-anchor':    'middle',
        fill:             'rgba(255,255,255,.6)',
        'font-size':      8,
        'font-family':    'Inter, sans-serif',
        'pointer-events': 'none',
      });
      nameLbl.textContent = pos.name;
      g.appendChild(nameLbl);

      g.addEventListener('click', () => togglePosition(pos.id));
      svg.appendChild(g);
    });

    container.appendChild(svg);
  }

  function createEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    return el;
  }

  // Public API
  window.SoftballDiamond = {
    init(containerId) { buildSVG(containerId); },
    getSelected()     { return [...selected]; },
    reset()           {
      selected = [];
      POSITIONS.forEach(p => updateCircle(p.id));
      updateBadges();
    },
  };
})();
