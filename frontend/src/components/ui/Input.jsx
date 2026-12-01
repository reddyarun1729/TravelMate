import { forwardRef } from 'react';

export const Input = forwardRef(function Input(
  { label, error, hint, icon: Icon, className = '', id, ...props },
  ref
) {
  const inputId = id || props.name;
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-[#1D2420]">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon className="h-4 w-4 text-[#5A655E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        )}
        <input
          ref={ref}
          id={inputId}
          className={`w-full h-11 rounded-xl border bg-white text-sm text-[#1D2420] placeholder:text-[#8B968F] transition-colors focus:outline-none focus:ring-3 ${
            Icon ? 'pl-10 pr-3.5' : 'px-3.5'
          } ${
            error
              ? 'border-red-400 focus:border-red-500 focus:ring-red-500/15'
              : 'border-[#DCE2D8] focus:border-[#164E3B] focus:ring-[#164E3B]/15'
          } ${className}`}
          {...props}
        />
      </div>
      {error ? (
        <p className="text-xs text-red-600">{error}</p>
      ) : hint ? (
        <p className="text-xs text-[#5A655E]">{hint}</p>
      ) : null}
    </div>
  );
});

export function Textarea({ label, error, className = '', id, rows = 3, ...props }) {
  const fieldId = id || props.name;
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={fieldId} className="block text-sm font-medium text-[#1D2420]">
          {label}
        </label>
      )}
      <textarea
        id={fieldId}
        rows={rows}
        className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#1D2420] placeholder:text-[#8B968F] transition-colors focus:outline-none focus:ring-3 ${
          error
            ? 'border-red-400 focus:border-red-500 focus:ring-red-500/15'
            : 'border-[#DCE2D8] focus:border-[#164E3B] focus:ring-[#164E3B]/15'
        } ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function Select({ label, error, children, className = '', id, ...props }) {
  const fieldId = id || props.name;
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={fieldId} className="block text-sm font-medium text-[#1D2420]">
          {label}
        </label>
      )}
      <select
        id={fieldId}
        className={`w-full h-11 rounded-xl border bg-white px-3.5 text-sm text-[#1D2420] transition-colors focus:outline-none focus:ring-3 ${
          error
            ? 'border-red-400 focus:border-red-500 focus:ring-red-500/15'
            : 'border-[#DCE2D8] focus:border-[#164E3B] focus:ring-[#164E3B]/15'
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
