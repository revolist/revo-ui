import { h } from 'preact';
import { useState } from 'preact/hooks';
import {
  ActivityTimeline,
  type ActivityTimelineEntry,
} from '../activity-timeline';
import { Badge } from '../controls';
import { createControlId } from '../core/control-id';
import { Input } from '../native-control';
import { HistoryEntryAvatar, type HistoryEntry } from './history-parts';

interface VersionTimelineProps {
  label: string;
  currentLabel: string;
  versions: readonly HistoryEntry[];
  currentId: string | undefined;
  selectedId: string;
  onSelect: (id: string) => void;
}

export function VersionTimeline({
  label,
  currentLabel,
  versions,
  currentId,
  selectedId,
  onSelect,
}: VersionTimelineProps) {
  const [name] = useState(() => createControlId('rv-history-versions'));
  const entries = versions.map<ActivityTimelineEntry>((entry) => {
    const isCurrent = entry.id === currentId;
    return {
      id: entry.id,
      avatar: entry.author ? (
        <HistoryEntryAvatar entry={entry} size={24} />
      ) : (
        <span class="rv-history-version-marker" aria-hidden="true" />
      ),
      timestamp: null,
      state: isCurrent ? 'current' : undefined,
      content: (
        <VersionOption
          entry={entry}
          name={name}
          checked={entry.id === selectedId}
          badge={isCurrent ? currentLabel : undefined}
          onSelect={onSelect}
        />
      ),
    };
  });

  return (
    <fieldset class="rv-history-versions" data-part="versions">
      <legend>{label}</legend>
      <ActivityTimeline label={label} entries={entries} />
    </fieldset>
  );
}

function VersionOption({
  entry,
  name,
  checked,
  badge,
  onSelect,
}: {
  entry: HistoryEntry;
  name: string;
  checked: boolean;
  badge?: string;
  onSelect: (id: string) => void;
}) {
  return (
    <label data-part="option">
      <Input
        type="radio"
        data-part="input"
        name={name}
        checked={checked}
        onChange={() => onSelect(entry.id)}
      />
      <span class="rv-history-entry-label">
        <span class="rv-history-entry-title">
          <strong>{entry.title}</strong>
          {badge && (
            <Badge variant="solid" shape="rounded">
              {badge}
            </Badge>
          )}
        </span>
        <span class="rv-history-entry-meta">
          {entry.author && <span data-part="author">{entry.author}</span>}
          <time dateTime={entry.dateTime}>{entry.dateLabel}</time>
        </span>
      </span>
    </label>
  );
}
