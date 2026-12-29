import { h } from 'preact';
import { Select } from '@revolist/ui/select';
import type { DashboardGapFill } from '@revolist/ui/native';

const labels: Record<DashboardGapFill, string> = {
  off: 'Off',
  horizontal: 'Horizontal',
  vertical: 'Vertical',
  both: 'Both',
};

export function GapFillControl({
  scope,
  value,
  onChange,
}: {
  scope: 'grid' | 'widget';
  value: DashboardGapFill | undefined;
  onChange: (value: DashboardGapFill | undefined) => void;
}) {
  const name = scope === 'widget' ? 'Widget stretch' : 'Fill gaps';
  return (
    <div class="sales-gap-fill">
      <span>{name}</span>
      <Select
        aria-label={name}
        value={value ?? 'inherit'}
        onValueChange={(next) =>
          onChange(next === 'inherit' ? undefined : (next as DashboardGapFill))
        }
      >
        {scope === 'widget' && (
          <option value="inherit">Inherit grid setting</option>
        )}
        {Object.entries(labels).map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </Select>
    </div>
  );
}
