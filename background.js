// Netflix Player Pro — Background Service Worker (Smart Router)

function activateExtension(tab) {
  if (!tab || !tab.url) return;

  if (!tab.url.includes('netflix.com')) {
    console.log('[NPP] Bukan halaman Netflix, diabaikan.');
    return;
  }

  const isWatchPage = /netflix\.com\/watch\//.test(tab.url);
  const mode = isWatchPage ? 'FULL_MODE' : 'OVERLAY_ONLY';

  console.log(`[NPP] Mode: ${mode} | URL: ${tab.url}`);

  chrome.tabs.sendMessage(tab.id, { action: 'ACTIVATE', mode: mode })
    .catch(() => {
      console.log('[NPP] Content script belum siap, inject manual...');
      chrome.scripting.insertCSS({
        target: { tabId: tab.id },
        files: ['modules/custom-player.css']
      }).catch(() => {});

      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        world: 'MAIN',
        files: ['modules/netflix-api.js']
      }).catch(() => {});

      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: [
          'modules/overlay-hider.js',
          'modules/custom-player.js',
          'modules/lr-proxy.js',
          'content.js'
        ]
      }).then(() => {
        setTimeout(() => {
          chrome.tabs.sendMessage(tab.id, { action: 'ACTIVATE', mode: mode });
        }, 300);
      }).catch(e => console.error('[NPP] Gagal inject:', e));
    });
}

// Shortcut keyboard
chrome.commands.onCommand.addListener((command) => {
  if (command === 'activate') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) activateExtension(tabs[0]);
    });
  }
});

// Action button (klik ikon di address bar = sama dengan shortcut)
chrome.action.onClicked.addListener((tab) => {
  activateExtension(tab);
});