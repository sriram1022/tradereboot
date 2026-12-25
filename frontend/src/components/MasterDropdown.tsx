interface DropdownOption {
  value: string;
  label: string;
}

interface MasterDropdownProps {
  label: string;
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  required?: boolean;
}

export default function MasterDropdown({
  label,
  value,
  options,
  onChange,
  required = true
}: MasterDropdownProps) {
  return (
    <label className="master-field">
      <span>
        {label}
        {required && (
          <span className="required"> *</span>
        )}
      </span>

      <select
        value={value}
        required={required}
        onChange={(event) =>
          onChange(event.target.value)
        }
      >
        <option value="">
          Select an option
        </option>

        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
          >
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}