import { expect, it, vi } from 'vitest';
import { createRevoAgent, defineAgentAction } from './index';

function fixture(options?: Parameters<typeof createRevoAgent>[0]) {
  const agent = createRevoAgent(options);
  const execute = vi.fn((value: string) => value);
  const unregister = agent.register('orders', {
    label: 'Orders',
    snapshot: () => ({ status: 'open' }),
    actions: {
      change: defineAgentAction(
        { description: 'Change status', requiresApproval: true },
        (input) => {
          if (input !== 'open' && input !== 'closed') {
            throw new TypeError('Invalid status');
          }
          return input;
        },
        execute,
      ),
    },
  });
  return { agent, execute, unregister };
}

it('discovers explicit actions and validates inputs before approval', async () => {
  const approve = vi.fn(() => true);
  const { agent, execute } = fixture({ approve });
  expect(agent.snapshot()).toMatchObject([
    { id: 'orders', actions: [{ name: 'change', requiresApproval: true }] },
  ]);
  await expect(
    agent.execute({ control: 'orders', action: 'change', input: 123 }),
  ).rejects.toThrow('Invalid status');
  expect(approve).not.toHaveBeenCalled();
  await expect(
    agent.execute({ control: 'orders', action: 'change', input: 'closed' }),
  ).resolves.toBe('closed');
  expect(execute).toHaveBeenCalledWith(
    'closed',
    expect.objectContaining({
      source: 'agent',
      signal: expect.any(AbortSignal),
    }),
  );
});

it('rejects unknown actions and requires explicit approval for protected actions', async () => {
  const { agent, execute } = fixture();
  await expect(
    agent.execute({ control: 'orders', action: 'constructor' }),
  ).rejects.toThrow('Unknown');
  await expect(
    agent.execute({ control: 'orders', action: 'change', input: 'open' }),
  ).rejects.toThrow('requires approval');
  expect(execute).not.toHaveBeenCalled();
});

it('revokes actions waiting for approval when a control unmounts', async () => {
  const { promise, resolve } = Promise.withResolvers<boolean>();
  const { agent, unregister, execute } = fixture({ approve: () => promise });
  const pending = agent.execute({
    control: 'orders',
    action: 'change',
    input: 'closed',
  });
  unregister();
  resolve(true);
  await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
  expect(execute).not.toHaveBeenCalled();
  expect(agent.snapshot()).toEqual([]);
});
