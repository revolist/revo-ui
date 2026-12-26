import {
  createRevoAgent,
  defineAgentAction,
  type RevoAgentOptions,
} from '@revolist/ui/agent';

type Status = 'open' | 'closed';

interface Options extends RevoAgentOptions {
  prepareStatus(status: Status, signal: AbortSignal): Promise<void>;
  onStatusChange(status: Status): void;
}

function readStatus(value: unknown): Status {
  if (value !== 'open' && value !== 'closed') {
    throw new TypeError('Expected open or closed.');
  }
  return value;
}

export function attachOrderStatus(select: HTMLSelectElement, options: Options) {
  const agent = createRevoAgent({ approve: options.approve });

  function applyStatus(status: Status) {
    select.value = status;
    options.onStatusChange(status);
  }

  function onChange() {
    applyStatus(readStatus(select.value));
  }

  const unregister = agent.register('orders-filter', {
    label: 'Order status',
    snapshot: () => ({ status: readStatus(select.value) }),
    actions: {
      setStatus: defineAgentAction(
        {
          description: 'Filter orders by status',
          inputSchema: { enum: ['open', 'closed'] },
          requiresApproval: true,
        },
        readStatus,
        async (status, { signal }) => {
          await options.prepareStatus(status, signal);
          signal.throwIfAborted();
          applyStatus(status);
          return { status };
        },
      ),
    },
  });
  select.addEventListener('change', onChange);

  return {
    agent,
    dispose() {
      select.removeEventListener('change', onChange);
      unregister();
    },
  };
}
