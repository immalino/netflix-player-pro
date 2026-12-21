// Netflix Player Pro — Netflix API Bridge
// Runs in MAIN world (page context) to access netflix.* globals
// Communicates with content script via window.postMessage
(function () {
  'use strict';

  if (window.__NPP_API_BRIDGE_LOADED__) return;
  window.__NPP_API_BRIDGE_LOADED__ = true;

  function extractEpisodesFromPlayerState(videoId) {
    try {
      var vm =
        window.netflix &&
        netflix.appContext &&
        netflix.appContext.state &&
        netflix.appContext.state.playerApp &&
        netflix.appContext.state.playerApp.getState &&
        netflix.appContext.state.playerApp.getState().videoPlayer &&
        netflix.appContext.state.playerApp.getState().videoPlayer.videoMetadata;

      if (!vm) return null;

      var entry = vm[videoId] || vm[Object.keys(vm)[0]];
      if (!entry) return null;

      var meta = (entry._metadataObject && (entry._metadataObject.video || entry._metadataObject)) || {};
      var isShow = meta.type === 'show' || (Array.isArray(entry._seasons) && entry._seasons.length > 0) || (Array.isArray(meta.seasons) && meta.seasons.length > 0);
      if (!isShow) {
        return { isSeries: false, seasons: [] };
      }

      var showTitle = meta.title || '';
      var currentId = String(meta.currentEpisode || videoId);
      var rawSeasons = Array.isArray(entry._seasons) && entry._seasons.length > 0
        ? entry._seasons.map(function (s) { return s._season || s._metadata || s; })
        : (meta.seasons || []);

      var seasons = rawSeasons.map(function (s, sIdx) {
        var sNum = s.seq || (sIdx + 1);
        var sName = s.title || s.longName || ('Season ' + sNum);
        var rawEps = Array.isArray(s.episodes) ? s.episodes : [];
        var episodes = rawEps.map(function (ep, eIdx) {
          var epId = String(ep.episodeId || ep.id || '');
          var epNum = ep.seq || (eIdx + 1);
          var thumb =
            (Array.isArray(ep.thumbs) && ep.thumbs[0] && ep.thumbs[0].url) ||
            (Array.isArray(ep.stills) && ep.stills[0] && ep.stills[0].url) ||
            '';
          return {
            videoId: epId,
            season: sNum,
            episode: epNum,
            title: ep.title || ('Episode ' + epNum),
            synopsis: ep.synopsis || '',
            thumb: thumb,
            runtime: ep.runtime || ep.displayRuntime || 0,
            isCurrent: epId === currentId || epId === String(videoId)
          };
        }).filter(function (ep) { return !!ep.videoId; });

        return {
          seasonNumber: sNum,
          name: sName,
          shortName: s.shortName || ('S' + sNum),
          episodes: episodes
        };
      }).filter(function (s) { return s.episodes.length > 0; });

      return {
        isSeries: true,
        showId: String(meta.id || ''),
        showTitle: showTitle,
        seasons: seasons
      };
    } catch (e) {
      return null;
    }
  }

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

    if (event.data.type === 'NPP_GET_EPISODES') {
      try {
        var player = getPlayer();
        var match = window.location.pathname.match(/\/watch\/(\d+)/);
        var videoId = (player && typeof player.getMovieId === 'function' && String(player.getMovieId())) || (match && match[1]);

        if (!videoId) {
          window.postMessage({ source: 'NPP', type: 'NPP_EPISODES_RESULT', data: null }, '*');
          return;
        }

        var data = extractEpisodesFromPlayerState(videoId);
        window.postMessage({ source: 'NPP', type: 'NPP_EPISODES_RESULT', data: data }, '*');
      } catch (e) {
        console.warn('[NPP] Get episodes failed:', e);
        window.postMessage({ source: 'NPP', type: 'NPP_EPISODES_RESULT', data: null }, '*');
      }
    }
  });

  console.log('[NPP] Netflix API bridge loaded (MAIN world).');
})();

