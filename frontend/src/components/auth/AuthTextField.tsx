interface AuthTextFieldProps {
  id: string;
  label: string;
  type: 'text' | 'email' | 'password';
  value: string;
  autoComplete: string;
  onChange: (value: string) => void;
  minLength?: number;
  required?: boolean;
  disabled?: boolean;
}

export function AuthTextField({
  id,
  label,
  type,
  value,
  autoComplete,
  onChange,
  minLength,
  required = true,
  disabled = false,
}: AuthTextFieldProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-semibold text-zinc-800">
        {label}
      </label>
      <input
        id={id}
        type={type}
        required={required}
        disabled={disabled}
        minLength={minLength}
        autoComplete={autoComplete}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 focus:border-[#1D4ED8] focus:outline-none disabled:cursor-not-allowed disabled:bg-zinc-50 disabled:text-zinc-500"
      />
    </div>
  );
}
