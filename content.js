// Netflix Player Pro — Content Script Orchestrator
(function () {
  'use strict';

  const NPP = (window.NetflixPlayerPro = window.NetflixPlayerPro || {});

  let playerInstance = null;
  let lrProxyInstance = null;
  let lastAutoActivatedUrl = null;

  function activate(mode) {
    // -- OVERLAY_ONLY: hanya hapus overlay --
    if (mode === 'OVERLAY_ONLY') {
      if (NPP.hideOverlay) {
        NPP.hideOverlay();
        console.log('[NPP] Mode OVERLAY_ONLY selesai.');
      }
      return;
    }

    // -- FULL_MODE: overlay + Custom Player + LR Proxy --
    if (mode === 'FULL_MODE') {
      if (NPP.hideOverlay) NPP.hideOverlay();

      // Jika elemen <video> lama sudah terlepas dari DOM (navigasi SPA), buat ulang instance
      if (playerInstance && (!playerInstance.video || !playerInstance.video.isConnected)) {
        playerInstance = null;
        lrProxyInstance = null;
      }

      // Inject Custom Player (sekali per video)
      if (!playerInstance && NPP.CustomPlayer) {
        playerInstance = new NPP.CustomPlayer();
        console.log('[NPP] Custom Player Pro diaktifkan.');
      } else if (playerInstance) {
        playerInstance.show();
        console.log('[NPP] Custom Player Pro ditampilkan kembali.');
      }

      // Inject Language Reactor Proxy (sekali per player)
      if (!lrProxyInstance && NPP.LRProxy && playerInstance) {
        lrProxyInstance = new NPP.LRProxy(playerInstance);
        console.log('[NPP] Language Reactor Proxy diaktifkan.');
      }
    }
  }

  function tryAutoActivateWatch() {
    const url = window.location.href;
    const isWatchPage = /netflix\.com\/watch\//.test(url);

    if (!isWatchPage) {
      lastAutoActivatedUrl = null;
      if (playerInstance && playerInstance.el && playerInstance.el.root) {
        playerInstance.hide();
      }
      return;
    }

    if (lastAutoActivatedUrl === url) return;

    const video = document.querySelector('video');
    if (video) {
      lastAutoActivatedUrl = url;
      activate('FULL_MODE');
    }
  }

  function startAutoWatchObserver() {
    let scheduled = false;
    const scheduleCheck = () => {
      if (scheduled) return;
      scheduled = true;
      setTimeout(() => {
        scheduled = false;
        tryAutoActivateWatch();
      }, 300);
    };

    window.addEventListener('popstate', scheduleCheck);

    if (document.body) {
      tryAutoActivateWatch();
      const observer = new MutationObserver(scheduleCheck);
      observer.observe(document.body, { childList: true, subtree: true });
    } else {
      document.addEventListener('DOMContentLoaded', () => {
        tryAutoActivateWatch();
        const observer = new MutationObserver(scheduleCheck);
        observer.observe(document.body, { childList: true, subtree: true });
      }, { once: true });
    }
  }

  function toggleWithKey() {
    const isWatchPage = /netflix\.com\/watch\//.test(window.location.href);
    if (!isWatchPage) {
      activate('OVERLAY_ONLY');
      return;
    }

    if (!playerInstance || !playerInstance.video || !playerInstance.video.isConnected) {
      lastAutoActivatedUrl = window.location.href;
      activate('FULL_MODE');
      return;
    }

    const isHidden =
      playerInstance.el &&
      playerInstance.el.root &&
      playerInstance.el.root.style.display === 'none';

    if (isHidden) {
      if (NPP.hideOverlay) NPP.hideOverlay();
      playerInstance.show();
      console.log('[NPP] Custom Player Pro ditampilkan (H).');
    } else {
      playerInstance.hide();
      console.log('[NPP] Custom Player Pro disembunyikan (H).');
    }
  }

  document.addEventListener('keydown', (ev) => {
    if (ev.repeat || ev.ctrlKey || ev.altKey || ev.metaKey) return;
    const tag = ev.target && ev.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (ev.target && ev.target.isContentEditable)) {
      return;
    }

    if (ev.key.toLowerCase() === 'h') {
      ev.preventDefault();
      ev.stopPropagation();
      toggleWithKey();
    }
  }, true);

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action !== 'ACTIVATE') return;

    console.log(`[NPP] Pesan diterima: ${message.mode}`);
    if (message.mode === 'FULL_MODE') {
      lastAutoActivatedUrl = window.location.href;
    }
    activate(message.mode);
    sendResponse({ status: 'ok' });
  });

  startAutoWatchObserver();
  console.log('[NPP] Content script loaded (auto-watch aktif).');
})();
