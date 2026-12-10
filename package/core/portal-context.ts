import { inheritColorScheme } from './color-scheme';
import { inheritUiMotion } from './motion';

/**
 * Carries the opener's motion policy and colour scheme onto a surface that
 * leaves the opener's DOM subtree, so portals never fall back to page-level
 * styling.
 */
export function inheritPortalContext(
  source: Element | null | undefined,
  target: Element,
  theme?: string | null,
): () => void {
  const releaseMotion = inheritUiMotion(source, target);
  const releaseScheme = inheritColorScheme(source, target, theme);
  return () => {
    releaseMotion();
    releaseScheme();
  };
}
