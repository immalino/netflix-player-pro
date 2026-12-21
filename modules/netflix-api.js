// Netflix Player Pro — Netflix API Bridge
// Runs in MAIN world (page context) to access netflix.* globals
// Communicates with content script via window.postMessage
(function () {
  'use strict';

  if (window.__NPP_API_BRIDGE_LOADED__) return;
  window.__NPP_API_BRIDGE_LOADED__ = true;

  function getPlayer() {
    try {
      var vp = netflix.appContext.state.playerApp.getAPI().videoPlayer;
      var sid = vp.getAllPlayerSessionIds()[0];
      return vp.getVideoPlayerBySessionId(sid);
    } catch (e) {
      return null;
    }
  }

  window.addEventListener('message', function (event) {
    if (!event.data || event.data.source !== 'NPP') return;

    if (event.data.type === 'NPP_SEEK') {
      try {
        var player = getPlayer();
        if (player) {
          player.seek(event.data.timeMs);
        } else {
          document.querySelector('video').currentTime = event.data.timeMs / 1000;
        }
      } catch (e) {
        console.warn('[NPP] Netflix seek failed:', e);
        try {
          document.querySelector('video').currentTime = event.data.timeMs / 1000;
        } catch (e2) {}
      }
    }

    if (event.data.type === 'NPP_GET_TRACKS') {
      try {
        var player = getPlayer();
        if (!player) {
          window.postMessage({ source: 'NPP', type: 'NPP_TRACKS_RESULT', tracks: null, error: 'Player not found' }, '*');
          return;
        }

        var textTracks = player.getTextTrackList();
        var audioTracks = player.getAudioTrackList();
        var currentTextTrack = player.getTextTrack();

        var result = {
          textTracks: textTracks.map(function (t) {
            return {
              trackId: t.trackId,
              bcp47: t.bcp47,
              displayName: t.displayName,
              language: t.language,
              kind: t.kind,
              rawTrackType: t.rawTrackType,
              isForced: !!t.isForced,
              isSelected: currentTextTrack && currentTextTrack.trackId === t.trackId,
            };
          }),
          audioTracks: audioTracks.map(function (t) {
            return {
              trackId: t.trackId,
              bcp47: t.bcp47,
              displayName: t.displayName,
              language: t.language,
              kind: t.kind,
              rawTrackType: t.rawTrackType,
              isSelected: false,
            };
          }),
        };

        // Mark the selected audio track
        try {
          var currentAudio = player.getAudioTrack();
          if (currentAudio) {
            result.audioTracks.forEach(function (t) {
              t.isSelected = t.trackId === currentAudio.trackId;
            });
          }
        } catch (e) {}

        window.postMessage({ source: 'NPP', type: 'NPP_TRACKS_RESULT', tracks: result }, '*');
      } catch (e) {
        console.warn('[NPP] Get tracks failed:', e);
        window.postMessage({ source: 'NPP', type: 'NPP_TRACKS_RESULT', tracks: null, error: e.message }, '*');
      }
    }

    if (event.data.type === 'NPP_SET_TEXT_TRACK') {
      try {
        var player = getPlayer();
        if (player) {
          if (event.data.trackId === 'OFF') {
            // Turn off subtitles
            player.setTextTrack({});
            if (typeof player.setTimedTextVisibility === 'function') {
              player.setTimedTextVisibility(false);
            }
          } else {
            var textTracks = player.getTextTrackList();
            var track = textTracks.find(function (t) { return t.trackId === event.data.trackId; });
            if (track) {
              player.setTextTrack(track);
              if (typeof player.setTimedTextVisibility === 'function') {
                player.setTimedTextVisibility(true);
              }
              console.log('[NPP] Subtitle switched to:', track.displayName);
            }
          }
        }
      } catch (e) {
        console.warn('[NPP] Set text track failed:', e);
      }
    }

    if (event.data.type === 'NPP_SET_AUDIO_TRACK') {
      try {
        var player = getPlayer();
        if (player) {
          var audioTracks = player.getAudioTrackList();
          var track = audioTracks.find(function (t) { return t.trackId === event.data.trackId; });
          if (track) {
            player.setAudioTrack(track);
            console.log('[NPP] Audio switched to:', track.displayName);
          }
        }
      } catch (e) {
        console.warn('[NPP] Set audio track failed:', e);
      }
    }
  });

  console.log('[NPP] Netflix API bridge loaded (MAIN world).');
})();

