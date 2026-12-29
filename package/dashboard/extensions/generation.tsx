import { h, type ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { Button } from '../../controls';
import { TextArea } from '../../native-control';
import {
  generateDashboard,
  validateDashboard,
  type DashboardDocument,
  type DashboardGenerationRequest,
  type DashboardGenerator,
  type DashboardRegistry,
} from '../model';
import { message, useDashboardOperation } from './operation';

export interface DashboardGenerationProps {
  document: DashboardDocument;
  registry: DashboardRegistry;
  generate: DashboardGenerator;
  sources?: DashboardGenerationRequest['sources'];
  onApprove(
    proposal: DashboardDocument,
    base: DashboardDocument,
  ): void | Promise<void>;
  /** An optional read-only visualization. Approval is always explicit. */
  renderPreview?(proposal: DashboardDocument): ComponentChildren;
}

interface Proposal {
  base: DashboardDocument;
  value: DashboardDocument;
}

function ProposalView({
  proposal,
  preview,
  approve,
  cancel,
  busy,
  stale,
}: {
  proposal: Proposal;
  preview?: DashboardGenerationProps['renderPreview'];
  approve(): void;
  cancel(): void;
  busy: boolean;
  stale: boolean;
}) {
  return (
    <section aria-label="Dashboard proposal">
      {preview ? (
        preview(proposal.value)
      ) : (
        <ul>
          {proposal.value.widgets.map((widget) => (
            <li key={widget.id}>{widget.type}</li>
          ))}
        </ul>
      )}
      {stale && (
        <p role="status">Dashboard changed. Generate a fresh proposal.</p>
      )}
      <Button disabled={busy || stale} onClick={approve}>
        Apply proposal
      </Button>
      <Button disabled={busy} onClick={cancel}>
        Discard proposal
      </Button>
    </section>
  );
}

// Generation and approval share a cancellation boundary and a single proposal.
// eslint-disable-next-line max-lines-per-function
function useGeneration(props: DashboardGenerationProps) {
  const { document, registry, generate, sources, onApprove } = props;
  const [prompt, setPrompt] = useState('');
  const [proposal, setProposal] = useState<Proposal>();
  const [pending, setPending] = useState<'generate' | 'approve'>();
  const [error, setError] = useState('');
  const operation = useDashboardOperation(document);

  function cancel() {
    operation.cancel();
    setPending(undefined);
    setProposal(undefined);
    setError('');
  }

  async function request() {
    const signal = operation.begin();
    setPending('generate');
    setError('');
    try {
      const result = await generateDashboard(
        generate,
        { prompt: prompt.trim(), sources },
        registry,
        signal,
      );
      if (operation.changed(document)) {
        throw new RangeError(
          'Dashboard changed while generating the proposal.',
        );
      }
      const value = validateDashboard(
        { ...result, id: document.id, revision: document.revision },
        registry,
      );
      setProposal({ base: document, value });
    } catch (reason) {
      if (!signal.aborted) {
        setError(message(reason, 'Could not generate the dashboard.'));
      }
    } finally {
      if (!signal.aborted) {
        setPending(undefined);
      }
    }
  }

  async function approve() {
    if (!proposal || operation.changed(proposal.base)) {
      return;
    }
    const signal = operation.begin();
    setPending('approve');
    setError('');
    try {
      await onApprove(proposal.value, proposal.base);
      signal.throwIfAborted();
      setProposal(undefined);
    } catch (reason) {
      if (!signal.aborted) {
        setError(message(reason, 'Could not apply the dashboard proposal.'));
      }
    } finally {
      if (!signal.aborted) {
        setPending(undefined);
      }
    }
  }

  return {
    prompt,
    setPrompt,
    proposal,
    pending,
    error,
    request,
    approve,
    cancel,
    operation,
  };
}

export function DashboardGeneration(props: DashboardGenerationProps) {
  const { renderPreview } = props;
  const {
    prompt,
    setPrompt,
    proposal,
    pending,
    error,
    request,
    approve,
    cancel,
    operation,
  } = useGeneration(props);
  return (
    <div aria-label="Generate dashboard">
      <label class="rv-dashboard-builder-field">
        Describe a dashboard
        <TextArea
          value={prompt}
          disabled={!!pending || !!proposal}
          onInput={(event) => setPrompt(event.currentTarget.value)}
        />
      </label>
      <Button
        disabled={!!pending || !!proposal || !prompt.trim()}
        onClick={request}
      >
        Generate proposal
      </Button>
      {pending === 'generate' && (
        <Button onClick={cancel}>Cancel generation</Button>
      )}
      {error && <p role="alert">{error}</p>}
      {proposal && (
        <ProposalView
          proposal={proposal}
          preview={renderPreview}
          approve={approve}
          cancel={cancel}
          busy={pending === 'approve'}
          stale={operation.changed(proposal.base)}
        />
      )}
    </div>
  );
}
