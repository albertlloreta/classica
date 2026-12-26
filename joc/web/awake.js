/** Keeps the screen on, in browsers that can. They forget it whenever the page is hidden */
export function keepAwake() {
  const ask = () => {
    if (document.visibilityState === 'visible')
      navigator.wakeLock?.request('screen').catch(() => {}); // for example, with a low battery
  };
  ask();
  document.addEventListener('visibilitychange', ask);
}
