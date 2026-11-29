import { TooltipText } from '../core/tooltip-text';
/** @jsxImportSource preact */
import { Fragment, h, type ComponentChildren, type JSX } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { useTooltip } from '../core/tooltip';
import { chartGeometry } from './geometry';
import type {
  DistributionChartDatum,
  DistributionChartTooltip,
  DistributionChartType,
  StandaloneChartProps,
} from './types';

export interface ChartPoint {
  readonly x: number;
  readonly y: number;
}

function tooltipText({ title, details = [] }: DistributionChartTooltip) {
  return [title, ...details].filter(Boolean).join('. ');
}

function defaultTooltip({ title, details = [] }: DistributionChartTooltip) {
  return (
    <>
      <strong>{title}</strong>
      {details.map((detail) => (
        <span key={detail}>{detail}</span>
      ))}
    </>
  );
}

/** Shared accessibility, focus and tooltip lifecycle for the chart primitives. */
export function ChartFrame({
  preset,
  data,
  ariaLabel,
  variant,
  height = 72,
  className = '',
  showGrid = false,
  showLabels = false,
  showValues = false,
  legend,
  formatValue = String,
  tooltip = true,
  tooltipIndicator = 'none',
  renderTooltip,
  positions,
  valuePositions,
  datumColors,
  renderDatum,
  renderLabel,
  children,
  renderSurface,
}: StandaloneChartProps & {
  variant: DistributionChartType;
  positions?: readonly ChartPoint[];
  valuePositions?: readonly number[];
  datumColors?: readonly (string | undefined)[];
  renderDatum: (
    datum: DistributionChartDatum,
    index: number,
  ) => ComponentChildren;
  renderLabel?: (
    datum: DistributionChartDatum,
    index: number,
  ) => ComponentChildren;
  children?: ComponentChildren;
  renderSurface?: (interaction: {
    show: (index: number) => void;
    hide: (index: number, event: MouseEvent) => void;
    focus: (index: number) => void;
  }) => ComponentChildren;
}) {
  const { values, max } = chartGeometry(data);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const itemRefs = useRef<Array<HTMLElement | null>>([]);
  const tooltips = useRef(
    new Map<string, { show: () => void; hide: (event: MouseEvent) => void }>(),
  );
  const activeIndex = Math.min(focusedIndex, Math.max(0, data.length - 1));

  const focusItem = (index: number) => {
    if (!data.length) return;
    const next = Math.max(0, Math.min(index, data.length - 1));
    setFocusedIndex(next);
    itemRefs.current[next]?.focus();
  };

  return (
    <div
      class={`rv-distribution-chart rv-distribution-chart--${variant} ${preset?.className ?? ''} ${className}`.trim()}
      data-part="root"
      role="group"
      aria-label={ariaLabel}
      data-empty={data.length ? undefined : 'true'}
    >
      <div
        class="rv-distribution-chart__region"
        data-part="region"
        style={
          variant === 'donut'
            ? {
                width: `min(100%, ${Math.max(40, Math.min(240, height))}px)`,
                height: 'auto',
                aspectRatio: '1',
              }
            : { height: `${Math.max(40, Math.min(240, height))}px` }
        }
      >
        {showGrid && (
          <div
            class="rv-distribution-chart__grid"
            data-part="grid"
            aria-hidden="true"
          >
            {[0, 1, 2, 3, 4].map((tick) => (
              <span key={tick} />
            ))}
          </div>
        )}
        {children}
        {renderSurface?.({
          show: (index) => tooltips.current.get(data[index]?.key)?.show(),
          hide: (index, event) =>
            tooltips.current.get(data[index]?.key)?.hide(event),
          focus: focusItem,
        })}
        <div class="rv-distribution-chart__data" data-part="data" role="list">
          {data.map((datum, index) => {
            const point = positions?.[index];
            const isBar = !point;
            return (
              <TooltipDatum
                key={datum.key}
                indicator={tooltipIndicator}
                tooltipText={tooltip ? tooltipText(datum.tooltip) : undefined}
                tooltipContent={
                  renderTooltip
                    ? renderTooltip(datum, index)
                    : defaultTooltip(datum.tooltip)
                }
                datumRef={(element) => {
                  itemRefs.current[index] = element;
                }}
                onTooltip={(handle) => {
                  tooltips.current.set(datum.key, handle);
                  return () => {
                    if (tooltips.current.get(datum.key) === handle)
                      tooltips.current.delete(datum.key);
                  };
                }}
                class={`rv-distribution-chart__datum${datum.selected ? ' is-selected' : ''}${isBar ? ' is-bar' : ' is-point'}`}
                role="listitem"
                data-part="item"
                data-state={datum.selected ? 'selected' : 'unselected'}
                tabIndex={index === activeIndex ? 0 : -1}
                aria-label={tooltipText(datum.tooltip)}
                style={{
                  '--rv-distribution-accent': datumColors?.[index],
                  ...(isBar
                    ? {}
                    : { left: `${point!.x}%`, top: `${point!.y}%` }),
                }}
                onFocus={() => setFocusedIndex(index)}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
                    event.preventDefault();
                    focusItem(index + 1);
                  } else if (
                    event.key === 'ArrowLeft' ||
                    event.key === 'ArrowUp'
                  ) {
                    event.preventDefault();
                    focusItem(index - 1);
                  } else if (event.key === 'Home') {
                    event.preventDefault();
                    focusItem(0);
                  } else if (event.key === 'End') {
                    event.preventDefault();
                    focusItem(data.length - 1);
                  }
                }}
              >
                {renderDatum(datum, index)}
                {showValues && (
                  <span
                    class="rv-distribution-chart__value"
                    style={
                      isBar
                        ? {
                            top: `${valuePositions?.[index] ?? 100 - Math.max(3, (values[index] / max) * 100)}%`,
                            transform: 'translate(-50%, -100%)',
                          }
                        : undefined
                    }
                    aria-hidden="true"
                  >
                    {formatValue(datum.value)}
                  </span>
                )}
              </TooltipDatum>
            );
          })}
        </div>
      </div>
      {showLabels && (
        <div
          class={`rv-distribution-chart__labels${variant === 'bar' ? ' is-bar' : ''}`}
          aria-hidden="true"
        >
          {data.map((datum, index) => (
            <TooltipText key={datum.key} title={datum.tooltip.title}>
              {renderLabel?.(datum, index)}
              {datum.tooltip.title}
            </TooltipText>
          ))}
        </div>
      )}
      {legend && (
        <div class="rv-distribution-chart__legend">
          <i aria-hidden="true" />
          {legend}
        </div>
      )}
    </div>
  );
}

export function ChartPlot({ children }: { children: ComponentChildren }) {
  return (
    <svg
      class="rv-distribution-chart__plot"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

function TooltipDatum({
  tooltipText,
  tooltipContent,
  indicator,
  children,
  onFocus,
  onKeyDown,
  datumRef,
  onTooltip,
  ...attributes
}: JSX.HTMLAttributes<HTMLSpanElement> & {
  tooltipText?: string;
  tooltipContent: ComponentChildren;
  datumRef: (element: HTMLSpanElement | null) => void;
  onTooltip: (handle: {
    show: () => void;
    hide: (event: MouseEvent) => void;
  }) => () => void;
  indicator: NonNullable<StandaloneChartProps['tooltipIndicator']>;
}) {
  const elementRef = useRef<HTMLSpanElement | null>(null);
  const hint = useTooltip(tooltipText ?? '', true, {
    className: `rv-distribution-chart__tooltip rv-distribution-chart__tooltip--${indicator}`,
    content: (
      <>
        {indicator !== 'none' && <i aria-hidden="true" />}
        {tooltipContent}
      </>
    ),
  });
  useLayoutEffect(() => {
    if (!tooltipText) return;
    const handle = {
      show: hint.show,
      hide: (event: MouseEvent) => {
        const element = elementRef.current;
        const root = element?.getRootNode() as
          | Document
          | ShadowRoot
          | undefined;
        if (!element || root?.activeElement !== element) hint.leave(event);
      },
    };
    return onTooltip(handle);
  });
  return (
    <span
      ref={(element) => {
        elementRef.current = element;
        datumRef(element);
      }}
      {...attributes}
      {...(tooltipText ? hint.triggerProps : {})}
      onKeyDown={(event) => {
        hint.triggerProps.onKeyDown(event);
        if (!event.defaultPrevented) onKeyDown?.(event);
      }}
      onFocus={(event) => {
        onFocus?.(event);
        if (tooltipText) hint.triggerProps.onFocus(event);
      }}
    >
      {children}
      {tooltipText && hint.tooltip}
    </span>
  );
}
