import { useEffect, useRef } from 'preact/hooks';
import { sameDashboardContents, type DashboardDocument } from '../model';

export function useDashboardOperation(document: DashboardDocument) {
  const operation = useRef<AbortController>();
  const current = useRef(document);
  current.current = document;

  function cancel() {
    operation.current?.abort();
    operation.current = undefined;
  }

  useEffect(() => cancel, []);

  return {
    cancel,
    begin() {
      cancel();
      const request = new AbortController();
      operation.current = request;
      return request.signal;
    },
    changed(base: DashboardDocument) {
      return (
        current.current.revision !== base.revision ||
        !sameDashboardContents(current.current, base)
      );
    },
  };
}

export function message(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}
