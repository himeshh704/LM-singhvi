(function () {
  'use strict';

  const THEME_KEY = 'lms-kendra-theme';
  const reducedMotion = Boolean(
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const coarsePointer = Boolean(
    window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches
  );

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ------------------------------------------------------------------
     Theme switcher (Default: White/Teal/Navy; Optional: Deep Navy)
  ------------------------------------------------------------------ */
  function initTheme() {
    const toggleBtn = document.getElementById('theme-toggle');
    let activeTheme = 'light';

    try {
      const stored = localStorage.getItem(THEME_KEY);
      if (stored === 'dark' || stored === 'light') activeTheme = stored;
    } catch (_) {
      // Storage disabled
    }

    function apply(theme) {
      const isDark = theme === 'dark';
      document.body.classList.toggle('theme-dark', isDark);
      if (toggleBtn) {
        toggleBtn.setAttribute('aria-pressed', String(isDark));
        toggleBtn.setAttribute(
          'aria-label',
          isDark ? 'Switch to light healthcare mode' : 'Switch to deep navy dark mode'
        );
        toggleBtn.setAttribute('title', isDark ? 'Light mode' : 'Dark navy mode');
      }
    }

    apply(activeTheme);

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        const next = document.body.classList.contains('theme-dark') ? 'light' : 'dark';
        apply(next);
        try {
          localStorage.setItem(THEME_KEY, next);
        } catch (_) {
          // Ignore storage errors
        }
      });
    }
  }

  /* ------------------------------------------------------------------
     Smooth anchor scrolling + IntersectionObserver reveals
  ------------------------------------------------------------------ */
  function initNavigationAndReveals() {
    if (!reducedMotion) {
      document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', (e) => {
          const href = anchor.getAttribute('href');
          if (!href || href === '#') return;
          const target = document.querySelector(href);
          if (!target) return;

          e.preventDefault();
          const startY = window.scrollY || window.pageYOffset;
          const destY = target.getBoundingClientRect().top + startY;
          const distance = destY - startY;
          const duration = 820;
          const startTime = performance.now();

          function step(now) {
            const t = clamp((now - startTime) / duration, 0, 1);
            const ease = 1 - Math.pow(1 - t, 4);
            window.scrollTo(0, startY + distance * ease);
            if (t < 1) requestAnimationFrame(step);
          }

          requestAnimationFrame(step);
        });
      });
    }

    const fadeTargets = document.querySelectorAll('.fade-up');
    if (fadeTargets.length) {
      if (!('IntersectionObserver' in window)) {
        fadeTargets.forEach((el) => el.classList.add('is-visible'));
      } else {
        const revealObserver = new IntersectionObserver(
          (entries, obs) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                obs.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.1, rootMargin: '0px 0px -32px 0px' }
        );
        fadeTargets.forEach((el) => revealObserver.observe(el));

        setTimeout(() => {
          fadeTargets.forEach((el) => {
            if (el.getBoundingClientRect().top < window.innerHeight * 0.95) {
              el.classList.add('is-visible');
            }
          });
        }, 320);
      }
    }

    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link[data-section]');
    if (sections.length && navLinks.length && 'IntersectionObserver' in window) {
      const navObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const id = entry.target.getAttribute('id');
            navLinks.forEach((link) => {
              link.classList.toggle('is-active', link.getAttribute('data-section') === id);
            });
          });
        },
        { rootMargin: '-40% 0px -50% 0px', threshold: 0 }
      );
      sections.forEach((sec) => navObserver.observe(sec));
    }
  }

  /* ------------------------------------------------------------------
     Restrained editorial scroll progress & subtle hero depth
  ------------------------------------------------------------------ */
  function initScrollMotion() {
    const progressFill = document.querySelector('.scroll-progress-fill');
    const heroBgLayer = document.querySelector('.hero-bg-layer');
    let targetScroll = window.scrollY || 0;
    let currentScroll = targetScroll;
    let rafId = null;

    function wake() {
      if (rafId === null) {
        rafId = requestAnimationFrame(tick);
      }
    }

    window.addEventListener(
      'scroll',
      () => {
        targetScroll = window.scrollY || window.pageYOffset || 0;
        wake();
      },
      { passive: true }
    );

    function tick() {
      rafId = null;
      const vh = window.innerHeight || 900;
      const docHeight = Math.max(1, document.documentElement.scrollHeight - vh);
      currentScroll = lerp(currentScroll, targetScroll, 0.16);
      const scrollNorm = clamp(currentScroll / docHeight, 0, 1);

      if (progressFill) {
        progressFill.style.transform = `scaleX(${scrollNorm.toFixed(4)})`;
      }

      if (!reducedMotion && !coarsePointer && heroBgLayer) {
        const bgY = clamp(currentScroll * 0.14, 0, 120);
        heroBgLayer.style.transform = `translate3d(0, ${bgY.toFixed(1)}px, 0)`;
      }

      if (Math.abs(targetScroll - currentScroll) > 0.35 && !document.hidden) {
        rafId = requestAnimationFrame(tick);
      }
    }

    wake();
  }

  /* ------------------------------------------------------------------
     Content database hydration (verified metrics, WhatsApp & banking)
  ------------------------------------------------------------------ */
  function animateCount(el, targetValue, prefix, suffix) {
    const finalLabel = `${prefix || ''}${Number(targetValue).toLocaleString('en-IN')}${suffix || ''}`;
    if (reducedMotion || Number(targetValue) <= 0) {
      el.textContent = finalLabel;
      return;
    }

    const duration = 1200;
    const start = performance.now();

    function step(now) {
      const progress = clamp((now - start) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const val = Math.round(eased * targetValue);
      el.textContent = `${prefix || ''}${val.toLocaleString('en-IN')}${suffix || ''}`;
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = finalLabel;
      }
    }

    requestAnimationFrame(step);
  }

  function hydrateImpact(db) {
    const grid = document.getElementById('impact-stats-grid');
    const note = document.getElementById('impact-qualitative-note');
    if (!grid || !db?.impact?.metrics) return;

    const verified = db.impact.metrics.filter(
      (m) => m && m.verified === true && m.value !== null && m.value !== ''
    );

    if (!verified.length) {
      grid.classList.add('hidden');
      grid.innerHTML = '';
      note?.classList.remove('hidden');
      return;
    }

    note?.classList.add('hidden');
    grid.innerHTML = verified
      .map(
        (m, idx) => `
        <div class="rule-top fade-up" style="transition-delay: ${idx * 100}ms; ${idx < 2 ? 'border-top: 2px solid var(--accent);' : ''}">
          <div
            class="impact-counter text-6xl md:text-7xl tracking-tight leading-none mb-3"
            data-target="${Number(m.value)}"
            data-prefix="${m.prefix || ''}"
            data-suffix="${m.suffix || ''}"
          >0</div>
          <p class="caps-tracked" style="color: ${idx < 2 ? 'var(--accent)' : 'var(--text-muted)'};">${m.label}</p>
        </div>`
      )
      .join('');
    grid.classList.remove('hidden');

    const counters = grid.querySelectorAll('.impact-counter');
    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            el.closest('.fade-up')?.classList.add('is-visible');
            animateCount(
              el,
              Number(el.getAttribute('data-target')),
              el.getAttribute('data-prefix') || '',
              el.getAttribute('data-suffix') || ''
            );
            observer.unobserve(el);
          });
        },
        { threshold: 0.25 }
      );
      counters.forEach((c) => obs.observe(c));
    } else {
      counters.forEach((el) =>
        animateCount(
          el,
          Number(el.getAttribute('data-target')),
          el.getAttribute('data-prefix') || '',
          el.getAttribute('data-suffix') || ''
        )
      );
    }
  }

  function hydrateWhatsApp(db) {
    const waBtn = document.getElementById('mobile-whatsapp-btn');
    if (!waBtn || !db?.contact) return;

    const raw = db.contact.whatsappNumber;
    if (typeof raw === 'string' && raw.trim().length > 5) {
      waBtn.href = `https://wa.me/${raw.replace(/\D/g, '')}`;
      waBtn.classList.remove('hidden');
      waBtn.classList.add('flex', 'md:hidden');
    } else {
      waBtn.classList.add('hidden');
    }
  }

  function hydrateBanking(db) {
    const panel = document.getElementById('banking-details-panel');
    if (!panel) return;

    const bank = db?.banking;
    if (!bank || bank.verified !== true) {
      panel.classList.add('hidden');
      return;
    }

    const setField = (id, val) => {
      const el = document.getElementById(id);
      if (el && val) el.textContent = val;
    };

    setField('bank-account-name', bank.accountName);
    setField('bank-institution', bank.bank);
    setField('bank-account-number', bank.accountNumber);
    setField('bank-ifsc', bank.ifsc);

    panel.querySelectorAll('[data-copy-target]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const targetEl = document.getElementById(btn.getAttribute('data-copy-target'));
        const text = targetEl?.textContent?.trim();
        if (!text || !navigator.clipboard) return;
        const original = btn.textContent;
        try {
          await navigator.clipboard.writeText(text);
          btn.textContent = 'Copied';
          setTimeout(() => {
            btn.textContent = original;
          }, 1600);
        } catch (_) {
          // Clipboard blocked
        }
      });
    });

    panel.classList.remove('hidden');
  }

  async function loadContentDatabase() {
    let db = window.SINGHVI_CONTENT_DB || null;
    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      try {
        const res = await fetch('data/content.json', { cache: 'no-store' });
        if (res.ok) db = await res.json();
      } catch (_) {
        // Fallback to window.SINGHVI_CONTENT_DB
      }
    }

    if (db) {
      hydrateImpact(db);
      hydrateWhatsApp(db);
      hydrateBanking(db);
    }
  }

  /* ------------------------------------------------------------------
     Interactive documentary frame switcher
  ------------------------------------------------------------------ */
  function initFacilitySwitcher() {
    const viewer = document.getElementById('facility-frame-viewer');
    if (!viewer) return;

    const frames = Array.from(viewer.querySelectorAll('[data-frame]'));
    const triggers = Array.from(document.querySelectorAll('[data-select-frame]'));

    function setActive(idx) {
      const nextIdx = ((idx % frames.length) + frames.length) % frames.length;
      frames.forEach((f, i) => {
        f.classList.toggle('is-active', i === nextIdx);
      });
      triggers.forEach((t) => {
        t.classList.toggle('is-active', Number(t.getAttribute('data-select-frame')) === nextIdx);
      });
    }

    triggers.forEach((btn) => {
      const idx = Number(btn.getAttribute('data-select-frame'));
      btn.addEventListener('click', () => setActive(idx));
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    loadContentDatabase();
    initNavigationAndReveals();
    initScrollMotion();
    initFacilitySwitcher();
  });
})();
