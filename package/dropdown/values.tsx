/** @jsxImportSource preact */
import { h } from 'preact';
import { focusBesideRemoved } from '../core/focusable';
import { RemoveButton } from '../buttons/remove-button';
import type { DropdownOption, DropdownProps } from './dropdown.types';

export const MultiselectCount = ({
  label,
  count,
}: {
  label?: string;
  count: number;
}) => (
  <span className="selected-count-value">
    <span>{label || 'Select'}</span>
    <span className="selected-count-badge">{count}</span>
  </span>
);

/** Selected tags keep disabled options visible but not removable. */
export const MultiselectValue = ({
  options,
  removeOption,
  className = '',
  renderValue,
  disabled,
  removeLabel,
}: {
  options: DropdownOption[];
  removeOption: (option: DropdownOption) => void;
  className?: string;
  renderValue?: NonNullable<DropdownProps['renderValue']>;
  disabled?: boolean;
  removeLabel?: (label: string) => string;
}) => {
  return (
    <div className={`selected-values ${className}`}>
      {options.map((option) => (
        <span key={JSON.stringify(option.value)} className="selected-tag">
          <span className="selected-tag-label">
            {renderValue ? renderValue(h, option) : option.label}
          </span>
          {!disabled && !option.disabled && (
            <RemoveButton
              compact
              onClick={(e) => {
                e.stopPropagation();
                const button = e.currentTarget as HTMLElement;
                const field = button.closest<HTMLElement>('.dropdown-trigger');
                if (field) {
                  focusBesideRemoved(button, field);
                }
                removeOption(option);
              }}
              locale={{
                title: removeLabel?.(option.label) ?? `Remove ${option.label}`,
                ariaLabel:
                  removeLabel?.(option.label) ?? `Remove ${option.label}`,
              }}
            />
          )}
        </span>
      ))}
    </div>
  );
};
