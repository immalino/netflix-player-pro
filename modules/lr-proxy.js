// Netflix Player Pro — Language Reactor Proxy Module
// Directly clicks LLN DOM buttons for prev/next/repeat subtitle
(function () {
  'use strict';
  const NPP = (window.NetflixPlayerPro = window.NetflixPlayerPro || {});

  /* =========================================================
     LLN Button Selectors (actual DOM elements from Language Reactor)
     ========================================================= */
  const LLN_BUTTONS = {
    previous: '.lln-prev-sub-btn',
    repeat:   '.lln-repeat-sub-btn',
    next:     '.lln-next-sub-btn',
  };

  const LLN_KEYS = {
    previous: { key: 'a', code: 'KeyA', keyCode: 65 },
    repeat:   { key: 's', code: 'KeyS', keyCode: 83 },
    next:     { key: 'd', code: 'KeyD', keyCode: 68 },
  };

  /* =========================================================
     LRProxy class
     ========================================================= */
  class LRProxy {
    constructor(playerInstance) {
      this.player = playerInstance;
      this.detected = false;
      this.observer = null;
      this.scanAttempts = 0;

      this._detect();
      this._startObserver();
      this._bindButtons();
    }

    /* -------------------------------------------------------
       Detect Language Reactor in DOM
       ------------------------------------------------------- */
    _detect() {
      const selectors = [
        '#language-reactor-root',
        '[id*="language-reactor"]',
        '[class*="language-reactor"]',
        '#lln-root',
        '#lln-container',
        '[data-lr-root]',
      ];

      for (const selector of selectors) {
        try {
          if (document.querySelector(selector)) {
            this.detected = true;
            console.log('[NPP] Language Reactor terdeteksi:', selector);
            this._onDetected();
            return true;
          }
        } catch (e) { /* invalid selector */ }
      }

      // Check for LLN elements (subtitle panel, control buttons)
      const possibleLR = document.querySelector(
        '.lln-prev-sub-btn, .lln-next-sub-btn, .lln-repeat-sub-btn, [class*="lln"], [class*="language-reactor"]'
      );
      if (possibleLR) {
        this.detected = true;
        console.log('[NPP] Language Reactor terdeteksi (LLN buttons found)');
        this._onDetected();
        return true;
      }

      return false;
    }

    /* -------------------------------------------------------
       MutationObserver + Interval: detect LR loaded later
       ------------------------------------------------------- */
    _startObserver() {
      if (this.detected) return;

      let scheduled = false;
      const check = () => {
        scheduled = false;
        if (this.detected) return;
        if (this._detect()) {
          if (this.observer) this.observer.disconnect();
          clearInterval(this._detectInterval);
        }
      };

      this.observer = new MutationObserver(() => {
        if (this.detected || scheduled) return;
        scheduled = true;
        setTimeout(check, 300);
      });

      if (document.body) {
        this.observer.observe(document.body, { childList: true, subtree: true });
      }

      this._detectInterval = setInterval(check, 1000);
      setTimeout(() => {
        if (this.observer) this.observer.disconnect();
        clearInterval(this._detectInterval);
      }, 30000);
    }

    /* -------------------------------------------------------
       When LR detected: show proxy buttons in player
       ------------------------------------------------------- */
    _onDetected() {
      if (!this.player || !this.player.el) return;
      const lrCtrl = this.player.el.lrCtrl;
      if (lrCtrl) lrCtrl.style.display = 'flex';
      const lrInfo = this.player.el.lrInfo;
      if (lrInfo) lrInfo.classList.remove('visible');
      console.log('[NPP] LR control buttons activated.');
    }

    /* -------------------------------------------------------
       Click an LLN button directly in the DOM
       This is the same approach LLN uses internally —
       their own prev/next/repeat buttons work, so we just click them.
       ------------------------------------------------------- */
    _clickLLNButton(selector) {
      const btn = document.querySelector(selector);
      if (btn) {
        btn.click();
        console.log('[NPP] Clicked LLN button:', selector);
        return true;
      }
      console.warn('[NPP] LLN button not found:', selector);
      return false;
    }

    _triggerLR(action) {
      if (this._clickLLNButton(LLN_BUTTONS[action])) return true;

      const k = LLN_KEYS[action];
      if (!k) return false;

      const opts = {
        key: k.key,
        code: k.code,
        keyCode: k.keyCode,
        which: k.keyCode,
        bubbles: true,
        cancelable: true,
      };
      document.dispatchEvent(new KeyboardEvent('keydown', opts));
      document.dispatchEvent(new KeyboardEvent('keyup', opts));
      console.log('[NPP] Fallback LR shortcut dispatched:', k.key);
      return true;
    }

    /* -------------------------------------------------------
       Bind proxy buttons in Custom Player to LLN DOM clicks
       ------------------------------------------------------- */
    _bindButtons() {
      if (!this.player || !this.player.el) return;

      // Previous Subtitle → click .lln-prev-sub-btn (fallback: 'a')
      this.player.el.lrPrev.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (!this.detected && !this._detect()) { this._showLRInfo(); return; }
        this._triggerLR('previous');
      });

      // Replay Subtitle → click .lln-repeat-sub-btn (fallback: 's')
      this.player.el.lrReplay.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (!this.detected && !this._detect()) { this._showLRInfo(); return; }
        this._triggerLR('repeat');
      });

      // Next Subtitle → click .lln-next-sub-btn (fallback: 'd')
      this.player.el.lrNext.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (!this.detected && !this._detect()) { this._showLRInfo(); return; }
        this._triggerLR('next');
      });
    }

    /* -------------------------------------------------------
       Click LR settings/gear button
       ------------------------------------------------------- */
    _clickLRSettings() {
      // Primary: exact LLN settings button
      const settingsBtn = document.querySelector('.lln-vv-options-btn');
      if (settingsBtn) {
        settingsBtn.click();
        console.log('[NPP] LR Settings clicked: .lln-vv-options-btn');
        return;
      }

      // Fallback selectors
      const fallbacks = [
        '[data-tippy-content="Settings"]',
        '.lln-vv-toolbar-btn svg',
      ];
      for (const sel of fallbacks) {
        try {
          const btn = document.querySelector(sel);
          if (btn) {
            (btn.closest('.lln-vv-toolbar-btn') || btn).click();
            console.log('[NPP] LR Settings clicked:', sel);
            return;
          }
        } catch (e) { /* skip */ }
      }

      console.warn('[NPP] LR settings button not found.');
    }

    /* -------------------------------------------------------
       Show info that LR is not installed
       ------------------------------------------------------- */
    _showLRInfo() {
      const info = this.player.el.lrInfo;
      if (!info) return;
      info.classList.add('visible');
      clearTimeout(this._infoTimer);
      this._infoTimer = setTimeout(() => info.classList.remove('visible'), 3000);
    }
  }

  NPP.LRProxy = LRProxy;
})();
