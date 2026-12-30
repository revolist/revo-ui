import {
  confirmSave,
  DashboardRevisionConflict,
  nextRevision,
  persistedDashboard,
  type DashboardPersistence,
  type DashboardSaveOptions,
} from './persistence';
import type { DashboardDocument } from './types';

export interface DashboardRequestOptions {
  fetch?: typeof globalThis.fetch;
  /** Use a callback to pick up renewed host authentication before each request. */
  headers?: HeadersInit | (() => HeadersInit);
  subscribe?: DashboardPersistence['subscribe'];
}

function headersFor(options: DashboardRequestOptions, extra?: HeadersInit) {
  const base =
    typeof options.headers === 'function' ? options.headers() : options.headers;
  const headers = new Headers(base);
  headers.set('Accept', 'application/json');
  new Headers(extra).forEach((value, key) => headers.set(key, value));
  return headers;
}

function checkResponse(response: Response) {
  if (!response.ok) {
    throw new Error(`Dashboard request failed (${response.status})`);
  }
}

function conflict(response: Response) {
  return response.status === 409 || response.status === 412;
}

/** Endpoints are GET/PUT /:id and GET /:id/versions. PUT uses HTTP preconditions. */
export function createRestDashboardPersistence(
  url: string,
  options: DashboardRequestOptions = {},
): DashboardPersistence {
  const request = options.fetch ?? globalThis.fetch;
  const endpoint = (id: string) => {
    if (id === '.' || id === '..') {
      throw new RangeError('Dashboard ID cannot be a URL dot segment');
    }
    return `${url.replace(/\/$/, '')}/${encodeURIComponent(id)}`;
  };
  return {
    async load(id, signal) {
      const response = await request(endpoint(id), {
        signal,
        headers: headersFor(options),
      });
      if (response.status === 404) {
        return undefined;
      }
      checkResponse(response);
      return persistedDashboard(await response.json(), id);
    },
    async save(document, { expectedRevision, signal }) {
      const { id } = document;
      const precondition: HeadersInit =
        expectedRevision === null
          ? { 'If-None-Match': '*' }
          : { 'If-Match': `"${expectedRevision}"` };
      const response = await request(endpoint(id), {
        method: 'PUT',
        headers: headersFor(options, {
          'Content-Type': 'application/json',
          ...precondition,
        }),
        signal,
        body: JSON.stringify(document),
      });
      if (conflict(response)) {
        throw new DashboardRevisionConflict(id);
      }
      checkResponse(response);
      return confirmSave(await response.json(), id, expectedRevision);
    },
    async versions(id, signal) {
      const response = await request(`${endpoint(id)}/versions`, {
        headers: headersFor(options),
        signal,
      });
      checkResponse(response);
      return decodeVersions(await response.json(), id);
    },
    subscribe: options.subscribe,
  };
}

export interface SupabaseDashboardOptions extends DashboardRequestOptions {
  /** Supabase project URL. Provide app auth headers separately. */
  url: string;
  /** Table with a primary key id, bigint revision, and jsonb document. */
  table?: string;
  /** Optional append-only revision table populated by a database trigger. */
  versionsTable?: string;
}

function tableUrl(url: string, table: string) {
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(table)) {
    throw new TypeError('Expected a Supabase table name');
  }
  return `${url.replace(/\/$/, '')}/rest/v1/${table}`;
}

function filterUrl(
  url: string,
  id: string,
  params: Record<string, string> = {},
) {
  const quoted = id.replace(/["\\]/g, '\\$&');
  const query = new URLSearchParams({
    id: `eq."${quoted}"`,
    select: 'document',
    ...params,
  });
  return `${url}?${query}`;
}

function decodeVersions(values: unknown, id: string) {
  if (!Array.isArray(values)) {
    throw new TypeError('Expected an array of dashboard versions');
  }
  return values.map((value) => persistedDashboard(value, id));
}

function decodeRows(rows: unknown, id: string) {
  if (!Array.isArray(rows)) {
    throw new TypeError('Expected an array of dashboard rows');
  }
  return rows.map((row) => persistedDashboard(row?.document, id));
}

export function createSupabaseDashboardPersistence(
  options: SupabaseDashboardOptions,
): DashboardPersistence {
  const { url, table = 'dashboards', versionsTable } = options;
  const endpoint = tableUrl(url, table);
  const versionsEndpoint = versionsTable && tableUrl(url, versionsTable);
  const request = options.fetch ?? globalThis.fetch;

  return {
    async load(id, signal) {
      const response = await request(filterUrl(endpoint, id), {
        signal,
        headers: headersFor(options),
      });
      checkResponse(response);
      return decodeRows(await response.json(), id)[0];
    },
    save: (document, saveOptions) =>
      saveSupabase(endpoint, options, document, saveOptions),
    versions: versionsEndpoint
      ? async (id, signal) => {
          const response = await request(
            filterUrl(versionsEndpoint, id, { order: 'revision.desc' }),
            {
              signal,
              headers: headersFor(options),
            },
          );
          checkResponse(response);
          return decodeRows(await response.json(), id);
        }
      : undefined,
    subscribe: options.subscribe,
  };
}

async function saveSupabase(
  endpoint: string,
  options: SupabaseDashboardOptions,
  document: DashboardDocument,
  saveOptions: DashboardSaveOptions,
) {
  const request = options.fetch ?? globalThis.fetch;
  const { expectedRevision, signal } = saveOptions;
  const saved = nextDocument(document, expectedRevision);
  const create = expectedRevision === null;
  const target = create
    ? `${endpoint}?select=document`
    : filterUrl(endpoint, document.id, {
        revision: `eq.${expectedRevision}`,
      });
  const response = await request(target, {
    method: create ? 'POST' : 'PATCH',
    headers: headersFor(options, {
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    }),
    signal,
    body: JSON.stringify({
      id: saved.id,
      revision: saved.revision,
      document: saved,
    }),
  });
  if (conflict(response)) {
    throw new DashboardRevisionConflict(document.id);
  }
  checkResponse(response);
  const [row] = decodeRows(await response.json(), document.id);
  if (!row) {
    throw new DashboardRevisionConflict(document.id);
  }
  return confirmSave(row, document.id, expectedRevision);
}

function nextDocument(
  document: DashboardDocument,
  expectedRevision: number | null,
) {
  return { ...document, revision: nextRevision(expectedRevision) };
}
