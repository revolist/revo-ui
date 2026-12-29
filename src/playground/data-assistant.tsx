import {
  AiActionStatus,
  AiAssistant,
  AiChat,
  AiChatComposer,
  AiChatContent,
  AiMessage,
  AiPromptInput,
  AiResult,
  AiResultMetrics,
  AiResultTable,
  AiResultText,
} from '@revolist/ui/preact';
import { type Demo, choice, number, text, toggle } from './model';

export const assistant: Record<string, Demo> = {
  'ai-chat': {
    title: 'Order summary chat',
    detail: 'Send a message to preview the scripted reply.',
    fields: [
      text(
        'reply',
        'Assistant reply',
        'The visible orders include 16 records for Europe.',
      ),
      toggle('busy', 'Busy', false),
    ],
    render: (p, set) => (
      <AiChat label="Order summary chat">
        <AiChatContent busy={p.busy}>
          <AiMessage from="user">
            {p.submitted ?? 'Summarize Europe orders.'}
          </AiMessage>
          <AiMessage from="assistant">{p.reply}</AiMessage>
        </AiChatContent>
        <AiChatComposer
          value={p.draft ?? ''}
          onValueChange={(draft) => set({ draft })}
          onSubmit={(submitted) => set({ submitted, draft: '' })}
          busy={p.busy}
          onStop={() => set({ busy: false })}
        />
      </AiChat>
    ),
  },
  'ai-assistant-panel': {
    title: 'Order view assistant',
    detail:
      'Enter a request and preview status or results from a scripted response.',
    fields: [
      choice(
        'phase',
        'Status',
        ['completed', 'applying', 'error'],
        'completed',
      ),
      number('matchedRows', 'Matching rows', 16, 0, 100),
    ],
    render: (p, set) => (
      <AiAssistant label="Order view assistant" busy={p.phase === 'applying'}>
        <AiPromptInput
          value={p.prompt ?? ''}
          onValueChange={(prompt) => set({ prompt })}
          onSubmit={(request) =>
            set({ request, prompt: '', phase: 'completed' })
          }
          busy={p.phase === 'applying'}
          onStop={() => set({ phase: 'completed' })}
        />
        {p.phase === 'completed' ? (
          <AiResult
            summary={
              p.request
                ? `Processed: ${p.request}`
                : 'Visible orders summarized'
            }
            matchedRows={p.matchedRows}
          />
        ) : (
          <AiActionStatus
            phase={p.phase}
            message={
              p.phase === 'applying'
                ? 'Reading visible orders'
                : 'Could not load visible orders'
            }
          />
        )}
      </AiAssistant>
    ),
  },
  'ai-result-metrics': {
    title: 'Order totals',
    detail: 'Present numeric results with readable labels.',
    fields: [
      text('title', 'Result title', 'Visible totals'),
      number('count', 'Records', 46, 0, 100),
      number('amount', 'Total amount', 125803, 0, 250000),
    ],
    render: (p) => (
      <AiResultMetrics
        result={{
          kind: 'metrics',
          title: p.title,
          items: [
            { label: 'Amount', value: p.amount },
            { label: 'Records', value: p.count },
          ],
        }}
      />
    ),
  },
  'ai-result-table': {
    title: 'Orders by region',
    detail: 'Present visible order counts in a structured table.',
    fields: [
      text('title', 'Result title', 'Orders by region'),
      number('europe', 'Europe orders', 16, 0, 100),
      toggle('includeAsia', 'Include Asia', true),
    ],
    render: (p) => {
      const rows = [
        ['Americas', 15],
        ['Europe', p.europe],
      ];
      if (p.includeAsia) {
        rows.push(['Asia', 15]);
      }
      return (
        <AiResultTable
          result={{
            kind: 'table',
            title: p.title,
            columns: [{ label: 'Region' }, { label: 'Orders', numeric: true }],
            rows,
          }}
        />
      );
    },
  },
  'ai-result-text': {
    title: 'Order summary note',
    detail: 'Present the assistant result as readable text.',
    fields: [
      text('title', 'Result title', 'Visible order summary'),
      text(
        'message',
        'Result text',
        'Europe accounts for 16 of the 46 visible orders.',
      ),
    ],
    render: (p) => (
      <AiResultText
        result={{ kind: 'text', title: p.title, text: p.message }}
      />
    ),
  },
};
