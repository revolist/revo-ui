import { Fragment, h, type ComponentChildren } from 'preact';
import { useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { ClassPreset } from './presets/types';
import { Button } from './controls';
import { ProgressBar } from './pickers';
import { SvgIcon, chevronDownIcon } from './icons';
import { useNavigationOverflow } from './stepper-overflow.hook';
import checkIcon from '@fortawesome/fontawesome-free/svgs/solid/check.svg?raw';

export interface WorkflowStep {
  /** Unique identifier in the workflow. */
  id: string;
  /** Visible title and accessible name of the step. */
  label: string;
  /** Localized leading label, such as the arrival time at a route stop. */
  leading?: string;
  /** Optional supporting text below the title. */
  description?: string;
  /** Localized status text displayed with this step, such as an ETA. */
  status?: string;
  /** Optional emphasis for the visible status text. */
  statusTone?: 'neutral' | 'success' | 'warning' | 'danger';
  /** Optional segment color, independent of the step status. */
  accent?: 'accent' | 'success' | 'warning' | 'danger';
  /** Override the inferred completed state when progress is non-linear. */
  completed?: boolean;
  /** Decorative replacement for the default number. */
  icon?: ComponentChildren;
  /** Keep the supplied icon visible after completion instead of a check mark. */
  keepIconOnComplete?: boolean;
  /** Decorative content for the outgoing connector, such as an in-transit icon. */
  connectorMarker?: ComponentChildren;
  /** Optional step panel, kept mounted while hidden. */
  content?: ComponentChildren;
  /** Optional content displayed below this step's navigation trigger. */
  details?: ComponentChildren;
  /** Whether navigation should skip this step. */
  disabled?: boolean;
}

export interface StepperChangeDetails {
  /** Zero-based active index. The step count denotes completion. */
  step: number;
}

export interface StepperInvalidDetails extends StepperChangeDetails {
  /** Navigation blocked by validation. */
  action: 'next' | 'set';
  /** Requested index. */
  targetStep: number;
}

export interface StepperProps {
  /** Accessible label for the workflow. */
  label: string;
  /** Steps in display order. The list determines the step count. */
  steps: readonly WorkflowStep[];
  /** Controlled ID of the active step. Without a callback, renders read-only indicators. */
  value?: string;
  /** Called when an enabled step is selected by ID. */
  onValueChange?: (id: string) => void;
  /** Controlled zero-based index. Use the step count to indicate completion. */
  step?: number;
  /** Initial zero-based index for uncontrolled use. */
  defaultStep?: number;
  /** Called with the new zero-based index, including completion. */
  onStepChange?: (details: StepperChangeDetails) => void;
  /** Called only after the selected marker animation actually finishes. */
  onSelectionAnimationEnd?: (details: StepperChangeDetails) => void;
  /** Explicit horizontal or vertical layout. Auto stacks at narrow widths. */
  orientation?: 'auto' | 'horizontal' | 'vertical';
  /** Visual presentation of the workflow navigation. */
  appearance?:
    | 'default'
    | 'dots'
    | 'phases'
    | 'segments'
    | 'chevrons'
    | 'cards'
    | 'breadcrumb'
    | 'rail'
    | 'status'
    | 'bar'
    | 'tiles';
  /** Visual treatment of horizontal chevron steps. */
  chevronStyle?: 'filled' | 'outline' | 'minimal' | 'pipeline';
  /** Optional decorative rings around circular step indicators. */
  indicatorStyle?: 'solid' | 'outlined';
  /** Place segmented navigation lines at the start or end of each step. */
  segmentPosition?: 'start' | 'end';
  /** Display a progress bar for completed steps. */
  showProgress?: boolean;
  /** Display completed progress as a bar or as one segment per step. */
  progressAppearance?: 'bar' | 'segments';
  /** Localized accessible name for the progress bar; defaults to the workflow label. */
  progressLabel?: string;
  /** Visually hide step labels while retaining their accessible names. */
  hideLabels?: boolean;
  /** Place labels beside indicators in horizontal default or dot navigation. */
  labelPlacement?: 'stacked' | 'inline';
  /** Allow a horizontal step list to scroll instead of squeezing its labels. */
  scrollable?: boolean;
  /** Presentation of the connector between steps. Dotted uses round, spaced markers. */
  connector?: 'solid' | 'dashed' | 'dotted' | 'none';
  /** Show one inline disclosure panel at a time in a vertical list. */
  layout?: 'standard' | 'accordion';
  /** Override the inherited text direction. */
  dir?: 'ltr' | 'rtl';
  /** Optional DOM identifier for the stepper. */
  id?: string;
  /** Override root, list, trigger or panel DOM IDs. */
  ids?: {
    root?: string;
    list?: string;
    triggerId?: (index: number) => string;
    contentId?: (index: number) => string;
  };
  /** Require Back and Next navigation instead of direct step activation. */
  linear?: boolean;
  /** Prevent navigation while work is in progress. */
  busy?: boolean;
  /** Show a loading indicator on the active step without disabling navigation. */
  loading?: boolean;
  /** Localized accessible loading or busy text for the current step. */
  busyLabel?: string;
  /** Optional steps may be bypassed when navigating with Back and Next. */
  isStepSkippable?: (index: number) => boolean;
  /** Check the active step before moving forward. */
  isStepValid?: (index: number) => boolean;
  /** Called when validation blocks a forward action. */
  onStepInvalid?: (details: StepperInvalidDetails) => void;
  /** Called when the workflow reaches the completion state. */
  onStepComplete?: () => void;
  /** Completion panel displayed after the final step. */
  completedContent?: ComponentChildren;
  /** Localized status announced for completed steps. */
  completedLabel?: string;
  /** Localized label for the optional Back button. */
  previousLabel?: string;
  /** Localized label for the optional Next button. */
  nextLabel?: string;
  /** Optional presentation preset. */
  preset?: ClassPreset;
  /** Additional root class names. */
  className?: string;
}

export function Stepper({
  label,
  steps,
  value,
  onValueChange,
  step,
  defaultStep = 0,
  onStepChange,
  onSelectionAnimationEnd,
  orientation = 'auto',
  appearance = 'default',
  chevronStyle = 'filled',
  indicatorStyle = 'solid',
  segmentPosition = 'start',
  showProgress = false,
  progressAppearance = 'bar',
  progressLabel,
  hideLabels = false,
  labelPlacement = 'stacked',
  scrollable = false,
  connector = 'solid',
  layout = 'standard',
  dir,
  id,
  ids,
  linear,
  busy,
  loading,
  busyLabel = 'Loading',
  isStepSkippable,
  isStepValid,
  onStepInvalid,
  onStepComplete,
  completedContent,
  previousLabel,
  nextLabel,
  completedLabel = 'Completed',
  preset,
  className = '',
}: StepperProps) {
  const generatedId = useId();
  const rootId = ids?.root ?? id ?? generatedId;
  const [localStep, setLocalStep] = useState(defaultStep);
  const [focusStep, setFocusStep] = useState<string>();
  const [inspected, setInspected] = useState<{
    active: string | undefined;
    id: string | null;
  }>();
  const root = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef<number | undefined>(undefined);
  const accordion = layout === 'accordion';
  const current =
    value !== undefined
      ? steps.findIndex((item) => item.id === value)
      : Math.max(0, Math.min(steps.length, Math.trunc(step ?? localStep)));
  const controlled = value !== undefined || step !== undefined;
  const interactive = !controlled || !!(onValueChange || onStepChange);
  const lastAnimatedStep = useRef(current);
  const pendingAnimatedStep = useRef<number | undefined>();
  useLayoutEffect(() => {
    if (lastAnimatedStep.current !== current)
      pendingAnimatedStep.current = current;
    lastAnimatedStep.current = current;
  }, [current]);
  useLayoutEffect(() => {
    const host = root.current;
    if (!host || !onSelectionAnimationEnd) return;
    const cancel = (event: AnimationEvent) => {
      const marker = event.target as HTMLElement;
      if (
        event.animationName === 'rv-stepper-marker-pop' &&
        marker.matches('.rv-stepper-number') &&
        marker.closest('.rv-stepper') === host &&
        marker.closest('[data-part="step"]')?.getAttribute('data-state') ===
          'current'
      ) {
        pendingAnimatedStep.current = undefined;
      }
    };
    host.addEventListener('animationcancel', cancel);
    return () => host.removeEventListener('animationcancel', cancel);
  }, [Boolean(onSelectionAnimationEnd)]);
  const completed = current === steps.length && steps.length > 0;
  const isCompleted = (item: WorkflowStep, index: number) =>
    index !== current && (item.completed ?? index < current);
  const completedCount = steps.filter(isCompleted).length;

  const activeId = steps[current]?.id;
  const openId =
    inspected && inspected.active === activeId ? inspected.id : activeId;

  // Keep the selected item visible within the navigation itself. Unlike
  // scrollIntoView, this never scrolls the surrounding page or another host.
  useLayoutEffect(() => {
    if (accordion || orientation !== 'horizontal') return;
    const nav = root.current?.querySelector<HTMLElement>(':scope > nav');
    if (!nav) return;
    const reveal = () => {
      const navStyle = getComputedStyle(nav);
      const overflow = navStyle.overflowX;
      if (overflow !== 'auto' && overflow !== 'scroll') return;
      const active = nav.querySelector<HTMLElement>(
        ':scope > ol > li[data-state="current"] > :is(button, span)',
      );
      if (!active || nav.scrollWidth <= nav.clientWidth) return;
      const viewport = nav.getBoundingClientRect();
      const item = active.getBoundingClientRect();
      const outside = item.left < viewport.left || item.right > viewport.right;
      const offset = !outside
        ? 0
        : navStyle.direction === 'rtl'
          ? item.right - viewport.right
          : item.left - viewport.left;
      if (offset) nav.scrollLeft += offset;
    };
    reveal();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(reveal);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [activeId, accordion, orientation, scrollable, steps.length]);

  useLayoutEffect(() => {
    if (pendingFocus.current !== current) return;
    pendingFocus.current = undefined;
    const target = completed
      ? root.current?.querySelector<HTMLElement>(
          ':scope > [data-part="body"] > [data-part="completed"]',
        )
      : root.current?.querySelector<HTMLElement>(
          ':scope > nav > ol > [data-state="current"] > :is(button, span[tabindex])',
        );
    const headers = root.current?.querySelectorAll<HTMLElement>(
      ':scope > nav > ol > li > button:not(:disabled)',
    );
    (
      target ?? (headers?.length ? headers[headers.length - 1] : undefined)
    )?.focus();
  }, [current, completed]);

  function adjacent(direction: -1 | 1) {
    for (
      let index = current + direction;
      index >= 0 && index < steps.length;
      index += direction
    ) {
      if (!steps[index].disabled && !isStepSkippable?.(index)) return index;
    }
    return direction > 0 ? steps.length : -1;
  }

  function activate(target: number, action: 'next' | 'set') {
    if (
      !interactive ||
      busy ||
      target === current ||
      target < 0 ||
      target > steps.length ||
      steps[target]?.disabled
    )
      return;
    if (
      target > current &&
      current >= 0 &&
      current < steps.length &&
      !isStepSkippable?.(current) &&
      isStepValid?.(current) === false
    ) {
      onStepInvalid?.({ step: current, action, targetStep: target });
      return;
    }
    if (accordion) {
      setInspected(undefined);
      pendingFocus.current = target;
    }
    if (!controlled) setLocalStep(target);
    const selected = steps[target];
    if (selected) onValueChange?.(selected.id);
    onStepChange?.({ step: target });
    if (target === steps.length) onStepComplete?.();
  }

  const triggerId = (index: number) =>
    ids?.triggerId?.(index) ?? `${rootId}-step-${index}`;
  const panelId = (index: number) =>
    ids?.contentId?.(index) ?? `${rootId}-panel-${index}`;
  const focusable = steps.filter((item) => !item.disabled);
  const defaultFocus =
    steps[current] && !steps[current].disabled
      ? steps[current].id
      : completed
        ? focusable.at(-1)?.id
        : focusable[0]?.id;
  const tabbable = focusable.some((item) => item.id === focusStep)
    ? focusStep
    : defaultFocus;
  const hasPanels =
    completedContent != null || steps.some((item) => item.content != null);
  const hasControls = previousLabel != null || nextLabel != null;
  const overflowing = useNavigationOverflow(
    root,
    !accordion && orientation === 'horizontal',
  );
  // Enabled step buttons keep a scrolling list keyboard reachable; busy,
  // linear and read-only lists need the navigation itself to take focus.
  const stepsTakeFocus =
    interactive && !linear && !busy && focusable.length > 0;

  const actions = hasControls && (
    <div class="rv-stepper-actions" data-part="actions">
      {previousLabel != null && (
        <Button
          disabled={!interactive || busy || adjacent(-1) < 0}
          onClick={() => activate(adjacent(-1), 'set')}
        >
          {previousLabel}
        </Button>
      )}
      {nextLabel != null && (
        <Button
          variant="primary"
          disabled={!interactive || busy || completed || !steps.length}
          onClick={() => activate(adjacent(1), 'next')}
        >
          {nextLabel}
        </Button>
      )}
    </div>
  );
  const actionsInline =
    accordion && openId === activeId && steps[current]?.content != null;

  function renderPanel(item: WorkflowStep, index: number, hidden: boolean) {
    if (item.content == null) return null;
    return (
      <section
        key={item.id}
        data-part="panel"
        id={panelId(index)}
        aria-labelledby={triggerId(index)}
        hidden={hidden}
        inert={accordion && hidden ? true : undefined}
      >
        {accordion ? (
          <div class="rv-stepper-panel-content">
            {item.content}
            {!hidden && index === current && actions}
          </div>
        ) : (
          item.content
        )}
      </section>
    );
  }

  return (
    <div
      ref={root}
      onAnimationEnd={(event) => {
        const marker = event.target as HTMLElement;
        if (
          event.animationName !== 'rv-stepper-marker-pop' ||
          pendingAnimatedStep.current !== current ||
          !marker.matches('.rv-stepper-number') ||
          marker.closest('.rv-stepper') !== root.current ||
          marker.closest('[data-part="step"]')?.getAttribute('data-state') !==
            'current'
        )
          return;
        pendingAnimatedStep.current = undefined;
        onSelectionAnimationEnd?.({ step: current });
      }}
      class={`rv-stepper ${preset?.className ?? ''} ${className}`}
      id={rootId}
      dir={dir}
      data-part="root"
      data-orientation={accordion ? 'vertical' : orientation}
      data-appearance={appearance}
      data-indicator-style={indicatorStyle}
      data-chevron-style={appearance === 'chevrons' ? chevronStyle : undefined}
      data-segment-position={
        appearance === 'segments' ? segmentPosition : undefined
      }
      data-has-leading={
        steps.some((item) => item.leading != null) ? '' : undefined
      }
      data-hide-labels={hideLabels ? '' : undefined}
      data-label-placement={labelPlacement}
      data-progress-appearance={progressAppearance}
      data-scrollable={scrollable && !accordion ? '' : undefined}
      data-connector={connector}
      data-layout={
        accordion
          ? 'accordion'
          : hasPanels || hasControls
            ? 'workflow'
            : undefined
      }
      aria-busy={busy || loading || undefined}
    >
      {showProgress && (
        <>
          <div data-part="progress" class="rv-stepper-progress">
            <ProgressBar
              ariaLabel={progressLabel ?? label}
              max={Math.max(1, steps.length)}
              value={completedCount}
            />
          </div>
          {progressAppearance === 'segments' && (
            <div
              class="rv-stepper-progress-segments"
              data-part="progress-segments"
              aria-hidden="true"
            >
              <span class="rv-stepper-progress-segment-list">
                {steps.map((item, index) => (
                  <span
                    key={item.id}
                    data-complete={isCompleted(item, index) ? '' : undefined}
                  />
                ))}
              </span>
              <span>
                {completedCount}/{steps.length}
              </span>
            </div>
          )}
        </>
      )}
      <nav
        aria-label={label}
        data-part="navigation"
        tabIndex={overflowing && !stepsTakeFocus ? 0 : undefined}
      >
        <ol
          role="list"
          id={ids?.list}
          data-part="list"
          data-orientation={accordion ? 'vertical' : orientation}
          data-connector={connector}
          class="rv-stepper-list"
          onFocusOut={(event) => {
            const related = event.relatedTarget;
            if (
              !(related instanceof Node) ||
              !event.currentTarget.contains(related)
            )
              setFocusStep(undefined);
          }}
          onKeyDown={(event) => {
            const style = getComputedStyle(event.currentTarget);
            const vertical = style.flexDirection === 'column';
            const nextKey = vertical
              ? 'ArrowDown'
              : style.direction === 'rtl'
                ? 'ArrowLeft'
                : 'ArrowRight';
            const previousKey = vertical
              ? 'ArrowUp'
              : style.direction === 'rtl'
                ? 'ArrowRight'
                : 'ArrowLeft';
            const key = event.key;
            if (
              key !== nextKey &&
              key !== previousKey &&
              key !== 'Home' &&
              key !== 'End'
            )
              return;
            const buttons = Array.from(
              event.currentTarget.querySelectorAll<HTMLButtonElement>(
                ':scope > li > button:not(:disabled)',
              ),
            );
            const index = buttons.indexOf(event.target as HTMLButtonElement);
            if (index < 0) return;
            const next =
              key === 'Home'
                ? 0
                : key === 'End'
                  ? buttons.length - 1
                  : (index + (key === nextKey ? 1 : -1) + buttons.length) %
                    buttons.length;
            event.preventDefault();
            buttons[next].focus();
          }}
        >
          {steps.map((item, index) => {
            const state =
              index === current
                ? 'current'
                : (item.completed ?? index < current)
                  ? 'complete'
                  : 'upcoming';
            const currentStep = state === 'current' ? 'step' : undefined;
            const marker =
              state === 'complete' &&
              !(appearance === 'chevrons' && chevronStyle === 'pipeline') &&
              !(item.keepIconOnComplete && item.icon != null) ? (
                <SvgIcon
                  svg={checkIcon}
                  size={12}
                  className="rv-svg-icon rv-stepper-check"
                />
              ) : (
                (item.icon ?? index + 1)
              );
            const expandable = accordion && item.content != null;
            const expanded = expandable && item.id === openId;
            const contents = (
              <>
                {item.leading && (
                  <span class="rv-stepper-leading" data-part="leading">
                    {item.leading}
                  </span>
                )}
                <span
                  class="rv-stepper-number"
                  data-part="indicator"
                  data-loading={
                    (busy || loading) && state === 'current' ? '' : undefined
                  }
                  aria-hidden="true"
                >
                  {(busy || loading || appearance === 'status') &&
                  state === 'current' ? (
                    <span class="rv-stepper-spinner" />
                  ) : (
                    marker
                  )}
                </span>
                <span data-part="step-label">
                  <span data-part="title">{item.label}</span>
                  {state === 'complete' && (
                    <span class="rv-stepper-status"> {completedLabel}</span>
                  )}
                  {(busy || loading) && state === 'current' && (
                    <span class="rv-stepper-status"> {busyLabel}</span>
                  )}
                  {item.description && (
                    <small data-part="description">{item.description}</small>
                  )}
                  {item.status && (
                    <small data-part="step-status" data-tone={item.statusTone}>
                      {item.status}
                    </small>
                  )}
                </span>
                {expandable && (
                  <SvgIcon
                    svg={chevronDownIcon}
                    size={12}
                    className="rv-svg-icon rv-stepper-chevron"
                  />
                )}
              </>
            );
            return (
              <li
                key={item.id}
                data-part="step"
                data-state={state}
                data-accent={item.accent}
              >
                {(accordion ? expandable : interactive && !linear) ? (
                  <Button
                    variant="ghost"
                    id={triggerId(index)}
                    disabled={item.disabled || (!accordion && busy)}
                    aria-current={currentStep}
                    aria-controls={
                      item.content != null ? panelId(index) : undefined
                    }
                    aria-expanded={expandable ? expanded : undefined}
                    tabIndex={accordion || tabbable === item.id ? 0 : -1}
                    onFocus={() => setFocusStep(item.id)}
                    onClick={() => {
                      if (expandable)
                        setInspected({
                          active: activeId,
                          id: expanded ? null : item.id,
                        });
                      else activate(index, 'set');
                    }}
                  >
                    {contents}
                  </Button>
                ) : (
                  <span
                    id={triggerId(index)}
                    aria-current={currentStep}
                    tabIndex={accordion && currentStep ? -1 : undefined}
                  >
                    {contents}
                  </span>
                )}
                {item.connectorMarker != null &&
                  item.connectorMarker !== false &&
                  item.connectorMarker !== '' &&
                  index < steps.length - 1 &&
                  connector !== 'none' &&
                  (appearance === 'default' || appearance === 'dots') && (
                    <span
                      class="rv-stepper-connector-marker"
                      data-part="connector-marker"
                      aria-hidden="true"
                    >
                      {item.connectorMarker}
                    </span>
                  )}
                {item.details != null && (
                  <div class="rv-stepper-step-details" data-part="step-details">
                    {item.details}
                  </div>
                )}
                {accordion && renderPanel(item, index, !expanded)}
              </li>
            );
          })}
        </ol>
      </nav>
      {(!accordion
        ? hasPanels || hasControls
        : completed || (hasControls && !actionsInline)) && (
        <div class="rv-stepper-body" data-part="body">
          {!accordion &&
            steps.map((item, index) =>
              renderPanel(item, index, index !== current),
            )}
          {completedContent != null && (
            <div
              data-part="completed"
              hidden={!completed}
              tabIndex={accordion ? -1 : undefined}
            >
              {completedContent}
            </div>
          )}
          {!actionsInline && actions}
        </div>
      )}
    </div>
  );
}
