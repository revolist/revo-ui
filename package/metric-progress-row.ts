import { h } from 'preact';
import { createPreactElement } from './preact-mount';
import { renderProgressBar } from './progress/bar';

export interface MetricProgressRowOptions {
  /** Visible metric label. */
  label: string;
  /** Accessible name for the progress bar. */
  meterLabel: string;
  /** Meter value. Null and non-finite values display as zero. */
  value: number | null;
  /** Upper bound of the progress scale. Invalid or non-positive values use 1. */
  maximum: number;
  /** Display-ready metric value. The host chooses how to format missing values. */
  formattedValue: string;
  /** Optional supporting text. */
  detail?: string;
  /** Additional CSS classes for the detail text. */
  detailClassName?: string;
  /** Additional CSS classes for the row. */
  className?: string;
}

/** Create a labelled metric row while leaving formatting and wording to the host. */
export function createMetricProgressRow(
  doc: Document,
  options: MetricProgressRowOptions,
): HTMLElement {
  const max =
    Number.isFinite(options.maximum) && options.maximum > 0
      ? options.maximum
      : 1;
  const value =
    typeof options.value === 'number' && Number.isFinite(options.value)
      ? options.value
      : 0;
  return createPreactElement(
    doc,
    h(
      'div',
      {
        class: ['rv-metric-progress-row', options.className]
          .filter(Boolean)
          .join(' '),
      },
      h('span', { class: 'rv-metric-progress-row__label' }, options.label),
      renderProgressBar(h, { value, max, ariaLabel: options.meterLabel }),
      h(
        'strong',
        { class: 'rv-metric-progress-row__value' },
        options.formattedValue,
      ),
      h(
        'small',
        {
          class: ['rv-metric-progress-row__detail', options.detailClassName]
            .filter(Boolean)
            .join(' '),
        },
        options.detail ?? '',
      ),
    ),
  );
}
