/**
 * Dr. L.M. Singhvi Hospital — 3D Parallax Engine, Icon Toggle & Content Hydration
 */
(function () {
  'use strict';

  const THEME_KEY = 'lms-hospital-theme';
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouchDevice =
    window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches;

  /* ------------------------------------------------------------------------
     1. Pure Icon Theme Toggle (Dark Moon <-> Brightness Sun)
     ------------------------------------------------------------------------ */
  function applyTheme(theme) {
    const isLight = theme === 'light';
    document.body.classList.toggle('theme-light', isLight);

    const toggleBtn = document.getElementById('theme-toggle');
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', String(isLight));
      toggleBtn.setAttribute(
        'aria-label',
        isLight ? 'Switch to dark night mode' : 'Switch to light brightness mode'
      );
      toggleBtn.setAttribute(
        'title',
        isLight ? 'Switch to dark mode' : 'Switch to light mode'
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
      // Ignore storage restrictions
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
     2. Scroll Reveal & Active Nav Section Observer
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
        rootMargin: '0px 0px -40px 0px'
      }
    );

    fadeTargets.forEach((el) => observer.observe(el));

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
     3. 21st.dev-Inspired 3D Tilt & Specular Spotlight Cards
     ------------------------------------------------------------------------ */
  function init3DTiltCards() {
    if (prefersReducedMotion || isTouchDevice) return;

    const cards = document.querySelectorAll('[data-tilt-3d]');
    cards.forEach((card) => {
      const maxTilt = parseFloat(card.getAttribute('data-tilt-max')) || 6;
      const baseScale = card.classList.contains('programme-panel--featured') && window.innerWidth >= 768 ? 1.05 : 1;

      card.addEventListener('pointermove', (e) => {
        if (window.innerWidth < 768) return;
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;

        const rotY = (px - 0.5) * (maxTilt * 2);
        const rotX = (0.5 - py) * (maxTilt * 2);

        card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
        card.style.transition = 'box-shadow 0.35s ease, border-color 0.35s ease';
        card.style.transform = `perspective(1100px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(${baseScale}, ${baseScale}, 1)`;
      });

      card.addEventListener('pointerleave', () => {
        const restScale = card.classList.contains('programme-panel--featured') && window.innerWidth >= 768 ? 1.05 : 1;
        card.style.transition = 'transform 0.7s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.45s ease, border-color 0.35s ease';
        card.style.transform = `perspective(1100px) rotateX(0deg) rotateY(0deg) scale3d(${restScale}, ${restScale}, 1)`;
      });
    });
  }

  /* ------------------------------------------------------------------------
     4. Multi-Plane 3D Scroll & Mouse Parallax Engine (Single RAF Loop)
     ------------------------------------------------------------------------ */
  function init3DParallaxEngine() {
    const progressFill = document.querySelector('.scroll-progress-fill');
    const heroShell = document.querySelector('.hero-shell');
    const heroBgLayer = document.querySelector('.hero-bg-layer');
    const heroContent = document.querySelector('.hero-content');
    const scrollDepthNodes = document.querySelectorAll('[data-scroll-depth]');
    const scrollTiltNodes = document.querySelectorAll('[data-scroll-3d]');
    const floatingFrames = document.querySelectorAll('.floating-frame');

    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentMouseX = 0;
    let currentMouseY = 0;
    let currentScroll = window.scrollY || 0;
    let rafId = null;

    if (!prefersReducedMotion && !isTouchDevice) {
      window.addEventListener(
        'pointermove',
        (e) => {
          targetMouseX = e.clientX / (window.innerWidth || 1) - 0.5;
          targetMouseY = e.clientY / (window.innerHeight || 1) - 0.5;
        },
        { passive: true }
      );
    }

    function updateFrame() {
      const vh = window.innerHeight || 900;
      const docHeight = Math.max(1, document.documentElement.scrollHeight - vh);
      const scrollY = window.scrollY || window.pageYOffset || 0;

      // Smooth lerp for scroll & pointer
      currentScroll += (scrollY - currentScroll) * 0.14;
      currentMouseX += (targetMouseX - currentMouseX) * 0.08;
      currentMouseY += (targetMouseY - currentMouseY) * 0.08;

      // 1. Top scroll hairline progress
      if (progressFill) {
        const progress = Math.max(0, Math.min(1, scrollY / docHeight));
        progressFill.style.transform = `scaleX(${progress.toFixed(4)})`;
      }

      if (!prefersReducedMotion) {
        const isDesktop = window.innerWidth >= 768;

        // 2. Hero Multi-Plane 3D Parallax & Container Recession
        if (heroShell && heroBgLayer && heroContent) {
          const heroProgress = Math.max(0, Math.min(1, currentScroll / (vh * 0.9)));
          const bgShiftY = currentScroll * 0.24;
          const fgShiftY = currentScroll * -0.09;
          const mouseShiftX = isDesktop ? currentMouseX * 26 : 0;
          const mouseShiftY = isDesktop ? currentMouseY * 18 : 0;
          const heroTiltX = isDesktop ? heroProgress * -4.5 : 0;
          const heroScale = 1 - heroProgress * 0.03;

          heroShell.style.transform = `perspective(1400px) rotateX(${heroTiltX.toFixed(2)}deg) scale3d(${heroScale.toFixed(4)}, ${heroScale.toFixed(4)}, 1)`;
          heroBgLayer.style.transform = `translate3d(${(-mouseShiftX).toFixed(1)}px, ${(bgShiftY - mouseShiftY).toFixed(1)}px, -40px)`;
          heroContent.style.transform = `translate3d(${(mouseShiftX * 0.45).toFixed(1)}px, ${(fgShiftY + mouseShiftY * 0.35).toFixed(1)}px, 40px)`;
          heroContent.style.opacity = String(Math.max(0.25, 1 - heroProgress * 0.85).toFixed(3));
        }

        // 3. Scroll-driven Z-depth parallax across sections
        if (isDesktop) {
          scrollDepthNodes.forEach((node) => {
            const speed = parseFloat(node.getAttribute('data-scroll-depth')) || 0.08;
            const rect = node.getBoundingClientRect();
            const delta = (rect.top + rect.height / 2 - vh / 2) * speed;
            const clamped = Math.max(-42, Math.min(42, delta));
            node.style.transform = `translate3d(0, ${clamped.toFixed(1)}px, 0)`;
          });

          // 4. Floating Care Detail Frames (mouse + scroll 3D parallax)
          floatingFrames.forEach((frame) => {
            const speed = parseFloat(frame.getAttribute('data-parallax')) || 0.05;
            const rect = frame.getBoundingClientRect();
            const deltaY = Math.max(-26, Math.min(26, (rect.top + rect.height / 2 - vh / 2) * speed));
            const mx = currentMouseX * (speed > 0 ? 18 : -18);
            const my = currentMouseY * (speed > 0 ? 14 : -14);
            frame.style.setProperty('--px', `${mx.toFixed(1)}px`);
            frame.style.setProperty('--py', `${(deltaY + my).toFixed(1)}px`);
          });

          // 5. 21st.dev Container-Scroll 3D Pitch on feature stages
          scrollTiltNodes.forEach((el) => {
            const rect = el.getBoundingClientRect();
            const norm = Math.max(-1, Math.min(1, (rect.top + rect.height * 0.35 - vh * 0.5) / vh));
            const pitch = norm * 6.5;
            const scale = 1 - Math.abs(norm) * 0.035;
            el.style.transform = `perspective(1200px) rotateX(${pitch.toFixed(2)}deg) scale3d(${scale.toFixed(4)}, ${scale.toFixed(4)}, 1)`;
          });
        }
      }

      rafId = window.requestAnimationFrame(updateFrame);
    }

    rafId = window.requestAnimationFrame(updateFrame);

    window.addEventListener('beforeunload', () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    });
  }

  /* ------------------------------------------------------------------------
     5. Content Database Hydration (Impact Statistics & Verified WhatsApp)
     ------------------------------------------------------------------------ */
  function animateCount(el, targetValue, prefix, suffix) {
    const formattedFinal = `${prefix || ''}${Number(targetValue).toLocaleString('en-IN')}${suffix || ''}`;

    if (prefersReducedMotion || Number(targetValue) <= 0) {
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
     6. Initialize on DOM Ready
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
    loadContentDatabase();
    initScrollReveals();
    initActiveNavObserver();
    init3DTiltCards();
    init3DParallaxEngine();
  });
})();
