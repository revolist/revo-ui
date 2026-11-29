import { useState } from 'preact/hooks';
import { Badge, Button, Legend, TimelineTrack } from '@revolist/ui/preact';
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

/** A self-contained sample: all changes stay in this browser session. */
export function HomeReleaseRollout() {
  const [rows, setRows] = useState(initialRows);
  const [filter, setFilter] = useState<RolloutState | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string | number>('GW-03');
  const visibleRows = rows.filter(
    ({ event }) => filter === 'all' || event.state === filter,
  );
  const selected =
    visibleRows.find(({ id }) => id === selectedId) ?? visibleRows[0];

  const changeState = () => {
    if (!selected || selected.event.state === 'complete') return;
    const next = selected.event.state === 'active' ? 'paused' : 'active';
    setRows((current) =>
      current.map((row) =>
        row.id !== selected.id
          ? row
          : {
              ...row,
              event: {
                ...row.event,
                state: next,
                color: states[next].color,
                pattern: next === 'paused' ? states.paused.pattern : undefined,
                endLabel: next === 'paused' ? states.paused.label : undefined,
                note:
                  next === 'paused' ? 'Paused for review.' : 'Rollout resumed.',
              },
            },
      ),
    );
    setFilter('all');
    setSelectedId(selected.id);
  };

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
          onValueChange={(value) => setFilter(value as RolloutState | 'all')}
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
          selected={selected?.id}
          readOnly
          tooltip={false}
          labels={{ preview: 'Release rollout by service' }}
          getTooltip={describe}
          onEventActivate={(id) => setSelectedId(id)}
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
      {selected && (
        <div class="home-rollout-details" aria-live="polite">
          <div>
            <div class="home-rollout-detail-title">
              <strong>{selected.event.stage}</strong>
              <Badge variant="neutral">
                {states[selected.event.state].label}
              </Badge>
            </div>
            <p>
              {selected.event.label} · {formatTime(selected.event.start)}–
              {formatTime(selected.event.end)}
            </p>
            {selected.event.note && <p>{selected.event.note}</p>}
          </div>
          <div class="home-rollout-actions">
            <Button
              onClick={() => {
                setRows(initialRows);
                setFilter('all');
                setSelectedId('GW-03');
              }}
            >
              Reset
            </Button>
            {selected.event.state !== 'complete' && (
              <Button variant="primary" onClick={changeState}>
                {selected.event.state === 'active'
                  ? 'Pause rollout'
                  : 'Resume rollout'}
              </Button>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
