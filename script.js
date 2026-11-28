'use strict';

/* ============================================================
   QA WORKSPACE - Application Script
   View switching, sidebar, filters, bar animations
   ============================================================ */

let loadingComplete = false;

const sidebar        = document.getElementById('sidebar');
const sidebarToggle  = document.getElementById('sidebarToggle');
const sidebarOverlay = document.getElementById('sidebarOverlay');
const workspace      = document.getElementById('workspace');

/* ============================================================
   VIEW NAVIGATION
   ============================================================ */
const navItems   = document.querySelectorAll('[data-view]');
const allViews   = document.querySelectorAll('.view');
let   activeView = 'dashboard';

function switchView(viewId) {
  if (viewId === activeView) return;

  // Deactivate all
  allViews.forEach(v => v.classList.remove('view-active'));
  document.querySelectorAll('.sn-item[data-view]').forEach(n => n.classList.remove('active'));

  // Activate target
  const targetView = document.getElementById('view-' + viewId);
  const targetNav  = document.querySelector(`.sn-item[data-view="${viewId}"]`);

  if (!targetView) return;
  targetView.classList.add('view-active');
  if (targetNav) targetNav.classList.add('active');

  // Scroll workspace to top
  workspace.scrollTop = 0;

  activeView = viewId;

  // Update URL hash (for bookmarking / back button)
  history.replaceState(null, '', '#' + viewId);

  // Close sidebar on mobile/tablet
  if (window.innerWidth < 1024) closeSidebar();

  // Trigger bar animations when view becomes visible (deferred until loading screen gone)
  if (loadingComplete) requestAnimationFrame(() => {
    animateBarsInView(targetView);
    countUpInView(targetView);
  });
}

// Wire up sidebar nav items
navItems.forEach(item => {
  const view = item.dataset.view;
  if (!view) return;
  item.addEventListener('click', e => {
    e.preventDefault();
    switchView(view);
  });
  item.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); switchView(view); }
  });
});

// Quick access buttons (dashboard panel)
document.querySelectorAll('.ql-btn[data-view]').forEach(btn => {
  btn.addEventListener('click', () => switchView(btn.dataset.view));
});

// Sidebar profile header → dashboard
const sbProject = document.querySelector('.sb-project');
if (sbProject) {
  sbProject.addEventListener('click', e => {
    if (!e.target.closest('.sb-close')) switchView('dashboard');
  });
}

// Handle hash on load
function initFromHash() {
  const hash = window.location.hash.replace('#', '');
  if (hash && document.getElementById('view-' + hash)) {
    switchView(hash);
  }
  // Bar animations are triggered by the loading screen dismissal code below
}

/* ============================================================
   SIDEBAR TOGGLE
   ============================================================ */
function openSidebar() {
  sidebar.classList.add('sidebar-open');
  sidebarOverlay.classList.add('visible');
  sidebarToggle.setAttribute('aria-expanded', 'true');
  document.body.style.overflow = 'hidden';
}

function closeSidebar() {
  sidebar.classList.remove('sidebar-open');
  sidebarOverlay.classList.remove('visible');
  sidebarToggle.setAttribute('aria-expanded', 'false');
  document.body.style.overflow = '';
}

sidebarToggle.addEventListener('click', () => {
  if (window.innerWidth >= 1024) return;
  if (sidebar.classList.contains('sidebar-open')) closeSidebar();
  else openSidebar();
});

const sidebarClose = document.getElementById('sidebarClose');
if (sidebarClose) sidebarClose.addEventListener('click', closeSidebar);

sidebarOverlay.addEventListener('click', closeSidebar);

// On desktop (≥1024px) sidebar is always visible - ensure no leftover open state
window.addEventListener('resize', () => {
  if (window.innerWidth >= 1024) {
    sidebar.classList.remove('sidebar-open');
    sidebarOverlay.classList.remove('visible');
    sidebarToggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && sidebar.classList.contains('sidebar-open')) closeSidebar();
});

/* ============================================================
   BAR ANIMATIONS (mini skills, language bars, skill table bars)
   ============================================================ */
function animateBarsInView(container) {
  container.querySelectorAll('[data-w]').forEach(el => {
    const w = el.dataset.w + '%';
    // Reset to 0 so the transition always fires, then apply target in
    // the next two animation frames (double-rAF ensures the browser has
    // committed width:0 to layout before we change it to the target).
    el.style.width = '0%';
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        el.style.width = w;
      });
    });
  });
}

/* ============================================================
   WORK BOARD - STATUS FILTER
   ============================================================ */
const filterBtns = document.querySelectorAll('.btf-btn[data-filter]');

filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('btf-active'));
    btn.classList.add('btf-active');

    const filter = btn.dataset.filter;
    document.querySelectorAll('.issue-card').forEach(card => {
      const status = card.dataset.status;
      if (filter === 'all') {
        card.style.display = '';
      } else if (filter === 'active' && status === 'active') {
        card.style.display = '';
      } else if (filter === 'closed' && status === 'closed') {
        card.style.display = '';
      } else {
        card.style.display = 'none';
      }
    });

    updateColumnCounts();
    updateColumnVisibility(filter);
  });
});

function updateColumnCounts() {
  document.querySelectorAll('.kanban-col').forEach(col => {
    const visible = col.querySelectorAll('.issue-card:not([style*="none"])').length;
    const countEl = col.querySelector('.kc-count');
    if (!countEl) return;
    countEl.textContent = visible;
    countEl.setAttribute('aria-label', i18n.t('board.issueCount', { count: visible }));
  });
}

function updateColumnVisibility(filter) {
  const colActive = document.getElementById('col-active');
  const colDone   = document.getElementById('col-done');
  if (!colActive || !colDone) return;

  if (filter === 'all') {
    colActive.style.display = '';
    colDone.style.display   = '';
  } else if (filter === 'active') {
    colActive.style.display = '';
    colDone.style.display   = 'none';
  } else if (filter === 'closed') {
    colActive.style.display = 'none';
    colDone.style.display   = '';
  }
}

/* ============================================================
   CERTIFICATIONS - ISSUER FILTER
   ============================================================ */
const certFilterBtns = document.querySelectorAll('.cf-btn[data-cf]');

certFilterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    certFilterBtns.forEach(b => b.classList.remove('cf-active'));
    btn.classList.add('cf-active');

    const filter = btn.dataset.cf;
    document.querySelectorAll('.cert-row').forEach(row => {
      const issuer = row.dataset.issuer;
      if (filter === 'all' || filter === issuer) {
        row.style.display = '';
      } else {
        row.style.display = 'none';
      }
    });
  });
});

/* ============================================================
   PROJECTS - EXPAND / COLLAPSE CARDS
   ============================================================ */
document.querySelectorAll('.project-card').forEach(card => {
  card.addEventListener('click', e => {
    if (e.target.closest('a')) return;
    card.classList.toggle('pc-open');
  });
  card.addEventListener('keydown', e => {
    if (e.target !== card) return; // let links inside the card handle their own keys
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      card.classList.toggle('pc-open');
    }
  });
});

/* ============================================================
   LANGUAGE TOGGLE (EN / BG)
   Text swaps in place, so the current view, filters and open
   project cards are all preserved.
   ============================================================ */
const langBtns = document.querySelectorAll('.lang-btn[data-lang]');

function syncLangButtons(lang) {
  langBtns.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.lang === lang)));
}

langBtns.forEach(btn => {
  btn.addEventListener('click', () => i18n.setLanguage(btn.dataset.lang));
});

document.addEventListener('i18n:change', e => {
  syncLangButtons(e.detail.lang);
  updateColumnCounts();
  renderTerminalStatic();
});

const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ============================================================
   HERO TERMINAL - a Playwright-style test run "about me"
   ============================================================ */
const termBody   = document.getElementById('termBody');
const termReplay = document.getElementById('termReplay');
let   termRunId  = 0;

const TERM_TESTS = [['t1', 210], ['t2', 140], ['t3', 320], ['t4', 260], ['t5', 180]];

function escHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function termLines() {
  const lines = [];
  lines.push({ html: '<span class="t-dim">' + escHtml(i18n.t('hero.run')) + '</span>' });
  lines.push({ html: '' });
  TERM_TESTS.forEach(([key, ms]) => {
    lines.push({
      cls: 'tl-test',
      html: '<span class="t-ok">✓</span>' + escHtml(i18n.t('hero.' + key)) + ' <span class="t-dim">(' + ms + 'ms)</span>'
    });
  });
  lines.push({ html: '' });
  lines.push({
    html: '<span class="t-pass">' + escHtml(i18n.t('hero.passed')) + '</span> <span class="t-dim">(1.1s)</span>  ' +
          '<span class="t-ready">' + escHtml(i18n.t('hero.ready')) + '</span><span class="t-cursor"></span>'
  });
  return lines;
}

const TERM_CMD = 'npx playwright test georgi.spec.ts';

function termLine(line) {
  const div = document.createElement('div');
  div.className = 'tl' + (line.cls ? ' ' + line.cls : '');
  div.innerHTML = line.html;
  return div;
}

function termPromptLine(cmdText) {
  return termLine({ html: '<span class="t-prompt">$</span> <span class="t-cmd">' + escHtml(cmdText) + '</span>' });
}

function renderTerminalStatic() {
  if (!termBody) return;
  termRunId++;
  termBody.innerHTML = '';
  termBody.appendChild(termPromptLine(TERM_CMD));
  termLines().forEach(l => termBody.appendChild(termLine(l)));
}

function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

async function playTerminal() {
  if (!termBody) return;
  if (prefersReducedMotion) { renderTerminalStatic(); return; }

  const id = ++termRunId;
  termBody.innerHTML = '';

  // Type the command
  const prompt = termPromptLine('');
  const cmdEl  = prompt.querySelector('.t-cmd');
  const cursor = document.createElement('span');
  cursor.className = 't-cursor';
  prompt.appendChild(cursor);
  termBody.appendChild(prompt);

  await wait(350);
  for (let i = 1; i <= TERM_CMD.length; i++) {
    if (id !== termRunId) return;
    cmdEl.textContent = TERM_CMD.slice(0, i);
    await wait(28 + Math.random() * 30);
  }
  await wait(380);
  if (id !== termRunId) return;
  cursor.remove();

  // Print the results line by line
  const lines = termLines();
  for (let i = 0; i < lines.length; i++) {
    if (id !== termRunId) return;
    termBody.appendChild(termLine(lines[i]));
    await wait(lines[i].cls === 'tl-test' ? 260 : 160);
  }
}

if (termBody) {
  // Click anywhere in the terminal to skip the animation
  termBody.addEventListener('click', () => renderTerminalStatic());
  if (termReplay) termReplay.addEventListener('click', () => playTerminal());
  renderTerminalStatic(); // content is there even before the run starts
}

/* ============================================================
   COUNT-UP NUMBERS (metric cards, featured certificate)
   Runs once per view, the first time it is shown.
   ============================================================ */
const countedViews = new Set();

function countUpInView(container) {
  if (!container || countedViews.has(container.id)) return;
  countedViews.add(container.id);
  if (prefersReducedMotion) return;

  container.querySelectorAll('.metric-val, .cfb-stat-num').forEach(el => {
    const m = el.textContent.trim().match(/^(\d+)(.*)$/);
    if (!m) return;
    const target = Number(m[1]);
    const suffix = m[2];
    if (target === 0) return;
    const start = performance.now();
    const dur   = 900;
    const step  = now => {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    el.textContent = '0' + suffix;
    requestAnimationFrame(step);
  });
}

/* ============================================================
   BUG EASTER EGG
   Every so often a small bug crawls across the screen.
   Click it to "report" it.
   ============================================================ */
const BugHunt = (function () {
  const SVG =
    '<svg viewBox="0 0 32 32" aria-hidden="true">' +
      '<g stroke="currentColor" stroke-width="1.7" stroke-linecap="round" fill="none">' +
        '<path d="M10 13 5 10M9.5 18H4M10 23l-5 3M22 13l5-3M22.5 18H28M22 23l5 3M13.5 6.5 11.5 3M18.5 6.5l2-3.5"/>' +
      '</g>' +
      '<circle cx="16" cy="9.5" r="4" fill="currentColor"/>' +
      '<ellipse cx="16" cy="19" rx="7.2" ry="9" fill="#e5484d"/>' +
      '<path d="M16 10.5v17.4" stroke="#1b1f24" stroke-width="1.4"/>' +
      '<g fill="#1b1f24"><circle cx="12.7" cy="15.5" r="1.7"/><circle cx="19.3" cy="15.5" r="1.7"/>' +
      '<circle cx="12.9" cy="22" r="1.6"/><circle cx="19.1" cy="22" r="1.6"/></g>' +
    '</svg>';

  let caught = false;
  let timer  = null;
  let toastEl = null;

  try { caught = sessionStorage.getItem('gk-bug') === '1'; } catch (e) {}

  function showToast(text) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = text;
    requestAnimationFrame(() => toastEl.classList.add('show'));
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(() => toastEl.classList.remove('show'), 3600);
  }

  function spawn() {
    if (caught || document.hidden || document.querySelector('.bug')) { schedule(45000); return; }

    const bug = document.createElement('button');
    bug.type = 'button';
    bug.className = 'bug';
    bug.tabIndex = -1;
    bug.setAttribute('aria-hidden', 'true');
    bug.style.setProperty('--bug-y', Math.round(30 + Math.random() * 55) + 'vh');
    bug.style.setProperty('--bug-dur', Math.round(13 + Math.random() * 5) + 's');
    bug.innerHTML = '<div class="bug-inner">' + SVG + '</div>';

    bug.addEventListener('click', () => {
      caught = true;
      try { sessionStorage.setItem('gk-bug', '1'); } catch (e) {}
      bug.classList.add('caught');
      showToast(i18n.t('bug.found'));
      setTimeout(() => bug.remove(), 600);
    });
    bug.addEventListener('animationend', e => {
      if (e.animationName === 'bugCrawl') { bug.remove(); schedule(45000); }
    });

    document.body.appendChild(bug);
  }

  function schedule(ms) {
    clearTimeout(timer);
    if (!caught) timer = setTimeout(spawn, ms);
  }

  return {
    start() {
      if (prefersReducedMotion || caught) return;
      schedule(15000);
    }
  };
}());

/* ============================================================
   INIT
   ============================================================ */
syncLangButtons(i18n.getLanguage());
updateColumnCounts();
initFromHash();

// Runs once the welcome screen is gone
function onAppReady() {
  loadingComplete = true;
  const active = document.querySelector('.view.view-active');
  if (active) {
    animateBarsInView(active);
    countUpInView(active);
  }
  playTerminal();
  BugHunt.start();
}

// Welcome screen: dismiss after delay, then start the view animations
(function () {
  const ls = document.getElementById('loadingScreen');
  if (!ls) {
    requestAnimationFrame(onAppReady);
    return;
  }
  setTimeout(() => {
    ls.classList.add('ls-fade-out');
    ls.addEventListener('transitionend', () => {
      ls.style.display = 'none';
      onAppReady();
    }, { once: true });
  }, 1300);
}());

(function () {
  const base = 'https://abacus.jasoncameron.dev';
  const ns   = 'gk-pf';
  const src  = ['cv', 'linkedin', 'github'];
  const n    = 14;

  const q   = new URLSearchParams(location.search);
  const m   = q.get('m');
  const day = d => 'd-' + d.toISOString().slice(0, 10);

  try {
    if (m === '0' || m === '2') localStorage.setItem('gk-m', '1');
    if (m === '1') localStorage.removeItem('gk-m');
  } catch (e) {}

  if (m === '2') { render(); return; }

  try {
    if (localStorage.getItem('gk-m') || sessionStorage.getItem('gk-s')) return;
    sessionStorage.setItem('gk-s', '1');
  } catch (e) { return; }

  const send = k => fetch(`${base}/hit/${ns}/${k}`).catch(() => {});
  send('v');
  send(day(new Date()));
  const r = (q.get('ref') || '').toLowerCase();
  if (src.includes(r)) send('r-' + r);

  function render() {
    const read = k => fetch(`${base}/get/${ns}/${k}`)
      .then(res => (res.ok ? res.json() : { value: 0 }))
      .then(j => j.value || 0)
      .catch(() => '?');

    const days = [];
    for (let i = 0; i < n; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push(day(d));
    }

    const el = document.createElement('div');
    el.className = 'gk-p';
    el.textContent = '…';
    document.body.appendChild(el);

    Promise.all([read('v'), ...days.map(read), ...src.map(s => read('r-' + s))]).then(vals => {
      const dv = vals.slice(1, 1 + n);
      const sv = vals.slice(1 + n);
      el.innerHTML =
        '<button type="button" class="gk-p-x" aria-label="Close">×</button>' +
        `<h3>${vals[0]}</h3>` +
        '<ul>' + days.map((k, i) => `<li><span>${k.slice(2)}</span><b>${dv[i]}</b></li>`).join('') + '</ul>' +
        '<ul>' + src.map((s, i) => `<li><span>${s}</span><b>${sv[i]}</b></li>`).join('') + '</ul>';
      el.querySelector('.gk-p-x').addEventListener('click', () => el.remove());
    });
  }
}());
