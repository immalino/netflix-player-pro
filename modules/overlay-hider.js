// Netflix Player Pro — Overlay Hider Module
(function () {
  'use strict';

  const NPP = (window.NetflixPlayerPro = window.NetflixPlayerPro || {});

  NPP.hideOverlay = function (onlyIfFound = false) {
    // 1. Hapus overlay merah Netflix Household
    const overlaySelectors = [
      'body > div:has([data-uia="EBI_MOBILE_WATCH_TEMPORARILY"])',
      'body > div:has(.nf-modal)',
      '[data-uia="EBI_MOBILE_WATCH_TEMPORARILY"]',
      '.nf-modal-container',
    ];

    let removedCount = 0;
    overlaySelectors.forEach((selector) => {
      try {
        document.querySelectorAll(selector).forEach((el) => {
          el.remove();
          removedCount++;
          console.log('[NPP] Overlay dihapus:', selector);
        });
      } catch (e) {
        /* :has() fallback */
      }
    });

    if (onlyIfFound && removedCount === 0) {
      return false;
    }

    // 2. Hapus tameng kaca (pointer-events lock)
    document
      .querySelectorAll(
        '.watch-video, .nfp-video-player-container, .sizing-wrapper'
      )
      .forEach((el) => {
        el.style.pointerEvents = 'auto';
        el.classList.remove('inactive', 'nfp-is-interstitial-active');
      });

    // 3. Force CSS interaktif
    if (!document.getElementById('npp-force-styles')) {
      const style = document.createElement('style');
      style.id = 'npp-force-styles';
      style.textContent = `
        .watch-video, .nfp-video-player-container {
          pointer-events: auto !important;
          cursor: default !important;
        }
      `;
      document.head.appendChild(style);
    }

    // 4. Paksa video play
    const video = document.querySelector('video');
    if (video && video.paused) {
      video.play().catch(() => {});
    }

    // 5. Reset body overflow
    document.body.style.overflow = 'auto';

    console.log('[NPP] Overlay hider selesai.');
    return true;
  };

  NPP.startOverlayObserver = function () {
    if (window.__NPP_OVERLAY_OBSERVER__) return;

    let scheduled = false;
    const checkAndHide = () => {
      scheduled = false;
      NPP.hideOverlay(true);
    };

    const observer = new MutationObserver((mutations) => {
      if (scheduled) return;
      const hasAddedNodes = mutations.some((m) => m.addedNodes && m.addedNodes.length > 0);
      if (!hasAddedNodes) return;

      scheduled = true;
      setTimeout(checkAndHide, 100);
    });

    const start = () => {
      if (!document.body) return;
      NPP.hideOverlay(true);
      observer.observe(document.body, { childList: true, subtree: true });
      window.__NPP_OVERLAY_OBSERVER__ = observer;
      console.log('[NPP] Auto overlay hider aktif.');
    };

    if (document.body) {
      start();
    } else {
      document.addEventListener('DOMContentLoaded', start, { once: true });
    }
  };

  NPP.startOverlayObserver();
})();
