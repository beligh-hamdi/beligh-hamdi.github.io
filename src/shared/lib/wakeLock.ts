interface WakeLockSentinelLike {
  release(): Promise<void>;
}

type WakeLockNavigator = Navigator & {
  wakeLock?: { request(type: 'screen'): Promise<WakeLockSentinelLike> };
};

/**
 * Keeps the screen on (Screen Wake Lock API) until the returned function is called. The browser drops the lock
 * when the page is hidden, so it is asked for again when the page comes back. Does nothing where unsupported.
 */
export function keepScreenAwake(): () => void {
  const nav = (typeof navigator === 'undefined' ? undefined : navigator) as WakeLockNavigator | undefined;
  const wakeLock = nav?.wakeLock;
  if (!wakeLock) return () => undefined;
  let active = true;
  let sentinel: WakeLockSentinelLike | null = null;
  const acquire = () => {
    if (!active || document.visibilityState !== 'visible') return;
    wakeLock
      .request('screen')
      .then((lock) => {
        if (active) sentinel = lock;
        else void lock.release().catch(() => undefined);
      })
      .catch(() => undefined);
  };
  document.addEventListener('visibilitychange', acquire);
  acquire();
  return () => {
    active = false;
    document.removeEventListener('visibilitychange', acquire);
    void sentinel?.release().catch(() => undefined);
    sentinel = null;
  };
}
