import { h, type ComponentChildren } from 'preact';
import type { ClassPreset } from './presets/types';
import { ActivityMessage } from './activity-message';
/** A chronological item supplied by the host application. */
export interface ActivityTimelineEntry {
  id: string;
  avatar: ComponentChildren;
  timestamp: ComponentChildren;
  header?: ComponentChildren;
  content: ComponentChildren;
  actions?: ComponentChildren;
  details?: ComponentChildren;
  /** Optional display state for progress and milestone timelines. */
  state?: 'complete' | 'current' | 'upcoming' | 'error';
}
export interface ActivityTimelineProps {
  /** Accessible name of the timeline. */
  label: string;
  /** Events in the order supplied by the host. */
  entries: readonly ActivityTimelineEntry[];
  /** Direction of the event track. */
  orientation?: 'vertical' | 'horizontal';
  /** Optional layout for leading dates, alternating milestones, or compact events. */
  layout?: 'standard' | 'leading' | 'alternating' | 'compact';
  /** Optional presentation preset. */
  preset?: ClassPreset;
  /** Additional root class names. */
  className?: string;
}
/** Chronological activity composed from the shared ActivityMessage. */
export function ActivityTimeline({
  label,
  entries,
  orientation = 'vertical',
  layout = 'standard',
  preset,
  className = '',
}: ActivityTimelineProps) {
  // A horizontal track scrolls and its entries are usually static, so the list
  // itself takes focus to stay keyboard scrollable.
  const scrollable = orientation === 'horizontal';
  return (
    <ol
      class={`rv-activity-timeline ${preset?.className ?? ''} ${className}`}
      aria-label={label}
      tabIndex={scrollable ? 0 : undefined}
      data-part="root"
      data-orientation={orientation}
      data-layout={layout}
    >
      {entries.map((entry) => (
        <li
          key={entry.id}
          data-part="entry"
          data-state={entry.state}
          aria-current={entry.state === 'current' ? 'step' : undefined}
        >
          <div class="rv-activity-timeline-leading" data-part="leading-time">
            {entry.timestamp}
          </div>
          <ActivityMessage
            avatar={entry.avatar}
            timestamp={null}
            header={entry.header}
            actions={entry.actions}
            details={entry.details}
          >
            {entry.content}
          </ActivityMessage>
        </li>
      ))}
    </ol>
  );
}
