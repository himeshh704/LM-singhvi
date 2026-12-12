(function () {
  'use strict';

  const THEME_KEY = 'lms-hospital-theme';
  const reducedMotion = Boolean(
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const coarsePointer = Boolean(
    window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches
  );

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ------------------------------------------------------------------
     Bespoke GLSL atmospheric shader backdrop
     Renders subtle drifting warm light caustics synchronized to theme,
     pointer position, and scroll velocity.
  ------------------------------------------------------------------ */
  function createWebGLBackdrop() {
    const canvas = document.getElementById('ambient-webgl');
    if (!canvas || reducedMotion) return null;

    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!gl) return null;

    const vertSrc = `
      attribute vec2 a_pos;
      void main() {
        gl_Position = vec4(a_pos, 0.0, 1.0);
      }
    `;

    const fragSrc = `
      precision mediump float;
      uniform vec2 u_res;
      uniform float u_time;
      uniform vec2 u_mouse;
      uniform float u_scroll;
      uniform float u_theme;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float val = 0.0;
        float amp = 0.5;
        for (int i = 0; i < 3; i++) {
          val += amp * noise(p);
          p = p * 2.03 + vec2(13.1, 7.7);
          amp *= 0.5;
        }
        return val;
      }

      void main() {
        vec2 uv = gl_FragCoord.xy / u_res;
        vec2 aspect = vec2(u_res.x / max(u_res.y, 1.0), 1.0);
        vec2 p = (uv - 0.5) * aspect;

        float drift = u_time * 0.055;
        float fieldA = fbm(p * 1.45 + vec2(drift, -drift * 0.7 + u_scroll * 0.45));
        float fieldB = fbm(p * 2.1 - vec2(drift * 0.6, fieldA) + u_mouse * 0.18);
        float caustic = smoothstep(0.28, 0.88, fieldA * 0.55 + fieldB * 0.55);

        float pointerGlow = exp(-length((uv - u_mouse) * aspect) * 2.6);

        // Dark documentary palette (#0E0E0C base with subtle forest & bronze warmth)
        vec3 darkBase = vec3(0.055, 0.055, 0.047);
        vec3 darkForest = vec3(0.115, 0.145, 0.11);
        vec3 darkGold = vec3(0.42, 0.30, 0.08);
        vec3 darkCol = mix(darkBase, darkForest, caustic * 0.45);
        darkCol += darkGold * (caustic * 0.12 + pointerGlow * 0.09);

        // Light editorial parchment palette (#F5F1EB base with subtle warm stone depth)
        vec3 lightBase = vec3(0.965, 0.949, 0.925);
        vec3 lightStone = vec3(0.925, 0.906, 0.875);
        vec3 lightGold = vec3(0.74, 0.56, 0.12);
        vec3 lightCol = mix(lightBase, lightStone, caustic * 0.42);
        lightCol = mix(lightCol, lightGold, pointerGlow * 0.04);

        vec3 col = mix(darkCol, lightCol, u_theme);
        gl_FragColor = vec4(col, 1.0);
      }
    `;

    function compile(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    }

    const vs = compile(gl.VERTEX_SHADER, vertSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
    if (!vs || !fs) return null;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;

    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const loc = {
      res: gl.getUniformLocation(prog, 'u_res'),
      time: gl.getUniformLocation(prog, 'u_time'),
      mouse: gl.getUniformLocation(prog, 'u_mouse'),
      scroll: gl.getUniformLocation(prog, 'u_scroll'),
      theme: gl.getUniformLocation(prog, 'u_theme')
    };

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.floor(window.innerWidth * dpr));
      const h = Math.max(1, Math.floor(window.innerHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });

    let themeTarget = document.body.classList.contains('theme-light') ? 1 : 0;
    let themeCurrent = themeTarget;

    return {
      setTheme(isLight) {
        themeTarget = isLight ? 1 : 0;
      },
      render(timeSec, mouseNormX, mouseNormY, scrollNorm) {
        themeCurrent = lerp(themeCurrent, themeTarget, 0.35);
        if (Math.abs(themeCurrent - themeTarget) < 0.004) themeCurrent = themeTarget;
        gl.uniform2f(loc.res, canvas.width, canvas.height);
        gl.uniform1f(loc.time, timeSec);
        gl.uniform2f(loc.mouse, mouseNormX + 0.5, 0.5 - mouseNormY);
        gl.uniform1f(loc.scroll, scrollNorm);
        gl.uniform1f(loc.theme, themeCurrent);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        return Math.abs(themeCurrent - themeTarget) > 0.002;
      }
    };
  }

  /* ------------------------------------------------------------------
     Theme switcher (icon-only Moon/Sun with localStorage persistence)
  ------------------------------------------------------------------ */
  function initTheme(onThemeChange) {
    const toggleBtn = document.getElementById('theme-toggle');
    let activeTheme = 'dark';

    try {
      const stored = localStorage.getItem(THEME_KEY);
      if (stored === 'light' || stored === 'dark') activeTheme = stored;
    } catch (_) {
      // Storage disabled
    }

    function apply(theme) {
      const isLight = theme === 'light';
      document.body.classList.toggle('theme-light', isLight);
      if (toggleBtn) {
        toggleBtn.setAttribute('aria-pressed', String(isLight));
        toggleBtn.setAttribute(
          'aria-label',
          isLight ? 'Switch to dark night mode' : 'Switch to light brightness mode'
        );
        toggleBtn.setAttribute('title', isLight ? 'Dark mode' : 'Light mode');
      }
      if (onThemeChange) onThemeChange(isLight);
    }

    apply(activeTheme);

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        const next = document.body.classList.contains('theme-light') ? 'dark' : 'light';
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
     Smooth quintic anchor scrolling + IntersectionObserver reveals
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
          const duration = 900;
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
          { threshold: 0.12, rootMargin: '0px 0px -36px 0px' }
        );
        fadeTargets.forEach((el) => revealObserver.observe(el));

        setTimeout(() => {
          fadeTargets.forEach((el) => {
            if (el.getBoundingClientRect().top < window.innerHeight * 0.95) {
              el.classList.add('is-visible');
            }
          });
        }, 350);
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
     3D pointer tilt & specular spotlight cards
  ------------------------------------------------------------------ */
  function initTiltCards() {
    if (reducedMotion || coarsePointer) return;

    function getRestScale(card) {
      return card.classList.contains('programme-panel--featured') && window.innerWidth >= 768
        ? 1.05
        : 1;
    }

    document.querySelectorAll('[data-tilt-3d]').forEach((card) => {
      const maxTilt = parseFloat(card.getAttribute('data-tilt-max')) || 6;

      card.addEventListener('pointermove', (e) => {
        if (window.innerWidth < 768) return;
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        const scale = getRestScale(card);

        card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
        card.style.transition = 'box-shadow 0.35s ease, border-color 0.35s ease';
        card.style.transform = `perspective(1100px) rotateX(${((0.5 - py) * maxTilt * 2).toFixed(2)}deg) rotateY(${((px - 0.5) * maxTilt * 2).toFixed(2)}deg) scale3d(${scale}, ${scale}, 1)`;
      });

      card.addEventListener('pointerleave', () => {
        const scale = getRestScale(card);
        card.style.transition = 'transform 0.7s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.45s ease, border-color 0.35s ease';
        card.style.transform = `perspective(1100px) rotateX(0deg) rotateY(0deg) scale3d(${scale}, ${scale}, 1)`;
      });
    });
  }

  /* ------------------------------------------------------------------
     Demand-settled 3D parallax & WebGL loop (sleeps when settled)
  ------------------------------------------------------------------ */
  function initMotionDirector(webgl) {
    const progressFill = document.querySelector('.scroll-progress-fill');
    const heroShell = document.querySelector('.hero-shell');
    const heroBgLayer = document.querySelector('.hero-bg-layer');
    const heroContent = document.querySelector('.hero-content');
    const scrollDepthNodes = document.querySelectorAll('[data-scroll-depth]');
    const scrollTiltNodes = document.querySelectorAll('[data-scroll-3d]');
    const floatingFrames = document.querySelectorAll('.floating-frame');

    let targetMX = 0;
    let targetMY = 0;
    let currentMX = 0;
    let currentMY = 0;
    let targetScroll = window.scrollY || 0;
    let currentScroll = targetScroll;
    let rafId = null;

    function wake() {
      if (rafId === null) {
        rafId = requestAnimationFrame(tick);
      }
    }

    if (!reducedMotion && !coarsePointer) {
      window.addEventListener(
        'pointermove',
        (e) => {
          targetMX = e.clientX / (window.innerWidth || 1) - 0.5;
          targetMY = e.clientY / (window.innerHeight || 1) - 0.5;
          wake();
        },
        { passive: true }
      );
    }

    window.addEventListener(
      'scroll',
      () => {
        targetScroll = window.scrollY || window.pageYOffset || 0;
        wake();
      },
      { passive: true }
    );

    function tick(now) {
      rafId = null;
      const vh = window.innerHeight || 900;
      const docHeight = Math.max(1, document.documentElement.scrollHeight - vh);
      const isDesktop = window.innerWidth >= 768;

      currentScroll = lerp(currentScroll, targetScroll, 0.12);
      currentMX = lerp(currentMX, targetMX, 0.08);
      currentMY = lerp(currentMY, targetMY, 0.08);

      const scrollNorm = clamp(currentScroll / docHeight, 0, 1);

      if (progressFill) {
        progressFill.style.transform = `scaleX(${scrollNorm.toFixed(4)})`;
      }

      if (!reducedMotion) {
        if (heroShell && heroBgLayer && heroContent) {
          const heroProgress = clamp(currentScroll / (vh * 0.9), 0, 1);
          const bgY = currentScroll * 0.22;
          const fgY = currentScroll * -0.08;
          const mx = isDesktop ? currentMX * 24 : 0;
          const my = isDesktop ? currentMY * 16 : 0;
          const tiltX = isDesktop ? heroProgress * -4.2 : 0;
          const scale = 1 - heroProgress * 0.028;

          heroShell.style.transform = `perspective(1400px) rotateX(${tiltX.toFixed(2)}deg) scale3d(${scale.toFixed(4)}, ${scale.toFixed(4)}, 1)`;
          heroBgLayer.style.transform = `translate3d(${(-mx).toFixed(1)}px, ${(bgY - my).toFixed(1)}px, -40px)`;
          heroContent.style.transform = `translate3d(${(mx * 0.42).toFixed(1)}px, ${(fgY + my * 0.32).toFixed(1)}px, 40px)`;
          heroContent.style.opacity = String(Math.max(0.25, 1 - heroProgress * 0.85).toFixed(3));
        }

        if (isDesktop) {
          scrollDepthNodes.forEach((node) => {
            const speed = parseFloat(node.getAttribute('data-scroll-depth')) || 0.06;
            const rect = node.getBoundingClientRect();
            const delta = clamp((rect.top + rect.height / 2 - vh / 2) * speed, -40, 40);
            node.style.transform = `translate3d(0, ${delta.toFixed(1)}px, 0)`;
          });

          floatingFrames.forEach((frame) => {
            const speed = parseFloat(frame.getAttribute('data-parallax')) || 0.05;
            const rect = frame.getBoundingClientRect();
            const deltaY = clamp((rect.top + rect.height / 2 - vh / 2) * speed, -26, 26);
            const mx = currentMX * (speed > 0 ? 18 : -18);
            const my = currentMY * (speed > 0 ? 14 : -14);
            frame.style.setProperty('--px', `${mx.toFixed(1)}px`);
            frame.style.setProperty('--py', `${(deltaY + my).toFixed(1)}px`);
          });

          scrollTiltNodes.forEach((el) => {
            const rect = el.getBoundingClientRect();
            const norm = clamp((rect.top + rect.height * 0.35 - vh * 0.5) / vh, -1, 1);
            const pitch = norm * 6.0;
            const scale = 1 - Math.abs(norm) * 0.032;
            el.style.transform = `perspective(1200px) rotateX(${pitch.toFixed(2)}deg) scale3d(${scale.toFixed(4)}, ${scale.toFixed(4)}, 1)`;
          });
        }
      }

      const themeAnimating = webgl
        ? webgl.render(now * 0.001, currentMX, currentMY, scrollNorm)
        : false;

      const unsettled =
        Math.abs(targetScroll - currentScroll) > 0.25 ||
        Math.abs(targetMX - currentMX) > 0.001 ||
        Math.abs(targetMY - currentMY) > 0.001 ||
        themeAnimating ||
        Boolean(webgl);

      // Keep subtle WebGL ambient drift alive only while tab is visible
      if (unsettled && !document.hidden) {
        rafId = requestAnimationFrame(tick);
      }
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) wake();
    });

    wake();
    return { wake };
  }

  /* ------------------------------------------------------------------
     Content database hydration (verified metrics & WhatsApp guard)
  ------------------------------------------------------------------ */
  function animateCount(el, targetValue, prefix, suffix) {
    const finalLabel = `${prefix || ''}${Number(targetValue).toLocaleString('en-IN')}${suffix || ''}`;
    if (reducedMotion || Number(targetValue) <= 0) {
      el.textContent = finalLabel;
      return;
    }

    const duration = 1400;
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
        <div class="rule-top fade-up" style="transition-delay: ${idx * 120}ms;">
          <div
            class="font-serif-editorial text-7xl md:text-8xl font-light tracking-tight leading-none mb-4 impact-counter"
            data-target="${Number(m.value)}"
            data-prefix="${m.prefix || ''}"
            data-suffix="${m.suffix || ''}"
          >0</div>
          <p class="caps-tracked" style="color: var(--text-muted);">${m.label}</p>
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
    }
  }

  /* ------------------------------------------------------------------
     Section 01 — Interactive 3D Spatial Card Deck & 3D Orbital Lattice
  ------------------------------------------------------------------ */
  function initSpatialShowcase() {
    const deck = document.getElementById('spatial-deck');
    const orbitCanvas = document.getElementById('orbit-3d-canvas');
    if (!deck) return;

    const cards = Array.from(deck.querySelectorAll('.deck-card'));
    const triggers = Array.from(document.querySelectorAll('[data-select-card]'));
    const pills = triggers.filter((el) => el.classList.contains('deck-pill'));
    const strengths = triggers.filter((el) => el.classList.contains('strength-item'));

    let activeIndex = 0;

    function setActive(idx) {
      activeIndex = ((idx % cards.length) + cards.length) % cards.length;
      cards.forEach((card, i) => {
        const pos = (i - activeIndex + cards.length) % cards.length;
        card.setAttribute('data-pos', String(pos));
      });
      pills.forEach((p) => {
        p.classList.toggle('is-active', Number(p.getAttribute('data-select-card')) === activeIndex);
      });
      strengths.forEach((s) => {
        s.classList.toggle('is-active', Number(s.getAttribute('data-select-card')) === activeIndex);
      });
    }

    cards.forEach((card) => {
      card.addEventListener('click', () => {
        const cardIdx = Number(card.getAttribute('data-card'));
        if (cardIdx === activeIndex) {
          setActive(activeIndex + 1);
        } else {
          setActive(cardIdx);
        }
      });
    });

    triggers.forEach((btn) => {
      const idx = Number(btn.getAttribute('data-select-card'));
      btn.addEventListener('click', () => setActive(idx));
      if (btn.classList.contains('strength-item') && !coarsePointer) {
        btn.addEventListener('mouseenter', () => setActive(idx));
      }
    });

    if (!reducedMotion && !coarsePointer) {
      const wrap = deck.parentElement;
      wrap?.addEventListener('pointermove', (e) => {
        if (window.innerWidth < 768) return;
        const rect = wrap.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        deck.style.transform = `rotateX(${(-py * 12).toFixed(2)}deg) rotateY(${(px * 16).toFixed(2)}deg)`;
      });
      wrap?.addEventListener('pointerleave', () => {
        deck.style.transform = 'rotateX(0deg) rotateY(0deg)';
      });
    }

    // 3D Geodesic Orbital Rings projected onto canvas behind the card deck
    if (orbitCanvas && !reducedMotion) {
      const ctx = orbitCanvas.getContext('2d');
      if (ctx) {
        let width = 0;
        let height = 0;
        let angle = 0;
        let inView = false;
        let raf = null;

        function resizeOrbit() {
          const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
          const rect = orbitCanvas.getBoundingClientRect();
          width = Math.max(1, Math.floor(rect.width * dpr));
          height = Math.max(1, Math.floor(rect.height * dpr));
          if (orbitCanvas.width !== width || orbitCanvas.height !== height) {
            orbitCanvas.width = width;
            orbitCanvas.height = height;
          }
        }

        function drawRing(radius, tiltX, tiltY, spin, strokeStyle, lineWidth) {
          const steps = 64;
          const cx = width * 0.5;
          const cy = height * 0.5;
          const fov = Math.min(width, height) * 1.1;

          ctx.beginPath();
          for (let i = 0; i <= steps; i++) {
            const theta = (i / steps) * Math.PI * 2;
            const x0 = Math.cos(theta) * radius;
            const y0 = Math.sin(theta) * radius;
            const z0 = 0;

            // Rotate around Z (spin), then X (tiltX), then Y (tiltY)
            const x1 = x0 * Math.cos(spin) - y0 * Math.sin(spin);
            const y1 = x0 * Math.sin(spin) + y0 * Math.cos(spin);

            const y2 = y1 * Math.cos(tiltX) - z0 * Math.sin(tiltX);
            const z2 = y1 * Math.sin(tiltX) + z0 * Math.cos(tiltX);

            const x3 = x1 * Math.cos(tiltY) + z2 * Math.sin(tiltY);
            const z3 = -x1 * Math.sin(tiltY) + z2 * Math.cos(tiltY);

            const scale = fov / (fov + z3 + radius * 0.4);
            const px = cx + x3 * scale;
            const py = cy + y2 * scale;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = strokeStyle;
          ctx.lineWidth = lineWidth;
          ctx.stroke();
        }

        function renderOrbit() {
          raf = null;
          if (!inView || document.hidden) return;
          resizeOrbit();
          ctx.clearRect(0, 0, width, height);

          const isLight = document.body.classList.contains('theme-light');
          const r = Math.min(width, height) * 0.46;
          const scrollBias = (window.scrollY || 0) * 0.0018;
          angle += 0.0055;

          const goldLine = isLight ? 'rgba(184, 134, 11, 0.58)' : 'rgba(184, 134, 11, 0.52)';
          const neutralLine = isLight ? 'rgba(26, 26, 26, 0.24)' : 'rgba(245, 241, 235, 0.22)';

          drawRing(r, 0.95 + Math.sin(angle * 0.7) * 0.18, angle + scrollBias, angle * 0.4, goldLine, 1.65);
          drawRing(r * 0.84, -0.75 + Math.cos(angle * 0.6) * 0.2, -angle * 0.8 + scrollBias, -angle * 0.3, neutralLine, 1.2);
          drawRing(r * 1.14, 1.25, angle * 0.45 - scrollBias, angle * 0.2, neutralLine, 1.0);

          raf = requestAnimationFrame(renderOrbit);
        }

        if ('IntersectionObserver' in window) {
          const obs = new IntersectionObserver(
            (entries) => {
              inView = entries[0]?.isIntersecting || false;
              if (inView && !raf) raf = requestAnimationFrame(renderOrbit);
            },
            { threshold: 0.05 }
          );
          obs.observe(orbitCanvas);
        } else {
          inView = true;
          raf = requestAnimationFrame(renderOrbit);
        }

        window.addEventListener('resize', resizeOrbit, { passive: true });
      }
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const webgl = createWebGLBackdrop();
    const director = initMotionDirector(webgl);
    initTheme((isLight) => {
      webgl?.setTheme(isLight);
      director?.wake();
    });
    loadContentDatabase();
    initNavigationAndReveals();
    initSpatialShowcase();
    initTiltCards();
  });
})();
