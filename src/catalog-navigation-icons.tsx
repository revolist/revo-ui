import { h } from 'preact';

const familyPaths: Record<string, string> = {
  Buttons: 'M6 7h12a3 3 0 0 1 0 6H6a3 3 0 0 1 0-6Zm4 3h4m-2 6 2 4 1-2 2-1-5-1Z',
  History: 'M3 11a9 9 0 1 1 3 7M3 5v6h6m3-4v5l3 2',
  'Inputs and forms': 'M3 5h18v14H3Zm5 4v6m-2-6h4m-4 6h4m4-3h4',
  Sliders: 'M3 6h8m4 0h6M3 12h3m4 0h11M3 18h12m4 0h2M11 4v4M6 10v4m9 2v4',
  'Selection controls': 'M4 4h16v16H4Zm4 8 3 3 5-6',
  'Multi/selects, autocomplete': 'M3 5h18v14H3Zm4 7h5m3-1 2 2 2-2',
  Cascader: 'M3 5h11v14H3Zm11 3h7v8h-7m-7-6 2 2-2 2',
  Color:
    'M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.5-3.3 1.5 1.5 0 0 1 1.2-2.5H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3ZM7 11h.01M10 7h.01M15 7h.01m3 4h.01',
  'Calendar and dates': 'M4 5h16v15H4Zm0 5h16M8 3v4m8-4v4M8 14h2m4 0h2m-8 3h2',
  'Date and time fields':
    'M4 5h16v5m-16 0h16M8 3v4m8-4v4M4 10v10h6m10-4a4 4 0 1 0-8 0 4 4 0 0 0 8 0Zm-4-2v2l1 1',
  'Time pickers': 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v5l3 2',
  'Duration and effort':
    'M9 3h6m-3 0v3m5 2 2-2m0 7a7 7 0 1 0-14 0 7 7 0 0 0 14 0Zm-7-4v4l2 1',
  'Weekly time grid':
    'M4 5h16v15H4Zm0 5h16m-11 0v10m6-10v10M4 15h16M8 3v4m8-4v4',
  'Timeline track': 'M4 4v16m0-14h7m-4 6h11m-6 6h8m-9-13v2m7 4v2m2 4v2',
  'Menus and toolbars': 'M3 5h18v5H3Zm4 8h14v6H7Zm0-6h1m3 0h1m3 0h1',
  'Command palette':
    'M9 9V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V9Z',
  'Formatting controls': 'M4 7V5h12v2m-6-2v14m-3 0h6m3-8h5m-2.5 0v8',
  Pagination: 'M7 8 3 12l4 4m10-8 4 4-4 4m-6-4h2',
  Stepper:
    'M7 12h3m4 0h3m-10 0a2 2 0 1 0-4 0 2 2 0 0 0 4 0Zm7 0a2 2 0 1 0-4 0 2 2 0 0 0 4 0Zm7 0a2 2 0 1 0-4 0 2 2 0 0 0 4 0Z',
  'Tabs and lists': 'M3 9h18v11H3Zm0 0V5h7v4m2 0V5h7v4M7 13h8m-8 3h11',
  Tree: 'M4 4h4v4H4Zm12 6h4v4h-4Zm0 7h4v4h-4ZM6 8v11h10M6 12h10',
  'Dialogs and floating surfaces': 'M3 5h18v14H3Zm3 4h12v7H6Zm8 4h2',
  Tooltip: 'M4 5h16v10h-7l-4 4v-4H4Zm4 5h8',
  'Status and feedback': 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM8 12l3 3 5-6',
  'Progress and rating':
    'M4 17h16v3H4Zm0 0v3m5-3v3m3-17 1.4 2.8 3.1.5-2.3 2.2.6 3.1L12 10l-2.8 1.6.6-3.1-2.3-2.2 3.1-.5L12 3Z',
  Accordion: 'M4 4h16v5H4Zm0 8h16v8H4Zm12 3 1.5 1.5L19 15',
  Dashboard: 'M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v5H3zM14 15h7v5h-7z',
  Layout: 'M3 4h18v16H3Zm0 5h18m-12 0v11',
  'Charts and range selection': 'M4 4v16h16M8 15v2m4-6v6m4-10v10m4-7v7',
  Legend: 'M4 5h3v3H4Zm0 6h3v3H4Zm0 6h3v3H4Zm7-10h9m-9 6h9m-9 6h9',
  'Field configurators': 'M4 4h16v16H4Zm4 4h8m-8 4h5m-5 4h8m-2-2v4',
  'HTML Editor': 'm8 7-5 5 5 5m8-10 5 5-5 5m-3-12-2 14',
  'PDF viewer': 'M6 3h8l4 4v14H6Zm8 0v5h4M9 12h6m-6 4h6',
  Attachments: 'm8 13 6-6a2 2 0 0 1 3 3l-8 8a4 4 0 0 1-6-6l9-9',
  'Resource selection':
    'M3 20v-2a4 4 0 0 1 4-4h3a4 4 0 0 1 4 4v2m3-6a4 4 0 0 1 4 4v2M12 7a3 3 0 1 0-6 0 3 3 0 0 0 6 0Zm4-3a3 3 0 0 1 0 6',
  'Assignee field':
    'M4 20v-2a4 4 0 0 1 4-4h2a4 4 0 0 1 4 4v2m2-6 2 2 3-4M12 7a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z',
  Cursor: 'm5 3 14 10-6 1-3 6-5-17Z',
  'Activity messages': 'M4 4h16v12h-9l-5 4v-4H4Zm4 5h8m-8 3h5',
  'Activity timeline':
    'M7 5v14m2-12a2 2 0 1 0-4 0 2 2 0 0 0 4 0Zm0 10a2 2 0 1 0-4 0 2 2 0 0 0 4 0Zm4-10h7m-7 10h7',
  'AI assistant':
    'm12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Zm6 1v4m-2-2h4',
};
const controlPaths: Record<string, string> = {
  ButtonGroup:
    'M6 7h12a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-4a3 3 0 0 1 3-3Zm6 0v10m-5-5h1m8 0h1',
  IconButton: 'M5 5h14v14H5Zm7 4v6m-3-3h6',
  ToggleButton:
    'M8 7h8a5 5 0 0 1 0 10H8A5 5 0 0 1 8 7Zm10 5a2 2 0 1 0-4 0 2 2 0 0 0 4 0Z',
  Checkbox: 'M4 4h16v16H4Zm4 8 3 3 5-6',
  RadioGroup:
    'M11 7h9m-9 10h9M4 7a2 2 0 1 0 4 0 2 2 0 0 0-4 0Zm0 10a2 2 0 1 0 4 0 2 2 0 0 0-4 0Z',
  Switch: 'M8 7h8a5 5 0 0 1 0 10H8A5 5 0 0 1 8 7Zm0 5h.01',
  ChoiceChips: 'M5 5h6v5H5Zm8 0h6v5h-6ZM5 14h6v5H5Zm8 0h6v5h-6Z',
  Calendar: familyPaths['Calendar and dates'],
  CalendarNavigator: 'M4 5h16v14H4Zm0 4h16m-11 3-2 2 2 2m6-4 2 2-2 2',
  MiniCalendar: 'M5 6h14v13H5Zm0 4h14M9 4v4m6-4v4M9 14h6',
  DateInput: 'M4 5h16v14H4Zm0 5h16M8 3v4m8-4v4M8 15h2m4 0h2m-4-2v4',
  DatePicker: 'M4 5h16v14H4Zm0 5h16M8 3v4m8-4v4m-7 7 2 2 4-4',
  DateRangePicker: 'M4 5h16v14H4Zm0 5h16M8 3v4m8-4v4m-8 7h8m-8-1v2m8-2v2',
  TemporalPicker: familyPaths['Time pickers'],
  Input: familyPaths['Inputs and forms'],
  TextInput: familyPaths['Inputs and forms'],
  Textarea: 'M4 4h16v16H4Zm4 5h8m-8 3h8m-8 3h4',
  NumberInput: 'M9 5 7 19M17 5l-2 14M5 10h15M4 15h15',
  SearchInput: 'M15 10a5 5 0 1 0-10 0 5 5 0 0 0 10 0Zm-1 4 5 5',
  Menu: 'M5 6h14M5 12h14M5 18h14',
  Dialog: familyPaths['Dialogs and floating surfaces'],
  Toolbar: familyPaths['Menus and toolbars'],
  Toaster: 'M5 6h14v9H9l-4 3Zm4 4h6',
};
const controlPath = 'M5 5h14v14H5Zm4 7h6';
const directoryPath = 'M4 4h6v6H4Zm10 0h6v6h-6ZM4 14h6v6H4Zm10 0h6v6h-6Z';

export function CatalogNavigationIcon({
  family,
  control,
}: {
  family?: string;
  control?: string;
}) {
  const path = control
    ? (controlPaths[control] ?? controlPath)
    : family
      ? (familyPaths[family] ?? controlPath)
      : directoryPath;
  return (
    <svg
      class="catalog-nav-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.65"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  );
}
