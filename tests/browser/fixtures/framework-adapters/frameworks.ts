import '@angular/compiler';
import { createElement as h, useState } from 'react';
import type { CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Button,
  Dropdown,
  Dialog,
  Tooltip,
  FieldGroupHeading,
  FieldGroup,
  FieldList,
  DatePicker,
  Switch,
  SegmentedSwitch,
  Stepper,
  CalendarNavigator,
  Calendar,
  ActivityTimeline,
} from '@revolist/ui/react';
import { presetProps } from '@revolist/ui/presets';
import { theme } from './shared-theme';
import { Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {
  CalendarNavigator as AngularCalendarNavigator,
  SegmentedSwitch as AngularSegmentedSwitch,
  UiComponent,
  UiSlotDirective,
} from '@revolist/ui/angular';
import { mount } from 'svelte';
import SvelteHarness from './SvelteHarness.svelte';

function ReactHarness() {
  const [value, setValue] = useState('a');
  const [segmentEnd, setSegmentEnd] = useState('');
  const [timingStep, setTimingStep] = useState(0);
  const [timingStepEnd, setTimingStepEnd] = useState('');
  const [timingChecked, setTimingChecked] = useState(false);
  const [timingSwitchEnd, setTimingSwitchEnd] = useState('');
  const [timingDate, setTimingDate] = useState('2026-10-10');
  const [timingDateEnd, setTimingDateEnd] = useState('');
  const [workflow, setWorkflow] = useState([
    { id: 'a', label: 'Alpha' },
    { id: 'b', label: 'Beta' },
  ]);
  const [themed, setThemed] = useState(true);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(true);
  const [markerMounted, setMarkerMounted] = useState(true);
  const [timelineLayout, setTimelineLayout] = useState<'leading' | 'standard'>(
    'leading',
  );
  return h(
    'section',
    { 'aria-label': 'React adapters' },
    h(
      'button',
      {
        onClick: () =>
          setTimelineLayout(
            timelineLayout === 'leading' ? 'standard' : 'leading',
          ),
      },
      'Toggle React timeline layout',
    ),
    h(ActivityTimeline, {
      label: 'React timeline',
      layout: timelineLayout,
      entries: [
        { id: 'event', avatar: 'A', timestamp: 'Today', content: 'Event' },
      ],
      renderEntryTimestamp: () =>
        h('input', { 'aria-label': 'React timeline timestamp' }),
    }),
    h('button', { onClick: () => setMounted(!mounted) }, 'Toggle React'),
    h(Switch, {
      ...presetProps(theme.components.Switch?.shared),
      label: 'React shared theme',
      checked: themed,
      disabled: false,
      onChange: setThemed,
    }),
    h('output', { 'data-react-value': '' }, value),
    h(CalendarNavigator, {
      value: '2026-10-10',
      today: '2026-10-10',
      labels: { calendar: 'Open React navigator' },
      onChange() {},
      renderCalendarDay: ({ date }) =>
        h('span', { 'data-react-navigator-day': date }, date),
      renderCalendarFooter: () =>
        h('span', { 'data-react-navigator-footer': '' }, 'React footer'),
    }),
    h(
      'button',
      { onClick: () => setWorkflow([...workflow].reverse()) },
      'Reorder React steps',
    ),
    h(Stepper, {
      label: 'React workflow',
      appearance: 'cards',
      showProgress: true,
      progressLabel: 'React progress',
      steps: workflow,
      value: 'a',
      renderStepIcon: ({ step }) =>
        h('b', { 'data-react-step-icon': step.id }, step.label),
      renderStepContent: ({ step }) =>
        h('input', { 'aria-label': `React ${step.id} step draft` }),
      renderStepDetails: ({ step }) =>
        h(
          'button',
          { onClick: () => setValue('b') },
          `React details ${step.id}`,
        ),
    }),
    h(
      'button',
      { onClick: () => setMarkerMounted(!markerMounted) },
      'Toggle React connector',
    ),
    markerMounted &&
      h(
        'div',
        { style: { '--rv-ui-accent': '#7c3aed' } as CSSProperties },
        h(Stepper, {
          label: 'React connector workflow',
          orientation: 'horizontal',
          steps: workflow,
          value: 'a',
          renderStepConnectorMarker: ({ step, index }) =>
            h(
              'svg',
              {
                'data-react-connector': step.id,
                'data-index': index,
                viewBox: '0 0 16 16',
                width: 16,
                height: 16,
              },
              h('path', {
                fill: 'currentColor',
                d: 'M1 7h10L8 4l1-1 5 5-5 5-1-1 3-3H1z',
              }),
            ),
        }),
      ),
    h('output', { 'data-react-step-end': '' }, timingStepEnd),
    h(Stepper, {
      label: 'React timing steps',
      step: timingStep,
      steps: [
        { id: 'first', label: 'First' },
        { id: 'second', label: 'Second' },
      ],
      onStepChange: (details) => setTimingStep(details.step),
      onSelectionAnimationEnd: (details) =>
        setTimingStepEnd(String(details.step)),
    }),
    h('output', { 'data-react-switch-end': '' }, timingSwitchEnd),
    h(Switch, {
      label: 'React timing switch',
      checked: timingChecked,
      preset: { motion: { settle: { duration: 900 } } },
      onChange: setTimingChecked,
      onSelectionAnimationEnd: (checked) => setTimingSwitchEnd(String(checked)),
    }),
    h('output', { 'data-react-calendar-end': '' }, timingDateEnd),
    h(Calendar, {
      month: '2026-10-01',
      focusedDate: '2026-10-10',
      selection: { from: timingDate, to: timingDate },
      preset: { motion: { selection: { duration: 900 } } },
      onMonthChange: () => {},
      onFocusedDateChange: () => {},
      onSelect: setTimingDate,
      onSelectionAnimationEnd: setTimingDateEnd,
    }),
    h('output', { 'data-react-motion': '' }, segmentEnd),
    h(SegmentedSwitch, {
      value,
      preset: { motion: { selection: { duration: 900 } } },
      onSelectionAnimationEnd: (next) => setSegmentEnd(String(next)),
      options: [
        { value: 'a', label: 'Alpha' },
        { value: 'b', label: 'Beta' },
      ],
      onChange: (next) => setValue(String(next)),
      renderOption: (option, state) =>
        h(
          'strong',
          { 'data-react-segment': '' },
          `${option.label}:${state.active}`,
        ),
    }),
    h(DatePicker, {
      label: 'React custom date',
      openLabel: 'Choose React custom date',
      defaultValue: '2024-03-01',
      dateInput: false,
      renderTrigger: (props) => h('button', props),
    }),
    h(
      FieldGroup,
      { heading: h('strong', null, 'React configurator heading') },
      h(
        FieldGroupHeading,
        {
          actions: h(
            'button',
            { onClick: () => setValue('b') },
            'Add React field',
          ),
        },
        'Fields',
      ),
      h(FieldList, {
        empty: true,
        placeholder: h('em', null, 'No React fields'),
      }),
    ),
    h(
      Tooltip,
      { content: h('strong', null, 'React tooltip details') },
      h('button', null, 'React help'),
    ),
    mounted &&
      h(Dropdown, {
        source: [
          { value: 'a', label: 'Alpha' },
          { value: 'b', label: 'Beta' },
        ],
        value,
        onChange: (next) => setValue(next as string),
        config: { ariaLabel: 'React status' },
        renderOption: (option) =>
          h('strong', { 'data-react-option': '' }, option.label),
      }),
    mounted &&
      h(Dropdown, {
        value,
        config: { ariaLabel: 'React secondary status' },
        onChange: (next) => setValue(String(next)),
        source: [
          { value: 'a', label: 'Alpha' },
          { value: 'b', label: 'Beta' },
        ],
      }),
    h(Button, { onClick: () => setOpen(true) }, 'Open React editor'),
    mounted &&
      h(
        Dialog,
        {
          open,
          title: 'React editor',
          closeLabel: 'Close',
          onClose: () => setOpen(false),
          footer: h('button', { onClick: () => setOpen(false) }, 'Done React'),
        },
        h('input', { 'aria-label': 'React dialog name' }),
      ),
  );
}
@Component({
  selector: 'ui-framework-harness',
  standalone: true,
  imports: [
    AngularCalendarNavigator,
    AngularSegmentedSwitch,
    UiComponent,
    UiSlotDirective,
  ],
  template: `<section aria-label="Angular adapters">
    <button (click)="mounted = !mounted">Toggle Angular</button>
    <output data-angular-value>{{ value }}</output>
    <rv-calendar-navigator
      value="2026-10-10"
      today="2026-10-10"
      [labels]="{ calendar: 'Open Angular navigator' }"
    >
      <ng-template rvUiSlot="calendarDay" let-date="date"
        ><span [attr.data-angular-navigator-day]="date">{{
          date
        }}</span></ng-template
      >
      <ng-template rvUiSlot="calendarFooter"
        ><span data-angular-navigator-footer>Angular footer</span></ng-template
      >
    </rv-calendar-navigator>
    <button (click)="workflow = workflow.slice().reverse()">
      Reorder Angular steps
    </button>
    <rv-ui
      component="Stepper"
      [props]="{
        label: 'Angular workflow',
        steps: workflow,
        value: 'a',
        appearance: 'cards',
        showProgress: true,
        progressLabel: 'Angular progress',
      }"
    >
      <ng-template rvUiSlot="stepIcon" let-step="step"
        ><b [attr.data-angular-step-icon]="step.id">{{
          step.label
        }}</b></ng-template
      >
      <ng-template rvUiSlot="stepContent" let-step="step"
        ><input [attr.aria-label]="'Angular ' + step.id + ' step draft'"
      /></ng-template>
      <ng-template rvUiSlot="stepDetails" let-step="step"
        ><button (click)="value = 'b'">
          Angular details {{ step.id }}
        </button></ng-template
      >
    </rv-ui>
    <button (click)="markerMounted = !markerMounted">
      Toggle Angular connector
    </button>
    @if (markerMounted) {
      <div style="--rv-ui-accent: #7c3aed">
        <rv-ui
          component="Stepper"
          [props]="{
            label: 'Angular connector workflow',
            orientation: 'horizontal',
            steps: workflow,
            value: 'a',
          }"
        >
          <ng-template
            rvUiSlot="stepConnectorMarker"
            let-step="step"
            let-index="index"
          >
            <svg
              [attr.data-angular-connector]="step.id"
              [attr.data-index]="index"
              viewBox="0 0 16 16"
              width="16"
              height="16"
            >
              <path
                fill="currentColor"
                d="M1 7h10L8 4l1-1 5 5-5 5-1-1 3-3H1z"
              />
            </svg>
          </ng-template>
        </rv-ui>
      </div>
    }
    <rv-ui
      component="MetricTile"
      [props]="{
        label: 'Angular metric',
        value: '1',
        visual: { accent: 'red' },
      }"
    >
      <ng-template rvUiSlot="visualIcon"
        ><strong data-angular-metric-icon>Angular icon</strong></ng-template
      >
    </rv-ui>
    <output data-angular-named-motion>{{ namedSegmentEnd }}</output>
    <rv-segmented-switch
      ariaLabel="Angular named motion"
      [options]="source"
      [value]="namedSegmentValue"
      [preset]="segmentMotionPreset"
      (valueChange)="namedSegmentValue = $any($event)"
      (selectionAnimationEnd)="namedSegmentEnd = $any($event)"
    />
    <output data-angular-motion>{{ segmentEnd }}</output>
    <rv-ui
      component="SegmentedSwitch"
      [props]="{
        options: source,
        value: value,
        onSelectionAnimationEnd: onSegmentEnd,
        preset: segmentMotionPreset,
      }"
      (valueChange)="value = $any($event)"
    >
      <ng-template rvUiSlot="option" let-option="option" let-state="state">
        <strong data-angular-segment
          >{{ option.label }}:{{ state.active }}</strong
        >
      </ng-template>
    </rv-ui>
    <rv-ui
      component="SearchInput"
      [props]="{ value: search, 'aria-label': 'Angular search query' }"
      (valueChange)="search = $any($event)"
    ></rv-ui>
    <output data-angular-search>{{ search }}</output>
    <button (click)="search = ''">Clear Angular search</button>
    <rv-ui
      component="Panel"
      [props]="{ label: 'Slot revision ' + slotRevision }"
    >
      <ng-template rvUiSlot="default"
        ><input
          aria-label="Angular slot draft"
          (input)="slotRevision = slotRevision + 1"
      /></ng-template>
    </rv-ui>
    <rv-ui component="Tooltip">
      <ng-template rvUiSlot="content"
        ><strong>Angular tooltip details</strong></ng-template
      >
      <ng-template rvUiSlot="default"
        ><button>Angular help</button></ng-template
      >
    </rv-ui>
    @if (mounted) {
      <rv-ui
        component="Dropdown"
        [props]="{
          source: source,
          value: value,
          config: { ariaLabel: 'Angular status' },
        }"
        (valueChange)="value = $any($event)"
      >
        <ng-template rvUiSlot="option" let-option="option"
          ><strong data-angular-option>{{ option.label }}</strong></ng-template
        >
      </rv-ui>
      <rv-ui
        component="Dialog"
        [props]="{ open: open, title: 'Angular editor', closeLabel: 'Close' }"
        (uiEvent)="closed($event)"
      >
        <ng-template rvUiSlot="default"
          ><input aria-label="Angular dialog name"
        /></ng-template>
        <ng-template rvUiSlot="footer"
          ><button (click)="open = false">Done Angular</button></ng-template
        >
      </rv-ui>
    }
    <button (click)="open = true">Open Angular editor</button>
  </section>`,
})
class AngularHarness {
  value = 'a';
  segmentEnd = '';
  namedSegmentValue = 'a';
  namedSegmentEnd = '';
  segmentMotionPreset = { motion: { selection: { duration: 900 } } };
  onSegmentEnd = (value: string) => {
    this.segmentEnd = value;
  };
  workflow = [
    { id: 'a', label: 'Alpha' },
    { id: 'b', label: 'Beta' },
  ];
  open = false;
  mounted = true;
  markerMounted = true;
  search = '';
  slotRevision = 0;
  source = [
    { value: 'a', label: 'Alpha' },
    { value: 'b', label: 'Beta' },
  ];
  closed(event: { name: string }) {
    if (event.name === 'onClose') this.open = false;
  }
}
const react = document.createElement('div');
document.body.append(react);
createRoot(react).render(h(ReactHarness));
const svelte = document.createElement('div');
document.body.append(svelte);
mount(SvelteHarness, { target: svelte });
const angular = document.createElement('ui-framework-harness');
document.body.append(angular);
void bootstrapApplication(AngularHarness);
