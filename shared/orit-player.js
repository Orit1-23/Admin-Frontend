/* ============================================================
   ORIT PRODUCTION — Shared YouTube Player
   Used by Admin, Client, and Student frontends.

   Public API:
     OritPlayer.mount(containerEl, videoId, options) -> instance
     OritPlayer.destroy()
     OritPlayer.isActive()

   Options:
     autoplay     (bool, default true)
     mute         (bool, default true — required for autoplay)
     onReady      (fn)
     onError      (fn, receives YouTube error code)
     onStateChange(fn, receives YT.PlayerState)
     onClose      (fn, called when instance is destroyed)

   Single instance enforcement: mounting a new player destroys the
   previous one. Two players never coexist.
   ============================================================ */
(function () {
  'use strict';

  // ---------- YouTube IFrame API loader ----------
  let apiReadyPromise = null;
  function loadYouTubeApi() {
    if (apiReadyPromise) return apiReadyPromise;
    apiReadyPromise = new Promise((resolve) => {
      if (window.YT && window.YT.Player) { resolve(); return; }
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function () {
        if (typeof prev === 'function') { try { prev(); } catch (e) {} }
        resolve();
      };
      if (!document.querySelector('script[data-orit-yt-api]')) {
        const s = document.createElement('script');
        s.src = 'https://www.youtube.com/iframe_api';
        s.async = true;
        s.setAttribute('data-orit-yt-api', '1');
        document.head.appendChild(s);
      }
    });
    return apiReadyPromise;
  }

  // ---------- Error messages ----------
  const ERROR_MESSAGES = {
    2:   'This video has an invalid YouTube ID.',
    5:   'This video could not be played in the embedded player.',
    100: 'This YouTube video was removed or is private.',
    101: 'The video owner does not allow playback on this site.',
    150: 'The video owner does not allow playback on this site.',
    153: 'YouTube could not verify this page. Open the site from a web server (for example, Live Server), not directly as a local file.',
  };

  // ---------- Instance tracking ----------
  let current = null;

  function fmt(sec) {
    sec = Math.max(0, Math.floor(Number(sec) || 0));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m + ':' + String(s).padStart(2, '0');
  }

  function markup(hostId) {
    return (
      '<div class="orit-player-frame" data-orit-frame>' +
        '<div id="' + hostId + '" class="orit-player-host"></div>' +
        '<div class="orit-player-error" data-orit-error hidden>' +
          '<p data-orit-error-text></p>' +
          '<a data-orit-error-link target="_blank" rel="noopener">Open on YouTube</a>' +
        '</div>' +
        '<div class="orit-player-click-layer" data-orit-click></div>' +
        '<button class="orit-player-center-btn" data-orit-center aria-label="Play">' +
          '<i class="ph ph-play-fill"></i>' +
        '</button>' +
        '<div class="orit-player-controls" data-orit-controls>' +
          '<button class="orit-player-btn" data-orit-play aria-label="Play/Pause">' +
            '<i class="ph ph-play" data-orit-play-icon></i>' +
          '</button>' +
          '<span class="orit-player-time" data-orit-time>0:00 / 0:00</span>' +
          '<div class="orit-player-progress" data-orit-progress>' +
            '<div class="orit-player-buffered" data-orit-buffered></div>' +
            '<div class="orit-player-played" data-orit-played></div>' +
          '</div>' +
          '<button class="orit-player-btn" data-orit-mute aria-label="Mute">' +
            '<i class="ph ph-speaker-high" data-orit-vol-icon></i>' +
          '</button>' +
          '<input type="range" class="orit-player-volume" data-orit-volume min="0" max="100" value="100" aria-label="Volume">' +
          '<select class="orit-player-speed" data-orit-speed aria-label="Playback speed">' +
            '<option value="0.25">0.25×</option>' +
            '<option value="0.5">0.5×</option>' +
            '<option value="0.75">0.75×</option>' +
            '<option value="1" selected>1×</option>' +
            '<option value="1.25">1.25×</option>' +
            '<option value="1.5">1.5×</option>' +
            '<option value="1.75">1.75×</option>' +
            '<option value="2">2×</option>' +
          '</select>' +
          '<button class="orit-player-btn" data-orit-fs aria-label="Fullscreen">' +
            '<i class="ph ph-corners-out"></i>' +
          '</button>' +
        '</div>' +
      '</div>'
    );
  }

  function mount(container, videoId, options) {
    if (!container) throw new Error('OritPlayer.mount: container element required');
    if (!videoId)   throw new Error('OritPlayer.mount: videoId required');

    // Enforce single instance.
    if (current) { try { current.destroy(); } catch (e) {} }

    const opts = Object.assign({
      autoplay: true,
      mute: true,
      onReady: null,
      onError: null,
      onStateChange: null,
      onClose: null,
    }, options || {});

    const hostId = 'orit-yt-' + Math.random().toString(36).slice(2, 8);
    container.innerHTML = markup(hostId);

    const frame      = container.querySelector('[data-orit-frame]');
    const errBox     = container.querySelector('[data-orit-error]');
    const errText    = container.querySelector('[data-orit-error-text]');
    const errLink    = container.querySelector('[data-orit-error-link]');
    const centerBtn  = container.querySelector('[data-orit-center]');
    const playBtn    = container.querySelector('[data-orit-play]');
    const playIcon   = container.querySelector('[data-orit-play-icon]');
    const timeEl     = container.querySelector('[data-orit-time]');
    const progressEl = container.querySelector('[data-orit-progress]');
    const bufferedEl = container.querySelector('[data-orit-buffered]');
    const playedEl   = container.querySelector('[data-orit-played]');
    const muteBtn    = container.querySelector('[data-orit-mute]');
    const volIcon    = container.querySelector('[data-orit-vol-icon]');
    const volSlider  = container.querySelector('[data-orit-volume]');
    const speedSel   = container.querySelector('[data-orit-speed]');
    const fsBtn      = container.querySelector('[data-orit-fs]');
    const clickLayer = container.querySelector('[data-orit-click]');
    const controls   = container.querySelector('[data-orit-controls]');

    let ytPlayer = null;
    let ticker   = null;
    let lastVolume = 100;
    let destroyed = false;

    const updateVolIcon = (v) => {
      if (v === 0) volIcon.className = 'ph ph-speaker-slash';
      else if (v < 40) volIcon.className = 'ph ph-speaker-low';
      else volIcon.className = 'ph ph-speaker-high';
    };

    const togglePlay = () => {
      if (!ytPlayer || typeof ytPlayer.getPlayerState !== 'function') return;
      const st = ytPlayer.getPlayerState();
      if (st === 1) ytPlayer.pauseVideo(); else ytPlayer.playVideo();
    };

    const toggleMute = () => {
      if (!ytPlayer || typeof ytPlayer.isMuted !== 'function') return;
      if (ytPlayer.isMuted()) {
        const v = lastVolume || 100;
        ytPlayer.unMute();
        ytPlayer.setVolume(v);
        volSlider.value = v;
        updateVolIcon(v);
      } else {
        try { lastVolume = ytPlayer.getVolume() || 100; } catch (e) {}
        ytPlayer.mute();
        updateVolIcon(0);
      }
    };

    const seekFromEvent = (ev) => {
      if (!ytPlayer || typeof ytPlayer.getDuration !== 'function') return;
      const rect = progressEl.getBoundingClientRect();
      const x = (ev.touches ? ev.touches[0].clientX : ev.clientX) - rect.left;
      const frac = Math.max(0, Math.min(1, x / rect.width));
      const dur = ytPlayer.getDuration() || 0;
      if (dur > 0) ytPlayer.seekTo(dur * frac, true);
    };

    const startTicker = () => {
      if (ticker) clearInterval(ticker);
      ticker = setInterval(() => {
        if (destroyed || !ytPlayer || typeof ytPlayer.getCurrentTime !== 'function') return;
        try {
          const cur = ytPlayer.getCurrentTime() || 0;
          const dur = ytPlayer.getDuration() || 0;
          if (dur > 0) {
            playedEl.style.width = (cur / dur * 100) + '%';
            if (typeof ytPlayer.getVideoLoadedFraction === 'function') {
              bufferedEl.style.width = (ytPlayer.getVideoLoadedFraction() * 100) + '%';
            }
            timeEl.textContent = fmt(cur) + ' / ' + fmt(dur);
          }
        } catch (e) {}
      }, 300);
    };

    const showError = (code, url) => {
      const msg = ERROR_MESSAGES[code] || 'The video could not be played. Try opening it on YouTube.';
      errText.textContent = msg;
      if (url) errLink.href = url;
      errBox.hidden = false;
    };

    const onStateChange = (e) => {
      const st = e.data;
      if (st === 1) {
        centerBtn.classList.add('orit-player-center-btn--hidden');
        playIcon.className = 'ph ph-pause';
        frame.classList.add('orit-player-frame--playing');
      } else if (st === 0 || st === 2) {
        centerBtn.classList.remove('orit-player-center-btn--hidden');
        playIcon.className = 'ph ph-play';
        frame.classList.remove('orit-player-frame--playing');
      }
      if (typeof opts.onStateChange === 'function') {
        try { opts.onStateChange(st); } catch (e) {}
      }
    };

    // ---------- Wire UI ----------
    centerBtn.addEventListener('click', (e) => { e.stopPropagation(); togglePlay(); });
    clickLayer.addEventListener('click', togglePlay);
    playBtn.addEventListener('click', (e) => { e.stopPropagation(); togglePlay(); });
    muteBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleMute(); });
    volSlider.addEventListener('input', () => {
      if (!ytPlayer || typeof ytPlayer.setVolume !== 'function') return;
      const v = Math.max(0, Math.min(100, Number(volSlider.value)));
      ytPlayer.setVolume(v);
      if (v > 0) { try { ytPlayer.unMute(); } catch (e) {} lastVolume = v; }
      updateVolIcon(v);
    });
    speedSel.addEventListener('change', () => {
      if (!ytPlayer || typeof ytPlayer.setPlaybackRate !== 'function') return;
      try { ytPlayer.setPlaybackRate(Number(speedSel.value)); } catch (e) {}
    });
    fsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (document.fullscreenElement) document.exitFullscreen();
      else if (frame.requestFullscreen) frame.requestFullscreen();
      else if (frame.webkitRequestFullscreen) frame.webkitRequestFullscreen();
    });
    progressEl.addEventListener('click', (e) => { e.stopPropagation(); seekFromEvent(e); });
    controls.addEventListener('click', (e) => e.stopPropagation());

    // ---------- Boot YT ----------
    loadYouTubeApi().then(() => {
      if (destroyed) return;
      ytPlayer = new window.YT.Player(hostId, {
        videoId,
        playerVars: {
          autoplay: opts.autoplay ? 1 : 0,
          mute: opts.mute ? 1 : 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
          enablejsapi: 1,
          origin: window.location.origin
        },
        events: {
          onReady: (e) => {
            try { e.target.setVolume(100); } catch (err) {}
            if (opts.autoplay) { try { e.target.playVideo(); } catch (err) {} }
            startTicker();
            if (typeof opts.onReady === 'function') { try { opts.onReady(e); } catch (err) {} }
          },
          onStateChange,
          onError: (e) => {
            const url = (ytPlayer && typeof ytPlayer.getVideoUrl === 'function')
              ? ytPlayer.getVideoUrl()
              : 'https://www.youtube.com/watch?v=' + videoId;
            showError(e.data, url);
            if (typeof opts.onError === 'function') { try { opts.onError(e.data); } catch (err) {} }
          },
        },
      });
    });

    // ---------- Instance handle ----------
    const instance = {
      get player() { return ytPlayer; },
      element: frame,
      destroy() {
        if (destroyed) return;
        destroyed = true;
        if (ticker) { clearInterval(ticker); ticker = null; }
        if (ytPlayer && typeof ytPlayer.destroy === 'function') {
          try { ytPlayer.destroy(); } catch (e) {}
        }
        ytPlayer = null;
        if (container) container.innerHTML = '';
        if (current === instance) current = null;
        if (typeof opts.onClose === 'function') { try { opts.onClose(); } catch (e) {} }
      },
    };
    current = instance;
    return instance;
  }

  function destroy() { if (current) current.destroy(); }
  function isActive() { return !!current; }

  window.OritPlayer = { mount, destroy, isActive };
})();