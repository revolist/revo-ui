import type { InteractionDetails } from '../behaviors/interaction';
import { copyAgentValue } from './value';

/** JSON-compatible data exposed to or returned by an agent. */
export type AgentValue =
  | null
  | boolean
  | number
  | string
  | readonly AgentValue[]
  | { readonly [key: string]: AgentValue };

export interface AgentRequest {
  readonly control: string;
  readonly action: string;
  readonly input?: AgentValue;
}

export interface AgentActionInfo {
  readonly description: string;
  readonly inputSchema?: Readonly<Record<string, AgentValue>>;
  readonly requiresApproval?: boolean;
}

export interface AgentActionContext extends InteractionDetails<'execute-action'> {
  readonly source: 'agent';
  readonly signal: AbortSignal;
}

type ActionResult = AgentValue | void | Promise<AgentValue | void>;

export interface AgentAction {
  readonly info: AgentActionInfo;
  prepare(
    input: AgentValue | undefined,
  ): (context: AgentActionContext) => ActionResult;
}

/** Give a registered action a typed validator and reuse the host's command handler. */
export function defineAgentAction<Input>(
  info: AgentActionInfo,
  validate: (input: AgentValue | undefined) => Input,
  execute: (input: Input, context: AgentActionContext) => ActionResult,
): AgentAction {
  return {
    info: copyActionInfo(info),
    prepare(input) {
      const validated = validate(input);
      return (context) => execute(validated, context);
    },
  };
}

export interface AgentControl {
  readonly label: string;
  readonly snapshot: () => AgentValue;
  readonly actions: Readonly<Record<string, AgentAction>>;
}

export interface RevoAgentOptions {
  readonly approve?: (
    request: Readonly<AgentRequest>,
    action: AgentActionInfo,
    signal: AbortSignal,
  ) => boolean | Promise<boolean>;
}

interface Registration {
  control: AgentControl;
  actions: Map<string, AgentAction>;
  lifetime: AbortController;
}

/** Explicit, instance-scoped action discovery and execution for host-owned controls. */
export function createRevoAgent({ approve }: RevoAgentOptions = {}) {
  const controls = new Map<string, Registration>();

  function register(id: string, control: AgentControl) {
    if (!id.trim() || controls.has(id)) {
      throw new Error(`Invalid or duplicate control ID: ${id}`);
    }
    const registration = {
      control,
      actions: new Map(Object.entries(control.actions)),
      lifetime: new AbortController(),
    };
    controls.set(id, registration);
    return () => {
      if (controls.get(id) !== registration) {
        return;
      }
      controls.delete(id);
      registration.lifetime.abort();
    };
  }

  async function execute(
    request: AgentRequest,
    signal?: AbortSignal,
  ): Promise<AgentValue | void> {
    // Read the command identity once so approval describes the selected handler.
    const { control, action: actionName } = request;
    const registration = controls.get(control);
    const action = registration?.actions.get(actionName);
    if (!registration || !action) {
      throw new Error('Unknown Revo UI control or action.');
    }

    const lifetime = registration.lifetime.signal;
    const active = signal ? AbortSignal.any([signal, lifetime]) : lifetime;
    active.throwIfAborted();
    // Own the request across the asynchronous approval boundary.
    const copy = copyRequest({
      control,
      action: actionName,
      input: request.input,
    });
    const run = action.prepare(copy.input);
    if (action.info.requiresApproval) {
      const approved = await approve?.(
        copyRequest(copy),
        copyActionInfo(action.info),
        active,
      );
      active.throwIfAborted();
      if (approved !== true) {
        throw new Error('Revo UI action requires approval.');
      }
    }
    active.throwIfAborted();
    return executePreparedAction(run, active);
  }

  return {
    register,
    snapshot: () => Array.from(controls, describeControl),
    execute,
  };
}

function describeControl([id, { control, actions }]: [string, Registration]) {
  return {
    id,
    label: control.label,
    state: copyAgentValue(control.snapshot()),
    actions: Array.from(actions, ([name, { info }]) => ({
      name,
      ...copyActionInfo(info),
    })),
  };
}

async function executePreparedAction(
  run: ReturnType<AgentAction['prepare']>,
  signal: AbortSignal,
): Promise<AgentValue | void> {
  const pending = run({ reason: 'execute-action', source: 'agent', signal });
  // Detach synchronous results before another invocation can mutate host state.
  const asynchronous = isPendingResult(pending);
  const result = asynchronous ? await pending : pending;
  if (asynchronous) {
    signal.throwIfAborted();
  }
  return result === undefined ? undefined : copyAgentValue(result);
}

function isPendingResult(
  result: ActionResult,
): result is Promise<AgentValue | void> {
  return (
    result !== null &&
    typeof result === 'object' &&
    'then' in result &&
    typeof result.then === 'function'
  );
}

function copyRequest({ input, ...request }: AgentRequest): AgentRequest {
  return {
    ...structuredClone(request),
    ...(input === undefined ? {} : { input: copyAgentValue(input) }),
  };
}

function copyActionInfo({
  inputSchema,
  ...info
}: AgentActionInfo): AgentActionInfo {
  if (
    inputSchema !== undefined &&
    (inputSchema === null ||
      typeof inputSchema !== 'object' ||
      Array.isArray(inputSchema))
  ) {
    throw new TypeError(
      'Expected a JSON-compatible Revo UI agent input schema.',
    );
  }
  return {
    ...structuredClone(info),
    ...(inputSchema === undefined
      ? {}
      : { inputSchema: copyAgentValue(inputSchema) }),
  };
}
