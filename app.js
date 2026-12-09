(() => {
  'use strict';

  const params = new URLSearchParams(window.location.search);
  const screenshotMode = params.get('screenshot') === '1';
  const paramP = params.has('p') ? Number(params.get('p')) : null;
  const reducedMotion =
    params.get('reducedMotion') === '1' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isFinePointer = window.matchMedia('(pointer: fine)').matches && !reducedMotion && !screenshotMode;

  const loader = document.getElementById('stage-loader');
  const header = document.getElementById('site-header');
  const scrollTrack = document.getElementById('scroll-track');

  const els = {
    s1: document.getElementById('scene-1'),
    s1Scene: document.getElementById('s1-scene'),
    s1Title: document.getElementById('cover-title-plane'),
    s1Mid: document.getElementById('s1-mid'),
    s1SatGroup: document.getElementById('s1-sat-group'),
    s2Mid: document.getElementById('s2-mid'),
    s1Glint: document.getElementById('s1-glint'),
    s1Sub: document.getElementById('cover-subcopy'),
    c2: document.getElementById('copy-2'),

    t23: document.getElementById('t23-wipe'),

    s3: document.getElementById('scene-3'),
    s3Scene: document.getElementById('s3-scene'),
    s3Mid: document.getElementById('s3-mid'),
    c3: document.getElementById('copy-3'),

    t34: document.getElementById('t34-wipe'),

    s4: document.getElementById('scene-4'),
    s4Scene: document.getElementById('s4-scene'),
    s4Mid: document.getElementById('s4-mid'),
    s4Near: document.getElementById('s4-near'),
    c4: document.getElementById('copy-4'),

    s5: document.getElementById('scene-5'),
    s5Scene: document.getElementById('s5-scene'),
    s5Mid: document.getElementById('s5-mid'),
    s5Near: document.getElementById('s5-near'),
    c5: document.getElementById('copy-5'),

    t45L: document.getElementById('t45-shutter-l'),
    t45R: document.getElementById('t45-shutter-r'),
  };

  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const seg = (p, a, b) => clamp01((p - a) / (b - a));
  const easeOut = (t) => 1 - (1 - t) * (1 - t);
  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  // Subtle fine-pointer parallax state
  let ptrTargetX = 0;
  let ptrTargetY = 0;
  let ptrX = 0;
  let ptrY = 0;

  if (isFinePointer) {
    window.addEventListener(
      'pointermove',
      (e) => {
        ptrTargetX = (e.clientX / window.innerWidth - 0.5) * 2;
        ptrTargetY = (e.clientY / window.innerHeight - 0.5) * 2;
      },
      { passive: true }
    );
  }

  function setVisible(el, on) {
    el.style.visibility = on ? 'visible' : 'hidden';
    if (!on) {
      el.style.willChange = 'auto';
      el.style.filter = 'none';
    }
  }

  function setTransform(el, tx, ty, scale = 1, blurPx = 0) {
    el.style.transform = `translate3d(${tx.toFixed(3)}%, ${ty.toFixed(3)}%, 0) scale(${scale.toFixed(4)})`;
    if (blurPx > 0.15 && !reducedMotion) {
      el.style.filter = `blur(${blurPx.toFixed(2)}px)`;
    } else if (el.style.filter && el.style.filter !== 'none') {
      el.style.filter = 'none';
    }
  }

  function setCopyOpacity(el, opacity, dyPx = 0) {
    const visible = opacity > 0.01;
    el.style.opacity = opacity.toFixed(3);
    el.style.visibility = visible ? 'visible' : 'hidden';
    el.style.pointerEvents = opacity > 0.5 ? 'auto' : 'none';
    el.style.transform = reducedMotion
      ? 'none'
      : `translate3d(0, ${dyPx.toFixed(2)}px, 0)`;
  }

  function render(rawP) {
    const p = clamp01(rawP);
    const px = reducedMotion ? 0 : ptrX;
    const py = reducedMotion ? 0 : ptrY;
    const isPortrait = window.innerWidth / Math.max(1, window.innerHeight) < 1.05;

    // Header: hidden at p = 0, revealed cleanly once scroll begins
    const showHeader = p >= 0.03;
    header.classList.toggle('is-visible', showHeader);
    if (showHeader) {
      header.removeAttribute('inert');
    } else {
      header.setAttribute('inert', '');
    }

    // -----------------------------------------------------------------------
    // CONTINUOUS SHOT 1+2: Deep Space + Earth Horizon + Zooming Satellite (0 -> 0.43)
    // Single unbroken orbital approach from a tiny sunlit dot right up to the satellite
    // -----------------------------------------------------------------------
    const s1Active = p < 0.43;
    setVisible(els.s1, s1Active);
    if (s1Active) {
      const u1 = seg(p, 0.0, 0.14);
      const zApproach = easeInOut(seg(p, 0.0, 0.25));
      const u2 = seg(p, 0.25, 0.36);

      const earthStartX = isPortrait ? -6 : 3.5;
      const earthStartY = isPortrait ? 6 : 3.5;
      const earthEndX = isPortrait ? -6 : -2.0;
      const earthEndY = isPortrait ? 6 : -1.2;

      // Satellite starts as a tiny sunlit glint above Earth's horizon, then zooms seamlessly to full 4K size
      const satStartX = isPortrait ? -18 : -14;
      const satStartY = isPortrait ? -10 : -18;
      const satEndX = isPortrait ? -16 : 0;
      const satEndY = isPortrait ? 18 : 1;

      if (reducedMotion) {
        setTransform(els.s1Scene, 0, 0, 1.0);
        setTransform(els.s1Title, 0, 0, 1.0);
        setTransform(els.s1Mid, isPortrait ? -6 : 0, isPortrait ? 6 : 0, 1.0);
        const sScale = zApproach < 0.5 ? 0.14 : isPortrait ? 0.85 : 0.98;
        const sX = zApproach < 0.5 ? satStartX : satEndX;
        const sY = zApproach < 0.5 ? satStartY : satEndY;
        setTransform(els.s1SatGroup, sX, sY, sScale);
      } else {
        setTransform(
          els.s1Scene,
          -2.4 * seg(p, 0, 0.36) - px * 0.45,
          -1.4 * seg(p, 0, 0.36) - py * 0.35,
          1.0 + 0.1 * seg(p, 0, 0.36)
        );
        setTransform(
          els.s1Title,
          -3.2 * u1 - px * 0.2,
          -3.8 * u1 - py * 0.2,
          1.0 + 0.04 * u1
        );
        setTransform(
          els.s1Mid,
          earthStartX + (earthEndX - earthStartX) * zApproach - 2.0 * u2 + px * 0.65,
          earthStartY + (earthEndY - earthStartY) * zApproach - 1.2 * u2 + py * 0.45,
          0.97 + 0.08 * zApproach + 0.04 * u2
        );

        const targetScale = isPortrait ? 0.84 : 0.98;
        const satScale = 0.11 + (targetScale - 0.11) * zApproach + 0.06 * u2;
        const satTx = satStartX + (satEndX - satStartX) * zApproach - 5.5 * u2 + px * 1.4;
        const satTy = satStartY + (satEndY - satStartY) * zApproach - 3.0 * u2 + py * 0.9;
        setTransform(els.s1SatGroup, satTx, satTy, satScale);
      }

      // Specular sun-glint sparkles brightly while distant, fades smoothly as the hull resolves
      const glintAlpha = Math.max(0, 1 - easeOut(seg(p, 0.05, 0.17)));
      els.s1Glint.style.opacity = glintAlpha.toFixed(3);

      const titleAlpha = 1 - easeOut(seg(p, 0.075, 0.135));
      els.s1Title.style.opacity = titleAlpha.toFixed(3);
      els.s1Title.style.visibility = titleAlpha > 0.01 ? 'visible' : 'hidden';

      const subAlpha = 1 - easeOut(seg(p, 0.075, 0.13));
      setCopyOpacity(els.s1Sub, subAlpha, -18 * (1 - subAlpha));

      const c2In = easeOut(seg(p, 0.20, 0.255));
      const c2Out = 1 - easeOut(seg(p, 0.335, 0.375));
      const c2Alpha = Math.min(c2In, c2Out);
      setCopyOpacity(els.c2, c2Alpha, 22 * (1 - c2In) - 16 * (1 - c2Out));
    } else {
      els.s1Title.style.visibility = 'hidden';
      setCopyOpacity(els.s1Sub, 0, 0);
      setCopyOpacity(els.c2, 0, 0);
    }

    // -----------------------------------------------------------------------
    // TRANSITION 2 -> 3: Horizontal Solar Boom Wipe (p = 0.36 -> 0.43)
    // Solid Y band in t23-wipe is 33.33% .. 66.94%
    // -----------------------------------------------------------------------
    const t23Active = p >= 0.36 && p <= 0.43;
    setVisible(els.t23, t23Active);
    if (t23Active) {
      const t23 = easeInOut(seg(p, 0.36, 0.43));
      const ty = 72 - 144 * t23; // sweeps cleanly bottom -> top
      setTransform(els.t23, 0, ty, 1.02);
    }

    // -----------------------------------------------------------------------
    // SCENE 3: Orbital Rendezvous with Kestrel-4 (p = 0.36 -> 0.65)
    // -----------------------------------------------------------------------
    const s3Active = p >= 0.36 && p < 0.65;
    setVisible(els.s3, s3Active);
    if (s3Active) {
      if (p < 0.43) {
        const t23 = easeInOut(seg(p, 0.36, 0.43));
        const ty = 72 - 144 * t23;
        // Center of solid horizontal solar boom is 50% + ty
        const revealTop = Math.max(0, Math.min(100, 50 + ty));
        els.s3.style.clipPath = `inset(${revealTop.toFixed(3)}% 0 0 0)`;
      } else {
        els.s3.style.clipPath = 'none';
      }

      const u3 = seg(p, 0.43, 0.58);
      const mobS3X = isPortrait ? -16 : 0;
      const mobS3Y = isPortrait ? 16 : 0;
      if (reducedMotion) {
        setTransform(els.s3Scene, isPortrait ? -10 : 0, isPortrait ? 6 : 0, 1.0);
        setTransform(els.s3Mid, mobS3X, mobS3Y, isPortrait ? 0.85 : 1.0);
      } else {
        setTransform(
          els.s3Scene,
          (isPortrait ? -10 : 0) - 2.2 * u3 - px * 0.5,
          (isPortrait ? 6 : 0) + 1.2 - 2.4 * u3 - py * 0.4,
          1.03 + 0.06 * u3
        );
        // Hero Kestrel-4 glides closer as we rendezvous
        setTransform(
          els.s3Mid,
          mobS3X + 2.5 - 6.0 * u3 + px * 1.15,
          mobS3Y + 1.2 - 2.8 * u3 + py * 0.8,
          (isPortrait ? 0.84 : 0.98) + 0.08 * u3
        );
      }

      const c3In = easeOut(seg(p, 0.425, 0.47));
      const c3Out = 1 - easeOut(seg(p, 0.555, 0.595));
      const c3Alpha = Math.min(c3In, c3Out);
      setCopyOpacity(els.c3, c3Alpha, 22 * (1 - c3In) - 16 * (1 - c3Out));
    } else {
      els.s3.style.clipPath = 'none';
      setCopyOpacity(els.c3, 0, 0);
    }

    // -----------------------------------------------------------------------
    // TRANSITION 3 -> 4: Gold Kapton Structural Bulkhead (p = 0.58 -> 0.65)
    // Solid X band in t34-wipe is 38.65% .. 61.48%
    // -----------------------------------------------------------------------
    const t34Active = p >= 0.58 && p <= 0.65;
    setVisible(els.t34, t34Active);
    if (t34Active) {
      const t34 = easeInOut(seg(p, 0.58, 0.65));
      const tx = 68 - 136 * t34; // sweeps cleanly right -> left
      setTransform(els.t34, tx, 0, 1.04);
    }

    // -----------------------------------------------------------------------
    // SCENE 4: Close-Up Optical Payload + Telemetry (p = 0.58 -> 0.835)
    // Swaps cleanly behind closed symmetrical shutters at p = 0.835
    // -----------------------------------------------------------------------
    const s4Active = p >= 0.58 && p < 0.835;
    setVisible(els.s4, s4Active);
    if (s4Active) {
      if (p < 0.65) {
        const t34 = easeInOut(seg(p, 0.58, 0.65));
        const tx = 68 - 136 * t34;
        const revealLeft = Math.max(0, Math.min(100, 50 + tx));
        els.s4.style.clipPath = `inset(0 0 0 ${revealLeft.toFixed(3)}%)`;
      } else {
        els.s4.style.clipPath = 'none';
      }

      const u4 = seg(p, 0.65, 0.80);
      const mobS4X = isPortrait ? 20 : 0;
      const mobS4Y = isPortrait ? 24 : 0;
      if (reducedMotion) {
        setTransform(els.s4Scene, 0, 0, 1.0);
        setTransform(els.s4Mid, mobS4X, mobS4Y, isPortrait ? 0.82 : 1.0);
        setTransform(els.s4Near, isPortrait ? -24 : -8, isPortrait ? -24 : -6, 1.0);
      } else {
        setTransform(
          els.s4Scene,
          1.4 * u4 - px * 0.45,
          -1.6 * u4 - py * 0.35,
          1.02 + 0.04 * u4
        );
        // Macro 800mm telescope leans slightly closer into the lens
        setTransform(
          els.s4Mid,
          mobS4X - 2.2 + 2.2 * u4 + px * 1.05,
          mobS4Y + 2.0 - 2.4 * u4 + py * 0.75,
          (isPortrait ? 0.82 : 1.0) + 0.06 * u4
        );
        // Top-left solar wing corner drifts outward with subtle shallow-DOF blur
        setTransform(
          els.s4Near,
          (isPortrait ? -24 : -8) - 10 * u4 + px * 2.0,
          (isPortrait ? -24 : -6) - 8 * u4 + py * 1.3,
          1.0 + 0.08 * u4,
          1.2 * (1 - u4)
        );
      }

      const c4In = easeOut(seg(p, 0.645, 0.69));
      const c4Out = 1 - easeOut(seg(p, 0.78, 0.815));
      const c4Alpha = Math.min(c4In, c4Out);
      setCopyOpacity(els.c4, c4Alpha, 22 * (1 - c4In) - 16 * (1 - c4Out));
    } else {
      els.s4.style.clipPath = 'none';
      setCopyOpacity(els.c4, 0, 0);
    }

    // -----------------------------------------------------------------------
    // TRANSITION 4 -> 5: Symmetrical Optical Payload Bay Shutters (0.80 -> 0.87)
    // Solid X bands: Left 0..28.18%, Right 71.85..100%.
    // At scaleX(1.9) with transform-origin at outer edges, each blade covers 53.5%
    // width when closed, sealing the center seam completely at p = 0.835.
    // -----------------------------------------------------------------------
    const t45Active = p >= 0.80 && p <= 0.87;
    setVisible(els.t45L, t45Active);
    setVisible(els.t45R, t45Active);
    if (t45Active) {
      let closeFrac = 0;
      if (p < 0.835) {
        closeFrac = easeInOut(seg(p, 0.80, 0.835));
      } else {
        closeFrac = 1 - easeInOut(seg(p, 0.835, 0.87));
      }
      // Open: pushed completely offscreen (-56% / +56%); Closed: 0% meeting cleanly at center
      const offset = (1 - closeFrac) * 58;
      els.t45L.style.transformOrigin = '0% 50%';
      els.t45R.style.transformOrigin = '100% 50%';
      els.t45L.style.transform = `translate3d(${(-offset).toFixed(3)}%, 0, 0) scaleX(1.9)`;
      els.t45R.style.transform = `translate3d(${offset.toFixed(3)}%, 0, 0) scaleX(1.9)`;
    }

    // -----------------------------------------------------------------------
    // SCENE 5: Finale - Earth Seen Through Kestrel Optics (p = 0.835 -> 1.00)
    // -----------------------------------------------------------------------
    const s5Active = p >= 0.835;
    setVisible(els.s5, s5Active);
    if (s5Active) {
      const u5 = seg(p, 0.87, 1.0);
      const mobS5X = isPortrait ? -14 : 0;
      if (reducedMotion) {
        setTransform(els.s5Scene, mobS5X, 0, 1.0);
        setTransform(els.s5Mid, mobS5X, 0, 1.0);
        setTransform(els.s5Near, 0, 0, 1.0);
      } else {
        // Gentle orbital drift over the braided river delta
        setTransform(
          els.s5Scene,
          mobS5X - 2.4 * u5 - px * 0.45,
          -1.8 * u5 - py * 0.35,
          1.05 - 0.04 * u5
        );
        // Sunlit cumulus clouds drift faster over the terrain below
        setTransform(
          els.s5Mid,
          mobS5X + 2.0 - 7.5 * u5 + px * 1.15,
          1.5 - 4.5 * u5 + py * 0.75,
          1.02 + 0.03 * u5
        );
        // Carbon-fiber nadir optical bay bezel frames the bottom edge
        setTransform(
          els.s5Near,
          px * 1.8,
          2.0 + 5.5 * u5 + py * 1.1,
          1.02 + 0.02 * u5
        );
      }

      const c5In = easeOut(seg(p, 0.865, 0.92));
      setCopyOpacity(els.c5, c5In, 20 * (1 - c5In));
    } else {
      setCopyOpacity(els.c5, 0, 0);
    }
  }

  // Smooth scroll / RAF loop
  let targetP = paramP !== null && Number.isFinite(paramP) ? clamp01(paramP) : 0;
  let currentP = targetP;

  function readScrollP() {
    const maxScroll = Math.max(1, scrollTrack.offsetHeight - window.innerHeight);
    return clamp01(window.scrollY / maxScroll);
  }

  if (paramP === null) {
    window.addEventListener(
      'scroll',
      () => {
        targetP = readScrollP();
      },
      { passive: true }
    );
  }

  function tick() {
    if (screenshotMode || reducedMotion) {
      currentP = targetP;
    } else {
      currentP += (targetP - currentP) * 0.14;
      if (Math.abs(targetP - currentP) < 0.0001) currentP = targetP;
    }

    if (isFinePointer) {
      ptrX += (ptrTargetX - ptrX) * 0.09;
      ptrY += (ptrTargetY - ptrY) * 0.09;
    }

    render(currentP);
    if (!screenshotMode) {
      window.requestAnimationFrame(tick);
    }
  }

  // Brand wordmark returns smoothly to top
  document.getElementById('brand-top').addEventListener('click', (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  });

  // Native <dialog> wiring
  document.querySelectorAll('[data-open-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-open-dialog');
      const dlg = document.getElementById(id);
      if (dlg && typeof dlg.showModal === 'function') dlg.showModal();
    });
  });

  document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dlg = btn.closest('dialog');
      if (dlg) dlg.close();
    });
  });

  document.querySelectorAll('[data-switch-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cur = btn.closest('dialog');
      if (cur) cur.close();
      const next = document.getElementById(btn.getAttribute('data-switch-dialog'));
      if (next && typeof next.showModal === 'function') next.showModal();
    });
  });

  document.querySelectorAll('dialog.modal-dialog').forEach((dlg) => {
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
  });

  const taskForm = document.getElementById('task-form');
  const taskStatus = document.getElementById('task-form-status');
  taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(taskForm);
    const target = String(data.get('target') || '').trim();
    taskStatus.textContent = `Pass queued for "${target}". Next Kestrel-4 window opens in 47 minutes.`;
    taskForm.reset();
  });

  // Reliable Beat-0 boot loader + async warm-decode for offscreen 4K layers
  function waitImageReady(img, timeoutMs = 6000) {
    if (img.complete && img.naturalWidth > 0) return Promise.resolve();
    return new Promise((resolve) => {
      const done = () => {
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(done, timeoutMs);
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
    });
  }

  async function boot() {
    render(currentP);

    const visibleImgs = Array.from(document.querySelectorAll('img.layer')).filter((img) => {
      const scene = img.closest('.scene');
      if (scene) return scene.style.visibility === 'visible';
      return img.style.visibility === 'visible';
    });

    const bootImgs = visibleImgs.length > 0 ? visibleImgs : [els.s1Scene, els.s1Mid, els.s2Mid];
    await Promise.all([
      Promise.all(bootImgs.map((img) => waitImageReady(img))),
      document.fonts ? document.fonts.ready : Promise.resolve(),
    ]);

    if (screenshotMode) {
      loader.style.display = 'none';
      render(currentP);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          document.body.id = 'screenshot-ready';
        });
      });
    } else {
      loader.classList.add('is-ready');
      window.requestAnimationFrame(tick);

      // Warm-decode remaining offscreen 4K WebPs in the background
      const allImgs = Array.from(document.querySelectorAll('img.layer'));
      for (const img of allImgs) {
        if (typeof img.decode === 'function') {
          img.decode().catch(() => {});
        }
      }
    }
  }

  boot();
})();
