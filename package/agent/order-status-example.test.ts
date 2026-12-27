import { expect, it, vi } from 'vitest';
import { attachOrderStatus } from '../../examples/agent/order-status';

it('runs an approved command through the same handler as a native control', async () => {
  const select = document.createElement('select');
  select.innerHTML =
    '<option value="open">Open</option><option value="closed">Closed</option>';
  const ready = Promise.withResolvers<void>();
  const onStatusChange = vi.fn();
  const approve = vi.fn(() => true);
  const prepareStatus = vi.fn(async () => {});
  const { agent, dispose } = attachOrderStatus(select, {
    approve,
    prepareStatus,
    onStatusChange,
  });
  const request = { control: 'orders-filter', action: 'setStatus' };

  expect(agent.snapshot()[0].state).toEqual({ status: 'open' });
  await expect(agent.execute({ ...request, input: 'pending' })).rejects.toThrow(
    'Expected open or closed.',
  );
  expect(approve).not.toHaveBeenCalled();

  approve.mockReturnValueOnce(false);
  await expect(agent.execute({ ...request, input: 'closed' })).rejects.toThrow(
    'requires approval',
  );
  expect(prepareStatus).not.toHaveBeenCalled();

  await expect(agent.execute({ ...request, input: 'closed' })).resolves.toEqual(
    {
      status: 'closed',
    },
  );
  expect(select.value).toBe('closed');
  expect(onStatusChange).toHaveBeenLastCalledWith('closed');

  select.value = 'open';
  select.dispatchEvent(new Event('change'));
  expect(onStatusChange.mock.calls).toEqual([['closed'], ['open']]);

  const controller = new AbortController();
  const preparing = Promise.withResolvers<void>();
  prepareStatus.mockImplementationOnce(() => {
    preparing.resolve();
    return ready.promise;
  });
  const pending = agent.execute(
    { ...request, input: 'closed' },
    controller.signal,
  );
  await preparing.promise;
  controller.abort();
  ready.resolve();
  await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
  expect(select.value).toBe('open');
  expect(onStatusChange).toHaveBeenCalledTimes(2);

  dispose();
  expect(agent.snapshot()).toEqual([]);
  select.dispatchEvent(new Event('change'));
  expect(onStatusChange).toHaveBeenCalledTimes(2);
});
