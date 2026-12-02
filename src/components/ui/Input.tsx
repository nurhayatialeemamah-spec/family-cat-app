export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({
  label,
  error,
  id,
  className = "",
  ...props
}: InputProps) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-medium text-ms-charcoal"
        >
          {label}
        </label>
      )}
      <input
        id={id}
        className={`w-full rounded-xl border border-ms-border bg-ms-bg/60 px-3.5 py-2.5 text-sm text-ms-charcoal placeholder:text-ms-muted/70 outline-none transition focus:border-ms-forest focus:bg-ms-surface focus:ring-2 focus:ring-ms-sage/30 ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export function Textarea({
  label,
  error,
  id,
  className = "",
  ...props
}: TextareaProps) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-medium text-ms-charcoal"
        >
          {label}
        </label>
      )}
      <textarea
        id={id}
        className={`w-full rounded-xl border border-ms-border bg-ms-bg/60 p-3 text-sm text-ms-charcoal placeholder:text-ms-muted/70 outline-none transition focus:border-ms-forest focus:bg-ms-surface focus:ring-2 focus:ring-ms-sage/30 ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
