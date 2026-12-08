import type { RefObject } from 'preact';
import { useLayoutEffect, useState } from 'preact/hooks';

function scrollsInline(nav: HTMLElement) {
  const { overflowX } = getComputedStyle(nav);
  return (
    (overflowX === 'auto' || overflowX === 'scroll') &&
    nav.scrollWidth > nav.clientWidth
  );
}

/**
 * Whether the Stepper navigation currently scrolls horizontally. Longer or
 * shorter step content changes the overflow without resizing the navigation,
 * so it is measured after every render as well as whenever it resizes.
 */
export function useNavigationOverflow(
  root: RefObject<HTMLElement>,
  enabled: boolean,
) {
  const [overflowing, setOverflowing] = useState(false);
  const findNav = () =>
    enabled
      ? root.current?.querySelector<HTMLElement>(':scope > nav')
      : undefined;
  const measure = () => {
    const nav = findNav();
    setOverflowing(!!nav && scrollsInline(nav));
  };
  useLayoutEffect(measure);
  useLayoutEffect(() => {
    const nav = findNav();
    if (!nav || typeof ResizeObserver === 'undefined') {
      return;
    }
    const observer = new ResizeObserver(measure);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [enabled]);
  return overflowing;
}
