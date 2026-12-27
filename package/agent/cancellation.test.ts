import { expect, it } from 'vitest';
import { createRevoAgent, defineAgentAction } from './index';

function registerStatus(
  agent: ReturnType<typeof createRevoAgent>,
  read: (signal: AbortSignal) => Promise<string>,
) {
  return agent.register('orders', {
    label: 'Order status',
    snapshot: () => 'open',
    actions: {
      read: defineAgentAction(
        { description: 'Read order status' },
        () => undefined,
        (_, { signal }) => read(signal),
      ),
    },
  });
}

const request = { control: 'orders', action: 'read' };

it('rejects a completed asynchronous action when its caller canceled it', async () => {
  const response = Promise.withResolvers<string>();
  const agent = createRevoAgent();
  registerStatus(agent, () => response.promise);
  const controller = new AbortController();
  const reason = new Error('Order view closed');
  const pending = agent.execute(request, controller.signal);

  controller.abort(reason);
  response.resolve('stale status');

  await expect(pending).rejects.toBe(reason);
});

it('revokes an in-flight action when its control is replaced', async () => {
  const response = Promise.withResolvers<string>();
  const agent = createRevoAgent();
  const unregister = registerStatus(agent, () => response.promise);
  const stale = agent.execute(request);

  unregister();
  expect(agent.snapshot()).toEqual([]);
  registerStatus(agent, async () => 'new status');
  response.resolve('stale status');

  await expect(stale).rejects.toMatchObject({ name: 'AbortError' });
  await expect(agent.execute(request)).resolves.toBe('new status');
});
