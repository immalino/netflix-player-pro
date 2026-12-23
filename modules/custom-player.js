// Netflix Player Pro — Custom Player Module
(function () {
  'use strict';
  const NPP = (window.NetflixPlayerPro = window.NetflixPlayerPro || {});

  /* =========================================================
     SVG Icon Library (Netflix Player Style)
     ========================================================= */
  const ICONS = {
    play: `<svg viewBox="0 0 24 24"><path d="M6 4l14 8-14 8z"/></svg>`,
    pause: `<svg viewBox="0 0 24 24"><path d="M5 4h5v16H5zM14 4h5v16h-5z"/></svg>`,
    skipBack: `<svg viewBox="0 0 24 24"><path d="M12 5V1L7 6l5 5V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z"/><text x="12" y="15.8" font-size="7" font-weight="700" text-anchor="middle" fill="#fff">10</text></svg>`,
    skipFwd: `<svg viewBox="0 0 24 24"><path d="M12 5V1l5 5-5 5V7a6 6 0 1 0 6 6h2a8 8 0 1 1-8-8z"/><text x="12" y="15.8" font-size="7" font-weight="700" text-anchor="middle" fill="#fff">10</text></svg>`,
    volHigh: `<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>`,
    volLow: `<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4z"/></svg>`,
    volMute: `<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9zm13 1.4L17.4 9 19.5 11.1 21.6 9 23 10.4 20.9 12.5 23 14.6 21.6 16 19.5 13.9 17.4 16 16 14.6 18.1 12.5z"/></svg>`,
    fullscreen: `<svg viewBox="0 0 24 24"><path d="M3 3h6v2H5v4H3zm12 0h6v6h-2V5h-4zM3 15h2v4h4v2H3zm16 0h2v6h-6v-2h4z"/></svg>`,
    exitFull: `<svg viewBox="0 0 24 24"><path d="M7 3h2v6H3V7h4zm8 0h2v4h4v2h-6zM3 15h6v6H7v-4H3zm12 0h6v2h-4v4h-2z"/></svg>`,
    audSub: `<svg viewBox="0 0 24 24"><path d="M2 3h20v15h-6l-4 4v-4H2zm2 2v11h10v2l2-2h6V5zm2 3h5v2H6zm7 0h5v2h-5zm-7 4h3v2H6zm5 0h7v2h-7z"/></svg>`,
    nextEp: `<svg viewBox="0 0 24 24"><path d="M5 5l11 7-11 7zM18 5h2.5v14H18z"/></svg>`,
    episodes: `<svg viewBox="0 0 24 24"><path d="M8 3h13v11H8zm2 2v7h9V5zM5 6h2v11h11v2H5zM2 9h2v11h11v2H2z"/></svg>`,
    help: `<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16zm-1-3h2v2h-2zm1-10a3.5 3.5 0 0 0-3.5 3.5h2a1.5 1.5 0 1 1 2.4 1.2c-1 .8-1.9 1.4-1.9 3.3h2c0-1.2.5-1.5 1.3-2.2A3.5 3.5 0 0 0 12 7z"/></svg>`,
    centerPlay: `<svg viewBox="0 0 24 24" width="44" height="44"><path d="M6 4l14 8-14 8z" fill="white"/></svg>`,
    centerPause: `<svg viewBox="0 0 24 24" width="44" height="44"><path d="M5 4h5v16H5zM14 4h5v16h-5z" fill="white"/></svg>`,
    centerFwd: `<svg viewBox="0 0 24 24" width="44" height="44"><polygon points="2,4 12,12 2,20" fill="white"/><polygon points="12,4 22,12 12,20" fill="white"/></svg>`,
    centerBack: `<svg viewBox="0 0 24 24" width="44" height="44"><polygon points="22,4 12,12 22,20" fill="white"/><polygon points="12,4 2,12 12,20" fill="white"/></svg>`,
  };

  /* =========================================================
     Helper: create a button
     ========================================================= */
  function btn(id, svg, title) {
    const b = document.createElement('button');
    b.id = id;
    b.className = 'npp-btn';
    b.title = title || '';
    b.setAttribute('aria-label', title || '');
    if (svg) b.innerHTML = svg;
    return b;
  }

  /* =========================================================
     CustomPlayer class
     ========================================================= */
  class CustomPlayer {
    constructor() {
      this.video = document.querySelector('video');
      if (!this.video) {
        console.error('[NPP] Elemen <video> tidak ditemukan!');
        return;
      }
      this.isDragging = false;
      this.isSpeedOpen = false;
      this.isAudSubOpen = false;
      this.isHelpOpen = false;
      this.isEpsOpen = false;
      this._seriesData = null;
      this._epFetchAttempts = 0;
      this.hideTimer = null;
      this.wasPlaying = false;
      this.el = {};

      this._build();
      this._bind();
      this._startAutoHide();
      this._bindKeys();
      this._hideNetflix();
      this._restoreLastSubtitle();
      this._fetchEpisodes();
    }

    /* -------------------------------------------------------
       Build the DOM
       ------------------------------------------------------- */
    _build() {
      const old = document.getElementById('npp-player');
      if (old) old.remove();

      const root = document.createElement('div');
      root.id = 'npp-player';

      // Center indicator
      const center = document.createElement('div');
      center.id = 'npp-center-indicator';
      center.innerHTML = ICONS.centerPlay;
      root.appendChild(center);

      // Loading spinner
      const spinner = document.createElement('div');
      spinner.id = 'npp-spinner';
      root.appendChild(spinner);

      // Bottom controls wrapper
      const ctrl = document.createElement('div');
      ctrl.id = 'npp-controls';

      // Seek / Progress row
      const progWrap = document.createElement('div');
      progWrap.id = 'npp-progress-container';

      const progBar = document.createElement('div');
      progBar.id = 'npp-progress-bar';

      const progTrack = document.createElement('div');
      progTrack.id = 'npp-progress-track';

      const progBuf = document.createElement('div');
      progBuf.id = 'npp-progress-buffered';

      const progFill = document.createElement('div');
      progFill.id = 'npp-progress-filled';

      const progHandle = document.createElement('div');
      progHandle.id = 'npp-progress-handle';

      const progTip = document.createElement('div');
      progTip.id = 'npp-progress-tooltip';
      progTip.textContent = '0:00';

      progBar.append(progTrack, progBuf, progFill, progHandle, progTip);

      const timeDisp = document.createElement('div');
      timeDisp.id = 'npp-time-display';
      timeDisp.textContent = '0:00 / 0:00';

      progWrap.append(progBar, timeDisp);
      ctrl.appendChild(progWrap);

      // Controls row
      const row = document.createElement('div');
      row.id = 'npp-controls-row';

      const playBtn = btn('npp-play-btn', ICONS.play, 'Putar / Jeda (Spasi)');
      const backBtn = btn('npp-skip-back', ICONS.skipBack, 'Mundur 10 detik');
      const fwdBtn = btn('npp-skip-fwd', ICONS.skipFwd, 'Maju 10 detik');

      // Volume group
      const volGrp = document.createElement('div');
      volGrp.id = 'npp-volume-group';
      const muteBtn = btn('npp-mute-btn', ICONS.volHigh, 'Volume (M)');
      const volSlider = document.createElement('input');
      volSlider.type = 'range';
      volSlider.id = 'npp-volume-slider';
      volSlider.min = '0';
      volSlider.max = '1';
      volSlider.step = '0.05';
      volSlider.value = this.video.volume;
      volSlider.setAttribute('aria-label', 'Volume');
      volGrp.append(muteBtn, volSlider);

      // Title
      const titleEl = document.createElement('div');
      titleEl.id = 'npp-title';
      titleEl.textContent = this._getTitle();

      const spacer = document.createElement('div');
      spacer.className = 'npp-spacer';

      // Help popover
      const helpWrap = document.createElement('div');
      helpWrap.className = 'npp-wrap npp-hide-s';
      const helpBtn = btn('npp-help-btn', ICONS.help, 'Bantuan Shortcut');
      const helpPanel = document.createElement('div');
      helpPanel.id = 'npp-help-panel';
      helpPanel.className = 'npp-panel npp-help-panel';
      helpPanel.innerHTML = `
        <div><b>Spasi</b>Putar / jeda</div>
        <div><b>← →</b>Mundur / maju 10 detik</div>
        <div><b>↑ ↓</b>Volume</div>
        <div><b>M</b>Bisukan</div>
        <div><b>F</b>Layar penuh</div>
        <div><b>C</b>Audio &amp; subtitle</div>
        <div><b>H</b>Sembunyikan / tampilkan player</div>
      `;
      helpWrap.append(helpBtn, helpPanel);

      // Speed popover
      const speedWrap = document.createElement('div');
      speedWrap.className = 'npp-wrap';
      const speedBtn = btn('npp-speed-btn', null, 'Kecepatan');
      speedBtn.textContent = '1x';
      speedBtn.classList.add('npp-text-btn');

      const speedMenu = document.createElement('div');
      speedMenu.id = 'npp-speed-menu';
      speedMenu.className = 'npp-panel npp-speed-panel';
      [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3].forEach((s) => {
        const o = document.createElement('button');
        o.className = 'npp-opt npp-speed-option' + (s === 1 ? ' active' : '');
        o.dataset.speed = s;
        o.innerHTML = `<span class="npp-ck">\u2713</span><span>${s}x</span>`;
        speedMenu.appendChild(o);
      });
      speedWrap.append(speedBtn, speedMenu);

      // Combined Audio & Subtitle popover
      const audSubWrap = document.createElement('div');
      audSubWrap.className = 'npp-wrap';
      const audSubBtn = btn('npp-aud-sub-btn', ICONS.audSub, 'Audio & Subtitle (C)');
      const audSubPanel = document.createElement('div');
      audSubPanel.id = 'npp-aud-sub-panel';
      audSubPanel.className = 'npp-panel npp-aud-panel';
      audSubPanel.innerHTML = `
        <div class="npp-col">
          <h4>Audio</h4>
          <div id="npp-audio-list"><div class="npp-track-loading">Loading...</div></div>
        </div>
        <div class="npp-col">
          <h4>Subtitle</h4>
          <div id="npp-subtitle-list"><div class="npp-track-loading">Loading...</div></div>
        </div>
      `;
      audSubWrap.append(audSubBtn, audSubPanel);

      // Next Episode button (hidden until series next episode is known)
      const nextEpBtn = btn('npp-next-ep-btn', ICONS.nextEp, 'Episode berikutnya');
      nextEpBtn.style.display = 'none';

      // Episodes popover (hidden until series is detected)
      const epWrap = document.createElement('div');
      epWrap.className = 'npp-wrap';
      epWrap.style.display = 'none';
      const epBtn = btn('npp-ep-btn', ICONS.episodes, 'Daftar Episode');
      const epPanel = document.createElement('div');
      epPanel.id = 'npp-ep-panel';
      epPanel.className = 'npp-panel npp-eps-panel';
      epPanel.innerHTML = `<div class="npp-track-loading">Memuat episode...</div>`;
      epWrap.append(epBtn, epPanel);

      const fsBtn = btn('npp-fullscreen-btn', ICONS.fullscreen, 'Layar penuh (F)');

      row.append(
        playBtn, backBtn, fwdBtn, volGrp, titleEl, spacer,
        helpWrap, nextEpBtn, epWrap, speedWrap, audSubWrap, fsBtn
      );

      ctrl.appendChild(row);
      root.appendChild(ctrl);

      // Attach to page
      const parent =
        document.querySelector('.watch-video') ||
        document.querySelector('.nfp-video-player-container') ||
        this.video.parentElement;
      parent.appendChild(root);
      parent.classList.add('npp-active');

      this.el = {
        root, center, spinner, ctrl,
        progWrap, progBar, progBuf, progFill, progHandle, progTip, timeDisp,
        playBtn, backBtn, fwdBtn, muteBtn, volSlider, titleEl,
        helpBtn, helpPanel,
        nextEpBtn, epWrap, epBtn, epPanel,
        speedBtn, speedMenu,
        audSubBtn, audSubPanel,
        fsBtn,
      };
    }

    _getTitle() {
      return document.title.replace(/\s*[-–|]\s*Netflix.*$/i, '').trim() || 'Netflix';
    }

    /* -------------------------------------------------------
       Event bindings
       ------------------------------------------------------- */
    _bind() {
      const e = this.el;

      // Play / pause & fullscreen (cegah konflik dengan listener bawaan Netflix)
      e.playBtn.addEventListener('click', (ev) => { ev.stopPropagation(); this.togglePlay(); });
      this.video.addEventListener('click', (ev) => {
        if (this.el.root && this.el.root.style.display === 'none') return;
        ev.stopPropagation();
        ev.stopImmediatePropagation();

        if (this.isSpeedOpen || this.isAudSubOpen || this.isHelpOpen || this.isEpsOpen) {
          this._closeAllModals();
          return;
        }

        clearTimeout(this._clickTimer);
        if (ev.detail >= 2 || (this._lastDblClickAt && Date.now() - this._lastDblClickAt < 400)) {
          return;
        }

        this._clickTimer = setTimeout(() => {
          this._lastSingleClickToggleAt = Date.now();
          this.togglePlay();
        }, 300);
      }, true);

      this.video.addEventListener('dblclick', (ev) => {
        if (this.el.root && this.el.root.style.display === 'none') return;
        ev.preventDefault();
        ev.stopPropagation();
        ev.stopImmediatePropagation();
        clearTimeout(this._clickTimer);
        this._lastDblClickAt = Date.now();

        // Jika double-click terjadi tepat setelah timer single-click sempat men-toggle play/pause, kembalikan
        if (this._lastSingleClickToggleAt && Date.now() - this._lastSingleClickToggleAt < 250) {
          this._lastSingleClickToggleAt = 0;
          if (this.video.paused) this.video.play().catch(() => {});
          else this.video.pause();
        }

        this.toggleFS();
      }, true);

      // Skip
      e.backBtn.addEventListener('click', (ev) => { ev.stopPropagation(); this.skip(-10); });
      e.fwdBtn.addEventListener('click', (ev) => { ev.stopPropagation(); this.skip(10); });

      // Volume
      e.muteBtn.addEventListener('click', (ev) => { ev.stopPropagation(); this.toggleMute(); });
      e.volSlider.addEventListener('input', (ev) => {
        this.video.volume = +ev.target.value;
        this.video.muted = false;
        this._volUI();
      });

      // Progress bar
      e.progBar.addEventListener('mousedown', (ev) => {
        ev.stopPropagation();
        this.wasPlaying = !this.video.paused;
        this.isDragging = true;
        this._seekToPos(ev);
      });
      e.progBar.addEventListener('mousemove', (ev) => this._progHover(ev));
      e.progBar.addEventListener('mouseleave', () => {
        e.progTip.style.display = 'none';
      });
      document.addEventListener('mousemove', (ev) => {
        if (this.isDragging) this._seekToPos(ev);
      });
      document.addEventListener('mouseup', () => {
        if (this.isDragging) {
          this.isDragging = false;
          if (this.wasPlaying) {
            this.video.play().catch(() => {});
          }
        }
      });

      // Combined Audio & Subtitle panel
      e.audSubBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const wasOpen = this.isAudSubOpen;
        this._closeAllModals();
        if (!wasOpen) {
          this.isAudSubOpen = true;
          e.audSubPanel.classList.add('visible');
          this._fetchTracks();
        }
      });
      e.audSubPanel.addEventListener('click', (ev) => ev.stopPropagation());

      // Help panel
      e.helpBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const wasOpen = this.isHelpOpen;
        this._closeAllModals();
        if (!wasOpen) {
          this.isHelpOpen = true;
          e.helpPanel.classList.add('visible');
        }
      });
      e.helpPanel.addEventListener('click', (ev) => ev.stopPropagation());

      // Next Episode button
      e.nextEpBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (this._nextEpisode && this._nextEpisode.videoId) {
          window.location.assign('/watch/' + this._nextEpisode.videoId);
        }
      });

      // Episodes panel
      e.epBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const wasOpen = this.isEpsOpen;
        this._closeAllModals();
        if (!wasOpen) {
          this.isEpsOpen = true;
          e.epPanel.classList.add('visible');
          if (!this._seriesData) {
            this._fetchEpisodes();
          }
        }
      });
      e.epPanel.addEventListener('click', (ev) => ev.stopPropagation());

      // Listen for track & episode results from MAIN world
      window.addEventListener('message', (ev) => {
        if (!ev.data || ev.data.source !== 'NPP') return;
        if (ev.data.type === 'NPP_TRACKS_RESULT') {
          if (this._pendingAutoRestore) {
            this._handleAutoRestoreTracks(ev.data.tracks);
          }
          if (this.isAudSubOpen) {
            this._renderTracks(ev.data.tracks, ev.data.error);
          }
        }
        if (ev.data.type === 'NPP_EPISODES_RESULT') {
          this._handleEpisodesResult(ev.data.data);
        }
      });

      // Speed menu
      e.speedBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const wasOpen = this.isSpeedOpen;
        this._closeAllModals();
        if (!wasOpen) {
          this.isSpeedOpen = true;
          e.speedMenu.classList.add('visible');
        }
      });
      e.speedMenu.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const opt = ev.target.closest('.npp-speed-option');
        if (opt) {
          const sp = +opt.dataset.speed;
          this.video.playbackRate = sp;
          e.speedBtn.textContent = sp + 'x';
          e.speedMenu.querySelectorAll('.npp-speed-option').forEach((o) =>
            o.classList.toggle('active', +o.dataset.speed === sp)
          );
          this._closeAllModals();
        }
      });

      // Fullscreen
      e.fsBtn.addEventListener('click', (ev) => { ev.stopPropagation(); this.toggleFS(); });

      // Video events
      this.video.addEventListener('timeupdate', () => this._updateProg());
      this.video.addEventListener('play', () => this._playUI());
      this.video.addEventListener('pause', () => this._playUI());
      this.video.addEventListener('volumechange', () => this._volUI());
      this.video.addEventListener('progress', () => this._bufUI());
      this.video.addEventListener('waiting', () => this._showSpinner());
      this.video.addEventListener('seeking', () => this._showSpinner());
      this.video.addEventListener('seeked', () => this._hideSpinner());
      this.video.addEventListener('canplay', () => this._hideSpinner());
      this.video.addEventListener('playing', () => {
        this._hideSpinner();
        this._reverifySavedSubtitle();
      });
      this.video.addEventListener('loadeddata', () => this._reverifySavedSubtitle());
      document.addEventListener('fullscreenchange', () => this._fsUI());

      // Auto-hide
      document.addEventListener('mousemove', (ev) => {
        const rect = this.el.root.getBoundingClientRect();
        if (rect.width === 0) return;
        if (ev.clientY >= rect.top && ev.clientY <= rect.bottom &&
            ev.clientX >= rect.left && ev.clientX <= rect.right) {
          this._showControls();
        }
      });

      // Close menus on outside click
      document.addEventListener('click', (ev) => {
        if (this.isSpeedOpen && !e.speedMenu.contains(ev.target) && ev.target !== e.speedBtn) {
          this.isSpeedOpen = false;
          e.speedMenu.classList.remove('visible');
        }
        if (this.isAudSubOpen && !e.audSubPanel.contains(ev.target) && ev.target !== e.audSubBtn) {
          this.isAudSubOpen = false;
          e.audSubPanel.classList.remove('visible');
        }
        if (this.isHelpOpen && !e.helpPanel.contains(ev.target) && ev.target !== e.helpBtn) {
          this.isHelpOpen = false;
          e.helpPanel.classList.remove('visible');
        }
        if (this.isEpsOpen && !e.epPanel.contains(ev.target) && ev.target !== e.epBtn) {
          this.isEpsOpen = false;
          e.epPanel.classList.remove('visible');
        }
      });

      this._playUI();
      this._volUI();
      this._fsUI();
      this._updateProg();
    }

    /* -------------------------------------------------------
       Keyboard shortcuts
       ------------------------------------------------------- */
    _bindKeys() {
      document.addEventListener('keydown', (ev) => {
        if (this._syntheticKey) return;
        if (this.el.root && this.el.root.style.display === 'none') return;
        if (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA') return;

        switch (ev.key) {
          case ' ':       ev.preventDefault(); this.togglePlay(); break;
          case 'ArrowLeft':  ev.preventDefault(); this.skip(-10); break;
          case 'ArrowRight': ev.preventDefault(); this.skip(10); break;
          case 'ArrowUp':    ev.preventDefault(); this._chgVol(0.1); break;
          case 'ArrowDown':  ev.preventDefault(); this._chgVol(-0.1); break;
          case 'f': case 'F': ev.preventDefault(); this.toggleFS(); break;
          case 'm': case 'M': ev.preventDefault(); this.toggleMute(); break;
          case 'c': case 'C':
            ev.preventDefault();
            this.el.audSubBtn.click();
            this._showControls();
            break;
          case 'Escape':
            this._closeAllModals();
            break;
        }
      });
    }

    /* -------------------------------------------------------
       Player actions
       ------------------------------------------------------- */
    togglePlay() {
      if (this.video.paused) {
        this.video.play();
        this._flash('play');
      } else {
        this.video.pause();
        this._flash('pause');
      }
      this._showControls();
    }

    skip(sec) {
      const dur = this.video.duration || 0;
      const target = Math.max(0, Math.min(dur, (this.video.currentTime || 0) + sec));
      this._flash(sec > 0 ? 'fwd' : 'back');
      this._showControls();
      this._renderProg(target, dur);
      this._seekNetflix(target);
    }

    _chgVol(d) {
      this.video.volume = Math.max(0, Math.min(1, this.video.volume + d));
      this.video.muted = false;
      this.el.volSlider.value = this.video.volume;
    }

    toggleMute() {
      this.video.muted = !this.video.muted;
      if (!this.video.muted && this.video.volume === 0) this.video.volume = 0.5;
    }

    toggleFS() {
      const now = Date.now();
      if (this._fsCooldownUntil && now < this._fsCooldownUntil) return;
      this._fsCooldownUntil = now + 350;

      const target =
        document.querySelector('.watch-video') ||
        document.querySelector('.nfp-video-player-container') ||
        this.video.parentElement;
      if (document.fullscreenElement) document.exitFullscreen();
      else target.requestFullscreen();
    }

    /* -------------------------------------------------------
       UI updates
       ------------------------------------------------------- */
    _seekToPos(ev) {
      const r = this.el.progBar.getBoundingClientRect();
      const pct = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width));
      const dur = this.video.duration || 0;
      const timeSec = pct * dur;
      this._renderProg(timeSec, dur);
      this._seekNetflix(timeSec);
    }

    _seekNetflix(timeSec) {
      this._seekTargetTime = timeSec;
      this._seekLockUntil = Date.now() + 1200;
      this._showSpinner();
      const timeMs = Math.round(timeSec * 1000);
      window.postMessage({ source: 'NPP', type: 'NPP_SEEK', timeMs: timeMs }, '*');
    }

    _showSpinner() {
      if (!this.el.spinner) return;
      this.el.spinner.classList.add('visible');
      clearTimeout(this._spinnerTimer);
      this._spinnerTimer = setTimeout(() => this._hideSpinner(), 6000);
    }

    _hideSpinner() {
      if (!this.el.spinner) return;
      this.el.spinner.classList.remove('visible');
      clearTimeout(this._spinnerTimer);
    }

    _progHover(ev) {
      const r = this.el.progBar.getBoundingClientRect();
      const pct = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width));
      const t = pct * (this.video.duration || 0);
      this.el.progTip.textContent = this._fmt(t);
      this.el.progTip.style.display = 'block';
      this.el.progTip.style.left = (ev.clientX - r.left) + 'px';
    }

    _renderProg(currentSec, durationSec) {
      if (!durationSec) return;
      const pct = Math.max(0, Math.min(100, (currentSec / durationSec) * 100));
      this.el.progFill.style.width = pct + '%';
      this.el.progHandle.style.left = pct + '%';
      this.el.timeDisp.textContent =
        this._fmt(currentSec) + ' / ' + this._fmt(durationSec);
    }

    _updateProg() {
      if (!this.video.duration || this.isDragging) return;
      if (this._seekLockUntil && Date.now() < this._seekLockUntil) {
        if (Math.abs(this.video.currentTime - this._seekTargetTime) > 2) {
          return;
        }
        this._seekLockUntil = 0;
        this._hideSpinner();
      } else if (!this.video.seeking && this.video.readyState >= 3) {
        this._hideSpinner();
      }
      this._renderProg(this.video.currentTime, this.video.duration);
    }

    _bufUI() {
      if (!this.video.duration || !this.video.buffered.length) return;
      const end = this.video.buffered.end(this.video.buffered.length - 1);
      this.el.progBuf.style.width = (end / this.video.duration) * 100 + '%';
    }

    _playUI() {
      this.el.playBtn.innerHTML = this.video.paused ? ICONS.play : ICONS.pause;
    }

    _volUI() {
      const v = this.video.muted ? 0 : this.video.volume;
      this.el.volSlider.value = v;
      this.el.muteBtn.innerHTML =
        v === 0 ? ICONS.volMute : v < 0.5 ? ICONS.volLow : ICONS.volHigh;
    }

    _fsUI() {
      this.el.fsBtn.innerHTML = document.fullscreenElement
        ? ICONS.exitFull
        : ICONS.fullscreen;
    }

    _flash(type) {
      const map = {
        play: ICONS.centerPlay,
        pause: ICONS.centerPause,
        fwd: ICONS.centerFwd,
        back: ICONS.centerBack,
      };
      this.el.center.innerHTML = map[type] || map.play;
      this.el.center.classList.add('visible');
      clearTimeout(this._flashT);
      this._flashT = setTimeout(() => this.el.center.classList.remove('visible'), 600);
    }

    /* -------------------------------------------------------
       Auto-hide
       ------------------------------------------------------- */
    _showControls() {
      this.el.root.classList.remove('npp-hidden');
      this._updateTitle();
      clearTimeout(this.hideTimer);
      this._startAutoHide();
    }

    _startAutoHide() {
      clearTimeout(this.hideTimer);
      this.hideTimer = setTimeout(() => {
        if (!this.video.paused && !this.isDragging && !this.isSpeedOpen && !this.isAudSubOpen && !this.isHelpOpen && !this.isEpsOpen) {
          this.el.root.classList.add('npp-hidden');
        }
      }, 3000);
    }

    show() {
      if (this.el.root) {
        this.el.root.style.display = '';
        this._showControls();
        if (this._restoredUrl !== window.location.href) {
          this._restoreLastSubtitle();
          this._epFetchAttempts = 0;
          this._fetchEpisodes();
        }
      }
    }

    hide() {
      this._closeAllModals();
      if (this.el.root) this.el.root.style.display = 'none';
    }

    /* -------------------------------------------------------
       Hide Netflix native controls
       ------------------------------------------------------- */
    _hideNetflix() {
      const parent =
        document.querySelector('.watch-video') ||
        document.querySelector('.nfp-video-player-container');
      if (parent) parent.classList.add('npp-active');
    }

    /* -------------------------------------------------------
       Track picker: fetch, render, select (Audio & Subtitle)
       ------------------------------------------------------- */
    _closeAllModals() {
      this.isSpeedOpen = false;
      this.isAudSubOpen = false;
      this.isHelpOpen = false;
      this.isEpsOpen = false;
      this.el.speedMenu.classList.remove('visible');
      this.el.audSubPanel.classList.remove('visible');
      this.el.helpPanel.classList.remove('visible');
      this.el.epPanel.classList.remove('visible');
    }

    /* -------------------------------------------------------
       Series & Episodes list
       ------------------------------------------------------- */
    _updateTitle() {
      if (this._seriesData && this._seriesData.isSeries && this._currentEpisode) {
        const ep = this._currentEpisode;
        const show = this._seriesData.showTitle || this._getTitle();
        this.el.titleEl.innerHTML = `${this._esc(show)}<small>S${ep.season}:E${ep.episode}&nbsp; ${this._esc(ep.title)}</small>`;
      } else {
        this.el.titleEl.textContent = this._getTitle();
      }
    }

    _esc(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    _fetchEpisodes() {
      window.postMessage({ source: 'NPP', type: 'NPP_GET_EPISODES' }, '*');
    }

    _handleEpisodesResult(data) {
      if (!data) {
        if (this._epFetchAttempts < 4) {
          this._epFetchAttempts++;
          setTimeout(() => this._fetchEpisodes(), 1000);
        }
        return;
      }

      if (!data.isSeries || !data.seasons || data.seasons.length === 0) {
        this.el.epWrap.style.display = 'none';
        this.el.nextEpBtn.style.display = 'none';
        return;
      }

      this._seriesData = data;
      this.el.epWrap.style.display = 'flex';

      // Flatten all episodes to find current & next episode
      const allEps = [];
      let currentSeasonIdx = 0;
      data.seasons.forEach((s, idx) => {
        s.episodes.forEach((ep) => {
          allEps.push(ep);
          if (ep.isCurrent) currentSeasonIdx = idx;
        });
      });

      const curIdx = allEps.findIndex((ep) => ep.isCurrent);
      this._currentEpisode = curIdx >= 0 ? allEps[curIdx] : null;
      this._nextEpisode = curIdx >= 0 && curIdx + 1 < allEps.length ? allEps[curIdx + 1] : null;
      this.el.nextEpBtn.style.display = this._nextEpisode ? 'flex' : 'none';

      this._updateTitle();
      this._renderEpisodes(currentSeasonIdx);
    }

    _renderEpisodes(seasonIdx) {
      const data = this._seriesData;
      if (!data || !data.seasons || !data.seasons.length) return;

      const idx = Math.max(0, Math.min(seasonIdx, data.seasons.length - 1));
      const season = data.seasons[idx];
      const panel = this.el.epPanel;
      panel.innerHTML = '';

      const header = document.createElement('div');
      header.className = 'npp-eps-header';

      const title = document.createElement('h4');
      title.textContent = data.showTitle || season.name;
      header.appendChild(title);

      if (data.seasons.length > 1) {
        const select = document.createElement('select');
        select.className = 'npp-season-select';
        data.seasons.forEach((s, sIdx) => {
          const opt = document.createElement('option');
          opt.value = sIdx;
          opt.textContent = s.name || `Season ${s.seasonNumber}`;
          if (sIdx === idx) opt.selected = true;
          select.appendChild(opt);
        });
        select.addEventListener('change', (ev) => {
          this._renderEpisodes(Number(ev.target.value));
        });
        header.appendChild(select);
      }

      const list = document.createElement('div');
      list.className = 'npp-ep-list';

      season.episodes.forEach((ep) => {
        const item = document.createElement('button');
        item.className = 'npp-ep' + (ep.isCurrent ? ' active' : '');
        const mins = ep.runtime ? `${Math.round(ep.runtime / 60)}m` : '';
        const thumbHtml = ep.thumb
          ? `<img class="npp-ep-thumb" src="${this._esc(ep.thumb)}" alt="" loading="lazy">`
          : '';
        item.innerHTML = `
          <div class="npp-ep-thumb-wrap">
            ${thumbHtml}
            <div class="npp-ep-play-badge">${ICONS.play}</div>
          </div>
          <div class="npp-ep-body">
            <div class="npp-ep-top">
              <span class="npp-ep-title"><span class="npp-ep-num">${ep.episode}.</span>${this._esc(ep.title)}</span>
              ${mins ? `<span class="npp-ep-dur">${mins}</span>` : ''}
            </div>
            ${ep.synopsis ? `<div class="npp-ep-synopsis">${this._esc(ep.synopsis)}</div>` : ''}
          </div>
        `;
        item.addEventListener('click', (ev) => {
          ev.stopPropagation();
          this._closeAllModals();
          if (!ep.isCurrent && ep.videoId) {
            window.location.assign('/watch/' + ep.videoId);
          }
        });
        list.appendChild(item);
      });

      panel.append(header, list);

      // Scroll active episode into view
      const activeEl = list.querySelector('.npp-ep.active');
      if (activeEl) {
        setTimeout(() => activeEl.scrollIntoView({ block: 'nearest' }), 0);
      }
    }

    _fetchTracks() {
      const audList = this.el.audSubPanel.querySelector('#npp-audio-list');
      const subList = this.el.audSubPanel.querySelector('#npp-subtitle-list');
      audList.innerHTML = '<div class="npp-track-loading">Loading...</div>';
      subList.innerHTML = '<div class="npp-track-loading">Loading...</div>';

      clearTimeout(this._trackFetchTimer);
      this._trackFetchTimer = setTimeout(() => {
        this._renderTracks(null, 'Netflix API bridge timeout. Coba tutup & buka lagi.');
      }, 2500);

      window.postMessage({ source: 'NPP', type: 'NPP_GET_TRACKS' }, '*');
    }

    _renderTracks(tracksData, error) {
      clearTimeout(this._trackFetchTimer);

      const audList = this.el.audSubPanel.querySelector('#npp-audio-list');
      const subList = this.el.audSubPanel.querySelector('#npp-subtitle-list');

      if (!tracksData) {
        const msg = error || 'Track tidak tersedia.';
        audList.innerHTML = `<div class="npp-track-loading">${msg}</div>`;
        subList.innerHTML = `<div class="npp-track-loading">${msg}</div>`;
        return;
      }

      // Render Audio list
      audList.innerHTML = '';
      tracksData.audioTracks.forEach((t) => {
        const item = document.createElement('button');
        item.className = 'npp-opt' + (t.isSelected ? ' active' : '');
        item.dataset.trackId = t.trackId;
        item.dataset.type = 'audio';
        const label = t.displayName || t.language || t.bcp47;
        item.innerHTML = `<span class="npp-ck">\u2713</span><span class="npp-track-name">${label}</span>`;
        item.addEventListener('click', (ev) => {
          ev.stopPropagation();
          this._selectTrack('audio', t.trackId);
        });
        audList.appendChild(item);
      });

      // Render Subtitle list
      subList.innerHTML = '';
      const hasSelected = tracksData.textTracks.some((t) => t.isSelected);

      const offItem = document.createElement('button');
      offItem.className = 'npp-opt' + (!hasSelected ? ' active' : '');
      offItem.dataset.trackId = 'OFF';
      offItem.dataset.type = 'text';
      offItem.innerHTML = `<span class="npp-ck">\u2713</span><span class="npp-track-name">Off</span>`;
      offItem.addEventListener('click', (ev) => {
        ev.stopPropagation();
        this._selectTrack('text', 'OFF', { off: true });
      });
      subList.appendChild(offItem);

      tracksData.textTracks.forEach((t) => {
        if (t.isForced) return;
        const item = document.createElement('button');
        item.className = 'npp-opt' + (t.isSelected ? ' active' : '');
        item.dataset.trackId = t.trackId;
        item.dataset.type = 'text';
        const label = t.displayName || t.language || t.bcp47;
        const kindBadge = t.kind === 'closedcaptions' ? ' <span class="npp-track-badge">CC</span>' : '';
        item.innerHTML = `<span class="npp-ck">\u2713</span><span class="npp-track-name">${label}</span>${kindBadge}`;
        item.addEventListener('click', (ev) => {
          ev.stopPropagation();
          this._selectTrack('text', t.trackId, {
            off: false,
            bcp47: t.bcp47,
            language: t.language,
            displayName: t.displayName,
            kind: t.kind,
          });
        });
        subList.appendChild(item);
      });
    }

    _selectTrack(type, trackId, trackMeta) {
      if (type === 'text') {
        this._userChangedSubtitle = true;
        this._pendingAutoRestore = false;
        clearTimeout(this._verifyRestoreTimer);
        window.postMessage({ source: 'NPP', type: 'NPP_SET_TEXT_TRACK', trackId: trackId }, '*');
        if (trackMeta && chrome.storage && chrome.storage.local) {
          chrome.storage.local.set({ npp_last_subtitle: trackMeta });
        }
        this.el.audSubPanel.querySelectorAll('#npp-subtitle-list .npp-opt').forEach((item) => {
          item.classList.toggle('active', item.dataset.trackId === trackId);
        });
      } else {
        window.postMessage({ source: 'NPP', type: 'NPP_SET_AUDIO_TRACK', trackId: trackId }, '*');
        this.el.audSubPanel.querySelectorAll('#npp-audio-list .npp-opt').forEach((item) => {
          item.classList.toggle('active', item.dataset.trackId === trackId);
        });
      }
    }

    _restoreLastSubtitle() {
      if (!chrome.storage || !chrome.storage.local) return;
      this._restoredUrl = window.location.href;
      this._userChangedSubtitle = false;
      this._verifyRestoreCount = 0;
      clearTimeout(this._verifyRestoreTimer);

      chrome.storage.local.get('npp_last_subtitle', (res) => {
        const saved = res && res.npp_last_subtitle;
        if (!saved) return;

        this._savedSubtitle = saved;
        this._pendingAutoRestore = true;
        this._restoreAttempts = 0;
        window.postMessage({ source: 'NPP', type: 'NPP_GET_TRACKS' }, '*');
      });
    }

    _handleAutoRestoreTracks(tracksData) {
      if (this._userChangedSubtitle) {
        this._pendingAutoRestore = false;
        return;
      }

      if (!tracksData || !tracksData.textTracks) {
        if (this._restoreAttempts < 5) {
          this._restoreAttempts++;
          setTimeout(() => {
            if (this._pendingAutoRestore && !this._userChangedSubtitle) {
              window.postMessage({ source: 'NPP', type: 'NPP_GET_TRACKS' }, '*');
            }
          }, 800);
        } else {
          this._pendingAutoRestore = false;
        }
        return;
      }

      this._pendingAutoRestore = false;
      const saved = this._savedSubtitle;
      if (!saved) return;

      const norm = (c) => {
        if (!c) return '';
        const low = String(c).toLowerCase();
        return low === 'in' ? 'id' : low;
      };

      if (saved.off) {
        const hasSelected = tracksData.textTracks.some((t) => !t.isForced && t.isSelected);
        if (hasSelected) {
          window.postMessage({ source: 'NPP', type: 'NPP_SET_TEXT_TRACK', trackId: 'OFF' }, '*');
          console.log('[NPP] Subtitle di-restore ke: Off');
        }
      } else {
        const candidates = tracksData.textTracks.filter((t) => !t.isForced);
        const savedCode = norm(saved.bcp47);
        const savedLang = norm(saved.language);
        const match =
          candidates.find((t) => savedCode && norm(t.bcp47) === savedCode && t.kind === saved.kind) ||
          candidates.find((t) => savedCode && norm(t.bcp47) === savedCode) ||
          candidates.find((t) => savedLang && norm(t.language) === savedLang) ||
          candidates.find((t) => saved.displayName && t.displayName === saved.displayName);

        if (match && !match.isSelected) {
          window.postMessage({ source: 'NPP', type: 'NPP_SET_TEXT_TRACK', trackId: match.trackId }, '*');
          console.log('[NPP] Subtitle di-restore ke:', match.displayName || match.language || match.bcp47);
        }
      }

      if (this._verifyRestoreCount < 3) {
        const delays = [1000, 2500, 5000];
        const delay = delays[this._verifyRestoreCount] || 3000;
        this._verifyRestoreCount++;
        clearTimeout(this._verifyRestoreTimer);
        this._verifyRestoreTimer = setTimeout(() => {
          if (!this._userChangedSubtitle) {
            this._pendingAutoRestore = true;
            window.postMessage({ source: 'NPP', type: 'NPP_GET_TRACKS' }, '*');
          }
        }, delay);
      }
    }

    _reverifySavedSubtitle() {
      if (this._userChangedSubtitle || !this._savedSubtitle) return;
      this._pendingAutoRestore = true;
      window.postMessage({ source: 'NPP', type: 'NPP_GET_TRACKS' }, '*');
    }

    /* -------------------------------------------------------
       Utility
       ------------------------------------------------------- */
    _fmt(sec) {
      if (!sec || !isFinite(sec)) return '0:00';
      const h = Math.floor(sec / 3600);
      const m = Math.floor((sec % 3600) / 60);
      const s = Math.floor(sec % 60);
      const ss = String(s).padStart(2, '0');
      if (h > 0) {
        return `${h}:${String(m).padStart(2, '0')}:${ss}`;
      }
      return `${m}:${ss}`;
    }
  }

  NPP.CustomPlayer = CustomPlayer;
})();
