/**
 * True on iPhone and iPad, in any browser: they all use Safari's engine (WebKit), which gives a page much less
 * memory than Chrome on Android. iPadOS reports itself as a Mac, so a touch screen tells them apart.
 */
export function isAppleMobile(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}
