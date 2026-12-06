import { useSyncExternalStore } from 'react';

/**
 * Shared PWA install state.
 *
 * `beforeinstallprompt` can fire before any component mounts, so the event is
 * captured once at module load and shared by the install banner and the header
 * install button via `useSyncExternalStore`.
 */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export interface PwaInstallState {
  /** Chromium-style install prompt is available. */
  canPrompt: boolean;
  /** iOS / iPadOS Safari: no prompt API, the user must use "Add to Home Screen". */
  needsManualInstall: boolean;
  /** Already running as an installed app (or just installed). */
  installed: boolean;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let installedThisSession = false;
let snapshot: PwaInstallState = computeSnapshot();
const listeners = new Set<() => void>();

function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    window.matchMedia?.('(display-mode: fullscreen)').matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIosSafari(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  const isIos =
    /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isOtherBrowser = /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  return isIos && !isOtherBrowser;
}

function computeSnapshot(): PwaInstallState {
  const installed = installedThisSession || isStandalone();
  return {
    canPrompt: !installed && deferredPrompt !== null,
    needsManualInstall: !installed && deferredPrompt === null && isIosSafari(),
    installed,
  };
}

function emit() {
  snapshot = computeSnapshot();
  listeners.forEach((listener) => listener());
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installedThisSession = true;
    emit();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Opens the browser install dialog. Resolves to the user's choice, or `unavailable`. */
export async function promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  const promptEvent = deferredPrompt;
  if (!promptEvent) return 'unavailable';
  // The event can only be used once.
  deferredPrompt = null;
  emit();
  await promptEvent.prompt();
  const { outcome } = await promptEvent.userChoice;
  if (outcome === 'accepted') {
    installedThisSession = true;
    emit();
  }
  return outcome;
}

export function usePwaInstall(): PwaInstallState {
  return useSyncExternalStore(subscribe, () => snapshot, () => snapshot);
}
