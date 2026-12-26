import { expect, it, vi } from 'vitest';
import { createRevoAgent, defineAgentAction } from './index';

it('reports the committed synchronous invocation rather than a subsequent invocation', async () => {
  const agent = createRevoAgent();
  const state = { quantity: 0 };
  agent.register('orders', {
    label: 'Orders',
    snapshot: () => state,
    actions: {
      update: defineAgentAction(
        { description: 'Update quantity' },
        (value) => {
          if (typeof value !== 'number') {
            throw new TypeError('quantity');
          }
          return value;
        },
        (quantity) => {
          state.quantity = quantity;
          return state;
        },
      ),
    },
  });
  const a = agent.execute({ control: 'orders', action: 'update', input: 1 });
  const b = agent.execute({ control: 'orders', action: 'update', input: 2 });
  const [first, second] = await Promise.all([a, b]);
  expect(first).toEqual({ quantity: 1 });
  expect(second).toEqual({ quantity: 2 });
  expect(state).toEqual({ quantity: 2 });
});

it('cannot approve a different action ID from the selected command', async () => {
  const remove = vi.fn(() => 'removed');
  const approve = vi.fn((request) => request.action === 'inspect');
  const agent = createRevoAgent({ approve });
  agent.register('orders', {
    label: 'Orders',
    snapshot: () => null,
    actions: {
      remove: defineAgentAction(
        { description: 'Action', requiresApproval: true },
        () => undefined,
        remove,
      ),
      inspect: defineAgentAction(
        { description: 'Action', requiresApproval: true },
        () => undefined,
        () => 'inspected',
      ),
    },
  });
  let reads = 0;
  const request = {
    control: 'orders',
    get action() {
      return reads++ === 0 ? 'remove' : 'inspect';
    },
  };
  await expect(agent.execute(request)).rejects.toThrow('requires approval');
  expect(remove).not.toHaveBeenCalled();
  expect(approve).toHaveBeenCalledWith(
    { control: 'orders', action: 'remove' },
    expect.objectContaining({ requiresApproval: true }),
    expect.any(AbortSignal),
  );
  await expect(
    agent.execute({ control: 'orders', action: 'inspect' }),
  ).resolves.toBe('inspected');
  expect(remove).not.toHaveBeenCalled();
});

it('still awaits a promise from another realm and preserves ordinary then data', async () => {
  const agent = createRevoAgent();
  const ordinary = { then: 'later' };
  const remote = (await import('node:vm')).runInNewContext(
    'Promise.resolve({ status: "done" })',
  ) as Promise<{ status: string }>;
  agent.register('orders', {
    label: 'Orders',
    snapshot: () => null,
    actions: {
      read: defineAgentAction(
        { description: 'Read' },
        () => undefined,
        () => remote,
      ),
      ordinary: defineAgentAction(
        { description: 'Describe' },
        () => undefined,
        () => ordinary,
      ),
    },
  });
  await expect(
    agent.execute({ control: 'orders', action: 'read' }),
  ).resolves.toEqual({ status: 'done' });
  await expect(
    agent.execute({ control: 'orders', action: 'ordinary' }),
  ).resolves.toEqual({ then: 'later' });
});
