import { h } from 'preact';
const paths = {
  size: 'M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4M9 9h6v6H9z',
  fixed: 'M4 4h16v16H4zM8 12l3 3 5-6',
  locked: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
  unlock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0m-4 7v3',
  trash: 'M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15m-9 4v7m4-7v7',
  compact: 'M3 4h18M4 20h16M8 12l4-4 4 4m-4-4v8',
  search: 'M18 10a7 7 0 1 0-14 0 7 7 0 1 0 14 0Zm-2 5 5 6',
  reset: 'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  add: 'M12 5v14M5 12h14',
  edit: 'M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v5H3zM14 15h7v5h-7z',
  done: 'M4 13l5 5L20 6',
  undo: 'M9 5l-6 6 6 6M3 11h11a6 6 0 0 1 6 6v2',
  redo: 'M15 5l6 6-6 6m6-6H10a6 6 0 0 0-6 6v2',
  remove: 'M5 5l14 14M19 5L5 19',
  resize: 'M7 20L20 7M14 20l6-6',
  focus: 'M4 10V4h6m4 0h6v6M4 14v6h6m4 0h6v-6',
  drag: 'M8 5h.1M16 5h.1M8 12h.1M16 12h.1M8 19h.1M16 19h.1',
  up: 'M5 17 18 4M7 4h11v11',
  down: 'M5 6l13 13M7 19h11V8',
  moon: 'M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11Z',
  sun: 'M17 12a5 5 0 1 0-10 0 5 5 0 0 0 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
  calendar: 'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16',
  revenue: 'M12 2v20M17 7c0-5-10-5-10 0s10 4 10 9-10 5-10 0',
  margin:
    'M5 19 19 5M10 7a3 3 0 1 0-6 0 3 3 0 0 0 6 0Zm10 10a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z',
  orders: 'M4 7h16l1 14H3L4 7Zm5 1V5a3 3 0 1 1 6 0v3',
  average: 'M3 5h18v14H3zM3 10h18M7 15h4',
  trend: 'M3 18l6-7 4 4 8-10m-7 0h7v7',
  products: 'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10',
  channels: 'M10 3a9 9 0 1 0 11 11H10ZM14 3v7h7a9 9 0 0 0-7-7Z',
  regions:
    'M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0Zm0 0h18m-9-9q-8 9 0 18 8-9 0-18Z',
};
export type IconName = keyof typeof paths;
export function Icon({ name }: { name: IconName }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width={name === 'drag' ? 3.5 : 1.75}
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
