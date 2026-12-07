import { useI18n } from '../../shared/hooks/useI18n';

/**
 * M3 Expressive loading indicator shown while the next page opens: a contained shape that morphs and spins,
 * and an indeterminate linear bar along the top edge. The shape is an indeterminate progressbar for screen
 * readers; the top bar is decorative.
 */
export function RouteLoadingIndicator() {
  const { t } = useI18n();
  return (
    <>
      <div className="m3-route-progress" aria-hidden="true">
        <span className="m3-route-progress-bar" />
      </div>
      <div
        role="progressbar"
        aria-label={t.a11y.pageLoading}
        className="pointer-events-none absolute inset-x-0 top-10 z-10 flex justify-center sm:top-16"
      >
        <span className="m3-route-loader">
          <span className="m3-expressive-loader m3-route-loader-shape" />
        </span>
      </div>
    </>
  );
}
