import { h } from 'preact';
import { useState } from 'preact/hooks';
import {
  DateTimeField as __themeOriginal_DateTimeField,
  TemporalPicker,
} from '@revolist/ui/date-time';
import { Button } from '@revolist/ui/preact';
import './time-picker-example.css';
import { Example } from './catalog';
import { withThemePreview } from './theme-preview';

const DateTimeField = withThemePreview(
  __themeOriginal_DateTimeField,
  'DateTimeField',
);

export function InlineTimePickerExample() {
  const [value, setValue] = useState('09:30');
  return (
    <Example title="Time picker">
      <div class="inline-time-picker-example">
        <TemporalPicker
          kind="time"
          value={value}
          timeFormat="24h"
          onChange={(next) => setValue(typeof next === 'string' ? next : '')}
        />
        <div class="inline-time-picker-example__actions">
          <Button
            variant="ghost"
            onClick={() => {
              const now = new Date();
              const twoDigits = (part: number) => String(part).padStart(2, '0');
              setValue(
                `${twoDigits(now.getHours())}:${twoDigits(now.getMinutes())}`,
              );
            }}
          >
            Now
          </Button>
          <Button variant="ghost" onClick={() => setValue('')}>
            Clear
          </Button>
        </div>
      </div>
    </Example>
  );
}

export function TimePickerExamples() {
  const [appointment, setAppointment] = useState('09:10');
  const [seconds, setSeconds] = useState('13:45:23');
  const [confirmed, setConfirmed] = useState('14:30');
  return (
    <Example title="Time picker options">
      <div>
        Business hours
        <DateTimeField
          kind="time"
          aria-label="Business hours"
          value={appointment}
          onValueChange={setAppointment}
          picker={{
            timeFormat: '24h',
            minTime: '09:10',
            maxTime: '17:00',
            timeStep: 900,
            text: { chooseTime: 'Choose business time' },
          }}
        />
      </div>
      <small>09:10–17:00, in 15-minute intervals.</small>
      <div>
        12-hour clock with seconds
        <DateTimeField
          kind="time"
          aria-label="Time with seconds"
          value={seconds}
          onValueChange={setSeconds}
          picker={{
            timeFormat: '12h',
            precision: 'second',
            calendar: { locale: 'en-US' },
            text: { chooseTime: 'Choose precise time' },
          }}
        />
      </div>
      <div>
        Explicit confirmation
        <DateTimeField
          kind="time"
          aria-label="Confirm time"
          value={confirmed}
          onValueChange={setConfirmed}
          picker={{
            timeFormat: '24h',
            autoApply: false,
            text: { chooseTime: 'Choose confirmed time' },
          }}
        />
      </div>
    </Example>
  );
}
