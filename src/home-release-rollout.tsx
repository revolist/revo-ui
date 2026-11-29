import { useState } from 'preact/hooks';
import { Legend, Popover, TimelineTrack } from '@revolist/ui/preact';
import { Select } from '@revolist/ui/select';
import { componentHref } from './routing';
import {
  columns,
  describe,
  formatTime,
  lanes,
  now,
  range,
  rows as initialRows,
  states,
  type RolloutState,
} from './release-timeline-example';

export function HomeReleaseRollout() {
  const [filter, setFilter] = useState<RolloutState | 'all'>('all');
  const [selection, setSelection] = useState<{
    id: string | number;
    anchor: HTMLButtonElement;
  }>();
  const visibleRows = initialRows.filter(
    ({ event }) => filter === 'all' || event.state === filter,
  );
  const selected = visibleRows.find(({ id }) => id === selection?.id)?.event;

  return (
    <article
      class="home-widget home-release-rollout"
      aria-labelledby="home-rollout-title"
    >
      <div class="widget-caption">
        <span>Release rollout</span>
        <a href={componentHref('timeline-track')}>Timeline track</a>
      </div>
      <div class="home-rollout-heading">
        <div>
          <h3 id="home-rollout-title">A clearer view of every release.</h3>
          <p>Explore each stage and keep your rollout moving.</p>
        </div>
        <Select
          aria-label="Filter rollout stages"
          value={filter}
          onValueChange={(value) => {
            setSelection(undefined);
            setFilter(value as RolloutState | 'all');
          }}
        >
          <option value="all">All stages</option>
          <option value="active">Active</option>
          <option value="complete">Completed</option>
          <option value="paused">Paused</option>
        </Select>
      </div>
      <div class="release-timeline-demo">
        <TimelineTrack
          rows={visibleRows}
          lanes={lanes}
          columns={columns}
          marker={{ value: now, label: `Now · ${formatTime(now)}` }}
          range={range}
          readOnly
          tooltip={false}
          labels={{ preview: 'Release rollout by service' }}
          getTooltip={describe}
          onEventActivate={(id, anchor) => setSelection({ id, anchor })}
        />
        <p class="home-rollout-scroll-hint">
          Scroll to explore the full timeline.
        </p>
        <Legend
          label="Rollout status"
          className="release-timeline-legend"
          items={Object.entries(states).map(([id, state]) => ({
            id,
            label: state.label,
            color: state.color,
            className: id === 'paused' ? 'release-timeline-paused' : undefined,
          }))}
        />
      </div>
      <Popover
        open={!!selected}
        anchor={selection?.anchor ?? null}
        onClose={() => setSelection(undefined)}
        label="Rollout details"
      >
        {selected && (
          <dl class="release-timeline-details">
            <dt>Stage</dt>
            <dd>{selected.stage}</dd>
            <dt>Status</dt>
            <dd>{states[selected.state].label}</dd>
            <dt>Started</dt>
            <dd>{formatTime(selected.start)}</dd>
            <dt>
              {selected.state === 'active'
                ? 'Observed through'
                : selected.state === 'paused'
                  ? 'Paused at'
                  : 'Finished'}
            </dt>
            <dd>{formatTime(selected.end)}</dd>
            {selected.note && (
              <>
                <dt>Note</dt>
                <dd>{selected.note}</dd>
              </>
            )}
          </dl>
        )}
      </Popover>
    </article>
  );
}
