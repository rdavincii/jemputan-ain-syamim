(() => {
  'use strict';
  const C = window.JEMPUTAN || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const params = new URLSearchParams(location.search);

  /* ---------- Always start from the top & from the Wax Seal on page load ---------- */
  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }
  if (location.hash) {
    try { history.replaceState(null, '', location.pathname + location.search); } catch (_) {}
  }
  window.scrollTo(0, 0);

  /* ---------- Guest name from ?to=Nama ---------- */
  const guest = (params.get('to') || '').trim().slice(0, 60);
  if (guest) {
    $('#guest-name').textContent = guest;
    const gl = $('#guest-line');
    gl.textContent = guest;
    gl.hidden = false;
  }

  /* ---------- Anime.js Cover Text Animation (#cover-title & envelope text) ---------- */
  const coverTitle = $('#cover-title');
  if (coverTitle && !reduce && window.anime) {
    const words = coverTitle.textContent.trim().split(/\s+/);
    coverTitle.innerHTML = words.map((w) => `<span class="word">${w}</span>`).join(' ');
    window.anime.timeline({ easing: 'easeOutExpo' })
      .add({
        targets: '#cover-title .word',
        opacity: [0, 1],
        translateY: [20, 0],
        rotateZ: [3, 0],
        duration: 1100,
        delay: window.anime.stagger(130, { start: 220 })
      })
      .add({
        targets: ['.envelope__name'],
        opacity: [0, 1],
        translateY: [12, 0],
        duration: 850
      }, '-=650');
  }

  /* ---------- 5-Second Idle Timers for Wax Seal & Ribbon Prompts ---------- */
  const sealArc = $('#seal-arc');
  const ribbonHint = $('#ribbon-hint');
  let sealPromptTimer = 0;
  let ribbonPromptTimer = 0;
  if (sealArc) {
    sealPromptTimer = setTimeout(() => {
      if (state === 'sealed') {
        sealArc.classList.add('is-shown');
      }
    }, 5000);
  }

  /* ---------- Unified Single Gold Shine + Tilt Engine & Smooth iPhone Drape Lerp ---------- */
  const rootStyle = document.documentElement.style;
  let tiltActive = false;
  let targetTiltX = 0;
  let targetTiltY = 0;
  let smoothTiltX = 0;
  let smoothTiltY = 0;
  let lastTiltInputAt = 0;

  function applyShine(nx, ny) {
    targetTiltX = Math.max(-1, Math.min(1, nx));
    targetTiltY = Math.max(-1, Math.min(1, ny));
    lastTiltInputAt = performance.now();
  }

  function handleOrientation(e) {
    if (e.gamma == null && e.beta == null) return;
    tiltActive = true;
    const nx = Math.max(-1, Math.min(1, (e.gamma || 0) / 24));
    const ny = Math.max(-1, Math.min(1, ((e.beta || 45) - 45) / 24));
    applyShine(nx, ny);
  }

  if (!reduce) {
    if ('DeviceOrientationEvent' in window && typeof DeviceOrientationEvent.requestPermission !== 'function') {
      window.addEventListener('deviceorientation', handleOrientation, { passive: true });
    }
    window.addEventListener('pointermove', (e) => {
      if (tiltActive) return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      applyShine(nx, ny);
    }, { passive: true });
  }

  function requestTiltPermissionIfNeeded() {
    if (
      !reduce &&
      typeof DeviceOrientationEvent !== 'undefined' &&
      typeof DeviceOrientationEvent.requestPermission === 'function'
    ) {
      DeviceOrientationEvent.requestPermission()
        .then((res) => {
          if (res === 'granted') {
            window.addEventListener('deviceorientation', handleOrientation, { passive: true });
          }
        })
        .catch(() => {});
    }
  }

  /* ---------- Calming Wedding BGM & Soft Related Sound Effects (Web Audio API) ---------- */
  if (C.illustration) {
    const img = $('#illustration');
    img.src = C.illustration;
    img.hidden = false;
    $('#arch-lattice').style.opacity = '.35';
  }
  const audio = $('#bgm');
  const musicBtn = $('#music-btn');
  let sfxCtx = null;
  let soundMuted = false;

  function getAudioCtx() {
    if (reduce || soundMuted) return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!sfxCtx) sfxCtx = new AC();
    if (sfxCtx.state === 'suspended') {
      sfxCtx.resume().catch(() => {});
    }
    return sfxCtx;
  }

  function playSfx(type) {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const playTone = (freq, startOffset, dur, peakGain, wave = 'sine') => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.linearRampToValueAtTime(peakGain, now + startOffset + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + dur + 0.02);
    };

    const playNoiseSwish = (startOffset, dur, centerFreq, qVal, peakGain, endFreq) => {
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(centerFreq, now + startOffset);
      if (endFreq) {
        filter.frequency.exponentialRampToValueAtTime(endFreq, now + startOffset + dur);
      }
      filter.Q.setValueAtTime(qVal, now + startOffset);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(peakGain, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now + startOffset);
    };

    if (type === 'seal') {
      // Soft wax-seal pop + crisp envelope paper lift + warm 2-note chime
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(175, now);
      osc.frequency.exponentialRampToValueAtTime(72, now + 0.085);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);

      playNoiseSwish(0.08, 0.34, 850, 1.8, 0.045, 1350);
      playTone(587.33, 0.04, 0.9, 0.045, 'sine');  // D5
      playTone(880.00, 0.16, 1.2, 0.038, 'sine');  // A5
    } else if (type === 'ribbon') {
      // Silky satin ribbon slide + delicate harp glissando
      playNoiseSwish(0.0, 0.48, 620, 2.2, 0.042, 1680);
      playTone(739.99, 0.04, 0.85, 0.032, 'sine'); // F#5
      playTone(880.00, 0.14, 0.95, 0.035, 'sine'); // A5
      playTone(1174.66, 0.25, 1.25, 0.038, 'sine'); // D6
    } else if (type === 'calendar') {
      // Soft crystalline calendar bell chime
      playTone(880.00, 0.0, 0.65, 0.045, 'sine');  // A5
      playTone(1174.66, 0.11, 0.95, 0.042, 'sine'); // D6
    } else if (type === 'rsvp') {
      // Sequential tri-fold paper crease rustles (top fold, then bottom fold) + float & envelope insertion + wax-seal stamp chime
      playNoiseSwish(0.28, 0.28, 960, 2.2, 0.048, 700);
      playNoiseSwish(1.06, 0.28, 1060, 2.2, 0.045, 740);
      playNoiseSwish(2.45, 0.52, 660, 1.8, 0.046, 1100);
      playTone(587.33, 3.95, 0.75, 0.035, 'sine'); // D5
      playTone(739.99, 4.07, 0.85, 0.038, 'sine'); // F#5
      playTone(880.00, 4.19, 1.15, 0.042, 'sine'); // A5
    }
  }

  if (C.music) {
    audio.src = C.music;
    audio.loop = true;
    audio.volume = 0.36;
    musicBtn.hidden = false;
    // Seamless loop fallback in case mobile browser reaches EOF
    audio.addEventListener('ended', () => {
      if (!soundMuted) {
        audio.currentTime = 0;
        audio.play().catch(() => {});
      }
    });
    musicBtn.addEventListener('click', () => {
      if (audio.paused) {
        soundMuted = false;
        playMusic();
      } else {
        soundMuted = true;
        pauseMusic();
      }
      setTimeout(syncDockPill, 20);
    });
  }
  function playMusic() {
    if (!C.music) return;
    audio.volume = 0.04;
    audio.play().then(() => {
      musicBtn.setAttribute('aria-pressed', 'true');
      let v = 0.04;
      const fade = setInterval(() => {
        v = Math.min(0.36, v + 0.04);
        audio.volume = v;
        if (v >= 0.36) clearInterval(fade);
      }, 180);
    }).catch(() => {});
  }
  function pauseMusic() { audio.pause(); musicBtn.setAttribute('aria-pressed', 'false'); }

  /* ---------- Links: Apple Maps (left), Google Maps (center), Waze (right), Calendar ---------- */
  const q = encodeURIComponent(C.coordinates || C.address);
  const titleEnc = encodeURIComponent(C.title);
  const amapsBtn = $('#amaps-btn');
  if (amapsBtn) {
    amapsBtn.href = C.coordinates
      ? `https://maps.apple.com/?ll=${encodeURIComponent(C.coordinates)}&q=${titleEnc}`
      : `https://maps.apple.com/?q=${q}`;
  }
  $('#gmaps-btn').href = C.coordinates
    ? `https://maps.google.com/maps?ll=${encodeURIComponent(C.coordinates)}&q=${encodeURIComponent(`${C.coordinates} (${C.title})`)}`
    : `https://www.google.com/maps/search/?api=1&query=${q}`;
  $('#waze-btn').href = C.coordinates
    ? `https://waze.com/ul?ll=${encodeURIComponent(C.coordinates)}&q=${titleEnc}&navigate=yes`
    : `https://waze.com/ul?q=${q}&navigate=yes`;
  const mf = $('#map-frame');
  if (mf) mf.src = `https://maps.google.com/maps?q=${q}&z=15&output=embed`;

    const toCal = (iso) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const calBtn = $('#cal-btn');
  calBtn.href = 'https://calendar.google.com/calendar/render?action=TEMPLATE'
    + `&text=${encodeURIComponent(C.title)}`
    + `&dates=${toCal(C.start)}/${toCal(C.end)}`
    + `&location=${encodeURIComponent(C.address)}`
    + `&details=${encodeURIComponent('Jemputan majlis perkahwinan Ain & Syamim. ' + location.href.split('?')[0])}`;
  calBtn.addEventListener('click', () => playSfx('calendar'));

  /* ---------- Schedule ---------- */
  if (Array.isArray(C.schedule) && C.schedule.length) {
    const ol = $('#timeline');
    C.schedule.forEach((it) => {
      const li = document.createElement('li');
      const t = document.createElement('time'); t.textContent = it.time;
      const s = document.createElement('span'); s.textContent = it.title;
      li.append(t, s); ol.append(li);
    });
    ol.hidden = false;
    $('#timeline-empty').hidden = true;
  }

  /* ---------- Hero entrance order ---------- */
  $$('.hero [data-enter]').forEach((el, n) => el.style.setProperty('--i', n));

  /* =============================================================
     Opening: tap the wax seal, the envelope flap lifts and the
     envelope slides away. Then tap or drag the bow to untie the
     silk ribbon across the garden.
     ============================================================= */
  const cover = $('#cover');
  const env = $('#envelope');
  const bow = $('#bow');
  const dock = $('#dock');
  const hero = $('.hero');
  const names = $('.hero__names');
  const heroScroll = $('#hero-scroll');
  const UNTIE_AT = 56;
  let state = 'sealed';
  let drag = null;
  let ignoreClick = false;
  let scrollHintTimer = 0;
  let userHasScrolled = false;

  window.addEventListener('scroll', () => {
    if (state === 'open' && window.scrollY > 24) {
      userHasScrolled = true;
      clearTimeout(scrollHintTimer);
    }
  }, { passive: true });

  env.addEventListener('click', () => {
    if (state !== 'sealed') return;
    state = 'closed';
    clearTimeout(sealPromptTimer);
    if (sealArc) sealArc.classList.remove('is-shown');
    requestTiltPermissionIfNeeded();
    if (navigator.vibrate) navigator.vibrate(10);
    playSfx('seal');
    if (C.music) playMusic();
    cover.classList.add('is-opening');
    // Start 5-second idle timer for floating ribbon prompt (no shape)
    if (ribbonHint) {
      ribbonPromptTimer = setTimeout(() => {
        if (state === 'closed') {
          ribbonHint.classList.add('is-shown');
        }
      }, 5000);
    }
    setTimeout(() => {
      env.hidden = true;
      bow.removeAttribute('tabindex');
      bow.focus({ preventScroll: true });
    }, reduce ? 50 : 1700);
  });

  const setBow = (dx, dy) => {
    bow.style.setProperty('--dx', dx + 'px');
    bow.style.setProperty('--dy', dy + 'px');
    bow.style.setProperty('--rot', Math.max(-12, Math.min(12, dx * 0.08)) + 'deg');
  };

  function endDrag() {
    if (!drag) return;
    try { bow.releasePointerCapture(drag.id); } catch (_) {}
    drag = null;
    cover.classList.remove('is-dragging');
  }

  bow.addEventListener('pointerdown', (e) => {
    if (state !== 'closed' || e.button > 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    try { bow.setPointerCapture(e.pointerId); } catch (_) {}
  });

  bow.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    const dist = Math.hypot(dx, dy);
    if (!drag.moved && dist > 6) { drag.moved = true; cover.classList.add('is-dragging'); }
    if (!drag.moved) return;
    setBow(dx * 0.35, dy * 0.35);
    if (dist > UNTIE_AT) { endDrag(); ignoreClick = true; untie(); }
  });

  const release = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const moved = drag.moved;
    endDrag();
    if (moved) { ignoreClick = true; setBow(0, 0); }
  };
  bow.addEventListener('pointerup', release);
  bow.addEventListener('pointercancel', release);

  bow.addEventListener('click', () => {
    if (ignoreClick) { ignoreClick = false; return; }
    untie();
  });

  /* ---------- Fine Non-Circular Gold Dust Particles (Floating + Scroll-Speed Linked) ---------- */
  const dustCanvas = $('#gold-dust');
  let dustRunning = false;

  function startGoldDust() {
    if (reduce || !dustCanvas || dustRunning) return;
    const ctx = dustCanvas.getContext('2d');
    if (!ctx) return;
    dustRunning = true;
    dustCanvas.classList.add('is-active');

    let w = 0;
    let h = 0;
    const resizeDust = () => {
      const rect = dustCanvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width || window.innerWidth;
      h = rect.height || window.innerHeight;
      dustCanvas.width = Math.round(w * dpr);
      dustCanvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeDust();
    window.addEventListener('resize', resizeDust, { passive: true });

    const shapes = ['flake', 'sliver', 'poly'];
    const goldTones = [
      [184, 128, 38],  // Rich antique gold
      [204, 148, 48],  // Warm burnished gold
      [162, 108, 28],  // Deep bronze gold (high contrast on ivory paper)
      [218, 165, 58]   // Champagne metallic gold
    ];
    const makeMote = (mode) => {
      const isBurst = mode === 'burst';
      const angle = Math.random() * Math.PI * 2;
      const spd = isBurst ? (0.35 + Math.random() * 1.1) : (0.04 + Math.random() * 0.08);
      const tone = goldTones[Math.floor(Math.random() * goldTones.length)];
      return {
        x: isBurst ? (w * 0.5 + (Math.random() - 0.5) * 48) : (Math.random() * w),
        y: isBurst ? (h * 0.52 + (Math.random() - 0.5) * 36) : (Math.random() * h),
        size: 1.2 + Math.random() * 1.4, // Organic gold dust (no star shapes)
        shape: shapes[Math.floor(Math.random() * shapes.length)],
        tone,
        depth: 0.4 + Math.random() * 0.65,
        vx: Math.cos(angle) * spd,
        vy: isBurst ? (Math.sin(angle) * spd - 0.14) : (Math.sin(angle) * spd - 0.03),
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.012,
        tumble: Math.random() * Math.PI * 2,
        tumbleSpeed: 0.006 + Math.random() * 0.010,
        alpha: isBurst ? 0.92 : (0.54 + Math.random() * 0.36),
        phase: Math.random() * Math.PI * 2,
        phaseY: Math.random() * Math.PI * 2,
        speed: 0.008 + Math.random() * 0.010,
        burst: isBurst
      };
    };

    const particles = [];
    // Steady floating gold dust (172 ambient motes + 34 burst motes, zero star particles, unaffected by scroll)
    for (let i = 0; i < 172; i++) particles.push(makeMote('ambient'));
    for (let i = 0; i < 34; i++) particles.push(makeMote('burst'));

    const drawMoteShape = (p, tw) => {
      const s = p.size;
      const flip = Math.max(0.42, Math.abs(Math.cos(p.tumble)));
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, flip);

      // Rich high-contrast metallic gold against warm ivory #F7F3EC paper
      const glintBoost = flip > 0.82 ? 1.18 : 1.0;
      const a = Math.min(0.96, tw * glintBoost);
      const [r, g, b] = p.tone;
      ctx.fillStyle = flip > 0.84
        ? `rgba(232, 178, 62, ${a.toFixed(3)})`
        : `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;

      ctx.beginPath();
      if (p.shape === 'flake') {
        // Irregular 5-corner gold leaf micro-flake
        ctx.moveTo(-s * 0.9, -s * 0.4);
        ctx.lineTo(s * 0.3, -s * 1.0);
        ctx.lineTo(s * 1.05, -s * 0.15);
        ctx.lineTo(s * 0.45, s * 0.85);
        ctx.lineTo(-s * 0.75, s * 0.65);
      } else if (p.shape === 'sliver') {
        // Fine elongated gold dust shard
        ctx.moveTo(-s * 1.35, 0);
        ctx.lineTo(-s * 0.3, -s * 0.48);
        ctx.lineTo(s * 1.35, 0);
        ctx.lineTo(s * 0.3, s * 0.48);
      } else {
        // Asymmetric 4-sided crystal grain
        ctx.moveTo(-s * 0.8, -s * 0.6);
        ctx.lineTo(s * 0.9, -s * 0.5);
        ctx.lineTo(s * 0.6, s * 0.85);
        ctx.lineTo(-s * 0.95, s * 0.4);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const renderDust = () => {
      ctx.clearRect(0, 0, w, h);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.phase += p.speed;
        p.phaseY += p.speed * 0.85;
        p.rot += p.rotSpeed;
        p.tumble += p.tumbleSpeed;

        // Always floating gently around on its own (scroll has zero effect on dust)
        p.x += p.vx + Math.sin(p.phase) * 0.11 + smoothTiltX * 0.10 * p.depth;
        p.y += p.vy + Math.cos(p.phaseY) * 0.08;

        if (p.burst) {
          p.vx *= 0.985;
          p.vy = p.vy * 0.985 - 0.002;
          p.alpha -= 0.0045;
          if (p.alpha <= 0.02) {
            particles.splice(i, 1);
            continue;
          }
        } else {
          // Seamless wrap on all 4 edges so particles continuously float around the screen
          if (p.y < -10) p.y = h + 10;
          else if (p.y > h + 10) p.y = -10;
          if (p.x < -10) p.x = w + 10;
          else if (p.x > w + 10) p.x = -10;
        }

        const twinkle = p.burst ? p.alpha : p.alpha * (0.76 + 0.24 * Math.sin(p.phase));
        drawMoteShape(p, twinkle);
      }
      requestAnimationFrame(renderDust);
    };
    requestAnimationFrame(renderDust);
  }

  function untie() {
    if (state !== 'closed') return;
    state = 'open';
    clearTimeout(ribbonPromptTimer);
    if (ribbonHint) ribbonHint.classList.remove('is-shown');
    window.scrollTo(0, 0);
    if (navigator.vibrate) navigator.vibrate(12);
    playSfx('ribbon');
    startGoldDust();
    cover.classList.add('is-untied');
    const [tGone, tHide] = reduce ? [200, 0] : [900, 400];
    setTimeout(() => {
      cover.classList.add('is-gone');
      document.body.classList.remove('is-locked');
      hero.classList.add('is-in');
      setTimeout(() => {
        cover.hidden = true;
        dock.classList.add('is-shown');
        syncDockPill();
        names.setAttribute('tabindex', '-1');
        names.focus({ preventScroll: true });
        if (heroScroll) {
          scrollHintTimer = setTimeout(() => {
            if (!userHasScrolled && window.scrollY <= 24) {
              heroScroll.classList.add('is-shown');
            }
          }, 10000);
        }
      }, tHide);
    }, tGone);
  }

  /* ---------- Footer Wax Seal Click: Reverse Opening Animation back to Sealed Envelope ---------- */
  const closingSealBtn = $('#closing-seal-btn');
  function reverseToSealedCover() {
    if (state !== 'open') return;
    state = 'reversing';
    userHasScrolled = false;
    clearTimeout(scrollHintTimer);
    clearTimeout(sealPromptTimer);
    clearTimeout(ribbonPromptTimer);
    // Hide the hero content (Walimatulurus, Ain & Syamim, #AinFoundMim) so it re-enters freshly when reopened
    hero.classList.remove('is-in');
    if (heroScroll) heroScroll.classList.remove('is-shown');
    if (sealArc) sealArc.classList.remove('is-shown');
    if (ribbonHint) ribbonHint.classList.remove('is-shown');
    if (navigator.vibrate) navigator.vibrate(10);
    dock.classList.remove('is-shown');

    if (reduce) {
      window.scrollTo(0, 0);
      document.body.classList.add('is-locked');
      setBow(0, 0);
      env.hidden = false;
      cover.hidden = false;
      cover.classList.remove('is-gone', 'is-untied', 'is-opening', 'is-reversing');
      bow.setAttribute('tabindex', '-1');
      state = 'sealed';
      env.focus({ preventScroll: true });
      return;
    }

    // Scroll smoothly back to top while reversing the ribbon & envelope opening sequence
    window.scrollTo({ top: 0, behavior: 'smooth' });
    playSfx('ribbon');

    // Prepare #cover in its opened state so it can animate in reverse
    setBow(0, 0);
    env.hidden = false;
    cover.hidden = false;
    cover.classList.remove('is-gone');
    cover.classList.add('is-reversing', 'is-opening', 'is-untied');
    void cover.offsetWidth;

    // Step 1 (120ms): Ribbon bands slide back together & bow re-ties at center
    setTimeout(() => {
      cover.classList.remove('is-untied');
    }, 120);

    // Step 2 (960ms): Envelope slides up from bottom, flap folds shut, and wax seal & text appear
    setTimeout(() => {
      playSfx('seal');
      cover.classList.remove('is-opening');
    }, 960);

    // Step 3 (2450ms): Lock at top in 'sealed' state ready for the guest to tap the wax seal again
    setTimeout(() => {
      window.scrollTo(0, 0);
      document.body.classList.add('is-locked');
      cover.classList.remove('is-reversing');
      bow.setAttribute('tabindex', '-1');
      state = 'sealed';
      env.focus({ preventScroll: true });
      if (sealArc) {
        sealPromptTimer = setTimeout(() => {
          if (state === 'sealed') {
            sealArc.classList.add('is-shown');
          }
        }, 5000);
      }
    }, 2450);
  }

  if (closingSealBtn) {
    closingSealBtn.addEventListener('click', reverseToSealedCover);
    closingSealBtn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        reverseToSealedCover();
      }
    });
  }

  /* ---------- One-Time Scroll Reveal (text stays intact once revealed, never disappears) ---------- */
  const revealEls = $$('[data-reveal]');
  if (reduce || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  } else {
    const ro = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-visible');
        ro.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach((el) => ro.observe(el));
  }

  /* ---------- Smooth Sliding Dock Pill & Scroll-Linked Curtain Opening ---------- */
  const navLinks = $$('.dock__item[href]');
  const navMap = new Map(navLinks.map((a) => [a.getAttribute('href').slice(1), a]));
  const dockPill = $('#dock-pill');
  const aturcaraSec = $('#aturcara');
  let activeId = 'utama';
  let navLockUntil = 0;

  function syncDockPill() {
    const activeEl = navMap.get(activeId);
    if (!activeEl || !dockPill) return;
    const x = activeEl.offsetLeft;
    dockPill.style.setProperty('--pill-x', `${x}px`);
  }

  function setActiveDock(id) {
    if (!navMap.has(id)) return;
    activeId = id;
    navMap.forEach((a, key) => a.classList.toggle('is-active', key === id));
    syncDockPill();
  }

  window.addEventListener('resize', syncDockPill, { passive: true });
  setTimeout(syncDockPill, 60);

  navLinks.forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href').slice(1);
      const targetEl = document.getElementById(id);
      if (!targetEl) return;
      e.preventDefault();
      navLockUntil = performance.now() + 900;
      setActiveDock(id);
      targetEl.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    });
  });

  const spyIds = ['utama', 'majlis', 'rsvp', 'ucapan'];
  const spyEls = spyIds.map((id) => document.getElementById(id)).filter(Boolean);
  const drapeL = $('.drape-l-scroll');
  const drapeR = $('.drape-r-scroll');
  let curtainTarget = 0;
  let curtainCurrent = 0;
  let ticking = false;

  function applyDrapeTransform(v) {
    if (!drapeL || !drapeR) return;
    const tx = ((1 - v) * 28 - v * 32).toFixed(3);
    const rot = (v * 4.5).toFixed(3);
    const sx = (1.08 - v * 0.12).toFixed(4);
    const tf = `translate3d(${tx}%, 0, 0) rotate(${rot}deg) scaleX(${sx})`;
    drapeL.style.transform = tf;
    drapeR.style.transform = tf;
  }

  function onScrollFrame() {
    ticking = false;
    const vh = window.innerHeight;

    // 1. Compute target curtain opening (lerped smoothly in main rAF loop to prevent iOS Safari jitter)
    if (aturcaraSec) {
      if (reduce) {
        curtainTarget = 1;
        curtainCurrent = 1;
        applyDrapeTransform(1);
      } else {
        const rect = aturcaraSec.getBoundingClientRect();
        const raw = (vh * 0.92 - rect.top) / (vh * 0.85);
        curtainTarget = Math.max(0, Math.min(1, raw));
      }
    }

    // 2. Update active dock icon
    if (performance.now() < navLockUntil) return;
    const probeY = vh * 0.38;
    let bestId = spyIds[0];
    let bestDist = Infinity;
    for (const el of spyEls) {
      const r = el.getBoundingClientRect();
      if (r.top <= probeY && r.bottom >= probeY * 0.5) {
        bestId = el.id;
        bestDist = 0;
      } else {
        const d = Math.abs(r.top - probeY);
        if (d < bestDist) {
          bestDist = d;
          bestId = el.id;
        }
      }
    }
    if (bestId !== activeId) {
      setActiveDock(bestId);
    }
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(onScrollFrame);
      ticking = true;
    }
  }, { passive: true });
  onScrollFrame();

  // Unified 60fps loop: drives the ONE-WAY left-to-right gold shine (with tilt offset) AND smooth curtain lerp
  if (!reduce) {
    const tickVisuals = (now) => {
      // Smoothly damp device tilt / pointer input
      smoothTiltX += (targetTiltX - smoothTiltX) * 0.12;
      smoothTiltY += (targetTiltY - smoothTiltY) * 0.12;

      // One-way left-to-right loop (0 -> 1 sawtooth, never goes backwards), shifted by tilt
      const rawPhase = ((now * 0.00021 + smoothTiltX * 0.28) % 1 + 1) % 1;
      const posX = -14 + rawPhase * 128; // Moves strictly left (-14%) to right (+114%), then loops from start
      const posY = Math.max(14, Math.min(86, 50 + Math.sin(rawPhase * Math.PI * 2) * 18 + smoothTiltY * 34));

      // Icon glint peaks when the left-to-right wave passes over the left icon region (8%..28%)
      const iconDist = Math.abs(posX - 18);
      const iconGlint = Math.max(0, 1 - iconDist / 14);

      rootStyle.setProperty('--shine-pos', `${posX.toFixed(2)}%`);
      rootStyle.setProperty('--shine-pos-y', `${posY.toFixed(2)}%`);
      rootStyle.setProperty('--icon-glint', iconGlint.toFixed(3));
      rootStyle.setProperty('--tilt-x', `${(-smoothTiltY * 7).toFixed(2)}deg`);
      rootStyle.setProperty('--tilt-y', `${(smoothTiltX * 7).toFixed(2)}deg`);

      // Smooth exponential lerp for #aturcara curtains (zero jitter on iPhone)
      if (Math.abs(curtainTarget - curtainCurrent) > 0.0005) {
        curtainCurrent += (curtainTarget - curtainCurrent) * 0.085;
        applyDrapeTransform(curtainCurrent);
      }

      requestAnimationFrame(tickVisuals);
    };
    requestAnimationFrame(tickVisuals);
  }

  /* ---------- Countdown ---------- */
  const target = new Date(C.start).getTime();
  const nums = { d: $('[data-unit="d"]'), h: $('[data-unit="h"]'), m: $('[data-unit="m"]'), s: $('[data-unit="s"]') };
  const pad = (n) => String(n).padStart(2, '0');
  let timer = 0;
  function tick() {
    let diff = Math.max(0, target - Date.now());
    if (diff === 0) {
      $('#countdown').hidden = true; $('#countdown-done').hidden = false; $('#cal-btn').hidden = true;
      clearInterval(timer);
      return;
    }
    const d = Math.floor(diff / 864e5); diff -= d * 864e5;
    const h = Math.floor(diff / 36e5); diff -= h * 36e5;
    const m = Math.floor(diff / 6e4); diff -= m * 6e4;
    const s = Math.floor(diff / 1e3);
    nums.d.textContent = d; nums.h.textContent = pad(h); nums.m.textContent = pad(m); nums.s.textContent = pad(s);
  }
  timer = setInterval(tick, 1000); tick();

  /* ---------- Wishes & Footer Floating Ucapan Rotator (ease appear & disappear) ---------- */
  const wishList = $('#wishes');
  const floatingCard = $('#floating-wish-card');
  const floatingMsg = $('#floating-wish-msg');
  const floatingAuthor = $('#floating-wish-author');

  const wishesPool = [
    {
      nama: 'Keluarga & Sahabat',
      ucapan: 'Semoga ikatan perkahwinan Ain & Syamim sentiasa dilimpahi sakinah, mawaddah dan rahmah hingga ke Jannah.'
    },
    {
      nama: 'Tetamu Kehormat',
      ucapan: 'Selamat pengantin baru Ain & Syamim. Semoga kekal bahagia, dimurahkan rezeki dan diberkati Allah SWT sentiasa.'
    },
    {
      nama: 'Rakan Taulan',
      ucapan: 'Barakallahu lakuma, semoga mahligai yang dibina mekar dengan kasih sayang dan rahmat Ilahi.'
    }
  ];
  let hasCustomWishes = false;
  let floatIdx = 0;

  function updateFloatingWishDisplay(item) {
    if (!floatingCard || !floatingMsg || !floatingAuthor) return;
    floatingCard.classList.add('is-fading');
    setTimeout(() => {
      floatingMsg.textContent = `“${item.ucapan}”`;
      floatingAuthor.textContent = `— ${item.nama}`;
      floatingCard.classList.remove('is-fading');
    }, 650);
  }

  setInterval(() => {
    if (reduce || wishesPool.length < 2) return;
    floatIdx = (floatIdx + 1) % wishesPool.length;
    updateFloatingWishDisplay(wishesPool[floatIdx]);
  }, 5400);

  function addWish(w, isNew) {
    if (!hasCustomWishes) {
      hasCustomWishes = true;
      wishesPool.length = 0;
    }
    wishesPool.unshift({ nama: w.nama, ucapan: w.ucapan });
    floatIdx = 0;
    updateFloatingWishDisplay(wishesPool[0]);

    const li = document.createElement('li');
    li.className = 'wish' + (isNew ? ' is-new' : '');
    const n = document.createElement('p'); n.className = 'wish__name'; n.textContent = w.nama;
    const m = document.createElement('p'); m.className = 'wish__msg'; m.textContent = w.ucapan;
    li.append(n, m);
    if (isNew) wishList.prepend(li); else wishList.append(li);
    wishList.hidden = false;
    $('#wishes-empty').hidden = true;
  }

  if (C.scriptUrl) {
    fetch(C.scriptUrl + '?action=wishes')
      .then((r) => r.json())
      .then((out) => { if (out.ok && out.wishes) out.wishes.forEach((w) => addWish(w, false)); })
      .catch(() => {});
  }

  /* ---------- RSVP with 3D Real-Form Crease Fold & Envelope Sealing Animation ---------- */
  const rsvpLetterArea = $('#rsvp-letter-area');
  const rsvpPaper = $('#rsvp-paper');
  const submitRow = $('#submit-row');
  const rsvpDispatch = $('#rsvp-dispatch');
  const foldLetter = $('#fold-letter');
  const form = $('#rsvp-form');
  const status = $('#form-status');
  const submit = $('#rsvp-submit');
  const bilField = $('#field-bilangan');
  const thanks = $('#thanks');

  const submitLabel = $('.btn__label', submit);
  const bil = $('#f-bilangan');
  const clampBil = () => {
    const v = Math.min(10, Math.max(1, parseInt(bil.value, 10) || 1));
    bil.value = v;
    $$('.stepper__btn').forEach((b) => { b.disabled = (b.dataset.step < 0 && v <= 1) || (b.dataset.step > 0 && v >= 10); });
  };
  $$('.stepper__btn').forEach((b) => b.addEventListener('click', () => { bil.value = (parseInt(bil.value, 10) || 1) + Number(b.dataset.step); clampBil(); }));
  bil.addEventListener('change', clampBil);
  clampBil();

  form.addEventListener('change', (e) => {
    if (e.target.name === 'kehadiran') bilField.hidden = e.target.value !== 'Hadir';
    const f = e.target.closest('.field'); if (f) f.classList.remove('has-error');
  });
  form.addEventListener('input', (e) => {
    const f = e.target.closest('.field');
    if (f) f.classList.remove('has-error');
    if (e.target.matches('input:not([type=radio]), textarea')) {
      e.target.classList.toggle('is-filled', e.target.value.trim().length > 0);
    }
  });

  function validate(data) {
    const errs = [];
    if (!data.get('nama').trim()) errs.push('nama');
    const tel = (data.get('telefon') || '').trim();
    if (tel && !/^[0-9+\-\s()]{7,20}$/.test(tel)) errs.push('telefon');
    if (!data.get('kehadiran')) errs.push('kehadiran');
    $$('.field', form).forEach((f) => f.classList.remove('has-error'));
    errs.forEach((name) => $(`[data-for="${name}"]`).closest('.field').classList.add('has-error'));
    if (errs.length) {
      const first = form.elements[errs[0]];
      (first.length ? first[0] : first).focus();
    }
    return errs.length === 0;
  }

  function populateLetterSlicesFromForm(srcW, srcH) {
    if (!foldLetter) return;
    const panelH = Math.round(srcH / 3);
    const letterH = panelH * 3;
    foldLetter.style.setProperty('--panel-h', `${panelH}px`);
    foldLetter.style.setProperty('--letter-h', `${letterH}px`);

    $$('.fold-letter__slice', foldLetter).forEach((sliceEl, idx) => {
      sliceEl.innerHTML = '';
      const clone = form.cloneNode(true);
      clone.removeAttribute('id');
      // Copy live input/textarea/radio states into the cloned letter slice at 1:1 full size
      const origInputs = $$('input, textarea', form);
      const cloneInputs = $$('input, textarea', clone);
      origInputs.forEach((inp, i) => {
        if (!cloneInputs[i]) return;
        if (inp.type === 'radio' || inp.type === 'checkbox') {
          cloneInputs[i].checked = inp.checked;
        } else {
          cloneInputs[i].value = inp.value;
          cloneInputs[i].setAttribute('value', inp.value);
        }
      });
      clone.style.padding = getComputedStyle(rsvpPaper).padding;
      clone.style.width = `${srcW}px`;
      clone.style.height = `${srcH}px`;
      sliceEl.style.width = `${srcW}px`;
      sliceEl.style.height = `${srcH}px`;
      sliceEl.style.transform = `translateY(${-idx * panelH}px)`;
      sliceEl.appendChild(clone);
    });
  }

  function playLetterFoldEnvelopeAnimation(nama, hadir, bilangan) {
    playSfx('rsvp');
    $('#thanks-title').textContent = `Terima kasih, ${nama.split(/\s+/)[0]}`;
    const guestCountText = Number(bilangan) === 1 ? 'seorang tetamu' : `${bilangan} orang tetamu`;
    $('#thanks-body').textContent = hadir
      ? `Kami menantikan kehadiran ${guestCountText} pada 27 Mei nanti`
      : 'Terima kasih atas makluman dan doa anda';

    // Blur any active input without scrolling so mobile keyboards don't jump the page
    const savedScrollY = window.scrollY;
    if (document.activeElement && form.contains(document.activeElement)) {
      try { document.activeElement.blur(); } catch (_) {}
    }
    window.scrollTo(0, savedScrollY);

    if (reduce || !rsvpDispatch) {
      form.hidden = true;
      if (submitRow) submitRow.hidden = true;
      thanks.hidden = false;
      thanks.focus({ preventScroll: true });
      return;
    }

    // Lock the height of #rsvp-letter-area so the document height NEVER changes by even 1px
    const areaH = rsvpLetterArea ? rsvpLetterArea.offsetHeight : 420;
    if (rsvpLetterArea) {
      rsvpLetterArea.style.minHeight = `${areaH}px`;
    }

    // Measure live #rsvp-paper at full 1:1 size (NO shrinking before folding)
    const srcRect = rsvpPaper.getBoundingClientRect();
    const srcW = srcRect.width || 300;
    const srcH = srcRect.height || 360;
    const panelH = Math.round(srcH / 3);
    rsvpDispatch.hidden = false;
    populateLetterSlicesFromForm(srcW, srcH);

    // Position the envelope in the MIDDLE of #rsvp-letter-area, then compute:
    // 1) --float-dy: folded letter floats gently upward above the open envelope mouth
    // 2) --insert-dy: folded letter glides down and fills neatly inside the centered envelope pocket
    const insertScale = 0.84; // Slightly smaller width (84%) to fit snugly inside the 92%-wide envelope
    const foldedPacketH = Math.round(panelH * insertScale);
    const envH = Math.max(168, foldedPacketH + 54);
    const envBottom = Math.max(24, Math.round((areaH - envH) * 0.38));
    const envTop = areaH - envBottom - envH;
    const dispatchEnv = $('.dispatch-env', rsvpDispatch);
    if (dispatchEnv) {
      dispatchEnv.style.setProperty('--env-bottom', `${envBottom}px`);
      dispatchEnv.style.setProperty('--env-h', `${envH}px`);
    }
    const letterStartCenterY = srcH * 0.5;
    const floatCenterY = envTop - Math.round(foldedPacketH * 0.14); // Floats poised at the open mouth of the centered envelope
    const targetEnvCenterY = envTop + envH - Math.round(foldedPacketH * 0.5) - 14; // Fills neatly inside the centered envelope pocket
    const floatDy = Math.round(floatCenterY - letterStartCenterY);
    const insertDy = Math.round(targetEnvCenterY - letterStartCenterY);
    foldLetter.style.setProperty('--insert-scale', insertScale.toFixed(4));
    foldLetter.style.setProperty('--float-dy', `${floatDy}px`);
    foldLetter.style.setProperty('--insert-dy', `${insertDy}px`);

    // Step 1 (0ms -> 180ms): Seamless 1:1 handoff from #rsvp-paper to #fold-letter (zero shrinking, full left/right texture)
    rsvpDispatch.classList.add('is-ready');
    rsvpPaper.classList.add('is-fading-out');
    if (submitRow) submitRow.classList.add('is-hiding');

    // Step 2 (180ms): Dissolve form text & fold in three at full size — top 1/3 to middle (0.78s), then bottom 1/3 to middle (+0.72s -> finishes at 1680ms)
    setTimeout(() => {
      rsvpDispatch.classList.add('is-creased');
    }, 180);

    // Step 3a (1660ms): Envelope appears in the middle while folded letter floats gently above its open mouth
    setTimeout(() => {
      rsvpDispatch.classList.add('is-floating');
    }, 1660);

    // Step 3b (2360ms): Folded letter glides down and fills neatly inside the centered envelope pocket
    setTimeout(() => {
      rsvpDispatch.classList.add('is-inserted');
    }, 2360);

    // Step 4 (3250ms): Gently fold envelope top flap down & stamp with AS wax seal
    setTimeout(() => {
      rsvpDispatch.classList.add('is-sealed');
    }, 3250);

    // Step 5 (4950ms): Transition smoothly to thank-you message without scrolling the page
    setTimeout(() => {
      rsvpDispatch.classList.remove('is-ready', 'is-creased', 'is-floating', 'is-inserted', 'is-sealed');
      rsvpDispatch.hidden = true;
      rsvpPaper.classList.remove('is-fading-out');
      if (submitRow) {
        submitRow.classList.remove('is-hiding');
        submitRow.hidden = true;
      }
      form.hidden = true;
      thanks.hidden = false;
      if (rsvpLetterArea) rsvpLetterArea.style.minHeight = '';
      thanks.focus({ preventScroll: true });
    }, 4950);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    if (!validate(data)) return;

    const nama = data.get('nama').trim();
    const hadir = data.get('kehadiran') === 'Hadir';
    const bilangan = hadir ? data.get('bilangan') : '0';

    data.set('jemputan', guest);
    if (!hadir) data.set('bilangan', '0');

    if (!C.scriptUrl) {
      if (data.get('ucapan').trim()) addWish({ nama, ucapan: data.get('ucapan').trim() }, true);
      playLetterFoldEnvelopeAnimation(nama, hadir, bilangan);
      return;
    }

    submit.disabled = true; submitLabel.textContent = 'Menghantar…'; status.textContent = '';
    try {
      const res = await fetch(C.scriptUrl, { method: 'POST', body: new URLSearchParams(data) });
      const out = await res.json();
      if (!out.ok) throw new Error(out.error || 'Ralat');
      if (data.get('ucapan').trim()) addWish({ nama, ucapan: data.get('ucapan').trim() }, true);
      try { localStorage.setItem('rsvp-ain-syamim', '1'); } catch (_) {}
      playLetterFoldEnvelopeAnimation(nama, hadir, bilangan);
    } catch (err) {
      status.textContent = 'Maaf, maklum balas tidak dapat dihantar. Sila cuba lagi';
    } finally {
      submit.disabled = false; submitLabel.textContent = 'Hantar Maklum Balas';
    }
  });

  $('#rsvp-again').addEventListener('click', () => {
    form.reset();
    $$('.is-filled', form).forEach((el) => el.classList.remove('is-filled'));
    clampBil(); bilField.hidden = true; thanks.hidden = true;
    if (rsvpDispatch) {
      rsvpDispatch.hidden = true;
      rsvpDispatch.classList.remove('is-ready', 'is-creased', 'is-floating', 'is-inserted', 'is-sealed');
    }
    if (rsvpLetterArea) rsvpLetterArea.style.minHeight = '';
    rsvpPaper.classList.remove('is-morphing-to-letter', 'is-fading-out');
    if (submitRow) submitRow.classList.remove('is-hiding');
    rsvpPaper.hidden = false;
    form.hidden = false;
    if (submitRow) submitRow.hidden = false;
    status.textContent = '';
    form.elements.nama.focus({ preventScroll: true });
  });
  try {
    if (localStorage.getItem('rsvp-ain-syamim') || localStorage.getItem('rsvp-syamim-ain')) {
      $('#rsvp-lead').innerHTML = '<span class="rsvp-lead__line">Maklum Balas Anda Telah Diterima</span><span class="rsvp-lead__line">Hantar Untuk Ahli Keluarga Lain Di Bawah</span>';
    }
  } catch (_) {}
})();
