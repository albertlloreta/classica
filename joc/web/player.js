// YouTube's own player, which stays visible and with nothing in front of it
import { FAILED, HIDDEN, MUTED, PLAYING, READY } from './shared/screens.js';

const YOUTUBE = 'https://www.youtube.com/iframe_api';
const STATE = { ended: 0, playing: 1 }; // YT.PlayerState
// Errors that will happen again: the video is gone, or can't be played on other sites or here.
// The rest may be a passing problem
const LASTING = new Set([100, 101, 150]);

/**
 * Puts the player in place of an element. It is null if YouTube can't be loaded.
 * blocked is the memory of the videos that can't be played (web/blocked.js).
 */
export function createPlayer(id, blocked) {
  return new Promise((done) => {
    window.onYouTubeIframeAPIReady = () => {
      let videos, part;
      let status = READY;
      const start = (n) => {
        part = n % videos.length;
        youtube.loadVideoById(videos[part]);
      };
      const youtube = new window.YT.Player(id, {
        host: 'https://www.youtube-nocookie.com',
        width: 320,
        height: 320,
        playerVars: { playsinline: 1, rel: 0, origin: location.origin },
        events: {
          onReady: () => done({ play, status: currentStatus }),
          onStateChange({ data }) {
            if (data === STATE.playing) status = PLAYING;
            if (data === STATE.ended) start(part + 1);
          },
          // Goes on without that part, if there are others
          onError({ data }) {
            if (LASTING.has(data)) blocked.add(videos[part]);
            videos = videos.toSpliced(part, 1);
            if (videos.length) start(part);
            else status = FAILED;
          },
        },
      });

      /** Plays all the parts in order, again and again */
      function play(list) {
        videos = list.filter((video) => !blocked.has(video));
        status = list.length && !videos.length ? FAILED : READY;
        if (videos.length) start(0);
        else youtube.stopVideo();
      }

      /** One of web/shared/screens.js, with what needs attention first */
      function currentStatus() {
        if (document.hidden) return HIDDEN;
        const muted = youtube.isMuted() || !youtube.getVolume();
        return status === PLAYING && muted ? MUTED : status;
      }
    };
    const script = document.createElement('script');
    script.src = YOUTUBE;
    script.onerror = () => done(null);
    document.head.append(script);
  });
}
