/**
 * Dr. L.M. Singhvi Hospital — Editorial Interactions & Content Binding
 */
(function () {
  'use strict';

  const THEME_KEY = 'lms-hospital-theme';

  /* ------------------------------------------------------------------------
     1. Theme Toggle (F/2.8 Dark Default <-> F/1.4 Light Editorial)
     ------------------------------------------------------------------------ */
  function applyTheme(theme) {
    const isLight = theme === 'light';
    document.body.classList.toggle('theme-light', isLight);

    const apertureEl = document.getElementById('aperture-value');
    const modeLabelEl = document.getElementById('theme-mode-label');
    const toggleBtn = document.getElementById('theme-toggle');

    if (apertureEl) {
      apertureEl.textContent = isLight ? 'F/1.4' : 'F/2.8';
    }
    if (modeLabelEl) {
      modeLabelEl.textContent = isLight ? 'Light' : 'Dark';
    }
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', String(isLight));
      toggleBtn.setAttribute(
        'aria-label',
        isLight
          ? 'Switch to dark documentary mode (F/2.8)'
          : 'Switch to light editorial mode (F/1.4)'
      );
    }
  }

  function initThemeToggle() {
    let saved = 'dark';
    try {
      const stored = localStorage.getItem(THEME_KEY);
      if (stored === 'light' || stored === 'dark') {
        saved = stored;
      }
    } catch (_) {
      // Ignore storage access restrictions
    }

    applyTheme(saved);

    const toggleBtn = document.getElementById('theme-toggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        const nextTheme = document.body.classList.contains('theme-light')
          ? 'dark'
          : 'light';
        applyTheme(nextTheme);
        try {
          localStorage.setItem(THEME_KEY, nextTheme);
        } catch (_) {
          // Ignore storage errors
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     2. Scroll Reveal & Section Active Highlight via IntersectionObserver
     ------------------------------------------------------------------------ */
  function initScrollReveals() {
    const fadeTargets = document.querySelectorAll('.fade-up');
    if (!fadeTargets.length) return;

    if (!('IntersectionObserver' in window)) {
      fadeTargets.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -48px 0px'
      }
    );

    fadeTargets.forEach((el) => observer.observe(el));

    // Safety fallback for tall viewports or jump-scrolling
    setTimeout(() => {
      fadeTargets.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.95) {
          el.classList.add('is-visible');
        }
      });
    }, 350);
  }

  function initActiveNavObserver() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link[data-section]');
    if (!sections.length || !navLinks.length || !('IntersectionObserver' in window)) {
      return;
    }

    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('id');
            navLinks.forEach((link) => {
              link.classList.toggle('is-active', link.getAttribute('data-section') === id);
            });
          }
        });
      },
      {
        rootMargin: '-40% 0px -50% 0px',
        threshold: 0
      }
    );

    sections.forEach((section) => navObserver.observe(section));
  }

  /* ------------------------------------------------------------------------
     3. Restrained Parallax for Floating Care Details (prefers-reduced-motion safe)
     ------------------------------------------------------------------------ */
  function initRestrainedParallax() {
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const parallaxItems = document.querySelectorAll('[data-parallax]');
    if (!parallaxItems.length) return;

    let ticking = false;

    function updateParallax() {
      const vh = window.innerHeight || 800;
      parallaxItems.forEach((el) => {
        const speed = parseFloat(el.getAttribute('data-parallax')) || 0.04;
        const rect = el.getBoundingClientRect();
        const centerOffset = rect.top + rect.height / 2 - vh / 2;
        const shift = Math.max(-18, Math.min(18, centerOffset * speed));
        el.style.setProperty('--parallax-y', `${shift.toFixed(1)}px`);
      });
      ticking = false;
    }

    window.addEventListener(
      'scroll',
      () => {
        if (!ticking && window.innerWidth >= 768) {
          window.requestAnimationFrame(updateParallax);
          ticking = true;
        }
      },
      { passive: true }
    );
  }

  /* ------------------------------------------------------------------------
     4. Content Database Hydration (Impact Statistics & Verified WhatsApp)
     ------------------------------------------------------------------------ */
  function animateCount(el, targetValue, prefix, suffix) {
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const formattedFinal = `${prefix || ''}${Number(targetValue).toLocaleString('en-IN')}${suffix || ''}`;

    if (prefersReduced || Number(targetValue) <= 0) {
      el.textContent = formattedFinal;
      return;
    }

    const duration = 1400;
    const start = performance.now();

    function frame(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(eased * targetValue);
      el.textContent = `${prefix || ''}${current.toLocaleString('en-IN')}${suffix || ''}`;
      if (progress < 1) {
        window.requestAnimationFrame(frame);
      } else {
        el.textContent = formattedFinal;
      }
    }

    window.requestAnimationFrame(frame);
  }

  function renderImpactFromDB(db) {
    const grid = document.getElementById('impact-stats-grid');
    const qualitativeNote = document.getElementById('impact-qualitative-note');
    if (!grid || !db || !db.impact || !Array.isArray(db.impact.metrics)) return;

    const verifiedMetrics = db.impact.metrics.filter(
      (item) => item && item.verified === true && item.value !== null && item.value !== ''
    );

    if (verifiedMetrics.length === 0) {
      grid.classList.add('hidden');
      grid.innerHTML = '';
      if (qualitativeNote) {
        qualitativeNote.classList.remove('hidden');
      }
      return;
    }

    if (qualitativeNote) {
      qualitativeNote.classList.add('hidden');
    }

    grid.innerHTML = verifiedMetrics
      .map(
        (metric, idx) => `
        <div class="pt-6 border-t fade-up" style="border-color: var(--border-color); transition-delay: ${idx * 120}ms;">
          <div
            class="font-serif-editorial text-7xl md:text-8xl font-light tracking-tight leading-none mb-4 impact-counter"
            data-target="${Number(metric.value)}"
            data-prefix="${metric.prefix || ''}"
            data-suffix="${metric.suffix || ''}"
          >0</div>
          <p class="caps-tracked" style="color: var(--text-muted);">${metric.label}</p>
        </div>`
      )
      .join('');

    grid.classList.remove('hidden');

    // Trigger count-up only when grid enters viewport
    const counters = grid.querySelectorAll('.impact-counter');
    if ('IntersectionObserver' in window) {
      const countObs = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const el = entry.target;
              el.closest('.fade-up')?.classList.add('is-visible');
              animateCount(
                el,
                Number(el.getAttribute('data-target')),
                el.getAttribute('data-prefix') || '',
                el.getAttribute('data-suffix') || ''
              );
              obs.unobserve(el);
            }
          });
        },
        { threshold: 0.25 }
      );
      counters.forEach((c) => countObs.observe(c));
    } else {
      counters.forEach((el) => {
        animateCount(
          el,
          Number(el.getAttribute('data-target')),
          el.getAttribute('data-prefix') || '',
          el.getAttribute('data-suffix') || ''
        );
      });
    }
  }

  function renderWhatsAppFromDB(db) {
    const waBtn = document.getElementById('mobile-whatsapp-btn');
    if (!waBtn || !db || !db.contact) return;

    const raw = db.contact.whatsappNumber;
    if (typeof raw === 'string' && raw.trim().length > 5) {
      const digits = raw.replace(/\D/g, '');
      waBtn.href = `https://wa.me/${digits}`;
      waBtn.classList.remove('hidden');
      waBtn.classList.add('flex', 'md:hidden');
    } else {
      waBtn.classList.add('hidden');
    }
  }

  async function loadContentDatabase() {
    let db = window.SINGHVI_CONTENT_DB || null;
    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      try {
        const res = await fetch('data/content.json', { cache: 'no-store' });
        if (res.ok) {
          db = await res.json();
        }
      } catch (_) {
        // Fallback smoothly to window.SINGHVI_CONTENT_DB
      }
    }

    if (db) {
      renderImpactFromDB(db);
      renderWhatsAppFromDB(db);
    }
  }

  /* ------------------------------------------------------------------------
     5. Initialize on DOM Ready
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
    loadContentDatabase();
    initScrollReveals();
    initActiveNavObserver();
    initRestrainedParallax();
  });
})();
