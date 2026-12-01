import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-[#164E3B] text-white hover:bg-[#0F3729] active:scale-[0.99] shadow-sm focus-visible:ring-[#164E3B]/40',
  secondary:
    'bg-[#F59E0B] text-[#1D2420] font-semibold hover:bg-[#D97706] hover:text-white active:scale-[0.99] shadow-sm focus-visible:ring-[#F59E0B]/40',
  outline:
    'bg-white text-[#1D2420] border border-[#DCE2D8] hover:border-[#164E3B]/40 hover:bg-[#F8F9F5] focus-visible:ring-[#164E3B]/25',
  ghost:
    'bg-transparent text-[#5A655E] hover:text-[#1D2420] hover:bg-[#164E3B]/6 focus-visible:ring-[#164E3B]/20',
  danger:
    'bg-red-600 text-white hover:bg-red-700 active:scale-[0.99] shadow-sm focus-visible:ring-red-500/40',
};

const SIZES = {
  sm: 'h-9 px-3.5 text-xs rounded-xl gap-1.5',
  md: 'h-11 px-5 text-sm rounded-xl gap-2',
  lg: 'h-12 px-6 text-base rounded-2xl gap-2.5',
};

const Button = forwardRef(function Button(
  {
    children,
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    className = '',
    type = 'button',
    ...props
  },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-medium transition-all duration-200 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-3 ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
      {children}
    </button>
  );
});

export default Button;
