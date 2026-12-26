import { expect, it, vi } from 'vitest';
import { createRevoAgent, defineAgentAction, type AgentValue } from './index';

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

it('returns detached results from synchronous and asynchronous host commands', async () => {
  const state = { rows: [{ id: 'O-1', status: 'open' }] };
  const change = vi.fn((status: string) => {
    state.rows[0].status = status;
    return state;
  });
  const agent = createRevoAgent({ approve: () => true });
  agent.register('orders', {
    label: 'Orders',
    snapshot: () => state,
    actions: {
      change: defineAgentAction(
        { description: 'Change status', requiresApproval: true },
        (value) => {
          if (value !== 'open' && value !== 'closed') {
            throw new TypeError('Invalid status');
          }
          return value;
        },
        change,
      ),
      read: defineAgentAction(
        { description: 'Read orders' },
        () => undefined,
        async () => state,
      ),
    },
  });
  const result = (await agent.execute({
    control: 'orders',
    action: 'change',
    input: 'closed',
  })) as typeof state;
  result.rows[0].status = 'open';
  expect(state.rows[0].status).toBe('closed');
  expect(change).toHaveBeenCalledTimes(1);

  const read = (await agent.execute({
    control: 'orders',
    action: 'read',
  })) as typeof state;
  read.rows.length = 0;
  const snapshot = agent.snapshot()[0].state as typeof state;
  snapshot.rows[0].status = 'open';
  expect(agent.snapshot()[0].state).toEqual({
    rows: [{ id: 'O-1', status: 'closed' }],
  });
});

it('owns nested input schema metadata from definition through approval and discovery', async () => {
  const schema = { properties: { status: { enum: ['open', 'closed'] } } };
  const expected = structuredClone(schema);
  const action = defineAgentAction(
    {
      description: 'Change status',
      inputSchema: schema,
      requiresApproval: true,
    },
    () => undefined,
    () => true,
  );
  schema.properties.status.enum.push('draft');

  const agent = createRevoAgent({
    approve(_request, info) {
      expect(info.inputSchema).toEqual(expected);
      (info.inputSchema as typeof schema).properties.status.enum.push('bad');
      return true;
    },
  });
  agent.register('orders', {
    label: 'Orders',
    snapshot: () => null,
    actions: { change: action },
  });
  const discovered = agent.snapshot()[0].actions[0];
  expect(discovered.inputSchema).toEqual(expected);
  (discovered.inputSchema as typeof schema).properties.status.enum.length = 0;

  await expect(
    agent.execute({ control: 'orders', action: 'change' }),
  ).resolves.toBe(true);
  expect(agent.snapshot()[0].actions[0].inputSchema).toEqual(expected);
});

it('keeps approval metadata detached even for custom action implementations', async () => {
  const schema = { properties: { amount: { type: 'number' } } };
  const info = {
    description: 'Change amount',
    inputSchema: schema,
    requiresApproval: true,
  };
  const execute = vi.fn(() => undefined);
  const agent = createRevoAgent({
    approve(_request, action) {
      (action.inputSchema as typeof schema).properties.amount.type = 'string';
      return false;
    },
  });
  agent.register('orders', {
    label: 'Orders',
    snapshot: () => null,
    actions: { change: { info, prepare: () => execute } },
  });
  await expect(
    agent.execute({ control: 'orders', action: 'change' }),
  ).rejects.toThrow('requires approval');
  expect(execute).not.toHaveBeenCalled();
  expect(schema.properties.amount.type).toBe('number');
  expect(agent.snapshot()[0].actions[0].inputSchema).toEqual({
    properties: { amount: { type: 'number' } },
  });
});

const cycle: Record<string, unknown> = {};
cycle.self = cycle;

it.each([
  ['date', new Date(0)],
  ['map', new Map([['status', 'open']])],
  [
    'class instance',
    new (class {
      status = 'open';
    })(),
  ],
  ['non-finite number', Infinity],
  ['undefined field', { status: undefined }],
  ['sparse array', new Array(1)],
  ['circular object', cycle],
])('rejects non-JSON %s snapshot and action results', async (_label, value) => {
  const invalid = value as AgentValue;
  const agent = createRevoAgent();
  agent.register('orders', {
    label: 'Orders',
    snapshot: () => invalid,
    actions: {
      read: defineAgentAction(
        { description: 'Read orders' },
        () => undefined,
        async () => invalid,
      ),
    },
  });
  expect(() => agent.snapshot()).toThrow('JSON-compatible');
  await expect(
    agent.execute({ control: 'orders', action: 'read' }),
  ).rejects.toThrow('JSON-compatible');
});

it('rejects unsupported schema data rather than advertising an invalid input contract', () => {
  expect(() =>
    defineAgentAction(
      {
        description: 'Change status',
        inputSchema: { bad: new Map() as unknown as AgentValue },
      },
      () => undefined,
      () => undefined,
    ),
  ).toThrow('JSON-compatible');
});

it('preserves JSON data, repeated references, primitive results and void', async () => {
  const shared = { amount: 0 };
  const data = {
    left: shared,
    right: shared,
    values: [false, null, '', 0],
  };
  const agent = createRevoAgent();
  agent.register('orders', {
    label: 'Orders',
    snapshot: () => data,
    actions: {
      read: defineAgentAction(
        { description: 'Read orders' },
        () => undefined,
        () => data,
      ),
      done: defineAgentAction(
        { description: 'Confirm' },
        () => undefined,
        () => false,
      ),
      clear: defineAgentAction(
        { description: 'Clear' },
        () => undefined,
        () => undefined,
      ),
      fail: defineAgentAction(
        { description: 'Fail' },
        () => undefined,
        () => {
          throw new Error('Host failed');
        },
      ),
    },
  });
  const result = (await agent.execute({
    control: 'orders',
    action: 'read',
  })) as typeof data;
  expect(result).toEqual(data);
  expect(result.left).toBe(result.right);
  expect(result.left).not.toBe(shared);
  expect(await agent.execute({ control: 'orders', action: 'done' })).toBe(
    false,
  );
  await expect(
    agent.execute({ control: 'orders', action: 'clear' }),
  ).resolves.toBeUndefined();
  await expect(
    agent.execute({ control: 'orders', action: 'fail' }),
  ).rejects.toThrow('Host failed');
});

it('does not execute after caller cancellation while approval is pending', async () => {
  const { promise, resolve } = Promise.withResolvers<boolean>();
  const { agent, execute } = fixture({ approve: () => promise });
  const controller = new AbortController();
  const pending = agent.execute(
    { control: 'orders', action: 'change', input: 'closed' },
    controller.signal,
  );
  controller.abort();
  resolve(true);
  await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
  expect(execute).not.toHaveBeenCalled();
});

it('rejects invalid request data before validation or approval', async () => {
  const approve = vi.fn(() => true);
  const validate = vi.fn();
  const execute = vi.fn();
  const agent = createRevoAgent({ approve });
  agent.register('orders', {
    label: 'Orders',
    snapshot: () => null,
    actions: {
      change: defineAgentAction(
        { description: 'Change status', requiresApproval: true },
        validate,
        execute,
      ),
    },
  });
  await expect(
    agent.execute({
      control: 'orders',
      action: 'change',
      input: { amount: NaN },
    }),
  ).rejects.toThrow('JSON-compatible');
  expect(validate).not.toHaveBeenCalled();
  expect(approve).not.toHaveBeenCalled();
  expect(execute).not.toHaveBeenCalled();
});

it('isolates caller and approval request mutations from the prepared command', async () => {
  const { promise, resolve } = Promise.withResolvers<boolean>();
  const input = { row: { id: 'O-1' } };
  const expected = structuredClone(input);
  const execute = vi.fn();
  const agent = createRevoAgent({
    approve(request) {
      expect(request.input).toEqual(expected);
      (request.input as typeof input).row.id = 'O-2';
      return promise;
    },
  });
  agent.register('orders', {
    label: 'Orders',
    snapshot: () => null,
    actions: {
      change: defineAgentAction(
        { description: 'Change order', requiresApproval: true },
        (value) => value,
        execute,
      ),
    },
  });
  const pending = agent.execute({
    control: 'orders',
    action: 'change',
    input,
  });
  input.row.id = 'O-3';
  resolve(true);
  await pending;
  expect(execute).toHaveBeenCalledWith(
    expected,
    expect.objectContaining({ source: 'agent' }),
  );
});

it('preserves a plain record with a prototype-like key as data', async () => {
  const data = Object.assign(
    Object.create(null),
    JSON.parse('{"__proto__":{"status":"open"}}'),
  ) as AgentValue;
  const agent = createRevoAgent();
  agent.register('orders', {
    label: 'Orders',
    snapshot: () => data,
    actions: {
      read: defineAgentAction(
        { description: 'Read orders' },
        () => undefined,
        () => data,
      ),
    },
  });
  const result = await agent.execute({ control: 'orders', action: 'read' });
  expect(result).toEqual(data);
  expect(Object.hasOwn(result as object, '__proto__')).toBe(true);
  const payload = (result as Record<string, { status: string }>).__proto__;
  payload.status = 'closed';
  expect((data as Record<string, { status: string }>).__proto__.status).toBe(
    'open',
  );
  expect(Object.getPrototypeOf(result)).not.toBe(payload);
});
