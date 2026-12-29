import { h, render } from 'preact';
import { DashboardBuilder } from './index';
import type { DashboardBuilderProps } from './types';

export interface MountedDashboardBuilder {
  update(props: DashboardBuilderProps): void;
  destroy(): void;
}

/** Mount into a host owned by the caller and release the builder with destroy(). */
export function mountDashboardBuilder(
  host: HTMLElement,
  props: DashboardBuilderProps,
): MountedDashboardBuilder {
  function update(next: DashboardBuilderProps) {
    render(<DashboardBuilder {...next} />, host);
  }
  update(props);
  return { update, destroy: () => render(null, host) };
}
