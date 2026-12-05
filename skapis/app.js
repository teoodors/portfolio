/* ==========================================================================
   SKAPIS — HORIZONTĀLS BEZGALĪGAIS AUDEKLS (4L ↔ 4R), PNG RĀMJI, iPod & AUDIO
   ========================================================================== */

(() => {
  'use strict';

  const INTERVIEWS = [
    { title: 'Intervija 1', subtitle: 'Skapis — audio saruna 01', src: 'assets/audio/intervija-1.mp3' },
    { title: 'Intervija 2', subtitle: 'Skapis — audio saruna 02', src: 'assets/audio/intervija-2.mp3' },
    { title: 'Intervija 3', subtitle: 'Skapis — audio saruna 03', src: 'assets/audio/intervija-3.mp3' },
  ];

  const viewport = document.getElementById('viewport');
  const stage = document.getElementById('stage');
  const arrowLeft = document.getElementById('arrow-left');
  const arrowRight = document.getElementById('arrow-right');

  const bgMusic = document.getElementById('bg-music');
  const musicToggleBtn = document.getElementById('music-toggle-btn');
  const ipodAudio = document.getElementById('ipod-audio');

  /* ------------------------------------------------------------------------
     1. 360° BEZPĀREJAS APLIS (4L ↔ 4R)
        8 unikāli paneļi + 1 kopija katrā galā nemanāmai pārejai:
        0: Clone 4R | 1: 4L | 2: 3L | 3: 2L | [4: 1] | 5: 2R | 6: FOTO10 | 7: 3R | 8: 4R | 9: Clone 4L
     ------------------------------------------------------------------------ */
  const LOOP_SPAN = 8;
  const CENTER_INDEX = 4;
  const WRAP_LEFT = 0.4;
  const WRAP_RIGHT = 8.6;

  function sanitizeClone(el) {
    el.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
    el.querySelectorAll('[data-ipod-action]').forEach((node) => node.removeAttribute('data-ipod-action'));
    el.querySelectorAll('video').forEach((v) => {
      v.muted = true;
      v.removeAttribute('controls');
    });
    el.setAttribute('aria-hidden', 'true');
    el.inert = true;
    el.dataset.isClone = 'true';
    return el;
  }

  function buildSeamlessLoopClones() {
    const p4l = stage.querySelector('[data-panel="4L"]');
    const p4r = stage.querySelector('[data-panel="4R"]');
    stage.prepend(sanitizeClone(p4r.cloneNode(true)));
    stage.append(sanitizeClone(p4l.cloneNode(true)));
  }

  buildSeamlessLoopClones();

  const videos = Array.from(stage.querySelectorAll('.panel:not([data-is-clone]) .story-video'));

  /* ------------------------------------------------------------------------
     2. VIETTURU (PLACEHOLDER) PĀRVALDĪBA
     ------------------------------------------------------------------------ */
  function setupMediaPlaceholders() {
    stage.querySelectorAll('.photo-frame').forEach((frame) => {
      const img = frame.querySelector('.media-slot > img, img:not(.frame-png)');
      if (!img) return;
      const mark = () => frame.classList.add('is-placeholder');
      const clear = () => frame.classList.remove('is-placeholder');

      img.addEventListener('error', mark);
      img.addEventListener('load', clear);

      if (img.complete && img.naturalWidth === 0) {
        mark();
      } else if (img.complete && img.naturalWidth > 0) {
        clear();
      }
    });

    stage.querySelectorAll('.video-frame').forEach((frame) => {
      const video = frame.querySelector('video');
      if (!video) return;
      const mark = () => frame.classList.add('is-placeholder');
      const clear = () => frame.classList.remove('is-placeholder');

      video.addEventListener('loadedmetadata', clear);
      video.addEventListener('loadeddata', clear);
      video.addEventListener('canplay', clear);
      video.addEventListener('error', mark);

      if (video.readyState >= 2 && !video.error) {
        clear();
      }
    });
  }

  /* ------------------------------------------------------------------------
     3. STĀVOKLIS UN GLUDĀ BEZGALĪGĀ RENDERĒŠANA (4L ↔ 4R)
     ------------------------------------------------------------------------ */
  const state = {
    currentPos: CENTER_INDEX,
    targetPos: CENTER_INDEX,
    isDragging: false,
    dragStartX: 0,
    dragStartPos: CENTER_INDEX,
    dragMoved: false,

    bgMusicEnabled: false,
    bgMusicDucked: false,
    bgFadeRaf: null,
  };

  function wrapSeamlessly() {
    while (state.currentPos >= WRAP_RIGHT) {
      state.currentPos -= LOOP_SPAN;
      state.targetPos -= LOOP_SPAN;
      if (state.isDragging) state.dragStartPos -= LOOP_SPAN;
    }

    while (state.currentPos <= WRAP_LEFT) {
      state.currentPos += LOOP_SPAN;
      state.targetPos += LOOP_SPAN;
      if (state.isDragging) state.dragStartPos += LOOP_SPAN;
    }
  }

  function renderLoop() {
    const lerp = state.isDragging ? 0.3 : 0.12;
    state.currentPos += (state.targetPos - state.currentPos) * lerp;

    wrapSeamlessly();

    const vw = window.innerWidth;
    stage.style.transform = `translate3d(${-state.currentPos * vw}px, 0, 0)`;

    requestAnimationFrame(renderLoop);
  }

  /* ------------------------------------------------------------------------
     4. NAVIGĀCIJA: BULTAS, TASTATŪRA, RULLĪTIS, VILKŠANA / SWIPE
     ------------------------------------------------------------------------ */
  function stepBy(delta) {
    const base =
      delta > 0
        ? Math.floor(state.targetPos + 0.05) + 1
        : Math.ceil(state.targetPos - 0.05) - 1;
    state.targetPos = base;
  }

  arrowLeft.addEventListener('click', () => stepBy(-1));
  arrowRight.addEventListener('click', () => stepBy(1));

  window.addEventListener('keydown', (e) => {
    const lightbox = document.getElementById('lightbox');
    if (!lightbox.hidden) {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') navigateLightbox(-1);
      if (e.key === 'ArrowRight') navigateLightbox(1);
      return;
    }

    if (e.target.closest && e.target.closest('video, audio, input')) return;

    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepBy(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepBy(1);
    }
  });

  viewport.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const dominant = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      state.targetPos += dominant * 0.00125;
    },
    { passive: false }
  );

  function isInteractiveTarget(target) {
    return Boolean(
      target.closest('button, video, audio, input, [data-no-drag], .ipod-device, .music-toggle')
    );
  }

  viewport.addEventListener('pointerdown', (e) => {
    if (isInteractiveTarget(e.target)) return;
    state.isDragging = true;
    state.dragMoved = false;
    state.dragStartX = e.clientX;
    state.dragStartPos = state.targetPos;
    viewport.classList.add('is-dragging');
  });

  window.addEventListener('pointermove', (e) => {
    if (!state.isDragging) return;
    const dx = e.clientX - state.dragStartX;
    if (Math.abs(dx) > 6) state.dragMoved = true;
    state.targetPos = state.dragStartPos - dx / window.innerWidth;
  });

  function endDrag() {
    if (!state.isDragging) return;
    state.isDragging = false;
    viewport.classList.remove('is-dragging');
  }

  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  /* ------------------------------------------------------------------------
     5. FONA MŪZIKA UN GUDRĀ AUDIO PĀRVALDĪBA
     ------------------------------------------------------------------------ */
  function fadeAudioVolume(audioEl, targetVol, durationMs, onDone) {
    if (state.bgFadeRaf) cancelAnimationFrame(state.bgFadeRaf);
    const startVol = audioEl.volume;
    const startTime = performance.now();

    function step(now) {
      const t = Math.min(1, (now - startTime) / durationMs);
      audioEl.volume = Math.max(0, Math.min(1, startVol + (targetVol - startVol) * t));
      if (t < 1) {
        state.bgFadeRaf = requestAnimationFrame(step);
      } else if (onDone) {
        onDone();
      }
    }
    state.bgFadeRaf = requestAnimationFrame(step);
  }

  function updateMusicButtonUI() {
    if (!musicToggleBtn) return;
    const active = state.bgMusicEnabled && !bgMusic.paused;
    musicToggleBtn.setAttribute('aria-pressed', String(state.bgMusicEnabled));
    musicToggleBtn.classList.toggle('is-playing', active);
  }

  function pauseBgMusicForMedia() {
    if (!state.bgMusicEnabled || bgMusic.paused) return;
    state.bgMusicDucked = true;
    fadeAudioVolume(bgMusic, 0, 300, () => {
      bgMusic.pause();
      updateMusicButtonUI();
    });
  }

  function resumeBgMusicIfIdle() {
    const anyVideoPlaying = videos.some((v) => !v.paused && !v.ended);
    const ipodPlaying = !ipodAudio.paused && !ipodAudio.ended;
    if (!anyVideoPlaying && !ipodPlaying && state.bgMusicEnabled && state.bgMusicDucked) {
      state.bgMusicDucked = false;
      bgMusic.volume = 0;
      bgMusic
        .play()
        .then(() => {
          fadeAudioVolume(bgMusic, 0.45, 500);
          updateMusicButtonUI();
        })
        .catch(() => updateMusicButtonUI());
    }
  }

  if (musicToggleBtn) {
    musicToggleBtn.addEventListener('click', () => {
      if (!state.bgMusicEnabled) {
        state.bgMusicEnabled = true;
        state.bgMusicDucked = false;
        bgMusic.volume = 0;
        bgMusic
          .play()
          .then(() => {
            fadeAudioVolume(bgMusic, 0.45, 450);
            updateMusicButtonUI();
          })
          .catch(() => {
            state.bgMusicEnabled = false;
            musicToggleBtn.title = 'Pievieno assets/audio/fona-muzika.mp3';
            updateMusicButtonUI();
          });
      } else {
        state.bgMusicEnabled = false;
        state.bgMusicDucked = false;
        fadeAudioVolume(bgMusic, 0, 260, () => {
          bgMusic.pause();
          updateMusicButtonUI();
        });
      }
    });
  }

  videos.forEach((video) => {
    video.addEventListener('play', () => {
      pauseBgMusicForMedia();
      if (!ipodAudio.paused) ipodAudio.pause();
      videos.forEach((other) => {
        if (other !== video && !other.paused) other.pause();
      });
    });
    video.addEventListener('pause', resumeBgMusicIfIdle);
    video.addEventListener('ended', resumeBgMusicIfIdle);
  });

  /* ------------------------------------------------------------------------
     6. INTERAKTĪVAIS iPod INTERVIJU ATSKAŅOTĀJS
     ------------------------------------------------------------------------ */
  const ipodMenuView = document.getElementById('ipod-menu-view');
  const ipodNowPlaying = document.getElementById('ipod-now-playing');
  const ipodTrackList = document.getElementById('ipod-track-list');
  const ipodPlayIndicator = document.getElementById('ipod-play-indicator');
  const ipodEq = document.getElementById('ipod-eq');
  const ipodNpIndex = document.getElementById('ipod-np-index');
  const ipodNpTitle = document.getElementById('ipod-np-title');
  const ipodNpSub = document.getElementById('ipod-np-sub');
  const ipodProgressTrack = document.getElementById('ipod-progress-track');
  const ipodProgressFill = document.getElementById('ipod-progress-fill');
  const ipodTimeCurrent = document.getElementById('ipod-time-current');
  const ipodTimeDuration = document.getElementById('ipod-time-duration');
  const ipodErrorNote = document.getElementById('ipod-error-note');

  const ipodState = { view: 'menu', selectedIndex: 0, loadedIndex: -1 };

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    return `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
  }

  function renderIpodMenu() {
    ipodTrackList.innerHTML = '';
    INTERVIEWS.forEach((track, idx) => {
      const li = document.createElement('li');
      li.className = 'ipod-list-item';
      if (idx === ipodState.selectedIndex) li.classList.add('is-selected');
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', String(idx === ipodState.selectedIndex));
      li.innerHTML = `<span>${track.title}</span><span>›</span>`;
      li.addEventListener('click', (e) => {
        e.stopPropagation();
        ipodState.selectedIndex = idx;
        renderIpodMenu();
        playIpodTrack(idx);
      });
      ipodTrackList.appendChild(li);
    });
  }

  function setIpodView(view) {
    ipodState.view = view;
    ipodMenuView.classList.toggle('is-active', view === 'menu');
    ipodNowPlaying.classList.toggle('is-active', view === 'playing');
  }

  function updateIpodPlaybackUI() {
    const isPlaying = !ipodAudio.paused && !ipodAudio.ended;
    ipodPlayIndicator.textContent = isPlaying ? '▶' : '❚❚';
    ipodEq.classList.toggle('is-playing', isPlaying);
  }

  function playIpodTrack(index) {
    const track = INTERVIEWS[index];
    if (!track) return;

    ipodState.selectedIndex = index;
    setIpodView('playing');
    ipodErrorNote.hidden = true;
    ipodNpIndex.textContent = `${index + 1} / ${INTERVIEWS.length}`;
    ipodNpTitle.textContent = track.title;
    ipodNpSub.textContent = track.subtitle;

    if (ipodState.loadedIndex !== index) {
      ipodState.loadedIndex = index;
      ipodAudio.src = track.src;
      ipodAudio.load();
      ipodProgressFill.style.width = '0%';
      ipodTimeCurrent.textContent = '0:00';
      ipodTimeDuration.textContent = '0:00';
    }

    pauseBgMusicForMedia();
    videos.forEach((v) => {
      if (!v.paused) v.pause();
    });

    ipodAudio
      .play()
      .then(updateIpodPlaybackUI)
      .catch(() => {
        ipodErrorNote.textContent = `Pievieno: ${track.src}`;
        ipodErrorNote.hidden = false;
        updateIpodPlaybackUI();
        resumeBgMusicIfIdle();
      });
  }

  function toggleIpodPlayPause() {
    if (ipodState.view === 'menu' || ipodAudio.paused) {
      playIpodTrack(ipodState.selectedIndex);
    } else {
      ipodAudio.pause();
      updateIpodPlaybackUI();
      resumeBgMusicIfIdle();
    }
  }

  document.querySelectorAll('[data-ipod-action]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const action = btn.dataset.ipodAction;
      if (action === 'menu') {
        setIpodView('menu');
        renderIpodMenu();
      } else if (action === 'prev') {
        ipodState.selectedIndex = (ipodState.selectedIndex - 1 + INTERVIEWS.length) % INTERVIEWS.length;
        ipodState.view === 'menu' ? renderIpodMenu() : playIpodTrack(ipodState.selectedIndex);
      } else if (action === 'next') {
        ipodState.selectedIndex = (ipodState.selectedIndex + 1) % INTERVIEWS.length;
        ipodState.view === 'menu' ? renderIpodMenu() : playIpodTrack(ipodState.selectedIndex);
      } else if (action === 'select') {
        ipodState.view === 'menu' ? playIpodTrack(ipodState.selectedIndex) : toggleIpodPlayPause();
      } else if (action === 'play') {
        toggleIpodPlayPause();
      }
    });
  });

  ipodAudio.addEventListener('timeupdate', () => {
    const dur = ipodAudio.duration || 0;
    const cur = ipodAudio.currentTime || 0;
    const pct = dur > 0 ? (cur / dur) * 100 : 0;
    ipodProgressFill.style.width = `${pct}%`;
    ipodProgressTrack.setAttribute('aria-valuenow', String(Math.round(pct)));
    ipodTimeCurrent.textContent = formatTime(cur);
    ipodTimeDuration.textContent = formatTime(dur);
  });

  ipodAudio.addEventListener('loadedmetadata', () => {
    ipodTimeDuration.textContent = formatTime(ipodAudio.duration);
    ipodErrorNote.hidden = true;
  });

  ipodAudio.addEventListener('error', () => {
    const track = INTERVIEWS[ipodState.selectedIndex];
    if (track && ipodState.view === 'playing') {
      ipodErrorNote.textContent = `Fails nav atrasts: ${track.src}`;
      ipodErrorNote.hidden = false;
    }
    updateIpodPlaybackUI();
    resumeBgMusicIfIdle();
  });

  ipodAudio.addEventListener('pause', () => {
    updateIpodPlaybackUI();
    resumeBgMusicIfIdle();
  });

  ipodAudio.addEventListener('ended', () => {
    updateIpodPlaybackUI();
    resumeBgMusicIfIdle();
  });

  ipodProgressTrack.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!ipodAudio.duration) return;
    const rect = ipodProgressTrack.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    ipodAudio.currentTime = ratio * ipodAudio.duration;
  });

  /* ------------------------------------------------------------------------
     7. PILNEKRĀNA FOTO APSKATE (LIGHTBOX)
     ------------------------------------------------------------------------ */
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxClose = document.getElementById('lightbox-close');
  const lightboxPrev = document.getElementById('lightbox-prev');
  const lightboxNext = document.getElementById('lightbox-next');

  const photoFrames = Array.from(stage.querySelectorAll('.panel:not([data-is-clone]) .photo-frame'));
  let activeLightboxIndex = 0;

  function openLightbox(index) {
    const frame = photoFrames[index];
    if (!frame) return;
    activeLightboxIndex = index;
    const src = frame.dataset.lightboxSrc || '';
    const caption = frame.dataset.lightboxCaption || '';

    lightboxImg.src = src;
    lightboxImg.alt = caption || 'Skapis fotogrāfija';
    lightboxCaption.textContent = frame.classList.contains('is-placeholder')
      ? `${caption} (Pievieno failu: ${src})`
      : caption;
    lightbox.hidden = false;
  }

  function closeLightbox() {
    lightbox.hidden = true;
    lightboxImg.removeAttribute('src');
  }

  function navigateLightbox(step) {
    openLightbox((activeLightboxIndex + step + photoFrames.length) % photoFrames.length);
  }

  photoFrames.forEach((frame, index) => {
    frame.addEventListener('click', (e) => {
      if (state.dragMoved) return;
      e.stopPropagation();
      openLightbox(index);
    });
  });

  lightboxClose.addEventListener('click', closeLightbox);
  lightboxPrev.addEventListener('click', () => navigateLightbox(-1));
  lightboxNext.addEventListener('click', () => navigateLightbox(1));
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  /* ------------------------------------------------------------------------
     8. SCREENSHOT (dev rīks) — visa lente vienā PNG, "skapis" tieši vidū
        Paneļi 0..8 = Clone 4R, 4L, 3L, 2L, [1], 2R, FOTO10, 3R, 4R
     ------------------------------------------------------------------------ */
  const shotBtn = document.getElementById('shot-btn');
  const SHOT_PANELS = 9;

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = () => reject(new Error(`Neizdevās ielādēt ${src}`));
      document.head.appendChild(s);
    });
  }

  async function takeScreenshot() {
    shotBtn.disabled = true;
    shotBtn.textContent = 'RENDERING...';
    try {
      if (!window.html2canvas) {
        await loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
      }

      const imgs = Array.from(stage.querySelectorAll('img'));
      imgs.forEach((img) => { img.loading = 'eager'; });
      await Promise.all(
        imgs.map((img) => img.complete ? null : new Promise((done) => {
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
        }))
      );

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const scale = Math.min(window.devicePixelRatio || 1, 16000 / (vw * SHOT_PANELS));

      const canvas = await window.html2canvas(stage, {
        x: 0,
        y: 0,
        width: vw * SHOT_PANELS,
        height: vh,
        scale,
        useCORS: true,
        logging: false,
        backgroundColor: '#00f01c',
        onclone: (doc) => {
          doc.getElementById('stage').style.transform = 'none';
          [doc.documentElement, doc.body, doc.getElementById('viewport')].forEach((el) => {
            el.style.overflow = 'visible';
          });
          doc.querySelectorAll('img').forEach((img) => { img.loading = 'eager'; });
          doc.body.classList.remove('is-editing');
        },
      });

      canvas.toBlob((blob) => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `skapis-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      }, 'image/png');
    } catch (err) {
      console.error(err);
      shotBtn.textContent = 'ERROR (console)';
      shotBtn.disabled = false;
      return;
    }
    shotBtn.textContent = 'SCREENSHOT';
    shotBtn.disabled = false;
  }

  shotBtn.addEventListener('click', takeScreenshot);

  /* ------------------------------------------------------------------------
     9. IZKĀRTOJUMA REDAKTORS — velc elementus, velc sarkano stūri mērogam.
        Pozīcijas glabājas localStorage; COPY nokopē JSON, ko ieliec DEFAULT_LAYOUT.
     ------------------------------------------------------------------------ */
  const MOVABLE = '.media-frame, .multi-slot, .text-block, .short-caption, .ipod-stage';
  const LAYOUT_KEY = 'skapis-layout-v4';
  const DEFAULT_LAYOUT = {
    '3L:0': { x: -0.0024, y: -0.0099, s: 1 },
    '2L:0': { x: -0.025, y: 0.1495, s: 1.707 },
    '2L:1': { x: 0.1231, y: 0.0098, s: 1 },
    '2L:2': { x: 0.3961, y: 0.0031, s: 1.189 },
    '2L:3': { x: 0.0582, y: -0.1843, s: 1.02 },
    '2L:4': { x: -0.0948, y: 0.1103, s: 0.844 },
    '2L:5': { x: 0.2838, y: -0.0188, s: 0.959 },
    '2L:6': { x: 0.403, y: 0.034, s: 1.29 },
    '2R:0': { x: -0.0686, y: -0.0083, s: 1 },
    '2R:1': { x: -0.0345, y: -0.0061, s: 1 },
    '2R:2': { x: -0.1249, y: 0.4622, s: 1 },
    '2R:3': { x: -0.1439, y: -0.0211, s: 1 },
    '2R:4': { x: 0.0434, y: -0.0454, s: 1 },
    'FOTO10:0': { x: -0.1243, y: -0.0174, s: 1 },
    '3R:0': { x: -0.1483, y: 0.071, s: 1.125 },
    '3R:1': { x: -0.1207, y: 0.0711, s: 1.125 },
    '3R:2': { x: -0.1451, y: 0.1971, s: 1.146 },
    '3R:3': { x: -0.1124, y: 0.1972, s: 1.141 },
    '3R:4': { x: 0.5409, y: -0.1187, s: 1.153 },
    '3R:5': { x: 0.2212, y: -0.5597, s: 1.127 },
    '3R:6': { x: 0.263, y: 0.2697, s: 1 },
    '3R:7': { x: 0.2618, y: 0.0619, s: 1 },
    '3R:8': { x: 0.2618, y: -0.1488, s: 1 },
    '4R:0': { x: 0.4898, y: -0.1367, s: 1 },
    '4R:1': { x: 0.4894, y: -0.0029, s: 1 },
    '4R:2': { x: 0.4898, y: 0.1284, s: 1 },
    '4R:3': { x: -0.2781, y: -0.0001, s: 0.681 },
  };

  function cloneLayout(src) {
    return Object.fromEntries(Object.entries(src).map(([k, v]) => [k, { ...v }]));
  }

  let layout = cloneLayout(DEFAULT_LAYOUT);
  try {
    localStorage.removeItem('skapis-layout-v1');
    localStorage.removeItem('skapis-layout-v2');
    localStorage.removeItem('skapis-layout-v3');
    const saved = JSON.parse(localStorage.getItem(LAYOUT_KEY) || '{}');
    Object.entries(saved).forEach(([k, v]) => {
      layout[k] = { ...v };
    });
  } catch (err) { /* nav pieejams */ }

  stage.querySelectorAll('.panel').forEach((panel) => {
    panel.querySelectorAll(MOVABLE).forEach((el, i) => {
      el.dataset.mid = `${panel.dataset.panel}:${i}`;
    });
  });

  function applyItem(mid) {
    const v = layout[mid] || {};
    stage.querySelectorAll(`[data-mid="${mid}"]`).forEach((el) => {
      el.style.setProperty('--mx', v.x || 0);
      el.style.setProperty('--my', v.y || 0);
      el.style.setProperty('--ms', v.s || 1);
    });
  }

  function saveLayout() {
    try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout)); } catch (err) { /* nav pieejams */ }
  }

  Object.keys(layout).forEach(applyItem);

  const editBtn = document.getElementById('edit-btn');
  const copyBtn = document.getElementById('copy-btn');
  const resetBtn = document.getElementById('reset-btn');
  const handle = document.createElement('i');
  handle.className = 'edit-handle';
  let editing = false;
  let selected = null;
  let op = null;

  function select(el) {
    if (selected) selected.classList.remove('is-selected');
    handle.remove();
    selected = el;
    if (el) {
      el.classList.add('is-selected');
      el.appendChild(handle);
    }
  }

  function setEditing(on) {
    editing = on;
    document.body.classList.toggle('is-editing', on);
    editBtn.textContent = on ? 'EDIT: ON' : 'EDIT';
    if (!on) select(null);
  }

  stage.addEventListener('pointerdown', (e) => {
    if (!editing) return;
    const resize = e.target === handle;
    const el = resize ? selected : e.target.closest(MOVABLE);
    if (!el || !el.dataset.mid) return;
    e.preventDefault();
    e.stopPropagation();
    select(el);
    const cur = layout[el.dataset.mid] || { x: 0, y: 0, s: 1 };
    const r = el.getBoundingClientRect();
    op = {
      el, resize, sx: e.clientX, sy: e.clientY, x: cur.x || 0, y: cur.y || 0, s: cur.s || 1,
      cx: r.left + r.width / 2, cy: r.top + r.height / 2,
    };
    op.d0 = Math.hypot(e.clientX - op.cx, e.clientY - op.cy) || 1;
    el.classList.add('is-moving');
  }, true);

  // rediģēšanas laikā klikšķi (lightbox, iPod pogas) nedarbojas
  stage.addEventListener('click', (e) => {
    if (editing && e.target.closest(`${MOVABLE}, .edit-handle`)) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  window.addEventListener('pointermove', (e) => {
    if (!op) return;
    const mid = op.el.dataset.mid;
    const cur = layout[mid] || (layout[mid] = { x: 0, y: 0, s: 1 });
    if (op.resize) {
      const d = Math.hypot(e.clientX - op.cx, e.clientY - op.cy);
      cur.s = Math.min(6, Math.max(0.15, +((op.s * d) / op.d0).toFixed(3)));
    } else {
      cur.x = +(op.x + (e.clientX - op.sx) / window.innerWidth).toFixed(4);
      cur.y = +(op.y + (e.clientY - op.sy) / window.innerHeight).toFixed(4);
    }
    applyItem(mid);
  });

  function endEdit() {
    if (!op) return;
    op.el.classList.remove('is-moving');
    op = null;
    saveLayout();
  }
  window.addEventListener('pointerup', endEdit);
  window.addEventListener('pointercancel', endEdit);

  editBtn.addEventListener('click', () => setEditing(!editing));

  copyBtn.addEventListener('click', () => {
    const json = JSON.stringify(layout, null, 1);
    const done = () => {
      copyBtn.textContent = 'COPIED';
      setTimeout(() => { copyBtn.textContent = 'COPY'; }, 1200);
    };
    if (navigator.clipboard) navigator.clipboard.writeText(json).then(done, () => window.prompt('Kopē:', json));
    else window.prompt('Kopē:', json);
  });

  resetBtn.addEventListener('click', () => {
    if (!window.confirm('Atiestatīt visu izkārtojumu?')) return;
    const old = Object.keys(layout);
    layout = cloneLayout(DEFAULT_LAYOUT);
    try { localStorage.removeItem(LAYOUT_KEY); } catch (err) { /* nav pieejams */ }
    old.concat(Object.keys(layout)).forEach(applyItem);
  });

  /* ------------------------------------------------------------------------
     10. DINAMISKĀ FOTO MAIŅA (foto-01..foto-41)
         - Parastie rāmji: nejauša secība bez atkārtojumiem, mainās ~ik 5s (nesinhroni)
         - FOTO 10 rāmis: tikai foto-04, foto-13, foto-36 ik pēc 4s
     ------------------------------------------------------------------------ */
  const PHOTO_COUNT = 41;
  const FRAME10_PHOTOS = [4, 13, 36];
  const REGULAR_PHOTOS = Array.from({ length: PHOTO_COUNT }, (_, i) => i + 1)
    .filter((n) => !FRAME10_PHOTOS.includes(n));
  const FRAME10_INTERVAL_MS = 4000;
  const REGULAR_INTERVAL_MS = 5000;

  function probeImage(url) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
      img.src = url;
    });
  }

  async function detectPhotoSource() {
    const dirs = ['assets/photos', 'photos'];
    const exts = ['avif', 'webp', 'jpg', 'jpeg', 'png'];
    for (const dir of dirs) {
      const results = await Promise.all(
        exts.map(async (ext) => ({ dir, ext, ok: await probeImage(`${dir}/foto-01.${ext}`) }))
      );
      const match = results.find((r) => r.ok);
      if (match) return match;
    }
    return { dir: 'assets/photos', ext: 'avif' };
  }

  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function setFrameImageImmediate(frame, url) {
    const img = frame.querySelector('.media-slot > img');
    if (!img) return;
    img.loading = 'eager';
    img.style.transition = 'opacity 0.35s ease';
    img.src = url;
    frame.dataset.lightboxSrc = url;
    if (img.complete && img.naturalWidth > 0) {
      frame.classList.remove('is-placeholder');
    }
  }

  function swapFramePhoto(frame, url) {
    const img = frame.querySelector('.media-slot > img');
    if (!img) return;
    const preload = new Image();
    preload.onload = () => {
      img.style.opacity = '0';
      setTimeout(() => {
        img.src = url;
        frame.dataset.lightboxSrc = url;
        frame.classList.remove('is-placeholder');
        requestAnimationFrame(() => {
          img.style.opacity = '';
        });
      }, 220);
    };
    preload.src = url;
  }

  async function startPhotoRotation() {
    const { dir, ext } = await detectPhotoSource();
    const toUrl = (n) => `${dir}/foto-${String(n).padStart(2, '0')}.${ext}`;

    const frame10 = photoFrames.find((f) => f.classList.contains('frame-foto10-hero'));
    const regularFrames = photoFrames.filter((f) => f !== frame10);

    // 1. Parastie 16 rāmji: sākuma attēli bez dublikātiem
    const activeRegular = new Map();
    const initialPool = shuffle(REGULAR_PHOTOS);
    regularFrames.forEach((frame, idx) => {
      const num = initialPool[idx % initialPool.length];
      activeRegular.set(frame, num);
      setFrameImageImmediate(frame, toUrl(num));
    });

    // Katram rāmim savs nesinhronizēts taimeris (~5s ar nelielu nejaušu nobīdi)
    regularFrames.forEach((frame) => {
      const scheduleNext = (delay) => {
        setTimeout(() => {
          if (!document.hidden && !editing && lightbox.hidden) {
            const inUse = new Set(activeRegular.values());
            const available = REGULAR_PHOTOS.filter((n) => !inUse.has(n));
            if (available.length > 0) {
              const nextNum = available[Math.floor(Math.random() * available.length)];
              activeRegular.set(frame, nextNum);
              swapFramePhoto(frame, toUrl(nextNum));
            }
          }
          const jitter = (Math.random() - 0.5) * 1000;
          scheduleNext(REGULAR_INTERVAL_MS + jitter);
        }, delay);
      };

      const firstDelay = 800 + Math.random() * (REGULAR_INTERVAL_MS - 800);
      scheduleNext(firstDelay);
    });

    // 2. FOTO 10 rāmis: tikai foto-04, foto-13, foto-36 ik pēc 4 sekundēm
    if (frame10) {
      let f10Idx = 0;
      setFrameImageImmediate(frame10, toUrl(FRAME10_PHOTOS[f10Idx]));
      setInterval(() => {
        if (document.hidden || editing || !lightbox.hidden) return;
        f10Idx = (f10Idx + 1) % FRAME10_PHOTOS.length;
        swapFramePhoto(frame10, toUrl(FRAME10_PHOTOS[f10Idx]));
      }, FRAME10_INTERVAL_MS);
    }
  }

  /* ------------------------------------------------------------------------
     INICIALIZĀCIJA
     ------------------------------------------------------------------------ */
  function fitAperture(png, host) {
    try {
      const W = 400;
      const H = Math.round((W * png.naturalHeight) / png.naturalWidth);
      const cv = document.createElement('canvas');
      cv.width = W;
      cv.height = H;
      const ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(png, 0, 0, W, H);
      const a = ctx.getImageData(0, 0, W, H).data;
      const alpha = (x, y) => a[(y * W + x) * 4 + 3];

      let bx0 = W, bx1 = -1, by0 = H, by1 = -1;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          if (alpha(x, y) >= 64) {
            if (x < bx0) bx0 = x;
            if (x > bx1) bx1 = x;
            if (y < by0) by0 = y;
            if (y > by1) by1 = y;
          }
        }
      }
      if (bx1 < 0 || alpha(W >> 1, H >> 1) >= 128) return;

      const seen = new Uint8Array(W * H);
      const stack = [(H >> 1) * W + (W >> 1)];
      seen[stack[0]] = 1;
      let x0 = W, x1 = 0, y0 = H, y1 = 0;
      while (stack.length) {
        const i = stack.pop();
        const x = i % W;
        const y = (i / W) | 0;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) return;
          const k = ny * W + nx;
          if (!seen[k] && alpha(nx, ny) < 128) { seen[k] = 1; stack.push(k); }
        });
      }
      if (x0 <= bx0 || y0 <= by0 || x1 >= bx1 || y1 >= by1) return;

      const bw = bx1 - bx0 + 1;
      const bh = by1 - by0 + 1;
      const pad = 1;
      const pct = (v) => `${v.toFixed(3)}%`;
      const set = (k, v) => host.style.setProperty(k, v);
      set('--ar', (bw / bh).toFixed(4));
      set('--png-w', pct((W / bw) * 100));
      set('--png-h', pct((H / bh) * 100));
      set('--png-x', pct((-bx0 / bw) * 100));
      set('--png-y', pct((-by0 / bh) * 100));
      set('--in-t', pct(Math.max(0, ((y0 - by0) / bh) * 100 - pad)));
      set('--in-b', pct(Math.max(0, ((by1 - y1) / bh) * 100 - pad)));
      set('--in-l', pct(Math.max(0, ((x0 - bx0) / bw) * 100 - pad)));
      set('--in-r', pct(Math.max(0, ((bx1 - x1) / bw) * 100 - pad)));
    } catch (err) {
      /* canvas aizsargāts — paliek CSS vērtības */
    }
  }

  function setupFrameRatios() {
    stage.querySelectorAll('.frame-png').forEach((png) => {
      const host = png.closest('.media-frame, .multi-slot');
      const apply = () => {
        if (!png.naturalWidth) return;
        host.style.setProperty('--ar', (png.naturalWidth / png.naturalHeight).toFixed(4));
        fitAperture(png, host);
      };
      png.addEventListener('load', apply);
      if (png.complete) apply();
    });
  }

  viewport.addEventListener('scroll', () => {
    viewport.scrollLeft = 0;
    viewport.scrollTop = 0;
  });

  setupFrameRatios();
  setupMediaPlaceholders();
  startPhotoRotation();
  renderIpodMenu();
  updateMusicButtonUI();
  requestAnimationFrame(renderLoop);
})();