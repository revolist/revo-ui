import { h } from 'preact';
import { useState } from 'preact/hooks';
import { Button } from '../../controls';
import { Fieldset } from '../../native-control';
import { Choice } from '../builder/fields';
import {
  transferDashboardWidget,
  type DashboardDocument,
  type DashboardRegistry,
} from '../model';
import { message, useDashboardOperation } from './operation';

export interface DashboardTransferPair {
  source: DashboardDocument;
  target: DashboardDocument;
  expected: { source: number; target: number };
}

export interface DashboardTransferProps {
  document: DashboardDocument;
  registry?: DashboardRegistry;
  targets: readonly { id: string; title: string }[];
  loadTarget(id: string, signal: AbortSignal): Promise<DashboardDocument>;
  /** Commit source and target together, checking both expected revisions. */
  onTransfer(pair: DashboardTransferPair): void | Promise<void>;
}

// Loading and committing share a cancellation boundary for the selected pair.
// eslint-disable-next-line max-lines-per-function
function useTransfer(props: DashboardTransferProps) {
  const { document, registry, targets, loadTarget, onTransfer } = props;
  const operation = useDashboardOperation(document);
  const [widgetId, setWidget] = useState('');
  const [targetId, setTarget] = useState('');
  const [pending, setPending] = useState<'load' | 'write'>();
  const [error, setError] = useState('');
  const widgets = document.widgets.filter(
    (widget) => !widget.locked && !widget.noMove,
  );
  const available = targets.filter((target) => target.id !== document.id);
  const id = widgets.some((widget) => widget.id === widgetId) ? widgetId : '';
  const destination = available.some((target) => target.id === targetId)
    ? targetId
    : '';

  function cancel() {
    operation.cancel();
    setPending(undefined);
    setError('');
  }

  async function transfer() {
    const signal = operation.begin();
    setPending('load');
    setError('');
    try {
      const target = await loadTarget(destination, signal);
      signal.throwIfAborted();
      if (operation.changed(document) || target.id !== destination) {
        throw new RangeError(
          'Dashboard changed. Select the destination again.',
        );
      }
      const result = transferDashboardWidget(
        document,
        target,
        { id },
        registry,
      );
      setPending('write');
      await onTransfer({
        ...result,
        expected: { source: document.revision, target: target.revision },
      });
      signal.throwIfAborted();
      setWidget('');
    } catch (reason) {
      if (!signal.aborted) {
        setError(message(reason, 'Could not transfer the widget.'));
      }
    } finally {
      if (!signal.aborted) {
        setPending(undefined);
      }
    }
  }

  return {
    widgets,
    available,
    id,
    destination,
    pending,
    error,
    setWidget,
    setTarget,
    cancel,
    transfer,
  };
}

export function DashboardTransfer(props: DashboardTransferProps) {
  const { registry } = props;
  const {
    widgets,
    available,
    id,
    destination,
    pending,
    error,
    setWidget,
    setTarget,
    cancel,
    transfer,
  } = useTransfer(props);
  return (
    <div aria-label="Transfer dashboard widget">
      <Fieldset disabled={!!pending}>
        <Choice
          label="Widget"
          value={id}
          placeholder="Choose a widget"
          change={setWidget}
          items={widgets.map(({ id, type, config }) => ({
            value: id,
            label:
              typeof config.title === 'string'
                ? config.title
                : (registry?.get(type)?.title ?? type),
          }))}
        />
        <Choice
          label="Destination dashboard"
          value={destination}
          placeholder="Choose a dashboard"
          change={setTarget}
          items={available.map(({ id, title }) => ({
            value: id,
            label: title,
          }))}
        />
        <Button disabled={!!pending || !id || !destination} onClick={transfer}>
          Transfer widget
        </Button>
      </Fieldset>
      {pending === 'load' && <Button onClick={cancel}>Cancel transfer</Button>}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
