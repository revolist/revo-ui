import {
  Alert,
  Badge,
  Button,
  CircularProgress,
  createToaster,
  EmptyState,
  LoadingOverlay,
  MetricPanel,
  ProgressBar,
  Rating,
  Spinner,
  StatusFeedbackPanel,
  Toaster,
} from '@revolist/ui/preact';
import { type Demo, choice, number, text, toggle } from './model';

const progressFields = [
  number('value', 'Completed', 65, 0, 100),
  number('max', 'Target', 100, 1, 150),
];
const toastSource: NonNullable<Demo['source']> = (
  p,
) => `import { createToaster, Toaster } from '@revolist/ui/preact';

const toaster = createToaster();
toaster.show({
  title: ${JSON.stringify(p.title)},
  tone: ${JSON.stringify(p.tone)},
  duration: 0,
});

<Toaster toaster={toaster} position="inline" />`;

export const feedback: Record<string, Demo> = {
  alert: {
    title: 'Release notification',
    detail: 'Communicate the result of a deployment.',
    fields: [
      text('title', 'Alert title', 'Release published'),
      text('message', 'Message', 'The release is now available.'),
      choice(
        'tone',
        'Tone',
        ['neutral', 'success', 'warning', 'danger'],
        'success',
      ),
    ],
    render: (p) => (
      <Alert title={p.title} tone={p.tone}>
        {p.message}
      </Alert>
    ),
  },
  badge: {
    title: 'Release status',
    detail: 'Label a deployment or highlight a count.',
    fields: [
      text('label', 'Label', 'Production'),
      choice('variant', 'Variant', ['solid', 'neutral', 'accent'], 'accent'),
      choice('shape', 'Shape', ['rounded', 'pill'], 'pill'),
    ],
    render: (p) => (
      <Badge variant={p.variant} shape={p.shape}>
        {p.label}
      </Badge>
    ),
  },
  'empty-state': {
    title: 'No saved reports',
    detail: 'Explain what belongs in the view and give users a first action.',
    fields: [
      text('title', 'Title', 'No saved reports'),
      text(
        'description',
        'Description',
        'Create a report to track your team’s progress.',
      ),
      toggle('action', 'Show action', true),
    ],
    render: (p, set) => (
      <EmptyState title={p.title} description={p.description}>
        {p.action && (
          <Button
            variant="primary"
            onClick={() =>
              set({
                title: 'Untitled report',
                description: 'Your draft report is ready to edit.',
                action: false,
              })
            }
          >
            Create report
          </Button>
        )}
      </EmptyState>
    ),
  },
  'loading-overlay': {
    title: 'Refreshing a report',
    detail:
      'Toggle the busy state while keeping the report visible underneath.',
    fields: [
      toggle('busy', 'Busy', true),
      text('label', 'Loading label', 'Refreshing forecast'),
    ],
    render: (p) => (
      <LoadingOverlay busy={p.busy} label={p.label}>
        <p>Quarterly forecast · 46 records</p>
      </LoadingOverlay>
    ),
  },
  spinner: {
    title: 'Waiting for an export',
    detail: 'Set the status announced while an export is queued.',
    fields: [text('label', 'Loading label', 'Preparing export')],
    render: (p) => <Spinner label={p.label} />,
    workspace: (p) => p.label,
  },
  'status-feedback-panel': {
    title: 'Project activity',
    detail: 'Review recent work and collapse the list when needed.',
    fields: [
      text('title', 'Title', 'Recent activity'),
      toggle('compact', 'Compact', false),
      toggle('collapsed', 'Collapsed', false),
    ],
    render: (p, set) => (
      <StatusFeedbackPanel
        title={p.title}
        compact={p.compact}
        collapsed={p.collapsed}
        onCollapsedChange={(collapsed) => set({ collapsed })}
        items={[
          { id: 'one', title: 'Forecast saved', tone: 'success' },
          { id: 'two', title: 'Export needs attention', tone: 'warning' },
        ]}
      />
    ),
  },
  toaster: {
    title: 'Save notification',
    detail: 'Edit the notification or dismiss it using its close control.',
    fields: [
      text('title', 'Title', 'Draft saved'),
      choice(
        'tone',
        'Tone',
        ['neutral', 'success', 'info', 'warning', 'error'],
        'success',
      ),
    ],
    render: (p) => {
      const toaster = createToaster();
      toaster.show({ title: p.title, tone: p.tone, duration: 0 });
      return <Toaster toaster={toaster} position="inline" />;
    },
    source: toastSource,
  },
  'circular-progress': {
    title: 'Import progress',
    detail: 'Track imported records against the target.',
    fields: progressFields,
    render: (p) => (
      <CircularProgress
        label="Imported records"
        value={Math.min(p.value, p.max)}
        max={p.max}
      />
    ),
    workspace: (p) =>
      `${Math.min(p.value, p.max)} of ${p.max} records imported`,
  },
  'progress-bar': {
    title: 'Upload progress',
    detail: 'Track uploaded files against the target.',
    fields: progressFields,
    render: (p) => (
      <ProgressBar
        ariaLabel="Uploaded files"
        value={Math.min(p.value, p.max)}
        max={p.max}
      />
    ),
    workspace: (p) => `${Math.min(p.value, p.max)} of ${p.max} files uploaded`,
  },
  rating: {
    title: 'Rate your experience',
    detail: 'Choose a star rating or switch to read-only display.',
    fields: [
      number('value', 'Rating', 3, 0, 5),
      toggle('disabled', 'Read only', false),
    ],
    render: (p, set) => (
      <Rating
        label="Experience rating"
        value={p.value}
        disabled={p.disabled}
        onChange={(value) => set({ value })}
      />
    ),
    workspace: (p) => `${p.value} out of 5`,
  },
  'metric-panel': {
    title: 'Campaign metrics',
    detail: 'Review a few key outcomes together.',
    fields: [
      text('spend', 'Spend', '$643.6K'),
      text('impressions', 'Impressions', '43.6M'),
      text('detail', 'Spend change', '+2%'),
    ],
    render: (p) => (
      <MetricPanel
        label="Campaign results"
        items={[
          { label: 'Spend', value: p.spend, detail: p.detail },
          { label: 'Impressions', value: p.impressions },
        ]}
      />
    ),
  },
};
