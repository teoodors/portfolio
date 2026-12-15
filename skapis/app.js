/* ==========================================================================
   SKAPIS — VIENOTS HORIZONTĀLAIS BEZGALĪGAIS AUDEKLS (4L ↔ 4R) + CLOUDINARY
   ========================================================================== */

(() => {
  'use strict';

  const CLOUD_IMG = 'https://res.cloudinary.com/dtyw9u8vv/image/upload';
  const CLOUD_VIDEO = 'https://res.cloudinary.com/dtyw9u8vv/video/upload';

  const INTERVIEWS = [
    {
      title: 'Intervija 1',
      subtitle: 'Skapis — audio saruna 01',
      src: `${CLOUD_VIDEO}/intervija-1.mp3`,
      fallbackSrc: `${CLOUD_VIDEO}/skapis/assets/audio/intervija-1.mp3`,
    },
    {
      title: 'Intervija 2',
      subtitle: 'Skapis — audio saruna 02',
      src: `${CLOUD_VIDEO}/intervija-2.mp3`,
      fallbackSrc: `${CLOUD_VIDEO}/skapis/assets/audio/intervija-2.mp3`,
    },
    {
      title: 'Intervija 3',
      subtitle: 'Skapis — audio saruna 03',
      src: `${CLOUD_VIDEO}/intervija-3.mp3`,
      fallbackSrc: `${CLOUD_VIDEO}/skapis/assets/audio/intervija-3.mp3`,
    },
  ];

  const viewport = document.getElementById('viewport');
  const stage = document.getElementById('stage');

  const bgMusic = document.getElementById('bg-music');
  const musicToggleBtn = document.getElementById('music-toggle-btn');
  const themeToggleBtn = document.getElementById('theme-toggle-btn');
  const ipodAudio = document.getElementById('ipod-audio');

  /* ------------------------------------------------------------------------
     0. TUMŠAIS / GAIŠAIS REŽĪMS
     ------------------------------------------------------------------------ */
  const THEME_KEY = 'skapis-theme';

  function applyTheme(isDark) {
    document.documentElement.classList.toggle('theme-dark', isDark);
    if (themeToggleBtn) {
      themeToggleBtn.setAttribute('aria-pressed', String(isDark));
      themeToggleBtn.title = isDark ? 'Gaišais režīms' : 'Tumšais režīms';
      themeToggleBtn.setAttribute('aria-label', isDark ? 'Gaišais režīms' : 'Tumšais režīms');
    }
    try {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch (err) { /* nav pieejams */ }
  }

  try {
    applyTheme(localStorage.getItem(THEME_KEY) === 'dark');
  } catch (err) {
    applyTheme(false);
  }

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      applyTheme(!document.documentElement.classList.contains('theme-dark'));
    });
  }

  /* ------------------------------------------------------------------------
     1. 360° BEZPĀREJAS APLIS (4L ↔ 4R) — 2 KOPIJAS KATRĀ GALĀ ULTRA-WIDE EKRĀNIEM
        0: Clone 3R | 1: Clone 4R | 2: 4L | 3: 3L | 4: 2L | [5: 1] | 6: 2R | 7: FOTO10 | 8: 3R | 9: 4R | 10: Clone 4L | 11: Clone 3L
     ------------------------------------------------------------------------ */
  const PANEL_W = 1920;
  const PANEL_H = 1080;
  const LOOP_SPAN = 8;
  const CENTER_INDEX = 5;
  const WRAP_LEFT = 1.4;
  const WRAP_RIGHT = 9.6;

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
    const p3l = stage.querySelector('[data-panel="3L"]');
    const p3r = stage.querySelector('[data-panel="3R"]');
    const p4r = stage.querySelector('[data-panel="4R"]');
    stage.prepend(sanitizeClone(p4r.cloneNode(true)));
    stage.prepend(sanitizeClone(p3r.cloneNode(true)));
    stage.append(sanitizeClone(p4l.cloneNode(true)));
    stage.append(sanitizeClone(p3l.cloneNode(true)));
  }

  buildSeamlessLoopClones();

  const videos = Array.from(stage.querySelectorAll('.panel:not([data-is-clone]) .story-video'));

  /* Automātiska rezerves ceļa pārslēgšana (ja Cloudinary failam public_id satur skapis/assets/...) */
  function setupCloudinaryFallbacks() {
    document.querySelectorAll('img[data-fallback], video[data-fallback], audio[data-fallback]').forEach((el) => {
      const tryFallback = () => {
        if (el.dataset.fallbackTried) return;
        el.dataset.fallbackTried = '1';
        el.src = el.dataset.fallback;
        if (el.tagName === 'VIDEO' || el.tagName === 'AUDIO') {
          el.load();
          if (el.autoplay) {
            el.play().catch(() => {});
          }
          if (el === bgMusic && state.bgMusicEnabled) {
            bgMusic.play().then(updateMusicButtonUI).catch(() => {});
          }
        }
      };

      el.addEventListener('error', tryFallback);
      if (el.tagName === 'IMG' && el.complete && el.naturalWidth === 0) {
        tryFallback();
      }
    });
  }

  /* ------------------------------------------------------------------------
     2. FIKSĒTAIS IZKĀRTOJUMS (VIENOTS VISĀS IERĪCĒS)
     ------------------------------------------------------------------------ */
  const MOVABLE = '.media-frame, .multi-slot, .text-block, .short-caption, .ipod-stage';
  const DEFAULT_LAYOUT = {
    '2L:0': { x: 0.0627, y: 0.3655, s: 1.707 },
    '2L:1': { x: 0.2186, y: 0.4908, s: 1 },
    '2L:2': { x: 0.1275, y: -0.0158, s: 1.189 },
    '2L:3': { x: -0.3774, y: -0.0581, s: 0.844 },
    '2L:4': { x: 0.9407, y: -0.4652, s: 0.959 },
    '2L:5': { x: 0.5409, y: -0.0438, s: 1.29 },
    '2R:0': { x: -0.0248, y: 0.0589, s: 1 },
    '2R:1': { x: -0.1983, y: 0.5007, s: 1 },
    '2R:2': { x: -0.138, y: 0.3707, s: 1 },
    '2R:3': { x: 0.3962, y: -0.5007, s: 1 },
    '2R:4': { x: -0.3807, y: -0.013, s: 1 },
    'FOTO10:0': { x: -0.1243, y: -0.0174, s: 1 },
    '4R:0': { x: 0, y: 0, s: 0.88 },
  };

  stage.querySelectorAll('.panel').forEach((panel) => {
    panel.querySelectorAll(MOVABLE).forEach((el, i) => {
      el.dataset.mid = `${panel.dataset.panel}:${i}`;
    });
  });

  Object.entries(DEFAULT_LAYOUT).forEach(([mid, v]) => {
    stage.querySelectorAll(`[data-mid="${mid}"]`).forEach((el) => {
      el.style.setProperty('--mx', v.x || 0);
      el.style.setProperty('--my', v.y || 0);
      el.style.setProperty('--ms', v.s || 1);
    });
  });

  /* ------------------------------------------------------------------------
     3. VIETTURU (PLACEHOLDER) PĀRVALDĪBA + VIDEO PLAY/PAUSE & PILNEKRĀNS
     ------------------------------------------------------------------------ */
  function setupMediaPlaceholders() {
    stage.querySelectorAll('.photo-frame').forEach((frame) => {
      const img = frame.querySelector('.media-slot > img, img:not(.frame-png)');
      if (!img) return;
      const mark = () => frame.classList.add('is-placeholder');
      const clear = () => frame.classList.remove('is-placeholder');

      img.addEventListener('error', mark);
      img.addEventListener('load', clear);

      if (!img.getAttribute('src')) {
        mark();
      } else if (img.complete && img.naturalWidth === 0) {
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

  function setupVideoControls() {
    stage.querySelectorAll('.panel:not([data-is-clone]) .video-frame').forEach((frame) => {
      if (frame.classList.contains('frame-camcorder')) return;
      const video = frame.querySelector('video');
      const playBtn = frame.querySelector('.video-play-btn');
      const fsBtn = frame.querySelector('.video-fs-btn');
      if (!video) return;

      const togglePlay = (e) => {
        e.stopPropagation();
        if (video.paused || video.ended) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      };

      const syncPlayState = () => {
        const playing = !video.paused && !video.ended;
        frame.classList.toggle('is-playing', playing);
      };

      video.addEventListener('click', togglePlay);
      if (playBtn) playBtn.addEventListener('click', togglePlay);

      video.addEventListener('play', syncPlayState);
      video.addEventListener('pause', syncPlayState);
      video.addEventListener('ended', syncPlayState);

      if (fsBtn) {
        fsBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (video.hasAttribute('data-no-fullscreen')) return;

          if (video.requestFullscreen) {
            video.requestFullscreen().catch(() => {});
          } else if (video.webkitRequestFullscreen) {
            video.webkitRequestFullscreen();
          } else if (video.webkitEnterFullscreen) {
            video.webkitEnterFullscreen();
          }
        });
      }
    });

    document.addEventListener('fullscreenchange', () => {
      const fsEl = document.fullscreenElement;
      if (fsEl && fsEl.hasAttribute && fsEl.hasAttribute('data-no-fullscreen')) {
        document.exitFullscreen().catch(() => {});
      }
    });

    /* Automātiskā cikla video (camcorder + tā klons) */
    stage.querySelectorAll('.ambient-video').forEach((video) => {
      video.muted = true;
      video.loop = true;
      video.play().catch(() => {});
    });
  }

  /* ------------------------------------------------------------------------
     4. STĀVOKLIS UN VIENMĒRĪGĀ 1920×1080 MĒROGOJAMĀ RENDERĒŠANA
     ------------------------------------------------------------------------ */
  const state = {
    currentPos: CENTER_INDEX,
    targetPos: CENTER_INDEX,
    stageScale: 1,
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
    const vh = window.innerHeight;
    const scale = Math.min(vw / PANEL_W, vh / PANEL_H);
    state.stageScale = scale;

    const scaledW = PANEL_W * scale;
    const scaledH = PANEL_H * scale;
    const offsetX = (vw - scaledW) / 2 - state.currentPos * scaledW;
    const offsetY = (vh - scaledH) / 2;

    stage.style.transform = `translate3d(${offsetX}px, ${offsetY}px, 0) scale(${scale})`;

    requestAnimationFrame(renderLoop);
  }

  /* ------------------------------------------------------------------------
     5. NAVIGĀCIJA: TASTATŪRA, RULLĪTIS, VILKŠANA / SWIPE
     ------------------------------------------------------------------------ */
  function stepBy(delta) {
    const base =
      delta > 0
        ? Math.floor(state.targetPos + 0.05) + 1
        : Math.ceil(state.targetPos - 0.05) - 1;
    state.targetPos = base;
  }

  window.addEventListener('keydown', (e) => {
    if (!lightbox.hidden) {
      if (e.key === 'Escape') closeLightbox();
      if (lightboxGridView.hidden) {
        if (e.key === 'ArrowLeft') navigateLightbox(-1);
        if (e.key === 'ArrowRight') navigateLightbox(1);
      }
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
      target.closest('button, video, audio, input, [data-no-drag], .ipod-device, .top-controls')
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
    state.targetPos = state.dragStartPos - dx / (PANEL_W * state.stageScale);
  });

  function endDrag() {
    if (!state.isDragging) return;
    state.isDragging = false;
    viewport.classList.remove('is-dragging');
  }

  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  /* ------------------------------------------------------------------------
     6. FONA MŪZIKA UN GUDRĀ AUDIO PĀRVALDĪBA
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
    musicToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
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
            musicToggleBtn.title = 'Neizdevās ielādēt fona mūziku';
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
     7. INTERAKTĪVAIS iPod INTERVIJU ATSKAŅOTĀJS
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

  const ipodState = { view: 'menu', selectedIndex: 0, loadedIndex: -1, triedFallback: false };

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
      ipodState.triedFallback = false;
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
    if (track && track.fallbackSrc && !ipodState.triedFallback) {
      ipodState.triedFallback = true;
      ipodAudio.src = track.fallbackSrc;
      ipodAudio.load();
      if (ipodState.view === 'playing') {
        ipodAudio.play().then(updateIpodPlaybackUI).catch(() => {});
      }
      return;
    }
    if (track && ipodState.view === 'playing') {
      ipodErrorNote.textContent = 'Audio fails nav atrasts';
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
     8. PILNEKRĀNA FOTO APSKATE (LIGHTBOX + ALL PHOTOS REŽĢIS)
     ------------------------------------------------------------------------ */
  const lightbox = document.getElementById('lightbox');
  const lightboxSingleStage = document.getElementById('lightbox-single-stage');
  const lightboxSingleTitle = document.getElementById('lightbox-single-title');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxGridTitle = document.getElementById('lightbox-grid-title');
  const lightboxClose = document.getElementById('lightbox-close');
  const lightboxPrev = document.getElementById('lightbox-prev');
  const lightboxNext = document.getElementById('lightbox-next');
  const lightboxGridBtn = document.getElementById('lightbox-grid-btn');
  const lightboxGridView = document.getElementById('lightbox-grid-view');
  const lightboxGrid = document.getElementById('lightbox-grid');

  const photoFrames = Array.from(stage.querySelectorAll('.panel:not([data-is-clone]) .photo-frame'));
  let allGalleryPhotos = [];
  let activeLightboxIndex = 0;

  function filenameFromSrc(src) {
    if (!src) return 'Fotogrāfija';
    const raw = src.split('/').pop() || src;
    try {
      return decodeURIComponent(raw).replace(/\.[^.]+$/, '');
    } catch (err) {
      return raw.replace(/\.[^.]+$/, '');
    }
  }

  function buildLightboxGrid() {
    lightboxGrid.innerHTML = '';
    allGalleryPhotos.forEach((item, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lightbox-thumb';

      const img = document.createElement('img');
      img.src = item.src;
      img.alt = item.name;
      img.loading = 'lazy';

      const label = document.createElement('span');
      label.textContent = item.name;

      btn.append(img, label);
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openLightboxByIndex(idx);
      });
      lightboxGrid.appendChild(btn);
    });
  }

  function showLightboxGrid() {
    lightboxSingleStage.hidden = true;
    lightboxGridView.hidden = false;
    lightboxGridTitle.textContent = `Visas fotogrāfijas (${allGalleryPhotos.length})`;
    lightboxGridBtn.classList.add('is-active');
  }

  function openLightboxByIndex(index) {
    if (!allGalleryPhotos.length) return;
    activeLightboxIndex = (index + allGalleryPhotos.length) % allGalleryPhotos.length;
    const item = allGalleryPhotos[activeLightboxIndex];

    lightboxGridView.hidden = true;
    lightboxSingleStage.hidden = false;
    lightboxGridBtn.classList.remove('is-active');

    lightboxImg.src = item.src;
    lightboxImg.alt = item.name;
    lightboxSingleTitle.textContent = item.name;
    lightbox.hidden = false;
    document.body.classList.add('is-lightbox-open');
  }

  function openLightboxFromFrame(frame) {
    const src = frame.dataset.lightboxSrc || '';
    const idx = allGalleryPhotos.findIndex((p) => p.src === src);
    if (idx >= 0) {
      openLightboxByIndex(idx);
    } else if (src) {
      const title = frame.dataset.lightboxTitle || filenameFromSrc(src);
      lightboxGridView.hidden = true;
      lightboxSingleStage.hidden = false;
      lightboxGridBtn.classList.remove('is-active');
      lightboxImg.src = src;
      lightboxImg.alt = title;
      lightboxSingleTitle.textContent = title;
      lightbox.hidden = false;
      document.body.classList.add('is-lightbox-open');
    }
  }

  function closeLightbox() {
    lightbox.hidden = true;
    document.body.classList.remove('is-lightbox-open');
    lightboxGridBtn.classList.remove('is-active');
    lightboxImg.removeAttribute('src');
  }

  function navigateLightbox(step) {
    openLightboxByIndex(activeLightboxIndex + step);
  }

  photoFrames.forEach((frame) => {
    frame.addEventListener('click', (e) => {
      if (state.dragMoved) return;
      e.stopPropagation();
      openLightboxFromFrame(frame);
    });
  });

  lightboxGridBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (lightboxGridView.hidden) {
      showLightboxGrid();
    } else {
      openLightboxByIndex(activeLightboxIndex);
    }
  });

  lightboxClose.addEventListener('click', closeLightbox);
  lightboxPrev.addEventListener('click', (e) => {
    e.stopPropagation();
    navigateLightbox(-1);
  });
  lightboxNext.addEventListener('click', (e) => {
    e.stopPropagation();
    navigateLightbox(1);
  });
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox || e.target === lightboxSingleStage) closeLightbox();
  });

  /* ------------------------------------------------------------------------
     9. DINAMISKĀ FOTO MAIŅA (65 JPG no Cloudinary — faila nosaukums = virsraksts)
        - Tiešā, ilgā crossfade pārklāšanās (1.4s)
        - Nejaušs ilgums 2s–8s, mediāna (5s) visbiežākā (Bates n=3)
     ------------------------------------------------------------------------ */
  const PHOTO_NAMES = [
    'Aiz pults',
    'Atspīdums no griestiem',
    'Diskobumba',
    'DRAG',
    'Dūmu plīvurā',
    'Ēnas uz skatuves',
    'Gaismas akcenti',
    'Kad nepietiek ar acīm',
    'Kad sākas priekšnesums',
    'Kad zāle pilna',
    'Kadrā',
    'Kautkur starp violeto un sarkano',
    'Kustība',
    'Kustības ēna',
    'Lampa tuvplānā',
    'Mirklis starp dejām',
    'Miso Delicious',
    'Naksnīgais pagalms',
    'Nakts kulminācija',
    'Neona profils',
    'Neona stūris',
    'Noķerta starp dejām',
    'pārliecība līdz griestiem',
    'Pie bāra sienas',
    'Pie pults tumsā',
    'Pie viena galdiņa',
    'Pirmie vārdi mikrofoā',
    'Pretī gaismai',
    'Pūlī',
    'Reibonis',
    'Ritms starp dūmiem',
    'Rokas gaisā',
    'Rozā sprādziens',
    'Rozā virpulī',
    'Sarkanā krēslā',
    'Sarkanā miglā',
    'Sarkanajos staros',
    'Sarunas',
    'Simbols tumsā',
    'Skapis',
    'Skapja terase',
    'Skapja zīme',
    'Skatiens augšup',
    'Skatiens no pūļa',
    'Skatuves deja',
    'Skatuves pārsteigums',
    'Šodien šitā',
    'Šovs pilnā sparā',
    'Spilgtākais mirklis',
    'Spoguļa atspulgā',
    'Staram pa vidu',
    'Starp purpuru un sārtu',
    'Trīs pret visu zāli',
    'Tumsas klusumā',
    'Uzmanības centrā',
    'Vadot vakaru',
    'Vakara izskaņā',
    'Vakara kompānija',
    'Vakara noskaņa',
    'Vienā vilnī',
    'Zaļais neons',
    'Zaļajā gaismā',
    'Zelta staros',
    'Zem zaļā S',
  ];

  /* Ja vēlies FOTO 10 panorāmas rāmī rādīt tikai konkrētas bildes, ieraksti to nosaukumus šeit: */
  const FRAME10_PHOTOS = [];

  const PHOTO_ENCODERS = [
    (name) => encodeURIComponent(name.replace(/ /g, '_')),
    (name) => encodeURIComponent(name),
    (name) => encodeURIComponent(name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ /g, '_')),
    (name) => encodeURIComponent(name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')),
    (name) => name.replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/^_+|_+$/g, ''),
    (name) => name.replace(/[^a-zA-Z0-9._-]+/g, '_'),
  ];

  function randomDurationMs() {
    const bell = (Math.random() + Math.random() + Math.random()) / 3;
    return Math.round(2000 + bell * 6000);
  }

  function probeImage(url) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
      img.src = url;
    });
  }

  async function detectPhotoSource() {
    const dirs = [
      CLOUD_IMG,
      `${CLOUD_IMG}/skapis/assets/photos`,
      `${CLOUD_IMG}/assets/photos`,
      'assets/photos',
    ];
    const exts = ['jpg', 'jpeg', 'webp', 'avif'];
    const sampleNames = ['Dūmu plīvurā', 'Aiz pults', 'Diskobumba'];

    for (const sample of sampleNames) {
      for (const dir of dirs) {
        for (const ext of exts) {
          const results = await Promise.all(
            PHOTO_ENCODERS.map(async (encode) => ({
              dir,
              ext,
              encode,
              ok: await probeImage(`${dir}/${encode(sample)}.${ext}`),
            }))
          );
          const match = results.find((r) => r.ok);
          if (match) return match;
        }
      }
    }

    return { dir: CLOUD_IMG, ext: 'jpg', encode: PHOTO_ENCODERS[0] };
  }

  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function getMatchingFrames(frame) {
    const mid = frame.dataset.mid;
    return mid ? Array.from(stage.querySelectorAll(`[data-mid="${mid}"]`)) : [frame];
  }

  function setFrameImageImmediate(frame, photo) {
    getMatchingFrames(frame).forEach((target) => {
      const img = target.querySelector('.media-slot > img:not(.crossfade-next)');
      if (!img) return;
      img.loading = 'eager';
      img.src = photo.src;
      img.alt = photo.name;
      target.dataset.lightboxSrc = photo.src;
      target.dataset.lightboxTitle = photo.name;
      if (img.complete && img.naturalWidth > 0) {
        target.classList.remove('is-placeholder');
      }
    });
  }

  function swapSingleFrame(target, photo) {
    const slot = target.querySelector('.media-slot');
    const baseImg = slot?.querySelector('img:not(.crossfade-next)');
    if (!slot || !baseImg) return;

    slot.querySelectorAll('.crossfade-next').forEach((old) => old.remove());

    const overlay = document.createElement('img');
    overlay.className = 'crossfade-next';
    overlay.src = photo.src;
    overlay.alt = photo.name;
    slot.appendChild(overlay);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        overlay.style.opacity = '1';
      });
    });

    const finish = () => {
      baseImg.src = photo.src;
      baseImg.alt = photo.name;
      target.dataset.lightboxSrc = photo.src;
      target.dataset.lightboxTitle = photo.name;
      target.classList.remove('is-placeholder');
      overlay.remove();
    };

    overlay.addEventListener('transitionend', finish, { once: true });
    setTimeout(() => {
      if (overlay.isConnected) finish();
    }, 1600);
  }

  function swapFramePhoto(frame, photo) {
    const preload = new Image();
    preload.onload = () => {
      getMatchingFrames(frame).forEach((target) => swapSingleFrame(target, photo));
    };
    preload.src = photo.src;
  }

  async function startPhotoRotation() {
    const { dir, ext, encode } = await detectPhotoSource();
    const toPhoto = (name) => ({ name, src: `${dir}/${encode(name)}.${ext}` });

    allGalleryPhotos = PHOTO_NAMES.map(toPhoto);
    buildLightboxGrid();

    const frame10 = photoFrames.find((f) => f.classList.contains('frame-foto10-hero'));
    const hasCustomF10 = FRAME10_PHOTOS.length > 0 && frame10;
    const f10Set = new Set(FRAME10_PHOTOS);

    const regularFrames = hasCustomF10
      ? photoFrames.filter((f) => f !== frame10)
      : photoFrames;
    const regularPool = hasCustomF10
      ? allGalleryPhotos.filter((p) => !f10Set.has(p.name))
      : allGalleryPhotos;

    // 1. Foto rāmji: sākuma attēli bez dublikātiem
    const activeRegular = new Map();
    const initialPool = shuffle(regularPool);
    regularFrames.forEach((frame, idx) => {
      const photo = initialPool[idx % initialPool.length];
      activeRegular.set(frame, photo.name);
      setFrameImageImmediate(frame, photo);
    });

    // Katram rāmim savs nejaušais taimeris (2s–8s, mediāna 5s visbiežākā)
    regularFrames.forEach((frame) => {
      const scheduleNext = (delay) => {
        setTimeout(() => {
          if (!document.hidden && lightbox.hidden) {
            const inUse = new Set(activeRegular.values());
            const available = regularPool.filter((p) => !inUse.has(p.name));
            if (available.length > 0) {
              const nextPhoto = available[Math.floor(Math.random() * available.length)];
              activeRegular.set(frame, nextPhoto.name);
              swapFramePhoto(frame, nextPhoto);
            }
          }
          scheduleNext(randomDurationMs());
        }, delay);
      };

      scheduleNext(randomDurationMs());
    });

    // 2. Pēc izvēles: atsevišķs cikls FOTO 10 panorāmas rāmim
    if (hasCustomF10) {
      const f10Photos = FRAME10_PHOTOS.map(toPhoto);
      let f10Idx = 0;
      setFrameImageImmediate(frame10, f10Photos[f10Idx]);

      const scheduleF10 = () => {
        setTimeout(() => {
          if (!document.hidden && lightbox.hidden) {
            f10Idx = (f10Idx + 1) % f10Photos.length;
            swapFramePhoto(frame10, f10Photos[f10Idx]);
          }
          scheduleF10();
        }, randomDurationMs());
      };

      scheduleF10();
    }
  }

  /* ------------------------------------------------------------------------
     INICIALIZĀCIJA
     ------------------------------------------------------------------------ */
  function fitCamcorderAperture(png, host) {
    try {
      const W = 600;
      const H = Math.round((W * png.naturalHeight) / png.naturalWidth);
      if (!W || !H) return;
      const cv = document.createElement('canvas');
      cv.width = W;
      cv.height = H;
      const ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(png, 0, 0, W, H);
      const a = ctx.getImageData(0, 0, W, H).data;
      const isTransparent = (idx) => a[idx * 4 + 3] < 160;

      const visited = new Uint8Array(W * H);
      const queue = new Int32Array(W * H);
      let head = 0;
      let tail = 0;

      const pushBorder = (x, y) => {
        const idx = y * W + x;
        if (!visited[idx] && isTransparent(idx)) {
          visited[idx] = 1;
          queue[tail++] = idx;
        }
      };

      for (let x = 0; x < W; x++) {
        pushBorder(x, 0);
        pushBorder(x, H - 1);
      }
      for (let y = 1; y < H - 1; y++) {
        pushBorder(0, y);
        pushBorder(W - 1, y);
      }

      while (head < tail) {
        const idx = queue[head++];
        const x = idx % W;
        const y = (idx / W) | 0;
        if (x > 0) {
          const n = idx - 1;
          if (!visited[n] && isTransparent(n)) { visited[n] = 1; queue[tail++] = n; }
        }
        if (x + 1 < W) {
          const n = idx + 1;
          if (!visited[n] && isTransparent(n)) { visited[n] = 1; queue[tail++] = n; }
        }
        if (y > 0) {
          const n = idx - W;
          if (!visited[n] && isTransparent(n)) { visited[n] = 1; queue[tail++] = n; }
        }
        if (y + 1 < H) {
          const n = idx + W;
          if (!visited[n] && isTransparent(n)) { visited[n] = 1; queue[tail++] = n; }
        }
      }

      let bestCount = 0;
      let bestBox = null;

      for (let start = 0; start < W * H; start++) {
        if (visited[start] || !isTransparent(start)) continue;

        head = 0;
        tail = 0;
        visited[start] = 1;
        queue[tail++] = start;

        let x0 = W, x1 = 0, y0 = H, y1 = 0;
        while (head < tail) {
          const idx = queue[head++];
          const x = idx % W;
          const y = (idx / W) | 0;
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;

          if (x > 0) {
            const n = idx - 1;
            if (!visited[n] && isTransparent(n)) { visited[n] = 1; queue[tail++] = n; }
          }
          if (x + 1 < W) {
            const n = idx + 1;
            if (!visited[n] && isTransparent(n)) { visited[n] = 1; queue[tail++] = n; }
          }
          if (y > 0) {
            const n = idx - W;
            if (!visited[n] && isTransparent(n)) { visited[n] = 1; queue[tail++] = n; }
          }
          if (y + 1 < H) {
            const n = idx + W;
            if (!visited[n] && isTransparent(n)) { visited[n] = 1; queue[tail++] = n; }
          }
        }

        if (tail > bestCount) {
          bestCount = tail;
          bestBox = { x0, x1, y0, y1 };
        }
      }

      if (!bestBox || bestCount < 500) return;

      const pad = 0.6;
      const pct = (v) => `${Math.max(0, v).toFixed(3)}%`;
      host.style.setProperty('--in-t', pct((bestBox.y0 / H) * 100 - pad));
      host.style.setProperty('--in-b', pct(((H - 1 - bestBox.y1) / H) * 100 - pad));
      host.style.setProperty('--in-l', pct((bestBox.x0 / W) * 100 - pad));
      host.style.setProperty('--in-r', pct(((W - 1 - bestBox.x1) / W) * 100 - pad));
    } catch (err) {
      /* canvas aizsargāts — paliek CSS vērtības */
    }
  }

  function fitAperture(png, host) {
    if (host.classList.contains('frame-camcorder')) {
      fitCamcorderAperture(png, host);
      return;
    }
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
      const pad = 2.2;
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

  setupCloudinaryFallbacks();
  setupFrameRatios();
  setupMediaPlaceholders();
  setupVideoControls();
  startPhotoRotation();
  renderIpodMenu();
  updateMusicButtonUI();
  requestAnimationFrame(renderLoop);
})();