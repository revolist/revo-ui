import { h } from 'preact';
import { useState } from 'preact/hooks';
import { Button, ToolbarGroup } from '@revolist/ui/preact';
import type { DashboardBuilderContext } from '../../../package/dashboard/builder';
import { downloadDashboard } from './export-dashboard';

export function DashboardExportControls({
  context,
}: {
  context: DashboardBuilderContext;
}) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function download(format: 'pdf' | 'pptx') {
    const host = context.host.current;
    if (!host) {
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      await downloadDashboard(host, format);
      setMessage(format === 'pdf' ? 'PDF downloaded' : 'PowerPoint downloaded');
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ToolbarGroup label="Export dashboard">
      <Button
        size="compact"
        disabled={busy}
        onClick={() => void download('pdf')}
      >
        Export PDF
      </Button>
      <Button
        size="compact"
        disabled={busy}
        onClick={() => void download('pptx')}
      >
        Export PowerPoint
      </Button>
      <span role="status">{message}</span>
    </ToolbarGroup>
  );
}
