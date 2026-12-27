// A stand-in for YouTube's player, and an answer to show, for the unit tests
import { vi } from 'vitest';

export const ANSWER = {
  id: 'haydn-lark',
  title: { ca: 'Alosa', en: 'Lark' },
  catalogue: 'Op. 64/5',
  composer: 'Joseph Haydn',
  born: 1732,
  died: 1809,
  region: ['Àustria i Suïssa'],
  period: 'tarda',
  genre: 'Cambra',
  instruments: ['Violí', 'Viola'],
  performers: ['A Quartet', 'B'],
  label: 'Discs',
  year: 1990,
  movements: { ca: ['Alegre', '<b>Lent</b>'], en: ['Fast', 'Slow', 'Fast'] },
};

export function fakeYouTube() {
  document.head.innerHTML = '';
  let events;
  const fake = {
    played: [],
    stopped: 0,
    scripts: () => [...document.head.querySelectorAll('script[src*="youtube.com"]')],
    /** YouTube's script has arrived, and its player is ready */
    load() {
      window.onYouTubeIframeAPIReady();
      events.onReady();
    },
    state: (data) => events.onStateChange({ data }),
    fail: (data = 5) => events.onError({ data }),
    muted: false,
    volume: 50,
  };
  class Player {
    constructor(element, options) {
      Object.assign(fake, { element, options });
      events = options.events;
    }
    loadVideoById(video) {
      fake.played.push(video);
    }
    isMuted() {
      return fake.muted;
    }
    getVolume() {
      return fake.volume;
    }
    stopVideo() {
      fake.stopped += 1;
    }
  }
  vi.stubGlobal('YT', { Player });
  return fake;
}
