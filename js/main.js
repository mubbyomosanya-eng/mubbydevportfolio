/* ============================================================
   THEME MANAGEMENT
   ============================================================ */
const html = document.documentElement;
const STORAGE_KEY = 'theme';
const THEME_COLORS = { dark: '#0b0b0d', light: '#faf9f6' };

function getSystemTheme() {
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

function getStoredTheme() {
  try { return localStorage.getItem(STORAGE_KEY); } catch { return null; }
}

function setTheme(theme, persist = true) {
  html.setAttribute('data-theme', theme);
  if (persist) {
    try { localStorage.setItem(STORAGE_KEY, theme); } catch {}
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = THEME_COLORS[theme] || THEME_COLORS.dark;
}

(function initTheme() {
  setTheme(getStoredTheme() || getSystemTheme(), false);

  // Follow system when user hasn't explicitly chosen
  window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', e => {
    if (!getStoredTheme()) setTheme(e.matches ? 'light' : 'dark', false);
  });
})();

document.getElementById('themeToggle')?.addEventListener('click', () => {
  const current = html.getAttribute('data-theme');
  setTheme(current === 'dark' ? 'light' : 'dark');
});

/* ============================================================
   MOBILE MENU
   ============================================================ */
const menuToggle = document.getElementById('menuToggle');
const mobileMenu = document.getElementById('mobileMenu');

if (menuToggle && mobileMenu) {
  const setOpen = (open) => {
    mobileMenu.classList.toggle('open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  };

  menuToggle.addEventListener('click', () => {
    setOpen(!mobileMenu.classList.contains('open'));
  });

  mobileMenu.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => setOpen(false));
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && mobileMenu.classList.contains('open')) setOpen(false);
  });
}

/* ============================================================
   WELCOME ANIMATION
   ============================================================ */
(function initWelcome() {
  const welcome = document.getElementById('welcome');
  if (!welcome) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seen = false;
  try { seen = sessionStorage.getItem('welcome-seen') === '1'; } catch {}

  if (seen || reduced) { welcome.remove(); return; }

  try { sessionStorage.setItem('welcome-seen', '1'); } catch {}

  let dismissed = false;
  const dismiss = () => {
    if (dismissed) return;
    dismissed = true;
    welcome.classList.add('leaving');
    setTimeout(() => welcome.remove(), 500);
  };

  document.getElementById('welcome-skip')?.addEventListener('click', dismiss);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') dismiss();
  });

  setTimeout(dismiss, 2600);
})();

/* ============================================================
   SUBTLE 3D TILT (desktop only, respects reduced motion)
   ============================================================ */
(function initTilt() {
  if (window.matchMedia('(hover: none)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const MAX = 4;

  document.querySelectorAll('.tilt').forEach(el => {
    el.addEventListener('mouseenter', () => { el.style.willChange = 'transform'; });
    el.addEventListener('mousemove', e => {
      const rect = el.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      el.style.transform =
        `perspective(1000px) rotateX(${(-y * MAX).toFixed(2)}deg) rotateY(${(x * MAX).toFixed(2)}deg)`;
    });
    el.addEventListener('mouseleave', () => {
      el.style.transform = '';
      el.style.willChange = '';
    });
  });
})();

/* ============================================================
   SCROLL REVEAL
   ============================================================ */
(function initReveal() {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  document.querySelectorAll('.reveal, .reveal-stagger').forEach(el => io.observe(el));
})();

/* ============================================================
   FOOTER YEAR
   ============================================================ */
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

/* ============================================================
   ACTIVE NAV (by pathname)
   ============================================================ */
(function setActiveNav() {
  const path = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  document.querySelectorAll('.nav-desktop a, .footer-nav a').forEach(a => {
    const href = (a.getAttribute('href') || '').split('/').pop().toLowerCase();
    if (href && href === path) a.classList.add('active');
  });
})();

/* ============================================================
   FILTER BAR (web / animation / vfx pages)
   ============================================================ */
document.querySelectorAll('.filter-bar').forEach(bar => {
  bar.addEventListener('click', e => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;

    const filter = btn.dataset.filter;

    bar.querySelectorAll('.filter-btn').forEach(b => {
      const active = b === btn;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });

    const scope = bar.closest('.filter-scope') || bar.parentElement;
    scope.querySelectorAll('[data-category]').forEach(card => {
      const cats = (card.dataset.category || '').split(/\s+/);
      const show = filter === 'all' || cats.includes(filter);
      card.classList.toggle('hidden', !show);
    });
  });
});

/* ============================================================
   BEFORE / AFTER SLIDER (vfx page)
   Pointer + touch + keyboard accessible. No dependencies.
   ============================================================ */
document.querySelectorAll('.ba-slider').forEach(slider => {
  const handle = slider.querySelector('.ba-handle');
  const before = slider.querySelector('.ba-before');
  if (!handle || !before) return;

  let pos = 50;
  let dragging = false;

  const setPos = (p) => {
    pos = Math.max(0, Math.min(100, p));
    handle.style.left = pos + '%';
    before.style.clipPath = `inset(0 ${100 - pos}% 0 0)`;
    handle.setAttribute('aria-valuenow', String(Math.round(pos)));
  };

  // Initialize — matches the CSS default
  setPos(50);

  const updateFromClientX = (clientX) => {
    const rect = slider.getBoundingClientRect();
    if (rect.width === 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPos(pct);
  };

  // Pointer events (covers mouse, touch, pen)
  slider.addEventListener('pointerdown', (e) => {
    dragging = true;
    try { slider.setPointerCapture(e.pointerId); } catch {}
    updateFromClientX(e.clientX);
    e.preventDefault();
  });

  slider.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    updateFromClientX(e.clientX);
  });

  const endDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    try { slider.releasePointerCapture(e.pointerId); } catch {}
  };
  slider.addEventListener('pointerup', endDrag);
  slider.addEventListener('pointercancel', endDrag);

  // Keyboard (handle is focusable, role=slider)
  handle.addEventListener('keydown', (e) => {
    const STEP = e.shiftKey ? 10 : 2;
    if (e.key === 'ArrowLeft') { setPos(pos - STEP); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { setPos(pos + STEP); e.preventDefault(); }
    else if (e.key === 'Home') { setPos(0); e.preventDefault(); }
    else if (e.key === 'End') { setPos(100); e.preventDefault(); }
  });
});

/* ============================================================
   SKILL BARS (about page)
   Animate width when the group scrolls into view.
   ============================================================ */
(function initSkillBars() {
  const groups = document.querySelectorAll('.skill-bars');
  if (!groups.length) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  groups.forEach(group => {
    const bars = group.querySelectorAll('.skill-fill[data-w]');
    if (!bars.length) return;

    if (reduced) {
      bars.forEach(b => { b.style.width = b.dataset.w + '%'; });
      return;
    }

    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          bars.forEach((b, i) => {
            setTimeout(() => { b.style.width = b.dataset.w + '%'; }, i * 80);
          });
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.25 });

    io.observe(group);
  });
})();

/* ============================================================
   CONTACT FORM (contact page)
   Builds a mailto: link with everything pre-filled.
   No third party, no backend — the visitor's email app opens.
   ============================================================ */
(function initContactForm() {
  const form = document.getElementById('contactForm');
  const status = document.getElementById('formStatus');
  if (!form || !status) return;

  const TARGET_EMAIL = 'mubbyomosanya@gmail.com';

  const setStatus = (type, message) => {
    status.className = 'form-status ' + type;
    status.textContent = message;
    status.style.display = 'block';
  };

  const clearStatus = () => {
    status.style.display = 'none';
    status.textContent = '';
    status.className = 'form-status';
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearStatus();

    const name = form.name.value.trim();
    const email = form.email.value.trim();
    const subject = form.subject.value.trim() || 'Portfolio enquiry';
    const message = form.message.value.trim();

    if (!name || !email || !message) {
      setStatus('error', 'Please fill in your name, email, and message.');
      return;
    }

    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!emailOk) {
      setStatus('error', 'That email address doesn\'t look right — please double-check it.');
      return;
    }

    const body =
      `Hi Mubarak,\n\n` +
      `Name: ${name}\n` +
      `Email: ${email}\n\n` +
      `${message}\n\n` +
      `— Sent from mubbydev.vercel.app`;

    const mailto =
      `mailto:${TARGET_EMAIL}` +
      `?subject=${encodeURIComponent(subject)}` +
      `&body=${encodeURIComponent(body)}`;

    setStatus('info', 'Opening your email app — click Send there to complete.');

    // Give the status a beat to be seen, then hand off to the OS
    setTimeout(() => {
      window.location.href = mailto;
    }, 300);

    // Best-effort: mark as done after a few seconds
    setTimeout(() => {
      setStatus('success',
        'If your email app didn\'t open, copy the address below and send manually. ' +
        'I\'ll reply within 24 hours.');
    }, 4000);
  });

  // Auto-clear status when the user starts editing again
  form.querySelectorAll('input, textarea').forEach(el => {
    el.addEventListener('input', () => {
      if (status.style.display === 'block' && status.classList.contains('error')) {
        clearStatus();
      }
    });
  });
})();

/* ============================================================
   COPY EMAIL BUTTON (contact page)
   Falls back gracefully when clipboard API is unavailable.
   ============================================================ */
(function initCopyEmail() {
  const btn = document.getElementById('copyEmail');
  if (!btn) return;

  const EMAIL = 'mubbyomosanya@gmail.com';
  const original = btn.textContent;

  const flash = (label, ok = true) => {
    btn.textContent = label;
    btn.classList.toggle('copied', ok);
    setTimeout(() => {
      btn.textContent = original;
      btn.classList.remove('copied');
    }, 1800);
  };

  btn.addEventListener('click', async (e) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(EMAIL);
        flash('Copied ✓');
        return;
      }
      throw new Error('clipboard unavailable');
    } catch {
      // Fallback: select the visible email text so user can copy manually
      const card = btn.closest('.contact-card');
      const valueEl = card?.querySelector('.contact-value');
      if (valueEl) {
        const range = document.createRange();
        range.selectNodeContents(valueEl);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        flash('Press Ctrl+C');
      } else {
        flash('Copy failed', false);
      }
    }
  });
})();