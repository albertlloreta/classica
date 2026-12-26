// YouTube's own player, which stays visible and with nothing in front of it
import { FAILED, PLAYING, READY } from './shared/screens.js';

const YOUTUBE = 'https://www.youtube.com/iframe_api';
const STATE = { ended: 0, playing: 1 }; // YT.PlayerState

/** Puts the player in place of an element. It is null if YouTube can't be loaded */
export function createPlayer(id, onStatus) {
  return new Promise((done) => {
    window.onYouTubeIframeAPIReady = () => {
      let videos, part;
      const start = (n) => {
        part = n;
        youtube.loadVideoById(videos[part]);
      };
      const youtube = new window.YT.Player(id, {
        host: 'https://www.youtube-nocookie.com',
        width: 320,
        height: 320,
        playerVars: { playsinline: 1, rel: 0, origin: location.origin },
        events: {
          onReady: () =>
            done({
              /** Plays all the parts in order, again and again */
              play(list) {
                videos = list;
                onStatus(READY);
                if (videos.length) start(0);
                else youtube.stopVideo();
              },
            }),
          onStateChange({ data }) {
            if (data === STATE.playing) onStatus(PLAYING);
            if (data === STATE.ended) start((part + 1) % videos.length);
          },
          onError: () => onStatus(FAILED),
        },
      });
    };
    const script = document.createElement('script');
    script.src = YOUTUBE;
    script.onerror = () => done(null);
    document.head.append(script);
  });
}
